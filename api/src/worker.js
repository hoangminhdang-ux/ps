// PlatformS API · Cloudflare Worker (D1 + R2 + Email Service)
// Routes: /api/* JSON API, /media/* photos from R2, everything else → static app (ASSETS)

const DAY = 86400;
const SESSION_DAYS = 30;
const OTP_TTL = 10 * 60;
const COOKIE = 'ps_session';

// ── helpers ──────────────────────────────────────────────
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const err = (status, message) => json({ error: message }, status);
const id = (p = '') => p + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
const now = () => Math.floor(Date.now() / 1000);
const iso = (d = new Date()) => d.toISOString().replace('T', ' ').slice(0, 19);
const addDays = (n) => iso(new Date(Date.now() + n * DAY * 1000));
const parse = (s, d = {}) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function body(req) { try { return await req.json(); } catch { return {}; } }
const isEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;
const row = (r) => r && { ...r, data: parse(r.data) };

class HttpError extends Error { constructor(s, m) { super(m); this.status = s; } }
const fail = (s, m) => { throw new HttpError(s, m); };

// ── auth ─────────────────────────────────────────────────
function cookieToken(req) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  return m ? m[1] : null;
}
async function currentAccount(req, env) {
  const t = cookieToken(req);
  if (!t) return null;
  const s = await env.DB.prepare('SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.status=\'active\'')
    .bind(await sha256(t), now()).first();
  return s || null;
}
async function needAuth(req, env) { const a = await currentAccount(req, env); if (!a) fail(401, 'Sign in required'); return a; }
async function needManager(req, env) { const a = await needAuth(req, env); if (a.role === 'user') fail(403, 'Manager only'); return a; }

async function sendOtp(req, env) {
  const { email } = await body(req);
  if (!isEmail(email)) fail(400, 'Invalid email');
  const recent = await env.DB.prepare('SELECT count(*) n FROM otp_codes WHERE email=? AND created_at>?').bind(email, now() - 600).first();
  if (recent.n >= 5) fail(429, 'Too many codes, try again in 10 minutes');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  await env.DB.prepare('INSERT INTO otp_codes(email,code_hash,expires_at,created_at) VALUES(?,?,?,?)')
    .bind(email, await sha256(email.toLowerCase() + ':' + code), now() + OTP_TTL, now()).run();
  let sent = false;
  if (env.EMAIL && env.MAIL_FROM) {
    try {
      await env.EMAIL.send({
        from: { email: env.MAIL_FROM, name: 'PlatformS' }, to: email,
        subject: `Mã đăng nhập PlatformS: ${code}`,
        text: `Mã đăng nhập của bạn là ${code}. Mã có hiệu lực trong 10 phút.`,
        html: `<p>Mã đăng nhập PlatformS của bạn:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`,
      });
      sent = true;
    } catch (e) { console.log('email send failed', e && e.message); }
  }
  // TEST ONLY: until the sending domain is set up, the test environment returns the code.
  // Only for throwaway test addresses (DEV_OTP_SUFFIX, e.g. "@test.dev"), never for real inboxes.
  const out = { ok: true, sent };
  const devOk = env.DEV_OTP_SUFFIX && email.toLowerCase().endsWith(env.DEV_OTP_SUFFIX);
  if (!sent && devOk) out.dev_code = code;
  if (!sent && !devOk) fail(503, 'Email sending is not set up yet');
  return json(out);
}

async function verifyOtp(req, env) {
  const { email, code, name } = await body(req);
  if (!isEmail(email) || !/^\d{6}$/.test(String(code || ''))) fail(400, 'Invalid code');
  const r = await env.DB.prepare('SELECT rowid, * FROM otp_codes WHERE email=? AND expires_at>? ORDER BY created_at DESC LIMIT 1').bind(email, now()).first();
  if (!r) fail(400, 'Code expired, request a new one');
  if (r.attempts >= 5) fail(429, 'Too many attempts, request a new code');
  if (r.code_hash !== await sha256(email.toLowerCase() + ':' + code)) {
    await env.DB.prepare('UPDATE otp_codes SET attempts=attempts+1 WHERE rowid=?').bind(r.rowid).run();
    fail(400, 'Wrong code');
  }
  await env.DB.prepare('DELETE FROM otp_codes WHERE email=?').bind(email).run();
  let acct = await env.DB.prepare('SELECT * FROM accounts WHERE email=?').bind(email).first();
  if (acct && acct.status !== 'active') fail(403, 'This account was deleted');
  if (!acct) {
    const aid = id('u_');
    await env.DB.batch([
      env.DB.prepare('INSERT INTO accounts(id,email,name) VALUES(?,?,?)').bind(aid, email, String(name || email.split('@')[0]).slice(0, 80)),
      env.DB.prepare('INSERT INTO subscriptions(account_id,plan_id,renews_at) VALUES(?,\'trial\',?)').bind(aid, addDays(180)),
    ]);
    acct = await env.DB.prepare('SELECT * FROM accounts WHERE id=?').bind(aid).first();
  }
  return startSession(env, acct);
}

async function startSession(env, acct) {
  const token = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.prepare('INSERT INTO sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)')
    .bind(await sha256(token), acct.id, now() + SESSION_DAYS * DAY, now()).run();
  return json({ account: publicAccount(acct) }, 200, {
    'set-cookie': `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${SESSION_DAYS * DAY}`,
  });
}

// TEST ONLY (DEV_LOGIN="1"): pick one of the seeded test accounts, no code needed.
async function devAccounts(env) {
  const r = await env.DB.prepare(`SELECT a.id, a.name, a.email, a.role, s.plan_id plan, ap.company_id IS NOT NULL is_agent
    FROM accounts a LEFT JOIN subscriptions s ON s.account_id=a.id LEFT JOIN agent_profiles ap ON ap.account_id=a.id
    WHERE a.status='active' AND a.id IN (SELECT account_id FROM dev_accounts) ORDER BY a.rowid`).all();
  return json({ accounts: r.results });
}
async function devLogin(req, env) {
  const { id: aid } = await body(req);
  const acct = await env.DB.prepare("SELECT * FROM accounts WHERE id=? AND status='active' AND id IN (SELECT account_id FROM dev_accounts)").bind(String(aid || '')).first();
  if (!acct) fail(404, 'Test account not found');
  return startSession(env, acct);
}

async function logout(req, env) {
  const t = cookieToken(req);
  if (t) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(t)).run();
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0` });
}

const publicAccount = (a) => a && pick(a, ['id', 'email', 'name', 'phone', 'avatar', 'role', 'lang', 'created_at']);

// ── access helpers ───────────────────────────────────────
async function claimOf(env, pid, aid) {
  return env.DB.prepare('SELECT * FROM property_claims WHERE property_id=? AND account_id=?').bind(pid, aid).first();
}
async function rootClaim(env, p, aid) { // a unit uses the parent's claim when it has none of its own
  return (await claimOf(env, p.id, aid)) || (p.parent_id ? await claimOf(env, p.parent_id, aid) : null);
}
async function getProp(env, pid) {
  const p = await env.DB.prepare('SELECT * FROM properties WHERE id=?').bind(pid).first();
  if (!p) fail(404, 'Property not found');
  return p;
}
async function planOf(env, aid) {
  return env.DB.prepare('SELECT p.* FROM subscriptions s JOIN plans p ON p.id=s.plan_id WHERE s.account_id=?').bind(aid).first()
    || env.DB.prepare('SELECT * FROM plans WHERE id=\'trial\'').first();
}
async function activeCount(env, aid) {
  const r = await env.DB.prepare('SELECT count(*) n FROM listings WHERE lister_id=? AND state IN (\'active\',\'scheduled\')').bind(aid).first();
  return r.n;
}
async function openThread(env, { listing, userId, refType, refId }) {
  const ex = await env.DB.prepare('SELECT * FROM threads WHERE listing_id=? AND user_id=? AND host_id=?').bind(listing.id, userId, listing.lister_id).first();
  if (ex) {
    await env.DB.prepare('UPDATE threads SET ref_type=?, ref_id=?, last_at=datetime(\'now\') WHERE id=?').bind(refType, refId, ex.id).run();
    return ex.id;
  }
  const tid = id('t_');
  await env.DB.prepare('INSERT INTO threads(id,property_id,listing_id,ref_type,ref_id,user_id,host_id) VALUES(?,?,?,?,?,?,?)')
    .bind(tid, listing.property_id, listing.id, refType, refId, userId, listing.lister_id).run();
  return tid;
}
async function cardMessage(env, tid, senderId, card) {
  await env.DB.batch([
    env.DB.prepare('INSERT INTO messages(id,thread_id,sender_id,body,data) VALUES(?,?,?,?,?)').bind(id('m_'), tid, senderId, '', JSON.stringify({ card })),
    env.DB.prepare('UPDATE threads SET last_at=datetime(\'now\') WHERE id=?').bind(tid),
  ]);
}

// ── handlers ─────────────────────────────────────────────
const H = {};

H['GET /api/me'] = async (req, env) => {
  const a = await currentAccount(req, env);
  if (!a) return json({ account: null });
  const [plan, agent, used, claims] = await Promise.all([
    planOf(env, a.id),
    env.DB.prepare('SELECT ap.*, c.name company_name FROM agent_profiles ap LEFT JOIN companies c ON c.id=ap.company_id WHERE ap.account_id=?').bind(a.id).first(),
    activeCount(env, a.id),
    env.DB.prepare('SELECT count(*) n FROM property_claims WHERE account_id=?').bind(a.id).first(),
  ]);
  const [sub, pays] = await Promise.all([
    env.DB.prepare('SELECT * FROM subscriptions WHERE account_id=?').bind(a.id).first(),
    env.DB.prepare('SELECT * FROM payments WHERE account_id=? ORDER BY created_at DESC LIMIT 50').bind(a.id).all(),
  ]);
  return json({ account: publicAccount(a), plan, subscription: sub, payments: pays.results, active_listings: used, claims: claims.n, agent: agent && { ...agent, data: parse(agent.data), cert_photos: parse(agent.cert_photos, []) } });
};

// Plans & Billing (test environment: no real charge, the payment is recorded as 'demo')
H['POST /api/me/plan'] = async (req, env) => {
  const a = await needAuth(req, env);
  const b = await body(req);
  const plan = await env.DB.prepare('SELECT * FROM plans WHERE id=?').bind(String(b.plan || '')).first();
  if (!plan || plan.id === 'trial') fail(400, 'Choose a paid plan');
  const months = [3, 6, 12].includes(+b.months) ? +b.months : 0;
  if (!months) fail(400, 'Choose 3, 6 or 12 months');
  const amount = Math.round(plan.price * months * (months === 12 ? 0.9 : months === 6 ? 0.95 : 1));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO payments(id,account_id,plan_id,amount,status) VALUES(?,?,?,?,?)').bind(id('pay_'), a.id, plan.id, amount, 'demo'),
    env.DB.prepare(`INSERT INTO subscriptions(account_id,plan_id,started_at,renews_at) VALUES(?,?,datetime('now'),datetime('now','+${months} months'))
      ON CONFLICT(account_id) DO UPDATE SET plan_id=excluded.plan_id, started_at=excluded.started_at, renews_at=excluded.renews_at`).bind(a.id, plan.id),
  ]);
  return H['GET /api/me'](req, env);
};

H['PATCH /api/me'] = async (req, env) => {
  const a = await needAuth(req, env);
  const b = await body(req);
  const f = pick(b, ['name', 'phone', 'avatar', 'lang']);
  if (f.role === undefined && b.role && ['user', 'manager'].includes(b.role)) f.role = b.role; // switch User ↔ Manager
  if (f.name !== undefined && !String(f.name).trim()) fail(400, 'Name is required');
  const keys = Object.keys(f);
  if (keys.length) await env.DB.prepare(`UPDATE accounts SET ${keys.map((k) => k + '=?').join(',')}, updated_at=datetime('now') WHERE id=?`).bind(...keys.map((k) => String(f[k])), a.id).run();
  return json({ account: publicAccount(await env.DB.prepare('SELECT * FROM accounts WHERE id=?').bind(a.id).first()) });
};

H['DELETE /api/me'] = async (req, env) => {
  const a = await needAuth(req, env);
  await env.DB.batch([
    env.DB.prepare('UPDATE accounts SET status=\'deleted\', email=email||\'#deleted#\'||?, updated_at=datetime(\'now\') WHERE id=?').bind(now(), a.id),
    env.DB.prepare('UPDATE listings SET state=\'ended\' WHERE lister_id=? AND state IN (\'active\',\'scheduled\')').bind(a.id),
    env.DB.prepare('DELETE FROM sessions WHERE account_id=?').bind(a.id),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0` });
};

H['PUT /api/me/agent'] = async (req, env) => {
  const a = await needAuth(req, env);
  const b = await body(req);
  if (!String(b.cert_no || '').trim()) fail(400, 'Certificate number is required');
  const co = (b.company_id || b.company_name) && await env.DB.prepare('SELECT * FROM companies WHERE (id=? OR lower(name)=lower(?)) AND type=\'agency\' AND status=\'verified\'').bind(String(b.company_id || ''), String(b.company_name || '').trim()).first();
  if (!co) fail(400, 'Choose the company you work for');
  const data = JSON.stringify(pick(b.data || {}, ['city', 'wards', 'langs', 'bio']));
  await env.DB.prepare(`INSERT INTO agent_profiles(account_id,company_id,cert_no,cert_photos,data) VALUES(?,?,?,?,?)
    ON CONFLICT(account_id) DO UPDATE SET company_id=excluded.company_id, cert_no=excluded.cert_no, cert_photos=excluded.cert_photos, data=excluded.data, updated_at=datetime('now')`)
    .bind(a.id, co.id, String(b.cert_no).trim(), JSON.stringify(b.cert_photos || []), data).run();
  if (a.role === 'user') await env.DB.prepare('UPDATE accounts SET role=\'manager\' WHERE id=?').bind(a.id).run();
  return H['GET /api/me'](req, env);
};

H['GET /api/companies'] = async (req, env) => {
  const t = new URL(req.url).searchParams.get('type');
  const q = t ? env.DB.prepare('SELECT * FROM companies WHERE status=\'verified\' AND type=? ORDER BY name').bind(t)
              : env.DB.prepare('SELECT * FROM companies WHERE status=\'verified\' ORDER BY type, name');
  return json({ companies: (await q.all()).results.map(row) });
};

// Properties
H['GET /api/my/properties'] = async (req, env) => {
  const a = await needAuth(req, env);
  const r = await env.DB.prepare(`SELECT p.*, c.mask, c.status claim_status, c.owner_type, c.owner_company_id,
      (SELECT count(*) FROM properties u WHERE u.parent_id=p.id) units
    FROM property_claims c JOIN properties p ON p.id=c.property_id WHERE c.account_id=?
    UNION
    SELECT p.*, pc.mask, pc.status, pc.owner_type, pc.owner_company_id, 0 FROM properties p
    JOIN property_claims pc ON pc.property_id=p.parent_id AND pc.account_id=? AND pc.mask='owner'
    ORDER BY created_at DESC`).bind(a.id, a.id).all();
  return json({ properties: r.results.map(row) });
};

H['POST /api/properties'] = async (req, env) => {
  const a = await needManager(req, env);
  const b = await body(req);
  if (!b.kind) fail(400, 'Property type is required');
  const ownerType = b.owner_type === 'company' ? 'company' : 'individual';
  if (ownerType === 'company' && !b.owner_company_id) fail(400, 'Select the owner company');
  const pid = id('p_'), cid = id('c_');
  await env.DB.batch([
    env.DB.prepare('INSERT INTO properties(id,kind,name,project_id,city_id,ward_id,address,lat,lng,created_by,data) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .bind(pid, b.kind, b.name || '', b.project_id || null, b.city_id || null, b.ward_id || null, b.address || '', b.lat ?? null, b.lng ?? null, a.id, JSON.stringify(b.data || {})),
    env.DB.prepare('INSERT INTO property_claims(id,property_id,account_id,mask,owner_type,owner_company_id,proof) VALUES(?,?,?,\'owner\',?,?,?)')
      .bind(cid, pid, a.id, ownerType, ownerType === 'company' ? b.owner_company_id : null, JSON.stringify(b.proof || [])),
  ]);
  return json({ property: row(await getProp(env, pid)) }, 201);
};

H['GET /api/properties/:id'] = async (req, env, p) => {
  const prop = await getProp(env, p.id);
  const units = (await env.DB.prepare('SELECT * FROM properties WHERE parent_id=? ORDER BY name').bind(prop.id).all()).results.map(row);
  const listings = (await env.DB.prepare('SELECT * FROM listings WHERE property_id=? AND state!=\'deleted\' ORDER BY created_at DESC').bind(prop.id).all()).results.map(row);
  const claims = (await env.DB.prepare('SELECT c.id, c.account_id, c.mask, c.owner_type, c.owner_company_id, c.status, c.created_at, a.name, a.avatar FROM property_claims c JOIN accounts a ON a.id=c.account_id WHERE c.property_id IN (?,?) ORDER BY c.created_at').bind(prop.id, prop.parent_id || prop.id).all()).results;
  return json({ property: row(prop), units, listings, claims });
};

H['DELETE /api/properties/:id'] = async (req, env, p) => {
  const a = await needManager(req, env);
  const prop = await getProp(env, p.id);
  const c = await rootClaim(env, prop, a.id);
  if (!c || c.mask !== 'owner') fail(403, 'Only the owner can delete this property');
  const live = await env.DB.prepare('SELECT count(*) n FROM listings WHERE property_id IN (SELECT id FROM properties WHERE id=? OR parent_id=?) AND state IN (\'active\',\'scheduled\')').bind(prop.id, prop.id).first();
  if (live.n) fail(409, 'Close the listings on this property first');
  const ids = '(SELECT id FROM properties WHERE id=? OR parent_id=?)', lids = `(SELECT id FROM listings WHERE property_id IN ${ids})`;
  await env.DB.batch([
    env.DB.prepare(`UPDATE ask_replies SET listing_id=NULL WHERE listing_id IN ${lids}`).bind(prop.id, prop.id),
    env.DB.prepare(`UPDATE threads SET listing_id=NULL, property_id=NULL WHERE listing_id IN ${lids} OR property_id IN ${ids}`).bind(prop.id, prop.id, prop.id, prop.id),
    env.DB.prepare('DELETE FROM listings WHERE property_id IN (SELECT id FROM properties WHERE id=? OR parent_id=?)').bind(prop.id, prop.id),
    env.DB.prepare('DELETE FROM properties WHERE parent_id=?').bind(prop.id),
    env.DB.prepare('DELETE FROM properties WHERE id=?').bind(prop.id),
  ]);
  return json({ ok: true });
};

H['PATCH /api/properties/:id'] = async (req, env, p) => {
  const a = await needManager(req, env);
  const prop = await getProp(env, p.id);
  const c = await rootClaim(env, prop, a.id);
  if (!c || c.mask !== 'owner') fail(403, 'Only the owner can edit this property');
  const b = await body(req);
  const f = pick(b, ['kind', 'name', 'project_id', 'city_id', 'ward_id', 'address', 'lat', 'lng', 'status']);
  if (b.data) f.data = JSON.stringify({ ...parse(prop.data), ...b.data });
  const keys = Object.keys(f);
  if (keys.length) await env.DB.prepare(`UPDATE properties SET ${keys.map((k) => k + '=?').join(',')}, updated_at=datetime('now') WHERE id=?`).bind(...keys.map((k) => f[k]), prop.id).run();
  if (!prop.parent_id && (b.owner_type || b.owner_company_id !== undefined)) {
    const t = b.owner_type === 'company' ? 'company' : 'individual';
    await env.DB.prepare('UPDATE property_claims SET owner_type=?, owner_company_id=? WHERE id=?').bind(t, t === 'company' ? b.owner_company_id || null : null, c.id).run();
  }
  return json({ property: row(await getProp(env, prop.id)) });
};

H['POST /api/properties/:id/units'] = async (req, env, p) => {
  const a = await needManager(req, env);
  const parent = await getProp(env, p.id);
  if (parent.parent_id) fail(400, 'A unit cannot be split again');
  const c = await claimOf(env, parent.id, a.id);
  if (!c || c.mask !== 'owner') fail(403, 'Only the owner can split this property');
  const live = await env.DB.prepare('SELECT count(*) n FROM listings WHERE property_id=? AND state IN (\'active\',\'scheduled\')').bind(parent.id).first();
  if (live.n || ['rented', 'sold'].includes(parent.status)) fail(409, 'Split is not possible while the property is listed, rented or sold');
  const b = await body(req);
  if (!String(b.name || '').trim()) fail(400, 'Give the unit a name');
  const uid = id('p_');
  await env.DB.prepare('INSERT INTO properties(id,parent_id,kind,name,project_id,city_id,ward_id,address,lat,lng,created_by,data) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(uid, parent.id, b.kind || 'Room', String(b.name).trim(), parent.project_id, parent.city_id, parent.ward_id, parent.address, parent.lat, parent.lng, a.id, JSON.stringify(b.data || {})).run();
  return json({ unit: row(await getProp(env, uid)) }, 201);
};

H['GET /api/listings'] = async (req, env) => {
  const u = new URL(req.url).searchParams;
  const where = ['l.state=\'active\''], args = [];
  if (u.get('market')) { where.push('l.market=?'); args.push(u.get('market')); }
  if (u.get('city')) { where.push('p.city_id=?'); args.push(u.get('city')); }
  if (u.get('ward')) { where.push('p.ward_id=?'); args.push(u.get('ward')); }
  if (u.get('kind')) { where.push('p.kind=?'); args.push(u.get('kind')); }
  if (u.get('min')) { where.push('l.price>=?'); args.push(+u.get('min')); }
  if (u.get('max')) { where.push('l.price<=?'); args.push(+u.get('max')); }
  if (u.get('q')) { where.push('(l.title LIKE ? OR p.name LIKE ? OR p.address LIKE ?)'); const q = '%' + u.get('q') + '%'; args.push(q, q, q); }
  const page = Math.max(1, +u.get('page') || 1), per = Math.min(50, +u.get('per') || 20);
  const r = await env.DB.prepare(`SELECT l.*, p.kind, p.name prop_name, p.address, p.city_id, p.ward_id, p.project_id, p.lat, p.lng, p.data prop_data, p.parent_id, pp.name parent_name,
      c.mask lister_mask, a.name lister_name, a.avatar lister_avatar
    FROM listings l JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id JOIN property_claims c ON c.id=l.claim_id JOIN accounts a ON a.id=l.lister_id
    WHERE ${where.join(' AND ')} ORDER BY l.starts_at DESC LIMIT ? OFFSET ?`).bind(...args, per, (page - 1) * per).all();
  return json({ listings: r.results.map((x) => ({ ...row(x), prop_data: parse(x.prop_data) })), page });
};

H['GET /api/listings/:id'] = async (req, env, p) => {
  const l = await env.DB.prepare(`SELECT l.*, c.mask lister_mask, a.name lister_name, a.avatar lister_avatar, a.phone lister_phone
    FROM listings l JOIN property_claims c ON c.id=l.claim_id JOIN accounts a ON a.id=l.lister_id WHERE l.id=?`).bind(p.id).first();
  if (!l || l.state === 'deleted') fail(404, 'Listing not found');
  const prop = await getProp(env, l.property_id);
  const parent = prop.parent_id ? await getProp(env, prop.parent_id) : null;
  const me = await currentAccount(req, env);
  let mine = {};
  if (me) {
    const [sv, tour, offer, th] = await Promise.all([
      env.DB.prepare('SELECT 1 FROM saved WHERE account_id=? AND property_id=?').bind(me.id, prop.id).first(),
      env.DB.prepare('SELECT * FROM tours WHERE listing_id=? AND user_id=? AND status IN (\'submitted\',\'booked\') ORDER BY created_at DESC LIMIT 1').bind(l.id, me.id).first(),
      env.DB.prepare('SELECT * FROM offers WHERE listing_id=? AND user_id=? AND status=\'open\' ORDER BY created_at DESC LIMIT 1').bind(l.id, me.id).first(),
      env.DB.prepare('SELECT id FROM threads WHERE listing_id=? AND user_id=?').bind(l.id, me.id).first(),
    ]);
    mine = { saved: !!sv, tour, offer, thread_id: th && th.id };
  }
  return json({ listing: row(l), property: row(prop), parent: row(parent), mine });
};

H['GET /api/my/listings'] = async (req, env) => {
  const a = await needManager(req, env);
  const r = await env.DB.prepare('SELECT l.*, p.name prop_name, p.kind, p.parent_id, p.address, p.ward_id, p.project_id, p.data prop_data, pp.name parent_name, (SELECT count(*) FROM tours t WHERE t.listing_id=l.id) n_tours, (SELECT count(*) FROM offers o WHERE o.listing_id=l.id) n_offers FROM listings l JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id WHERE l.lister_id=? AND l.state!=\'deleted\' ORDER BY l.updated_at DESC').bind(a.id).all();
  const plan = await planOf(env, a.id);
  return json({ listings: r.results.map((x) => ({ ...row(x), prop_data: parse(x.prop_data) })), plan, active: await activeCount(env, a.id) });
};

async function checkCap(env, a) {
  const plan = await planOf(env, a.id), n = await activeCount(env, a.id);
  if (n >= plan.slots) fail(402, `Listing limit reached: ${plan.name} allows ${plan.slots} active listings`);
  return plan;
}

H['POST /api/listings'] = async (req, env) => {
  const a = await needManager(req, env);
  const b = await body(req);
  const prop = await getProp(env, b.property_id);
  const c = await rootClaim(env, prop, a.id);
  if (!c) fail(403, 'Claim this property first');
  const market = b.market === 'sale' ? 'sale' : 'rent';
  if (prop.parent_id && market === 'sale') fail(400, 'Units are rent only');
  const hasUnits = await env.DB.prepare('SELECT 1 FROM properties WHERE parent_id=? LIMIT 1').bind(prop.id).first();
  if (hasUnits && market === 'rent') fail(400, 'List each unit for rent; the whole property can only be listed for sale');
  if (!String(b.title || '').trim()) b.title = `${market === 'sale' ? 'Bán' : 'Cho thuê'} ${prop.name || prop.kind}`;
  const dup = await env.DB.prepare('SELECT 1 FROM listings WHERE property_id=? AND market=? AND state IN (\'active\',\'scheduled\')').bind(prop.id, market).first();
  if (dup) fail(409, `This property already has a ${market} listing`);
  const plan = await checkCap(env, a);
  const lid = id('l_');
  const starts = b.starts_at && new Date(b.starts_at) > new Date() ? iso(new Date(b.starts_at)) : iso();
  const state = starts > iso() ? 'scheduled' : 'active';
  const ends = iso(new Date(new Date(starts.replace(' ', 'T') + 'Z').getTime() + plan.days * DAY * 1000));
  await env.DB.prepare('INSERT INTO listings(id,property_id,claim_id,lister_id,market,state,title,intro,price,starts_at,ends_at,data) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(lid, prop.id, c.id, a.id, market, state, String(b.title).trim(), String(b.intro).trim(), Math.max(0, Math.round(+b.price || 0)), starts, ends, JSON.stringify(b.data || {})).run();
  return json({ listing: row(await env.DB.prepare('SELECT * FROM listings WHERE id=?').bind(lid).first()) }, 201);
};

async function ownListing(env, a, lid) {
  const l = await env.DB.prepare('SELECT * FROM listings WHERE id=?').bind(lid).first();
  if (!l || l.state === 'deleted') fail(404, 'Listing not found');
  if (l.lister_id !== a.id) fail(403, 'Not your listing');
  return l;
}

H['PATCH /api/listings/:id'] = async (req, env, p) => {
  const a = await needManager(req, env);
  const l = await ownListing(env, a, p.id);
  const b = await body(req);
  const f = pick(b, ['title', 'intro', 'price']);
  if (b.data) f.data = JSON.stringify({ ...parse(l.data), ...b.data });
  const keys = Object.keys(f);
  if (keys.length) await env.DB.prepare(`UPDATE listings SET ${keys.map((k) => k + '=?').join(',')}, updated_at=datetime('now') WHERE id=?`).bind(...keys.map((k) => f[k]), l.id).run();
  return json({ listing: row(await env.DB.prepare('SELECT * FROM listings WHERE id=?').bind(l.id).first()) });
};

H['DELETE /api/listings/:id'] = async (req, env, p) => {
  const a = await needManager(req, env);
  const l = await ownListing(env, a, p.id);
  await env.DB.prepare('UPDATE listings SET state=\'deleted\', updated_at=datetime(\'now\') WHERE id=?').bind(l.id).run();
  return json({ ok: true });
};

// Saved (on the property)
H['GET /api/my/saved'] = async (req, env) => {
  const a = await needAuth(req, env);
  const r = await env.DB.prepare(`SELECT p.*, s.created_at saved_at, pp.name parent_name, l.id listing_id, l.market, l.price, l.title FROM saved s JOIN properties p ON p.id=s.property_id
    LEFT JOIN properties pp ON pp.id=p.parent_id LEFT JOIN listings l ON l.property_id=p.id AND l.state='active' WHERE s.account_id=? GROUP BY p.id ORDER BY s.created_at DESC`).bind(a.id).all();
  return json({ saved: r.results.map(row) });
};
H['PUT /api/saved/:id'] = async (req, env, p) => {
  const a = await needAuth(req, env); await getProp(env, p.id);
  await env.DB.prepare('INSERT OR IGNORE INTO saved(account_id,property_id) VALUES(?,?)').bind(a.id, p.id).run();
  return json({ ok: true });
};
H['DELETE /api/saved/:id'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  await env.DB.prepare('DELETE FROM saved WHERE account_id=? AND property_id=?').bind(a.id, p.id).run();
  return json({ ok: true });
};

// Tours — several users may book the same slot
H['POST /api/listings/:id/tours'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const l = await env.DB.prepare('SELECT * FROM listings WHERE id=? AND state=\'active\'').bind(p.id).first();
  if (!l) fail(404, 'Listing not available');
  if (l.lister_id === a.id) fail(400, 'This is your own listing');
  const { at, note } = await body(req);
  if (!at || isNaN(new Date(at))) fail(400, 'Choose a day and time');
  const open = await env.DB.prepare('SELECT * FROM tours WHERE listing_id=? AND user_id=? AND status IN (\'submitted\',\'booked\')').bind(l.id, a.id).first();
  if (open) return json({ tour: open, thread_id: await openThread(env, { listing: l, userId: a.id, refType: 'tour', refId: open.id }), existing: true });
  const tid = id('tr_');
  await env.DB.prepare('INSERT INTO tours(id,listing_id,user_id,host_id,at,note) VALUES(?,?,?,?,?,?)').bind(tid, l.id, a.id, l.lister_id, String(at), String(note || '')).run();
  const th = await openThread(env, { listing: l, userId: a.id, refType: 'tour', refId: tid });
  await cardMessage(env, th, a.id, { type: 'tour', id: tid, at });
  return json({ tour: await env.DB.prepare('SELECT * FROM tours WHERE id=?').bind(tid).first(), thread_id: th }, 201);
};

H['GET /api/my/tours'] = async (req, env) => {
  const a = await needAuth(req, env);
  const r = await env.DB.prepare(`SELECT t.*, l.title, l.market, l.price, l.property_id, p.name prop_name, p.kind, p.project_id, p.ward_id, p.address, p.data prop_data, pp.name parent_name, u.name user_name, h.name host_name, c.mask host_mask, th.id thread_id FROM tours t
    JOIN listings l ON l.id=t.listing_id JOIN property_claims c ON c.id=l.claim_id JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id
    JOIN accounts u ON u.id=t.user_id JOIN accounts h ON h.id=t.host_id LEFT JOIN threads th ON th.listing_id=t.listing_id AND th.user_id=t.user_id
    WHERE t.user_id=? OR t.host_id=? ORDER BY t.at`).bind(a.id, a.id).all();
  return json({ tours: r.results.map((x) => ({ ...x, prop_data: parse(x.prop_data) })) });
};

const TOUR_MOVES = { host: { submitted: ['booked', 'declined'], booked: ['done', 'cancelled'] }, user: { submitted: ['cancelled'], booked: ['cancelled'] } };
H['PATCH /api/tours/:id'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const t = await env.DB.prepare('SELECT * FROM tours WHERE id=?').bind(p.id).first();
  if (!t) fail(404, 'Tour not found');
  const side = t.host_id === a.id ? 'host' : t.user_id === a.id ? 'user' : fail(403, 'Not your tour');
  const { status, at } = await body(req);
  if (status && !(TOUR_MOVES[side][t.status] || []).includes(status)) fail(400, `Cannot change a ${t.status} tour to ${status}`);
  await env.DB.prepare('UPDATE tours SET status=COALESCE(?,status), at=COALESCE(?,at) WHERE id=?').bind(status || null, at || null, t.id).run();
  return json({ tour: await env.DB.prepare('SELECT * FROM tours WHERE id=?').bind(t.id).first() });
};

// Offers — price only
H['POST /api/listings/:id/offers'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const l = await env.DB.prepare('SELECT * FROM listings WHERE id=? AND state=\'active\'').bind(p.id).first();
  if (!l) fail(404, 'Listing not available');
  if (l.lister_id === a.id) fail(400, 'This is your own listing');
  const price = Math.round(+(await body(req)).price || 0);
  if (price <= 0) fail(400, 'Enter your offer price');
  await env.DB.prepare('UPDATE offers SET status=\'cancelled\' WHERE listing_id=? AND user_id=? AND status=\'open\'').bind(l.id, a.id).run();
  const oid = id('o_');
  await env.DB.prepare('INSERT INTO offers(id,listing_id,user_id,host_id,price) VALUES(?,?,?,?,?)').bind(oid, l.id, a.id, l.lister_id, price).run();
  const th = await openThread(env, { listing: l, userId: a.id, refType: 'offer', refId: oid });
  await cardMessage(env, th, a.id, { type: 'offer', id: oid, price });
  return json({ offer: await env.DB.prepare('SELECT * FROM offers WHERE id=?').bind(oid).first(), thread_id: th }, 201);
};

H['GET /api/my/offers'] = async (req, env) => {
  const a = await needAuth(req, env);
  await env.DB.prepare('UPDATE offers SET status=\'expired\' WHERE status=\'open\' AND listing_id IN (SELECT id FROM listings WHERE state IN (\'expired\',\'ended\',\'deleted\'))').run();
  const r = await env.DB.prepare(`SELECT o.*, l.title, l.market, l.price list_price, l.property_id, p.name prop_name, p.kind, p.project_id, p.ward_id, p.address, p.data prop_data, pp.name parent_name, u.name user_name, h.name host_name, c.mask host_mask, th.id thread_id FROM offers o
    JOIN listings l ON l.id=o.listing_id JOIN property_claims c ON c.id=l.claim_id JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id
    JOIN accounts u ON u.id=o.user_id JOIN accounts h ON h.id=o.host_id LEFT JOIN threads th ON th.listing_id=o.listing_id AND th.user_id=o.user_id WHERE o.user_id=? OR o.host_id=? ORDER BY o.created_at DESC`).bind(a.id, a.id).all();
  return json({ offers: r.results.map((x) => ({ ...x, prop_data: parse(x.prop_data) })) });
};

H['PATCH /api/offers/:id'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const o = await env.DB.prepare('SELECT * FROM offers WHERE id=?').bind(p.id).first();
  if (!o) fail(404, 'Offer not found');
  const { status } = await body(req);
  const ok = o.status === 'open' && ((o.host_id === a.id && ['accepted', 'declined'].includes(status)) || (o.user_id === a.id && status === 'cancelled'));
  if (!ok) fail(400, 'This offer cannot be changed');
  await env.DB.prepare('UPDATE offers SET status=? WHERE id=?').bind(status, o.id).run();
  return json({ ok: true });
};

// Messaging
H['GET /api/threads'] = async (req, env) => {
  const a = await needAuth(req, env);
  const r = await env.DB.prepare(`SELECT t.*, l.title, l.market, l.price, l.state listing_state, p.name prop_name, pp.name parent_name, u.name user_name, u.avatar user_avatar, h.name host_name, h.avatar host_avatar, c.mask host_mask,
      (SELECT body FROM messages m WHERE m.thread_id=t.id ORDER BY created_at DESC LIMIT 1) last_body,
      (SELECT data FROM messages m WHERE m.thread_id=t.id ORDER BY created_at DESC LIMIT 1) last_data,
      (SELECT count(*) FROM messages m WHERE m.thread_id=t.id AND m.sender_id!=? AND m.created_at > COALESCE((SELECT read_at FROM thread_reads r WHERE r.thread_id=t.id AND r.account_id=?),'')) unread
    FROM threads t LEFT JOIN listings l ON l.id=t.listing_id LEFT JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id LEFT JOIN property_claims c ON c.id=l.claim_id
    JOIN accounts u ON u.id=t.user_id JOIN accounts h ON h.id=t.host_id
    WHERE t.user_id=? OR t.host_id=? ORDER BY t.last_at DESC`).bind(a.id, a.id, a.id, a.id).all();
  return json({ threads: r.results.map((x) => ({ ...x, last_data: parse(x.last_data) })) });
};

H['POST /api/listings/:id/thread'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const l = await env.DB.prepare('SELECT * FROM listings WHERE id=? AND state IN (\'active\',\'scheduled\')').bind(p.id).first();
  if (!l) fail(404, 'Listing not available');
  if (l.lister_id === a.id) fail(400, 'This is your own listing');
  const ex = await env.DB.prepare('SELECT id FROM threads WHERE listing_id=? AND user_id=? AND host_id=?').bind(l.id, a.id, l.lister_id).first();
  if (ex) return json({ thread_id: ex.id });
  return json({ thread_id: await openThread(env, { listing: l, userId: a.id, refType: 'message', refId: null }) }, 201);
};

async function myThread(env, a, tid) {
  const t = await env.DB.prepare('SELECT * FROM threads WHERE id=?').bind(tid).first();
  if (!t || (t.user_id !== a.id && t.host_id !== a.id)) fail(404, 'Conversation not found');
  return t;
}
H['GET /api/threads/:id/messages'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const t = await myThread(env, a, p.id);
  const r = await env.DB.prepare('SELECT * FROM messages WHERE thread_id=? ORDER BY created_at').bind(t.id).all();
  await env.DB.prepare('INSERT INTO thread_reads(thread_id,account_id,read_at) VALUES(?,?,datetime(\'now\')) ON CONFLICT DO UPDATE SET read_at=excluded.read_at').bind(t.id, a.id).run();
  const ctx = await env.DB.prepare(`SELECT l.id listing_id, l.title, l.market, l.price, l.state, p.id property_id, p.name prop_name, p.kind, p.data prop_data, pp.name parent_name, u.name user_name, h.name host_name
    FROM threads t LEFT JOIN listings l ON l.id=t.listing_id LEFT JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id
    JOIN accounts u ON u.id=t.user_id JOIN accounts h ON h.id=t.host_id WHERE t.id=?`).bind(t.id).first();
  return json({ thread: t, ctx: ctx && { ...ctx, prop_data: parse(ctx.prop_data) }, messages: r.results.map(row) });
};
H['POST /api/threads/:id/messages'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const t = await myThread(env, a, p.id);
  const b = await body(req);
  const text = String(b.body || '').trim().slice(0, 4000);
  if (!text && !(b.data && b.data.photos && b.data.photos.length)) fail(400, 'Empty message');
  const mid = id('m_');
  await env.DB.batch([
    env.DB.prepare('INSERT INTO messages(id,thread_id,sender_id,body,data) VALUES(?,?,?,?,?)').bind(mid, t.id, a.id, text, JSON.stringify(b.data || {})),
    env.DB.prepare('UPDATE threads SET last_at=datetime(\'now\') WHERE id=?').bind(t.id),
  ]);
  return json({ message: row(await env.DB.prepare('SELECT * FROM messages WHERE id=?').bind(mid).first()) }, 201);
};

// Asks — public posts, anyone can reply
H['GET /api/asks'] = async (req, env) => {
  const r = await env.DB.prepare(`SELECT k.*, a.name user_name, a.avatar user_avatar, (SELECT count(*) FROM ask_replies r WHERE r.ask_id=k.id) replies
    FROM asks k JOIN accounts a ON a.id=k.user_id WHERE k.status='open' ORDER BY k.created_at DESC LIMIT 100`).all();
  return json({ asks: r.results.map(row) });
};
H['POST /api/asks'] = async (req, env) => {
  const a = await needAuth(req, env);
  const b = await body(req);
  if (!String(b.body || '').trim()) fail(400, 'Write what you are looking for');
  const kid = id('k_');
  await env.DB.prepare('INSERT INTO asks(id,user_id,body,data) VALUES(?,?,?,?)').bind(kid, a.id, String(b.body).trim().slice(0, 2000), JSON.stringify(b.data || {})).run();
  return json({ ask: row(await env.DB.prepare('SELECT * FROM asks WHERE id=?').bind(kid).first()) }, 201);
};
H['GET /api/asks/:id/replies'] = async (req, env, p) => {
  const r = await env.DB.prepare('SELECT r.*, a.name author_name, a.avatar author_avatar, (SELECT 1 FROM agent_profiles ap WHERE ap.account_id=r.account_id) is_agent FROM ask_replies r JOIN accounts a ON a.id=r.account_id WHERE r.ask_id=? ORDER BY r.created_at').bind(p.id).all();
  return json({ replies: r.results });
};
H['POST /api/asks/:id/replies'] = async (req, env, p) => {
  const a = await needAuth(req, env);
  const k = await env.DB.prepare('SELECT * FROM asks WHERE id=?').bind(p.id).first();
  if (!k) fail(404, 'Ask not found');
  if (k.user_id === a.id) fail(400, 'You cannot reply to your own ask');
  const b = await body(req);
  if (!String(b.body || '').trim()) fail(400, 'Write a reply');
  const rid = id('r_');
  await env.DB.prepare('INSERT INTO ask_replies(id,ask_id,account_id,body,listing_id) VALUES(?,?,?,?,?)').bind(rid, k.id, a.id, String(b.body).trim().slice(0, 2000), b.listing_id || null).run();
  return json({ ok: true, id: rid }, 201);
};

H['GET /api/agents'] = async (req, env) => {
  const r = await env.DB.prepare(`SELECT a.id, a.name, a.avatar, ap.cert_no, ap.status, ap.data, ap.company_id, c.name company_name,
      (SELECT count(*) FROM listings l WHERE l.lister_id=a.id AND l.state='active') listings,
      (SELECT count(*) FROM ask_replies r WHERE r.account_id=a.id) replies
    FROM agent_profiles ap JOIN accounts a ON a.id=ap.account_id AND a.status='active' LEFT JOIN companies c ON c.id=ap.company_id
    ORDER BY listings DESC, replies DESC, a.name LIMIT 20`).all();
  return json({ agents: r.results.map(row) });
};
/* public company page (agency) and agent page: profile + agents + their active listings */
const LSEL = `SELECT l.*, p.kind, p.name prop_name, p.address, p.city_id, p.ward_id, p.project_id, p.lat, p.lng, p.data prop_data, p.parent_id, pp.name parent_name,
    c.mask lister_mask, a.name lister_name, a.avatar lister_avatar
  FROM listings l JOIN properties p ON p.id=l.property_id LEFT JOIN properties pp ON pp.id=p.parent_id JOIN property_claims c ON c.id=l.claim_id JOIN accounts a ON a.id=l.lister_id`;
const lrows = (r) => r.results.map((x) => ({ ...row(x), prop_data: parse(x.prop_data) }));
const AGSEL = `SELECT a.id, a.name, a.avatar, ap.cert_no, ap.status, ap.data, ap.company_id, c.name company_name, c.logo company_logo,
    (SELECT count(*) FROM listings l WHERE l.lister_id=a.id AND l.state='active') listings
  FROM agent_profiles ap JOIN accounts a ON a.id=ap.account_id AND a.status='active' LEFT JOIN companies c ON c.id=ap.company_id`;
H['GET /api/companies/:id'] = async (req, env, p) => {
  const co = await env.DB.prepare('SELECT * FROM companies WHERE id=? AND status!=\'deleted\'').bind(p.id).first();
  if (!co) fail(404, 'Company not found');
  const agents = (await env.DB.prepare(AGSEL + ' WHERE ap.company_id=? ORDER BY listings DESC, a.name').bind(co.id).all()).results.map(row);
  const listings = lrows(await env.DB.prepare(LSEL + ` WHERE l.state='active' AND l.lister_id IN (SELECT account_id FROM agent_profiles WHERE company_id=?) ORDER BY l.starts_at DESC LIMIT 200`).bind(co.id).all());
  return json({ company: row(co), agents, listings });
};
H['GET /api/agents/:id'] = async (req, env, p) => {
  const ag = row(await env.DB.prepare(AGSEL + ' WHERE a.id=?').bind(p.id).first());
  if (!ag) fail(404, 'Agent not found');
  const listings = lrows(await env.DB.prepare(LSEL + ` WHERE l.state='active' AND l.lister_id=? ORDER BY l.starts_at DESC LIMIT 200`).bind(ag.id).all());
  return json({ agent: ag, listings });
};
H['GET /api/plans'] = async (req, env) => json({ plans: (await env.DB.prepare('SELECT * FROM plans ORDER BY price').all()).results });
H['GET /api/locations'] = async (req, env) => json({
  cities: (await env.DB.prepare('SELECT * FROM cities ORDER BY name').all()).results,
  wards: (await env.DB.prepare('SELECT * FROM wards ORDER BY name').all()).results,
  projects: (await env.DB.prepare('SELECT id, name, city_id, ward_id FROM projects ORDER BY name').all()).results,
});

// Uploads → R2 (photos, certificates, proof)
const MAX_UPLOAD = 10 * 1024 * 1024;
H['POST /api/uploads'] = async (req, env) => {
  const a = await needAuth(req, env);
  const type = req.headers.get('content-type') || '';
  if (!/^image\/(jpeg|png|webp|heic)$/.test(type)) fail(415, 'Upload a JPG, PNG, WEBP or HEIC image');
  const len = +req.headers.get('content-length') || 0;
  if (!len || len > MAX_UPLOAD) fail(413, 'Images must be under 10 MB');
  const ext = type.split('/')[1].replace('jpeg', 'jpg');
  const key = `u/${a.id}/${id()}.${ext}`;
  await env.MEDIA.put(key, req.body, { httpMetadata: { contentType: type } });
  return json({ key, url: '/media/' + key }, 201);
};

async function media(req, env, key) {
  let o = await env.MEDIA.get(key);
  // demo photos: copied once from the prototype site (worker platforms.boredstudio.ai, bound as PROTO) into R2
  if (!o && /^demo\/[a-z0-9]+\.jpg$/.test(key) && env.PROTO) {
    const r = await env.PROTO.fetch('https://platforms.boredstudio.ai/images/' + key.slice(5));
    if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) { await env.MEDIA.put(key, await r.arrayBuffer(), { httpMetadata: { contentType: r.headers.get('content-type') } }); o = await env.MEDIA.get(key) }
  }
  if (!o) return new Response('Not found', { status: 404 });
  const h = new Headers();
  o.writeHttpMetadata(h);
  h.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(o.body, { headers: h });
}

// ── router ───────────────────────────────────────────────
const ROUTES = Object.entries(H).map(([k, fn]) => {
  const [method, path] = k.split(' ');
  const names = [];
  const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, n) => (names.push(n), '([^/]+)')) + '$');
  return { method, re, names, fn };
});

export default {
  // every 15 minutes: start scheduled listings, expire ended ones
  async scheduled(ev, env) {
    await env.DB.batch([
      env.DB.prepare('UPDATE listings SET state=\'active\' WHERE state=\'scheduled\' AND starts_at<=datetime(\'now\')'),
      env.DB.prepare('UPDATE listings SET state=\'expired\' WHERE state=\'active\' AND ends_at<=datetime(\'now\')'),
      env.DB.prepare('DELETE FROM otp_codes WHERE expires_at<?').bind(now()),
      env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now()),
    ]);
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/media/')) return media(req, env, decodeURIComponent(url.pathname.slice(7)));
    if (!url.pathname.startsWith('/api/')) return serveWeb(req, env);
    const origin = req.headers.get('origin');
    const allowed = origin && (origin === url.origin || (env.ALLOWED_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean).includes(origin));
    const cors = allowed ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: { ...cors, 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    // writes only from our own origins (CSRF)
    if (req.method !== 'GET' && origin && !allowed) return err(403, 'Bad origin');
    const res = await handle(req, env, url);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  },
};

// Web app: index.html kept in R2 (web/index.html), fallback to the platforms-ps-web worker.
async function serveWeb(req, env) {
  const obj = await env.MEDIA.get('web/index.html');
  if (obj) {
    const h = new Headers(); obj.writeHttpMetadata(h);
    h.set('cache-control', 'no-cache'); h.set('etag', obj.httpEtag);
    return new Response(obj.body, { headers: h });
  }
  return env.WEB ? env.WEB.fetch(req) : json({ name: 'PlatformS API', ok: true });
}

async function handle(req, env, url) {
    try {
      if (url.pathname === '/api/auth/otp' && req.method === 'POST') return await sendOtp(req, env);
      if (url.pathname === '/api/auth/verify' && req.method === 'POST') return await verifyOtp(req, env);
      if (url.pathname === '/api/auth/logout' && req.method === 'POST') return await logout(req, env);
      if (env.DEV_LOGIN === '1' && url.pathname === '/api/auth/dev-accounts' && req.method === 'GET') return await devAccounts(env);
      if (env.DEV_LOGIN === '1' && url.pathname === '/api/auth/dev' && req.method === 'POST') return await devLogin(req, env);
      for (const r of ROUTES) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        const params = Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
        return await r.fn(req, env, params);
      }
      return err(404, 'Not found');
    } catch (e) {
      if (e instanceof HttpError) return err(e.status, e.message);
      console.log('error', e && e.stack);
      return err(500, 'Something went wrong');
    }
}
