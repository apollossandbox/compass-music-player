/* Desktop widgets: the board (main process).
   Adapted from PC Widgets by Walid Mahmud, MIT. Source files: widgets/core/board.py (the board: parked on the desktop or peeked
   to the front, the hotkey, layers, presets), widgets/core/card.py (sizes on a 78 px cell grid, the gutter, the drop outline and
   the glide into it), widgets/core/magnet.py (where a dragged card is pulled to), widgets/core/displays.py (each card belongs to
   a display, not to a spot in the shared coordinate space), widgets/core/store.py (the saved layout and its backup),
   widgets/core/glass.py (the frosted wallpaper: a heavy downscale and box-blur passes), widgets/core/startup.py and
   widgets/tray.py. See THIRD-PARTY.md.

   What changed from the original, on purpose:
   - nothing polls. PC Widgets re-asserts the desktop layer every 1.5 s, autosaves every 4 s and watches the foreground window
     every second; here the layer is re-asserted on events (focus lost, Explorer restarting, displays changing), the layout is
     written when something changed, and the wallpaper is watched with fs.watch (Windows) instead of a 20 s timer;
   - snapping adds a spacing grid (optional) and alignment guides drawn while you drag, next to the drop outline;
   - a widget window that dies (a renderer crash, Explorer taking an owned window with it) is made again where it was;
   - widgets move with the keyboard too (Alt+arrows on a focused widget), and every control in them is a real button.
   The widgets are part of Compass Music Player: they get everything from the app's page (the "host", the main window) over IPC,
   and their buttons drive the app's player. There is no second sign-in and no second player. */
const { app, BrowserWindow, ipcMain, screen, globalShortcut, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const desk = require('./widgets-desk');

/* ---------- sizes (card.py): a 78 px cell, 12 px gaps; small 2×2, medium 4×2, large 4×4. Now Playing's large card is the tall
   Now Playing card from the player island (4×7, the reference's proportions). ---------- */
const CELL = 78, GAP = 12, STEP = CELL + GAP, MARGIN = 16, RADIUS = 26; // MARGIN: the transparent gutter for the corner and the shadow
const KINDS = {
  now: { title: 'Now Playing', sizes: { small: [2, 2], medium: [4, 2], large: [4, 7] } },
  launcher: { title: 'Launcher', sizes: { small: [2, 2], medium: [4, 2], large: [4, 4] } },
  library: { title: 'Library', sizes: { small: [2, 2], medium: [4, 2], large: [4, 4] } },
  feed: { title: 'Feed', sizes: { small: [2, 2], medium: [4, 2], large: [4, 4] } },
  messages: { title: 'Messages', sizes: { small: [2, 2], medium: [4, 2], large: [4, 4] } },
  social: { title: 'Feed & Messages', sizes: { medium: [4, 2], large: [4, 4] } }
};
const cardSize = (kind, size) => { const k = KINDS[kind] || KINDS.now, s = k.sizes[size] || Object.values(k.sizes)[0]; return [s[0] * CELL + (s[0] - 1) * GAP, s[1] * CELL + (s[1] - 1) * GAP]; };
const sizeOf = w => (w.conf && w.conf.open && w.kind === 'now' && w.size === 'small') ? 'large' : w.size; // a small Now Playing opened into the big card
const LAYERS = ['desktop', 'floating', 'top'], GLASSES = ['wall', 'tint', 'solid'], FROSTS = { none: [0, 0], light: [1, 3], more: [2, 4] }; // glass.py FROSTS
const DEF_PREFS = { layer: 'desktop', locked: false, snap: 'magnet', glass: 'wall', frost: 'light', opacity: 0.62, hotkey: 'Control+Alt+W', login: false };

let opts = {}, getHost = () => null, state = { v: 1, widgets: [], prefs: { ...DEF_PREFS }, presets: [] }, loadedOk = true;
const wins = new Map(), revived = new Map(); // widget id -> BrowserWindow; widget id -> when its window was made again
let peeked = false, quitting = false, tray = null, overlay = null, drag = null, topics = {}, hotkeyOk = true, saveT = null, wall = null;
const alive = w => !!w && !w.isDestroyed();
const file = () => path.join(app.getPath('userData'), 'widgets.json');

/* ---------- the layout file (store.py): written atomically, one step of backup; a file that can't be read is never written over
   until you change something, so one bad start can't erase a board ---------- */
function load() {
  for (const f of [file(), file() + '.bak']) {
    try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (!j || !Array.isArray(j.widgets)) throw new Error('bad');
      state = { v: 1, widgets: j.widgets.filter(w => w && KINDS[w.kind] && typeof w.id === 'string').map(clean), prefs: { ...DEF_PREFS, ...cleanPrefs(j.prefs || {}) }, presets: Array.isArray(j.presets) ? j.presets.filter(p => p && typeof p.name === 'string' && Array.isArray(p.widgets)).slice(0, 30) : [] };
      loadedOk = true; return; } catch (e) { if (fs.existsSync(f)) loadedOk = false; }
  }
}
function clean(w) {
  const k = KINDS[w.kind], size = k.sizes[w.size] ? w.size : Object.keys(k.sizes)[0], at = w.at && typeof w.at === 'object' ? w.at : {};
  return { id: String(w.id).slice(0, 40), kind: w.kind, size, conf: w.conf && typeof w.conf === 'object' ? JSON.parse(JSON.stringify(w.conf)) : {}, at: { d: at.d != null ? String(at.d) : '', x: Number.isFinite(at.x) ? Math.round(at.x) : null, y: Number.isFinite(at.y) ? Math.round(at.y) : null, dw: +at.dw || 0, dh: +at.dh || 0 } };
}
function cleanPrefs(p) {
  const o = {}; if (LAYERS.includes(p.layer)) o.layer = p.layer; if (typeof p.locked === 'boolean') o.locked = p.locked; if (['magnet', 'grid', 'off'].includes(p.snap)) o.snap = p.snap;
  if (GLASSES.includes(p.glass)) o.glass = p.glass; if (FROSTS[p.frost]) o.frost = p.frost; if (Number.isFinite(p.opacity)) o.opacity = Math.min(1, Math.max(0.2, p.opacity));
  if (typeof p.hotkey === 'string' && p.hotkey.length < 60) o.hotkey = p.hotkey; if (typeof p.login === 'boolean') o.login = p.login; return o;
}
function save(now) {
  clearTimeout(saveT); const go = () => { try { const f = file(), j = JSON.stringify(state, null, 1); fs.mkdirSync(path.dirname(f), { recursive: true });
    if (fs.existsSync(f) && loadedOk) fs.copyFileSync(f, f + '.bak'); fs.writeFileSync(f + '.tmp', j); fs.renameSync(f + '.tmp', f); loadedOk = true; } catch (e) {} };
  if (now) go(); else saveT = setTimeout(go, 400);
}

/* ---------- displays (displays.py): a widget belongs to a display and sits at an offset in its work area. When displays come,
   go, move or change scale, every widget goes back to its own display, or to the nearest one, inside the work area. ---------- */
function displayFor(w) {
  const all = screen.getAllDisplays(), a = w.at || {};
  return all.find(d => String(d.id) === a.d) || (a.dw ? all.find(d => d.workArea.width === a.dw && d.workArea.height === a.dh) : null) || screen.getPrimaryDisplay();
}
function boundsFor(w) {
  const [cw, ch] = cardSize(w.kind, sizeOf(w)), d = displayFor(w), wa = d.workArea, a = w.at || {};
  let x = a.x != null ? wa.x + a.x : null, y = a.y != null ? wa.y + a.y : null;
  if (x == null || y == null) { const s = freeSpot(cw, ch, d, w.id); x = s[0]; y = s[1]; }
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - cw); y = Math.min(Math.max(y, wa.y), wa.y + wa.height - ch); // never off screen, never unreachable
  return { x: Math.round(x - MARGIN), y: Math.round(y - MARGIN), width: cw + 2 * MARGIN, height: ch + 2 * MARGIN };
}
const cardRect = b => ({ x: b.x + MARGIN, y: b.y + MARGIN, w: b.width - 2 * MARGIN, h: b.height - 2 * MARGIN });
function remember(w, b) { const d = screen.getDisplayMatching(b), wa = d.workArea; w.at = { d: String(d.id), x: b.x + MARGIN - wa.x, y: b.y + MARGIN - wa.y, dw: wa.width, dh: wa.height }; }
function others(id, d) { const out = []; for (const [k, b] of wins) if (k !== id && alive(b)) { const r = cardRect(b.getBounds()); if (!d || screen.getDisplayMatching(b.getBounds()).id === d.id) out.push(r); } return out; }
/* the first clear spot (board.py _free_spot): from the top right of the display, down then left, on the grid */
function freeSpot(cw, ch, d, id) {
  const wa = d.workArea, os = others(id, d), clear = (x, y) => !os.some(o => x < o.x + o.w + GAP && o.x < x + cw + GAP && y < o.y + o.h + GAP && o.y < y + ch + GAP);
  for (let x = wa.x + wa.width - GAP - cw; x >= wa.x + GAP; x -= STEP) for (let y = wa.y + GAP; y + ch <= wa.y + wa.height - GAP; y += STEP) if (clear(x, y)) return [x, y];
  return [wa.x + wa.width - GAP - cw, wa.y + GAP];
}

/* ---------- the widget windows ---------- */
const pagePath = () => { const p = path.join(path.dirname(opts.indexPath()), 'widget.html'); return fs.existsSync(p) ? p : path.join(__dirname, 'app', 'widget.html'); };
const layerOf = w => (LAYERS.includes(w.conf.layer) ? w.conf.layer : state.prefs.layer);
function make(w) {
  const b = new BrowserWindow({ ...boundsFor(w), frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, show: false, title: (KINDS[w.kind] || {}).title + ' – Compass Music Player', type: desk.typeFor(layerOf(w)), icon: opts.icon,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, preload: opts.preload } });
  b.__layer = layerOf(w); wins.set(w.id, b);
  const wc = b.webContents;
  wc.setWindowOpenHandler(() => ({ action: 'deny' })); wc.on('will-navigate', e => e.preventDefault());
  b.on('page-title-updated', e => e.preventDefault());
  if (process.platform === 'win32' || process.platform === 'darwin') b.setIgnoreMouseEvents(true, { forward: true }); // the gutter lets clicks through; the card takes them (wdg:hover)
  b.once('ready-to-show', () => { if (!alive(b)) return; b.showInactive(); layerOne(w.id); sendPlace(w.id); });
  b.on('blur', () => { if (!peeked && layerOf(w) === 'desktop') setTimeout(() => layerOne(w.id), 60); }); // used and let go: back down onto the desktop
  b.on('moved', () => { if (!drag) { const x = find(w.id); if (x) { remember(x, b.getBounds()); save(); } } });
  desk.onExplorerRestart(b, () => layerAll());
  /* a window that goes away by itself is made again where it was (a crash, or Explorer taking an owned window with it) */
  b.on('closed', () => { if (wins.get(w.id) === b) wins.delete(w.id); if (quitting || b.__removing || !find(w.id)) return;
    const now = Date.now(), r = (revived.get(w.id) || []).filter(t => now - t < 60e3); if (r.length >= 3) return; revived.set(w.id, [...r, now]); // at most three times a minute: a widget that keeps dying stays closed
    setTimeout(() => { if (!quitting && find(w.id) && !wins.has(w.id)) make(find(w.id)); }, 800); });
  wc.on('render-process-gone', () => { if (alive(b)) b.destroy(); });
  b.loadFile(pagePath(), { query: { wdg: w.id } });
  return b;
}
const find = id => state.widgets.find(w => w.id === id);
const send = (id, ch, ...a) => { const b = wins.get(id); if (alive(b)) b.webContents.send(ch, ...a); };
const sendAll = (ch, ...a) => { for (const id of wins.keys()) send(id, ch, ...a); };
function setupFor(w) { return { id: w.id, kind: w.kind, size: sizeOf(w), base: w.size, conf: w.conf, kinds: KINDS, card: cardSize(w.kind, sizeOf(w)), margin: MARGIN, radius: RADIUS, prefs: state.prefs, peeked, layer: layerOf(w), platform: process.platform }; }
function sendPlace(id) { const b = wins.get(id); if (!alive(b)) return; const bb = b.getBounds(), d = screen.getDisplayMatching(bb).bounds; send(id, 'wdg:place', { x: d.x - bb.x, y: d.y - bb.y, w: d.width, h: d.height }); }

/* ---------- layers (board.py set_layer, _layer_one, toggle_peek) ---------- */
function layerOne(id) {
  const w = find(id), b = wins.get(id); if (!w || !alive(b) || b.__spot) return;
  const L = layerOf(w);
  if (peeked || L === 'top') { if (process.platform === 'win32') desk.unpark(b); b.setAlwaysOnTop(true, 'floating'); if (peeked) b.moveTop(); }
  else if (L === 'desktop') { b.setAlwaysOnTop(false); if (process.platform === 'win32' && !desk.park(b)) b.setAlwaysOnTop(false); }
  else { if (process.platform === 'win32') desk.unpark(b); b.setAlwaysOnTop(false); }
}
function layerAll() { for (const id of wins.keys()) layerOne(id); }
function remake(id) { const b = wins.get(id), w = find(id); if (alive(b)) { b.__removing = true; b.destroy(); } wins.delete(id); if (w) make(w); }
function setLayerFor(id, was) { const w = find(id), b = wins.get(id); if (!w) return; if (alive(b) && desk.needsRemake(b.__layer, layerOf(w))) remake(id); else { if (alive(b)) b.__layer = layerOf(w); layerOne(id); } }
function togglePeek() {
  peeked = !peeked; layerAll();
  if (!peeked) for (const [id, b] of wins) if (alive(b) && layerOf(find(id)) !== 'top' && b.isFocused()) b.blur();
  sendAll('wdg:board', { peeked }); toHost('board', { peeked }); trayMenu();
}
/* a widget just added or asked for: lifted over the windows for a moment, ringed in the accent colour (board.py spotlight) */
function spotlight(id, ms = 2400) {
  const b = wins.get(id); if (!alive(b)) return; b.__spot = true; if (process.platform === 'win32') desk.unpark(b); b.setAlwaysOnTop(true, 'floating'); b.moveTop(); send(id, 'wdg:spot', ms);
  clearTimeout(b.__spotT); b.__spotT = setTimeout(() => { if (alive(b)) { b.__spot = false; layerOne(id); } }, ms);
}

/* ---------- snapping (magnet.py) ----------
   His rules: no fixed grid far from other widgets; near one, edges line up or sit a gap apart (centres too when stacked); near a
   screen edge, an inset in; each axis on its own; a spot that overlaps another widget is never offered; a target once caught
   holds a little longer (STICKY) so it doesn't flicker. Added: every candidate says why it was picked, so alignment guides can be
   drawn, and the optional spacing grid (prefs.snap 'grid') pulls a card onto the 90 px grid when nothing else is near. */
const REACH = 22, STICKY = 1.6, INSET = GAP;
const near = (a, al, b, bl, r) => a < b + bl + r && b < a + al + r;
const overlaps = (a, b, gap) => { const s = Math.max(0, gap - 1); return a.x < b.x + b.w + s && b.x < a.x + a.w + s && a.y < b.y + b.h + s && b.y < a.y + a.h + s; };
function axisCands(pos, size, cpos, csize, os, lo, hi, gap, close, grid) {
  const out = [];
  for (const o of os) {
    if (!near(cpos, csize, o.c, o.cs, close) || !near(pos, size, o.p, o.s, close)) continue;
    const beside = near(cpos, csize, o.c, o.cs, 0);
    out.push({ v: o.p, why: 'start', o }, { v: o.p + o.s - size, why: 'end', o });
    if (beside) out.push({ v: o.p + o.s + gap, why: 'after', o }, { v: o.p - gap - size, why: 'before', o });
    else out.push({ v: o.p + Math.round((o.s - size) / 2), why: 'centre', o });
  }
  out.push({ v: lo + INSET, why: 'edge-lo' }, { v: hi - INSET - size, why: 'edge-hi' });
  if (grid) { const g = lo + INSET + Math.round((pos - lo - INSET) / STEP) * STEP; out.push({ v: g, why: 'grid', weak: 1 }); }
  return out;
}
function ranked(pos, cands, held) {
  const best = new Map();
  for (const c of cands) { let d = Math.abs(c.v - pos); if (held != null && c.v === held && d <= REACH * STICKY) d = 0; else if (d > (c.weak ? STEP / 2 : REACH)) continue; if (c.weak) d += REACH; // the grid loses to any real alignment
    const b = best.get(c.v); if (!b || d < b.d) best.set(c.v, { ...c, d }); }
  return [...best.values()].sort((a, b) => a.d - b.d);
}
function suggest(m, os, work, held, grid) {
  const close = GAP + REACH * (held ? STICKY : 1);
  const xs = ranked(m.x, axisCands(m.x, m.w, m.y, m.h, os.map(o => ({ p: o.x, s: o.w, c: o.y, cs: o.h, r: o })), work.x, work.x + work.width, GAP, close, grid), held && held.x);
  const ys = ranked(m.y, axisCands(m.y, m.h, m.x, m.w, os.map(o => ({ p: o.y, s: o.h, c: o.x, cs: o.w, r: o })), work.y, work.y + work.height, GAP, close, grid), held && held.y);
  if (!xs.length && !ys.length) return null;
  const tries = []; for (const a of xs) for (const b of ys) tries.push([a.d + b.d, a, b]); tries.sort((p, q) => p[0] - q[0]);
  for (const a of xs) tries.push([a.d, a, null]); for (const b of ys) tries.push([b.d, null, b]); // one axis only, when both won't fit
  for (const [, a, b] of tries) { const t = { x: a ? a.v : m.x, y: b ? b.v : m.y, w: m.w, h: m.h }; if (!os.some(o => overlaps(t, o, GAP))) return { ...t, gx: a, gy: b }; }
  return null;
}
/* alignment guides for a target: a line along each edge it lines up with, over both cards; a short one along a screen edge */
function guides(t, work) {
  const out = [], seg = (x1, y1, x2, y2) => out.push({ x1: Math.round(x1), y1: Math.round(y1), x2: Math.round(x2), y2: Math.round(y2) });
  const X = t.gx, Y = t.gy;
  if (X && X.o) { const o = X.o.r, top = Math.min(o.y, t.y) - 8, bot = Math.max(o.y + o.h, t.y + t.h) + 8;
    const x = X.why === 'start' ? t.x : X.why === 'end' ? t.x + t.w : X.why === 'centre' ? t.x + t.w / 2 : X.why === 'after' ? t.x - GAP / 2 : t.x + t.w + GAP / 2; seg(x, top, x, bot); }
  else if (X && /^edge/.test(X.why)) { const x = X.why === 'edge-lo' ? t.x : t.x + t.w; seg(x, t.y - 24, x, t.y + t.h + 24); }
  if (Y && Y.o) { const o = Y.o.r, l = Math.min(o.x, t.x) - 8, r = Math.max(o.x + o.w, t.x + t.w) + 8;
    const y = Y.why === 'start' ? t.y : Y.why === 'end' ? t.y + t.h : Y.why === 'centre' ? t.y + t.h / 2 : Y.why === 'after' ? t.y - GAP / 2 : t.y + t.h + GAP / 2; seg(l, y, r, y); }
  else if (Y && /^edge/.test(Y.why)) { const y = Y.why === 'edge-lo' ? t.y : t.y + t.h; seg(t.x - 24, y, t.x + t.w + 24, y); }
  return out;
}

/* ---------- dragging: the card follows the pointer; the outline shows where it will settle, with guides; it glides in ---------- */
function overlayWin(d) {
  const wa = d.workArea;
  if (!alive(overlay)) {
    overlay = new BrowserWindow({ ...wa, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, focusable: false, skipTaskbar: true, show: false, type: process.platform === 'win32' ? 'toolbar' : undefined,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, preload: opts.preload } });
    overlay.setIgnoreMouseEvents(true); overlay.loadFile(pagePath(), { query: { wdg: 'overlay' } }); overlay.webContents.on('will-navigate', e => e.preventDefault());
  } else overlay.setBounds(wa);
  overlay.__wa = wa; return overlay;
}
function dragStart(id, sx, sy) {
  const b = wins.get(id); if (!alive(b) || state.prefs.locked) return false;
  clearInterval(b.__glide); const bb = b.getBounds(); drag = { id, b, ox: bb.x, oy: bb.y, sx, sy, held: null, t: null };
  b.setIgnoreMouseEvents(false); if (process.platform === 'win32') desk.unpark(b); b.setAlwaysOnTop(true, 'pop-up-menu'); b.moveTop();
  return true;
}
function dragMove(sx, sy) {
  const D = drag; if (!D || !alive(D.b)) return;
  const x = Math.round(D.ox + sx - D.sx), y = Math.round(D.oy + sy - D.sy), bb = D.b.getBounds(); D.b.setPosition(x, y); sendPlace(D.id);
  if (state.prefs.snap === 'off') return;
  const d = screen.getDisplayMatching({ x, y, width: bb.width, height: bb.height }), m = { x: x + MARGIN, y: y + MARGIN, w: bb.width - 2 * MARGIN, h: bb.height - 2 * MARGIN };
  const t = suggest(m, others(D.id, d), d.workArea, D.held, state.prefs.snap === 'grid'); D.t = t; D.held = t ? { x: t.x, y: t.y } : null;
  const ov = overlayWin(d), wa = ov.__wa;
  if (!ov.isVisible()) { ov.showInactive(); ov.setAlwaysOnTop(true, 'floating'); D.b.moveTop(); }
  ov.webContents.send('wdg:outline', t ? { x: t.x - wa.x, y: t.y - wa.y, w: t.w, h: t.h, r: RADIUS, guides: guides(t, wa).map(g => ({ x1: g.x1 - wa.x, y1: g.y1 - wa.y, x2: g.x2 - wa.x, y2: g.y2 - wa.y })) } : null);
}
function dragEnd() {
  const D = drag; drag = null; if (!D || !alive(D.b)) return;
  if (alive(overlay)) { overlay.webContents.send('wdg:outline', null); setTimeout(() => { if (alive(overlay) && !drag) overlay.hide(); }, 200); }
  const w = find(D.id), b = D.b, from = b.getBounds(), t = D.t;
  const done = () => { if (!alive(b) || !w) return; remember(w, b.getBounds()); save(); layerOne(D.id); sendPlace(D.id); };
  if (!t) return done();
  glide(b, from.x, from.y, t.x - MARGIN, t.y - MARGIN, done);
}
/* the glide into place (card.py GLIDE_MIN_MS..GLIDE_MAX_MS): quick for a nudge, longer for a real pull; ease-out */
function glide(b, x0, y0, x1, y1, done) {
  const dist = Math.hypot(x1 - x0, y1 - y0); if (dist < 1) { b.setPosition(x1, y1); return done(); }
  const ms = Math.min(260, Math.max(140, 140 + dist * 2)), t0 = Date.now(); clearInterval(b.__glide);
  b.__glide = setInterval(() => { if (!alive(b)) return clearInterval(b.__glide); const k = Math.min(1, (Date.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    b.setPosition(Math.round(x0 + (x1 - x0) * e), Math.round(y0 + (y1 - y0) * e)); if (k >= 1) { clearInterval(b.__glide); done(); } }, 16);
}
/* keyboard: Alt+arrows move a focused widget a gap (Shift: a whole cell), and it settles like a drop */
function nudge(id, dx, dy) {
  const b = wins.get(id), w = find(id); if (!alive(b) || !w || state.prefs.locked) return;
  const bb = b.getBounds(), d = screen.getDisplayMatching(bb), wa = d.workArea, cw = bb.width - 2 * MARGIN, ch = bb.height - 2 * MARGIN;
  let x = bb.x + MARGIN + dx, y = bb.y + MARGIN + dy; x = Math.min(Math.max(x, wa.x), wa.x + wa.width - cw); y = Math.min(Math.max(y, wa.y), wa.y + wa.height - ch);
  const t = { x, y, w: cw, h: ch }; if (others(id, d).some(o => overlaps(t, o, GAP))) return send(id, 'wdg:bump');
  glide(b, bb.x, bb.y, x - MARGIN, y - MARGIN, () => { remember(w, b.getBounds()); save(); sendPlace(id); });
}

/* ---------- the frosted wallpaper (glass.py): the picture behind the desktop, downscaled hard and box-blurred a few passes at
   that size, so each widget only shows its slice, smoothly upscaled. Built once per wallpaper change, not per frame. ---------- */
function wallPath() {
  try {
    if (process.platform === 'win32') { const t = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Themes', 'TranscodedWallpaper'); if (fs.existsSync(t)) return t; }
    if (process.platform === 'linux') { const { execFileSync } = require('child_process'); for (const k of ['picture-uri-dark', 'picture-uri']) { try { const u = execFileSync('gsettings', ['get', 'org.gnome.desktop.background', k], { timeout: 1500 }).toString().trim().replace(/^'|'$/g, ''); if (/^file:\/\//.test(u)) { const p = decodeURIComponent(u.slice(7)); if (fs.existsSync(p)) return p; } } catch (e) {} } }
  } catch (e) {}
  return process.env.COMPASS_WALLPAPER && fs.existsSync(process.env.COMPASS_WALLPAPER) ? process.env.COMPASS_WALLPAPER : ''; // tests and Linux without GNOME
}
function boxBlur(px, w, h, r, passes) { // in place on BGRA, horizontal then vertical, clamped edges
  const tmp = new Float32Array(w * h * 4), k = 2 * r + 1;
  for (let p = 0; p < passes; p++) for (const horiz of [true, false]) {
    for (let i = 0; i < px.length; i++) tmp[i] = px[i];
    const L = horiz ? w : h, N = horiz ? h : w;
    for (let n = 0; n < N; n++) for (let c = 0; c < 3; c++) { let s = 0; const at = i => (horiz ? (n * w + Math.min(w - 1, Math.max(0, i))) : (Math.min(h - 1, Math.max(0, i)) * w + n)) * 4 + c;
      for (let i = -r; i <= r; i++) s += tmp[at(i)]; for (let i = 0; i < L; i++) { px[at(i)] = s / k; s += tmp[at(i + r + 1)] - tmp[at(i - r)]; } }
  }
}
function buildWall() {
  const p = wallPath(); if (!p) { wall = null; return; }
  try { const img = nativeImage.createFromBuffer(fs.readFileSync(p)); if (img.isEmpty()) { wall = null; return; }
    const s = img.getSize(), w = Math.max(16, Math.round(s.width / 14)), h = Math.max(9, Math.round(s.height / 14)), small = img.resize({ width: w, height: h, quality: 'good' }); // DOWNSCALE 14
    const [r, n] = FROSTS[state.prefs.frost] || FROSTS.light, bmp = Buffer.from(small.toBitmap()); if (r && n) boxBlur(bmp, w, h, r, n);
    const out = nativeImage.createFromBitmap(bmp, { width: w, height: h });
    wall = { url: 'data:image/png;base64,' + out.toPNG().toString('base64'), ar: s.width / s.height, src: p };
  } catch (e) { wall = null; }
}
let wallWatch = null;
function watchWall() { try { if (wallWatch) wallWatch.close(); } catch (e) {} wallWatch = null; const p = wallPath(); if (!p || process.platform !== 'win32') return;
  try { let t = null; wallWatch = fs.watch(p, () => { clearTimeout(t); t = setTimeout(() => { buildWall(); publishWall(); }, 600); }); } catch (e) {} }
const publishWall = () => { topics.wall = wall; sendAll('wdg:topic', 'wall', wall); toHost('wall', wall); };

/* ---------- the host: the app's own page in the main window ---------- */
const toHost = (kind, data) => { const h = getHost(); if (alive(h)) h.webContents.send('wdg-host:ev', kind, data); };
let reqN = 0; const pending = new Map();
function askHost(id, a, args, wantReply) {
  const h = getHost(); if (!alive(h)) return Promise.resolve({ ok: false, error: 'Compass Music Player is starting' });
  const req = wantReply ? 'r' + (++reqN) : null; h.webContents.send('wdg-host:act', { id, a: String(a).slice(0, 40), args: args === undefined ? null : args, req });
  if (!req) return Promise.resolve({ ok: true });
  return new Promise(res => { const t = setTimeout(() => { pending.delete(req); res({ ok: false, error: 'No answer from Compass Music Player' }); }, 20000); pending.set(req, r => { clearTimeout(t); res(r); }); });
}
function showApp() { const h = getHost(); if (!alive(h)) return; if (h.isMinimized()) h.restore(); h.show(); h.focus(); }

/* ---------- board changes from Settings, the widgets' own menus and the tray ---------- */
const newId = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function add(kind, size, conf, near) {
  if (!KINDS[kind]) return null; const k = KINDS[kind], sz = k.sizes[size] ? size : Object.keys(k.sizes)[0];
  const [cw, ch] = cardSize(kind, sz), d = near && alive(getHost()) ? screen.getDisplayMatching(getHost().getBounds()) : screen.getPrimaryDisplay(), s = freeSpot(cw, ch, d, '');
  const w = { id: newId(), kind, size: sz, conf: conf && typeof conf === 'object' ? conf : {}, at: { d: String(d.id), x: s[0] - d.workArea.x, y: s[1] - d.workArea.y, dw: d.workArea.width, dh: d.workArea.height } };
  state.widgets.push(w); save(); const b = make(w); b.once('ready-to-show', () => setTimeout(() => spotlight(w.id), 120)); changed(); return w.id;
}
function remove(id) { const w = find(id); if (!w) return null; state.widgets = state.widgets.filter(x => x.id !== id); const b = wins.get(id); wins.delete(id); if (alive(b)) { b.__removing = true; b.destroy(); } save(); changed(); return w; }
function restore(w) { if (!w || !KINDS[w.kind] || find(w.id)) return false; state.widgets.push(clean(w)); save(); make(find(w.id)); changed(); return true; }
function setW(id, patch) {
  const w = find(id); if (!w || !patch || typeof patch !== 'object') return false;
  const prevSize = sizeOf(w), prevLayer = layerOf(w);
  if (patch.size && KINDS[w.kind].sizes[patch.size]) { w.size = patch.size; if (w.conf.open && patch.size !== 'small') delete w.conf.open; }
  if (patch.conf && typeof patch.conf === 'object') { for (const [k, v] of Object.entries(patch.conf)) { if (v === null) delete w.conf[k]; else w.conf[k] = v; } }
  const b = wins.get(id);
  if (alive(b) && sizeOf(w) !== prevSize) { const bb = b.getBounds(), [cw, ch] = cardSize(w.kind, sizeOf(w)), d = screen.getDisplayMatching(bb).workArea;
    let x = bb.x, y = bb.y; if (x + MARGIN + cw > d.x + d.width) x = d.x + d.width - cw - MARGIN; if (y + MARGIN + ch > d.y + d.height) y = d.y + d.height - ch - MARGIN; // grows down and right, inside the screen
    b.setBounds({ x, y, width: cw + 2 * MARGIN, height: ch + 2 * MARGIN }); remember(w, b.getBounds()); sendPlace(id); }
  if (patch.place) place(w, patch.place);
  if (layerOf(w) !== prevLayer) setLayerFor(id, prevLayer);
  save(); send(id, 'wdg:setup', setupFor(w)); changed(); return true;
}
/* Settings › Widgets › Position: a display and a corner (or the middle) */
function place(w, p) {
  const all = screen.getAllDisplays(), d = all.find(x => String(x.id) === String(p.d)) || displayFor(w), wa = d.workArea, [cw, ch] = cardSize(w.kind, sizeOf(w)), I = GAP;
  const x = /l$/.test(p.corner) ? I : /r$/.test(p.corner) ? wa.width - cw - I : Math.round((wa.width - cw) / 2), y = /^t/.test(p.corner) ? I : /^b/.test(p.corner) ? wa.height - ch - I : Math.round((wa.height - ch) / 2);
  w.at = { d: String(d.id), x, y, dw: wa.width, dh: wa.height }; const b = wins.get(w.id); if (alive(b)) { const bb = b.getBounds(), t = boundsFor(w); glide(b, bb.x, bb.y, t.x, t.y, () => sendPlace(w.id)); }
}
function setPrefs(p) {
  const was = { ...state.prefs }; Object.assign(state.prefs, cleanPrefs(p || {}));
  if (state.prefs.layer !== was.layer) { peeked = false; for (const id of wins.keys()) setLayerFor(id); }
  if (state.prefs.frost !== was.frost) { buildWall(); publishWall(); }
  if (state.prefs.hotkey !== was.hotkey) bindHotkey(was.hotkey);
  if (state.prefs.login !== was.login) setLogin(state.prefs.login);
  save(); for (const w of state.widgets) send(w.id, 'wdg:setup', setupFor(w)); changed(); trayMenu(); return pub();
}
/* presets (board.py snapshot / apply_layout): the widgets with their sizes, settings and spots */
function presetSave(name) { name = String(name || '').trim().slice(0, 40) || 'Layout ' + (state.presets.length + 1); const snap = { name, widgets: JSON.parse(JSON.stringify(state.widgets)), at: Date.now() };
  const i = state.presets.findIndex(p => p.name === name); if (i >= 0) state.presets[i] = snap; else state.presets.push(snap); save(); changed(); return name; }
function presetApply(name) { const p = state.presets.find(x => x.name === name); if (!p) return false; for (const id of [...wins.keys()]) { const b = wins.get(id); if (alive(b)) { b.__removing = true; b.destroy(); } } wins.clear();
  state.widgets = p.widgets.filter(w => w && KINDS[w.kind]).map(clean); save(); for (const w of state.widgets) make(w); changed(); return true; }
function presetRemove(name) { state.presets = state.presets.filter(p => p.name !== name); save(); changed(); return true; }
const pub = () => ({ wall, kinds: KINDS, cell: CELL, gap: GAP, margin: MARGIN, radius: RADIUS, widgets: state.widgets, prefs: state.prefs, presets: state.presets.map(p => ({ name: p.name, n: p.widgets.length, at: p.at })), peeked, mode: desk.mode(), platform: process.platform, hotkeyOk, displays: screen.getAllDisplays().map((d, i) => ({ id: String(d.id), name: d.label || 'Display ' + (i + 1), primary: d.id === screen.getPrimaryDisplay().id, w: d.workArea.width, h: d.workArea.height })) });
function changed() { toHost('board', pub()); if (state.widgets.length) ensureTray(); else if (tray) { tray.destroy(); tray = null; } }

/* ---------- the hotkey (board.py toggle_peek) ---------- */
function bindHotkey(old) {
  try { if (old) globalShortcut.unregister(old); } catch (e) {}
  const k = state.prefs.hotkey; hotkeyOk = true; if (!k) return;
  try { hotkeyOk = !globalShortcut.isRegistered(k) && globalShortcut.register(k, togglePeek); } catch (e) { hotkeyOk = false; }
}

/* ---------- start with the computer (startup.py): opt-in; it starts with just the widgets, the window stays closed ---------- */
function setLogin(on) {
  try {
    if (process.platform === 'linux') { const dir = path.join(process.env.XDG_CONFIG_HOME || path.join(app.getPath('home'), '.config'), 'autostart'), f = path.join(dir, 'compass-music-player.desktop');
      if (on) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, `[Desktop Entry]\nType=Application\nName=Compass Music Player\nExec="${process.execPath}" --widgets\nX-GNOME-Autostart-enabled=true\n`); } else fs.rmSync(f, { force: true }); return; }
    app.setLoginItemSettings({ openAtLogin: !!on, openAsHidden: true, args: ['--widgets'] });
  } catch (e) {}
}
const startHidden = () => (process.argv.includes('--widgets') || (process.platform === 'darwin' && (() => { try { return app.getLoginItemSettings().wasOpenedAtLogin; } catch (e) { return false; } })())) && state.widgets.length > 0;

/* ---------- the tray (tray.py): the app keeps running there while widgets are out; Quit closes everything ---------- */
function ensureTray() {
  if (tray) return trayMenu();
  try { let im = nativeImage.createFromPath(opts.icon); if (!im.isEmpty()) im = im.resize({ width: process.platform === 'darwin' ? 18 : 16, height: process.platform === 'darwin' ? 18 : 16 });
    tray = new Tray(im); tray.setToolTip('Compass Music Player'); tray.on('click', showApp); trayMenu(); } catch (e) { tray = null; }
}
function trayMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Compass Music Player', click: showApp },
    { label: peeked ? 'Send widgets back' : 'Bring widgets to the front', accelerator: process.platform === 'linux' ? undefined : state.prefs.hotkey || undefined, click: togglePeek }, // GTK can't show a global key in a tray menu
    { label: 'Lock widgets', type: 'checkbox', checked: !!state.prefs.locked, click: () => setPrefs({ locked: !state.prefs.locked }) },
    { label: 'Widget settings…', click: () => { showApp(); toHost('open-settings', null); } },
    { type: 'separator' },
    { label: 'Quit Compass Music Player', click: quitAll }
  ]));
}
function quitAll() { quitting = true; save(true); for (const b of wins.values()) if (alive(b)) b.destroy(); wins.clear(); if (alive(overlay)) overlay.destroy(); app.quit(); }

/* ---------- each widget's own right-click menu ---------- */
function widgetMenu(id, b) {
  const w = find(id); if (!w) return; const k = KINDS[w.kind], L = layerOf(w);
  Menu.buildFromTemplate([
    { label: k.title, enabled: false },
    ...Object.keys(k.sizes).map(s => ({ label: s[0].toUpperCase() + s.slice(1), type: 'radio', checked: w.size === s, click: () => setW(id, { size: s }) })),
    { type: 'separator' },
    { label: 'On the desktop', type: 'radio', checked: L === 'desktop', click: () => setW(id, { conf: { layer: 'desktop' } }) },
    { label: 'Floating', type: 'radio', checked: L === 'floating', click: () => setW(id, { conf: { layer: 'floating' } }) },
    { label: 'Always on top', type: 'radio', checked: L === 'top', click: () => setW(id, { conf: { layer: 'top' } }) },
    { type: 'separator' },
    { label: 'Lock widgets', type: 'checkbox', checked: !!state.prefs.locked, click: () => setPrefs({ locked: !state.prefs.locked }) },
    { label: peeked ? 'Send widgets back' : 'Bring widgets to the front', accelerator: state.prefs.hotkey || undefined, click: togglePeek },
    { label: 'Widget settings…', click: () => { showApp(); toHost('open-settings', id); } },
    { type: 'separator' },
    { label: 'Remove widget', click: () => { const was = remove(id); toHost('removed', was); } }
  ]).popup({ window: b });
}

/* ---------- IPC ---------- */
function register(host, o = {}) {
  getHost = host; opts = o; load();
  const isFile = f => !!f && /^file:/i.test(f.url || '');
  const fromHost = e => { const h = getHost(); return alive(h) && e.sender === h.webContents && !!e.senderFrame && e.senderFrame === h.webContents.mainFrame && isFile(e.senderFrame); };
  const widgetOf = e => { for (const [id, b] of wins) if (alive(b) && e.sender === b.webContents && e.senderFrame === b.webContents.mainFrame && isFile(e.senderFrame) && new RegExp('[?&]wdg=' + id + '(&|$)').test(e.senderFrame.url)) return id; return null; };
  const H = (ch, fn) => ipcMain.handle('wdg-host:' + ch, (e, ...a) => { if (!fromHost(e)) throw new Error('Not allowed'); return fn(...a); });
  H('state', () => pub());
  H('add', (kind, size, conf) => add(String(kind), String(size || ''), conf, true));
  H('remove', id => remove(String(id)));
  H('restore', w => restore(w));
  H('set', (id, patch) => setW(String(id), patch));
  H('prefs', p => setPrefs(p));
  H('show', id => { spotlight(String(id)); return true; });
  H('peek', () => { togglePeek(); return peeked; });
  H('preset', (a, name) => a === 'save' ? presetSave(name) : a === 'apply' ? presetApply(String(name)) : a === 'remove' ? presetRemove(String(name)) : null);
  H('showApp', () => { showApp(); return true; });
  ipcMain.on('wdg-host:publish', (e, topic, data) => { if (!fromHost(e) || typeof topic !== 'string' || !/^[a-z]{2,12}$/.test(topic)) return; topics[topic] = data; sendAll('wdg:topic', topic, data); });
  ipcMain.on('wdg-host:reply', (e, req, res) => { if (!fromHost(e)) return; const f = pending.get(req); if (f) { pending.delete(req); f(res); } });
  /* the widgets: each may only speak for itself */
  const W = (ch, fn) => ipcMain.handle('wdg:' + ch, (e, ...a) => { const id = widgetOf(e); if (!id) throw new Error('Not allowed'); return fn(id, ...a); });
  W('hello', id => ({ ...setupFor(find(id)), topics: { ...topics, wall } }));
  W('act', (id, a, args) => askHost(id, a, args, false));
  W('ask', (id, a, args) => askHost(id, a, args, true));
  W('set', (id, patch) => setW(id, { size: patch && patch.size, conf: patch && patch.conf }));
  W('menu', id => { widgetMenu(id, wins.get(id)); return true; });
  W('open', (id, on) => setW(id, { conf: { open: on ? true : null } }));
  ipcMain.on('wdg:drag', (e, m) => { const id = widgetOf(e); if (!id || !m) return; if (m.p === 'start') dragStart(id, +m.sx, +m.sy); else if (drag && drag.id === id) { if (m.p === 'move') dragMove(+m.sx, +m.sy); else dragEnd(); } });
  ipcMain.on('wdg:hover', (e, on) => { const id = widgetOf(e), b = id && wins.get(id); if (b && !drag && (process.platform === 'win32' || process.platform === 'darwin')) b.setIgnoreMouseEvents(!on, { forward: true }); });
  ipcMain.on('wdg:nudge', (e, dx, dy) => { const id = widgetOf(e); if (id) nudge(id, Math.max(-STEP, Math.min(STEP, +dx || 0)), Math.max(-STEP, Math.min(STEP, +dy || 0))); });
  ipcMain.handle('wdg:overlay', e => alive(overlay) && e.sender === overlay.webContents ? { radius: RADIUS } : null);
}
/* once the app is ready and the main window exists */
function start() {
  buildWall(); watchWall(); topics.wall = wall; bindHotkey(); if (state.prefs.login) setLogin(true);
  for (const w of state.widgets) make(w);
  const replace = () => { for (const [id, b] of wins) { const w = find(id); if (w && alive(b) && !drag) { b.setBounds(boundsFor(w)); sendPlace(id); layerOne(id); } } toHost('board', pub()); };
  let t = null; const soon = () => { clearTimeout(t); t = setTimeout(() => { buildWall(); publishWall(); replace(); }, 500); }; // a burst of display changes settles first (board.py)
  screen.on('display-added', soon); screen.on('display-removed', soon); screen.on('display-metrics-changed', soon);
  try { require('electron').powerMonitor.on('resume', soon); } catch (e) {}
  if (state.widgets.length) ensureTray();
  app.on('before-quit', () => { quitting = true; save(true); });
  app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch (e) {} });
}
/* the main window's close button: with widgets out, the app stays (in the tray) and the window only hides */
const keepRunning = () => !quitting && state.widgets.length > 0;
module.exports = { register, start, keepRunning, startHidden, quitAll, KINDS };
/* desktop/test/widgets.e2e.js drives the board from the main process (the OS hotkey and Explorer can't be pressed from a test) */
if (process.env.COMPASS_WIDGETS_TEST) global.__wdg = { suggest, guides, cardSize, state: () => state, wins, togglePeek, peeked: () => peeked, overlay: () => overlay, setPrefs, setW, add, remove, find, hotkeyOk: () => hotkeyOk, tray: () => tray, quitAll };
