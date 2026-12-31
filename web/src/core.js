'use strict';
/* PlatformS — lean rewrite. Markup and CSS classes follow the prototype exactly;
   data comes from the API (D1). Nothing is kept in localStorage except UI prefs. */
const IC = __IC__;
const ico = (k, sz = 22) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
const hsh = (a, b) => { let h = 2166136261; for (const ch of String(a) + '|' + b) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return Math.abs(h) };
const rng = seed => function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const PALETTES = [["#E4EFEA", "#C6DDD4", "#5E8C7E"], ["#ECE8F2", "#D6CFE5", "#7E72A3"], ["#F3ECE3", "#E3D4C1", "#9C7B55"], ["#E3EAF2", "#C8D5E4", "#5F7C9C"], ["#EFEDE3", "#DCD7C1", "#8B8160"]];
const OFFL = l => l.type === 'Office' || (l.type === 'Building' && !!l.usdM2);
const ART = new Map();
const art = l => { const k = l.id; if (!ART.has(k)) ART.set(k, artRaw(l)); return ART.get(k) };
const AV = {};
function avatarSVG(name) {
  if (AV[name]) return AV[name];
  const h = hsh(name, 'av'), bg = ['#FDE2C8', '#D9EAF7', '#E4F1D8', '#F7DDE3', '#EDE3F7', '#FFF1C2', '#D8F0EC', '#F4E0D0'][h % 8], skin = ['#F1C9A5', '#E0B089', '#C68C5A', '#F6D5B8', '#A86F45'][h % 5], hair = ['#2B1B12', '#4A2E1C', '#111', '#6B4A2B', '#8A6A4A', '#3A2A1A'][(h >> 3) % 6], shirt = ['#1A73E8', '#0E7C86', '#8A5A2B', '#D93025', '#1E3A5F', '#2E7D32', '#E8710A'][(h >> 5) % 7], f = (h >> 8) % 2;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='${bg}'/><path d='M8 64c0-14 10-22 24-22s24 8 24 22z' fill='${shirt}'/><circle cx='32' cy='27' r='13' fill='${skin}'/><path d='M19 26c0-9 6-15 13-15s13 6 13 15c-3-5-8-7-13-7s-10 2-13 7z' fill='${hair}'/>${f ? `<path d='M19 26c-1 6 0 10 2 13 1-6 1-10 0-13zM45 26c1 6 0 10-2 13-1-6-1-10 0-13z' fill='${hair}'/>` : ''}</svg>`;
  return AV[name] = 'data:image/svg+xml,' + encodeURIComponent(svg);
}
const VTICK = (z = 12) => `<svg class="vtick" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
function money(p, mode) {
  if (mode === 'buy' || p >= 1e9) { const b = p / 1e9; return (b >= 10 ? b.toFixed(1) : b.toFixed(2)).replace(/\.?0+$/, '') + 'B' }
  const m = p / 1e6; return (m >= 10 ? Math.round(m) : m.toFixed(1)).toString().replace(/\.0$/, '') + 'M';
}
const leaseLabel = m => +m < 12 ? (+m === 1 ? '1 month' : +m + ' months') : (+m % 12 ? +m + ' months' : (+m / 12) + ' year' + (+m > 12 ? 's' : ''));
const media = u => (window.__psMedia && window.__psMedia[u]) || u;
const utc = s => s ? new Date(String(s).replace(' ', 'T') + (String(s).length <= 19 ? 'Z' : '')) : null;
const daysAgo = s => { const d = utc(s); return d ? Math.max(0, Math.round((Date.now() - d) / 864e5)) : 0 };
const agoTx = d => d === 0 ? 'Today' : d < 30 ? d + 'd' : d < 365 ? Math.round(d / 30) + ' mo' : Math.round(d / 365) + 'y';

/* ── API ── */
async function api(path, opt = {}) {
  const isFile = opt.body instanceof Blob;
  const r = await fetch(path, { credentials: 'include', ...opt, headers: isFile ? { 'content-type': opt.body.type } : { 'content-type': 'application/json', ...(opt.headers || {}) }, body: opt.body && !isFile && typeof opt.body !== 'string' ? JSON.stringify(opt.body) : opt.body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || ('Error ' + r.status)), { status: r.status });
  return j;
}

/* ── state ── */
const S = { me: null, loc: { cities: [], wards: [], projects: [] }, mode: 'rent', city: 'hcm', listings: [], saved: [], tours: [], offers: [], threads: [], view: localStorage.getItem('ps-role') || '' };
const acct = () => S.me && S.me.account;
const myId = () => acct() && acct().id;
const isMgrAcct = () => acct() && acct().role !== 'user';
/* the prototype lets a manager switch to the user side ("Switch to User") */
const roleView = () => isMgrAcct() && S.view !== 'user' ? 'manage' : 'user';
const cityName = id => (S.loc.cities.find(c => c.id === id) || {}).name || '';
const wardName = id => (S.loc.wards.find(w => w.id === id) || {}).name || '';
const projName = id => ((S.loc.projects || []).find(x => x.id === id) || {}).name || '';
const CITY_SHORT = { hcm: 'HCM City', hn: 'Hà Nội', dn: 'Đà Nẵng', nt: 'Nha Trang', ha: 'Hội An', pq: 'Phú Quốc', dl: 'Đà Lạt', vt: 'Vũng Tàu' };

async function loadAll() {
  const [me, loc] = await Promise.all([api('/api/me'), S.loc.cities.length ? S.loc : api('/api/locations')]);
  S.me = me; S.loc = loc;
  if (!me.account) return;
  const jobs = [api('/api/threads').then(r => S.threads = r.threads), api('/api/my/tours').then(r => S.tours = r.tours), api('/api/my/offers').then(r => S.offers = r.offers), api('/api/my/saved').then(r => S.saved = r.saved).catch(() => S.saved = [])];
  if (isMgrAcct()) jobs.push(api('/api/my/properties').then(r => S.myProps = r.properties), api('/api/my/listings').then(r => { S.myListings = r.listings; S.plan = r.plan }));
  await Promise.all(jobs);
}

/* listing row from the API → the shape the prototype's card code reads */
function toL(x) {
  const d = x.prop_data || {}, t = (x.data && x.data.terms) || {};
  return {
    id: x.id, mode: x.market === 'sale' ? 'buy' : 'rent', title: x.title, name: x.prop_name, address: x.address,
    ward: wardName(x.ward_id), project: projName(x.project_id), type: x.kind, area: d.area_m2, beds: d.beds, baths: d.baths,
    price: x.price, minLease: t.min_lease_months || d.min_lease_months || 0, furnished: !!d.furnished, lat: x.lat, lng: x.lng,
    photos: d.photos || [], by: x.lister_name, byOwner: x.lister_mask === 'owner', days: daysAgo(x.starts_at), raw: x,
    floors: +d.floors || 3, tower: d.tower, aptNo: d.aptNo, propId: x.property_id
  };
}
const saved = id => S.saved.some(s => s.listing_id === id);

/* ── router: hash = #tab or #tab/id ── */
const route = () => { const [a, b] = location.hash.slice(1).split('/'); return { tab: a || (roleView() === 'manage' ? 'dash' : 'nsearch'), id: b } };
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h };
addEventListener('hashchange', () => render());
