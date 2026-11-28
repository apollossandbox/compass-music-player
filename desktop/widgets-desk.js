/* Desktop widgets: the "on the desktop" layer, per platform.
   Adapted from PC Widgets by Walid Mahmud, MIT (widgets/core/winapi.py: find_wallpaper_host, send_to_bottom, bring_to_front;
   widgets/core/behind.py: the shell windows it ignores). See THIRD-PARTY.md.

   Windows. PC Widgets parks its cards with HWND_BOTTOM and re-asserts it every 1.5 s, and keeps a SetParent onto Explorer's
   wallpaper WorkerW as an "opportunistic upgrade" (its README: on Windows 11 that lookup returns nothing). SetParent into the
   WorkerW also puts a window *behind* the icons' view (SHELLDLL_DefView), which takes every click, so a widget there can't be
   used. What we do instead:
   - find the desktop host: the top-level window that holds SHELLDLL_DefView (Progman, or the WorkerW that Explorer moves the
     icons into after the 0x052C message; Windows 11 24H2 keeps them in Progman). Nothing is sent to the shell, so we never
     reshape the desktop for other apps (Wallpaper Engine and friends);
   - make it the widget's *owner* (GWLP_HWNDPARENT). An owned window always stays above its owner, so the widget sits on the
     desktop just above the icons, still takes the mouse and the keyboard, and stays when Show desktop (Win+D) raises the desktop;
   - push it to the bottom (HWND_BOTTOM, without activating it). Instead of a 1.5 s timer, that is re-asserted on events: the
     widget losing focus, Explorer restarting (the "TaskbarCreated" broadcast) and displays changing.
   Calls go through koffi (a maintained, prebuilt N-API FFI; no compiler on the user's machine, no node-gyp rebuild per Electron).
   If koffi or the host can't be found, it falls back: HWND_BOTTOM only, or plain floating, and says which in mode().

   macOS and Linux: the window is made with type 'desktop' (Electron puts it at the desktop window level on macOS, and
   _NET_WM_WINDOW_TYPE_DESKTOP on Linux, where the window manager keeps it below everything). That type is set when a
   window is made, so the board makes the window again when its layer changes. */
const IS_WIN = process.platform === 'win32';
let K = null, why = '';
function api() {
  if (K || !IS_WIN) return K;
  try {
    const koffi = require('koffi'), u = koffi.load('user32.dll');
    const EnumProc = koffi.proto('bool __stdcall WdgEnumProc(intptr_t hwnd, intptr_t lp)');
    K = {
      FindWindowW: u.func('intptr_t __stdcall FindWindowW(str16 cls, str16 name)'),
      FindWindowExW: u.func('intptr_t __stdcall FindWindowExW(intptr_t parent, intptr_t after, str16 cls, str16 name)'),
      EnumWindows: u.func('bool __stdcall EnumWindows(WdgEnumProc *cb, intptr_t lp)'),
      IsWindow: u.func('bool __stdcall IsWindow(intptr_t hwnd)'),
      SetWindowLongPtrW: u.func('intptr_t __stdcall SetWindowLongPtrW(intptr_t hwnd, int index, intptr_t value)'),
      GetWindowLongPtrW: u.func('intptr_t __stdcall GetWindowLongPtrW(intptr_t hwnd, int index)'),
      SetWindowPos: u.func('bool __stdcall SetWindowPos(intptr_t hwnd, intptr_t after, int x, int y, int cx, int cy, uint32_t flags)'),
      RegisterWindowMessageW: u.func('uint32_t __stdcall RegisterWindowMessageW(str16 name)')
    };
  } catch (e) { K = null; why = String(e && e.message || e); }
  return K;
}
const GWLP_HWNDPARENT = -8, HWND_BOTTOM = 1, SWP = 0x0001 | 0x0002 | 0x0010; // NOSIZE | NOMOVE | NOACTIVATE
const hwndOf = w => { try { const b = w.getNativeWindowHandle(); return Number(b.length >= 8 ? b.readBigUInt64LE(0) : b.readUInt32LE(0)); } catch (e) { return 0; } };
let host = 0;
/* the top-level window that holds the desktop icons (SHELLDLL_DefView): Progman, or Explorer's WorkerW */
function desktopHost(fresh) {
  const k = api(); if (!k) return 0;
  if (!fresh && host && k.IsWindow(host)) return host;
  let found = 0;
  try { k.EnumWindows((h, lp) => { if (k.FindWindowExW(h, 0, 'SHELLDLL_DefView', null)) { found = Number(h); return false; } return true; }, 0); } catch (e) {}
  if (!found) try { found = Number(k.FindWindowW('Progman', null)) || 0; } catch (e) {}
  host = found; return host;
}
/* what "on the desktop" means on this computer, for Settings */
function mode() {
  if (!IS_WIN) return process.platform === 'darwin' || process.platform === 'linux' ? 'type' : 'none';
  if (!api()) return 'none';
  return desktopHost() ? 'native' : 'bottom';
}
/* Windows: park a widget on the desktop (owned by the desktop host, at the bottom), or let it go (floating, on top) */
function park(win) {
  const k = api(), h = hwndOf(win); if (!k || !h) return false;
  try { const d = desktopHost(); if (d && Number(k.GetWindowLongPtrW(h, GWLP_HWNDPARENT)) !== d) k.SetWindowLongPtrW(h, GWLP_HWNDPARENT, d);
    k.SetWindowPos(h, HWND_BOTTOM, 0, 0, 0, 0, SWP); return true; } catch (e) { return false; }
}
function unpark(win) {
  const k = api(), h = hwndOf(win); if (!k || !h) return;
  try { if (Number(k.GetWindowLongPtrW(h, GWLP_HWNDPARENT))) k.SetWindowLongPtrW(h, GWLP_HWNDPARENT, 0); } catch (e) {}
}
/* Explorer restarting: Windows broadcasts "TaskbarCreated" to every top-level window. The owner is gone, so the board parks again. */
function onExplorerRestart(win, fn) {
  const k = api(); if (!k || typeof win.hookWindowMessage !== 'function') return;
  try { const msg = k.RegisterWindowMessageW('TaskbarCreated'); if (msg) win.hookWindowMessage(msg, () => { host = 0; setTimeout(fn, 1500); }); } catch (e) {}
}
/* the BrowserWindow type for a layer: made at creation, so a change of layer remakes the window on macOS and Linux */
const typeFor = layer => layer === 'desktop' && !IS_WIN ? 'desktop' : IS_WIN ? 'toolbar' : undefined; // toolbar: not in Alt+Tab or the taskbar
const needsRemake = (a, b) => !IS_WIN && (a === 'desktop') !== (b === 'desktop');
module.exports = { mode, park, unpark, onExplorerRestart, typeFor, needsRemake, desktopHost, why: () => why };
