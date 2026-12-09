const { contextBridge, ipcRenderer } = require('electron');

const invoke = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
const on = (ch, cb) => { const h = (_e, d) => cb(d); ipcRenderer.on(ch, h); return () => ipcRenderer.removeListener(ch, h); };

contextBridge.exposeInMainWorld('bw', {
  platform: process.platform,
  onNavigate: (cb) => on('manager:navigate', cb),
  config: { get: () => invoke('config:get'), set: (p) => invoke('config:set', p), onChange: (cb) => on('config:changed', cb) },
  bars: {
    list: () => invoke('bars:list'), save: (b) => invoke('bars:save', b), remove: (id) => invoke('bars:delete', id),
    activate: (id) => invoke('bars:activate', id), myConfig: () => invoke('bar:my-config'), onUpdate: (cb) => on('bar:update', cb),
    exportFile: (b) => invoke('bars:export', b), importFile: () => invoke('bars:import')
  },
  widgets: { list: () => invoke('widgets:list'), save: (w) => invoke('widgets:save', w), remove: (id) => invoke('widgets:delete', id) },
  mods: {
    list: () => invoke('mods:list'), checkAll: () => invoke('mods:check'), set: (id, on) => invoke('mods:set', id, on),
    save: (m) => invoke('mods:save', m), remove: (id) => invoke('mods:delete', id), test: (s) => invoke('mods:test', s),
    restartExplorer: () => invoke('mods:restart-explorer')
  },
  wallpapers: {
    list: () => invoke('wp:list'), activate: (id) => invoke('wp:activate', id), setProps: (id, p) => invoke('wp:set-props', id, p),
    save: (d) => invoke('wp:save', d), remove: (id) => invoke('wp:delete', id), importMedia: () => invoke('wp:import'),
    readFile: (id, f) => invoke('wp:read-file', id, f), fileUrl: (id) => invoke('wp:file-url', id)
  },
  sys: {
    snapshot: (keys) => invoke('sys:snapshot', keys), run: (script) => invoke('sys:run', script),
    open: (target) => invoke('sys:open', target), startMenu: () => invoke('sys:start-menu'), power: (a) => invoke('sys:power', a),
    openManager: (page) => invoke('app:open-manager', page)
  },
  app: { version: () => invoke('app:version'), quit: () => invoke('app:quit') },
  update: { get: () => invoke('update:get'), check: () => invoke('update:check'), install: () => invoke('update:install'), onState: (cb) => on('update:state', cb) }
});
