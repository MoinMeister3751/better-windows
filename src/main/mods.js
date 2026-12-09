// Mods (Windhawk-artig): jede Mod hat PowerShell-Skripte für check / apply / revert
const ps = require('./powershell');
const store = require('./store');

const RESTART_EXPLORER = "Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800; if(-not (Get-Process explorer -ErrorAction SilentlyContinue)){ Start-Process explorer.exe }";

function list() { return store.listJsonItems('mods'); }

async function checkAll() {
  const mods = list().filter(m => m.check);
  if (!mods.length) return {};
  const parts = mods.map(m => {
    const key = m.id.replace(/'/g, "''");
    return `try { $r['${key}'] = [bool](& { ${m.check} }) } catch { $r['${key}'] = $false }`;
  });
  const script = `$ErrorActionPreference='SilentlyContinue'; $r=@{}\n${parts.join('\n')}\n$r | ConvertTo-Json -Compress`;
  const res = await ps.run(script, { timeout: 60000 });
  if (res.simulated) return Object.fromEntries(mods.map(m => [m.id, false]));
  try { return JSON.parse(res.stdout || '{}'); } catch { return {}; }
}

async function setEnabled(id, enabled) {
  const mod = store.getJsonItem('mods', id);
  if (!mod) throw new Error('Mod nicht gefunden');
  const script = (enabled ? mod.apply : mod.revert) || '';
  const res = await ps.run(script + (mod.restartExplorer ? '\n' + RESTART_EXPLORER : ''), { admin: !!mod.admin });
  return { ...res, restartExplorer: !!mod.restartExplorer };
}

async function test(script) { return ps.run(script); }

module.exports = { list, checkAll, setEnabled, test, RESTART_EXPLORER };
