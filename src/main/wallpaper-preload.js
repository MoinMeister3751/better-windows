// Wallpaper-Fenster: Eigenschaften (Farben, Tempo, …) für das Wallpaper-Skript bereitstellen
const { contextBridge, ipcRenderer } = require('electron');
let props = {};
try { props = ipcRenderer.sendSync('wp:my-props') || {}; } catch {}
const listeners = [];
ipcRenderer.on('wp:props', (_e, p) => { props = p; listeners.forEach(cb => { try { cb(p); } catch (e) { console.error(e); } }); window.dispatchEvent(new CustomEvent('bw-props', { detail: p })); });
contextBridge.exposeInMainWorld('bwWallpaper', {
  get props() { return props; },
  getProps: () => props,
  onProps: (cb) => listeners.push(cb)
});
