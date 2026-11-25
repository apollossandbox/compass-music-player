'use strict';
/* Compass Soundboard inside Compass Music Player: the plug-in runs in its own frame and talks to Compass only through
   messages. Compass (the host) passes file, library, hotkey and dialog requests to its "soundboard:" handlers.
   This file gives app.js and hardware.js the same `dris` / `drisKit` objects the standalone app had. */
(() => {
  let seq = 0;
  const wait = new Map(), on = {};
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent) return;
    const m = e.data || {};
    if (m.ns !== 'sb') return;
    if (m.re != null) { const w = wait.get(m.re); if (w) { wait.delete(m.re); if (m.err) w[1](new Error(m.err)); else w[0](m.val); } return; }
    (on[m.ev] || []).forEach((f) => { try { f(m.data); } catch (err) { console.error(err); } });
  });
  const call = (fn, ...args) => new Promise((res, rej) => { const id = ++seq; wait.set(id, [res, rej]); window.parent.postMessage({ ns: 'sb', id, fn, args }, '*'); });
  const listen = (ev, f) => { (on[ev] = on[ev] || []).push(f); };
  window.sbHost = {
    call, on: listen,
    confirm: (title, text, yes) => call('ui:confirm', title, text, yes),
    ask: (title, value) => call('ui:ask', title, value),
    status: (msg) => window.parent.postMessage({ ns: 'sb', note: 'status', msg }, '*'),
  };
  const ipc = (ch) => (...a) => call('ipc', ch, ...a);
  window.dris = {
    loadLibrary: ipc('lib:load'), saveLibrary: ipc('lib:save'),
    pickSounds: ipc('sounds:pick'), pickOne: ipc('sounds:pickOne'),
    importFiles: async (files) => { // dropped files: send their bytes, no paths needed
      const list = [];
      for (const f of files) { try { list.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }); } catch (e) {} }
      return list.length ? call('ipc', 'sounds:importBytes', list) : [];
    },
    readSound: ipc('sounds:read'), copySound: ipc('sounds:copy'), deleteSound: ipc('sounds:delete'), openSoundsFolder: ipc('sounds:openFolder'),
    exportPreset: ipc('preset:export'), importPreset: ipc('preset:import'),
    setHotkeys: ipc('hotkeys:set'), pauseHotkeys: ipc('hotkeys:pause'),
    onHotkey: (cb) => listen('hotkey', cb),
    openCable: ipc('openExternal'),
  };
  window.drisKit = { scan: ipc('kit:scan'), folder: ipc('kit:folder'), pickFolder: ipc('kit:pickFolder'), pickFile: ipc('kit:pickFile'), auto: ipc('kit:auto'), read: ipc('kit:read') };

  /* Compass's theme: light or dark plus its colors and font, sent on start and whenever it changes */
  listen('theme', (t) => {
    const r = document.documentElement;
    r.dataset.theme = t.dark ? 'dark' : 'light';
    if (t.accent && /^(#[0-9a-f]{3,8}|rgba?\([\d., %]+\))$/i.test(t.accent)) r.style.setProperty('--accent', t.accent); // Compass's colors come from compass.css
  });
  listen('icons', (map) => { window.SB_ICONS = map || {}; document.querySelectorAll('[data-ico]').forEach((el) => { const s = window.SB_ICONS[el.dataset.ico]; if (s) el.insertAdjacentHTML('afterbegin', s); }); });
  /* Compass tells the plug-in which of its views is on screen: Dial Board and Drum Pad keys only work while it is */
  window.sbVisible = true;
  listen('visible', (v) => { window.sbVisible = !!v; try { if (v && window.hardware && (state.tab === 'dial' || state.tab === 'drum')) window.hardware.show(state.tab); } catch (e) {} }); // back on screen: the Dial Board starts drawing again
})();
