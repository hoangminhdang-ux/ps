/* ── photos & map extras: card photo arrows, card mini-map, full map, photo slideshow (web), gallery sheet (app) ── */
const LPH = {};
function lstPhotos(id) {
  if (LPH[id]) return LPH[id];
  const l = (S.listings || []).find(x => x.id === id) || (S.xl || {})[id]; if (!l) return [];
  return LPH[id] = l.photos.length ? l.photos.map(media) : [0, 1, 2, 3, 4].map(v => artRaw({ ...l, id: hsh(l.id, 'art') % 100000 }, v));
}
function openPhotoSlide(lid, i0) {
  const ph = lstPhotos(lid); if (!ph.length) return;
  let i = Math.max(0, Math.min(i0 || 0, ph.length - 1)); let d = $('dlg-pslide'); if (d) d.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="dlg-pslide" class="pslide" role="dialog" aria-modal="true"><div class="ps-top"><span class="ps-n"></span><button type="button" class="ps-x" data-psx aria-label="Close">${ico('x', 20)}</button></div><button type="button" class="ps-nav ps-prev" data-psn="-1" aria-label="Previous">‹</button><figure class="ps-fig"><img alt=""><figcaption></figcaption></figure><button type="button" class="ps-nav ps-next" data-psn="1" aria-label="Next">›</button><div class="ps-strip">${ph.map((u, k) => `<button type="button" data-psi="${k}"><img src="${esc(u)}" alt=""></button>`).join('')}</div></div>`);
  d = $('dlg-pslide');
  const show = () => { d.querySelector('.ps-fig img').src = ph[i]; d.querySelector('.ps-n').textContent = (i + 1) + ' / ' + ph.length; d.querySelectorAll('[data-psi]').forEach((b, k) => b.classList.toggle('on', k === i)); const on = d.querySelector('[data-psi].on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' }) };
  const go = n => { i = (i + n + ph.length) % ph.length; show() };
  const close = () => { document.removeEventListener('keydown', key, true); d.remove() };
  const key = e => { if (!d.isConnected) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() } };
  d.addEventListener('click', e => { let b; e.stopPropagation(); if (e.target.closest('[data-psx]') || e.target === d) { close(); return } if ((b = e.target.closest('[data-psn]'))) { go(+b.dataset.psn); return } if ((b = e.target.closest('[data-psi]'))) { i = +b.dataset.psi; show(); return } if (e.target.closest('.ps-fig img')) go(1) });
  document.addEventListener('keydown', key, true); show();
}
function openListingPhotos(lid) {
  const ph = lstPhotos(lid); if (!ph.length) return;
  const d = sheetOpen('dlg-lphotos', `Photos · ${ph.length}`, `<div class="lst-tabs ph-tabs" role="tablist"><button type="button" data-ptag="" aria-selected="true">All</button></div><div class="lst-gal lst-gal2">${ph.map((u, k) => `<figure data-psopen="${k}"><img src="${esc(u)}" alt="" loading="lazy"><figcaption></figcaption></figure>`).join('')}</div>`, '', 'pview-sheet lst-sheet');
  d.addEventListener('close', () => d.remove(), { once: true });
  d.addEventListener('click', e => { const f = e.target.closest('[data-psopen]'); if (f) openPhotoSlide(lid, +f.dataset.psopen) });
}
function zcStaticMap(l, W, H) {
  const z = 16, n = 2 ** z, lat = +l.lat, lng = +l.lng, r = lat * Math.PI / 180, cx = (lng + 180) / 360 * n * 256, cy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n * 256, x0 = cx - W / 2, y0 = cy - H / 2, tx0 = Math.floor(x0 / 256), ty0 = Math.floor(y0 / 256), tx1 = Math.floor((x0 + W) / 256), ty1 = Math.floor((y0 + H) / 256);
  let h = ''; for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) { const sd = 'abc'[((tx + ty) % 3 + 3) % 3]; h += `<img src="https://${sd}.tile.openstreetmap.de/${z}/${tx}/${ty}.png" alt="" draggable="false" style="position:absolute;left:${Math.round(tx * 256 - x0)}px;top:${Math.round(ty * 256 - y0)}px;width:256px;height:256px">` }
  return h + `<span class="zc-mpin"><span class="zpin zpin-l m-${l.mode || 'rent'}">${money(l.price, l.mode)}</span></span>`;
}
function ns2FullBtn() { const b = document.querySelector('.ns2-fullbtn'); if (!b) return; const on = document.body.classList.contains('ns2-full'); b.innerHTML = `${ico(on ? 'list' : 'map', 16)}<span>${on ? 'Show list' : 'View full map'}</span>` }
function ns2FullToggle() {
  document.body.classList.toggle('ns2-full'); ns2FullBtn();
  setTimeout(() => { try { if (!MAP) return; MAP.invalidateSize(); const pts = zFiltered().filter(l => l.lat && l.lng); if (pts.length) MAP.fitBounds(pts.map(l => [l.lat, l.lng]), { padding: [40, 40], maxZoom: 15 }) } catch (_) { } }, 360);
}
document.addEventListener('click', e => {
  const t = e.target;
  const fb = t.closest('[data-ns2full]'); if (fb) { e.preventDefault(); e.stopPropagation(); ns2FullToggle(); return }
  const za = t.closest('[data-zarr]');
  if (za) { e.preventDefault(); e.stopPropagation(); const id = za.dataset.zid, ph = lstPhotos(id); if (!ph.length) return; S.zph = S.zph || {}; const n = ph.length, nx = (((S.zph[id] || 0) + +za.dataset.zarr) % n + n) % n; S.zph[id] = nx; const img = za.parentElement.querySelector('.zc-phb img'); if (img) img.src = ph[nx]; return }
  const zm = t.closest('[data-zcmap]');
  if (zm) {
    e.preventDefault(); e.stopImmediatePropagation(); const ph = zm.closest('.zc-ph'), l = (S.listings || []).find(x => x.id === zm.dataset.zcmap) || (S.xl || {})[zm.dataset.zcmap]; if (!ph || !l) return;
    const on = ph.classList.toggle('zc-mapon'); zm.setAttribute('aria-label', on ? 'Show photos' : 'Show on map');
    if (on) { const im = ph.querySelector('.zc-phb img'); zm.querySelector('.zc-mapt').innerHTML = im ? `<img src="${im.getAttribute('src')}" alt="">` : ''; if (!ph.querySelector('.zc-map')) { const m = document.createElement('div'); m.className = 'zc-map'; const R = ph.getBoundingClientRect(); m.innerHTML = zcStaticMap(l, Math.round(R.width), Math.round(R.height)); ph.insertBefore(m, zm) } }
    else zm.querySelector('.zc-mapt').innerHTML = ico('pin', 16);
    return;
  }
  const lc = t.closest('dialog.pv-single .lst-collage .lcg-ph');
  if (lc) { e.preventDefault(); e.stopPropagation(); const c = lc.closest('.lst-collage'); openPhotoSlide(c.dataset.lphotos, [...c.querySelectorAll('.lcg-ph')].indexOf(lc)); return }
  const lp = t.closest('[data-lphotos]');
  if (lp) { e.preventDefault(); e.stopPropagation(); if (isWeb()) openPhotoSlide(lp.dataset.lphotos, 0); else openListingPhotos(lp.dataset.lphotos); return }
}, true);
