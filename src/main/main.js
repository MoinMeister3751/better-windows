const { app, BrowserWindow, ipcMain, Tray, Menu, screen, shell, dialog, nativeImage, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const store = require('./store');
const win32 = require('./win32');
const sysinfo = require('./sysinfo');
const mods = require('./mods');
const ps = require('./powershell');
const updater = require('./updater');

const RENDERER = path.join(__dirname, '..', 'renderer');
const PRELOAD = path.join(__dirname, 'preload.js');
const ICON = path.join(RENDERER, 'shared', 'logo.png');

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let manager = null, tray = null;
const bars = new Map();        // webContents.id -> { win, display, config }
const wallpapers = new Map();  // webContents.id -> { win, display, props }
let quitting = false;

// ------------------------------------------------------------ Manager
function openManager(page) {
  if (manager && !manager.isDestroyed()) {
    if (manager.isMinimized()) manager.restore();
    manager.show(); manager.focus();
    if (page) manager.webContents.send('manager:navigate', page);
    return;
  }
  manager = new BrowserWindow({
    width: 1280, height: 820, minWidth: 980, minHeight: 640, show: false, icon: ICON,
    backgroundColor: '#0d0d14', title: 'Better Windows',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#0d0d14', symbolColor: '#e8e6f0', height: 40 },
    webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false, webviewTag: false }
  });
  manager.loadFile(path.join(RENDERER, 'manager', 'index.html'), { hash: page || '' });
  manager.once('ready-to-show', () => manager.show());
  manager.on('closed', () => { manager = null; });
}

// ------------------------------------------------------------ Statusleiste
function physRect(r) { return process.platform === 'win32' ? screen.dipToScreenRect(null, r) : r; }

function destroyBars() {
  for (const { win } of bars.values()) { try { win32.removeAppBar(win); } catch {} if (!win.isDestroyed()) win.destroy(); }
  bars.clear();
}

let taskbarCreatedMsg = 0;
function createBars() {
  destroyBars();
  const cfg = store.getConfig();
  if (!cfg.bar.enabled) return;
  const barCfg = store.getJsonItem('bars', cfg.bar.active) || store.listJsonItems('bars')[0];
  if (!barCfg) return;
  try { win32.removeStaleAppBars(cfg.bar.lastHwnds); } catch (e) { console.error(e); }
  const hwnds = [];
  const displays = cfg.bar.monitors === 'all' ? screen.getAllDisplays() : [screen.getPrimaryDisplay()];
  for (const display of displays) {
    const total = Math.round((barCfg.height || 36) + 2 * ((barCfg.floating && barCfg.margin && barCfg.margin.y) || 0));
    const b = display.bounds;
    const rect = { x: b.x, y: barCfg.position === 'bottom' ? b.y + b.height - total : b.y, width: b.width, height: total };
    const win = new BrowserWindow({
      ...rect, frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
      skipTaskbar: true, alwaysOnTop: true, focusable: false, show: false, hasShadow: false, backgroundColor: '#00000000',
      webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
    });
    win.setAlwaysOnTop(true, 'pop-up-menu');
    bars.set(win.webContents.id, { win, display, config: barCfg });
    win.loadFile(path.join(RENDERER, 'bar', 'bar.html'));
    const ABM_CALLBACK = 0x8001; // WM_APP + 1
    const reserve = () => {
      if (process.platform !== 'win32' || !cfg.bar.reserveSpace || win.isDestroyed()) return;
      try { win32.appBar(win, barCfg.position === 'bottom' ? 'bottom' : 'top', physRect(rect), ABM_CALLBACK); } catch (e) { console.error('AppBar', e); }
    };
    win.once('ready-to-show', () => { win.showInactive(); reserve(); });
    if (process.platform === 'win32') {
      hwnds.push(win32.hwndOf(win));
      // ABN_POSCHANGED (1): Windows bittet, die Position neu zu setzen
      win.hookWindowMessage(ABM_CALLBACK, (wParam) => { try { if (wParam.readUInt32LE(0) === 1) reserve(); } catch {} });
    }
    if (process.platform === 'win32') {
      try {
        if (!taskbarCreatedMsg) taskbarCreatedMsg = win32.registerMessage('TaskbarCreated');
        // Explorer wurde neu gestartet -> Wallpaper neu andocken, AppBar neu registrieren
        win.hookWindowMessage(taskbarCreatedMsg, () => setTimeout(() => { createWallpapers(); createBars(); }, 1500));
      } catch {}
    }
  }
  rememberBarHwnds();
}

function pushBarUpdate() { createBars(); }
function rememberBarHwnds() {
  if (process.platform !== 'win32') return;
  const list = [...bars.values()].map(b => { try { return win32.hwndOf(b.win); } catch { return 0; } }).filter(Boolean);
  store.setConfig({ bar: { lastHwnds: list } });
}

// ------------------------------------------------------------ Wallpaper
function destroyWallpapers() {
  for (const { win } of wallpapers.values()) if (!win.isDestroyed()) win.destroy();
  const had = wallpapers.size > 0;
  wallpapers.clear();
  if (had) win32.refreshSystemWallpaper();
}

function wallpaperProps(wp, overrides) {
  const out = {};
  for (const [k, def] of Object.entries(wp.properties || {})) out[k] = def.value;
  return { ...out, ...(overrides || {}) };
}

function createWallpapers() {
  destroyWallpapers();
  const cfg = store.getConfig();
  if (!cfg.wallpaper.enabled) return;
  const wp = store.getWallpaper(cfg.wallpaper.active);
  if (!wp) return;
  const props = wallpaperProps(wp, cfg.wallpaper.props[wp.id]);
  for (const display of screen.getAllDisplays()) {
    const b = display.bounds;
    const win = new BrowserWindow({
      ...b, frame: false, show: false, skipTaskbar: true, focusable: false, resizable: false, backgroundColor: '#000000',
      webPreferences: { preload: path.join(__dirname, 'wallpaper-preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: true, autoplayPolicy: 'no-user-gesture-required' }
    });
    win.setMenu(null);
    wallpapers.set(win.webContents.id, { win, display, props, wp });
    if (wp.type === 'html') win.loadFile(path.join(wp.dir, wp.entry || 'index.html'));
    else win.loadFile(path.join(RENDERER, 'wallpaper', 'player.html'), { query: { type: wp.type, src: pathToFileURL(path.join(wp.dir, wp.entry)).href } });
    win.webContents.setAudioMuted(wp.type !== 'video' || props.muted !== false);
    win.once('ready-to-show', () => {
      if (process.platform === 'win32') {
        const mode = win32.attachToDesktop(win, physRect(b));
        if (!mode) { console.warn('Desktop-Host nicht gefunden'); win.showInactive(); }
      } else {
        win.setTitle('Wallpaper-Vorschau (nur unter Windows hinter den Desktop-Symbolen)');
        win.showInactive();
      }
    });
  }
}

// Vollbild-Apps / Akku: Wallpaper pausieren (verstecken = Rendering stoppt)
let paused = false;
function updatePause() {
  if (!wallpapers.size || process.platform !== 'win32') return;
  const cfg = store.getConfig();
  let shouldPause = cfg.wallpaper.pauseOnBattery && powerMonitor.isOnBatteryPower();
  if (!shouldPause) {
    const info = win32.activeWindowInfo();
    if (info && info.rect && !['WorkerW', 'Progman', 'Shell_TrayWnd'].includes(info.className)) {
      const r = info.rect;
      const d = screen.getDisplayMatching(screen.screenToDipRect(null, { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top }));
      const pb = physRect(d.bounds);
      shouldPause = r.left <= pb.x && r.top <= pb.y && r.right >= pb.x + pb.width && r.bottom >= pb.y + pb.height;
    }
  }
  if (shouldPause !== paused) {
    paused = shouldPause;
    for (const { win } of wallpapers.values()) if (!win.isDestroyed()) win32.showHwnd(win, !paused);
  }
}

// ------------------------------------------------------------ Tray
function buildTray() {
  const cfg = store.getConfig();
  if (!tray) {
    tray = new Tray(nativeImage.createFromPath(path.join(RENDERER, 'shared', 'tray.png')));
    tray.setToolTip('Better Windows');
    tray.on('click', () => openManager());
  }
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Better Windows öffnen', click: () => openManager() },
    { type: 'separator' },
    { label: 'Statusleiste', type: 'checkbox', checked: cfg.bar.enabled, click: (i) => { store.setConfig({ bar: { enabled: i.checked } }); createBars(); notifyConfig(); } },
    { label: 'Live-Wallpaper', type: 'checkbox', checked: cfg.wallpaper.enabled, click: (i) => { store.setConfig({ wallpaper: { enabled: i.checked } }); createWallpapers(); notifyConfig(); } },
    { label: 'Editor', click: () => openManager('editor') },
    { type: 'separator' },
    { label: 'Beenden', click: () => { quitting = true; app.quit(); } }
  ]));
}

function notifyConfig() {
  const cfg = store.getConfig();
  buildTray();
  if (manager && !manager.isDestroyed()) manager.webContents.send('config:changed', cfg);
}

// ------------------------------------------------------------ IPC
function handle(ch, fn) { ipcMain.handle(ch, async (e, ...a) => fn(...a, e)); }

function registerIpc() {
  handle('app:version', () => app.getVersion());
  handle('app:quit', () => { quitting = true; app.quit(); });
  handle('app:open-manager', (page) => openManager(page));
  handle('update:get', () => updater.get());
  handle('update:check', () => updater.check());
  handle('update:install', () => { quitting = true; return updater.install(); });

  handle('config:get', () => store.getConfig());
  handle('config:set', (patch) => {
    const before = store.getConfig();
    const cfg = store.setConfig(patch);
    if (patch.autostart !== undefined) app.setLoginItemSettings({ openAtLogin: !!patch.autostart, args: ['--hidden'] });
    if (patch.bar) createBars();
    if (patch.wallpaper && (patch.wallpaper.enabled !== undefined || patch.wallpaper.active !== undefined) &&
      (before.wallpaper.enabled !== cfg.wallpaper.enabled || before.wallpaper.active !== cfg.wallpaper.active)) createWallpapers();
    notifyConfig();
    return cfg;
  });

  // Bars
  handle('bars:list', () => store.listJsonItems('bars'));
  handle('bars:save', (b) => { const id = store.saveJsonItem('bars', b); if (store.getConfig().bar.active === id) pushBarUpdate(); return id; });
  handle('bars:delete', (id) => { store.deleteJsonItem('bars', id); if (store.getConfig().bar.active === id) { store.setConfig({ bar: { active: 'preset:moin-neon' } }); createBars(); } });
  handle('bars:activate', (id) => { store.setConfig({ bar: { active: id, enabled: true } }); createBars(); notifyConfig(); });
  handle('bar:my-config', (e) => { const b = bars.get(e.sender.id); return b ? { bar: b.config, widgets: store.listJsonItems('widgets'), display: b.display } : null; });
  handle('bars:export', async (b) => {
    const r = await dialog.showSaveDialog(manager, { defaultPath: (b.name || 'bar') + '.bwbar.json', filters: [{ name: 'Better Windows Bar', extensions: ['json'] }] });
    if (!r.canceled) fs.writeFileSync(r.filePath, JSON.stringify(b, null, 2)); return !r.canceled;
  });
  handle('bars:import', async () => {
    const r = await dialog.showOpenDialog(manager, { properties: ['openFile'], filters: [{ name: 'Bar (JSON)', extensions: ['json'] }] });
    if (r.canceled) return null;
    const b = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); delete b.id; return store.saveJsonItem('bars', b);
  });

  // Custom-Widgets
  handle('widgets:list', () => store.listJsonItems('widgets'));
  handle('widgets:save', (w) => { const id = store.saveJsonItem('widgets', w); pushBarUpdate(); return id; });
  handle('widgets:delete', (id) => { store.deleteJsonItem('widgets', id); pushBarUpdate(); });

  // Mods
  handle('mods:list', () => mods.list());
  handle('mods:check', () => mods.checkAll());
  handle('mods:set', async (id, on) => {
    const r = await mods.setEnabled(id, on);
    if (r.restartExplorer) setTimeout(() => { createWallpapers(); createBars(); }, 2500);
    return r;
  });
  handle('mods:save', (m) => store.saveJsonItem('mods', m));
  handle('mods:delete', (id) => store.deleteJsonItem('mods', id));
  handle('mods:test', (s) => mods.test(s));
  handle('mods:restart-explorer', async () => { const r = await ps.run(mods.RESTART_EXPLORER); setTimeout(() => { createWallpapers(); createBars(); }, 2500); return r; });

  // Wallpaper
  handle('wp:list', () => store.listWallpapers().map(w => ({ ...w, previewUrl: w.preview ? pathToFileURL(w.preview).href : null, dirUrl: pathToFileURL(w.dir + path.sep).href })));
  handle('wp:activate', (id) => { store.setConfig({ wallpaper: { active: id, enabled: true } }); createWallpapers(); notifyConfig(); });
  handle('wp:set-props', (id, props) => {
    const cfg = store.getConfig();
    store.setConfig({ wallpaper: { props: { ...cfg.wallpaper.props, [id]: props } } });
    for (const w of wallpapers.values()) if (w.wp.id === id) {
      w.props = wallpaperProps(w.wp, props);
      w.win.webContents.send('wp:props', w.props);
      if (w.wp.type === 'video') w.win.webContents.setAudioMuted(w.props.muted !== false);
    }
  });
  ipcMain.on('wp:my-props', (e) => { const w = wallpapers.get(e.sender.id); e.returnValue = w ? w.props : {}; });
  handle('wp:save', (d) => { const id = store.saveWallpaper(d); if (store.getConfig().wallpaper.active === id) createWallpapers(); return id; });
  handle('wp:delete', (id) => { store.deleteWallpaper(id); if (store.getConfig().wallpaper.active === id) { store.setConfig({ wallpaper: { active: 'preset:neon-aurora' } }); createWallpapers(); } });
  handle('wp:read-file', (id, f) => store.readWallpaperFile(id, f));
  handle('wp:import', async () => {
    const r = await dialog.showOpenDialog(manager, { properties: ['openFile'], filters: [{ name: 'Video oder Bild', extensions: ['mp4', 'webm', 'mov', 'mkv', 'png', 'jpg', 'jpeg', 'gif', 'webp'] }] });
    if (r.canceled) return null;
    return store.importMediaWallpaper(r.filePaths[0]);
  });

  // System
  handle('sys:snapshot', (keys) => sysinfo.snapshot(keys));
  handle('sys:run', (script) => ps.run(script, { timeout: 15000 }));
  handle('sys:open', (target) => {
    if (/^(https?:|ms-settings:|mailto:)/i.test(target)) return shell.openExternal(target);
    return shell.openPath(target);
  });
  handle('sys:start-menu', () => win32.pressWinKey());
  handle('sys:power', (action, e) => {
    if (action === 'menu') {
      const w = BrowserWindow.fromWebContents(e.sender);
      const run = (a) => () => ipcMain.emit('bw-power', a);
      Menu.buildFromTemplate([
        { label: 'Sperren', click: run('lock') }, { label: 'Energie sparen', click: run('sleep') }, { label: 'Abmelden', click: run('signout') },
        { type: 'separator' }, { label: 'Neu starten', click: run('restart') }, { label: 'Herunterfahren', click: run('shutdown') },
        { type: 'separator' }, { label: 'Better Windows öffnen', click: () => openManager() }
      ]).popup({ window: w });
      return;
    }
    return powerAction(action);
  });
  ipcMain.on('bw-power', (a) => powerAction(a));
  function powerAction(action) {
    const cmds = {
      lock: 'rundll32.exe user32.dll,LockWorkStation', sleep: 'Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.Application]::SetSuspendState("Suspend",$false,$false)',
      restart: 'Restart-Computer -Force', shutdown: 'Stop-Computer -Force', signout: 'shutdown.exe /l'
    };
    if (!cmds[action]) throw new Error('Unbekannte Aktion');
    return ps.run(cmds[action]);
  }
}

// ------------------------------------------------------------ Start
app.on('second-instance', () => openManager());
app.on('window-all-closed', (e) => { /* im Tray weiterlaufen */ });
app.on('before-quit', () => { quitting = true; destroyBars(); destroyWallpapers(); sysinfo.stop(); });

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('de.moinmeister3751.betterwindows');
  store.init();
  registerIpc();
  buildTray();
  createBars();
  createWallpapers();
  setInterval(updatePause, 2000);
  updater.init({
    isManagerVisible: () => !!(manager && !manager.isDestroyed() && manager.isVisible() && manager.isFocused()),
    openManager: (p) => openManager(p), tray: () => tray
  });

  let t = null;
  const rebuild = () => { clearTimeout(t); t = setTimeout(() => { createBars(); createWallpapers(); }, 800); };
  screen.on('display-added', rebuild); screen.on('display-removed', rebuild); screen.on('display-metrics-changed', (_e, _d, changed) => {
    // workArea ändert sich durch unsere eigene AppBar -> ignorieren, sonst Endlosschleife
    if ((changed || []).some(c => c !== 'workArea')) rebuild();
  });
  powerMonitor.on('resume', rebuild);

  const cfg = store.getConfig();
  if (!process.argv.includes('--hidden') || cfg.firstRun) openManager(cfg.firstRun ? 'welcome' : '');
});
