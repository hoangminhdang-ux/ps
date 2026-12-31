/* ── sign-in: test accounts (DEV_LOGIN), same as the prototype's demo account switcher ── */
async function renderLogin() {
  FRAME = '';
  document.documentElement.className = 'm2-ready';
  document.body.className = 'app';
  let list = [];
  try { list = (await api('/api/auth/dev-accounts')).accounts || [] } catch (_) { }
  const row = a => `<button type="button" data-devlogin="${esc(a.id)}" class="lg-acc" style="display:flex;width:100%;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff;cursor:pointer;text-align:left;margin-top:8px;font:inherit;color:var(--ink,#111)"><img class="avatar" src="${avatarSVG(a.name)}" alt="" style="width:40px;height:40px;border-radius:50%;flex:none"><span style="flex:1;min-width:0"><b style="display:block;font-size:15px;font-weight:600">${esc(a.name)}</b><small style="color:var(--muted);font-size:13px">${esc(a.email || (a.role === 'user' ? 'User' : 'Agent / Owner'))}</small></span><span style="color:var(--muted);font-size:18px">›</span></button>`;
  const mg = list.filter(a => a.role !== 'user'), us = list.filter(a => a.role === 'user');
  const sec = (t, arr) => arr.length ? `<div style="margin-top:18px"><div style="font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)">${t}</div>${arr.map(row).join('')}</div>` : '';
  document.body.innerHTML = `<div style="min-height:100vh;background:var(--soft,#f5f6f8);display:flex;align-items:flex-start;justify-content:center;padding:56px 16px;box-sizing:border-box"><div style="width:100%;max-width:440px">
    <div class="logo" style="justify-content:center;margin-bottom:20px">__HDR_LOGO_INNER__</div>
    <div style="background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px 20px 24px;box-shadow:0 1px 3px rgba(0,0,0,.04)"><h2 style="margin:0 0 4px;font-size:20px;font-weight:600">Sign in</h2><p style="margin:0;color:var(--muted);font-size:14px">Choose a test account to start</p>
    ${sec('Agents & owners', mg)}${sec('Users', us)}
    </div></div></div>`;
}
async function devLogin(id) {
  try { await api('/api/auth/dev', { method: 'POST', body: { id } }); S.view = ''; localStorage.removeItem('ps-role'); S.lsig = ''; await loadAll(); location.hash = ''; render() } catch (e) { alert(e.message) }
}
/* bottom-left name (web) / Me card (app): pick another test account from the shared pop menu */
async function switchAccount(btn) {
  let list = [];
  try { list = (await api('/api/auth/dev-accounts')).accounts || [] } catch (_) { }
  openMenu(btn, [{ head: 'Switch account' }, ...list.map(a => ({ k: a.id, l: a.name, sub: a.role === 'user' ? 'User' : 'Manager', on: a.id === myId(), rad: 1 })), { k: '__out', l: 'Sign out', sep: 1, danger: 1 }],
    async k => { if (k === '__out') { try { await api('/api/auth/logout', { method: 'POST' }) } catch (_) { } S.me = { account: null }; render() } else if (k !== myId()) devLogin(k) });
}
document.addEventListener('click', async e => {
  const d = e.target.closest('[data-devlogin]'); if (d) { closeModal(); devLogin(d.dataset.devlogin); return }
  const da = e.target.closest('[data-dacct]'); if (da) { e.stopPropagation(); switchAccount(da); return }
  if (e.target.closest('[data-logout]')) { closeModal(); try { await api('/api/auth/logout', { method: 'POST' }) } catch (_) { } S.me = { account: null }; render(); return }
  if (e.target.id === 'modal') closeModal();
});
function closeModal() { const m = $('modal'); if (m) m.classList.remove('open', 'show') }
