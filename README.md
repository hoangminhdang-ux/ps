# PlatformS

Property listing app for Vietnam: rent and sale, owners, agents and seekers.
The test environment runs at https://ps.boredstudio.ai on Cloudflare (Worker + D1 + R2).

## Layout

- `web/`: the web and mobile-web app. One HTML file is built from `src/` (JS), `tpl/` (HTML templates copied from the prototype) and `css/`.
- `api/`: the Cloudflare Worker API (`src/worker.js`), the D1 schema and the seed data.

## Build the app

```
cd web
npm install
node build.mjs        # dist/index.html (live) + preview/ (runs the API on in-browser SQLite)
node deploy-min.mjs   # dist/index.min.html (minified, the file served live)
```

Open `web/preview/index.html` from a local web server to try the app with the sample data, without Cloudflare.

## Cloudflare (test)

- Worker `platforms-api-test`, bound to D1 `platforms-app-test`, R2 `platforms-media-test`, and the static app worker `platforms-ps-web`.
- The live web app is stored in R2 as `web/index.html`.
- Sign-in uses the test accounts (DEV_LOGIN=1). There is no OTP yet.
