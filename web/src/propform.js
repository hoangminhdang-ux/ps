/* ── Add a property: prototype 3-step form (Basic Information · Details · Photos) + generic .pk picker ── */
const PROPT = __PROPT__;
const UNIT_KINDS = ['Apartment', 'Duplex', 'Penthouse', 'Studio', 'Office', 'Commercial'], IN_PROJECT = ['Apartment', 'Duplex', 'Penthouse', 'Studio', 'House', 'Villa', 'Commercial', 'Shophouse', 'Building'];
const PF = { cover: null, plans: [], gal: [], busy: 0, parent: null };
const attrJ = a => esc(JSON.stringify(a));

/* generic single-select picker for prototype .pk buttons: [[value,label,icon,sub],…], "__h" rows are group headers */
function pkPick(btn) {
  closePops();
  const items = JSON.parse(btn.dataset.pk || '[]').filter(x => String(x[0]) !== ''), f = btn.closest('.pk-f'), cur = f.querySelector('input').value;
  if (btn.dataset.pop !== undefined) { openMenu(btn, items.filter(i => i[0] !== '__h').map(([v, l]) => ({ k: String(v), l, on: String(v) === cur })), v => pkSet(btn, items.find(i => String(i[0]) === v)), { minW: 200 }); return }
  const d = sheetOpen('dlg-pick', esc(btn.dataset.pkTitle || 'Select'), `<div class="onb-list" role="radiogroup">${items.map(([v, l, , sub]) => v === '__h' ? `<div class="pk-h">${esc(l)}</div>` : `<button type="button" role="radio" aria-checked="${String(v) === cur}" data-pk-v="${esc(v)}"><span><b>${esc(l)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><i></i></button>`).join('')}</div>`, '', 'pick-sheet');
  d.addEventListener('click', e => { const o = e.target.closest('[data-pk-v]'); if (o) { e.stopPropagation(); d.close(); d.remove(); pkSet(btn, items.find(i => String(i[0]) === o.dataset.pkV)) } });
  d.addEventListener('close', () => d.remove(), { once: true });
}
function pkSet(btn, it) {
  const f = btn.closest('.pk-f'), inp = f.querySelector('input'), lab = btn.querySelector('span');
  inp.value = it[0]; if (lab) lab.textContent = it[1]; f.classList.toggle('pk-empty', !it[0]);
  inp.dispatchEvent(new Event('change', { bubbles: true }));
}

function pfWardItems(city) { return (S.loc.wards || []).filter(w => w.city_id === city).map(w => [w.name, w.name]) }
function pfStep3() {
  const sv = PROPT.svg, by = '<small class="ph-by">By Owner (Owner)</small>';
  const cover = PF.cover ? `<img src="${esc(PF.cover)}" alt="Cover" decoding="async"><button type="button" class="ph-tag" data-ph-tag="0" title="Tag">Untagged</button>${by}<span class="ph-up">${sv.up}</span>` : `<span class="ph-cover-empty">${sv.empty}<small>Add cover photo</small></span><span class="ph-up">${sv.up}</span>`;
  const tile = (u, k, alt, gal) => `<div class="ph-t"><img src="${esc(u)}" alt="${alt}" decoding="async">${gal ? `<button type="button" class="ph-tap" data-ph-mk="${k}" aria-label="Make cover"></button><button type="button" class="ph-tag" data-ph-tag="${k}" title="Tag">Untagged</button>${by}` : ''}<button type="button" class="ph-x" data-ph-rm="${gal ? 'g' : 'p'}${k}" aria-label="Remove ${alt}">×</button></div>`;
  return `<div class="ph-cv" data-ph="new" data-cover="1"><span class="ph-lab">Cover Photo</span><div class="ph-cover-tile"><label class="ph-t ph-cover-lab">${cover}<input type="file" accept="image/*" hidden data-ph-cover-in></label></div><div class="ph-cv ph-box" data-ph="new-plan" data-sq="Floor Plans"><div class="ph-lab ph-lab-row"><span>Floor Plans</span><label class="ph-upbtn" title="Add Floor Plans">${sv.add}<input type="file" accept="image/*" multiple hidden data-ph-in="p"></label></div><div class="ph-grid ph-sq">${PF.plans.length ? PF.plans.map((u, k) => tile(u, k, 'Floor Plans ' + (k + 1), 0)).join('') : '<p class="od-empty ph-empty">No floor plans yet.</p>'}</div></div><div class="ph-box"><div class="ph-lab ph-lab-row"><span>Gallery</span><label class="ph-upbtn" title="Add photos or videos">${sv.add}<input type="file" accept="image/*,video/*" multiple hidden data-ph-in="g"></label></div><div class="ph-grid ph-sq">${PF.gal.length ? PF.gal.map((u, k) => tile(u, k, 'Photo ' + (k + 2), 1)).join('') : '<p class="od-empty ph-empty">No photos yet.</p>'}</div></div></div>`;
}
const pfRe3 = () => { const b = document.querySelector('#propForm .pf-step3'); if (b) b.innerHTML = pfStep3() };

async function propForm(o = {}) {
  Object.assign(PF, { cover: null, plans: [], gal: [], busy: 0, parent: o.parent || null });
  if (!S.cos) try { S.cos = (await api('/api/companies')).companies || [] } catch (_) { S.cos = [] }
  const grp = { business: 'Businesses', developer: 'Developers', agency: 'Agencies' }, cos = [];
  ['business', 'developer', 'agency'].forEach(t => { const L = S.cos.filter(c => (c.type || 'business') === t).sort((a, b) => a.name.localeCompare(b.name)); if (L.length) cos.push(['__h', grp[t]], ...L.map(c => [c.id, c.name, '', c.tax_code ? 'MST ' + c.tax_code : ''])) });
  const proj = (S.loc.projects || []).map(p => [p.name, p.name, '', wardName(p.ward_id)]), cities = (S.loc.cities || []).map(c => [c.id, c.name]);
  const devs = [...new Set(S.cos.filter(c => c.type === 'developer').map(c => c.name))];
  const body = PROPT.form.replace('%PROJ%', attrJ(proj)).replace('%CITIES%', attrJ(cities.length ? cities : [['hcm', 'TP. Hồ Chí Minh']])).replace('%COS%', attrJ(cos)).replace('%DEVS%', devs.map(n => `<option value="${esc(n)}">`).join('')).replace('%STEP3%', pfStep3());
  const P0 = PF.parent, d = sheetOpen('dlg-prop', P0 ? `Add unit · ${esc(piName(P0))}` : 'Add a property', body, PROPT.foot, 'fdlg-wide');
  const f = $('propForm');
  f.querySelector('#propFacs').innerHTML = PROPT.facs;
  if (P0) {
    const kb = f.kind.closest('.pk-f').querySelector('.pk'), k0 = P0.kind === 'Building' ? 'Office' : 'Room'; pkSet(kb, [k0, k0]);
    const cb = f.city.closest('.pk-f').querySelector('.pk'), c = (S.loc.cities || []).find(x => x.id === P0.city_id); if (c) pkSet(cb, [c.id, c.name]);
    f.addr.value = P0.address || ''; f.ward.value = wardName(P0.ward_id) || ''; f.project.value = projName(P0.project_id) || '';
  }
  f.querySelector('[data-pk-src="wards"]').dataset.pk = JSON.stringify(pfWardItems(f.city.value));
  d.addEventListener('close', () => d.remove(), { once: true });
}
function propFormKind(f, kind) {
  f.dataset.ukind = kind ? (UNIT_KINDS.includes(kind) ? 'unit' : 'whole') : ''; f.dataset.inproj = IN_PROJECT.includes(kind) ? '1' : '';
  const ri = f.querySelector('[name=aptNo]'); if (ri) ri.placeholder = kind === 'Office' ? 'e.g. 7F or 701' : kind === 'Commercial' ? 'e.g. G-02' : 'e.g. 1104';
}
function propStepOK(f) {
  if (!f.kind.value) { toast('Select a property type'); return false }
  for (const i of f.querySelectorAll('.pf-step1 input:not([type=hidden])')) {
    if (!i.offsetParent || ['project', 'developer', 'tower'].includes(i.name) || (i.name === 'name' && f.dataset.ukind === 'unit') || (i.name === 'aptNo' && f.dataset.ukind !== 'unit')) continue;
    if (!i.value.trim()) { i.required = true; i.reportValidity(); return false }
  }
  return true;
}
function propStep(n) {
  const f = $('propForm'), d = f && f.closest('dialog'); if (!f) return;
  if (n === 2 && +f.dataset.step === 1 && !propStepOK(f)) return;
  f.dataset.step = n; d.querySelectorAll('.pf-dots i').forEach((i, k) => i.classList.toggle('on', k === n - 1)); d.querySelector('.pf-dots').setAttribute('aria-label', `Step ${n} of 3`);
  f.querySelector('.pf-step-l').textContent = ['Basic Information', 'Details', 'Photos'][n - 1]; f.querySelector('[data-pback]').hidden = n === 1;
  d.querySelector('[data-pnext]').hidden = n === 3; d.querySelector('[data-psubmit]').hidden = n !== 3; const b = d.querySelector('.fdlg-b'); if (b) b.scrollTop = 0;
}
async function pfUpload(files, where) {
  for (const file of files) {
    const tmp = URL.createObjectURL(file);
    if (where === 'c') PF.cover = tmp; else (where === 'p' ? PF.plans : PF.gal).push(tmp);
    pfRe3(); PF.busy++;
    try { const u = await uploadImg(file), sw = a => { const i = a.indexOf(tmp); if (i >= 0) a[i] = u }; if (PF.cover === tmp) PF.cover = u; sw(PF.plans); sw(PF.gal) }
    catch (e) { toast(e.message); if (PF.cover === tmp) PF.cover = null; PF.plans = PF.plans.filter(x => x !== tmp); PF.gal = PF.gal.filter(x => x !== tmp) }
    PF.busy--; pfRe3();
  }
}
async function propSubmit() {
  const f = $('propForm'); if (!f) return; if (PF.busy) { toast('Photos are still uploading'); return }
  if (!propStepOK(f)) { propStep(1); return }
  const v = n => (f[n] ? f[n].value : '').trim(), num = n => { const x = parseFloat(v(n)); return isNaN(x) ? undefined : x }, unit = f.dataset.ukind === 'unit';
  const city = v('city') || 'hcm', ward = (S.loc.wards || []).find(w => w.city_id === city && w.name.toLowerCase() === v('ward').toLowerCase());
  const proj = (S.loc.projects || []).find(p => p.name.toLowerCase() === v('project').toLowerCase());
  if (v('ownerType') === 'company' && !v('ownerCo')) { propStep(1); toast('Select the owner company'); return }
  const photos = [PF.cover, ...PF.gal].filter(Boolean);
  const body = {
    kind: v('kind'), name: unit ? [v('aptNo'), v('tower')].filter(Boolean).join(', ') : v('name'), project_id: proj ? proj.id : null, city_id: city, ward_id: ward ? ward.id : null, address: v('addr'),
    owner_type: v('ownerType') || 'individual', owner_company_id: v('ownerCo') || null,
    data: { aptNo: unit ? v('aptNo') : undefined, tower: unit ? v('tower') || undefined : undefined, project_name: !proj && v('project') ? v('project') : undefined, ward_name: !ward && v('ward') ? v('ward') : undefined, developer: v('developer') || undefined, owner: v('owner') || undefined, beds: num('beds'), baths: num('baths'), facing: v('facing') || undefined, facing_balcony: v('facingBalcony') || undefined, built: num('built'), facilities: [...f.querySelectorAll('[name=pfac]:checked')].map(i => i.value), photos, plans: PF.plans }
  };
  const btn = f.closest('dialog').querySelector('[data-psubmit]'); btn.disabled = true;
  try {
    if (PF.parent) { if (!body.name) { propStep(1); toast('Give the unit a name'); return } await api(`/api/properties/${PF.parent.id}/units`, { method: 'POST', body: { kind: body.kind, name: body.name, data: body.data } }); f.closest('dialog').close(); toast('Unit added'); if ($('dlg-pinfo')) await piRefresh(); loadAll(); return }
    await api('/api/properties', { method: 'POST', body }); f.closest('dialog').close(); toast('Property added'); await loadAll(); render();
  }
  catch (e) { toast(e.message) } finally { btn.disabled = false }
}

document.addEventListener('click', e => {
  const t = e.target;
  const pk = t.closest('.pk[data-pk]');
  if (pk && !pk.closest('#dlg-settings,#dlg-setsub')) { e.preventDefault(); e.stopPropagation(); pkPick(pk); return }
  if (!t.closest('#dlg-prop')) return;
  if (t.closest('[data-pnext]')) { const f = $('propForm'); propStep(+f.dataset.step + 1); return }
  if (t.closest('[data-pback]')) { const f = $('propForm'); propStep(Math.max(1, +f.dataset.step - 1)); return }
  if (t.closest('[data-psubmit]')) { propSubmit(); return }
  const rm = t.closest('[data-ph-rm]'); if (rm) { e.preventDefault(); const k = rm.dataset.phRm, a = k[0] === 'p' ? PF.plans : PF.gal; a.splice(+k.slice(1), 1); pfRe3(); return }
  const mk = t.closest('[data-ph-mk]'); if (mk) { e.preventDefault(); const k = +mk.dataset.phMk, u = PF.gal[k]; if (PF.cover) PF.gal[k] = PF.cover; else PF.gal.splice(k, 1); PF.cover = u; pfRe3(); return }
  if (t.closest('[data-ph-tag]')) { e.preventDefault(); return }
}, true);
document.addEventListener('change', e => {
  const t = e.target, f = t.closest && t.closest('#propForm'); if (!f) return;
  if (t.name === 'kind') propFormKind(f, t.value);
  if (t.name === 'city') { const w = f.querySelector('[data-pk-src="wards"]'); w.dataset.pk = JSON.stringify(pfWardItems(t.value)); f.ward.value = '' }
  if (t.name === 'project') { const p = (S.loc.projects || []).find(x => x.name === t.value); if (p) { if (p.city_id && p.city_id !== f.city.value) { const cb = f.city.closest('.pk-f').querySelector('.pk'); const c = (S.loc.cities || []).find(c => c.id === p.city_id); if (c) pkSet(cb, [c.id, c.name]) } if (p.ward_id) f.ward.value = wardName(p.ward_id); const dv = S.cos && S.cos.find(c => c.id === p.developer_id); if (dv && !f.developer.value) f.developer.value = dv.name } }
  if (t.name === 'ownerType') f.querySelector('.pf-otax').hidden = t.value !== 'company';
  if (t.matches('[data-ph-cover-in]') && t.files.length) pfUpload([t.files[0]], 'c');
  if (t.matches('[data-ph-in]') && t.files.length) pfUpload([...t.files], t.dataset.phIn);
});
