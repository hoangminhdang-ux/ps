/* ── shell: same DOM as the prototype (web: .webwrap sidebar; app: phone screen + m2bar) ── */
const NAVIC = __NAVIC__;
const isWeb = () => innerWidth >= 900;
/* tab ids are the prototype's, so body[data-tab] and every CSS hook match */
const NAV = {
  user: { web: [['nsearch', 'Explore'], ['cmhub', 'Asks'], ['ulog', 'Requests', 'req'], ['saved', 'Saved', 'saved'], ['activity', 'Inbox', 'unread']],
          app: [['search', 'Explore'], ['cmhub', 'Asks'], ['ulog', 'Requests', 'req'], ['activity', 'Inbox', 'unread'], ['me', 'Me']] },
  manage: { web: [['dash', 'Home'], ['home2', 'Properties', 'props'], ['mylst', 'Listings', 'lst'], 'sep', ['ulog', 'Requests', 'req'], ['activity', 'Inbox', 'unread']],
            app: [['dash', 'Home'], ['home2', 'Property'], ['mylst', 'Listing'], ['ulog', 'Request', 'req'], ['me', 'Me']] }
};
const TAB_ALIAS = { search: 'nsearch', nsearch: 'search' };
const counts = () => {
  const me = myId(), side = roleView();
  const req = side === 'manage' ? S.tours.filter(t => t.host_id === me && t.status === 'submitted').length + S.offers.filter(o => o.host_id === me && o.status === 'open').length
    : S.tours.filter(t => t.user_id === me).length + S.offers.filter(o => o.user_id === me).length;
  const unread = S.threads.filter(t => side === 'manage' ? t.host_id === me : t.user_id === me).reduce((n, t) => n + (+t.unread || 0), 0);
  return { req, unread, saved: S.saved.length, props: (S.myProps || []).filter(p => !p.parent_id).length, lst: (S.myListings || []).filter(l => l.state === 'active').length };
};
const n99 = n => n > 99 ? '99+' : n;

function webSideHTML(tab) {
  const side = roleView(), c = counts(), a = acct();
  const nav = NAV[side].web.map(x => x === 'sep' ? '<i class="drawer-sep"></i>' : `<button type="button" data-dgo="${x[0]}" aria-current="${tab === x[0]}">${NAVIC['w:' + x[0]] || ''}<span>${x[1]}</span>${x[2] && c[x[2]] ? `<i class="ch-dot">${c[x[2]]}</i>` : ''}</button>`).join('');
  return `<aside class="webside" id="webSide" aria-label="Menu"><aside class="drawer" aria-label="Menu">__DRAWER_H__
    <nav class="webscreen-nav drawer-nav">${side === 'manage' ? '<span class="drawer-sech">Manager</span>' : ''}${nav}</nav>
    ${isMgrAcct() ? `<button type="button" class="m2-swbtn side-swbtn" data-rolesw="${side === 'manage' ? 'user' : 'manage'}">__SWICON__<span>Switch to ${side === 'manage' ? 'User' : 'Manager'}</span></button>` : ''}<div class="drawer-f"><div class="drawer-acct" role="button" tabindex="0" data-dacct="1" aria-haspopup="menu" title="Switch demo account"><span class="avatar">${esc(initials(a && a.name))}</span><span class="drawer-who"><span class="drawer-nm">${esc(a ? a.name : 'Guest')}</span></span></div>__DRAWER_SET__</div></aside></aside>`;
}
function m2barHTML(tab) {
  const side = roleView(), c = counts();
  return `<nav id="m2bar" class="m2bar" aria-label="Main">${NAV[side].app.map(x => `<button type="button" data-m2="${x[0]}" aria-current="${tab === x[0]}">${NAVIC['a:' + x[0]] || ''}${x[2] && c[x[2]] ? `<i class="m2-n">${n99(c[x[2]])}</i>` : ''}<span class="m2-l">${x[1]}</span></button>`).join('')}</nav>`;
}
const headerHTML = () => `__HEADER__`;
/* body[data-tab] + extra classes exactly as the prototype sets them per screen */
function bodyTab(tab, web) {
  const m = { cmhub: 'community', mylst: 'home2', activity: web ? (roleView() === 'manage' ? 'dash' : 'nsearch') : 'activity', me: web ? 'nsearch' : (roleView() === 'manage' ? 'dash' : 'search') };
  const x = tab === 'cmhub' ? ' asks-pg' + (web ? ' wcard' : '') : (tab === 'home2' || tab === 'mylst') && web ? ' wcard' : tab === 'me' && !web ? ' drawer-open' : (tab === 'teampg' || tab === 'agentpg') && !web ? ' m2-full' : '';
  return { dt: m[tab] || tab, x };
}

/* mounts the frame once per (web/app × role); pages only replace #ownerPage / #hdTools */
let FRAME = '';
function frame(tab) {
  const web = isWeb(), side = roleView(), key = (web ? 'w' : 'a') + side, B = bodyTab(tab, web);
  document.documentElement.className = web ? 'm2-ready' : 'm2-early m2-ready';
  document.body.className = (web ? `app web wfa ns2-mapr ios-tab${side === 'manage' ? ' ordhl' : ''}` : `app ns2-mapr show-phone ios-tab m2${side === 'manage' ? ' ordhl' : ''}`) + B.x;
  Object.assign(document.body.dataset, { view: 'props', role: 'owner', screen: 'menu', tab: B.dt, rm: side === 'manage' ? 'agent' : 'user' });
  if (FRAME === key) { const nav = web ? document.querySelector('#webSide') : $('m2bar'); if (nav) nav.outerHTML = web ? webSideHTML(tab) : m2barHTML(tab); return }
  FRAME = key;
  document.body.innerHTML = (web
    ? `<div class="webwrap">${webSideHTML(tab)}<div class="webcol"><div class="websub"><div class="webtop-search" id="webSearchSlot"></div><div class="webtop-filt" id="webFiltSlot"></div><div class="websub-chips" id="webChipsSlot"></div></div><div class="webmain">${headerHTML()}<section id="ownWrap" class="ownwrap"><div class="owner-page" id="ownerPage"></div></section></div></div></div>`
    : `<div class="phonewrap"><div class="phone"><div class="screen"><div class="hbar"></div>${headerHTML()}<section id="ownWrap" class="ownwrap"><div class="owner-page" id="ownerPage"></div></section>${m2barHTML(tab)}</div></div></div>`)
    + `<div id="modal" class="modal"><div id="sheet" class="sheet"></div></div><div id="toast" class="toast"></div>`;
}
const setTitle = t => { $('hdTitle').textContent = t; $('hdTools').hidden = true };
let tt = 0;
function toast(t) { const e = $('toast'); if (!e) return; e.textContent = t; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 2200) }

const PAGES = {};
function render() {
  if (!acct()) return renderLogin();
  let { tab } = route();
  if (!isWeb() && tab === 'nsearch') tab = 'search';
  if (isWeb() && tab === 'search') tab = 'nsearch';
  frame(tab);
  const p = PAGES[tab] || PAGES[TAB_ALIAS[tab]];
  const tools = $('hdTools'), page = $('ownerPage');
  const dw = $('drawerWrap'); if (dw) dw.remove(); const hq = $('hdQ'); if (hq) hq.remove(); $('hdTitle').className = 'hd-title'; const lg = document.querySelector('header .logo'); if (lg) { lg.classList.remove('hd-logo-on'); const nm = lg.querySelector('.lg-name'); if (nm && !nm.querySelector('.lg-for')) nm.insertAdjacentHTML('beforeend', '<small class="lg-for"></small>') }
  const ib = $('hdInbox'); if (roleView() === 'manage' && !isWeb()) { const c = counts().unread; const h = `<button type="button" id="hdInbox" class="hd-inbox" data-hdinbox="1" aria-label="Inbox" aria-current="false">${MIC.inbox}${c ? `<i class="ch-dot">${n99(c)}</i>` : ''}</button>`; if (ib) ib.outerHTML = h; else document.querySelector('header').insertAdjacentHTML('beforeend', h) } else if (ib) ib.remove();
  tools.innerHTML = ''; tools.hidden = !['nsearch', 'search', 'activity'].includes(tab) || roleView() === 'manage'; const rg = $('hdReg'); if (rg) rg.hidden = !isWeb() || roleView() === 'manage'; const im = $('hdImport'); if (im) im.hidden = true; page.innerHTML = ''; $('hdTitle').textContent = ''; $('hdTabs').innerHTML = ''; ['hdTmSave', 'hdAgSave'].forEach(k => { const b = $(k); if (b) b.style.display = '' }); document.querySelectorAll('dialog[open]').forEach(d => { try { d.close() } catch (_) { } d.remove() });
  if (p) p(page, tools); else page.innerHTML = `<div class="ap"><p class="od-hint" style="padding:40px;text-align:center">Coming soon</p></div>`;
}
let lastWeb = null;
addEventListener('resize', () => { if (isWeb() !== lastWeb) { lastWeb = isWeb(); FRAME = ''; render() } });

document.addEventListener('click', e => {
  const t = e.target.closest('[data-dgo],[data-m2],[data-rolesw]');
  if (!t) return;
  if (t.dataset.rolesw) { S.view = t.dataset.rolesw === 'user' ? 'user' : ''; localStorage.setItem('ps-role', S.view); FRAME = ''; location.hash = ''; render(); return }
  go(t.dataset.dgo || t.dataset.m2);
});
