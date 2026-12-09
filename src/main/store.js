// Konfiguration + Benutzerinhalte (Bars, Mods, Wallpaper, Widgets)
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const PRESET_DIR = path.join(__dirname, '..', '..', 'presets');
let USER_DIR, CONFIG_FILE;

const DEFAULT_CONFIG = {
  firstRun: true,
  autostart: false,
  bar: { enabled: true, active: 'preset:moin-neon', monitors: 'primary', reserveSpace: true },
  wallpaper: { enabled: true, active: 'preset:neon-aurora', props: {}, pauseOnBattery: false, fps: 60 },
  mods: { autoReapply: [] }
};

function init() {
  USER_DIR = path.join(app.getPath('userData'), 'content');
  CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');
  for (const d of ['bars', 'mods', 'wallpapers', 'widgets']) fs.mkdirSync(path.join(USER_DIR, d), { recursive: true });
}

function deepMerge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over || {})) out[k] = (k in base) ? deepMerge(base[k], over[k]) : over[k];
  return out;
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function getConfig() { return deepMerge(DEFAULT_CONFIG, readJson(CONFIG_FILE, {})); }
function setConfig(patch) { const c = deepMerge(getConfig(), patch); writeJson(CONFIG_FILE, c); return c; }

const safeId = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item';

// --- Sammlungen: bars, mods, widgets (je eine JSON-Datei pro Eintrag)
function listJsonItems(kind) {
  const items = [];
  const pdir = path.join(PRESET_DIR, kind);
  if (fs.existsSync(pdir)) for (const f of fs.readdirSync(pdir).filter(f => f.endsWith('.json')).sort()) {
    const d = readJson(path.join(pdir, f)); if (d) items.push({ ...d, id: 'preset:' + f.replace(/\.json$/, ''), preset: true });
  }
  const udir = path.join(USER_DIR, kind);
  for (const f of fs.readdirSync(udir).filter(f => f.endsWith('.json')).sort()) {
    const d = readJson(path.join(udir, f)); if (d) items.push({ ...d, id: 'user:' + f.replace(/\.json$/, ''), preset: false });
  }
  return items;
}
function getJsonItem(kind, id) { return listJsonItems(kind).find(i => i.id === id) || null; }
function saveJsonItem(kind, item) {
  let name = item.id && item.id.startsWith('user:') ? item.id.slice(5) : safeId(item.name);
  if (!item.id || !item.id.startsWith('user:')) { // neuer Eintrag: Kollisionen vermeiden
    let n = name, i = 2; while (fs.existsSync(path.join(USER_DIR, kind, n + '.json'))) n = `${name}-${i++}`; name = n;
  }
  const data = { ...item }; delete data.id; delete data.preset;
  writeJson(path.join(USER_DIR, kind, name + '.json'), data);
  return 'user:' + name;
}
function deleteJsonItem(kind, id) {
  if (!id.startsWith('user:')) throw new Error('Vorlagen können nicht gelöscht werden');
  fs.rmSync(path.join(USER_DIR, kind, id.slice(5) + '.json'), { force: true });
}

// --- Wallpaper: Ordner mit wallpaper.json
function wallpaperDir(id) {
  if (id.startsWith('preset:')) return path.join(PRESET_DIR, 'wallpapers', id.slice(7));
  if (id.startsWith('user:')) return path.join(USER_DIR, 'wallpapers', id.slice(5));
  return null;
}
function listWallpapers() {
  const out = [];
  for (const [prefix, base] of [['preset:', path.join(PRESET_DIR, 'wallpapers')], ['user:', path.join(USER_DIR, 'wallpapers')]]) {
    if (!fs.existsSync(base)) continue;
    for (const d of fs.readdirSync(base).sort()) {
      const meta = readJson(path.join(base, d, 'wallpaper.json'));
      if (!meta) continue;
      const preview = fs.existsSync(path.join(base, d, 'preview.png')) ? path.join(base, d, 'preview.png') : null;
      out.push({ ...meta, id: prefix + d, preset: prefix === 'preset:', dir: path.join(base, d), preview });
    }
  }
  return out;
}
function getWallpaper(id) { return listWallpapers().find(w => w.id === id) || null; }
function saveWallpaper({ id, meta, files }) {
  let name = id && id.startsWith('user:') ? id.slice(5) : safeId(meta.name);
  if (!id || !id.startsWith('user:')) { let n = name, i = 2; while (fs.existsSync(path.join(USER_DIR, 'wallpapers', n))) n = `${name}-${i++}`; name = n; }
  const dir = path.join(USER_DIR, 'wallpapers', name);
  fs.mkdirSync(dir, { recursive: true });
  for (const [fname, content] of Object.entries(files || {})) {
    const target = path.join(dir, path.basename(fname));
    fs.writeFileSync(target, content, 'utf8');
  }
  const m = { ...meta }; delete m.id; delete m.dir; delete m.preset; delete m.preview;
  writeJson(path.join(dir, 'wallpaper.json'), m);
  return 'user:' + name;
}
function importMediaWallpaper(srcFile) {
  const ext = path.extname(srcFile).toLowerCase();
  const isVideo = ['.mp4', '.webm', '.mkv', '.mov'].includes(ext);
  const base = safeId(path.basename(srcFile, ext));
  let name = base, i = 2; while (fs.existsSync(path.join(USER_DIR, 'wallpapers', name))) name = `${base}-${i++}`;
  const dir = path.join(USER_DIR, 'wallpapers', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(srcFile, path.join(dir, 'media' + ext));
  const meta = {
    name: path.basename(srcFile, ext), type: isVideo ? 'video' : 'image', entry: 'media' + ext, author: 'Du',
    properties: isVideo ? { muted: { label: 'Stumm', type: 'bool', value: true }, rate: { label: 'Geschwindigkeit', type: 'range', min: 0.25, max: 2, step: 0.25, value: 1 }, fit: { label: 'Anpassung', type: 'select', options: ['cover', 'contain', 'fill'], value: 'cover' } }
      : { fit: { label: 'Anpassung', type: 'select', options: ['cover', 'contain', 'fill'], value: 'cover' } }
  };
  writeJson(path.join(dir, 'wallpaper.json'), meta);
  return 'user:' + name;
}
function readWallpaperFile(id, file) {
  const dir = wallpaperDir(id); if (!dir) return null;
  try { return fs.readFileSync(path.join(dir, path.basename(file)), 'utf8'); } catch { return null; }
}
function deleteWallpaper(id) {
  if (!id.startsWith('user:')) throw new Error('Vorlagen können nicht gelöscht werden');
  fs.rmSync(wallpaperDir(id), { recursive: true, force: true });
}

module.exports = {
  init, getConfig, setConfig, listJsonItems, getJsonItem, saveJsonItem, deleteJsonItem,
  listWallpapers, getWallpaper, saveWallpaper, importMediaWallpaper, readWallpaperFile, deleteWallpaper, wallpaperDir,
  get USER_DIR() { return USER_DIR; }, PRESET_DIR
};
