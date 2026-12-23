// Windows: puts a window between the wallpaper and the desktop icons.
let w; function api() {
  if (w) return w; const k = require('koffi'), u = k.load('user32.dll'), s = k.load('shell32.dll'), F = (r, n, a) => u.func('__stdcall', n, r, a), cb = k.proto('bool __stdcall EnumCb(intptr h, intptr l)');
  return w = { k, cb, FindWindow: F('intptr', 'FindWindowW', ['str16', 'str16']), FindWindowEx: F('intptr', 'FindWindowExW', ['intptr', 'intptr', 'str16', 'str16']), Send: F('intptr', 'SendMessageTimeoutW', ['intptr', 'uint', 'intptr', 'intptr', 'uint', 'uint', k.out('intptr *')]), Enum: F('bool', 'EnumWindows', [k.pointer(cb), 'intptr']),
    SetParent: F('intptr', 'SetParent', ['intptr', 'intptr']), GetLong: F('intptr', 'GetWindowLongPtrW', ['intptr', 'int']), SetLong: F('intptr', 'SetWindowLongPtrW', ['intptr', 'int', 'intptr']), SetPos: F('bool', 'SetWindowPos', ['intptr', 'intptr', 'int', 'int', 'int', 'int', 'uint']), Layer: F('bool', 'SetLayeredWindowAttributes', ['intptr', 'uint32', 'uint8', 'uint32']),
    Metrics: F('int', 'GetSystemMetrics', ['int']), Fore: F('intptr', 'GetForegroundWindow', []), Zoomed: F('bool', 'IsZoomed', ['intptr']), Iconic: F('bool', 'IsIconic', ['intptr']), State: s.func('__stdcall', 'SHQueryUserNotificationState', 'int', [k.out('int *')]) };
}
const big = x => BigInt(x), handle = win => { const b = win.getNativeWindowHandle(); return b.length === 8 ? b.readBigInt64LE() : BigInt(b.readInt32LE()); };
// box: the display in physical pixels.
function attach(win, box) {
  const a = api(), h = handle(win), prog = a.FindWindow('Progman', null); if (!big(prog)) return 'no desktop'; a.Send(prog, 0x052c, 0xd, 0x1, 0, 1000, [0]);
  const style = big(a.GetLong(h, -16)) & 0xffffffffn, x = box.x - a.Metrics(76), y = box.y - a.Metrics(77), NOACT = 0x10, FRAME = 0x20, SHOW = 0x40;
  const child = () => { a.SetLong(h, -16, (style & ~0x80000000n & ~0x00cf0000n) | 0x40000000n); };
  if (big(a.GetLong(prog, -20)) & 0x00200000n) { // Windows 11 24H2 and later: the icons and the wallpaper both live inside Progman
    const icons = a.FindWindowEx(prog, 0, 'SHELLDLL_DefView', null), wall = a.FindWindowEx(prog, 0, 'WorkerW', null); child(); a.SetLong(h, -20, big(a.GetLong(h, -20)) | 0x00080000n); a.Layer(h, 0, 255, 2);
    a.SetParent(h, prog); a.SetPos(h, icons, x, y, box.width, box.height, NOACT | FRAME | SHOW); if (big(wall)) a.SetPos(wall, h, 0, 0, 0, 0, 0x1 | 0x2 | NOACT); return 'inside';
  }
  let wall = 0; const f = a.k.register(t => { if (big(a.FindWindowEx(t, 0, 'SHELLDLL_DefView', null))) wall = a.FindWindowEx(0, t, 'WorkerW', null) || wall; return true; }, a.k.pointer(a.cb)); try { a.Enum(f, 0); } finally { a.k.unregister(f); }
  if (!big(wall)) return 'no layer'; child(); a.SetParent(h, wall); a.SetPos(h, 0, x, y, box.width, box.height, NOACT | FRAME | SHOW); return 'behind';
}
// True while a game, a film or a maximised app covers the desktop, so nothing needs drawing.
function covered() { try { const a = api(), o = [0]; if (a.State(o) === 0 && [2, 3, 4].includes(o[0])) return true; const f = a.Fore(); return !!big(f) && a.Zoomed(f) && !a.Iconic(f); } catch { return false; } }
module.exports = { attach, covered };
