// Rauchtest: App starten, alle Seiten durchklicken und Screenshots speichern
// Aufruf: electron scripts/smoke.js <ausgabeordner>
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const out = process.argv[process.argv.length - 1];
app.setPath('userData', path.join(require('os').tmpdir(), 'bw-smoke-' + Date.now()));
const errors = [];
app.on('web-contents-created', (_e, wc) => {
  wc.on('console-message', (e) => { const lvl = e.level ?? e; const msg = e.message ?? arguments[2]; if (lvl === 'error' || lvl === 3) errors.push(`[${wc.getURL().split('/').slice(-2).join('/')}] ${msg}`); });
  wc.on('render-process-gone', (_e, d) => errors.push('CRASH ' + JSON.stringify(d)));
  wc.on('preload-error', (_e, p, err) => errors.push('PRELOAD ' + p + ' ' + err));
});
require('../src/main/main.js');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  await wait(4000);
  fs.mkdirSync(out, { recursive: true });
  const wins = BrowserWindow.getAllWindows();
  const mgr = wins.find(w => w.getTitle() === 'Better Windows');
  const bar = wins.find(w => w.webContents.getURL().includes('bar.html'));
  if (bar) fs.writeFileSync(path.join(out, 'bar.png'), (await bar.webContents.capturePage()).toPNG());
  const pages = [['dashboard'], ['bars'], ['mods'], ['wallpapers'], ['editor', { tab: 'bar', id: 'preset:moin-neon' }], ['editor', { tab: 'widget', id: 'preset:pomodoro' }], ['editor', { tab: 'mod', id: 'preset:classic-context-menu' }], ['editor', { tab: 'wallpaper' }], ['editor', { tab: 'wallpaper', id: 'preset:glow-clock' }], ['settings']];
  mgr.setSize(1400, 900);
  for (const [p, params] of pages) {
    await mgr.webContents.executeJavaScript(`App.go(${JSON.stringify(p)}, ${JSON.stringify(params || {})})`);
    await wait(2500);
    const name = p + (params ? '-' + params.tab + (params.id ? '-' + params.id.split(':')[1] : '') : '');
    fs.writeFileSync(path.join(out, name + '.png'), (await mgr.webContents.capturePage()).toPNG());
  }
  fs.writeFileSync(path.join(out, 'errors.txt'), errors.join('\n'));
  console.log('SMOKE DONE, errors:', errors.length);
  app.exit(0);
});
