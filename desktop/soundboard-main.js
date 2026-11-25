/* Compass Soundboard plug-in: the main-process side.
   Ported from compass-soundboard v1.0.9 (src/main.js). Not ported on purpose: window creation, the single-instance lock,
   app.setPath('userData') and the updater; Compass Music Player's own versions stay in charge.
   Every handler is named "soundboard:*", checks its arguments, and only reads:
   - the plug-in's data folder (<userData>/plugins/soundboard),
   - files and folders the user picked in a dialog during this session,
   - the FL Studio sample-pack folders it finds itself (Image-Line folders). */
const { app, ipcMain, dialog, globalShortcut, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const AUDIO_EXT = ['mp3', 'wav', 'ogg', 'oga', 'flac', 'm4a', 'aac', 'opus', 'webm', 'wma'];
const isAudio = n => typeof n === 'string' && AUDIO_EXT.includes(path.extname(n).slice(1).toLowerCase());
const dataDir = () => path.join(app.getPath('userData'), 'plugins', 'soundboard');
const soundsDir = () => path.join(dataDir(), 'sounds');
const libFile = () => path.join(dataDir(), 'library.json');
const oldDir = () => path.join(app.getPath('appData'), 'Compass Soundboard'); // the standalone app's library
const str = (v, max = 4096) => { if (typeof v !== 'string' || !v || v.length > max || v.includes('\0')) throw new Error('Bad argument'); return v; };
const soundName = f => { const b = path.basename(str(f, 200)); if (b !== f || !isAudio(b)) throw new Error('Bad sound file name'); return b; };

/* paths the user picked this session (dialogs), and found FL folders: the only places outside the data folder we read */
const picked = new Set();
const under = (p, root) => { const r = path.resolve(root) + path.sep; return (path.resolve(p) + path.sep).startsWith(r) || path.resolve(p) === path.resolve(root); };
const mayRead = p => [...picked].some(r => under(p, r)) || flRoots().some(r => under(p, r));

let state = { win: null, on: false };
const send = (ch, ...a) => { const w = state.win; if (w && !w.isDestroyed()) w.webContents.send(ch, ...a); };

/* ---------- hotkeys: only the soundboard's own keys, never anyone else's ---------- */
const mine = new Map(); // accelerator -> id
function releaseKeys() { for (const a of mine.keys()) { try { globalShortcut.unregister(a); } catch (e) {} } mine.clear(); }
function setKeys(list) {
  releaseKeys();
  const failed = [];
  if (!state.on || !Array.isArray(list)) return failed;
  for (const it of list.slice(0, 400)) {
    const id = it && typeof it.id === 'string' ? it.id.slice(0, 80) : null, accel = it && typeof it.accel === 'string' ? it.accel.slice(0, 60) : '';
    if (!id || !accel) continue;
    if (!/^(?:(?:Ctrl|Alt|Shift|Super|CmdOrCtrl|Command)\+)+.+$|^F(?:[1-9]|1\d|2[0-4])$|^num/i.test(accel)) { failed.push(id); continue; } // a bare letter or digit would swallow normal typing everywhere: needs a modifier, an F-key or the numpad
    if (mine.has(accel) || globalShortcut.isRegistered(accel)) { failed.push(id); continue; } // duplicated, or taken by Compass
    let ok = false;
    try { ok = globalShortcut.register(accel, () => send('soundboard:hotkey', id)); } catch (e) {}
    if (ok) mine.set(accel, id); else failed.push(id); // false: another app has it
  }
  return failed;
}

/* ---------- library ---------- */
function ensure() { fs.mkdirSync(soundsDir(), { recursive: true }); }
function loadLib() { ensure(); try { return JSON.parse(fs.readFileSync(libFile(), 'utf8')); } catch (e) { return null; } } // no library: an empty board (the 61 MB starter sound is not bundled)
function saveLib(data) {
  if (!data || typeof data !== 'object') throw new Error('Bad library');
  const txt = JSON.stringify(data); if (txt.length > 20e6) throw new Error('Library too large');
  ensure(); const tmp = libFile() + '.tmp'; fs.writeFileSync(tmp, txt); fs.renameSync(tmp, libFile()); return true;
}
function importFiles(paths) {
  ensure(); const out = [];
  for (const p of paths) {
    try {
      if (!isAudio(p)) continue;
      const ext = path.extname(p).slice(1).toLowerCase(), id = crypto.randomUUID(), file = `${id}.${ext}`;
      fs.copyFileSync(p, path.join(soundsDir(), file));
      out.push({ id, file, name: path.basename(p, path.extname(p)).replace(/[_]+/g, ' ') });
    } catch (e) { console.error('soundboard import failed', e); }
  }
  return out;
}
function importBytes(list) { // files dropped onto the board: the page sends their bytes, so no path is needed
  ensure(); const out = [];
  for (const it of Array.isArray(list) ? list.slice(0, 200) : []) {
    try {
      const name = str(it.name, 260); if (!isAudio(name) || !(it.data instanceof Uint8Array) || it.data.byteLength > 300e6) continue;
      const ext = path.extname(name).slice(1).toLowerCase(), id = crypto.randomUUID(), file = `${id}.${ext}`;
      fs.writeFileSync(path.join(soundsDir(), file), it.data);
      out.push({ id, file, name: path.basename(name, path.extname(name)).replace(/[_]+/g, ' ') });
    } catch (e) {}
  }
  return out;
}

/* ---------- drum kits (FL Studio packs) ---------- */
const walk = (dir, depth, cb) => { let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; } cb(dir, ents); if (depth <= 0) return; for (const e of ents) if (e.isDirectory()) walk(path.join(dir, e.name), depth - 1, cb); };
let flCache = null;
function flRoots() {
  if (flCache) return flCache;
  const roots = [], bases = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], 'D:/Program Files', 'D:/', 'E:/'].filter(Boolean).map(b => path.join(b, 'Image-Line'));
  bases.push(path.join(app.getPath('documents'), 'Image-Line'));
  const subs = [path.join('Data', 'Patches', 'Packs'), path.join('Presets', 'Packs'), path.join('Data', 'FL Studio', 'Presets', 'Packs')];
  for (const b of bases) {
    if (!fs.existsSync(b)) continue;
    let kids = []; try { kids = fs.readdirSync(b, { withFileTypes: true }).filter(d => d.isDirectory()); } catch (e) {}
    for (const k of kids) for (const sub of subs) { const p = path.join(b, k.name, sub); if (fs.existsSync(p) && !roots.includes(p)) roots.push(p); }
    for (const sub of [path.join('FL Studio', 'Presets', 'Packs'), path.join('Data', 'FL Studio', 'Presets', 'Packs')]) { const p = path.join(b, sub); if (fs.existsSync(p) && !roots.includes(p)) roots.push(p); }
  }
  return (flCache = roots);
}
function folderSlots(dir) {
  let files = [];
  walk(dir, 0, (d, ents) => { files = ents.filter(e => e.isFile() && isAudio(e.name)).map(e => path.join(d, e.name)); });
  if (!files.length) walk(dir, 3, (d, ents) => { for (const e of ents) if (e.isFile() && isAudio(e.name)) files.push(path.join(d, e.name)); });
  files.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return Array.from({ length: 16 }, (_, i) => (files[i] ? { path: files[i], name: path.basename(files[i], path.extname(files[i])) } : null));
}
const CATS = [['kick', /kick|(^|[\/_\- ])bd([\/_\- \d]|$)/], ['snare', /snare|snr/], ['clap', /clap/], ['chat', /(closed|chh|c[ _\-.]?hat)/], ['ohat', /(open|ohh|o[ _\-.]?hat)/], ['rim', /rim|snap|stick/], ['tom', /tom/], ['perc', /perc|conga|bongo|clave|block/], ['shaker', /shaker|tamb|egg/], ['bell', /cowbell|bell/], ['crash', /crash|cymbal|ride/], ['sub', /808|sub|bass/], ['fx', /fx|riser|impact|sweep|hit/], ['hat', /hat/]];
const LAYOUT = ['kick', 'kick', 'snare', 'clap', 'chat', 'ohat', 'rim', 'tom', 'perc', 'shaker', 'bell', 'crash', 'sub', 'tom', 'perc', 'fx'];

/* ---------- the standalone app's library: offered once, copied, never changed ---------- */
function oldLibInfo() {
  try { const lib = JSON.parse(fs.readFileSync(path.join(oldDir(), 'library.json'), 'utf8')); const presets = lib.presets || [{ sounds: lib.sounds || [] }]; return { found: true, presets: presets.length, sounds: presets.reduce((n, p) => n + (p.sounds || []).length, 0) }; } catch (e) { return { found: false }; }
}
function importOld() {
  const src = oldDir(); const lib = JSON.parse(fs.readFileSync(path.join(src, 'library.json'), 'utf8'));
  ensure();
  let copied = 0; try { for (const f of fs.readdirSync(path.join(src, 'sounds'))) { const to = path.join(soundsDir(), f); if (isAudio(f) && !fs.existsSync(to)) { fs.copyFileSync(path.join(src, 'sounds', f), to); copied++; } } } catch (e) {}
  const cur = loadLib();
  if (cur && Array.isArray(cur.presets) && cur.presets.some(p => (p.sounds || []).length)) { // keep what is already on the board: add the old presets next to it
    const add = (lib.presets || [{ id: crypto.randomUUID(), name: 'Imported', sounds: lib.sounds || [] }]).map(p => ({ ...p, id: crypto.randomUUID(), name: (p.name || 'Preset') + ' (imported)' }));
    saveLib({ ...cur, presets: [...cur.presets, ...add] });
  } else saveLib(lib);
  return { copied };
}

function register(getWin) {
  Object.defineProperty(state, 'win', { get: getWin });
  const h = (ch, fn) => ipcMain.handle('soundboard:' + ch, async (e, ...a) => { if (!state.on && ch !== 'enable') throw new Error('The soundboard plug-in is off'); return fn(...a); });
  h('enable', on => { state.on = !!on; if (!state.on) releaseKeys(); else ensure(); return { dir: dataDir(), old: state.on && !fs.existsSync(libFile()) ? oldLibInfo() : { found: false } }; });
  h('importOld', () => importOld());
  h('lib:load', () => loadLib());
  h('lib:save', d => saveLib(d));
  h('sounds:pick', async () => { const r = await dialog.showOpenDialog(state.win, { title: 'Add sounds to the soundboard', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Audio', extensions: AUDIO_EXT }] }); return r.canceled ? [] : importFiles(r.filePaths); });
  h('sounds:pickOne', async () => { const r = await dialog.showOpenDialog(state.win, { title: 'Pick the new audio for this button', properties: ['openFile'], filters: [{ name: 'Audio', extensions: AUDIO_EXT }] }); return r.canceled ? null : importFiles(r.filePaths)[0] || null; });
  h('sounds:importBytes', list => importBytes(list));
  h('sounds:read', f => { const b = fs.readFileSync(path.join(soundsDir(), soundName(f))); return new Uint8Array(b.buffer, b.byteOffset, b.byteLength); });
  h('sounds:copy', f => { const src = path.join(soundsDir(), soundName(f)), id = crypto.randomUUID(), nf = id + path.extname(src).toLowerCase(); fs.copyFileSync(src, path.join(soundsDir(), nf)); return { id, file: nf }; });
  h('sounds:delete', f => { try { fs.unlinkSync(path.join(soundsDir(), soundName(f))); } catch (e) {} return true; });
  h('sounds:openFolder', () => { ensure(); return shell.openPath(soundsDir()); });
  h('hotkeys:set', list => setKeys(list));
  h('hotkeys:pause', () => { releaseKeys(); return true; });
  h('kit:scan', () => {
    const roots = flRoots(), folders = [];
    for (const root of roots) walk(root, 5, (dir, ents) => { const n = ents.filter(e => e.isFile() && isAudio(e.name)).length; if (n && folders.length < 800) folders.push({ name: path.relative(root, dir) || path.basename(root), path: dir, count: n }); });
    folders.sort((a, b) => a.name.localeCompare(b.name)); return { roots, folders };
  });
  h('kit:folder', dir => { str(dir); if (!mayRead(dir)) throw new Error('That folder was not picked'); return { name: path.basename(dir), slots: folderSlots(dir) }; });
  h('kit:pickFolder', async () => { const r = await dialog.showOpenDialog(state.win, { title: 'Choose a folder of drum samples (e.g. an FL Studio pack)', properties: ['openDirectory'], defaultPath: flRoots()[0] }); if (r.canceled) return null; picked.add(r.filePaths[0]); return { name: path.basename(r.filePaths[0]), slots: folderSlots(r.filePaths[0]) }; });
  h('kit:pickFile', async () => { const r = await dialog.showOpenDialog(state.win, { title: 'Choose a sample for this pad', properties: ['openFile'], filters: [{ name: 'Audio', extensions: AUDIO_EXT }], defaultPath: flRoots()[0] }); if (r.canceled) return null; const p = r.filePaths[0]; picked.add(p); return { path: p, name: path.basename(p, path.extname(p)) }; });
  h('kit:auto', () => {
    const roots = flRoots(); if (!roots.length) return null;
    const buckets = {}; let total = 0;
    for (const root of roots) { const start = fs.existsSync(path.join(root, 'Drums')) ? path.join(root, 'Drums') : root; walk(start, 6, (dir, ents) => { for (const e of ents) { if (!e.isFile() || !isAudio(e.name) || total > 6000) continue; const full = path.join(dir, e.name), cat = CATS.find(([, re]) => re.test(full.toLowerCase())); if (cat) { (buckets[cat[0]] = buckets[cat[0]] || []).push(full); total++; } } }); }
    if (!total) return null;
    const used = new Set(), slots = LAYOUT.map(cat => { const pool = (buckets[cat] || []).concat(cat === 'chat' || cat === 'ohat' ? buckets.hat || [] : []).filter(f => !used.has(f)); if (!pool.length) return null; const f = pool[Math.floor(Math.random() * pool.length)]; used.add(f); return { path: f, name: path.basename(f, path.extname(f)) }; });
    return { name: 'FL Studio · random kit', slots };
  });
  h('kit:read', p => { str(p); if (!isAudio(p)) throw new Error('Not an audio file'); if (!mayRead(p)) throw new Error('That file was not picked'); const b = fs.readFileSync(p); return new Uint8Array(b.buffer, b.byteOffset, b.byteLength); });
  h('preset:export', async preset => {
    if (!preset || typeof preset.name !== 'string' || !Array.isArray(preset.sounds)) throw new Error('Bad preset');
    const r = await dialog.showSaveDialog(state.win, { title: 'Export preset', defaultPath: preset.name.replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.compasspreset', filters: [{ name: 'Compass preset', extensions: ['compasspreset'] }] });
    if (r.canceled) return false;
    const files = {}; for (const s of preset.sounds) { if (s && typeof s.file === 'string' && !files[s.file]) { try { files[s.file] = fs.readFileSync(path.join(soundsDir(), soundName(s.file))).toString('base64'); } catch (e) {} } }
    fs.writeFileSync(r.filePath, JSON.stringify({ format: 'compass-preset', version: 1, name: preset.name, sounds: preset.sounds, files })); // same format as the standalone app
    return true;
  });
  h('preset:import', async () => {
    const r = await dialog.showOpenDialog(state.win, { title: 'Import preset', properties: ['openFile'], filters: [{ name: 'Compass preset', extensions: ['compasspreset', 'json'] }] });
    if (r.canceled) return null;
    try {
      const data = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); if (data.format !== 'compass-preset') throw new Error('not a preset');
      ensure(); const map = {};
      for (const [old, b64] of Object.entries(data.files || {})) { if (!isAudio(old) || typeof b64 !== 'string') continue; const nf = crypto.randomUUID() + path.extname(old).toLowerCase(); fs.writeFileSync(path.join(soundsDir(), nf), Buffer.from(b64, 'base64')); map[old] = nf; }
      const sounds = (data.sounds || []).filter(s => s && map[s.file]).map(s => ({ ...s, id: crypto.randomUUID(), file: map[s.file] }));
      return { id: crypto.randomUUID(), name: String(data.name || 'Imported').slice(0, 80), sounds };
    } catch (e) { return { error: 'That file is not a Compass preset.' }; }
  });
  h('openExternal', url => { if (url === 'https://vb-audio.com/Cable/') shell.openExternal(url); return true; }); // the one link the plug-in opens
  app.on('will-quit', releaseKeys);
}
/* microphone: only the soundboard frame, only while the plug-in is on */
const micAllowed = (details, url) => state.on && /^compass-plugin:\/\/soundboard\/|\/plugins\/soundboard\/index\.html/.test(String((details && details.requestingUrl) || url || '')); // only the soundboard's own page

module.exports = { register, micAllowed, releaseKeys, _setKeys: setKeys, _state: state };
