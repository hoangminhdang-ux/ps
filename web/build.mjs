// node build.mjs  →  dist/index.html (live) · preview/app.html (API on in-browser SQLite) · preview/index.html (Web/Mobile frame)
import fs from 'fs';
const rd = (f) => fs.readFileSync(f, 'utf8');
const T = (f) => rd('tpl/' + f).trim();
const API = '../api/', OLD = 'preview-kit/';
const noClose = (s) => s.replace(/<\/script/gi, '<\\/script');

const logo = T('hdr_logo.html');
let js = [rd('src/art.js'), rd('src/core.js'), rd('src/shell.js'), rd('src/explore.js'), rd('src/detail.js'), rd('src/photos.js'), rd('src/requests.js'), rd('src/inbox.js'), rd('src/pages.js'), rd('src/manager.js'), rd('src/settings.js'), rd('src/propform.js'), rd('src/pinfo.js'), rd('src/lstnew.js'), rd('src/agpage.js'), rd('src/auth.js'), `
(async()=>{lastWeb=isWeb();try{await loadAll()}catch(e){S.me={account:null}}render()})();`].join('\n');
const swap = {
  __IC__: rd('src/IC.json'), __LIC__: rd('src/LIC.json'), __RIC__: rd('src/RIC.json'), __BIC__: rd('src/BIC.json'), __PIC__: rd('src/PIC.json'), __MIC__: rd('src/MIC.json'), __UDRAWER__: T('u_me_app_drawer.html').replace(/`/g, '\\`'), __MDRAWER__: T('m_me_app_drawer.html').replace(/`/g, '\\`'), __NAVIC__: rd('src/NAVIC.json'), __FLAG__: rd('src/FLAG.json'),
  __DRAWER_H__: T('drawer_h.html'), __DRAWER_SET__: T('drawer_set.html'), __SWICON__: T('swbtn_icon.html'),
  __HEADER__: T('header.html').replace(/`/g, '\\`'), __HD_BACK__: T('hd-back.html'), __HD_MENU__: T('hd-menu.html'), __HDR_LOGO__: logo, __HDR_LOGO_INNER__: logo.replace(/^<div[^>]*>|<\/div>$/g, ''),
  __WEB_FULLBTN__: T('web_fullbtn.html'), __APP_ZSTOP__: T('app_zstop.html').replace(/`/g, '\\`').replace(/\$\{/g, '\\${'),
  __APP_MID__: T('app_mid.html'), __APP_SBOX__: T('app_sbox.html'), __APP_TAIL__: T('app_tail.html'),
};
const tplDir = (d) => Object.fromEntries(fs.readdirSync('tpl/' + d).filter(f => f.endsWith('.html')).map(f => [f.replace('.html', ''), T(d + '/' + f)]));
swap.__SETT__ = JSON.stringify(tplDir('set'));
swap.__LSTT__ = JSON.stringify({ ...tplDir('lst'), parts: JSON.parse(rd('tpl/lst/parts.json')) });
swap.__PISVG__ = rd('tpl/pinfo/svg.json');
swap.__PROPT__ = JSON.stringify({ ...tplDir('prop'), svg: JSON.parse(rd('tpl/prop/svgs.json')) });
for (const [k, v] of Object.entries(swap)) js = js.split(k).join(v);

const css = rd('css/leaflet.css') + '\n' + rd('css/app.css') + '\n.leaflet-tile-loaded{visibility:inherit}\n' + T('rootvars.css'); /* app.css repeats .leaflet-tile{visibility:hidden} after leaflet.css, so re-assert the loaded state */
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>PlatformS</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 21V13l5-4 5 4v8M13 21V6a3 3 0 0 1 6 0v15M2 21h20' fill='none' stroke='%231A73E8' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<style>${css}</style>
</head>
<body>
<script>${noClose(js)}</script>
</body>
</html>`;
fs.mkdirSync('dist', { recursive: true }); fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('dist/index.html', html);

const sql = ['schema.sql', 'seed-test.sql', 'seed-locations.sql', 'seed-minh-props.sql', 'seed-lmai-listings.sql', 'seed-agencies.sql', 'seed-photos.sql'].map((f) => rd(API + f));
sql.push(rd(OLD + 'preview-seed.sql'));
const worker = rd(API + 'src/worker.js').replace(/^export default \{/m, 'window.__psWorker = {');
const wrapped = `(function(Response){\n${worker}\n})(class extends Response{constructor(b,i={}){super(b,i);const h=i&&i.headers;this._sc=h&&!(h instanceof Headers)?(h['set-cookie']??h['Set-Cookie']??null):null}});`;
const inject = `<script>window.__PS_SQL=${noClose(JSON.stringify(sql))};</script>\n<script>${noClose(wrapped)}</script>\n<script>${noClose(rd(OLD + 'preview-shim.js'))}</script>\n`;
fs.writeFileSync('preview/app.html', html.replace('<body>', () => '<body>\n' + inject));
fs.writeFileSync('preview/index.html', rd(OLD + 'preview-frame.html'));
fs.cpSync(OLD + 'vendor', 'preview/vendor', { recursive: true });
console.log('dist', fs.statSync('dist/index.html').size, 'css', css.length, 'js', js.length);
