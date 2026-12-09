// Auto-Update über GitHub-Releases (electron-updater)
const { app, BrowserWindow, Notification } = require('electron');

let state = { status: 'idle', version: null, progress: 0, error: null, current: app.getVersion() };
let hooks = { isManagerVisible: () => false, openManager: () => {}, tray: () => null };
let updater = null, notifiedFor = null;

function broadcast() {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('update:state', state);
}
function set(patch) { state = { ...state, ...patch }; broadcast(); }

function announce(title, body) {
  // Im Hintergrund: Windows-Benachrichtigung; zusätzlich Tray-Sprechblase
  if (hooks.isManagerVisible()) return;
  if (Notification.isSupported()) {
    const n = new Notification({ title, body, silent: false });
    n.on('click', () => hooks.openManager('settings'));
    n.show();
  } else {
    const t = hooks.tray(); if (t) t.displayBalloon({ title, content: body });
  }
}

function init(h) {
  hooks = { ...hooks, ...h };
  if (!app.isPackaged) { set({ status: 'dev' }); return; }
  try { updater = require('electron-updater').autoUpdater; } catch (e) { set({ status: 'error', error: String(e) }); return; }
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.on('checking-for-update', () => set({ status: 'checking', error: null }));
  updater.on('update-not-available', () => set({ status: 'latest' }));
  updater.on('update-available', (info) => {
    set({ status: 'downloading', version: info.version, progress: 0 });
    if (notifiedFor !== info.version) { notifiedFor = info.version; announce('Update verfügbar', `Better Windows ${info.version} ist da und wird im Hintergrund geladen.`); }
  });
  updater.on('download-progress', (p) => set({ status: 'downloading', progress: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', (info) => {
    set({ status: 'ready', version: info.version, progress: 100 });
    announce('Update bereit', `Better Windows ${info.version} ist installationsbereit. Klicke hier oder nutze „Jetzt neu starten“.`);
  });
  updater.on('error', (e) => set({ status: 'error', error: String(e && e.message || e) }));
  setTimeout(check, 10 * 1000);
  setInterval(check, 15 * 60 * 1000); // alle 15 Minuten nach neuen Releases schauen
}

function check() { if (updater) updater.checkForUpdates().catch(e => set({ status: 'error', error: String(e.message || e) })); return state; }
function install() { if (updater && state.status === 'ready') { setImmediate(() => updater.quitAndInstall(false, true)); return true; } return false; }
function get() { return state; }

module.exports = { init, check, install, get };
