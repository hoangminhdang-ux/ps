/* ── company page (#teampg/<companyId>) + agent page (#agentpg/<accountId>) — prototype markup: tm-page / agp-page ── */
const FLAGS = __FLAG__;
const langFlag = x => { const k = FLAGS.LANG_FLAG[String(x || '').trim().toLowerCase()]; return k && FLAGS.FLAG[k] ? FLAGS.FLAG[k] : '' };
const TCOL = ['#1A73E8', '#0F8A4B', '#7C3AED', '#C2410C', '#0E7490', '#B42318'];
const coColor = id => TCOL[hsh(id, 'co') % TCOL.length];
const coInit = n => String(n || '').split(' ').map(x => x[0]).join('').slice(0, 3).toUpperCase();
const coLogo = (c, sz = 44) => c.logo ? `<img class="tm-logo" src="${esc(media(c.logo))}" alt="${esc(c.name)} logo" style="width:${sz}px;height:${sz}px">`
  : `<span class="tm-logo" style="width:${sz}px;height:${sz}px;--tc:${coColor(c.id)};font-size:${Math.round(sz * .4)}px">${esc(coInit(c.name))}</span>`;
const coPill = c => c.status === 'verified' ? `<i class="co-pill co-ok">${ico('check', 11)} Verified</i>` : c.status === 'suspended' ? '<i class="co-pill co-bad">Suspended</i>' : '<i class="co-pill co-wait">Waiting approval</i>';
const agCert = a => a.status === 'verified' ? `<span class="ld-cert ok">${VTICK(12)} Verified</span> · ${esc(a.cert_no)}` : '<span class="ld-cert no">Not verified</span>';
const plural = (n, w) => `<span class="tm-cnt"><b>${n}</b> ${w}${n === 1 ? '' : 's'}</span>`;
const agBox = a => `<span class="pc ag-box rq-open" data-agopen="${esc(a.id)}" role="link" title="Agent profile"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(a.name)}" alt="">${pcBadge('Agent')}</span><span class="pc-t ag-box-t"><b>${esc(a.name)}</b><small>Agent${a.cert_no ? ' · ' + esc(a.cert_no) : ''}</small></span></span>`;
const AGX = { mode: 'all', tab: 'lst', sort: 'lst', more: false, maps: [] };

function agxHeader(title) {
  try { document.body.classList.toggle('list-left', !!localStorage.getItem('ps-maplist')) } catch (_) { }
  const t = $('hdTitle'); t.className = 'hd-title hd-crumbs'; t.innerHTML = `<b>${esc(isWeb() ? title : 'Agents')}</b>`;
  $('hdTabs').innerHTML = `<span class="hd-seg hd-pt hd-bc"><button type="button" class="hd-bcl" data-bcgo="cmhub">Agents</button><i class="hd-bcs">/</i><span class="hd-ptitle">${esc(title)}</span></span>`;
  ['hdTmSave', 'hdAgSave'].forEach(k => { const b = $(k); if (b) b.style.display = 'none' }); /* saving agents / companies is not in the app yet */
}
const agxShown = L => { S.xl = S.xl || {}; L.forEach(l => S.xl[l.id] = l); const R = L.filter(l => l.mode === 'rent'), B = L.filter(l => l.mode === 'buy'), cur = AGX.mode; return { R, B, cur, show: cur === 'buy' ? B : cur === 'rent' ? R : L } };
const agxBar = (n, cur, key) => `<div class="tm-cbar">${plural(n, 'listing')}<span class="tm-cbar-r tm-ltools"><button type="button" class="tm-modepick tm-mode-${cur}" data-${key}="1" aria-haspopup="menu"><i class="tm-mdot"></i>${cur === 'rent' ? 'For Rent' : cur === 'buy' ? 'For Sale' : 'All listings'}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><button type="button" class="zs-swap" data-zswap="1" title="Swap list and map" aria-label="Swap list and map"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16V4m0 0L3 8m4-4 4 4M17 8v12m0 0 4-4m-4 4-4-4"/></svg></button></span></div>`;
const agxList = (show, mapId, empty) => `<div class="tm-lwrap"><div class="tm-map tm-lmap" id="${mapId}"></div><div class="tm-lcol">${show.length ? `<div class="zs-list tm-zl">${show.slice(0, AGX.more ? show.length : 24).map(zcard).join('')}</div>${show.length > 24 && !AGX.more ? `<button type="button" class="ag-more tm-more" data-agxmore="1"><span>Show ${show.length - 24} more listings</span>${ico('chev', 16)}</button>` : ''}` : `<p class="od-empty">${esc(empty)}</p>`}</div></div>`;
function agxMap(id, show) {
  AGX.maps.forEach(m => { try { m.remove() } catch (_) { } }); AGX.maps = [];
  const el = $(id); if (!el || !LF) return;
  const pts = show.filter(l => l.lat && l.lng);
  const m = LF.map(el, { zoomControl: false, attributionControl: true }).setView(pts.length ? [pts[0].lat, pts[0].lng] : [10.79, 106.72], 13);
  LF.tileLayer('https://{s}.tile.openstreetmap.de/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(m);
  pts.forEach(l => LF.marker([l.lat, l.lng], { icon: LF.divIcon({ className: '', html: `<span class="zpin zpin-l zpin-pr m-${l.mode}">${money(l.price, l.mode)}</span>`, iconSize: null }) }).on('click', () => go('lst/' + l.id)).addTo(m));
  if (pts.length > 1) m.fitBounds(pts.map(l => [l.lat, l.lng]), { padding: [40, 40], maxZoom: 16 });
  AGX.maps.push(m);
}
const kv = R => `<div class="tm-abkv">${R.filter(r => r[1]).map(([l, v]) => `<div><small>${l}</small><span>${v}</span></div>`).join('')}</div>`;
const agxWards = L => [...new Set(L.map(l => l.ward).filter(Boolean))];

/* ── company ── */
async function pageCompany(page) {
  const id = route().id; agxHeader('Company');
  let D; try { D = AGX.keep && AGX.co && AGX.co.company.id === id ? AGX.co : await api('/api/companies/' + encodeURIComponent(id)) } catch (e) { page.innerHTML = '<div class="ap"><p class="od-empty">Company not found.</p></div>'; return }
  if (!AGX.co || AGX.co.company.id !== id) { AGX.mode = 'all'; AGX.tab = 'lst'; AGX.more = false }
  AGX.co = D; AGX.keep = 0;
  const c = D.company, cd = c.data || {}, A = D.agents, L = D.listings.map(toL), { R, B, cur, show } = agxShown(L);
  const ver = A.filter(a => a.status === 'verified').length, tags = (cd.wards && cd.wards.length ? cd.wards.map(wardName) : agxWards(L)).slice(0, 10);
  const about = cd.description || `Real estate agency with ${A.length} agent${A.length === 1 ? '' : 's'} on PlatformS, ${ver} verified. Every agent here lists under their own name and certificate; the agency is where they work. ${L.length ? `${L.length} homes for rent and sale right now.` : 'New listings are on the way.'}`;
  const hero = `<section class="tm-hero" style="--tc:${coColor(c.id)}"><div class="tm-htint"></div>
    <div class="tm-hl"><div class="tm-hid">${coLogo(c, 52)}<div class="tm-hidt"><div class="tm-hname"><h2>${esc(c.name)}</h2>${coPill(c)}</div>
      <p class="tm-hmeta">${A.length} agents · ${L.length} listings</p></div></div>
      ${tags.length ? `<div class="tm-harea"><small>Working area</small><div class="lst-specs">${tags.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>` : ''}
      <p class="tm-habout">${esc(about)}</p>
      </div>
    <div class="tm-hpic tm-hpic-e"><span>${esc(coInit(c.name))}</span></div>
    </section>`;
  const tab = AGX.tab;
  const tabs = `<div class="tm-tabs"><div class="ul-seg tm-ctabs" role="tablist">${[['lst', 'Listings'], ['mb', 'Agents'], ['ab', 'About']].map(([k, l]) => `<button type="button" role="tab" class="seg-tab" data-agxtab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div></div>`;
  const nl = a => L.filter(l => l.raw.lister_id === a.id).length;
  const M = A.slice().sort(AGX.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => nl(b) - nl(a) || a.name.localeCompare(b.name));
  const bar = tab === 'lst' ? agxBar(show.length, cur, 'agxmode') : tab === 'mb' ? `<div class="tm-cbar">${plural(A.length, 'agent')}<span class="tm-cbar-r"><button type="button" class="lf-sel" data-agxsort="1" aria-haspopup="menu"><b>${AGX.sort === 'name' ? 'Name A–Z' : 'Most listings'}</b>${ico('chev', 14)}</button></span></div>` : '';
  const city = cd.city ? cityName(cd.city) : '';
  const content = tab === 'mb' ? `<div class="tm-mbwrap"><div class="tm-mbgrid">${M.map(a => `<div class="lst-card ld-card tm-mb tm-mb2">${agBox(a)}<span class="tm-mbn"><b>${nl(a)}</b><small>listing${nl(a) === 1 ? '' : 's'}</small></span></div>`).join('') || '<p class="od-empty">No agents in this company yet.</p>'}</div></div>`
    : tab === 'ab' ? `<div class="tm-abwrap co-ab"><div class="lst-card ld-card tm-ab tm-abt">${kv([['Legal name', esc(c.legal_name)], ['Tax code', esc(c.tax_code || '')], ['Status', coPill(c)], ['Head office', esc([cd.address, city].filter(Boolean).join(', '))], ['Phone', cd.phone ? `<a href="tel:${esc(cd.phone.replace(/\s/g, ''))}">${esc(cd.phone)}</a>` : ''], ['Email', cd.email ? `<a href="mailto:${esc(cd.email)}">${esc(cd.email)}</a>` : ''], ['Website', cd.website ? `<a href="https://${esc(cd.website.replace(/^https?:\/\//, ''))}" target="_blank" rel="noopener">${esc(cd.website)}</a>` : ''], ['Agents', String(A.length)], ['Listings', `${R.length} for rent · ${B.length} for sale`]])}</div></div>`
    : agxList(show, 'tmListMap', 'No listings here yet.');
  page.innerHTML = `<div class="ap tm-page">${hero}${tabs}${bar}${content}</div>`;
  if (tab === 'lst') setTimeout(() => agxMap('tmListMap', show), 30);
}

/* ── agent ── */
async function pageAgent(page) {
  const id = route().id; agxHeader('Agent');
  let D; try { D = AGX.keep && AGX.ag && AGX.ag.agent.id === id ? AGX.ag : await api('/api/agents/' + encodeURIComponent(id)) } catch (e) { page.innerHTML = '<div class="ap"><p class="od-empty">Agent not found.</p></div>'; return }
  if (!AGX.ag || AGX.ag.agent.id !== id) { AGX.mode = 'all'; AGX.more = false }
  AGX.ag = D; AGX.keep = 0;
  const a = D.agent, d = a.data || {}, L = D.listings.map(toL), { cur, show } = agxShown(L);
  const tags = (d.wards && d.wards.length ? d.wards.map(wardName) : agxWards(L)).filter(Boolean), langs = (d.langs && d.langs.length ? d.langs : ['Tiếng Việt']);
  const area = tags.length ? `<div class="agp-arow"><small>Area</small><div class="agp-area"><div class="lst-specs agp-astrip">${tags.map((x, i) => `<span${i > 4 ? ' hidden' : ''}>${esc(x)}</span>`).join('')}${tags.length > 5 ? `<button type="button" class="agp-amore" data-agpareas="1">+${tags.length - 5} more</button>` : ''}</div></div></div>` : '';
  const co = a.company_id ? `<button type="button" class="agp-corow" data-copen="${esc(a.company_id)}">${coLogo({ id: a.company_id, name: a.company_name, logo: a.company_logo }, 40)}<span class="agp-cot"><small>Company</small><b>${esc(a.company_name)}</b></span>${ico('chev', 18)}</button>` : '';
  const hero = `<section class="agp-hero2">
    <div class="agp-hl"><div class="agp-hid"><span class="agp-avw"><img class="avatar agp-av2" src="${avatarSVG(a.name)}" alt=""></span>
      <div class="agp-hidt"><h2>${esc(a.name)}</h2><p class="agp-sub agp-cert">${agCert(a)}</p></div></div>
      ${d.bio ? `<p class="agp-bio">${esc(d.bio)}</p>` : ''}</div>
    <aside class="agp-hr">
      <div class="agp-facts">${area}<div><small>Speaks</small><div class="lst-specs agp-langs">${langs.map(x => `<span>${langFlag(x)}${esc(x)}</span>`).join('')}</div></div>${co}</div></aside>
    </section>`;
  page.innerHTML = `<div class="ap tm-page agp-page">${hero}${agxBar(show.length, cur, 'agpmode')}${agxList(show, 'agpListMap', a.name + ' has no listings here yet.')}</div>`;
  setTimeout(() => agxMap('agpListMap', show), 30);
}
PAGES.teampg = p => { pageCompany(p).catch(e => toast(e.message)) };
PAGES.agentpg = p => { pageAgent(p).catch(e => toast(e.message)) };

document.addEventListener('click', e => {
  const t = e.target, pg = document.querySelector('.tm-page');
  const ao = t.closest('[data-agopen]'); if (ao && ao.dataset.agopen) { e.stopPropagation(); go('agentpg/' + ao.dataset.agopen); return }
  const ap = t.closest('[data-agp]'); if (ap) { go('agentpg/' + ap.dataset.agp); return }
  const co = t.closest('[data-copen]'); if (co) { e.preventDefault(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); go('teampg/' + co.dataset.copen); return }
  if (t.closest('#hdBack') && ['teampg', 'agentpg'].includes(route().tab)) { history.length > 1 ? history.back() : go(''); return }
  const bc = t.closest('[data-bcgo]'); if (bc) { go(bc.dataset.bcgo); return }
  if (!pg) return;
  const tb = t.closest('[data-agxtab]'); if (tb) { AGX.tab = tb.dataset.agxtab; AGX.keep = 1; render(); return }
  const mo = t.closest('[data-agxmode],[data-agpmode]'); if (mo) { openMenu(mo, [['all', 'All listings'], ['rent', 'For Rent'], ['buy', 'For Sale']].map(([k, l]) => ({ k, l, on: AGX.mode === k, rad: 1 })), v => { AGX.mode = v; AGX.more = false; AGX.keep = 1; render() }); return }
  const so = t.closest('[data-agxsort]'); if (so) { openMenu(so, [['lst', 'Most listings'], ['name', 'Name A–Z']].map(([k, l]) => ({ k, l, on: AGX.sort === k, rad: 1 })), v => { AGX.sort = v; AGX.keep = 1; render() }); return }
  if (t.closest('[data-agxmore]')) { AGX.more = true; AGX.keep = 1; render(); return }
  const am = t.closest('[data-agpareas]'); if (am) { am.parentNode.querySelectorAll('span[hidden]').forEach(s => s.hidden = false); am.remove(); return }
  if (t.closest('[data-zswap]')) { const on = document.body.classList.toggle('list-left'); try { localStorage.setItem('ps-maplist', on ? '1' : '') } catch (_) { } setTimeout(() => AGX.maps.forEach(m => m.invalidateSize()), 60) }
}, true);
