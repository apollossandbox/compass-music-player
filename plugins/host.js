'use strict';
/* Compass Music Player plug-in host. Loaded only when a plug-in is turned on (Settings › Plug-ins).
   Each plug-in runs in its own frame, so its styles, globals and key listeners can't reach Compass's page,
   and removing the frame takes everything it created with it. */
(() => {
  const plugins = window.CompassPlugins = window.CompassPlugins || {};

  plugins.soundboard = (() => {
    let frame = null, host = null, offHotkey = null, onMsg = null, done = null;
    const post = (m) => { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ ns: 'sb', ...m }, '*'); };
    const IPC_OK = /^(lib:(load|save)|sounds:(pick|pickOne|importBytes|read|copy|delete|openFolder)|hotkeys:(set|pause)|kit:(scan|folder|pickFolder|pickFile|auto|read)|preset:(export|import)|openExternal)$/;

    async function handle(m) {
      const reply = (val, err) => post({ re: m.id, val, err });
      try {
        if (m.fn === 'ipc') {
          const [ch, ...a] = m.args || [];
          if (!IPC_OK.test(ch)) throw new Error('Not allowed: ' + ch);
          const v = await host.ipc(ch, ...a);
          if (ch === 'preset:import' && v && v.error) { host.status(v.error); return reply(null); }
          return reply(v);
        }
        if (m.fn === 'ui:confirm') return reply(await host.confirm(...(m.args || [])));
        if (m.fn === 'ui:ask') return reply(await host.ask(...(m.args || [])));
        throw new Error('Unknown request');
      } catch (e) { reply(null, String((e && e.message) || e)); }
    }

    return {
      mount(container, h) {
        if (frame) return frame; // already running: never a second copy
        host = h;
        frame = document.createElement('iframe');
        frame.className = 'plug-frame';
        frame.title = 'Compass Soundboard';
        frame.setAttribute('allow', 'microphone; speaker-selection; autoplay');
        // its own private, secure address: a different site from Compass, so it can't reach the app's bridge, but it keeps audio devices and the mic
        frame.src = host.scheme ? 'compass-plugin://soundboard/index.html' : 'plugins/soundboard/index.html';
        onMsg = (e) => {
          if (!frame || e.source !== frame.contentWindow) return; // we go by which window sent it
          const m = e.data || {};
          if (m.ns !== 'sb') return;
          if (m.note === 'status') return host.status(String(m.msg || '').slice(0, 300));
          if (m.note === 'unmounted') { if (done) done(); return; }
          if (m.fn) handle(m);
        };
        window.addEventListener('message', onMsg);
        offHotkey = host.onHotkey((id) => post({ ev: 'hotkey', data: id }));
        frame.addEventListener('load', () => { post({ ev: 'theme', data: host.theme() }); post({ ev: 'icons', data: host.icons() }); post({ ev: 'visible', data: host.visible() }); });
        container.appendChild(frame);
        return frame;
      },
      theme() { if (frame) post({ ev: 'theme', data: host.theme() }); },
      visible(v) { if (frame) post({ ev: 'visible', data: !!v }); },
      async unmount() {
        if (!frame) return;
        await new Promise((res) => { done = res; post({ ev: 'unmount' }); setTimeout(res, 1500); }); // the plug-in stops its sounds, mic and keys
        done = null;
        try { await host.ipc('hotkeys:pause'); } catch (e) {} // and its keys are released even if it didn't answer
        window.removeEventListener('message', onMsg); onMsg = null;
        if (offHotkey) offHotkey(); offHotkey = null;
        frame.src = 'about:blank'; frame.remove(); frame = null; host = null;
      },
      running: () => !!frame,
    };
  })();
})();
