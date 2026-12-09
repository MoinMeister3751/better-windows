// Windows-API über koffi (FFI). Auf anderen Systemen sind alle Funktionen No-Ops,
// damit die App z. B. zur Entwicklung auch unter Linux/macOS startet.
const IS_WIN = process.platform === 'win32';
let api = null;

function load() {
  if (api || !IS_WIN) return api;
  const koffi = require('koffi');
  const user32 = koffi.load('user32.dll');
  const shell32 = koffi.load('shell32.dll');
  const kernel32 = koffi.load('kernel32.dll');

  const RECT = koffi.struct('BW_RECT', { left: 'int32', top: 'int32', right: 'int32', bottom: 'int32' });
  const APPBARDATA = koffi.struct('BW_APPBARDATA', {
    cbSize: 'uint32', hWnd: 'intptr_t', uCallbackMessage: 'uint32', uEdge: 'uint32', rc: RECT, lParam: 'intptr_t'
  });
  const EnumProc = koffi.proto('bool __stdcall BW_EnumProc(intptr_t hwnd, intptr_t lParam)');

  api = {
    koffi, RECT, APPBARDATA,
    FindWindowW: user32.func('intptr_t __stdcall FindWindowW(str16 cls, str16 title)'),
    FindWindowExW: user32.func('intptr_t __stdcall FindWindowExW(intptr_t parent, intptr_t after, str16 cls, str16 title)'),
    SendMessageTimeoutW: user32.func('intptr_t __stdcall SendMessageTimeoutW(intptr_t hwnd, uint32 msg, uintptr_t wp, intptr_t lp, uint32 flags, uint32 timeout, intptr_t result)'),
    EnumWindows: user32.func('bool __stdcall EnumWindows(BW_EnumProc *cb, intptr_t lParam)'),
    SetParent: user32.func('intptr_t __stdcall SetParent(intptr_t child, intptr_t parent)'),
    SetWindowPos: user32.func('bool __stdcall SetWindowPos(intptr_t hwnd, intptr_t after, int x, int y, int cx, int cy, uint32 flags)'),
    SetLayeredWindowAttributes: user32.func('bool __stdcall SetLayeredWindowAttributes(intptr_t hwnd, uint32 key, uint8_t alpha, uint32 flags)'),
    IsWindow: user32.func('bool __stdcall IsWindow(intptr_t hwnd)'),
    ShowWindow: user32.func('bool __stdcall ShowWindow(intptr_t hwnd, int cmd)'),
    GetWindowLongPtrW: user32.func('intptr_t __stdcall GetWindowLongPtrW(intptr_t hwnd, int idx)'),
    SetWindowLongPtrW: user32.func('intptr_t __stdcall SetWindowLongPtrW(intptr_t hwnd, int idx, intptr_t val)'),
    GetForegroundWindow: user32.func('intptr_t __stdcall GetForegroundWindow()'),
    GetWindowTextW: user32.func('int __stdcall GetWindowTextW(intptr_t hwnd, _Out_ uint8_t *buf, int max)'),
    GetClassNameW: user32.func('int __stdcall GetClassNameW(intptr_t hwnd, _Out_ uint8_t *buf, int max)'),
    GetWindowRect: user32.func('bool __stdcall GetWindowRect(intptr_t hwnd, _Out_ BW_RECT *rc)'),
    GetWindowThreadProcessId: user32.func('uint32 __stdcall GetWindowThreadProcessId(intptr_t hwnd, _Out_ uint32_t *pid)'),
    GetSystemMetrics: user32.func('int __stdcall GetSystemMetrics(int idx)'),
    RegisterWindowMessageW: user32.func('uint32 __stdcall RegisterWindowMessageW(str16 name)'),
    keybd_event: user32.func('void __stdcall keybd_event(uint8_t vk, uint8_t scan, uint32_t flags, uintptr_t extra)'),
    SystemParametersInfoW: user32.func('bool __stdcall SystemParametersInfoW(uint32 action, uint32 param, _Inout_ uint8_t *pv, uint32 winIni)'),
    SHAppBarMessage: shell32.func('uintptr_t __stdcall SHAppBarMessage(uint32 msg, _Inout_ BW_APPBARDATA *data)'),
    OpenProcess: kernel32.func('intptr_t __stdcall OpenProcess(uint32 access, bool inherit, uint32 pid)'),
    CloseHandle: kernel32.func('bool __stdcall CloseHandle(intptr_t h)'),
    QueryFullProcessImageNameW: kernel32.func('bool __stdcall QueryFullProcessImageNameW(intptr_t h, uint32 flags, _Out_ uint8_t *buf, _Inout_ uint32_t *size)')
  };
  return api;
}

const hwndOf = (win) => {
  const b = win.getNativeWindowHandle();
  return b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0);
};
const utf16 = (buf, chars) => buf.subarray(0, chars * 2).toString('utf16le');

// ---------------- Desktop-Wallpaper-Host (WorkerW / Progman) ----------------
function findWallpaperHost() {
  const a = load(); if (!a) return null;
  const progman = a.FindWindowW('Progman', null);
  if (!progman) return null;
  // Desktop dazu bringen, hinter den Symbolen ein WorkerW-Fenster zu erzeugen
  a.SendMessageTimeoutW(progman, 0x052C, 0xD, 0x1, 0, 1000, 0);
  a.SendMessageTimeoutW(progman, 0x052C, 0, 0, 0, 1000, 0);

  // Windows 11 24H2+: WorkerW ist Kind von Progman
  const childWorker = a.FindWindowExW(progman, 0, 'WorkerW', null);
  if (childWorker) {
    return { mode: 'progman', parent: progman, defView: a.FindWindowExW(progman, 0, 'SHELLDLL_DefView', null), worker: childWorker };
  }
  // Klassisch (Win10 / Win11 bis 23H2): WorkerW hinter dem Fenster, das SHELLDLL_DefView enthält
  let worker = 0;
  a.EnumWindows((h) => {
    const dv = a.FindWindowExW(h, 0, 'SHELLDLL_DefView', null);
    if (dv) { worker = a.FindWindowExW(0, h, 'WorkerW', null); }
    return true;
  }, 0);
  if (worker) return { mode: 'classic', parent: worker };
  return { mode: 'progman-fallback', parent: progman, defView: a.FindWindowExW(progman, 0, 'SHELLDLL_DefView', null) };
}

const GWL_EXSTYLE = -20, WS_EX_LAYERED = 0x80000, LWA_ALPHA = 0x2;
const GWL_STYLE = -16, WS_CHILD = 0x40000000, WS_POPUP = 0x80000000, WS_CAPTION = 0x00C00000, WS_THICKFRAME = 0x00040000, WS_VISIBLE = 0x10000000;
const SWP_NOACTIVATE = 0x10, SWP_SHOWWINDOW = 0x40, SWP_NOZORDER = 0x4;

function attachToDesktop(win, physRect) {
  const a = load(); if (!a) return false;
  const host = findWallpaperHost(); if (!host) return false;
  const h = hwndOf(win);
  if (host.mode !== 'classic') {
    // Win11 24H2+: Kinder von Progman werden nur gezeichnet, wenn sie "layered" sind
    const ex = Number(a.GetWindowLongPtrW(h, GWL_EXSTYLE));
    a.SetWindowLongPtrW(h, GWL_EXSTYLE, (ex | WS_EX_LAYERED) >>> 0);
    a.SetLayeredWindowAttributes(h, 0, 255, LWA_ALPHA);
  }
  let style = Number(a.GetWindowLongPtrW(h, GWL_STYLE));
  style = (style & ~WS_POPUP & ~WS_CAPTION & ~WS_THICKFRAME) | WS_CHILD | WS_VISIBLE;
  a.SetWindowLongPtrW(h, GWL_STYLE, style >>> 0);
  a.SetParent(h, host.parent);
  const vx = a.GetSystemMetrics(76), vy = a.GetSystemMetrics(77); // SM_X/YVIRTUALSCREEN
  const x = physRect.x - vx, y = physRect.y - vy;
  if (host.mode === 'classic') {
    a.SetWindowPos(h, 0, x, y, physRect.width, physRect.height, SWP_NOACTIVATE | SWP_SHOWWINDOW | SWP_NOZORDER);
  } else {
    // unter die Desktop-Symbole (SHELLDLL_DefView), über das WorkerW
    a.SetWindowPos(h, host.defView || 1, x, y, physRect.width, physRect.height, SWP_NOACTIVATE | SWP_SHOWWINDOW);
  }
  return host.mode;
}

function showHwnd(win, show) { const a = load(); if (a) a.ShowWindow(hwndOf(win), show ? 4 : 0); }

function refreshSystemWallpaper() {
  const a = load(); if (!a) return;
  const buf = Buffer.alloc(1040);
  if (a.SystemParametersInfoW(0x0073, 520, buf, 0)) { // SPI_GETDESKWALLPAPER
    a.SystemParametersInfoW(0x0014, 0, buf, 0x2);     // SPI_SETDESKWALLPAPER, SPIF_SENDCHANGE
  }
}

// ---------------- Aktives Fenster ----------------
function activeWindowInfo() {
  const a = load(); if (!a) return { title: 'Better Windows', process: 'electron', fullscreenRect: null };
  const h = a.GetForegroundWindow(); if (!h) return null;
  const tbuf = Buffer.alloc(1024); const n = a.GetWindowTextW(h, tbuf, 512);
  const cbuf = Buffer.alloc(512); const cn = a.GetClassNameW(h, cbuf, 256);
  const pid = [0]; a.GetWindowThreadProcessId(h, pid);
  let proc = '';
  const ph = a.OpenProcess(0x1000, false, pid[0]); // PROCESS_QUERY_LIMITED_INFORMATION
  if (ph) {
    const pbuf = Buffer.alloc(2048); const size = [1024];
    if (a.QueryFullProcessImageNameW(ph, 0, pbuf, size)) proc = utf16(pbuf, size[0]).split('\\').pop();
    a.CloseHandle(ph);
  }
  const rc = {}; a.GetWindowRect(h, rc);
  return { hwnd: h, title: utf16(tbuf, n), className: utf16(cbuf, cn), process: proc, rect: rc };
}

function pressWinKey() {
  const a = load(); if (!a) return;
  a.keybd_event(0x5B, 0, 0, 0); a.keybd_event(0x5B, 0, 2, 0);
}

// ---------------- AppBar (Platz für die Statusleiste reservieren) ----------------
const ABM_NEW = 0, ABM_REMOVE = 1, ABM_QUERYPOS = 2, ABM_SETPOS = 3;
function appBar(win, edge /* 'top'|'bottom' */, physRect, callbackMsg) {
  const a = load(); if (!a) return null;
  const data = {
    cbSize: a.koffi.sizeof(a.APPBARDATA), hWnd: hwndOf(win), uCallbackMessage: callbackMsg || 0,
    uEdge: edge === 'bottom' ? 3 : 1,
    rc: { left: physRect.x, top: physRect.y, right: physRect.x + physRect.width, bottom: physRect.y + physRect.height }, lParam: 0
  };
  a.SHAppBarMessage(ABM_NEW, data);
  a.SHAppBarMessage(ABM_QUERYPOS, data);
  if (edge === 'bottom') data.rc.top = data.rc.bottom - physRect.height; else data.rc.bottom = data.rc.top + physRect.height;
  a.SHAppBarMessage(ABM_SETPOS, data);
  // Fenster genau auf den von Windows zugeteilten Bereich setzen (physische Pixel)
  const rc = data.rc;
  a.SetWindowPos(hwndOf(win), -1 /* HWND_TOPMOST */, rc.left, rc.top, rc.right - rc.left, rc.bottom - rc.top, 0x10 /* NOACTIVATE */);
  return rc;
}
// AppBar-Einträge alter (abgestürzter) Instanzen entfernen
function removeStaleAppBars(hwnds) {
  const a = load(); if (!a) return;
  for (const hw of hwnds || []) {
    if (!hw || a.IsWindow(hw)) continue;
    const data = { cbSize: a.koffi.sizeof(a.APPBARDATA), hWnd: hw, uCallbackMessage: 0, uEdge: 0, rc: { left: 0, top: 0, right: 0, bottom: 0 }, lParam: 0 };
    a.SHAppBarMessage(ABM_REMOVE, data);
  }
}
function removeAppBar(win) {
  const a = load(); if (!a || win.isDestroyed()) return;
  const data = { cbSize: a.koffi.sizeof(a.APPBARDATA), hWnd: hwndOf(win), uCallbackMessage: 0, uEdge: 0, rc: { left: 0, top: 0, right: 0, bottom: 0 }, lParam: 0 };
  a.SHAppBarMessage(ABM_REMOVE, data);
}
function registerMessage(name) { const a = load(); return a ? a.RegisterWindowMessageW(name) : 0; }

module.exports = { IS_WIN, load, hwndOf, findWallpaperHost, attachToDesktop, showHwnd, refreshSystemWallpaper, activeWindowInfo, pressWinKey, appBar, removeAppBar, removeStaleAppBars, registerMessage };
