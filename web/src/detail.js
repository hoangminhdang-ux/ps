/* ── Listing detail (prototype lstSheet → dialog#dlg-lst inside #ownerPage) ── */
const LIC = __LIC__;
const row3 = (k, v, cls = '') => `<div class="urow${cls}"><span class="pf-l">${LIC['row:' + k] || ''}<span>${esc(k)}</span></span><small>${v}</small></div>`;
const tickRow = k => `<div class="urow"><span class="pf-l">${LIC['row:' + k] || ico('check', 18)}<span>${esc(k)}</span></span><i class="tick">${LIC.tick}</i></div>`;
const usd = v => '$' + Math.round(v / 26000).toLocaleString('en-US');
const FURN = ['Air conditioner', 'Washing machine', 'Fridge', 'Water heater', 'Smart lock', 'Blackout curtains', 'Sofa', 'Bed', 'TV', 'Wardrobe', 'Kitchen', 'Dining table'];
const roleOf = x => x.lister_mask === 'owner' ? 'Owner' : 'Agent';
const pcFull = (nm, role, aid) => `<span class="pc ag-box${aid && role === 'Agent' ? ' rq-open" data-agopen="' + esc(aid) + '" role="link" title="Agent profile' : ''}"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(nm)}" alt="">${pcBadge(role)}</span><span class="pc-t ag-box-t"><b>${esc(nm)}</b>${pcLine(role)}</span></span>`;
const myAv = () => { const n = acct().name; return `<span class="avatar" style="background:#FBE9F1;color:#B22E6A">${esc(initials(n))}</span>` };

function propName(D) { const p = D.property, d = p.data || {}; return D.parent ? `${p.name}, ${D.parent.name}` : (d.aptNo ? `${d.aptNo}${d.tower ? ', ' + d.tower : ''}` : p.name) }
function lstHome(D, o = {}) {
  const l = D.listing, p = D.property, r = roleOf(l), mk = l.market === 'sale' ? 'sale' : 'rent', MK = mk === 'sale' ? 'Sale' : 'Rent', img = cover(toLD(D));
  return `<div class="rq-home lset-home"><img src="${esc(img)}" alt=""><span class="ls-av"><span class="pc-av ag-box-av"><img class="avatar" src="${avatarSVG(l.lister_name)}" alt="">${pcBadge(r)}</span></span><span class="rq-home-t"><b>${esc(propName(D))}</b><small>${esc([p.address.split(',')[0], wardName(p.ward_id)].filter(Boolean).join(' · '))}</small></span><span class="ls-price ls-ppill"><span class="rq-mk lf-line rq-lfl"><span class="lf-mk st-${mk}">${MK}</span><span class="lf-amt st-${mk}">${money(l.price, mk === 'sale' ? 'buy' : 'rent')}</span></span></span><button type="button" class="ls-tog" data-lstog="1" aria-expanded="false" aria-label="Show or hide the lister" title="Show or hide the lister">${LIC.lstog}</button></div><div class="bk-vis pc-box td-pc lset-who">${pcFull(l.lister_name, r)}<div class="td-mk ls-ppill"><span class="rq-mk lf-line rq-lfl"><span class="lf-mk st-${mk}">${MK}</span><span class="lf-amt st-${mk}">${money(l.price, mk === 'sale' ? 'buy' : 'rent')}</span></span></div></div>`;
}
/* the API's detail → the card-shape (for art/cover) */
const toLD = D => toL({ ...D.listing, kind: D.property.kind, prop_name: D.property.name, address: D.property.address, ward_id: D.property.ward_id, project_id: D.property.project_id, lat: D.property.lat, lng: D.property.lng, prop_data: D.property.data || {}, property_id: D.property.id });

const TOUR_TX = { submitted: ['Sent', 'kst-ok', 'mp-sent'], booked: ['Confirmed', 'kst-ok', 'mp-ok'], done: ['Done', 'kst-ok', 'mp-ok'], declined: ['Declined', 'kst-off', 'mp-off st-cancel'], cancelled: ['Cancelled', 'kst-off', 'mp-off st-cancel'] };
const OFFER_TX = { open: ['Sent', 'kst-off', 'mp-sent'], accepted: ['Accepted', 'kst-ok', 'mp-ok'], declined: ['Declined', 'kst-off', 'mp-off st-cancel'], cancelled: ['Cancelled', 'kst-off', 'mp-off st-cancel'], expired: ['Expired', 'kst-off', 'mp-off st-cancel'] };
const fmtAt = at => { const d = new Date(at); return isNaN(d) ? '' : `${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} - ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}` };
/* a tour/offer card inside chat (prototype .ch-ordpost) */
function ordPost(m, D, mine, ref) {
  const k = m.data.type, st = ref ? ref.status : (k === 'tour' ? 'submitted' : 'open'), T = (k === 'tour' ? TOUR_TX : OFFER_TX)[st] || ['', '', ''];
  const a = k === 'tour' ? fmtAt(m.data.at) : 'Propose ' + money(m.data.price, D.listing.market === 'sale' ? 'buy' : 'rent'), kc = k === 'tour' ? 'tour' : 'inq';
  const host = ref && ref.host_id === myId(), open = ref && (k === 'tour' ? ['submitted', 'booked'].includes(ref.status) : ref.status === 'open');
  const acts = !ref || !open ? '' : host ? (k === 'tour' ? (ref.status === 'submitted' ? `<button type="button" class="btn sm" data-ordset="tour|${ref.id}|booked">Confirm</button><button type="button" class="btn sm ghost" data-ordset="tour|${ref.id}|declined">Decline</button>` : `<button type="button" class="btn sm ghost" data-ordset="tour|${ref.id}|done">Mark done</button>`) : `<button type="button" class="btn sm" data-ordset="offer|${ref.id}|accepted">Accept</button><button type="button" class="btn sm ghost" data-ordset="offer|${ref.id}|declined">Decline</button>`)
    : `<button type="button" class="btn sm ghost" data-ordset="${k}|${ref.id}|cancelled">Cancel</button>`;
  const who = mine ? acct().name : (D.listing.lister_id === m.sender_id ? D.listing.lister_name : (ref && ref.user_name) || '');
  return `<div class="ch-mrow ch-postrow ${mine ? 'me' : 'them'}"><div class="ch-ordpost"><div class="iqd-post ord-post${mine ? ' ord-mine' : ''}" data-mpm="1"><div class="tpk-who">${mine ? myAv() : `<img class="avatar" src="${avatarSVG(who)}" alt="">`}<span class="bk-who-t"><b>${esc(who)}</b></span></div>${m.body ? `<p class="iqd-q">${esc(m.body)}</p>` : ''}<div class="ord-ls ord-ls-in">${lstHome(D)}</div><div class="ord-st"><small class="ord-last"></small><i class="ord-kb ch-k-${kc}">${k === 'tour' ? 'Tour' : 'Offer'}</i><span class="ord-kst ch-k-${kc} ${T[1]}"><b>${k === 'tour' ? 'Tour' : 'Offer'}</b><i>·</i><em>${T[0]}</em></span><span class="ord-stv"><i class="ord-mp ${T[2]}"><span class="mp-a">${esc(a)}</span><i class="mp-sep">·</i><span class="mp-b">${T[0]}</span></i></span><small class="ord-tm">${agoTx(daysAgo(m.created_at))}</small></div>${acts ? `<div class="ord-acts" style="display:flex;gap:8px;margin-top:10px">${acts}</div>` : ''}</div></div><div class="ch-postwho"><span class="avatar ch-mav">${esc(initials(who))}</span><small class="ch-who">${mine ? 'You' : esc(who)}</small></div></div>`;
}
const dayTx = s => { const d = utc(s); return d ? d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') : '' };
const hm = s => { const d = utc(s); return d ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '' };
function chatHTML(D, msgs, other) {
  let out = '', last = '';
  for (const m of msgs) {
    const day = dayTx(m.created_at); if (day !== last) { out += `<div class="ch-day">${day}</div>`; last = day }
    const mine = m.sender_id === myId(), d = (m.data && m.data.card) || m.data || {};
    if (d.type === 'tour' || d.type === 'offer') { const ref = (d.type === 'tour' ? S.tours : S.offers).find(x => x.id === d.id); out += ordPost({ ...m, data: d }, D, mine, ref); continue }
    out += mine ? `<div class="ch-mrow me"><span class="avatar ch-mav">${esc(initials(acct().name))}</span><span class="ch-mcol"><div class="bub me"><span>${esc(m.body)}</span><small>${hm(m.created_at)}</small></div><small class="ch-who">You</small></span></div>`
      : `<div class="ch-mrow them"><img class="avatar ch-mav" src="${avatarSVG(other)}" alt=""><span class="ch-mcol"><div class="bub them"><span>${esc(m.body)}</span><small>${hm(m.created_at)}</small></div><small class="ch-who">${esc(other)}</small></span></div>`;
  }
  return out;
}
const chComp = (other, tid) => `<form class="ch-comp" id="chatForm" data-chat="${esc(tid || '')}"><button type="button" class="ch-phb" title="Phone number" aria-label="Phone number">${LIC.phone}</button><input name="t" placeholder="Message ${esc(String(other).split(' ').pop())}…" autocomplete="off"><button type="submit" class="btn" aria-label="Send">${LIC.send}</button></form>`;

function priceRows(D) {
  const l = D.listing, d = D.property.data || {}, t = (l.data && l.data.terms) || {}, rent = l.market !== 'sale';
  const vat = (t.vat || d.vat) === 'inc' ? 'VAT included' : 'VAT not included';
  const top = `<div class="ulist lst-inforows lst-pricerows"><div class="urow"><span class="pf-l">${LIC['row:Price / month']}<span>${rent ? 'Price / month' : 'Price'}</span></span><small class="lst-pricev pv-${rent ? 'rent' : 'sale'}">${money(l.price, rent ? 'rent' : 'buy')}<em class="lst-vatn">${vat}</em></small></div></div>`;
  const ml = +(t.min_lease_months || d.min_lease_months || 0), dep = +(t.deposit_months || d.deposit_months || 0);
  const rows = rent ? [dep ? row3('Deposit', leaseLabel(dep)) : '', row3('Pay cycle', 'Monthly'), ml ? row3('Minimum length', leaseLabel(ml)) : '', row3('Available', d.available_from && new Date(d.available_from) > new Date() ? new Date(d.available_from).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Now')]
    : [d.sale_occupancy ? row3('Available', d.sale_occupancy === 'rented' ? `Tenant until ${esc(d.sale_lease_end || '')}` : 'Empty on handover') : ''];
  return top + `<div class="ulist lst-inforows">${rows.join('')}</div>`;
}

let LD = null;
async function openListing(id) {
  try {
    const D = await api('/api/listings/' + id); LD = D;
    const l = D.listing, p = D.property, d = p.data || {}, rent = l.market !== 'sale', role = roleOf(l), L1 = toLD(D), web = isWeb();
    const t = (l.data && l.data.terms) || {}, ml = +(t.min_lease_months || d.min_lease_months || 0);
    const photos = (d.photos || []).map(media), imgs = photos.length ? photos : [0, 1, 2, 3, 4].map(v => artRaw({ ...L1, id: hsh(l.id, 'art') % 100000 }, v)); LPH[l.id] = imgs;
    const tag = `<span class="nr-tagb lcg-tag">${esc(l.lister_name)}</span>`;
    const collage = `<div class="lst-colwrap"${web ? '' : ' hidden'}><div class="lst-collage" data-lphotos="${l.id}"><span class="lcg-ph lcg-main"><img src="${esc(imgs[0])}" alt="" decoding="async">${tag}</span><span class="lcg-col">${imgs.slice(1, 3).map(s => `<span class="lcg-ph"><img src="${esc(s)}" alt="" loading="lazy">${tag}</span>`).join('')}</span><span class="lcg-col">${imgs.slice(3, 5).map(s => `<span class="lcg-ph"><img src="${esc(s)}" alt="" loading="lazy">${tag}</span>`).join('')}</span></div></div>`;
    const fx = d.furnished ? 'Furnished' : 'Empty', fk = d.furnished ? 'full' : 'none';
    const avail = rent ? (d.available_from && new Date(d.available_from) > new Date() ? `Available in ${Math.ceil((new Date(d.available_from) - Date.now()) / 864e5)} days` : 'Available now') : '';
    const specs1 = [p.kind, d.area_m2 ? d.area_m2 + ' m²' : '', d.facing ? 'Door ' + d.facing : ''].filter(Boolean).join(' · '), specs2 = [d.beds ? d.beds + ' Bedrooms' : '', d.baths ? d.baths + ' Bathrooms' : ''].filter(Boolean).join(' · ');
    const addr = [d.tower, projName(p.project_id), p.address].filter(Boolean).join(' · ');
    const head = `<div class="lst-head" data-short="${esc(propName(D))}"><div class="lh-stats"><div class="lh-st lh-pr"><b>${money(l.price, rent ? 'rent' : 'buy')} <i class="lh-usd">(${usd(l.price)})</i></b><small>${rent ? 'Rent/Month' : 'Price'}</small></div>${rent ? `<div class="lh-st"><b>${ml ? leaseLabel(ml) : '—'}</b><small>Min length</small></div><div class="lh-st lh-furn lh-furn-${fk}"><b><span class="lst-furnbadge top ${fk}">${fx}</span></b><small>Furnished</small></div><span class="lh-availp now">${LIC.avail}${avail}</span>` : `<div class="lh-st"><b>${d.area_m2 ? money(l.price / d.area_m2, 'rent') : '—'}</b><small>Per m²</small></div>`}</div><h2 class="lst-name">${esc(l.title)}</h2><p class="lst-propbox${web ? '' : ' lst-propbox-app'}">${esc(propName(D))} <i>(ID: #${esc(p.id.replace(/^p_/, '').toUpperCase())})</i></p>
      <p class="lst-line">${specs1 ? `<span class="lst-specs lst-specs2">${esc(specs1)}</span>` : ''}${specs2 ? `<span class="lst-specs lst-specs2">${esc(specs2)}</span>` : ''}</p>
      <p class="lst-addr">${LIC.addr}<span class="ell">${esc(addr)}</span></p>
    </div>`;
    const tabs = `<div class="lst-tabs" id="lstTabs" role="tablist"><button type="button" role="tab" data-lsec="sec-listing-detail" aria-selected="true">Listings</button><button type="button" role="tab" data-lsec="sec-detail" aria-selected="false">Detail</button><button type="button" role="tab" data-lsec="sec-facilities" aria-selected="false">Facilities</button><button type="button" role="tab" data-lsec="sec-amenities" aria-selected="false">Amenities</button><span class="lst-ttools"><button type="button" class="lst-tt" data-heart="${l.id}" aria-pressed="${!!D.mine.saved}" aria-label="Save" title="Save">${LIC['btn:data-heart']}</button><button type="button" class="lst-tt" data-lmap="${l.id}" aria-label="Map" title="Map">${LIC['btn:data-lmap']}</button><button type="button" class="lst-tt" data-lshare="${l.id}" aria-label="Share" title="Share">${LIC['btn:data-lshare']}</button></span></div>`;
    const intro = l.intro ? `<p class="lst-introrow">${esc(l.intro)}</p>` : '';
    const ldbox = `<div class="lst-card pv-ldbox" id="sec-listing-detail" data-sec-title="Listing Detail"><span class="ld-ribbon"><b>By ${role}</b></span><div class="st-h"><h3 class="ap-sub" style="margin:0">Listing Detail</h3><span class="ld-base ld-by">Listed by ${role}</span></div>${web ? '' : `<div class="ld-who">${pcFull(l.lister_name, role, l.lister_id)}</div>`}${intro}${priceRows(D)}</div>`;
    const detail = `<div class="lst-card" id="sec-detail" data-sec-title="Detail"><div class="st-h"><h3 class="ap-sub" style="margin:0">Detail</h3></div><div class="ulist lst-inforows">${[d.area_m2 ? row3('Size', d.area_m2 + ' m²') : '', d.beds != null ? row3('Bedrooms', d.beds) : '', d.baths != null ? row3('Bathrooms', d.baths) : '', d.built ? row3('Year built', esc(d.built)) : '', d.facing ? row3('Main door', esc(d.facing)) : ''].join('')}</div></div>`;
    const fac = d.facilities || [], furn = fac.filter(x => FURN.includes(x)), amen = fac.filter(x => !FURN.includes(x));
    const facil = `<div class="lst-card" id="sec-facilities" data-sec-title="Facilities"><div class="st-h"><h3 class="ap-sub" style="margin:0">Facilities</h3><span class="lst-furnbadge ${fk}">${fx}</span></div><div class="ulist lst-inforows lst-ticks">${furn.map(tickRow).join('') || '<p class="od-hint" style="margin:6px 0">Not listed</p>'}</div></div>`;
    const amenH = `<div class="lst-card" id="sec-amenities" data-sec-title="Amenities"><div class="st-h"><h3 class="ap-sub" style="margin:0">Amenities</h3></div><div class="ulist lst-inforows lst-ticks">${amen.map(tickRow).join('') || '<p class="od-hint" style="margin:6px 0">Not listed</p>'}</div></div>`;
    const acts = (cls) => `<span class="${cls}" data-ctaside="${l.id}" data-inq="1"><button type="button" class="btn sm ct-actb lfa-inq" data-lstinq="1">${LIC['act:Message']}Message</button><button type="button" class="btn sm ct-actb ct-inqb" data-ctinq="1">${LIC['act:Make Offer']}Make Offer${D.mine.offer ? '<i class="ord-tick" title="You already have one" aria-label="Already sent"></i>' : ''}</button><button type="button" class="btn sm ct-actb${D.mine.tour ? ' has-ord' : ''}" data-ctbook="1">${LIC['act:Book Tour']}Book Tour${D.mine.tour ? '<i class="ord-tick" title="You already have one" aria-label="Already booked"></i>' : ''}</button></span>`;
    const own = l.lister_id === myId();
    let msgs = [];
    if (D.mine.thread_id) { try { msgs = (await api(`/api/threads/${D.mine.thread_id}/messages`)).messages } catch (_) { } }
    const aside = `<aside class="lst-aside"><div class="lst-card ld-card lst-one">
    <div class="ct-pane ct-aside" data-ctaside="${l.id}"><div class="ct-chat-h ct-chat-h2"><span class="ct-who ct-who-box">${pcFull(l.lister_name, role, l.lister_id)}</span><span class="lst-hacts"><button type="button" class="btn sm ghost">${LIC.ghcall} Call</button><button type="button" class="btn sm ghost" data-lstmsg="1">${LIC.ghmsg} Message</button></span></div>
  <div class="ch-msgs" id="chMsgs">${l.intro ? `<div class="ct-pre"><div class="bub them ct-intro"><span>${esc(l.intro)}</span></div></div>` : ''}${chatHTML(D, msgs, l.lister_name)}</div>
  ${chComp(l.lister_name, D.mine.thread_id)}</div>
    <div class="ct-aside-acts lst-acts4" data-ctaside="${l.id}" data-inq="1">${acts('').replace(/^<span class=""[^>]*>|<\/span>$/g, '')}</div>
    </div>
    </aside>`;
    const near = `<div class="pv-near"><h4>Nearby</h4>${[['School', '550m'], ['Park', '700m'], ['Supermarket', '1.7km'], ['Hospital', '1.9km'], ['Market', '2.3km']].map(([k, v]) => `<div class="pv-nr"><i>${LIC['near:' + k]}</i><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
    const body = web
      ? `<div class="ap lst-page">${collage}<div class="pv-info"><div class="pv-il">${head}</div><div class="pv-ir pv-ir-empty"><span class="lst-furnbadge top ${fk}">${fx}</span></div></div><div class="pv-2c"><div class="pv-2l">${tabs}${ldbox}${detail}${facil}${amenH}${own ? '' : aside}</div><aside class="pv-2r"><div class="pv-map" id="pvMap"></div>${near}</aside></div></div>`
      : `<div class="ap lst-page"><div class="lst-hero"><div class="lh-strip" data-lphotos="${l.id}">${imgs.map(s => `<img src="${esc(s)}" alt="" decoding="async">`).join('')}</div><span class="lh-n">1 / ${imgs.length}</span></div>${head}${collage}${tabs}${ldbox}${detail}${facil}${amenH}<div class="lst-card lst-mapcard"><div class="st-h"><h3 class="ap-sub">Location</h3></div><div class="pv-map" id="pvMap"></div>${near}</div></div>`;
    const foot = own ? '' : web
      ? `<div class="lst-foot lst-foot-app" data-ctaside="${l.id}"><div class="lfa-r1">${pcFull(l.lister_name, role, l.lister_id)}<div class="pv-acts pv-acts-ft"><button type="button" class="pv-act" data-heart="${l.id}" aria-pressed="${!!D.mine.saved}">${LIC.pvheart}<span>${D.mine.saved ? 'Saved' : 'Save'}</span></button><button type="button" class="pv-act" data-lshare="${l.id}">${LIC.pvshare}<span>Share</span></button></div><button type="button" class="lfa-up" data-lfaup="${l.id}" aria-label="Full listing detail">${LIC.lfaup}</button></div><div class="lfa-r2">${acts('lfa-acts ct-aside-acts')}<span class="lfa-ic"><button type="button" class="hd-ico lfa-b" aria-label="Call">${LIC.lfacall}</button><button type="button" class="hd-ico lfa-b" data-lstmsg="1" aria-label="Message">${LIC.lfamsg}</button></span></div></div>`
      : `<div class="lst-foot lst-foot-app" data-ctaside="${l.id}"><div class="lfa-r2">${acts('lfa-acts ct-aside-acts')}<span class="lfa-ic"><button type="button" class="hd-ico lfa-b" aria-label="Call">${LIC.lfacall}</button><button type="button" class="hd-ico lfa-b" data-lstmsg="1" aria-label="Message">${LIC.lfamsg}</button></span></div></div>`;
    const title = 'Property · ' + (rent ? 'For Rent' : 'For Sale');
    const hact = web ? '' : `<span class="lst-hact lst-hact-app"><button type="button" class="hd-ico" data-heart="${l.id}" aria-pressed="${!!D.mine.saved}" aria-label="Save">${LIC.apheart}</button><button type="button" class="hd-ico" data-lshare="${l.id}" aria-label="Share">${LIC.apshare}</button></span>`;
    closeListing();
    $('ownerPage').insertAdjacentHTML('beforeend', `<dialog class="fdlg pview-sheet lst-sheet ${web ? 'pv-single' : 'lst-abnb'} as-sheet" id="dlg-lst" aria-labelledby="dlg-lst-t" tabindex="-1" style="--dlg-px: ${web ? 20 : 18}px;"><div class="fdlg-h"><h3 id="dlg-lst-t" data-base="${title}">${title}</h3>${hact}<button type="button" class="fdlg-x" data-close-dlg="" aria-label="Close">×</button></div><div class="fdlg-b">${body}</div>${foot ? `<div class="fdlg-foot">${foot}</div>` : ''}</dialog>`);
    const dlg = $('dlg-lst'); dlg.showModal();
    const cm = $('chMsgs'); if (cm) cm.scrollTop = cm.scrollHeight;
    if (window.L && p.lat && p.lng) setTimeout(() => { const m = LF.map('pvMap', { zoomControl: false, attributionControl: false }).setView([p.lat, p.lng], 15); LF.tileLayer('https://{s}.tile.openstreetmap.de/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(m); LF.marker([p.lat, p.lng], { icon: LF.divIcon({ className: '', html: `<span class="zpin zpin-l zpin-pr m-${rent ? 'rent' : 'buy'}">${money(l.price, rent ? 'rent' : 'buy')}</span>`, iconSize: null }) }).addTo(m) }, 50);
  } catch (e) { toast(e.message) }
}
function closeListing() { const d = $('dlg-lst'); if (d) { try { d.close() } catch (_) { } d.remove() } closeQk() }
function closeQk() { document.querySelectorAll('.qk-pop').forEach(x => x.remove()); const d = $('dlg-lst'); if (d) d.classList.remove('qk-dim') }

/* quick pops (prototype qk-pop): Book a tour / Propose a price, anchored over the button */
function qkPop(btn, html) {
  closeQk(); const d = $('dlg-lst'); if (!d) return;
  d.classList.add('qk-dim');
  d.insertAdjacentHTML('beforeend', html);
  const pop = d.querySelector('.qk-pop'), r = btn.getBoundingClientRect(), W = Math.min(360, innerWidth - 16);
  const left = Math.max(8, Math.min(innerWidth - W - 8, r.left + r.width / 2 - W / 2));
  pop.style.cssText = `width:${W}px;left:${left}px;max-height:370px;--arrow:${r.left + r.width / 2 - left}px`;
  pop.style.top = Math.max(8, r.top - pop.offsetHeight - 10) + 'px';
}
function tourPop(btn) {
  const D = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') });
  const T = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
  qkPop(btn, `<div class="pop pop-menu qk-pop pop-up in" role="dialog" data-qk="tour"><div class="qk-h">Book a tour</div><div class="qk-cols"><div class="qk-col qk-days">${D.map((x, i) => `<button type="button" class="qk-pill${i ? '' : ' on'}" data-qd="${i}">${x}</button>`).join('')}</div><div class="qk-col qk-times">${T.map(t => `<button type="button" class="qk-pill" data-qt="${t}">${t}</button>`).join('')}</div></div><button type="button" class="btn qk-go" data-qgo="1" disabled="">Book Tour</button></div>`);
}
function offerPop(btn) {
  const l = LD.listing, rent = l.market !== 'sale', P = l.price, step = rent ? 1e6 : 1e8;
  const opts = [-15, -10, -5, 0, 5, 10, 15].map(k => [Math.round(P * (1 + k / 100) / step) * step, k]);
  qkPop(btn, `<div class="pop pop-menu qk-pop pop-up in" role="dialog" data-qk="offer"><div class="qk-h">Propose a price <small>Listed ${money(P, rent ? 'rent' : 'buy')}${rent ? ' / month' : ''}</small></div><div class="qk-row qk-prices">${opts.map(([v, k]) => `<button type="button" class="qk-pill" data-qv="${v}">${money(v, rent ? 'rent' : 'buy')}<small>${k ? (k > 0 ? '+' : '') + k + '%' : 'Listed'}</small></button>`).join('')}</div><button type="button" class="btn qk-go" data-qgo="1" disabled="">Send Offer</button></div>`);
}

async function afterAction() { await loadAll(); const id = LD.listing.id; await openListing(id); }
document.addEventListener('click', async e => {
  const t = e.target;
  const lst = t.closest('[data-lst]'); if (lst && !t.closest('.zc-heart,.zc-arr,.zc-mapb')) { openListing(lst.dataset.lst); return }
  if (t.closest('#dlg-lst [data-close-dlg]')) { closeListing(); return }
  const qk = t.closest('.qk-pop');
  if (!qk && document.querySelector('.qk-pop') && !t.closest('[data-ctbook],[data-ctinq]')) { closeQk() }
  if (t.closest('[data-ctbook]')) { e.stopPropagation(); if (LD.mine.tour) { toast('You already booked a tour'); return } tourPop(t.closest('[data-ctbook]')); return }
  if (t.closest('[data-ctinq]')) { e.stopPropagation(); offerPop(t.closest('[data-ctinq]')); return }
  if (qk) {
    const p = t.closest('.qk-pill');
    if (p) { const grp = p.parentElement; grp.querySelectorAll('.qk-pill').forEach(x => x.classList.toggle('on', x === p)); const go = qk.querySelector('.qk-go'); go.disabled = qk.dataset.qk === 'tour' ? !qk.querySelector('[data-qt].on') : !qk.querySelector('[data-qv].on'); return }
    if (t.closest('[data-qgo]')) {
      try {
        if (qk.dataset.qk === 'tour') {
          const di = +qk.querySelector('[data-qd].on').dataset.qd, tm = qk.querySelector('[data-qt].on').dataset.qt, d = new Date(); d.setDate(d.getDate() + di);
          await api(`/api/listings/${LD.listing.id}/tours`, { method: 'POST', body: { at: `${localDay(d)}T${tm}` } }); toast('Tour requested');
        } else { await api(`/api/listings/${LD.listing.id}/offers`, { method: 'POST', body: { price: +qk.querySelector('[data-qv].on').dataset.qv } }); toast('Offer sent') }
        closeQk(); await afterAction();
      } catch (err) { toast(err.message) }
      return;
    }
  }
  if (t.closest('[data-lstinq],[data-lstmsg]') && $('dlg-lst')) {
    try { const r = await api(`/api/listings/${LD.listing.id}/thread`, { method: 'POST' }); closeListing(); go('activity/' + (r.thread_id || (r.thread && r.thread.id))) } catch (err) { toast(err.message) }
    return;
  }
  const ls = t.closest('[data-lsec]'); if (ls) { const el = $(ls.dataset.lsec); ls.parentElement.querySelectorAll('[data-lsec]').forEach(b => b.setAttribute('aria-selected', String(b === ls))); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }
  if (t.closest('[data-lshare]')) { try { navigator.clipboard.writeText(location.origin + '/#lst/' + LD.listing.id) } catch (_) { } toast('Link copied'); return }
  const tg = t.closest('[data-lstog]'); if (tg) { const w = tg.closest('.ord-ls,.bk-ohead'); if (w) { const on = tg.getAttribute('aria-expanded') !== 'true'; tg.setAttribute('aria-expanded', String(on)); w.classList.toggle('ls-open', on) } return }
});
const localDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
document.addEventListener('submit', async e => {
  const f = e.target; if (f.id !== 'chatForm') return; e.preventDefault();
  const txt = f.t.value.trim(); if (!txt) return;
  try {
    let tid = f.dataset.chat;
    if (!tid && LD) { const r = await api(`/api/listings/${LD.listing.id}/thread`, { method: 'POST' }); tid = r.thread_id || (r.thread && r.thread.id); f.dataset.chat = tid }
    await api(`/api/threads/${tid}/messages`, { method: 'POST', body: { body: txt } }); f.t.value = '';
    if (f.closest('#dlg-lst')) await afterAction(); else if (window.reloadChat) reloadChat(tid);
  } catch (err) { toast(err.message) }
});
