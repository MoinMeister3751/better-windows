// Systemwerte für die Widgets
const os = require('os');
const fs = require('fs');
const { spawn } = require('child_process');
const win32 = require('./win32');

let lastCpu = os.cpus();
function cpuUsage() {
  const now = os.cpus();
  let idle = 0, total = 0;
  now.forEach((c, i) => {
    const p = lastCpu[i] || c;
    const t = (k) => c.times[k] - p.times[k];
    const tot = t('user') + t('nice') + t('sys') + t('idle') + t('irq');
    idle += t('idle'); total += tot;
  });
  lastCpu = now;
  return total > 0 ? Math.round(100 * (1 - idle / total)) : 0;
}

function memory() {
  const total = os.totalmem(), free = os.freemem();
  return { total, used: total - free, percent: Math.round(100 * (total - free) / total) };
}

function disk(drive = 'C:\\') {
  try {
    const s = fs.statfsSync(process.platform === 'win32' ? drive : '/');
    const total = s.blocks * s.bsize, free = s.bavail * s.bsize;
    return { total, free, used: total - free, percent: Math.round(100 * (total - free) / total) };
  } catch { return null; }
}

// Netzwerk: ein dauerhaft laufender PowerShell-Prozess liefert jede Sekunde Bytezähler
let net = { down: 0, up: 0 }, netProc = null, netPrev = null;
function startNet() {
  if (netProc || process.platform !== 'win32') return;
  const script = "while($true){$s=Get-NetAdapterStatistics -ErrorAction SilentlyContinue|Measure-Object -Property ReceivedBytes,SentBytes -Sum;" +
    "[Console]::Out.WriteLine(\"$($s[0].Sum) $($s[1].Sum)\");Start-Sleep -Milliseconds 1000}";
  netProc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], { windowsHide: true });
  let buf = '';
  netProc.stdout.on('data', (d) => {
    buf += d.toString();
    const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (const l of lines) {
      const [rx, tx] = l.trim().split(' ').map(Number);
      if (!isFinite(rx)) continue;
      const t = Date.now();
      if (netPrev) { const dt = (t - netPrev.t) / 1000; net = { down: Math.max(0, (rx - netPrev.rx) / dt), up: Math.max(0, (tx - netPrev.tx) / dt) }; }
      netPrev = { rx, tx, t };
    }
  });
  netProc.on('exit', () => { netProc = null; });
}
function network() { startNet(); return net; }
function stop() { if (netProc) netProc.kill(); }

function activeWindow() {
  try { const i = win32.activeWindowInfo(); return i ? { title: i.title, process: i.process } : null; } catch { return null; }
}

function snapshot(keys) {
  const out = {};
  for (const k of keys || []) {
    if (k === 'cpu') out.cpu = cpuUsage();
    else if (k === 'memory') out.memory = memory();
    else if (k.startsWith('disk')) out[k] = disk(k.split(':')[1] ? k.split(':')[1] + ':\\' : 'C:\\');
    else if (k === 'network') out.network = network();
    else if (k === 'activeWindow') out.activeWindow = activeWindow();
    else if (k === 'uptime') out.uptime = os.uptime();
  }
  return out;
}

module.exports = { snapshot, stop };
