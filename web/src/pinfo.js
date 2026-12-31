/* ── Property Information (prototype openPropInfo): gallery · status · tabs Overview / Listings / Claim / Fees / Units ── */
const PIS = __PISVG__;
const FEES = [['Service', 'Management fee', 'fixed'], ['CarParking', 'Car parking', 'fixed'], ['MotoParking', 'Bike parking', 'fixed'], ['Waste', 'Waste collection', 'fixed'], ['Internet', 'Internet', 'fixed'], ['Electricity', 'Electricity', 'usage'], ['Water', 'Water', 'usage']];
const PI = { id: null, tab: 'ov', r: null, edit: null };
const piFmt = n => (+n || 0).toLocaleString('en-US');
const piDays = l => { const d = utc(l.ends_at); return d ? Math.ceil((d - Date.now()) / 864e5) : 0 };
const piLive = r => r.listings.filter(l => l.state === 'active' || l.state === 'scheduled');
const piFurnN = f => (f || []).filter(x => x !== 'Balcony').length;
const piName = p => { const d = p.data || {}; return (p.parent_id ? p.name : (d.aptNo ? [d.aptNo, d.tower].filter(Boolean).join(', ') : String(p.name || '').replace(/^(Apartment|Studio|Duplex|Penthouse|Commercial|Shophouse|Office|Villa|House|Room)\s+/i, ''))) || p.kind };
const piAddr = p => { const w = wardName(p.ward_id) || (p.data || {}).ward_name || '', a = p.address || ''; return [a, a.includes(w) ? '' : w, cityName(p.city_id) === 'TP. Hồ Chí Minh' ? '' : cityName(p.city_id)].filter(Boolean).join(', ') };
const piPhotos = p => ((p.data || {}).photos || []).map(media);
const piCover = p => piPhotos(p)[0] || artRaw({ ...p, type: p.kind, id: hsh(p.id, 'art') % 100000 }, 0);
const piMine = () => (S.myProps || []).find(x => x.id === PI.id) || {};
const piOwner = () => piMine().mask === 'owner' || PI.r.claims.some(c => c.account_id === myId() && c.mask === 'owner');

async function openPropInfo(pid, tab) {
  try { PI.r = await api('/api/properties/' + pid) } catch (e) { toast(e.message); return }
  PI.id = pid; PI.tab = tab || 'ov'; PI.edit = null; const old = $('dlg-pinfo'); if (old) old.remove();
  const p = PI.r.property, web = isWeb(), own = piOwner();
  $('ownerPage').insertAdjacentHTML('beforeend', `<dialog class="fdlg pinfo-sheet pi-page ld-pop ld-hasfoot pi-ldstyle${web ? ' pstd' : ''} as-sheet" id="dlg-pinfo" aria-labelledby="dlg-pinfo-t" tabindex="-1"><div class="fdlg-h"><h3 id="dlg-pinfo-t">Property Information</h3><button type="button" class="fdlg-back pi-back" data-close-dlg="" aria-label="Back">${PIS.back}</button><button type="button" class="fdlg-x" data-close-dlg="" aria-label="Close">×</button>${own ? `<button type="button" class="pi-del" data-pidel="${p.id}" aria-label="Delete property">${PIS.trash}</button>` : ''}<button type="button" class="ld-hmore" data-hdmore="pi" aria-label="More" aria-haspopup="menu">${PIS.dots}</button></div><div class="fdlg-b">${piBody()}</div><div class="fdlg-foot${web ? '' : ' m2-solo'}"><div class="pi-footbar">${piCta()}</div></div></dialog>`);
  const d = $('dlg-pinfo'); d.addEventListener('close', () => { if (d.isConnected) d.remove() }, { once: true }); d.showModal(); d.style.setProperty('--dlg-px', getComputedStyle(d).paddingLeft); piGalWatch();
}
function piGalWatch() { const d = $('dlg-pinfo'), g = d && d.querySelector('.pi-gal'), c = d && d.querySelector('.pi-cnt b'); if (g && c) g.addEventListener('scroll', () => { c.textContent = Math.round(g.scrollLeft / g.clientWidth) + 1 }, { passive: true }) }
function piStatus() {
  const r = PI.r, p = r.property, live = piLive(r);
  if (p.status === 'sold') return { k: 'sold', t: 'Sold' };
  if (p.status === 'rented') return { k: 'rented', t: 'Rented' };
  if (live.length) return { k: 'listed', t: 'Listed', items: live.map(l => { const n = piDays(l), sch = l.state === 'scheduled'; return { id: l.id, t: l.market, k: sch ? 'sched' : 'act', lbl: sch ? 'Scheduled' : 'Active', days: sch ? '' : n <= 0 ? 'Expired' : n === 1 ? '1 day left' : n + ' days left', price: +l.price ? money(+l.price, l.market === 'rent' ? 'rent' : 'buy') : '' } }) };
  return { k: 'ok', t: 'Available', sub: r.units.length ? 'Units are listed one by one from the Units tab. The building itself can only be listed for sale, as a whole.' : 'No one is listing this property yet. Tap Create Listing to list it for rent or sale on PlatformS.' };
}
function piCta() {
  const p = PI.r.property, live = piLive(PI.r), full = live.length >= (p.parent_id ? 1 : 2), dis = full || ['sold', 'rented'].includes(p.status);
  return dis ? `<button type="button" class="btn wide pi-cta pi-cta-dis" data-ppwhy="${p.id}" aria-disabled="true">${PIS.ctaplus} Create Listing</button>` : `<button type="button" class="btn wide pi-cta" data-newlst="${p.id}">${PIS.ctaplus} Create Listing</button>`;
}
function piBody() {
  const r = PI.r, p = r.property, d = p.data || {}, PH = piPhotos(p), S0 = piStatus(), own = piOwner(), me = S.me.account || {};
  const gal = PH.length ? `<div class="pi-gal" data-pigal="${p.id}">${PH.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</div><button type="button" class="pi-cnt" data-piphotos="${p.id}" aria-label="Manage photos"><b>1</b> / ${PH.length}</button>` : `<div class="pi-gal" data-pigal="${p.id}"><img src="${piCover(p)}" alt="" loading="lazy"></div><button type="button" class="pi-cnt" data-piphotos="${p.id}" aria-label="Manage photos"><b>1</b> / 1</button>`;
  const spec = [p.kind, d.area_m2 ? d.area_m2 + ' m²' : '', d.beds ? d.beds + ' BE' : '', d.baths ? d.baths + ' BA' : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('<i class="sp-dot">·</i>');
  const mine = piMine(), ok = (mine.status || 'approved') === 'approved';
  const role = own ? `<i class="pp-rolep pp-rolep-owner pp-rolep-${ok ? 'ok' : 'wait'} pi-role" data-ppver="${p.id}" title="${ok ? 'Verified' : 'Pending'}">${PIS.ok}Owner</i>` : '<i class="pp-rolep pp-rolep-agent pi-role">Agent</i>';
  const st = `<div class="pi-card pi-stbox"><div class="pi-st pi-st-${S0.k}"><div class="pi-st-h"><span class="pi-st-lbl">${PIS.tag}Listing Status</span><i class="pi-stb pi-stb-${S0.k}">${esc(S0.t)}</i></div>${S0.sub ? `<p class="pi-st-sub">${esc(S0.sub)}</p>` : ''}${S0.items ? `<div class="pi-lrows">${S0.items.map(x => `<button type="button" class="pi-lrow" data-pild="${x.id}"><span class="pi-lr-t"><span class="pi-lr-pr-${x.t}">For ${x.t === 'rent' ? 'Rent' : 'Sale'}</span>${x.price ? ` · <b class="pi-lr-pr pi-lr-pr-${x.t}">${esc(x.price)}</b>` : ''}</span><span class="pi-lr-s"><span class="pi-lr-top"><i class="pi-lr-p pi-lr-${x.k}">${x.lbl}</i></span>${x.days ? `<small>${x.days}</small>` : ''}</span>${PIS.lchev}</button>`).join('')}</div>` : ''}</div></div>`;
  const T = [['ov', 'Overview'], ['hist', 'Listings'], ['claim', 'Claim'], ['fees', 'Fees'], ['units', 'Units']], cur = T.some(t => t[0] === PI.tab) ? PI.tab : 'ov';
  return `<div class="pi-wrap"><div class="pi-galw">${gal}</div>
  <div class="pi-card"><div class="pi-head"><b class="pi-name">${esc(piName(p))}</b></div>
  <div class="pi-addr pi-addr-ni"><span>${esc(piAddr(p))}</span></div><div class="pi-spec"><span class="lst-specs">${spec}</span></div><div class="pi-rolebox pi-rolerow"><span class="pi-rl-t"><img class="avatar sm pi-rl-av" src="${me.avatar ? media(me.avatar) : avatarSVG(me.name || '')}" alt="">You claimed as</span>${role}</div></div>
  ${st}
  <div class="pi-body"><div class="pi-tabs" role="tablist">${T.map(([k, l]) => `<button type="button" role="tab" data-pitab="${k}" aria-selected="${cur === k}">${l}</button>`).join('')}</div><div class="pi-pane${cur === 'ov' ? ' pi-colpane' : ''}" data-pipane="${cur}">${piPane(cur)}</div></div></div>`;
}
const piHome = p => `<div class="nlp-homec pc-homec"><div class="rq-home"><img src="${piCover(p)}" alt=""><span class="rq-home-t"><b>${esc(piName(p))}</b><small>${esc([p.address, wardName(p.ward_id)].filter(Boolean).join(' · '))}</small></span></div></div>`;
const piEmb = (p, inner) => `<div id="dlg-pcard" class="pi-emb  tf-sheet tpk-sheet bk-post-sheet nlp-sheet pc-sheet${isWeb() ? ' pstd' : ''} as-sheet sh-in"><div class="tpk-post bk-post nlp-post pc-post">${piHome(p)}<div class="pc-sec">${inner}</div></div></div>`;
const piSec = h => `<div class="pi-sec">${h}</div>`;
const piKv = rows => rows.filter(r => r[1] !== '' && r[1] != null).map(([k, v]) => `<div class="tp-kvi w"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
const piColH = (t, acts) => `<div class="st-h pi-colh" data-pick="ov|${t}"><h3 class="ap-sub">${t}</h3>${acts}<i class="pi-chev" aria-hidden="true">${PIS.chev}</i></div>`;
const piEditBtns = k => `<span class="tp-acts"><button type="button" class="ld-edit ld-edit-x" data-picancel="${k}">Cancel</button><button type="button" class="ld-edit ld-edit-ok" data-pisave="${k}">${PIS.uok} Save</button></span>`;
const piPk = (name, val, opts, title) => { const o = [['', '—'], ...opts.map(x => [x, x])], cur = o.find(x => x[0] === String(val ?? '')) || o[0]; return `<div class="pk-f"><input type="hidden" name="${name}" value="${esc(cur[0])}"><button type="button" class="pk" data-pop="1" data-pk="${esc(JSON.stringify(o))}" data-pk-title="${title}"><span>${esc(cur[1])}</span>${PIS.pkchev}</button></div>` };
const DIRS = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'];
function piChecks(name, all, on, ro) { return `<div class="fn-grid">${[...all.filter(x => on.includes(x)), ...all.filter(x => !on.includes(x))].map(v => `<label class="fn-it${on.includes(v) ? ' on' : ''}${ro ? ' ro' : ''}"><input type="checkbox" name="${name}" value="${esc(v)}"${on.includes(v) ? ' checked' : ''}${ro ? ' disabled' : ''}><i class="is-ic">${PIS.ic[v] || ''}</i><span>${esc(v)}</span><b class="ld-tick">${PIS.tick}</b></label>`).join('')}</div>` }
function piPane(k) {
  const r = PI.r, p = r.property, d = p.data || {}, own = piOwner(), E = PI.edit;
  if (k === 'ov') {
    const gen = piKv([['Property', piName(p)], ['Type', p.kind], ['Address', piAddr(p)], ['Unit', d.aptNo ? ['Unit ' + d.aptNo, d.tower, projName(p.project_id)].filter(Boolean).join(', ') : ''], ['Project', !d.aptNo ? projName(p.project_id) : '']]);
    const det = E === 'detail' ? `<form class="st-card tp-kv ed tp-compact" data-tpform="detail" onsubmit="return false"><fieldset><div class="ig"><div class="ig-c"><small>Bedrooms</small>${piPk('beds', d.beds, ['Studio', '1', '2', '3', '4', '5', '6+'], 'Bedrooms')}</div><div class="ig-c"><small>Bathrooms</small>${piPk('baths', d.baths, ['1', '2', '3', '4', '5+'], 'Bathrooms')}</div><div class="ig-c"><small>Floor area (m²)</small><input name="floorArea" value="${esc(d.area_m2 || '')}" type="number" min="0" inputmode="numeric" placeholder="—" autocomplete="off"></div><div class="ig-c"><small>Year built</small><input name="built" value="${esc(d.built || '')}" type="number" min="0" inputmode="numeric" placeholder="—" autocomplete="off"></div><div class="ig-c"><small>Main door</small>${piPk('facing', d.facing, DIRS, 'Main door')}</div><div class="ig-c"><small>Balcony</small>${piPk('facingBalcony', d.facing_balcony, DIRS, 'Balcony')}</div></div></fieldset></form>`
      : `<div class="st-card tp-kvc">${piKv([['Bedrooms', d.beds], ['Bathrooms', d.baths], ['Floor area', d.area_m2 ? d.area_m2 + ' m²' : ''], ['Main door', d.facing], ['Balcony', d.facing_balcony], ['Year built', d.built]]) || '<div class="tp-kvi w"><span>No details yet</span><b></b></div>'}</div>`;
    const fac = d.facilities || [], am = d.amenities || [], fn = piFurnN(fac);
    const edBtn = (k2, at) => own ? (E === k2 ? piEditBtns(k2) : `<span class="tp-acts"><button type="button" class="ld-edit" ${at}>${PIS.edit} Edit</button></span>`) : '';
    return piSec(piEmb(p, `<div class="tp-pane pc-pane"><div class="tp-one"><div class="setup-top st-gen pi-col">${piColH('General', '')}<div class="st-card tp-kvc">${gen}</div></div><div class="setup-top st-gen pi-col${E === 'detail' ? '' : ' pi-cold'}">${piColH('Details', own ? (E === 'detail' ? piEditBtns('detail') : `<button type="button" class="ld-edit" data-piedit="detail">${PIS.edit} Edit</button>`) : '')}${det}</div></div></div>`))
      + piSec(piEmb(p, `<div class="tp-pane pc-pane"><div class="tp-one tp-facbox pi-col${E === 'fac' ? '' : ' pi-cold'}">${piColH('Facilities ', edBtn('fac', 'data-piedit="fac"'))}<div class="pi-sub"><small class="tp-cnt" id="tpFacN">${fac.length} of ${PIS.facs.length}</small><span class="pp-lfac pp-lfac-${fn ? 'full' : 'none'}" id="tpFacBadge">${fn ? 'Furnished ' + fn : 'Empty'}</span></div><form class="fn-form" data-facinline="${p.id}" onsubmit="return false">${piChecks('pfac', PIS.facs, fac, E !== 'fac')}</form></div></div>`))
      + piSec(piEmb(p, `<div class="tp-pane pc-pane"><div class="tp-one tp-facbox pi-col${E === 'am' ? '' : ' pi-cold'} pi-col-last">${piColH('Amenities ', edBtn('am', 'data-piedit="am"'))}<div class="pi-sub"><small class="tp-cnt" id="tpAmN">${am.length} of ${PIS.ams.length}</small></div><form class="fn-form" data-aminline="${p.id}" onsubmit="return false">${piChecks('pam', PIS.ams, am, E !== 'am')}</form></div></div>`));
  }
  if (k === 'hist') {
    const L = r.listings; if (!L.length) return '<p class="pp-none">No listing history yet.</p>';
    const c0 = piCover(p), D = s => { const t = utc(s); return t ? t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '' };
    return `<div class="ld-list pi-lst">${L.map(l => { const n = piDays(l), live = l.state === 'active' && n > 0, sk = live ? 'on' : l.state === 'scheduled' ? 'on' : l.state === 'expired' || (l.state === 'active' && n <= 0) ? 'exp' : 'end', st = live ? `Listed · ${n}d left` : l.state === 'scheduled' ? 'Scheduled' : sk === 'exp' ? 'Expired' : 'Ended', rent = l.market === 'rent', t = (l.data || {}).terms || {}, fn = piFurnN(d.facilities);
      return `<div class="ld-row pi-lrow pi-hrow pi-h-${sk}" ${live || l.state === 'scheduled' ? `data-pilopen="${l.id}" role="button" tabindex="0"` : ''}><span class="lf-ph pp-ph"><img src="${c0}" alt=""></span><span class="pp-t"><b><span class="pi-htt">${esc(l.title || (rent ? 'For Rent' : 'For Sale'))}</span><i class="pi-hst pi-hst-${sk}">${esc(st)}</i></b><small>${D(live || l.state === 'scheduled' ? l.starts_at : l.ends_at)}</small>${+l.price ? `<span class="z3-p"><em class="zc-pr m-${rent ? 'rent' : 'buy'}">${money(+l.price, rent ? 'rent' : 'buy')}</em>${rent ? `<small>/month${+t.min_lease_months ? ' · Min ' + leaseLabel(t.min_lease_months) : ''}</small><span class="lst-furnbadge top z3-fb ${fn ? 'full' : 'none'}">${fn ? 'Furnished ' + fn : 'Empty'}</span>` : (+d.area_m2 ? `<small>· ${money(l.price / d.area_m2, 'rent')}/m²</small>` : '')}</span>` : ''}</span>${live ? '<i class="pc-go">›</i>' : ''}</div>` }).join('')}</div>`;
  }
  if (k === 'claim') {
    const C = r.claims; if (!C.length) return '<p class="pp-none">No claims yet.</p>';
    const age = s => { const n = daysAgo(s); return n < 1 ? 'Today' : n < 30 ? n + 'd' : n < 365 ? Math.round(n / 30) + 'mo' : Math.round(n / 365) + 'y' }, tt = s => { const t = utc(s); return t ? `${t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · ${t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '' };
    return piSec(`<div id="dlg-clh" class="pi-emb  ld-sheet pstd as-sheet sh-in"><div class="ld-list clh-list">${C.map(c => { const me = c.account_id === myId(); return `<div class="ld-row clh-row"><img class="avatar sm" src="${c.avatar ? media(c.avatar) : avatarSVG(c.name)}" alt=""><span class="clh-t"><b>${me ? 'You' : esc(c.name)}</b><small title="${tt(c.created_at)}">${age(c.created_at)}</small></span><i class="pp-rolep pp-rolep-${c.mask} clh-rolep">As ${c.mask === 'owner' ? 'Owner' : 'Agent'}${c.status === 'pending' ? ' · Pending' : ''}</i>${me && c.mask === 'owner' ? `<button type="button" class="clh-edit" data-pcownsolo="${p.id}" aria-label="Ownership">${PIS.clpen}</button>` : ''}</div>` }).join('')}</div></div>`);
  }
  if (k === 'fees') {
    const F = d.fees || {}, ed = E === 'fees', tot = FEES.reduce((s, [key]) => s + ((F[key] || {}).mode !== 'usage' ? +(F[key] || {}).amt || 0 : 0), 0);
    const row = ([key, lbl, m0]) => { const f = F[key] || {}, mode = f.mode || m0, usage = mode === 'usage'; return `<div class="urow fee-row fee4" data-feek="${key}"><b class="fee4-n">${lbl}</b><div class="pk-f"><input type="hidden" name="fmode_${key}" value="${mode}"><button type="button" class="pk"${ed ? '' : ' disabled'} data-pop="1" data-pk="${esc(JSON.stringify([['usage', 'By usage'], ['fixed', 'Fixed']]))}" data-pk-title="${lbl}"><span>${usage ? 'By usage' : 'Fixed'}</span>${PIS.pkchev}</button></div><span class="nr-pin fee-pin${usage ? ' fee4-na' : ''}"><input class="money-in" inputmode="numeric" value="${!usage && +f.amt ? piFmt(f.amt) : ''}" placeholder="${usage ? 'Pay bill' : '0'}" data-feeamt="${key}"${ed && !usage ? '' : ' disabled'}><i class="nr-cur">đ</i></span></div>` };
    return piEmb(p, `<div class="tp-pane pc-pane"><div class="tp-one tp-facbox tp-feebox"><div class="st-h"><h3 class="ap-sub">Fees <small class="tp-cnt tp-tot">${piFmt(tot)} đ / month</small></h3>${own ? (ed ? `<span class="tp-acts"><button type="button" class="ld-edit ld-edit-x" data-picancel="fees">Cancel</button><button type="button" class="ld-edit ld-edit-ok" data-pisave="fees">${PIS.uok} Save</button></span>` : `<span class="tp-acts"><button type="button" class="ld-edit" data-piedit="fees">${PIS.edit} Edit</button></span>`) : ''}</div><div class="ap"><div class="ulist">${FEES.map(row).join('')}</div></div></div></div>`);
  }
  if (k === 'units') {
    const U = r.units, canAdd = own && !p.parent_id;
    if (!U.length) return piEmb(p, `<div class="tp-one pc-box pc-units" data-pcunits="1"><div class="um-host"><div class="um-bar"><h3 class="ap-sub">Rooms</h3><span class="um-acts">${canAdd ? `<button type="button" class="ld-edit" data-piaddunit="${p.id}">${PIS.plus} Add room</button>` : ''}</span></div><form class="um-form" id="umList" novalidate><div class="pp-empty pc-uempty"><i>${PIS.uempty}</i><b>${p.parent_id ? 'This is a unit' : 'No rooms on this property'}</b><small>${p.parent_id ? 'Units cannot be split again.' : 'Add a room to rent or sell its rooms or floors one by one.'}</small></div></form></div></div>`);
    const live = id => (S.myListings || []).some(l => l.property_id === id && (l.state === 'active' || l.state === 'scheduled'));
    return `<div class="tp-one tp-facbox pi-units"><div class="st-h"><h3 class="ap-sub">Units <small class="tp-cnt">${U.length}</small></h3><span class="tp-acts">${canAdd ? `<button type="button" class="ld-edit" data-piaddunit="${p.id}">${PIS.plus} Add unit</button>` : ''}</span></div><div class="pi-ulist">${U.map(u => { const ud = u.data || {}, st = u.status === 'rented' ? ['rented', 'Rented'] : live(u.id) ? ['listed', 'Listed'] : ['avail', 'Available']; return `<div class="pi-urow" data-piunit="${u.id}" role="button" tabindex="0"><span class="lf-ph pp-ph"><img src="${piCover(u)}" alt=""></span><span class="pi-ut"><b>${esc(u.name)}</b><small>${esc([u.kind, ud.area_m2 ? ud.area_m2 + ' m²' : '', ud.facing].filter(Boolean).join(' · '))}</small></span><i class="pi-ust pi-ust-${st[0]}">${st[1]}</i><i class="pc-go">›</i></div>` }).join('')}</div></div>`;
  }
  return '';
}
function piRe(keepScroll = true) {
  const d = $('dlg-pinfo'); if (!d) return; const pane = d.querySelector('.pi-pane'), b = d.querySelector('.fdlg-b'), y = b ? b.scrollTop : 0;
  pane.dataset.pipane = PI.tab; pane.classList.toggle('pi-colpane', PI.tab === 'ov'); pane.innerHTML = piPane(PI.tab); if (keepScroll && b) b.scrollTop = y;
}
async function piRefresh() { PI.r = await api('/api/properties/' + PI.id); const d = $('dlg-pinfo'); if (!d) return; const b = d.querySelector('.fdlg-b'), y = b.scrollTop; b.innerHTML = piBody(); b.scrollTop = y; d.querySelector('.pi-footbar').innerHTML = piCta(); piGalWatch() }
async function piSave(k) {
  const d = $('dlg-pinfo'), p = PI.r.property, data = {};
  if (k === 'detail') { const f = d.querySelector('[data-tpform="detail"]'), v = n => f[n].value.trim(); Object.assign(data, { beds: v('beds') || null, baths: v('baths') || null, area_m2: +v('floorArea') || null, built: +v('built') || null, facing: v('facing') || null, facing_balcony: v('facingBalcony') || null }) }
  if (k === 'fac') data.facilities = [...d.querySelectorAll('[data-facinline] [name=pfac]:checked')].map(i => i.value);
  if (k === 'am') data.amenities = [...d.querySelectorAll('[data-aminline] [name=pam]:checked')].map(i => i.value);
  if (k === 'fees') { const F = {}; FEES.forEach(([key]) => { const mode = d.querySelector(`[name=fmode_${key}]`).value, amt = +d.querySelector(`[data-feeamt=${key}]`).value.replace(/\D/g, '') || 0; F[key] = mode === 'usage' ? { mode } : { mode, amt } }); data.fees = F }
  try { await api('/api/properties/' + p.id, { method: 'PATCH', body: { data } }); PI.edit = null; await piRefresh(); loadAll().then(() => { if (!$('dlg-pinfo')) render() }); toast('Saved') } catch (e) { toast(e.message) }
}
document.addEventListener('click', async e => {
  const t = e.target;
  const po = t.closest('[data-ppopen]'); if (po && !t.closest('#dlg-pinfo')) { e.preventDefault(); e.stopImmediatePropagation(); openPropInfo(po.dataset.ppopen); return }
  if (!t.closest('#dlg-pinfo')) return;
  const tb = t.closest('[data-pitab]'); if (tb) { PI.tab = tb.dataset.pitab; PI.edit = null; document.querySelectorAll('#dlg-pinfo [data-pitab]').forEach(b => b.setAttribute('aria-selected', String(b === tb))); piRe(false); return }
  const ed = t.closest('[data-piedit]'); if (ed) { e.stopPropagation(); PI.edit = ed.dataset.piedit; piRe(); return }
  if (t.closest('[data-picancel]')) { e.stopPropagation(); PI.edit = null; piRe(); return }
  const sv = t.closest('[data-pisave]'); if (sv) { e.stopPropagation(); piSave(sv.dataset.pisave); return }
  const ch = t.closest('.pi-colh'); if (ch && !t.closest('button')) { ch.parentElement.classList.toggle('pi-cold'); return }
  const lr = t.closest('[data-pild],[data-pilopen]'); if (lr) { const id = lr.dataset.pild || lr.dataset.pilopen; if (typeof openListing === 'function') openListing(id); return }
  const pu = t.closest('[data-piunit]'); if (pu) { openPropInfo(pu.dataset.piunit); return }
  const au = t.closest('[data-piaddunit]'); if (au) { propForm({ parent: PI.r.property }); return }
  const ph = t.closest('[data-piphotos]'); if (ph) { const P = piPhotos(PI.r.property); if (P.length) { LPH['p:' + PI.id] = P; openPhotoSlide('p:' + PI.id, +(t.closest('.pi-galw').querySelector('.pi-cnt b').textContent) - 1) } return }
  if (t.closest('[data-ppwhy]')) { toast(piLive(PI.r).length ? 'This property is already listed' : 'This property cannot be listed right now'); return }
  if (t.closest('[data-pcownsolo]')) { toast('Ownership: ' + (piMine().owner_type === 'company' ? 'Company' : 'Individual')); return }
  const del = t.closest('[data-pidel]');
  if (del) { const p = PI.r.property; if (!await askConfirm(`Remove ${piName(p)} from Properties?`, { title: 'Remove', yes: 'Remove', danger: true })) return; try { await api('/api/properties/' + p.id, { method: 'DELETE' }); $('dlg-pinfo').close(); toast('Removed ' + piName(p)); await loadAll(); render() } catch (er) { toast(er.message) } return }
}, true);
document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('#dlg-pinfo')) return; if (/^fmode_/.test(t.name)) { const k = t.name.slice(6), i = $('dlg-pinfo').querySelector(`[data-feeamt=${k}]`), usage = t.value === 'usage'; i.disabled = usage; i.placeholder = usage ? 'Pay bill' : '0'; if (usage) i.value = ''; i.parentElement.classList.toggle('fee4-na', usage) } if (t.matches('[data-facinline] [name=pfac],[data-aminline] [name=pam]')) t.closest('label').classList.toggle('on', t.checked) });
document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('#dlg-pinfo .money-in')) { const n = t.value.replace(/\D/g, ''); t.value = n ? piFmt(n) : '' } });
