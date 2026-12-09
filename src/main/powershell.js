// PowerShell-Ausführung für Mods und Skript-Widgets
const { spawn } = require('child_process');

function run(script, { timeout = 30000, admin = false } = {}) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve({ code: 0, stdout: '', stderr: 'PowerShell ist nur unter Windows verfügbar (Simulation).', simulated: true });
    const wrapped = "$ProgressPreference='SilentlyContinue';$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;\n" + script;
    const encoded = Buffer.from(wrapped, 'utf16le').toString('base64');
    let args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded];
    let exe = 'powershell.exe';
    if (admin) {
      // Erhöht ausführen (UAC-Abfrage); Ausgabe ist dann nicht verfügbar
      const inner = `Start-Process powershell.exe -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand','${encoded}'`;
      args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', inner];
    }
    const p = spawn(exe, args, { windowsHide: true });
    let stdout = '', stderr = '';
    const timer = setTimeout(() => { p.kill(); stderr += '\nZeitüberschreitung'; }, timeout);
    p.stdout.on('data', d => stdout += d.toString());
    p.stderr.on('data', d => stderr += d.toString());
    p.on('error', e => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: String(e) }); });
    p.on('close', code => { clearTimeout(timer); resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() }); });
  });
}

module.exports = { run };
