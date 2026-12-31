/* ── Inbox (prototype: web dialog#dlg-inbox .inb-3 list + pane; app page .inb-app + dialog#dlg-chat) ── */
const BIC = __BIC__;
const otherOf = t => t.host_id === myId() ? { id: t.user_id, nm: t.user_name, role: '' } : { id: t.host_id, nm: t.host_name, role: t.host_mask === 'owner' ? 'Owner' : 'Agent' };
const thName = t => t.parent_name ? t.prop_name : t.prop_name || '';
const shortT = s => { const d = utc(s); if (!d) return ''; const n = Date.now() - d; return n < 864e5 && d.getDate() === new Date().getDate() ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : n < 6 * 864e5 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
const kindsOf = t => { const k = []; if (S.tours.some(x => x.thread_id === t.id)) k.push('tour'); if (S.offers.some(x => x.thread_id === t.id)) k.push('inq'); return k };
const okIcon = k => `<i class="ch-ok ch-k-${k}" title="${k === 'tour' ? 'Tour' : 'Offer'}">${k === 'tour' ? BIC.oktour : BIC.okinq}<span class="ch-okt">${k === 'tour' ? 'Tour' : 'Offer'}</span></i>`;
const oks = t => { const k = kindsOf(t); if (!k.length) return ''; if (k.length === 1) return okIcon(k[0]); return `<span class="ch-oks" style="--okm:8px;--okn:1" title="Tour · Offer">${okIcon(k[0])}${okIcon(k[1]).replace('class="ch-ok ', 'class="ch-ok ch-okb ch-okb1 ')}</span>` };
const myThreadsL = () => S.threads.filter(t => roleView() === 'manage' ? t.host_id === myId() : t.user_id === myId());

function inbRows(cur) {
  const f = S.inbf || 'all', q = (S.inbq || '').toLowerCase();
  let th = myThreadsL().filter(t => f === 'all' || otherOf(t).role === f);
  if (q) th = th.filter(t => [otherOf(t).nm, thName(t), t.last_body].join(' ').toLowerCase().includes(q));
  const groups = []; const by = {};
  th.forEach(t => { const o = otherOf(t); if (!by[o.id]) { by[o.id] = { o, list: [] }; groups.push(by[o.id]) } by[o.id].list.push(t) });
  const av = o => `<span class="ch-avw ch-avw-pc"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(o.nm)}" alt="">${pcBadge(o.role)}</span></span>`;
  const rc = o => o.role === 'Owner' ? ' ch-own' : o.role === 'Agent' ? ' ch-agent' : '';
  return groups.map(({ o, list }) => {
    const un = list.reduce((n, t) => n + (+t.unread || 0), 0);
    if (list.length === 1) {
      const t = list[0]; if (t.last_data && t.last_data.card) t.last_data = t.last_data.card; const last = t.last_body ? (t.last_data && (t.last_data.type === 'tour' ? 'Tour request' : t.last_data.type === 'offer' ? 'Offer' : '')) || t.last_body : (t.last_data && t.last_data.type === 'tour' ? 'Tour request' : t.last_data && t.last_data.type === 'offer' ? 'Offer' : '');
      return `<button type="button" class="urow ch-row${rc(o)}${un ? ' ch-unread' : ''}" data-chat="${t.id}" aria-current="${t.id === cur}"><span class="me-sm">${av(o)}<span class="ch-main"><b>${esc(o.nm)}</b><small class="ch-about ch-about-o">${oks(t)}<span class="ch-ow">${esc(thName(t))}</span></small><small class="ch-last">${esc(last)}</small></span></span><span class="ch-r"><small>${shortT(t.last_at)}</small>${un ? `<i class="ch-dot">${un}</i>` : ''}</span></button>`;
    }
    const on = list.some(t => t.id === cur) || S.inbgrp === o.id;
    return `<div class="ch-grp${on ? ' on' : ''}"><button type="button" class="urow ch-row ch-grph${rc(o)}${un ? ' ch-unread' : ''}" data-chat="${list[0].id}" aria-current="false"><span class="me-sm">${av(o)}<span class="ch-main"><b>${esc(o.nm)}</b><small class="ch-about ch-grpn">${list.length} conversations</small></span></span><span class="ch-r">${un ? `<i class="ch-dot">${un}</i>` : ''}</span></button><div class="ch-subs">${list.slice(0, S.inbgrp === o.id ? 99 : 3).map(t => `<button type="button" class="ch-sub${+t.unread ? ' ch-unread' : ''}" data-chat="${t.id}" aria-current="${t.id === cur}"><span class="ch-about ch-about-o">${oks(t)}<span class="ch-ow">${esc(thName(t))}</span></span><small class="ch-st">${shortT(t.last_at)}</small>${+t.unread ? `<i class="ch-dot">${t.unread}</i>` : ''}</button>`).join('')}${list.length > 3 && S.inbgrp !== o.id ? `<button type="button" class="ch-more" data-inbgrp="${o.id}">Show ${list.length - 3} more</button>` : ''}</div></div>`;
  }).join('') || '<p class="od-hint" style="padding:20px;text-align:center">No conversations yet</p>';
}
function inbSearch(app) {
  const all = myThreadsL(), n = r => new Set(all.filter(t => !r || otherOf(t).role === r).map(t => otherOf(t).id)).size;
  const tabs = `<div class="lfm-tabs inb-mode inb-ftabs${app ? ' inb-ftabs-hid' : ''}" role="tablist">${[['all', 'All', ''], ['Owner', 'Owner', ' ch-own'], ['Agent', 'Agent', ' ch-agent']].map(([k, l, c]) => `<button type="button" role="tab" class="lfm-tab${c}" aria-selected="${(S.inbf || 'all') === k}" data-inbf="${k}"><span>${l}</span><small class="inb-fn">${n(k === 'all' ? '' : k)}</small></button>`).join('')}</div>`;
  const q = `<label class="inb-q${app ? ' pp-q' : ''}">${BIC.q}<input id="inbQ" type="search" placeholder="Search users or messages" autocomplete="off" value="${esc(S.inbq || '')}"></label>`;
  return app ? `<div class="inb-search pp-sech lst-sech qb-host ag-sech inb-std" data-std="1"><div class="pp-qbar">${q}<button type="button" class="pp-fbtn qb-fbtn" data-inbfilt="1" aria-label="Filter">${BIC.filt}</button></div>${tabs}</div>` : `<div class="inb-search">${q}${tabs}</div>`;
}

/* chat context: thread + messages + listing detail (for the order cards) */
async function chatCtx(tid) {
  const r = await api(`/api/threads/${tid}/messages`);
  let D = null; if (r.ctx && r.ctx.listing_id) { try { D = await api('/api/listings/' + r.ctx.listing_id) } catch (_) { } }
  const t = S.threads.find(x => x.id === tid) || r.thread; const th = S.threads.find(x => x.id === tid); if (th) th.unread = 0;
  return { r, D, t, o: otherOf({ ...r.thread, user_name: r.ctx && r.ctx.user_name, host_name: r.ctx && r.ctx.host_name, host_mask: t && t.host_mask }) };
}
const propbar = D => { if (!D) return ''; const l = D.listing, mk = l.market === 'sale' ? 'sale' : 'rent'; return `<div class="ch-propbar"><div class="rq-home"><img src="${esc(cover(toLD(D)))}" alt=""><span class="rq-home-t"><b>${esc(propName(D))}</b><small>${esc([D.property.address.split(',')[0], wardName(D.property.ward_id)].filter(Boolean).join(' · '))}</small></span><span class="rq-mk lf-line rq-lfl"><span class="lf-mk st-${mk}">${mk === 'sale' ? 'Sale' : 'Rent'}</span><span class="lf-amt st-${mk}">${money(l.price, mk === 'sale' ? 'buy' : 'rent')}</span></span></div></div>` };
const whoBox = o => `<span class="ct-who ct-who-box${isWeb() ? ' inb-who' : ''}">${pcFull(o.nm, o.role)}</span>`;

async function pageInbox(page, tools) {
  const id = route().id;
  if (isWeb()) {
    /* web: the prototype opens Inbox as a dialog over Explore / Home */
    const bg = roleView() === 'manage' ? PAGES.dash : PAGES.nsearch; if (bg) await bg(page, tools);
    if (route().tab !== 'activity') return;
    const cur = id || (myThreadsL()[0] || {}).id;
    let pane = '<section class="inb-pane ct-pane"><p class="od-hint" style="margin:auto;padding:40px;text-align:center">Select a conversation</p></section>';
    if (cur) {
      const C = await chatCtx(cur);
      pane = `<section class="inb-pane ct-pane"><div class="ct-chat-h ct-chat-h2 inb-boxed">${whoBox(C.o)}</div>
    <div class="inb-body"><div class="inb-thread">${propbar(C.D)}<div class="ch-msgs" id="chMsgs">${C.D ? chatHTML(C.D, C.r.messages, C.o.nm) : ''}</div>${chComp(C.o.nm, cur).replace(`Message ${esc(C.o.nm.split(' ').pop())}…`, `Message ${esc(C.o.nm)}`)}</div></div></section>`;
    }
    const n = myThreadsL().reduce((a, t) => a + (+t.unread || 0), 0);
    page.insertAdjacentHTML('beforeend', `<dialog class="fdlg inbox-sheet as-sheet" id="dlg-inbox" aria-labelledby="dlg-inbox-t" tabindex="-1" style="--dlg-px: 0px;"><div class="fdlg-h"><h3 id="dlg-inbox-t"><span class="inb-tt">Inbox</span><small class="inb-as inb-as2">You as ${roleView() === 'manage' ? 'Manager' : 'User'}</small></h3><button type="button" class="fdlg-x" data-close-dlg="" aria-label="Close">×</button></div><div class="fdlg-b"><div class="pl-box inb-box inb-box-u"><div class="cm-th ul-th ul-thin ul-th-filt ul-th-filt2 pl-th"><span class="ul-filtl"><b>Inbox</b><i class="pl-n">${n}</i></span></div><div class="inb-3">${inbSearch(false)}<aside class="inb-list"><div class="inb-rows" id="inbList">${inbRows(cur)}</div></aside>${pane}</div></div></div></dialog>`);
    $('dlg-inbox').showModal(); const cm = $('chMsgs'); if (cm) cm.scrollTop = cm.scrollHeight;
    return;
  }
  setTitle('Inbox'); $('hdTitle').innerHTML = `Inbox<small class="inb-as">You as ${roleView() === 'manage' ? 'Manager' : 'User'}</small>`;
  page.innerHTML = `<div class="ap clt-page inb-page inb-app"><div class="inb-3">${inbSearch(true)}<aside class="inb-list"><div class="inb-rows" id="inbList">${inbRows('')}</div></aside></div></div>`;
  if (id) openChat(id);
}
PAGES.activity = (p, t) => { pageInbox(p, t).catch(e => toast(e.message)) };

/* app: chat opens as its own sheet (prototype dlg-chat); web: inside the inbox dialog */
async function openChat(tid) {
  if (isWeb()) { if (route().tab === 'activity') { go('activity/' + tid); } else go('activity/' + tid); return }
  try {
    const C = await chatCtx(tid); const d0 = $('dlg-chat'); if (d0) d0.remove();
    const kt = C.D ? propName(C.D) : '';
    $('ownerPage').insertAdjacentHTML('beforeend', `<dialog class="fdlg chat-sheet cp-sheet as-sheet ch-ctx" id="dlg-chat" aria-labelledby="dlg-chat-t" tabindex="-1" style="--dlg-px: 18px;" data-sec="Chat"><div class="fdlg-h"><h3 id="dlg-chat-t" data-kt="${esc(kt)}">${whoBox(C.o)}<span class="ch-kt">${esc(kt)}</span></h3><button type="button" class="fdlg-x" data-close-dlg="" aria-label="Close">×</button></div><div class="fdlg-b">${propbar(C.D)}<div class="ch-msgs" id="chMsgs">${C.D ? chatHTML(C.D, C.r.messages, C.o.nm) : ''}</div></div><div class="fdlg-foot">${chComp(C.o.nm, tid).replace(/placeholder="[^"]*"/, `placeholder="Message ${esc(C.o.nm)}"`)}</div></dialog>`);
    const d = $('dlg-chat'); d.showModal(); const cm = $('chMsgs'); if (cm) cm.scrollTop = cm.scrollHeight;
  } catch (e) { toast(e.message) }
}
window.reloadChat = async tid => { await loadAll(); if (isWeb()) render(); else { await openChat(tid); const p = $('inbList'); if (p) p.innerHTML = inbRows('') } };

document.addEventListener('click', async e => {
  const t = e.target;
  const c = t.closest('#inbList [data-chat]'); if (c) { if (isWeb()) go('activity/' + c.dataset.chat); else openChat(c.dataset.chat); return }
  const g = t.closest('[data-inbgrp]'); if (g) { S.inbgrp = g.dataset.inbgrp; $('inbList').innerHTML = inbRows(route().id); return }
  const f = t.closest('[data-inbf]'); if (f) { S.inbf = f.dataset.inbf; render(); return }
  if (t.closest('#dlg-inbox [data-close-dlg]')) { go(roleView() === 'manage' ? 'dash' : 'nsearch'); return }
  if (t.closest('#dlg-chat [data-close-dlg]')) { const d = $('dlg-chat'); d.close(); d.remove(); await loadAll(); const p = $('inbList'); if (p) p.innerHTML = inbRows(''); return }
  if (t.closest('[data-inbfilt]')) { const w = document.querySelector('.inb-ftabs'); if (w) w.classList.toggle('inb-ftabs-hid'); return }
  const o = t.closest('[data-ordset]'); if (o) {
    const [k, id, st] = o.dataset.ordset.split('|');
    try { await api(`/api/${k === 'tour' ? 'tours' : 'offers'}/${id}`, { method: 'PATCH', body: { status: st } }); toast('Updated'); await loadAll();
      const f = $('chatForm'); if ($('dlg-lst')) await openListing(LD.listing.id); else if (f && f.dataset.chat) { if (isWeb()) render(); else openChat(f.dataset.chat) } else render();
    } catch (err) { toast(err.message) }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'inbQ') { S.inbq = e.target.value; $('inbList').innerHTML = inbRows(route().id) } });
