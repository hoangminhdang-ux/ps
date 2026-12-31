/* ── Create Listing (prototype openListingSheet mode:new): post view · Terms / Facility sheets · photos · publish time ── */
const LSTT = __LSTT__;
const LN = { pid: null, mkt: 'rent', photos: [], fac: [], fac0: [], starts: null, busy: 0, title: '', intro: '' };
const KIND_VI = { Apartment: 'căn hộ', Studio: 'căn hộ studio', Duplex: 'căn hộ duplex', Penthouse: 'penthouse', House: 'nhà phố', Villa: 'biệt thự', Office: 'văn phòng', Room: 'phòng', Commercial: 'mặt bằng', Shophouse: 'shophouse', Land: 'đất', Building: 'tòa nhà', Warehouse: 'kho' };
const lnProp = () => (S.myProps || []).find(p => p.id === LN.pid) || {};
const lnDlg = () => $('dlg-lnew');
const lnNum = v => +String(v || '').replace(/\D/g, '') || 0;
const lnF = () => lnDlg().querySelector('#nrForm');
function pkRefresh(root) {
  root.querySelectorAll('.pk-f').forEach(f => { if (f.classList.contains('pk-combo')) return; const i = f.querySelector('input'), b = f.querySelector('.pk[data-pk]'); if (!b || !i) return; const O = JSON.parse(b.dataset.pk).filter(x => x[0] !== '__h'), m = O.find(x => String(x[0]) === i.value) || O[0]; if (m && !O.some(x => String(x[0]) === i.value)) i.value = m[0]; const sp = b.querySelector('span'); if (sp && m) sp.textContent = m[1] });
}
function lnCanList(p, mkt) {
  const L = (S.myListings || []).filter(l => l.property_id === p.id && (l.state === 'active' || l.state === 'scheduled'));
  if (L.some(l => l.market === mkt)) return 'Already listed';
  if (mkt === 'sale' && p.parent_id) return 'Units are rent only';
  if (mkt === 'rent' && (S.myProps || []).some(x => x.parent_id === p.id)) return 'List each unit';
  if (['sold', 'rented'].includes(p.status)) return 'Not available';
  return '';
}
function lnMenu(btn, pid) {
  const p = (S.myProps || []).find(x => x.id === pid) || (PI.r && PI.r.property); if (!p) return;
  const r = lnCanList(p, 'rent'), s = lnCanList(p, 'sale');
  openMenu(btn, [{ k: 'rent', l: 'List For Rent', ic: 'tag', dis: !!r, sub: r }, { k: 'sale', l: 'List For Sale', ic: 'deal', dis: !!s, sub: s }], k => openNewListing(pid, k));
}
function lnTitle(p) {
  const d = p.data || {}, rent = LN.mkt === 'rent', proj = projName(p.project_id);
  return [`${rent ? 'Cho thuê' : 'Bán'} ${KIND_VI[p.kind] || (p.kind || '').toLowerCase()}${+d.beds ? ' ' + d.beds + 'PN' : ''} ${proj || pName(p)}`, d.area_m2 ? d.area_m2 + 'm²' : ''].filter(Boolean).join(', ');
}
function lnSummary() {
  const f = lnF(), rent = LN.mkt === 'rent', price = lnNum(rent ? f.rent.value : f.price.value), mk = rent ? 'For Rent' : 'For Sale', fn = piFurnN(LN.fac), v = n => (f[n] || {}).value;
  const lab = n => { const i = f.querySelector(`[name=${n}]`), b = i && i.closest('.pk-f').querySelector('.pk span'); return b ? b.textContent : '' };
  const tags = price ? (rent ? [`${money(price, 'rent')} / month${v('vat') === 'inc' ? ' · VAT incl.' : ''}`, v('rentNego') === 'fixed' ? 'Fixed price' : 'Negotiable', v('depMonths') ? `Deposit ${lab('depMonths')}` : '', `Pay ${lab('payCycle').toLowerCase()}`, v('minLease') ? `Min length ${lab('minLease')}` : '', 'For Home', v('availFrom') && v('availFrom') > new Date().toISOString().slice(0, 10) ? `Available ${v('availFrom')}` : 'Available now', fn ? 'Furnished ' + fn : 'Empty']
    : [money(price, 'buy') + (v('saleVat') === 'inc' ? ' · VAT incl.' : ''), v('saleNego') === 'fixed' ? 'Fixed price' : 'Negotiable', lab('saleLegal'), v('saleHandover') === 'now' ? 'Handover immediately' : 'Handover on a date']) : [];
  const d = lnDlg(), q = d.querySelector('[data-nlpq=terms] .nlp-qs'), qf = d.querySelector('[data-nlpq=furn] .nlp-qs');
  q.textContent = `${mk} · ${price ? money(price, rent ? 'rent' : 'buy') : 'Set price'}`; q.classList.toggle('nlp-qerr', !price);
  d.querySelector('[data-nlpq=terms] .nlp-qreq').hidden = !!price;
  qf.textContent = fn ? 'Furnished ' + fn : LN.fac.length ? LN.fac.length + ' items' : 'Select';
  d.querySelector('.nlp-tags').innerHTML = tags.filter(Boolean).map(t => `<button type="button" class="nlp-tag" data-nlp="terms">${esc(t)}</button>`).join('');
  d.querySelector('[data-nlpgo]').classList.toggle('nlp-pdis', !price); d.querySelector('[data-nlpgo]').disabled = false;
  const r = d.querySelector('[data-nlp=terms].nlp-fb'); if (r) r.classList.toggle('on', !price);
}
const lnPhs = () => LN.photos.map((u, k) => `<button type="button" class="nlp-pht" data-nlpphs="${k}"><img src="${esc(media(u))}" alt="" loading="lazy">${k ? '' : '<em class="nlp-phc">Cover</em>'}</button>`).join('');
function openNewListing(pid, mkt = 'rent', keep) {
  const p = (S.myProps || []).find(x => x.id === pid); if (!p) { toast('Property not found'); return }
  const why = lnCanList(p, mkt); if (why && !keep) { toast(why); return }
  if (!keep) Object.assign(LN, { pid, photos: ((p.data || {}).photos || []).slice(), fac: ((p.data || {}).facilities || []).slice(), starts: null, title: '', intro: '' }), LN.fac0 = LN.fac.slice();
  LN.mkt = mkt; ['dlg-pinfo'].forEach(id => { const x = $(id); if (x) x.remove() });
  const me = S.me.account || {}, d = p.data || {}, cover = media(LN.photos[0] || '') || propCover(p);
  const who = `<span class="avatar" style="background:#FAF0DC;color:#8A6412">${esc(initials(me.name))}</span><span class="bk-who-t"><b>${esc(me.name || '')}</b></span>`;
  const body = LSTT[mkt].replace('%COVER%', esc(cover)).replace('%NAME%', esc(pName(p))).replace('%SUB%', esc([pcode(p.id), p.address, pPlace(p)].filter(Boolean).join(' · '))).replace('%WHO%', who).replace('%PHS%', lnPhs()).replace('%TSUM%', '<small class="nlp-qs"></small>').replace('%FSUM%', '<small class="nlp-qs"></small>').replace('%TAGS%', '');
  const o = lnDlg(); if (o) o.remove();
  $('ownerPage').insertAdjacentHTML('beforeend', `<dialog class="fdlg tf-sheet tpk-sheet bk-post-sheet nlp-sheet nlp-tabs${isWeb() ? ' pstd' : ''} as-sheet" id="dlg-lnew" aria-labelledby="dlg-${mkt}new-t" tabindex="-1">${body}</dialog>`);
  const dl = lnDlg(), f = lnF(), today = new Date().toISOString().slice(0, 10);
  dl.querySelector('.nlp-title').value = LN.title; const ta = dl.querySelector('.nlp-ta'); ta.value = LN.intro; ta.style.height = '';
  f.querySelectorAll('input.money-in').forEach(i => i.value = '');
  const set = (n, v) => { const i = f.querySelector(`[name=${n}]`); if (i) i.value = v };
  if (mkt === 'rent') { set('rent', +d.rent ? piFmt(d.rent) : ''); set('vat', d.vat ? 'inc' : 'no'); set('rentNego', 'fixed'); set('depMonths', String(d.deposit_months || 2)); set('payCycle', '1'); set('minLease', String(d.min_lease_months || 12)); }
  else { set('price', +d.price ? piFmt(d.price) : ''); set('saleVat', 'no'); set('saleNego', 'fixed'); set('saleLegal', 'pink'); set('saleHandover', 'now') }
  set('availFrom', today); const av = f.querySelector('[name=availFrom]'); if (av) av.min = today;
  const fs = f.querySelector('[data-feepick] span'); if (fs) { const F = d.fees || {}, n = Object.values(F).filter(x => x && (x.mode === 'usage' || +x.amt)).length; fs.textContent = n ? `${n} fees · tenant pays` : 'No fees set' }
  const fp = f.querySelector('[data-furnpick]'); if (fp) fp.closest('.pk-f').remove();
  pkRefresh(f); dl.showModal(); dlgFit(dl); lnSummary();
}
function lnSheet(tab) {
  const d = lnDlg(); lnClose(true);
  const pane = tab === 'terms' ? d.querySelector('.nlp-tw') : d.querySelector(`.nlp-pane[data-pane=${tab}]`); if (!pane) return;
  if (tab === 'furn') pane.innerHTML = `<div class="tp-pane nlp-fac"><div class="tp-one tp-facbox"><div class="st-h"><h3 class="ap-sub">Facilities <small class="tp-cnt" id="tpFacN">${LN.fac.length} of ${PIS.facs.length}</small></h3><span class="tp-acts"><span class="pp-lfac pp-lfac-${piFurnN(LN.fac) ? 'full' : 'none'}" id="tpFacBadge">${piFurnN(LN.fac) ? 'Furnished ' + piFurnN(LN.fac) : 'Empty'}</span></span></div><form class="fn-form" data-lnfac="1" onsubmit="return false">${piChecks('pfac', PIS.facs, LN.fac, false)}</form></div></div>`;
  if (tab === 'photos') pane.innerHTML = `<div class="nlp-phgrid">${LN.photos.map((u, k) => `<div class="ph-t"><img src="${esc(media(u))}" alt=""><button type="button" class="ph-x" data-lnrm="${k}" aria-label="Remove">×</button></div>`).join('') || '<p class="od-empty ph-empty">No photos yet.</p>'}</div>`;
  const sb = LSTT.parts.sbar.replace(/<span><button type="button" class="nlp-smkt"[\s\S]*?<\/button><\/span>/, tab === 'terms' ? `<span><button type="button" class="nlp-smkt" data-nlpsm="1"><span>${LN.mkt === 'rent' ? 'For Rent' : 'For Sale'}</span>${ico('chev', 16)}</button></span>` : '<span></span>').replace(/<h3>[^<]*<\/h3>/, `<h3>${tab === 'terms' ? 'Terms' : tab === 'furn' ? 'Facilities' : 'Photos'}</h3>`);
  pane.insertAdjacentHTML('afterbegin', sb); pane.hidden = false; pane.classList.add('nlp-sheetpane'); if (tab === 'terms') pane.classList.add('nlp-ton', 'nlp-ted');
  d.classList.add('nlp-sh'); d.dataset.tab = tab;
}
function lnClose(silent) {
  const d = lnDlg(); if (!d) return; d.classList.remove('nlp-sh'); delete d.dataset.tab;
  d.querySelectorAll('.nlp-sbar').forEach(x => x.remove());
  const tw = d.querySelector('.nlp-tw'); tw.hidden = true; tw.classList.remove('nlp-ton', 'nlp-sheetpane', 'nlp-ted');
  d.querySelectorAll('.nlp-pane').forEach(p => { p.hidden = true; p.classList.remove('nlp-sheetpane') });
  if (!silent) { d.querySelector('.nlp-phs').innerHTML = lnPhs(); lnSummary() }
}
async function lnUpload(files) {
  for (const file of files) { LN.busy++; try { LN.photos.push(await uploadImg(file)) } catch (e) { toast(e.message) } LN.busy--; const d = lnDlg(); if (!d) return; d.querySelector('.nlp-phs').innerHTML = lnPhs(); if (d.dataset.tab === 'photos') lnSheet('photos') }
}
function lnSched(btn) {
  const pad = n => String(n).padStart(2, '0'), dt = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`, now = new Date(), def = new Date(now.getTime() + 3600e3); def.setMinutes(0);
  const el = openPop(btn, LSTT.parts.sched, { cls: 'pop-sched pop-clrole', minW: 280, center: true });
  const at = el.querySelector('.sch-dt'), mark = k => { el.querySelectorAll('[data-sch]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.sch === k))); at.hidden = k !== 'at' };
  at.min = dt(now); at.value = LN.starts ? dt(new Date(LN.starts)) : dt(def); mark(LN.starts ? 'at' : 'now');
  el.addEventListener('click', e => { const b = e.target.closest('[data-sch]'); if (b) { e.stopPropagation(); mark(b.dataset.sch); return } if (e.target.closest('.sch-ok')) { e.stopPropagation(); const k = el.querySelector('[data-sch][aria-checked=true]').dataset.sch; LN.starts = k === 'at' && at.value ? new Date(at.value).toISOString() : null; closePops(); lnDlg().querySelector('[data-nlpsch]').classList.toggle('on', !!LN.starts); toast(LN.starts ? 'Scheduled for ' + new Date(LN.starts).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Post now') } });
}
async function lnPost() {
  const d = lnDlg(), f = lnF(), p = lnProp(), rent = LN.mkt === 'rent', v = n => ((f.querySelector(`[name=${n}]`) || {}).value || '').trim();
  const price = lnNum(rent ? v('rent') : v('price')); if (!price) { lnSheet('terms'); toast('Set the price'); return }
  if (LN.busy) { toast('Photos are still uploading'); return }
  const title = d.querySelector('.nlp-title').value.trim() || lnTitle(p), intro = d.querySelector('.nlp-ta').value.trim() || v('intro');
  const terms = rent ? { vat: v('vat'), nego: v('rentNego'), deposit_months: +v('depMonths') || 0, pay_cycle: +v('payCycle') || 1, min_lease_months: +v('minLease') || 0, avail_from: v('availFrom'), elec: { mode: v('elecMode'), amt: lnNum(v('elecAmt')), who: v('elecWho') }, water: { mode: v('waterMode'), amt: lnNum(v('waterAmt')), who: v('waterWho') }, max_people: v('maxPeople'), fit_out: v('fitOut') }
    : { vat: v('saleVat'), nego: v('saleNego'), legal: v('saleLegal'), handover: v('saleHandover'), avail_from: v('availFrom') };
  const btn = d.querySelector('[data-nlpgo]'); btn.disabled = true;
  try {
    if (LN.fac.join('|') !== LN.fac0.join('|')) await api('/api/properties/' + p.id, { method: 'PATCH', body: { data: { facilities: LN.fac } } });
    await api('/api/listings', { method: 'POST', body: { property_id: p.id, market: LN.mkt, price, title, intro, starts_at: LN.starts || undefined, data: { terms, photos: LN.photos } } });
    d.close(); d.remove(); toast(LN.starts ? 'Listing scheduled' : 'Listing posted'); await loadAll(); render();
  } catch (e) { toast(e.message) } finally { btn.disabled = false }
}
function lnPickProp() {
  const P = (S.myProps || []).filter(p => lnCanList(p, 'rent') === '' || lnCanList(p, 'sale') === '');
  if (!P.length) { toast('All your properties are already listed'); return }
  const d = sheetOpen('dlg-pick', 'Choose property', `<div class="onb-list" role="radiogroup">${P.map(p => `<button type="button" role="radio" aria-checked="false" data-lnpick="${p.id}"><span><b>${esc(pName(p))}</b><small>${esc([p.kind, pPlace(p)].filter(Boolean).join(' · '))}</small></span><i></i></button>`).join('')}</div>`, '', 'pick-sheet');
  d.addEventListener('click', e => { const b = e.target.closest('[data-lnpick]'); if (!b) return; e.stopPropagation(); d.close(); d.remove(); const p = P.find(x => x.id === b.dataset.lnpick); openNewListing(p.id, lnCanList(p, 'rent') ? 'sale' : 'rent') });
}

document.addEventListener('click', e => {
  const t = e.target;
  const nl = t.closest('[data-newlst]'); if (nl) { e.preventDefault(); e.stopImmediatePropagation(); lnMenu(nl, nl.dataset.newlst); return }
  const ad = t.closest('#hdAdd'); if (ad && (ad.dataset.add === 'lst' || route().tab === 'mylst')) { e.preventDefault(); e.stopImmediatePropagation(); lnPickProp(); return }
  const d = t.closest('#dlg-lnew'); if (!d) return;
  if (t.closest('.pop')) return;
  const mk = t.closest('[data-nlp=mkt],[data-nlpsm]');
  if (mk) { e.stopPropagation(); const p = lnProp(); openMenu(mk, ['rent', 'sale'].map(k => { const w = k === LN.mkt ? '' : lnCanList(p, k); return { k, l: k === 'rent' ? 'For Rent' : 'For Sale', on: k === LN.mkt, rad: true, dis: !!w, sub: w } }), k => { if (k === LN.mkt) return; LN.title = d.querySelector('.nlp-title').value; LN.intro = d.querySelector('.nlp-ta').value; const tab = d.dataset.tab; openNewListing(LN.pid, k, true); if (tab) lnSheet(tab) }, { minW: 200 }); return }
  const q = t.closest('[data-nlpq],[data-nlp=terms],[data-nlp=furn],[data-nlp=photos],.nlp-tag'); if (q) { e.stopPropagation(); lnSheet(q.dataset.nlpq || q.dataset.nlp || 'terms'); return }
  if (t.closest('[data-nlp=post]')) { lnClose(); return }
  if (t.closest('[data-nlpx],[data-nlpdone2]')) { e.stopPropagation(); lnClose(); return }
  if (t.closest('[data-nlpaddph],[data-nlpdb=add],[data-nlpphs]')) { d.querySelector('[data-nlpphin]').click(); return }
  if (t.closest('[data-nlpsch],[data-nlp=sched]')) { e.stopPropagation(); lnSched(t.closest('[data-nlpsch],[data-nlp=sched]')); return }
  const rm = t.closest('[data-lnrm]'); if (rm) { LN.photos.splice(+rm.dataset.lnrm, 1); lnSheet('photos'); return }
  if (t.closest('[data-feepick]')) { e.preventDefault(); const pid = LN.pid; openPropInfo(pid, 'fees'); return }
  if (t.closest('[data-nrmore]')) { const b = t.closest('[data-nrmore]'), on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(on)); lnF().classList.toggle('nr-moreon', on); return }
  if (t.closest('[data-nlpgo]')) { lnPost(); return }
}, true);
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#dlg-lnew')) return;
  if (t.matches('[data-nlpphin]') && t.files.length) { lnUpload([...t.files]); t.value = '' }
  if (t.matches('[data-lnfac] [name=pfac]')) { t.closest('label').classList.toggle('on', t.checked); LN.fac = [...lnDlg().querySelectorAll('[data-lnfac] [name=pfac]:checked')].map(i => i.value); const n = lnDlg().querySelector('#tpFacN'); if (n) n.textContent = `${LN.fac.length} of ${PIS.facs.length}`; const b = lnDlg().querySelector('#tpFacBadge'), fn = piFurnN(LN.fac); if (b) { b.textContent = fn ? 'Furnished ' + fn : 'Empty'; b.className = 'pp-lfac pp-lfac-' + (fn ? 'full' : 'none') } }
  if (t.closest('#nrForm')) { if (/Mode$/.test(t.name)) { const a = t.closest('.u-utilr'); if (a) a.querySelector('.u-utila').classList.toggle('off', t.value !== 'fixed') } lnSummary() }
});
document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('#dlg-lnew .money-in')) { const n = t.value.replace(/\D/g, ''); t.value = n ? piFmt(n) : ''; const w = t.parentElement.querySelector('.price-words'); if (w) w.textContent = n ? usd(+n) : ''; lnSummary() } if (t.matches && t.matches('#dlg-lnew .nlp-ta')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' } });
