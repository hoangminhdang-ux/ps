/* ── Settings: web = one dialog with tabs (prototype set-dlg3); app = list sheet + sub-sheet per row.
   Static markup (legal text, language list, icons) is the prototype's, captured into tpl/set/*. ── */
const SETT = __SETT__;
const SET_TITLES = { account: 'Account', agprof: 'Agent Profile', wallet: 'Plans & Billing', lang: 'Languages', sup: 'Supports', terms: 'Terms of Use', privacy: 'Privacy', about: 'About PlatformS' };
const PLAN_CC = { trial: '#9333EA', basic: '#6B7280', pro: '#1A73E8', max: '#B45309' };
const PLAN_TIER = { trial: 'trial', basic: 'standard', pro: 'pro', max: 'max' };
const SETX = { set: 'account', edit: false, wards: null, langs: null, city: null, photos: null };
const vnd = n => Math.round(n).toLocaleString('en-US') + ' đ';
const fmtD = s => { const d = utc(s); return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '' };
const planPill = () => { const p = (S.me && S.me.plan) || { id: 'trial', name: 'Trial' }; return `<i class="lvl-pill tier-${PLAN_TIER[p.id] || p.id} nav-plan">${esc(p.name)}</i>` };
const setHost = () => { let w = $('setWrap'); if (!w) { ($('ownerPage') || document.body).insertAdjacentHTML('beforeend', '<div id="setWrap" class="set-wrap"></div>'); w = $('setWrap') } return w };

function avatarHTML(cls) { const a = acct(); return a && a.avatar ? `<span class="${cls} has-img"><img src="${esc(media(a.avatar))}" alt=""></span>` : `<span class="${cls}">${esc(initials(a && a.name))}</span>` }

function setBody(k, app) {
  const a = acct() || {};
  if (k === 'account') {
    let h = SETT[app ? 'app_account' : 'web_account'];
    h = h.replace(/<span class="avatar prf-av ac-av">[^<]*<\/span>/, avatarHTML('avatar prf-av ac-av'))
      .replace(/(name="name" type="text" value=")[^"]*/, '$1' + esc(a.name))
      .replace(/(name="phone"[^>]*value=")[^"]*/, '$1' + esc(a.phone))
      .replace(/(name="email"[^>]*value=")[^"]*/, '$1' + esc(a.email))
      .replace('name="email" type="email"', 'name="email" type="email" readonly');
    if (SETX.edit) h = h.replace('<fieldset class="sf-fs" disabled="">', '<fieldset class="sf-fs">').replace('<div class="sf-bar" hidden="">', '<div class="sf-bar">').replace('class="ap ac-page sform"', 'class="ap ac-page sform sf-on"');
    return h;
  }
  if (k === 'agprof') {
    const g = S.me.agent, d = (g && g.data) || {};
    if (SETX.wards === null) { SETX.wards = d.wards || []; SETX.langs = d.langs || ['vi', 'en']; SETX.city = d.city || 'hcm'; SETX.photos = (g && g.cert_photos) || [] }
    const LG = { vi: 'Tiếng Việt', en: 'English', ko: '한국어', ja: '日本語', zh: '中文' };
    let h = SETT.web_agprof;
    if (g && !SETX.edit) h = h.replace('sform sf-on sf-new', 'sform').replace('<fieldset class="sf-fs">', '<fieldset class="sf-fs" disabled="">').replace('<div class="sf-bar">', '<div class="sf-bar" hidden="">');
    else if (g) h = h.replace('sf-on sf-new', 'sf-on');
    const thumbs = SETX.photos.map((u, i) => `<span class="ph-th"><img src="${esc(media(u))}" alt=""><button type="button" class="ph-rm" data-certrm="${i}" aria-label="Remove">×</button></span>`).join('');
    const cos = (S.companies || []).map(c => `<option value="${esc(c.name)}"></option>`).join('');
    return h.replace(/(id="regCert" type="text" value=")[^"]*/, '$1' + esc(g ? g.cert_no : ''))
      .replace(/(id="regCo"[^>]*value=")[^"]*/, '$1' + esc(g ? g.company_name : ''))
      .replace(/<datalist id="coList">[\s\S]*?<\/datalist>/, `<datalist id="coList">${cos}</datalist>`)
      .replace(/<span class="ph-thumbs empty"([^>]*)><\/span>/, `<span class="ph-thumbs${thumbs ? '' : ' empty'}"$1>${thumbs}</span>`)
      .replace(/data-ph="claim-agentcert-[^"]*" data-ico/, 'data-certup="1" data-ico')
      .replace(/(name="regCity" value=")[^"]*/, '$1' + SETX.city)
      .replace(/(data-pk-title="City"><span>)[^<]*/, '$1' + esc(cityName(SETX.city) || 'TP. Hồ Chí Minh'))
      .replace(/(data-regmulti="wards"><span>)[^<]*/, '$1' + (SETX.wards.length ? SETX.wards.length + ' ward' + (SETX.wards.length > 1 ? 's' : '') + ' selected' : 'Choose wards'))
      .replace(/(data-regmulti="langs"><span>)[^<]*/, '$1' + esc(SETX.langs.map(x => LG[x] || x).join(', ') || 'Choose'))
      .replace(/<textarea name="bio" rows="4"[^>]*><\/textarea>/, `<textarea name="bio" rows="4">${esc(d.bio || '')}</textarea>`);
  }
  if (k === 'wallet') return walletHTML();
  if (k === 'lang') return SETT.web_lang.replace(/aria-checked="(true|false)" data-lang="(\w+)"/g, (_, __, l) => `aria-checked="${(a.lang || 'en') === l}" data-lang="${l}"`);
  return SETT['web_' + k] || '';
}

function walletHTML() {
  const plans = S.plans || [], cur = (S.me.plan || {}).id || 'trial', sub = S.me.subscription, used = S.me.active_listings || 0, me = plans.find(p => p.id === cur) || { slots: 20 };
  const card = p => {
    const on = p.id === cur, cc = PLAN_CC[p.id] || '#6B7280', tier = PLAN_TIER[p.id] || p.id;
    const price = p.price ? `${p.price / 1000}k<small>/ month</small>` : `Free<small>/ ${p.trial_months || 6} months</small>`;
    const opts = p.price ? `<div class="wl-opts" role="radiogroup" aria-label="Pay for">${[[3, '3 months', 1], [6, '6 months', .95], [12, '1 year', .9]].map(([m, l, f]) => `<label class="wl-opt"><input type="radio" name="wlp-${tier}" value="${m}" data-wlp="${p.id}"><span class="wl-optc"><span class="wl-optm"><span>${l}</span><b>${vnd(p.price * m * f)}</b></span>${f < 1 ? `<span class="wl-optd"><s>${vnd(p.price * m)}</s></span>` : ''}</span></label>`).join('')}</div>` : '';
    const btn = p.price ? `<button type="button" class="btn sm${on ? ' ghost' : ''}" data-wllvl="${p.id}" disabled="">Select duration</button>` : on ? `<button type="button" class="btn sm ghost" disabled="">Active</button>` : '';
    return `<div class="wl-card${on ? ' on' : ''}" style="--cc:${cc}"><div class="wl-ch"><b>${esc(p.name)}</b>${on ? '<em>Active</em>' : ''}</div><div class="wl-cp">${price}</div><ul class="wl-cl"><li>Up to ${p.slots} active listings</li><li>${p.days} days per listing</li></ul>${opts}${btn}</div>`;
  };
  const paid = (S.me.payments || []).reduce((t, x) => t + (x.amount || 0), 0), pct = Math.min(100, Math.round(used / (me.slots || 1) * 100));
  const months = sub ? Math.max(1, Math.round((utc(sub.renews_at) - utc(sub.started_at)) / (30.4 * 864e5))) : 6;
  const hist = (S.me.payments || []).length ? `<div class="ulist">${S.me.payments.map(x => `<div class="urow"><span><b>${esc((plans.find(p => p.id === x.plan_id) || {}).name || x.plan_id)}</b><small>${fmtD(x.created_at)}${x.status === 'demo' ? ' · Test payment' : ''}</small></span><small>${vnd(x.amount)}</small></div>`).join('')}</div>` : '<p class="od-empty">No payments yet.</p>';
  return `<div class="ap set-wallet"><div class="ap mg-page wl-page${SETX.wl ? ' wl-edit' : ''}"><div class="pt-box wl-sec"><h5 class="wl-h5r">Plans<button type="button" class="btn sm${SETX.wl ? ' ghost' : ''}" data-wlchg="1">${SETX.wl ? 'Cancel' : 'Change plan'}</button></h5><div class="wl-cards wl-c4">${plans.map(card).join('')}</div><div class="wl-usage wl-usage-in" style="--cc:${PLAN_CC[cur] || '#9333EA'}"><div class="wl-ubar"><div class="wl-ubarh"><span class="wl-lbl">Listing usage</span><b>${used} / ${me.slots}</b></div><div class="wl-bar"><i style="width:${pct}%"></i></div></div><div class="wl-uline"><span>${months} months</span><i>·</i><span>${sub ? fmtD(sub.started_at) + ' – ' + fmtD(sub.renews_at) : ''}</span><i>·</i><span>Paid <b>${vnd(paid)}</b></span></div></div></div><div class="pt-box wl-sec"><h5>Payment history</h5>${hist}</div></div></div>`;
}

async function setPrep() {
  const jobs = [];
  if (!S.plans) jobs.push(api('/api/plans').then(r => S.plans = r.plans).catch(() => S.plans = []));
  if (!S.companies) jobs.push(api('/api/companies?type=agency').then(r => S.companies = r.companies).catch(() => S.companies = []));
  await Promise.all(jobs);
}

async function openSettings(k) {
  await setPrep();
  SETX.edit = false; SETX.wards = null;
  if (isWeb()) { SETX.set = k || SETX.set || 'account'; renderSetWeb(); return }
  renderSetApp(); if (k) openSetSub(k);
}
function renderSetWeb() {
  const k = SETX.set, host = setHost(), old = $('dlg-settings'), scroll = old && old.querySelector('.set-body') ? old.querySelector('.set-body').scrollTop : 0;
  let h = SETT.web_shell.replace('%SET%', k).replace('%BODY%', setBody(k, false))
    .replace(/data-set-open="(\w+)" aria-selected="(true|false)"/g, (_, t) => `data-set-open="${t}" aria-selected="${t === k}"`)
    .replace(/<i class="lvl-pill [^"]*nav-plan">[^<]*<\/i>/, planPill());
  if (!['account', 'agprof'].includes(k) || SETX.edit || (k === 'agprof' && !S.me.agent)) h = h.replace('class="set-hedit" data-sethedit="1"', 'class="set-hedit" data-sethedit="1" hidden=""');
  if (old && old.open) { const tmp = document.createElement('div'); tmp.innerHTML = h; const nd = tmp.firstElementChild; old.innerHTML = nd.innerHTML; old.dataset.set = k } else { if (old) old.remove(); host.insertAdjacentHTML('beforeend', h); $('dlg-settings').showModal() }
  const b = $('dlg-settings').querySelector('.set-body'); if (b) b.scrollTop = scroll;
}
function renderSetApp() {
  const host = setHost(); const old = $('dlg-settings'); if (old) old.remove();
  host.insertAdjacentHTML('beforeend', SETT.app_list.replace(/<i class="lvl-pill [^"]*nav-plan">[^<]*<\/i>/, planPill()));
  $('dlg-settings').showModal();
}
function openSetSub(k) {
  SETX.set = k; const host = setHost(); const old = $('dlg-setsub');
  let head = SETT.app_subhead.replace('%SET%', k).replace('%TITLE%', esc(SET_TITLES[k] || ''));
  if (!['account', 'agprof'].includes(k) || SETX.edit || (k === 'agprof' && !S.me.agent)) head = head.replace(/<button type="button" class="set-hedit"[\s\S]*?<\/button>/, '');
  const h = `${head}<div class="fdlg-b">${setBody(k, true)}</div></dialog>`;
  if (old && old.open && old.dataset.set === k) { const tmp = document.createElement('div'); tmp.innerHTML = h; old.innerHTML = tmp.firstElementChild.innerHTML }
  else { if (old) old.remove(); host.insertAdjacentHTML('beforeend', h); $('dlg-setsub').showModal() }
  const dl = $('dlg-settings'); if (dl) dl.classList.add('under-dim');
}
const setRerender = () => isWeb() ? renderSetWeb() : openSetSub(SETX.set);

function multiPick(btn, items, sel, done) {
  const m = openPop(btn, items.map(([v, l]) => `<button type="button" role="menuitemcheckbox" data-mpk="${esc(v)}" aria-checked="${sel.includes(v)}" class="${sel.includes(v) ? 'on' : ''}"><span><b>${esc(l)}</b></span></button>`).join(''), { minW: 240 });
  m.addEventListener('click', e => { const b = e.target.closest('[data-mpk]'); if (!b) return; e.stopPropagation(); const v = b.dataset.mpk, i = sel.indexOf(v); if (i >= 0) sel.splice(i, 1); else sel.push(v); b.setAttribute('aria-checked', i < 0); b.classList.toggle('on', i < 0); done(sel, false) });
  m.parentElement.querySelector('[data-popscrim]').addEventListener('click', () => { closePops(); done(sel, true) }, { once: true });
}
async function uploadImg(file) { const r = await api('/api/uploads', { method: 'POST', body: file }); return r.url }

document.addEventListener('click', async e => {
  const t = e.target;
  const open = t.closest('[data-dgo="settings"],[data-mset],[data-about]');
  if (open) { e.preventDefault(); e.stopImmediatePropagation(); const w = $('drawerWrap'); if (w && !isWeb()) { /* keep the Me drawer under the sheet */ } openSettings(open.dataset.mset || (open.dataset.about ? 'about' : '')); return }
  if (!t.closest('#setWrap')) return;
  const so = t.closest('[data-set-open]');
  if (so) { SETX.edit = false; SETX.wards = null; if (isWeb()) { SETX.set = so.dataset.setOpen; renderSetWeb() } else openSetSub(so.dataset.setOpen); return }
  if (t.closest('[data-close-dlg]')) { const d = t.closest('dialog'); d.close(); d.remove(); if (d.id === 'dlg-setsub') { const dl = $('dlg-settings'); if (dl) dl.classList.remove('under-dim') } return }
  if (t.closest('[data-sethedit]')) { SETX.edit = true; setRerender(); return }
  if (t.closest('[data-sfcancel]')) { SETX.edit = false; SETX.wards = null; setRerender(); return }
  if (t.closest('[data-acsave]')) {
    const f = $('acForm'); try { S.me.account = (await api('/api/me', { method: 'PATCH', body: { name: f.name.value, phone: f.phone.value } })).account; SETX.edit = false; setRerender(); render(); toast('Saved') } catch (er) { toast(er.message) } return
  }
  if (t.closest('[data-acdel]')) {
    if (!await askConfirm('Delete your account? Your active listings will end and you will be signed out.', { title: 'Delete account', yes: 'Delete', danger: true })) return;
    try { await api('/api/me', { method: 'DELETE' }); document.querySelectorAll('#setWrap dialog').forEach(d => d.remove()); S.me = { account: null }; render() } catch (er) { toast(er.message) } return
  }
  if (t.closest('[data-logout]')) { document.querySelectorAll('#setWrap dialog').forEach(d => { d.close(); d.remove() }); return } /* auth.js signs out */
  const lg = t.closest('[data-lang]');
  if (lg) { try { S.me.account = (await api('/api/me', { method: 'PATCH', body: { lang: lg.dataset.lang } })).account; setRerender(); if (lg.dataset.lang !== 'en') toast('Saved · the app shows English for now') } catch (er) { toast(er.message) } return }
  const rm = t.closest('[data-regmulti]');
  if (rm) {
    const k = rm.dataset.regmulti;
    const items = k === 'wards' ? S.loc.wards.filter(w => w.city_id === SETX.city).map(w => [w.id, w.name]) : [['vi', 'Tiếng Việt'], ['en', 'English'], ['ko', '한국어'], ['ja', '日本語'], ['zh', '中文']];
    multiPick(rm, items, SETX[k], (sel, closed) => { SETX[k] = sel; if (closed) setRerender() }); return
  }
  const pk = t.closest('[data-pk-title="City"]');
  if (pk) {
    document.querySelectorAll('.pop-scrim,.pop-menu').forEach(x => x.remove());
    multiPick(pk, S.loc.cities.map(c => [c.id, c.name]), [SETX.city], (sel, closed) => { const v = sel.filter(x => x !== SETX.city)[0]; if (v) { SETX.city = v; SETX.wards = []; document.querySelectorAll('.pop-scrim,.pop-menu').forEach(x => x.remove()); setRerender() } else if (closed) setRerender() }); return
  }
  const cr = t.closest('[data-certrm]'); if (cr) { SETX.photos.splice(+cr.dataset.certrm, 1); setRerender(); return }
  if (t.closest('[data-sfprf]')) {
    const f = $('agp2Form');
    try { S.me = await api('/api/me/agent', { method: 'PUT', body: { cert_no: f.cert.value, company_name: f.regCo.value, cert_photos: SETX.photos, data: { city: SETX.city, wards: SETX.wards, langs: SETX.langs, bio: f.bio.value } } }); SETX.edit = false; SETX.wards = null; await loadAll(); setRerender(); render(); toast('Profile saved') } catch (er) { toast(er.message) } return
  }
  const lv = t.closest('[data-wllvl]');
  if (lv) {
    const p = (S.plans || []).find(x => x.id === lv.dataset.wllvl), r = document.querySelector(`input[data-wlp="${p.id}"]:checked`); if (!r) return;
    const m = +r.value, amt = p.price * m * (m === 12 ? .9 : m === 6 ? .95 : 1);
    if (!await askConfirm(`Switch to ${p.name} for ${m === 12 ? '1 year' : m + ' months'} (${vnd(amt)})? Test environment: no money is charged.`, { title: 'Change plan', yes: 'Confirm' })) return;
    try { S.me = await api('/api/me/plan', { method: 'POST', body: { plan: p.id, months: m } }); SETX.wl = false; await loadAll(); setRerender(); toast('Plan updated') } catch (er) { toast(er.message) } return
  }
  if (t.closest('[data-wlchg]')) { SETX.wl = !SETX.wl; setRerender(); return }
}, true);

document.addEventListener('change', async e => {
  const t = e.target;
  if (t.matches('input[data-wlp]')) { const b = document.querySelector(`[data-wllvl="${t.dataset.wlp}"]`); if (b) { b.disabled = false; const p = (S.plans || []).find(x => x.id === t.dataset.wlp), m = +t.value; b.textContent = `Choose · ${vnd(p.price * m * (m === 12 ? .9 : m === 6 ? .95 : 1))}` } return }
  if (t.matches('[data-acav]') && t.files[0]) { try { const url = await uploadImg(t.files[0]); S.me.account = (await api('/api/me', { method: 'PATCH', body: { avatar: url } })).account; setRerender(); render() } catch (er) { toast(er.message) } return }
  if (t.matches('#setWrap [data-ph-in]') && t.files.length) { try { for (const f of [...t.files].slice(0, 2 - SETX.photos.length)) SETX.photos.push(await uploadImg(f)); setRerender() } catch (er) { toast(er.message) } }
});
