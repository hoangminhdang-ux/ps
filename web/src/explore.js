/* ── Explore (prototype: nsearchHTML web / zs sheet app, zcard, zToolsHTML, zQuickRow) ── */
const LF = window.L;
const QUICK = { rent: [['apt', 'Apartment', 'bldg'], ['projects', 'Projects', 'city'], ['house', 'House', 'home'], ['villa', 'Villa', 'villa'], ['studio', 'Studio', 'sofa'], ['short', 'Short Stay', 'clock'], ['long', 'Long Stay', 'cal'], ['furnished', 'Furnished', 'bed'], ['pet', 'Pet friendly', 'heart'], ['pool', 'Pool', 'drop'], ['office', 'Office', 'brief'], ['shop', 'Shop', 'store'], ['fnb', 'Restaurant', 'fork'], ['lux', 'Luxury', 'gem']],
  buy: [['apt', 'Apartment', 'bldg'], ['projects', 'Projects', 'city'], ['house', 'House', 'home'], ['villa', 'Villa', 'villa'], ['studio', 'Studio', 'sofa'], ['duplex', 'Duplex', 'grid'], ['penthouse', 'Penthouse', 'star'], ['pool', 'Pool', 'drop'], ['office', 'Office', 'brief'], ['shop', 'Shop', 'store'], ['fnb', 'Restaurant', 'fork'], ['wh', 'Warehouse', 'truck'], ['lux', 'Luxury', 'gem'], ['noxh', 'NOXH', 'key']] };
const Q_KIND = { apt: 'Apartment', house: 'House', villa: 'Villa', studio: 'Studio', duplex: 'Duplex', penthouse: 'Penthouse', office: 'Office', shop: 'Shophouse' };
const zQuickRow = () => `<div class="zs-qfw zs-tiles"><div class="zs-qf" data-tslide="1">${QUICK[S.mode].map(([k, l, ic]) => `<button type="button" class="zs-tile zt-${k}${S.zq === k ? ' on' : ''}" data-zq="${k}" aria-pressed="${S.zq === k}"><span class="zs-tic">${ico(ic, 21)}</span><span class="zs-tl">${l}</span></button>`).join('')}</div><div class="zs-tbar"><i></i></div></div>`;
const zToolsHTML = () => `<div class="zs-tools"><span class="zs-tl"><button type="button" class="zs-round zs-fbtn" data-zward="1" aria-label="Ward">${ico('pin', 15)}<span>Ward</span></button><button type="button" class="zs-round zs-fbtn" data-zproj="1" aria-label="Project">${ico('brief', 15)}<span>Project</span></button><button type="button" class="zs-round zs-fbtn" data-zfilter="1" aria-label="Property type"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 4v6M6 14v6M12 4v2M12 10v10M18 4v10M18 18v2M4 12h4M10 8h4M16 16h4"/></svg><span>Type</span></button><button type="button" class="zs-round zs-fbtn" data-zprice="1" aria-label="Price">${ico('tag', 15)}<span>Price</span></button><button type="button" class="zs-round zs-fbtn" data-zmore="1" aria-label="More filters" title="More filters">${ico('dots', 18)}</button></span></div>`;

function zcTileBg(l) { const lat = +l.lat, lng = +l.lng; if (!lat || !lng) return ''; const z = 15, n = 2 ** z, xf = (lng + 180) / 360 * n, r = lat * Math.PI / 180, yf = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n, x = Math.floor(xf), y = Math.floor(yf), px = (xf - x) * 256, py = (yf - y) * 256, sd = 'abc'[(x + y) % 3]; return `background:#e9eef3 url(https://${sd}.tile.openstreetmap.de/${z}/${x}/${y}.png) no-repeat ${Math.round(23 - px)}px ${Math.round(23 - py)}px/256px 256px` }
const pcBadge = role => role === 'Agent' ? '<i class="pc-b pc-b-rate">Agent</i>' : role === 'Owner' ? '<i class="pc-b pc-b-own">Owner</i>' : '';
const pcLine = role => role === 'Owner' ? '<small class="ag-unver">Not Verified</small>' : role === 'Agent' ? '<small>Agent</small>' : '';
const personCardHTML = (nm, role) => `<span class="pc ag-box"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(nm)}" alt="">${pcBadge(role)}</span><span class="pc-t ag-box-t"><b>${esc(nm)}</b>${pcLine(role)}</span></span>`;
const cover = l => l.photos[0] ? media(l.photos[0]) : art({ ...l, id: hsh(l.id, 'art') % 100000 });

function zcard(l) {
  const on = saved(l.id), rent = l.mode !== 'buy';
  const ph = `<div class="zc-ph"><button type="button" class="zc-phb" data-lst="${l.id}"><img src="${esc(cover(l))}" alt="" decoding="async"></button>${l.lat && l.lng ? `<button type="button" class="zc-mapb" data-zcmap="${l.id}" aria-label="Show on map"><span class="zc-mapt" style="${zcTileBg(l)}">${ico('pin', 16)}</span></button>` : ''}<button type="button" class="zc-arr zc-prev" data-zarr="-1" data-zid="${l.id}" aria-label="Previous photo">‹</button><button type="button" class="zc-arr zc-next" data-zarr="1" data-zid="${l.id}" aria-label="Next photo">›</button>`;
  const heart = `<button type="button" class="zc-heart" data-heart="${l.id}" aria-pressed="${on}" aria-label="${on ? 'Saved' : 'Save'}">${ico('heart', 18)}</button>`;
  const nm = String(l.name || '').replace(/^(Apartment|Studio|Duplex|Penthouse|Commercial|Shophouse|Office|Villa|House|Townhouse|Shop)\s+(?=\S)/i, '');
  const fx = l.furnished ? 'Furnished' : 'Empty';
  return `<div class="zc">${ph}${heart}</div>
    <button type="button" class="zc-info zc-v3" data-lst="${l.id}">
      <span class="z3-t">${esc(l.title)}</span>
      <span class="z3-a">${ico('pin', 13)}<span>${nm && nm !== l.address ? `<b>${esc(nm)}</b> · ` : ''}${esc([l.project, `${l.address}${l.ward ? ', ' + l.ward : ''}`].filter(Boolean).join(' · '))}</span></span>
      <span class="z3-s">${[l.type ? esc(l.type) : '', l.area ? `${l.area} m²` : '', l.beds ? `${l.beds} BR` : '', l.baths ? `${l.baths} BA` : ''].filter(Boolean).join(' · ')}</span>
      <span class="z3-p"><em class="zc-pr m-${l.mode}">${money(l.price, l.mode)}</em>${rent ? `<small>/month${+l.minLease ? ` · Min ${leaseLabel(l.minLease)}` : ''}</small>` : (+l.price && +l.area ? `<small>· ${money(l.price / l.area, 'rent')}/m²</small>` : '')}${rent ? `<span class="lst-furnbadge top z3-fb ${l.furnished ? 'full' : 'none'}">${fx}</span>` : ''}</span>
      ${l.by ? `<span class="zc-byrow z3-by"><span class="zc-byw">${personCardHTML(l.by, l.byOwner ? 'Owner' : 'Agent')}</span><time>${agoTx(l.days)}</time></span>` : ''}
    </button>
    </div>`;
}

/* filters the prototype applies client-side on the loaded set */
function zFiltered() {
  let a = S.listings;
  const k = Q_KIND[S.zq];
  if (k) a = a.filter(l => l.type === k);
  if (S.zq === 'furnished') a = a.filter(l => l.furnished);
  if (S.zq === 'projects') a = a.filter(l => l.project);
  if (S.q) { const q = S.q.toLowerCase(); a = a.filter(l => [l.title, l.name, l.address, l.project, l.ward].join(' ').toLowerCase().includes(q)) }
  return a;
}
async function loadListings() {
  const r = await api(`/api/listings?market=${S.mode === 'buy' ? 'sale' : 'rent'}&city=${S.city}&per=50`);
  S.listings = r.listings.map(toL); S.lsig = S.mode + S.city;
}

const locLabel = () => `${CITY_SHORT[S.city] || cityName(S.city)} · ${S.mode === 'buy' ? 'Sale' : 'Rent'}`;
function webHdrTools() {
  return `<div class="ns-hdr zs-top"><div class="zs-pill"><div class="zs-city zs-mode" data-mode="${S.mode}"><div class="ptabs u-tabs zs-modetabs" role="tablist"><button type="button" role="tab" data-zmode="rent" aria-selected="${S.mode === 'rent'}">For Rent</button><button type="button" role="tab" data-zmode="buy" aria-selected="${S.mode === 'buy'}">For Sale</button></div></div></div><span class="ns2-loc"><button type="button" class="m2-loc m2-loc-${S.mode}" data-m2loc="1" aria-haspopup="dialog"><span>${esc(locLabel())}</span></button></span><div class="ns2-hbox"><form class="ns-box" id="nsForm" onsubmit="return false"><div class="ns-row"><div class="ns-pill"><span class="zs-sic">${ico('search', 18)}</span><input id="nsq" type="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Area, building, or what you need — e.g. 2 beds in Thảo Điền under 25M" value="${esc(S.q || '')}" aria-label="Search"><span class="ns-acts"><button type="button" class="ns-ib ns-send ns-go" data-nssearch="1" aria-label="Search" title="Search">${ico('arrow', 18)}</button></span></div><button type="button" class="ns-fbtn ns2-swap" data-ns2swap="1" title="Swap map and list" aria-label="Swap map and list"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/></svg></button></div>

</form></div></div>`;
}
function exploreWeb(page, tools) {
  tools.dataset.tab = 'nsearch';
  tools.innerHTML = webHdrTools();
  const L = zFiltered();
  page.innerHTML = `<div class="ns-page ns2 has-rail" data-ns2v="${S.ns2v || 'map'}"><aside class="ns2-rail" aria-label="Categories">${zQuickRow()}</aside><div class="ap ns-top"></div><div class="ns-wrap"><div id="zmap">__WEB_FULLBTN__</div><div class="ap ns-ap"><div id="zsList" class="zs-list ns-zlist zmas" data-mix="1">${zToolsHTML()}${zQuickRow()}<div class="zs-need"></div>${L.map(zcard).join('')}${L.length ? '' : '<p class="od-hint" style="text-align:center;margin:8px 0 16px">No listings match yet</p>'}</div></div></div></div>`;
  masonry(); drawMap(L);
}
function exploreApp(page) {
  const L = zFiltered();
  page.innerHTML = `<div class="zs" data-qp="" data-zqt="" data-sheet="full" data-mapv="0" data-filt="0" style="--zfade: 1; --zhdr: 60px;" data-m2v="${S.m2v || 'list'}"><div id="zmap"></div><div class="zs-fade"></div>
    ${APP_ZSTOP().replace('HCM City · Rent', esc(locLabel())).replace('m2-loc-rent', 'm2-loc-' + S.mode)}
    __APP_MID__<div class="zs-sheet"><div class="zs-grab" data-zgrab="1"><span></span></div><div class="zs-list" id="zsList" data-mix="1" data-zswipe="1">__APP_SBOX__${zToolsHTML()}${zQuickRow()}<div class="zs-need"></div>${L.map(zcard).join('')}${L.length ? '' : '<p class="od-hint" style="text-align:center;margin:8px 0 16px">No listings match yet</p>'}</div></div>__APP_TAIL__</div>`;
  if ((S.m2v || 'list') === 'map') drawMap(L);
}
const APP_ZSTOP = () => `__APP_ZSTOP__`;

/* web masonry: same rule as the prototype (row span = card height + gap) */
function masonry() {
  const Lst = $('zsList'); if (!Lst || !isWeb()) return;
  const fit = el => { el.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil(el.getBoundingClientRect().height + 14)) };
  const ro = new ResizeObserver(es => requestAnimationFrame(() => es.forEach(e => fit(e.target))));
  [...Lst.children].forEach(c => { ro.observe(c); fit(c) });
}
let MAP = null;
function drawMap(list) {
  const el = $('zmap'); if (!el || !LF) return;
  if (MAP) { try { MAP.remove() } catch (_) { } MAP = null }
  const pts = list.filter(l => l.lat && l.lng);
  MAP = LF.map(el, { zoomControl: false, attributionControl: true }).setView(pts.length ? [pts[0].lat, pts[0].lng] : [10.79, 106.72], 13);
  LF.tileLayer('https://{s}.tile.openstreetmap.de/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(MAP);
  pts.forEach(l => LF.marker([l.lat, l.lng], { icon: LF.divIcon({ className: '', html: `<span class="zpin zpin-l zpin-pr m-${l.mode}">${money(l.price, l.mode)}</span>`, iconSize: null }) }).on('click', () => go('lst/' + l.id)).addTo(MAP));
  if (pts.length > 1) MAP.fitBounds(pts.map(l => [l.lat, l.lng]), { padding: [40, 40], maxZoom: 15 });
}

async function explore(page, tools) {
  if (S.lsig !== S.mode + S.city) { page.innerHTML = ''; await loadListings() }
  isWeb() ? exploreWeb(page, tools) : exploreApp(page);
}
PAGES.nsearch = PAGES.search = (p, t) => explore(p, t).catch(e => toast(e.message));

document.addEventListener('click', async e => {
  const t0 = e.target;
  const lc = t0.closest('[data-m2loc]'); if (lc) { e.stopPropagation(); openMenu(lc, [{ head: 'Looking to' }, { k: 'm:rent', l: 'Rent', on: S.mode !== 'buy', rad: 1 }, { k: 'm:buy', l: 'Buy', on: S.mode === 'buy', rad: 1 }, { head: 'City', sep: 1 }, ...S.loc.cities.map(c => ({ k: 'c:' + c.id, l: c.name, on: S.city === c.id, rad: 1 }))], v => { const [k, x] = v.split(':'); if (k === 'm') S.mode = x; else S.city = x; S.zq = ''; render() }); return }
  const sb = t0.closest('[data-m2sbq]'); if (sb && !sb.querySelector('input')) { sb.querySelector('span').outerHTML = `<input id="nsq" type="search" autocomplete="off" value="${esc(S.q || '')}" placeholder="Search anything…" style="border:0;outline:0;background:none;font:inherit;flex:1;min-width:0">`; $('nsq').focus(); return }
  if (t0.closest('[data-weblang]')) { e.preventDefault(); openSettings('lang'); return }
  const ar = t0.closest('[data-asrole]'); if (ar) { S.view = ar.dataset.asrole === 'user' ? 'user' : ''; localStorage.setItem('ps-role', S.view); FRAME = ''; location.hash = ''; render(); return }
});
document.addEventListener('click', async e => {
  const t = e.target;
  const zq = t.closest('[data-zq]'); if (zq) { S.zq = S.zq === zq.dataset.zq ? '' : zq.dataset.zq; render(); return }
  const zm = t.closest('[data-zmode]'); if (zm) { S.mode = zm.dataset.zmode; S.zq = ''; render(); return }
  const sw = t.closest('[data-ns2swap]'); if (sw) { S.ns2v = (S.ns2v || 'map') === 'map' ? 'list' : 'map'; const pg = document.querySelector('.ns-page.ns2'); if (pg) pg.dataset.ns2v = S.ns2v; return }
  const zv = t.closest('[data-zv2]'); if (zv) { S.m2v = zv.dataset.zv2; render(); return }
  const h = t.closest('[data-heart]'); if (h) {
    e.stopPropagation(); const l = S.listings.find(x => x.id === h.dataset.heart) || (S.xl || {})[h.dataset.heart]; if (!l) return;
    const on = saved(l.id);
    try { await api('/api/saved/' + l.propId, { method: on ? 'DELETE' : 'PUT' }); S.saved = (await api('/api/my/saved')).saved; h.setAttribute('aria-pressed', String(!on)); toast(on ? 'Removed from Saved' : 'Saved') } catch (err) { toast(err.message) }
    return;
  }
  const g = t.closest('[data-nssearch]'); if (g) { S.q = ($('nsq') || {}).value || ''; render(); return }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nsq') { e.preventDefault(); S.q = e.target.value; render() } });
