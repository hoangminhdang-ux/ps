/* ── Saved, Asks, Me (prototype markup) ── */
const PIC = __PIC__;

/* Saved (prototype: .ap > h3.ap-sub + .lcs > .lc.lc-sr) */
function pageSaved(page) {
  setTitle('Saved');
  const L = S.saved;
  page.innerHTML = `<div class="ap"><h3 class="ap-sub">Saved &amp; Recent <small class="sv-n">${L.length}</small></h3><div class="lcs">${L.map(s => {
    const d = s.data || {}, mk = s.market === 'sale' ? 'sale' : 'rent', live = !!s.listing_id;
    const img = d.photos && d.photos[0] ? media(d.photos[0]) : artRaw({ id: hsh(s.listing_id || s.id, 'art') % 100000, type: s.kind, floors: +d.floors || 3 }, 0);
    const sp = [s.kind, d.area_m2 ? d.area_m2 + ' m²' : '', d.beds ? d.beds + ' BE' : '', d.baths ? d.baths + ' BA' : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('<i class="sp-dot">·</i>');
    const nm = s.parent_name ? `${s.name}, ${s.parent_name}` : (d.aptNo ? `${d.aptNo}${d.tower ? ', ' + d.tower : ''}` : s.name);
    return `<div class="lc lc-sr"><button type="button" class="lc-main"${live ? ` data-lst="${s.listing_id}"` : ''}><img src="${esc(img)}" alt=""><span class="lc-t"><b class="lc-nm">${esc(nm)}</b><small>${esc([projName(s.project_id), s.address].filter(Boolean).join(', '))}</small><span class="lc-sp"><span class="lst-specs">${sp}</span></span><em class="lc-pr"><span class="lf-pill lf-pill-w"><i class="lf-mk st-${live ? mk : 'grey'}">${mk === 'sale' ? 'Sale' : 'Rent'}</i><i class="lf-amt st-${live ? mk : 'grey'}">${live ? money(s.price, mk === 'sale' ? 'buy' : 'rent') : 'End'}</i></span></em></span></button><button type="button" class="lc-heart" data-unsave="${s.id}" aria-pressed="true" aria-label="Remove from saved">${PIC.lcheart}</button></div>`;
  }).join('') || '<p class="od-hint">Tap the heart on a listing to save it here.</p>'}</div></div>`;
}
PAGES.saved = p => pageSaved(p);

/* Asks (prototype community hub: .cm-page table) */
const askMkt = k => (k.data && k.data.market) === 'buy' || /\b(buy|mua)\b/i.test(k.body) ? 'buy' : 'rent';
const ASKBG = { rent: 'linear-gradient(180deg,#E3F2FD,#FFF7EC)', buy: 'linear-gradient(180deg,#FFF3E0,#FFF7EC)' };
const askBg = (k, size = 's') => { const m = askMkt(k); return `<div class="ask-bg ask-bg-${size} ask-bg-dark" style="background:var(--askpat) 0 0/180px 180px,${ASKBG[m]}"><i class="ask-mkt ask-mkt-${m}">To ${m === 'buy' ? 'Buy' : 'Rent'}</i><span>${esc(k.body)}</span></div>` };
const repTx = n => n ? `${n} repl${n === 1 ? 'y' : 'ies'}` : 'No replies yet';
async function pageAsks(page) {
  setTitle('Asks');
  const [A, G] = await Promise.all([api('/api/asks'), api('/api/agents').catch(() => ({ agents: [] }))]);
  const asks = A.asks, mine = asks.filter(k => k.user_id === myId()), people = asks.filter(k => k.user_id !== myId()), web = isWeb();
  const q = (S.askq || '').toLowerCase(), pp = q ? people.filter(k => k.body.toLowerCase().includes(q)) : people;
  const myc = k => `<button type="button" class="cm-myc" data-askopen="${k.id}"><span class="cm-myc-tx has-askbg">${askBg(k)}</span><span class="cm-myc-care"><span class="cm-repsum">${PIC.rep}${repTx(+k.replies)}</span></span><small class="cm-myc-ago">${agoTx(daysAgo(k.created_at)).replace('Today', 'now')}</small></button>`;
  const agents = G.agents.slice(0, 5).map(a => `<button type="button" class="ag-row" data-agp="${esc(a.id)}"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(a.name)}" alt=""><i class="pc-b pc-b-rate">Agent</i></span><span class="ag-row-t"><b class="ag-row-n">${esc(a.name)}</b><small class="ag-row-c">Agent${a.cert_no ? ' · ' + esc(a.cert_no) : ''}</small><small class="ag-row-co">${esc(a.company_name || '')}</small></span><span class="ag-row-st"><span class="ag-stat"><b>${a.listings}</b><small>listings</small></span><span class="ag-stat"><b>${a.replies}</b><small>replies</small></span></span></button>`).join('');
  const row = k => `<tr class="clt-tr cm-tr cm-pub cm-open-det" data-askopen="${k.id}"><td class="dm-tx"><span class="dm-txw"><span class="dm-txb has-askbg"><div class="ask-ph ask-ph-wf"><div class="ask-ph-trk"><div class="ask-ph-it ask-ph-frame">${askBg(k).replace('ask-bg-dark"', 'ask-bg-dark ask-bg-slide"')}</div></div></div></span></span></td><td class="dm-who"><span class="pc ag-box"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(k.user_name)}" alt=""></span><span class="pc-t ag-box-t"><b>${esc(k.user_name)}</b></span></span></td><td class="dm-st cm-care"><span class="cm-repsum">${PIC.rep}${repTx(+k.replies)}</span></td><td class="mg-jd">${agoTx(daysAgo(k.created_at)).replace('Today', 'now')}</td><td class="clt-act"></td><td class="cm-rep" colspan="5"><div class="cm-rhead cm-rsum"><span>${PIC.rep}${repTx(+k.replies)}</span><i class="cm-rsum-ch">${PIC.rsumch}</i></div></td></tr>`;
  page.innerHTML = `<div class="ap clt-page cm-page">${web ? `<div class="lf-sech lf-sech-tabs jb-sech dm-mebar cm-hubbar"><label class="inb-q hd-q pg-q">${PIC.q}<input id="jbQ" type="search" placeholder="Search asks" autocomplete="off" value="${esc(S.askq || '')}"></label><span class="cm-hubsp"></span><button type="button" class="lf-sel pp-proj" aria-haspopup="menu"><span>Sort</span><b>Latest</b>${PIC.sortch}</button></div>` : ''}<div class="pp-simple clt-wrap dm-wrap"><table class="pw-table mg-table clt-tab dm-tab"><thead><tr><th>Looking for</th><th>User</th><th>Status</th><th class="th-r">Created</th><th></th></tr></thead><tbody><tr class="cm-myrow" data-tidy="1"><td colspan="5"><div class="cm-th"><b>My Asks</b></div><div class="cm-mine"${web ? ` style="--cmn: ${Math.min(3, mine.length)};"` : ''}>${web ? `<div class="cm-myc cm-newc"><button type="button" class="cm-newc-big" data-dmnew="1"><span class="cm-newc-ic">${PIC.newc}</span><span class="cm-newc-l">Post new Ask</span></button></div>` : ''}${mine.map(myc).join('')}</div></td></tr><tr class="cm-seclab"><td colspan="5"><div class="cm-th"><b>People Asks</b></div></td></tr>${agents ? `<tr class="cm-agrow"><td colspan="5"><div class="cm-th"><b>Top Support Agents</b></div><div class="cm-agbox">${agents}</div></td></tr>` : ''}${pp.map(row).join('')}</tbody></table></div></div>`;
}
PAGES.cmhub = p => { pageAsks(p).catch(e => toast(e.message)) };

/* ask detail + replies, new ask: prototype fdlg sheets */
function sheetOpen(id, title, body, foot, cls = '') {
  const o = $(id); if (o) o.remove();
  $('ownerPage').insertAdjacentHTML('beforeend', `<dialog class="fdlg ${cls} as-sheet" id="${id}" aria-labelledby="${id}-t" tabindex="-1" style="--dlg-px: 20px;"><div class="fdlg-h"><h3 id="${id}-t">${title}</h3><button type="button" class="fdlg-x" data-close-dlg="" aria-label="Close">×</button></div><div class="fdlg-b">${body}</div>${foot ? `<div class="fdlg-foot">${foot}</div>` : ''}</dialog>`);
  const d = $(id); d.showModal(); dlgFit(d); return d;
}
/* prototype openMenu()/popPlace()/popIntoDlg(): one shared popup menu; lives inside the open dialog when opened from one */
function openPop(btn, html, o = {}) {
  closePops();
  const D = btn.closest('dialog[open]'), host = D || btn.closest('#drawerWrap') || document.body, sm = document.createElement('div'); /* inside the app Me drawer the pop must live in its layer */
  sm.className = 'pop-scrim'; sm.dataset.popscrim = '1'; sm.style.pointerEvents = 'auto'; host.appendChild(sm); requestAnimationFrame(() => sm.classList.add('in'));
  const el = document.createElement('div'); el.className = 'pop pop-menu ' + (o.cls || ''); el.setAttribute('role', 'menu'); el.innerHTML = html; el.style.position = 'fixed'; el.style.pointerEvents = 'auto'; host.appendChild(el);
  btn.setAttribute('aria-expanded', 'true');
  const r = btn.getBoundingClientRect(), w = Math.min(Math.max(r.width, o.minW || 220), innerWidth - 24); el.style.width = w + 'px';
  const dr = D ? D.getBoundingClientRect() : { left: 0, right: innerWidth }, left = Math.min(Math.max(dr.left + 12, o.center ? r.left + r.width / 2 - w / 2 : r.right - w), dr.right - w - 12); el.style.left = left + 'px'; el.style.setProperty('--arrow', (r.left + r.width / 2 - left) + 'px');
  const h = el.offsetHeight, below = innerHeight - r.bottom - 12, down = h <= below || below >= r.top;
  el.classList.add(down ? 'pop-down' : 'pop-up'); el.style.top = (down ? r.bottom + 8 : Math.max(12, r.top - 8 - h)) + 'px'; el.style.maxHeight = (down ? below : r.top - 20) + 'px'; el.style.overflowY = 'auto';
  if (D) { el.style.transform = 'none'; el.style.transition = 'none'; const g = el.getBoundingClientRect(), want = parseFloat(el.style.left), wt = parseFloat(el.style.top); if (Math.abs(g.left - want) > 1 || Math.abs(g.top - wt) > 1) { el.style.left = (want - (g.left - want)) + 'px'; el.style.top = (wt - (g.top - wt)) + 'px' } el.style.transform = ''; el.style.transition = '' }
  requestAnimationFrame(() => el.classList.add('in'));
  return el;
}
function openMenu(btn, items, onPick, o = {}) {
  const el = openPop(btn, items.map(it => it.head ? `${it.sep ? '<i class="pm-sep"></i>' : ''}<span class="pm-head">${esc(it.head)}</span>` : `${it.sep ? '<i class="pm-sep"></i>' : ''}<button type="button" role="menuitem" data-menu-k="${esc(it.k)}"${it.dis ? ' disabled aria-disabled="true"' : ''} aria-checked="${!!it.on}" class="${it.danger ? 'danger ' : ''}${it.on ? 'on' : ''}"><span>${it.ic ? '<span class="pc-lock">' + ico(it.ic, 16) + '</span>' : ''}<b>${esc(it.l)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.rad ? `<i class="pm-rad${it.on ? ' on' : ''}"></i>` : ''}</button>`).join(''), o);
  el.addEventListener('click', e => { const b = e.target.closest('[data-menu-k]'); if (!b) return; e.stopPropagation(); closePops(); onPick(b.dataset.menuK) });
  return el;
}
/* prototype askConfirm(): shared confirm sheet (resolves true / false) */
function askConfirm(msg, o = {}) {
  return new Promise(res => {
    const d = sheetOpen('dlg-confirm', esc(o.title || 'Are you sure?'), `<p class="cf-msg">${esc(msg)}</p><div class="cf-act">${o.only ? '' : `<button type="button" class="btn ghost" data-cf="no">${esc(o.no || 'Cancel')}</button>`}<button type="button" class="btn${o.danger ? ' danger' : ''}" data-cf="yes">${esc(o.yes || 'Yes')}</button></div>`, '', 'pick-sheet cf-center');
    let done = false; const fin = ok => { if (done) return; done = true; if (d.open) d.close(); d.remove(); res(ok) };
    d.addEventListener('click', e => { const b = e.target.closest('[data-cf]'); if (b) { e.stopPropagation(); fin(b.dataset.cf === 'yes'); return } if (e.target.closest('[data-close-dlg]')) { e.stopPropagation(); fin(false) } });
    d.addEventListener('close', () => fin(false));
  });
}
/* prototype fsForms() + dlgPx(): app form sheets go full screen; --dlg-px follows the dialog padding */
function dlgFit(d) {
  if (!isWeb() && !/^(dlg-chat|dlg-qbf|dlg-settings|dlg-setsub)$/.test(d.id)) {
    const has = !!d.querySelector('textarea, input:not([type=hidden]):not([type=search]):not([type=checkbox]):not([type=radio]):not([type=range])') || d.classList.contains('tf-sheet') || /^dlg-(nl|cl|qprop|claim|agcl|dist|chconn)$/.test(d.id);
    d.classList.toggle('fs-form', has); if (has) d.style.setProperty('--fpx', (parseFloat(getComputedStyle(d).paddingLeft) || 0) + 'px');
  }
  d.style.setProperty('--dlg-px', getComputedStyle(d).paddingLeft);
}
async function openAsk(id) {
  try {
    const A = (await api('/api/asks')).asks.find(k => k.id === id), R = (await api(`/api/asks/${id}/replies`)).replies;
    const mine = A.user_id === myId();
    const body = `<div class="tpk-post bk-post"><div class="tpk-who"><img class="avatar" src="${avatarSVG(A.user_name)}" alt=""><span class="bk-who-t"><b>${esc(A.user_name)}</b></span></div>${askBg(A, 'm')}</div><div class="cm-th" style="margin-top:14px"><b>${repTx(R.length)}</b></div><div class="ch-msgs">${R.map(r => `<div class="ch-mrow them"><img class="avatar ch-mav" src="${avatarSVG(r.author_name)}" alt=""><span class="ch-mcol"><div class="bub them"><span>${esc(r.body)}</span><small>${hm(r.created_at)}</small></div><small class="ch-who">${esc(r.author_name)}${r.is_agent ? ' · Agent' : ''}</small></span></div>`).join('')}</div>`;
    const foot = mine ? '' : `<form class="ch-comp" id="askReply" data-ask="${id}"><input name="t" placeholder="Reply to ${esc(A.user_name)}…" autocomplete="off"><button type="submit" class="btn" aria-label="Send">${LIC.send}</button></form>`;
    sheetOpen('dlg-ask', 'Ask', body, foot, 'tf-sheet tpk-sheet');
  } catch (e) { toast(e.message) }
}
function newAsk() {
  const a = acct();
  sheetOpen('dlg-dmnew', 'New Ask', `<div class="tpk-post bk-post"><div class="tpk-who">${myAv()}<span class="bk-who-t"><b>${esc(a.name)}</b></span></div><div class="pill-tabs" role="tablist" style="margin:6px 0 10px">${[['rent', 'To Rent'], ['buy', 'To Buy']].map(([k, l], i) => `<button type="button" role="tab" class="pill-tab" data-askm="${k}" aria-selected="${!i}">${l}</button>`).join('')}</div><textarea class="tpk-ta iq-ta" id="askBody" rows="5" maxlength="600" placeholder="What are you looking for? e.g. 2 beds in Thảo Điền under 25M, from January"></textarea></div>`,
    `<div class="st-foot ld-foot tpk-foot"><div class="st-foot-main"><button type="button" class="btn tpk-postb" data-asksend="1">Post Ask</button></div></div>`, 'tf-sheet tpk-sheet bk-post-sheet');
}

/* Me (app): the prototype drawer (.drawer-wrap.open) */
function pageMe(page) {
  if (isWeb()) { go(''); return }
  const a = acct(), mgr = roleView() === 'manage', c = counts(), plan = (S.me.plan && S.me.plan.id) || '';
  let h = mgr ? `__MDRAWER__` : `__UDRAWER__`;
  h = h.split('Vu Le').join(esc(a.name)).replace(/<span class="avatar">VL<\/span>/g, `<span class="avatar">${esc(initials(a.name))}</span>`)
    .replace(/tier-max nav-plan">Max</g, `tier-${plan || 'trial'} nav-plan">${esc(plan ? plan[0].toUpperCase() + plan.slice(1) : 'Trial')}<`)
    .replace(/(data-dgo="saved"[^>]*>.*?<i class="ch-dot">)\d+/s, `$1${c.saved}`).replace(/<i class="ch-dot">53<\/i>/g, c.unread ? `<i class="ch-dot">${c.unread}</i>` : '').replace(/(data-dgo="mylst".*?<i class="ch-dot">)\d+/s, `$1${c.lst}`);
  if (!isMgrAcct()) h = h.replace(/<div class="drawer-rtabs".*?<\/div>/s, '').replace(/<button type="button" class="m2-swbtn".*?<\/button>/s, '').replace(/<button type="button" class="m2-asrole".*?<\/button>/s, '');
  const w = document.querySelector('.screen'); const old = $('drawerWrap'); if (old) old.remove();
  w.insertAdjacentHTML('beforeend', `<div id="drawerWrap" class="drawer-wrap open" data-m2o="1">${h}</div>`);
  /* the page under the drawer stays the tab's home, as in the prototype */
  const home = mgr ? PAGES.dash : PAGES.search; if (home) home(page, $('hdTools'));
}
PAGES.me = p => pageMe(p);

document.addEventListener('click', async e => {
  const t = e.target;
  const u = t.closest('[data-unsave]'); if (u) { try { await api('/api/saved/' + u.dataset.unsave, { method: 'DELETE' }); S.saved = (await api('/api/my/saved')).saved; render(); toast('Removed from Saved') } catch (err) { toast(err.message) } return }
  const ao = t.closest('[data-askopen]'); if (ao) { openAsk(ao.dataset.askopen); return }
  if (t.closest('[data-dmnew]')) { newAsk(); return }
  const m = t.closest('[data-askm]'); if (m) { m.parentElement.querySelectorAll('[data-askm]').forEach(b => b.setAttribute('aria-selected', String(b === m))); return }
  if (t.closest('[data-asksend]')) { const b = ($('askBody') || {}).value || '', mk = (document.querySelector('[data-askm][aria-selected="true"]') || {}).dataset; try { await api('/api/asks', { method: 'POST', body: { body: b, data: { market: mk ? mk.askm : 'rent' } } }); $('dlg-dmnew').remove(); toast('Ask posted'); render() } catch (err) { toast(err.message) } return }
  if (t.closest('dialog [data-close-dlg]')) { const d = t.closest('dialog'); if (d && !['dlg-lst', 'dlg-inbox', 'dlg-chat'].includes(d.id)) { d.close(); d.remove() } return }
  const dg = t.closest('#drawerWrap [data-dgo]'); if (dg) { const w = $('drawerWrap'); if (w) w.remove() }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'askReply') return; e.preventDefault();
  const f = e.target, v = f.t.value.trim(); if (!v) return;
  try { await api(`/api/asks/${f.dataset.ask}/replies`, { method: 'POST', body: { body: v } }); openAsk(f.dataset.ask); toast('Reply sent') } catch (err) { toast(err.message) }
});
document.addEventListener('input', e => { if (e.target.id === 'jbQ') { S.askq = e.target.value; clearTimeout(S._aq); S._aq = setTimeout(render, 250) } });
