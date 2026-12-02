// 앱 아이콘 PNG 만들기 (Edge 화면 찍기): node make-icons.js → app/icon-192.png, icon-512.png, apple-touch-icon.png
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const app = path.join(__dirname, 'app');
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'bona-icon-'));
const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap">
<style>html,body{margin:0;width:512px;height:512px;background:#CF3A61;overflow:hidden}
.w{position:absolute;inset:0;display:grid;place-items:center}
svg{width:300px;height:300px;margin-top:-40px}
b{position:absolute;bottom:70px;left:0;right:0;text-align:center;font:400 64px/1 Jua,sans-serif;letter-spacing:6px;color:#fff}</style></head>
<body><div class="w"><svg viewBox="0 0 24 24"><polygon fill="#F5C24C" stroke="#fff" stroke-width=".6" stroke-linejoin="round" points="12 2.5 14.9 8.6 21.5 9.3 16.6 13.8 18 20.4 12 17 6 20.4 7.4 13.8 2.5 9.3 9.1 8.6"/></svg></div><b>BONA</b></body></html>`;
const file = path.join(prof, 'icon.html'); fs.writeFileSync(file, html);
const port = 9341;
const p = spawn(edge, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, 'about:blank']);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let ws; for (let i = 0; i < 40; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = l.find(x => x.type === 'page'); if (pg) { ws = pg.webSocketDebuggerUrl; break; } } catch (e) {} await sleep(250); }
  const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
  let id = 0; const pend = {};
  sock.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; sock.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
    await send('Emulation.setDeviceMetricsOverride', { width: 512, height: 512, deviceScaleFactor: size / 512, mobile: false });
    await send('Page.navigate', { url: 'file:///' + file.replace(/\\/g, '/') }); await sleep(1500);
    const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 512, height: 512, scale: 1 } });
    fs.writeFileSync(path.join(app, name), Buffer.from(s.result.data, 'base64'));
    console.log('만듦:', name);
  }
  sock.close(); p.kill(); process.exit(0);
})().catch(e => { console.error(e); p.kill(); process.exit(1); });
