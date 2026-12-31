/* ── Requests (prototype ulog: .ul-page.ul-cal; web week grid, app strip) — both roles ── */
const RIC = __RIC__;
const SEL = {};
const lfSel = (key, label, opts, cur) => `<button type="button" class="lf-sel pp-proj${cur && cur !== opts[0][0] ? ' on' : ''}" data-ssel="${key}" data-sselopts="${esc(JSON.stringify(opts))}" data-sselcur="${esc(cur)}" aria-haspopup="menu"><b>${esc(label)}</b>${RIC.chev}</button>`;
const reqName = x => x.parent_name ? x.prop_name : (x.prop_data && x.prop_data.aptNo ? `${x.prop_data.aptNo}${x.prop_data.tower ? ', ' + x.prop_data.tower : ''}` : x.prop_name);
const reqCover = x => { const d = x.prop_data || {}; return d.photos && d.photos[0] ? media(d.photos[0]) : artRaw({ id: hsh(x.listing_id, 'art') % 100000, type: x.kind || 'Apartment', floors: 3 }, 0) };
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const STU = { submitted: ['Sent', 'new'], booked: ['Confirmed', 'ok'], done: ['Done', 'ok'], declined: ['Declined', 'off'], cancelled: ['Cancelled', 'off'] };
const STH = { ...STU, submitted: ['New', 'new'] };
const OSU = { open: ['Sent', 'new'], accepted: ['Accepted', 'ok'], declined: ['Declined', 'off'], cancelled: ['Cancelled', 'off'], expired: ['Expired', 'off'] };
const OSH = { ...OSU, open: ['New', 'new'] };

function reqData() {
  const me = myId(), host = roleView() === 'manage';
  const tours = S.tours.filter(t => host ? t.host_id === me : t.user_id === me);
  const offers = S.offers.filter(o => host ? o.host_id === me : o.user_id === me);
  return { host, tours, offers };
}
function personBits(x, host) {
  const nm = host ? x.user_name : x.host_name, role = host ? '' : (x.host_mask === 'owner' ? 'Owner' : 'Agent');
  return { nm, role, av: `<span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(nm)}" alt="">${pcBadge(role)}</span>` };
}
const unreadOf = x => { const t = S.threads.find(t => t.id === x.thread_id); return t && +t.unread ? 'cl-dot-chat' : 'cl-dot-wait' };
function rowWeb(x, kind, host) {
  const P = personBits(x, host), st = (kind === 'tour' ? (host ? STH : STU) : (host ? OSH : OSU))[x.status] || [x.status, 'new'];
  const d = new Date(x.at), mk = x.market === 'sale' ? 'sale' : 'rent';
  const lead = kind === 'tour' ? `<span class="ul-tdo"><span class="db-rq-k">${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span><span class="db-rq-k ul-dk">${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}</span><span class="ul-ovlc"></span></span>`
    : (() => { const pct = Math.round((x.price - x.list_price) / x.list_price * 100); return `<span class="ul-tdo"><span class="db-rq-k ul-ask ul-prop st-${mk}" title="${host ? 'Offer' : 'Your offer'}">${money(x.price, mk === 'sale' ? 'buy' : 'rent')}${pct ? `<i class="ul-askd ${pct < 0 ? 'dn' : 'up'}">${pct > 0 ? '+' : ''}${pct}%</i>` : ''}</span><span class="db-rq-k ul-orig st-${mk}" title="Listing price">${money(x.list_price, mk === 'sale' ? 'buy' : 'rent')}</span></span>` })();
  return `<div class="ul-row rq-row db-rq ul-drow${kind === 'offer' ? ' ul-orow' : ''} ul-drow-w" data-ulopen="${kind}|${x.id}" data-th="${esc(x.thread_id || '')}" role="button" tabindex="0">${lead}<span class="rq-t ul-host">${P.av}<span class="rq-nm">${esc(P.nm)}</span><span class="ul-cbtns"><button type="button" class="rq-chat rq-call" title="Show number" aria-label="Call ${esc(P.nm)}" aria-haspopup="menu">${RIC.call}</button><button type="button" class="rq-chat cl-dot ${unreadOf(x)}" data-rqth="${esc(x.thread_id || '')}" aria-label="Message ${esc(P.nm)}">${RIC.chat}</button></span></span><span class="ul-pbox"><img src="${esc(reqCover(x))}" alt=""><span class="ul-pbox-t"><b>${esc(reqName(x))}</b><small>${esc(x.address)}</small></span></span><span class="rq-r"><i class="rq-st rq-st-${st[1]}">${st[0]}</i></span><i class="ul-rarr">${RIC.rarr}</i></div>`;
}
function rowApp(x, kind, host) {
  const P = personBits(x, host), st = (kind === 'tour' ? (host ? STH : STU) : (host ? OSH : OSU))[x.status] || [x.status, 'new'], mk = x.market === 'sale' ? 'sale' : 'rent';
  const k = kind === 'tour' ? `<span class="db-rq-k">${new Date(x.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>` : `<span class="db-rq-k st-${mk}">${money(x.price, mk === 'sale' ? 'buy' : 'rent')}</span>`;
  return `<div class="ul-row rq-row db-rq ul-drow" data-ulopen="${kind}|${x.id}" data-th="${esc(x.thread_id || '')}" role="button" tabindex="0">${k}<span class="rq-t"><span class="rq-nm">${esc(P.nm)}</span><span class="rq-pn">${esc(reqName(x))}</span></span><span class="rq-r"><i class="rq-st rq-st-${st[1]} rq-st-chat"><span>${st[0]}</span><button type="button" class="rq-chat ul-chatdot cl-dot ${unreadOf(x)}" data-rqth="${esc(x.thread_id || '')}" aria-label="Message">${RIC.chatdot}</button></i></span></div>`;
}

function pageRequests(page, tools) {
  const { host, tours, offers } = reqData(), web = isWeb();
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d });
  S.rday = S.rday || dayKey(days[0]);
  const byDay = k => tours.filter(t => dayKey(new Date(t.at)) === k && (!S.rtf || S.rtf === 'all' || t.status === S.rtf));
  const pend = k => byDay(k).some(t => t.status === 'submitted');
  const sel = days.find(d => dayKey(d) === S.rday) || days[0], selK = dayKey(sel), list = byDay(selK);
  const isToday = selK === dayKey(days[0]);
  const rng = [['p14', 'Previous 14 days'], ['p7', 'Previous 7 days'], ['n7', 'Next 7 days'], ['n14', 'Next 14 days'], ['n30', 'Next 30 days']];
  const tf = host ? [['all', 'All status'], ['booked', 'Confirmed'], ['submitted', 'New']] : [['all', 'All status'], ['submitted', 'Sent'], ['booked', 'Confirmed']];
  const of = host ? [['all', 'All status'], ['open', 'New'], ['declined', 'Declined'], ['accepted', 'Accepted'], ['expired', 'Expired']] : [['all', 'All status'], ['open', 'Sent'], ['accepted', 'Accepted'], ['expired', 'Expired']];
  const tfl = (tf.find(x => x[0] === (S.rtf || 'all')) || tf[0])[1], ofl = (of.find(x => x[0] === (S.rof || 'all')) || of[0])[1];
  const offs = offers.filter(o => !S.rof || S.rof === 'all' || o.status === S.rof);
  const sum = d => { const n = byDay(dayKey(d)).length; return n };
  if (web) {
    page.innerHTML = `<div class="ul-page ul-cal ul-web ul-wweek ul-wrap1"><div class="ul-tourwrap"><section class="ul-sec ul-tourbox"><div class="ul-box ul-flat"><div class="cm-th ul-th ul-thin ul-th-filt ul-th-filt2"><span class="ul-filtl"><b>Tours</b><span class="ul-filtw">${lfSel('ulrng', host ? 'Range: Next 7 days' : 'Next 7 days', rng, 'n7').replace('pp-proj"', 'pp-proj on"')}</span></span><span class="ul-filtw">${lfSel('ultf', host ? 'Status: ' + (S.rtf && S.rtf !== 'all' ? tfl : 'All') : tfl, tf, S.rtf || 'all')}</span></div><div class="ul-wgrid ul-wgrid2"><div class="ul-wl"><div class="ul-wk ul-wkr"><div class="ul-wkh"></div><div class="ul-wkd">${days.map((d, i) => { const k = dayKey(d), n = sum(d); return `<button type="button" class="ul-day${k === selK ? ' on' : ''}${i ? '' : ' today'}" data-ulday="${k}"><small>${d.toLocaleDateString('en-GB', { weekday: 'long' })}</small><b class="ul-dd">${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })}</b><i class="ul-dn${n ? ' has' : ''}${pend(k) ? ' pend' : ''}">${n} tour${n === 1 || !n ? '' : 's'}</i></button>` }).join('')}</div></div></div><div class="ul-wr"><section class="ul-sec ul-daysec ul-wday"><div class="ul-box ul-flat"><div class="cm-th ul-th ul-thin"><b>${isToday ? 'Today · ' : ''}${sel.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}</b><small>${list.length} tour${list.length === 1 ? '' : 's'}</small></div><div class="ul-body ul-dayl">${list.map(t => rowWeb(t, 'tour', host)).join('') || '<p class="od-hint" style="padding:14px 16px;margin:0">No tours this day</p>'}</div></div></section></div></div></div></section></div><section class="ul-sec ul-daysec ul-offw"><div class="ul-box ul-flat"><div class="cm-th ul-th ul-thin ul-th-filt"><b>Offers</b><span class="ul-filtw">${lfSel('uloff', host ? 'Status: ' + (S.rof && S.rof !== 'all' ? ofl : 'All') : ofl, of, S.rof || 'all')}</span></div><div class="ul-body ul-dayl ul-off2">${offs.map(o => rowWeb(o, 'offer', host)).join('') || '<p class="od-hint" style="padding:14px 16px;margin:0">No offers yet</p>'}</div></div></section></div>`;
  } else {
    page.innerHTML = `<div class="ul-page ul-cal ul-app2"><div class="ul-list"><section class="ul-sec ul-daysec ul-tourbox-a"><div class="ul-box ul-flat"><div class="cm-th ul-th ul-thin ul-th-filt"><b>Tours</b><span class="ul-filtw">${lfSel('ulrng', 'Next 7 days', rng, 'n7').replace('pp-proj"', 'pp-proj on"')}</span></div><div class="ul-wk ul-wkf"><div class="ul-wkh ul-wkh-f"></div><div class="ul-wkd">${days.map((d, i) => { const k = dayKey(d), n = sum(d); return `<button type="button" class="ul-day${k === selK ? ' on' : ''}${i ? '' : ' today'}" data-ulday="${k}"><small>${d.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>${d.getDate()}</b><i class="ul-dn${n ? ' has' : ''}${pend(k) ? ' pend' : ''}">${n || ''}</i></button>` }).join('')}</div></div><div class="ul-body ul-dayl">${list.map(t => rowApp(t, 'tour', host)).join('') || '<p class="od-hint" style="padding:12px 14px;margin:0">No tours this day</p>'}</div></div></section><section class="ul-sec ul-daysec ul-offsec ul-offbox-a"><div class="ul-box ul-flat"><div class="cm-th ul-th ul-thin"><b>Offers</b><small>${offs.length}</small></div><div class="ul-body ul-dayl">${offs.map(o => rowApp(o, 'offer', host)).join('') || '<p class="od-hint" style="padding:12px 14px;margin:0">No offers yet</p>'}</div></div></section></div></div>`;
  }
}
PAGES.ulog = (p, t) => { setTitle('Requests'); pageRequests(p, t) };

/* small dropdown for .lf-sel (prototype pop-menu) */
function selPop(btn) {
  const opts = JSON.parse(btn.dataset.sselopts), cur = btn.dataset.sselcur, k = btn.dataset.ssel;
  openMenu(btn, opts.map(([v, l]) => ({ k: v, l, on: v === cur })), val => { if (k === 'ultf') S.rtf = val; if (k === 'uloff') S.rof = val; SEL[k] = val; render() }, { minW: 190 });
}
function closePops() { document.querySelectorAll('.pop-scrim,.pop.pop-menu').forEach(x => x.remove()); document.querySelectorAll('[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')) }
document.addEventListener('click', e => {
  const t = e.target;
  const s = t.closest('[data-ssel]'); if (s) { e.stopPropagation(); selPop(s); return }
  if (t.closest('[data-popscrim]')) { closePops(); return }
  const d = t.closest('[data-ulday]'); if (d) { S.rday = d.dataset.ulday; render(); return }
  const c = t.closest('[data-rqth]'); if (c) { e.stopPropagation(); if (c.dataset.rqth) openChat(c.dataset.rqth); return }
  const r = t.closest('[data-ulopen]'); if (r) { if (r.dataset.th) openChat(r.dataset.th); return }
});
