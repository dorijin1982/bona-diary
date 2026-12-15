// BONA DIARY 만들기: index.html(화면 원본) → app/ (GitHub Pages 에 올릴 폴더) + dist/BONA DIARY.html (파일 하나판)
// 실행: node build-app.js   (아이콘은 node make-icons.js 로 따로)
// app/gift.json(코인 선물 파일)은 손으로 고치는 파일 — 이 빌드는 건드리지 않음(app 폴더를 지우지 않고 위 파일만 덮어씀)
const fs = require('fs');
const path = require('path');
const root = __dirname;
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const reset = '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>';
const baseHead = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">';

// 1) 앱 폴더
const appHead = baseHead +
  '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#EEF5F2">' +
  '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#11181E">' +
  '<link rel="manifest" href="manifest.webmanifest">' +
  '<link rel="icon" type="image/png" href="icon-192.png">' +
  '<link rel="apple-touch-icon" href="apple-touch-icon.png">' +
  '<meta name="mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-title" content="BONA">' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">' + reset;
const appTail = `<script>
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
</script>`;
const app = path.join(root, 'app');
fs.mkdirSync(app, { recursive: true });
fs.writeFileSync(path.join(app, 'index.html'), `<!doctype html><html lang="ko"><head>${appHead}</head><body>${src}${appTail}</body></html>`);

const manifest = {
  name: 'BONA DIARY', short_name: 'BONA', description: '보나의 하루 기록장',
  start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
  background_color: '#EEF5F2', theme_color: '#CF3A61', lang: 'ko',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.join(app, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

fs.writeFileSync(path.join(app, 'sw.js'), `// 인터넷 없이도 열리게: 화면은 새 것 먼저(없으면 저장본), 나머지는 저장본 먼저
const V = 'bona-v5';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.endsWith('/gift.json')) return;      // 12-05 선물 파일은 저장 안 함(늘 인터넷에서)
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put('./index.html', c)); } return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  if (u.origin === location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); }
      return res;
    })));
  }
});
`);

// 2) 파일 하나판
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'BONA DIARY.html'), `<!doctype html><html lang="ko"><head>${baseHead}<meta name="theme-color" content="#CF3A61">${reset}</head><body>${src}</body></html>`);
console.log('만듦: app/ (index.html, manifest.webmanifest, sw.js) + dist/BONA DIARY.html');
