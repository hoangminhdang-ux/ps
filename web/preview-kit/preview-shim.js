/* PREVIEW ONLY — runs the real API (worker.js) in the browser on SQLite (sql.js) instead of D1/R2.
   Same code, same rules as ps.boredstudio.ai; data lives in memory and resets on reload. */
(() => {
  const BASE = window.__SQLJS || 'vendor/'; // sql.js 1.10.3, shipped next to the preview
  const INIT = window.__PS_SQL || [];
  // D1-shaped wrapper over sql.js
  function d1(db) {
    class Stmt {
      constructor(sql) { this.sql = sql; this.args = []; }
      bind(...a) { this.args = a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? +v : v)); return this; }
      rows() { const st = db.prepare(this.sql); st.bind(this.args); const out = []; while (st.step()) out.push(st.getAsObject()); st.free(); return out; }
      async first() { return this.rows()[0] || null; }
      async all() { return { results: this.rows() }; }
      async run() { db.run(this.sql, this.args); return { meta: { changes: db.getRowsModified() } }; }
    }
    return {
      prepare: (sql) => new Stmt(sql),
      async batch(list) { db.exec('BEGIN'); try { const r = []; for (const s of list) r.push(await s.run()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
    };
  }
  // R2-shaped store; uploaded images get blob: URLs the app can show
  const files = {}; window.__psMedia = {};
  const MEDIA = {
    async put(k, body, o) { const b = await new Response(body).blob(); files[k] = { b, type: o && o.httpMetadata && o.httpMetadata.contentType }; window.__psMedia['/media/' + k] = URL.createObjectURL(b); },
    async get(k) { const m = files[k]; return m ? { body: m.b.stream(), httpEtag: '', writeHttpMetadata(h) { if (m.type) h.set('content-type', m.type); } } : null; },
  };
  let envP = null;
  const boot = () => envP || (envP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = BASE + 'sql-wasm.js';
    s.onload = async () => {
      try { const SQL = await initSqlJs({ locateFile: (f) => BASE + f }); const db = new SQL.Database(); INIT.forEach((x) => db.exec(x)); res({ DB: d1(db), MEDIA, DEV_LOGIN: '1', DEV_OTP_SUFFIX: '@test.dev' }); }
      catch (e) { rej(e); }
    };
    s.onerror = () => rej(new Error('Could not load the preview database')); document.head.append(s);
  }));
  let cookie = '';
  const real = window.fetch.bind(window);
  window.fetch = async (input, opt = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (!url.pathname.startsWith('/api/')) return real(input, opt);
    const env = await boot();
    const method = (opt.method || 'GET').toUpperCase();
    // a free-standing Headers object may carry cookie / content-length, which a browser Request would drop
    const h = new Headers(opt.headers || {});
    if (cookie) h.set('cookie', cookie);
    if (opt.body instanceof Blob) h.set('content-length', String(opt.body.size));
    const req = new Request('https://ps.preview' + url.pathname + url.search, { method, body: method === 'GET' ? undefined : opt.body });
    const proxied = new Proxy(req, { get(t, k) { if (k === 'headers') return h; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
    const res = await window.__psWorker.fetch(proxied, env, {});
    if (res._sc != null) { const m = String(res._sc).match(/ps_session=([^;]*)/); cookie = m && m[1] ? 'ps_session=' + m[1] : ''; }
    return res;
  };
})();
