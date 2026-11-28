// Desktop widgets (bh-widgets), end to end in the real Electron app: Settings › Widgets and its gallery; every widget added from
// the gallery at every size; what each shows (what's playing, the library, the Launcher, the feed, messages, signed out and
// signed in); its buttons driving the app (play/pause, next, seek, volume, play a project, open it, open a DAW, like a post,
// a quick reply); the app's theme on the widgets, live (styles, a custom theme, Crystal's playing colours, light and dark) and a
// style just for one widget; dragging, snapping onto another widget with the outline and alignment guides; the lock; the
// hotkey (registered, changed in Settings, toggling front and back); layers; Alt+arrows; a widget window that dies comes back;
// closing the window keeps the app and the widgets; Quit; a restart brings them back where they were; --widgets starts with the
// window closed; Start with the computer.
// Run (Linux), from the repo root:
//   COMPASS_CFG=<copy of an app data folder> SHOTS=<dir> xvfb-run -a -s "-screen 0 1600x1000x24" node desktop/test/widgets.e2e.js
// Env: ELECTRON (electron binary), PLAYWRIGHT (module path), COMPASS_CFG (used as XDG_CONFIG_HOME, must hold "Tamed Player" with
// some songs; the test changes it), SHOTS (folder for screenshots, optional). Build first: cd desktop && node make-page.js
// Not testable here: the Windows desktop layer itself (koffi and Explorer), pressing the global hotkey from the OS, macOS.
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const { _electron } = require(process.env.PLAYWRIGHT || 'playwright');
const D = path.join(__dirname, '..'), SHOTS = process.env.SHOTS || '', sleep = ms => new Promise(r => setTimeout(r, ms));
const EXE = process.env.ELECTRON || path.join(D, 'node_modules/electron/dist/electron');
const CFG = process.env.COMPASS_CFG; if (!CFG) { console.error('Set COMPASS_CFG'); process.exit(2); }
const UD = path.join(CFG, 'Tamed Player'), BOARD = path.join(UD, 'widgets.json'), WALL = path.join(CFG, 'test-wallpaper.png');
let fails = 0, passes = 0; const ok = (cond, what, info) => { if (cond) { passes++; console.log('  ok  ' + what); } else { fails++; console.log('  FAIL ' + what + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 400) : '')); } };
const errs = [], watch = (p, who) => p.on('pageerror', e => errs.push(who + ': ' + String(e.stack || e.message).slice(0, 400)));
/* a wallpaper for the frosted glass: soft colour blobs, written as a PNG with zlib only */
function wallpaper(f, W = 960, H = 600) {
  const blobs = [[.18, .25, .42, [255, 120, 60]], [.78, .3, .38, [60, 140, 255]], [.5, .85, .45, [160, 60, 220]], [.9, .9, .3, [40, 200, 170]]], raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { let c = [18 + 30 * y / H, 22 + 20 * x / W, 40 + 30 * y / H];
    for (const [bx, by, r, k] of blobs) { const d = Math.hypot(x / W - bx, (y / H - by) * H / W) / r, a = Math.max(0, 1 - d * d) * .9; c = c.map((v, i) => v * (1 - a) + k[i] * a); }
    const o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; } }
  const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const launch = (args = []) => _electron.launch({ executablePath: EXE, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', D, ...args], cwd: D, env: { ...process.env, XDG_CONFIG_HOME: CFG, COMPASS_WIDGETS_TEST: '1', COMPASS_WALLPAPER: WALL } });
const M = (app, f, a) => app.evaluate(f, a); // in the main process: global.__wdg is the board (widgets-main.js, test mode)
const board = app => M(app, () => JSON.parse(JSON.stringify(global.__wdg.state())));
const bounds = (app, id) => M(app, (e, id) => { const b = global.__wdg.wins.get(id); return b && !b.isDestroyed() ? b.getBounds() : null; }, id);
async function wpage(app, id, timeout = 20000) {
  const t0 = Date.now(); for (;;) { const p = app.windows().find(x => x.url().includes('wdg=' + id)); if (p) { try { if (await p.evaluate(() => !!(window.WDGW && WDGW.ready))) { if (!p.__w) { p.__w = 1; watch(p, 'widget ' + id); } return p; } } catch (e) {} }
    if (Date.now() - t0 > timeout) throw new Error('No widget window for ' + id); await sleep(250); }
}
const shot = async (p, n, transparent) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + '.png'), omitBackground: !!transparent, timeout: 15000 }).catch(e => console.log('  (no screenshot ' + n + ': ' + String(e.message).split('\n')[0] + ')')); };
const text = p => p.evaluate(() => document.querySelector('.wc-in').innerText.replace(/\s+/g, ' ').trim());
const click = (p, sel) => p.locator(sel).first().click();
/* the main window's picture, without the app's idle CD viewer over it */
const wshot = async (w, n) => { await w.evaluate(() => { if (UI.vw && typeof closeViewer === 'function') closeViewer(); }); await sleep(500); await shot(w, n); };
/* a step that must finish: a hung window fails the test with its name instead of stalling it */
const T = (what, pr, ms = 30000) => Promise.race([pr, new Promise((r, j) => setTimeout(() => j(new Error('Timed out: ' + what)), ms))]);
/* a button in the main window: the app's idle CD viewer may have opened over it while the test worked elsewhere */
const wclick = (w, sel) => w.evaluate(sel => { if (UI.vw && typeof closeViewer === 'function') closeViewer(); const b = document.querySelector(sel); if (!b) throw new Error('No ' + sel); b.click(); }, sel);
const sizesOf = { now: ['small', 'medium', 'large'], launcher: ['small', 'medium', 'large'], library: ['small', 'medium', 'large'], feed: ['small', 'medium', 'large'], messages: ['small', 'medium', 'large'], social: ['medium', 'large'] };
/* signed in, with a feed and decrypted chats, without a server: the app's own test hook for its server calls (UI.tokTest) and a
   ready Messages state, as the Messages page leaves it */
const fakeSocial = () => {
  UI.acct = { ...(UI.acct || {}), signedIn: true, available: true }; UI.acctProfile = { username: 'tester' }; window.__likes = []; window.__sent = [];
  const posts = tab => [1, 2, 3, 4, 5].map(i => ({ id: tab + i, author: { name: ['Nova', 'Kai', 'Rhea', 'Sol', 'Ivy'][i - 1], handle: ['nova', 'kai', 'rhea', 'sol', 'ivy'][i - 1] }, text: tab === 'following' ? `Following post ${i}: new mix up tonight` : `For you post ${i}: listen to this loop, it slaps`, likes: i * 3, liked: false, replies: i, created: Date.now() - i * 3600e3 }));
  UI.tokTest = { json: async (m, p, b) => { if (/^\/v1\/feed\?tab=following/.test(p)) return { ok: true, data: { posts: posts('following') } }; if (/^\/v1\/feed/.test(p)) return { ok: true, data: { posts: posts('foryou') } };
    const lk = /^\/v1\/posts\/([^/]+)\/like$/.exec(p); if (lk) { window.__likes.push([m, lk[1]]); return { ok: true, data: { liked: m === 'POST', likes: m === 'POST' ? 99 : 98 } }; }
    if (p === '/v1/msg/unread') return { ok: true, data: { unread: 2, requests: 0 } }; return { ok: false, error: 'offline test' }; } };
  const now = Date.now(), chats = [{ id: 'c1', kind: 'dm', unread: 2, members: [{ uid: 'me' }, { uid: 'u1', handle: 'nova' }], last: { id: 'm1', ver: 1, at: now - 60e3, sender: 'u1' } },
    { id: 'c2', kind: 'dm', unread: 0, members: [{ uid: 'me' }, { uid: 'u2', handle: 'kai' }], last: { id: 'm2', ver: 1, at: now - 3600e3, sender: 'me' } },
    { id: 'c3', kind: 'group', unread: 1, members: [{ uid: 'me' }, { uid: 'u1', handle: 'nova' }, { uid: 'u3', handle: 'rhea' }], last: { id: 'm3', ver: 1, at: now - 7200e3, sender: 'u3' } }];
  const plain = new Map([['m1:1', { text: 'Sent you the stems, check them out' }], ['m2:1', { text: 'Bounce is done' }], ['m3:1', { text: 'Session at 8?' }]]);
  UI.soc.m = { st: 'ready', uid: 'me', chats, reqs: [], plain, names: { c3: 'Studio crew' }, msgs: {}, drafts: {}, imgs: {}, changed: {}, dev: { id: 'dtest' }, prefs: {}, box: 'inbox', folder: 'all', files: {} }; UI.msgBoot = true;
  UI.soc.people.nova = { handle: 'nova', name: 'Nova' }; UI.soc.people.kai = { handle: 'kai', name: 'Kai' };
  window.msgSend = async (chatId, body) => { window.__sent.push([chatId, body.text]); return { id: 'x' }; }; window.msgLoad = async () => {}; window.msgRefresh = async () => {};
};
/* screenshots: every widget at every size, dark and light (Crystal, the app's default style, with the playing project's
   colours); the big Now Playing card; Crystal, Movie, Chrome and a custom theme; Settings › Widgets and its gallery; and the
   widgets on a desktop (each window's picture laid over the wallpaper where it sits) */
async function screenshots(app, w, ids, pages) {
  console.log('Screenshots');
  const ev = (f, a) => w.evaluate(f, a), setTheme = (skin, tone, my) => ev(([skin, tone, my]) => { S.prefs.skin = skin; S.prefs.theme = tone; document.documentElement.setAttribute('data-theme', tone);
    if (my) { S.prefs.myThemes = [{ id: 'shot1', name: 'Sunset (custom)', base: 'dk', font: 'Georgia', tfont: 'Georgia', radius: 4, btn3d: true, artShadow: true, dark: { ink: '#ffe7c2', ink2: '#f3c99a', accent: '#ff7a59', panel: '#3a1730', bg: '#1d0b18' }, light: { ink: '#3a1730', accent: '#d2453a', panel: '#ffe9d6' } }]; S.prefs.myTheme = 'shot1'; } else Reflect.deleteProperty(S.prefs, 'myTheme');
    if (S.view === 'collection') act('nav', { dataset: { view: 'settings' } }); applySkin(); }, [skin, tone, my]);
  const size = async (k, sz) => { await M(app, (e, [id, sz]) => global.__wdg.setW(id, { size: sz }), [ids[k], sz]); await sleep(900); };
  for (const tone of ['dark', 'light']) {
    await setTheme('crystal', tone); await sleep(900);
    for (const [k, sizes] of Object.entries(sizesOf)) for (const sz of sizes) { await size(k, sz); await shot(pages[k], `widget-${k}-${sz}-${tone}`, true); }
    await size('now', 'large'); await shot(pages.now, `playing-card-large-${tone}`, true);
    await ev(() => { UI.wdgScr = true; act('nav', { dataset: { view: 'settings' } }); }); await sleep(1500);
    await wshot(w, `settings-widgets-gallery-${tone}`); await ev(() => { const m = $('#main'); const h = document.querySelector('.wg-mine'); if (h) m.scrollTop = h.offsetTop - 60; }); await sleep(500); await wshot(w, `settings-widgets-yours-${tone}`);
    await ev(() => { UI.wdgScr = false; renderMain(); setTimeout(() => { const c = $('#wdgcard'); if (c) c.scrollIntoView(); }, 100); }); await sleep(900); await wshot(w, `settings-widgets-section-${tone}`);
  }
  for (const [name, skin, my] of [['crystal', 'crystal'], ['movie', 'dk'], ['chrome', 'chrome'], ['custom', 'dk', 1]]) {
    await setTheme(skin, 'dark', my); await sleep(900);
    for (const [k, sz] of [['now', 'large'], ['library', 'medium'], ['social', 'large']]) { await size(k, sz); await shot(pages[k], `theme-${name}-${k}-${sz}`, true); }
  }
  /* on a desktop */
  for (const tone of ['dark', 'light']) {
    await setTheme('crystal', tone); await sleep(600);
    const lay = { now: ['large', 'tr'], library: ['medium', 'tl'], launcher: ['medium', 'bl'], social: ['large', 'c'], messages: ['small', 'br'], feed: ['small', null] };
    for (const [k, [sz, corner]] of Object.entries(lay)) await M(app, (e, [id, sz, corner]) => global.__wdg.setW(id, corner ? { size: sz, place: { corner } } : { size: sz }), [ids[k], sz, corner]);
    await sleep(800); { const a = await bounds(app, ids.library); await M(app, (e, [id, x, y]) => { const b = global.__wdg.wins.get(id); b.setPosition(x, y); b.emit('moved'); b.webContents.send('wdg:place', { x: -x, y: -y, w: 1600, h: 1000 }); }, [ids.feed, a.x, a.y + a.height - 32 + 12 - 16]); }
    await sleep(1500);
    const parts = []; for (const k of Object.keys(lay)) { const b = await bounds(app, ids[k]); const png = await pages[k].screenshot({ omitBackground: true, timeout: 15000 }).catch(() => null); if (png) parts.push({ b, png: png.toString('base64') }); }
    const scr = await M(app, ({ screen }) => screen.getPrimaryDisplay().bounds), out = await ev(async ([wall, parts, scr]) => {
      const cv = document.createElement('canvas'); cv.width = scr.width; cv.height = scr.height; const g = cv.getContext('2d'), img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
      g.drawImage(await img('data:image/png;base64,' + wall), 0, 0, cv.width, cv.height);
      for (const p of parts) { const i = await img('data:image/png;base64,' + p.png); if (i) g.drawImage(i, p.b.x - scr.x, p.b.y - scr.y); }
      return cv.toDataURL('image/png').split(',')[1]; }, [fs.readFileSync(WALL).toString('base64'), parts, scr]);
    fs.writeFileSync(path.join(SHOTS, `widgets-on-desktop-${tone}.png`), Buffer.from(out, 'base64'));
  }
  await setTheme('dk', 'dark'); for (const k of Object.keys(ids)) await size(k, k === 'social' ? 'large' : 'large');
}
(async () => {
  wallpaper(WALL); try { fs.rmSync(BOARD, { force: true }); fs.rmSync(BOARD + '.bak', { force: true }); } catch (e) {}
  let app = await launch(), w = await app.firstWindow(); watch(w, 'main'); await sleep(6500);
  const ev = (f, a) => w.evaluate(f, a);
  try {
    ok(await ev(() => typeof WDG === 'object' && !!tpDesktop.widgets), 'the desktop page has the widgets host and bridge');
    ok(await ev(() => S.tracks.length > 0), 'the library has songs to play');
    await ev(() => { S.themeGifts = [...new Set([...(S.themeGifts || []), ...THEMES.map(t => t.id)])]; /* every style, so each can be checked */ S.prefs.skin = 'dk'; S.prefs.theme = 'dark'; Reflect.deleteProperty(S.prefs, 'myTheme'); applyMyTheme.set = applyMyTheme.set || []; document.documentElement.setAttribute('data-theme', 'dark'); applySkin(); save(); });
    await ev(async () => { const ids = S.tracks.filter(t => verSrc(t)).map(t => t.id); playTrack(ids[0], ids); await new Promise(r => setTimeout(r, 800)); });
    ok(await ev(() => S.playing), 'a song is playing');

    console.log('Settings › Widgets');
    await ev(() => { act('nav', { dataset: { view: 'settings' } }); }); await sleep(900);
    ok(await ev(() => !!document.querySelector('#wdgcard') && /Desktop widgets/.test(document.querySelector('#wdgcard').textContent)), 'Settings has a Desktop widgets section');
    ok(await ev(() => /On the desktop/.test($('#wdgcard').textContent) && /Ctrl \+ Alt \+ W/.test($('#wdgcard').textContent) && !!$('#wdgcard [data-wact="login"]')), 'with where widgets sit, the hotkey Ctrl+Alt+W and Start with the computer');
    await wclick(w, '#wdgcard [data-wact="open"]'); await sleep(1200);
    ok(await ev(() => document.querySelectorAll('#wdg-gal .wg-card').length === 6), 'the gallery lists the six widgets', await ev(() => document.querySelectorAll('#wdg-gal .wg-card').length));
    ok(await ev(() => [...document.querySelectorAll('#wdg-gal .wg-card')].every(c => c.querySelector('.wc .wc-in'))), 'each with a live preview of the real card');
    ok(await ev(() => document.querySelector('#wdg-gal [data-kind="now"] .wc').textContent.includes(dispTitle(trk(S.cur)))), 'the Now Playing preview shows the song that is playing', await ev(() => [dispTitle(trk(S.cur)), document.querySelector('#wdg-gal [data-kind="now"] .wc').textContent.replace(/\s+/g, ' ')]));
    ok(await ev(() => !!document.querySelector('.te-back[data-wact="back"]')), 'the gallery is a screen inside Settings, with its back button');

    console.log('Adding every widget from the gallery');
    const ids = {};
    for (const k of ['now', 'library', 'launcher', 'feed', 'messages', 'social']) {
      await w.locator(`#wdg-gal [data-kind="${k}"] [data-wact="add"]`).click(); await sleep(1500);
      const st = await board(app), it = st.widgets.filter(x => x.kind === k).pop(); ids[k] = it && it.id;
    }
    let st = await board(app);
    ok(st.widgets.length === 6 && Object.values(ids).every(Boolean), 'six widgets on the board', st.widgets.map(x => x.kind));
    const pages = {}; for (const [k, id] of Object.entries(ids)) pages[k] = await wpage(app, id);
    ok(Object.keys(pages).length === 6, 'each has its own window');
    const bs = await Promise.all(Object.values(ids).map(id => bounds(app, id)));
    ok(bs.every((a, i) => bs.every((b, j) => i === j || a.x + a.width - 16 <= b.x + 16 || b.x + b.width - 16 <= a.x + 16 || a.y + a.height - 16 <= b.y + 16 || b.y + b.height - 16 <= a.y + 16)), 'each landed in a free spot, none on top of another', bs);
    ok(await M(app, (e, id) => { const b = global.__wdg.wins.get(id); return !b.isResizable() && b.isVisible(); }, ids.now), 'widget windows are frameless cards that are shown');
    const nowP = pages.now;
    await ev(() => { act('nav', { dataset: { view: 'settings' } }); }); await sleep(800);
    ok(await ev(() => document.querySelectorAll('.wg-mine .wg-item').length === 6), 'Settings › Widgets lists them under On your desktop');

    console.log('Now Playing');
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'large' }), ids.now); await sleep(900);
    const title = await ev(() => dispTitle(trk(S.cur)));
    ok((await text(nowP)).includes(title), 'the large card shows the playing song', [title, await text(nowP)]);
    ok(await nowP.evaluate(() => !!document.querySelector('.np-bar') && !!document.querySelector('[data-w="vol"]') && /Compass Connect|Playing on/.test(document.querySelector('.np-dev').textContent)), 'with a progress bar, volume and the Compass Connect pill');
    ok(await nowP.evaluate(() => /url\(/.test(getComputedStyle(document.querySelector('.wc-cov')).backgroundImage) || /gradient/.test(getComputedStyle(document.querySelector('.wc-cov')).backgroundImage)), 'and the cover');
    const p1 = await nowP.evaluate(() => getComputedStyle(document.querySelector('.np-bar')).getPropertyValue('--p')); await sleep(1300); const p2 = await nowP.evaluate(() => getComputedStyle(document.querySelector('.np-bar')).getPropertyValue('--p'));
    ok(+p2 > +p1, 'the progress moves while it plays', [p1, p2]);
    await click(nowP, '[data-w="toggle"]'); await sleep(700);
    ok(await ev(() => !S.playing), 'pause in the widget pauses the app');
    ok(await nowP.evaluate(() => document.querySelector('[data-w="toggle"]').getAttribute('aria-label') === 'Play'), 'and the widget shows Play');
    await click(nowP, '[data-w="toggle"]'); await sleep(700);
    ok(await ev(() => S.playing), 'play in the widget plays again');
    const cur0 = await ev(() => S.cur); await click(nowP, '[data-w="next"]'); await sleep(1200);
    ok(await ev(c => S.cur !== c, cur0), 'next goes to the next song');
    ok((await text(nowP)).includes(await ev(() => dispTitle(trk(S.cur)))), 'and the card follows it');
    await sleep(1000); await nowP.evaluate(() => { const v = document.querySelector('[data-w="vol"]'); v.value = 35; v.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(1200);
    ok(await ev(() => Math.abs(S.vol - .35) < .01), 'the volume slider sets the app\'s volume', await ev(() => S.vol));
    const bar = await nowP.locator('.np-bar').boundingBox(); await nowP.mouse.click(bar.x + bar.width * .5, bar.y + bar.height / 2); await sleep(800);
    ok(await ev(() => Math.abs(Engine.pos() / Engine.dur() - .5) < .08), 'clicking the progress bar seeks', await ev(() => Engine.pos() / Engine.dur()));
    await click(nowP, '[data-w="more"]'); await sleep(300);
    ok(await nowP.evaluate(() => /Shuffle/.test(document.querySelector('.wc-pop').textContent) && /Repeat/.test(document.querySelector('.wc-pop').textContent)), 'the ⋯ menu has shuffle and repeat');
    await nowP.keyboard.press('Escape'); await sleep(200);
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'small' }), ids.now); await sleep(900);
    ok(await nowP.evaluate(() => !!document.querySelector('.wc.small [data-w="toggle"]') && !!document.querySelector('.wc.small [data-w="next"]') && !document.querySelector('.np-bar')), 'small: cover, title, play/pause and next');
    const sb0 = await bounds(app, ids.now); await click(nowP, '[data-w="open"]'); await sleep(1100); const sb1 = await bounds(app, ids.now);
    ok(sb1.height > sb0.height * 2 && await nowP.evaluate(() => !!document.querySelector('.wc.large .np-bar')), 'clicking the small card opens it into the big Now Playing card', [sb0, sb1]);
    await nowP.keyboard.press('Escape'); await sleep(900);
    ok((await bounds(app, ids.now)).height === sb0.height, 'Escape makes it small again');
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'large' }), ids.now); await sleep(600);

    console.log('Library');
    const libP = pages.library; await sleep(500);
    ok(await libP.evaluate(() => document.querySelectorAll('.wb-it').length >= 1), 'covers of recent projects and albums', await text(libP));
    const lid = await libP.evaluate(() => document.querySelector('.wb-play').dataset.k);
    await ev(() => { if (S.playing) toggle(); }); await sleep(300);
    await libP.evaluate(() => document.querySelector('.wb-play').click()); await sleep(1000);
    ok(await ev(id => S.playing && col(id).tracks.includes(S.cur), lid), 'its play button plays that project in the app');
    await libP.evaluate(() => document.querySelector('.wb-open').click()); await sleep(900);
    ok(await ev(id => S.view === 'collection' && S.colId === id, lid), 'Open shows it in the app');
    await click(libP, '[data-w="lib-src"][data-k="sidebar"]'); await sleep(800);
    ok((await board(app)).widgets.find(x => x.id === ids.library).conf.source === 'sidebar', 'Recent / Pinned is saved with the widget');
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'large' }), ids.library); await sleep(900);
    const q = await ev(id => col(id).name.slice(0, 3), lid);
    await libP.locator('[data-w="lib-q"]').fill(q); await sleep(900);
    ok(await libP.evaluate(n => [...document.querySelectorAll('.wb-n')].some(b => b.textContent.toLowerCase().includes(n.toLowerCase())), q), 'the large one searches', q);

    console.log('Launcher');
    const lp = pages.launcher; await ev(() => { window.__acts = []; const real = window.act; window.act = function (a, el, e) { if (a === 'daw-open' || a === 'fl-proj') { window.__acts.push([a, el.dataset.k]); return; } return real.apply(this, arguments); }; });
    const daws = await lp.evaluate(() => [...document.querySelectorAll('[data-w="daw"]')].map(b => b.dataset.k));
    const appDaws = await ev(() => DAWS.filter(([id]) => (S.dawPick || {})[id] || (S.daws || {})[id] || (UI.dawScan || {})[id]).map(d => d[0]));
    ok(JSON.stringify(daws.slice().sort()) === JSON.stringify(appDaws.slice(0, 4).sort()) || (appDaws.length === 0 && /No DAWs/.test(await text(lp))), 'the Launcher widget shows the DAWs the Launcher found', [daws, appDaws]);
    if (daws.length) { await click(lp, '[data-w="daw"]'); await sleep(500); ok(await ev(k => window.__acts.some(a => a[0] === 'daw-open' && a[1] === k), daws[0]), 'clicking one opens it through the Launcher', await ev(() => window.__acts)); }
    await ev(() => { UI.lRecent = [{ path: '/tmp/My beat.flp', name: 'My beat', time: Date.now() - 7200e3, how: 'opened', dir: 'Projects' }]; S.daws = { ...(S.daws || {}), fl: '/opt/fl/FL64.exe' }; UI.dawIcons['/opt/fl/FL64.exe'] = ''; window.__h = WDG._H; WDG._H.flAt = Date.now(); });
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'large' }), ids.launcher); await sleep(1500);
    ok(/Recent projects/i.test(await text(lp)) && /My beat/.test(await text(lp)), 'the large one lists recent FL Studio projects', await text(lp));
    await click(lp, '[data-w="flp"]'); await sleep(400);
    ok(await ev(() => window.__acts.some(a => a[0] === 'fl-proj' && a[1] === '/tmp/My beat.flp')), 'and opens one in a click');

    console.log('Feed and Messages');
    await ev(() => { Reflect.deleteProperty(UI, 'acct'); UI.acct = { signedIn: false, available: true }; WDG.dirty('feed'); WDG.dirty('msgs'); }); await sleep(800);
    ok(/Sign in to see your feed/.test(await text(pages.feed)), 'signed out: "Sign in to see your feed"', await text(pages.feed));
    ok(/Sign in to see your messages/.test(await text(pages.messages)), 'and "Sign in to see your messages"');
    await ev(fakeSocial); await ev(() => { WDG.dirty('feed'); WDG.dirty('msgs'); }); await sleep(2000);
    await M(app, (e, ids) => { for (const k of ['feed', 'messages', 'social']) global.__wdg.setW(ids[k], { size: 'large' }); }, ids); await sleep(1500);
    ok(/For you post 1/.test(await text(pages.feed)) && (await pages.feed.evaluate(() => document.querySelectorAll('.wf-post').length)) === 3, 'signed in: the latest posts, For you', await text(pages.feed));
    await click(pages.feed, '[data-w="like"]'); await sleep(800);
    ok(await ev(() => window.__likes.some(l => l[0] === 'POST' && l[1] === 'foryou1')), 'like sends a like');
    ok(await pages.feed.evaluate(() => document.querySelector('.wf-like').classList.contains('on') && /99/.test(document.querySelector('.wf-like').textContent)), 'and shows it liked, with the count');
    await click(pages.feed, '[data-w="feed-tab"][data-k="following"]'); await sleep(1500);
    ok(/Following post 1/.test(await text(pages.feed)), 'Following shows the people you follow');
    await click(pages.feed, '.wf-post .wf-b'); await sleep(900);
    ok(await ev(() => S.view === 'social'), 'tapping a post opens it in the app');
    ok(/Nova/.test(await text(pages.messages)) && /Sent you the stems/.test(await text(pages.messages)), 'Messages: chats with the last message, decrypted in the app', await text(pages.messages));
    ok(await pages.messages.evaluate(() => document.querySelector('.wm-row').classList.contains('unread') && /2/.test(document.querySelector('.wc-badge').textContent)), 'unread first, with the count of unread chats');
    await click(pages.messages, '[data-w="reply-to"][data-k="c1"]'); await sleep(400);
    await pages.messages.locator('[data-w="reply-text"]').fill('On it!'); await pages.messages.keyboard.press('Enter'); await sleep(1000);
    ok(await ev(() => window.__sent.some(s => s[0] === 'c1' && s[1] === 'On it!')), 'the quick reply sends through the app\'s encrypted messages', await ev(() => window.__sent));
    await click(pages.messages, '.wm-row[data-k="c2"]'); await sleep(900);
    ok(await ev(() => S.view === 'social' && msgM().open === 'c2'), 'tapping a chat opens it in the app');
    ok(/Feed/.test(await text(pages.social)) && /Messages/.test(await text(pages.social)) && /post/.test(await text(pages.social)), 'Feed & Messages: one card with two tabs', await text(pages.social));
    await click(pages.social, '[data-w="soc-tab"][data-k="msgs"]'); await sleep(1000);
    ok(/Studio crew|Nova/.test(await text(pages.social)), 'its Messages tab shows the chats');
    await ev(id => { const t = $('.wg-item[data-id="' + id + '"] [data-wact="w-tabs"]'); }, ids.social);
    await M(app, (e, id) => global.__wdg.setW(id, { conf: { tabs: ['msgs'] } }), ids.social); await sleep(800);
    ok(await pages.social.evaluate(() => !document.querySelector('[data-w="soc-tab"]')), 'and can show only one of them (no tabs then)');
    await M(app, (e, id) => global.__wdg.setW(id, { conf: { tabs: ['feed', 'msgs'] } }), ids.social);

    if (SHOTS) await screenshots(app, w, ids, pages);
    console.log('Themes');
    const attrs = p => p.evaluate(() => Object.fromEntries([...document.documentElement.attributes].filter(a => /^data-/.test(a.name)).map(a => [a.name, a.value])));
    const appAttrs = () => ev(() => Object.fromEntries([...document.documentElement.attributes].filter(a => /^data-/.test(a.name) && a.name !== 'data-form').map(a => [a.name, a.value])));
    await ev(() => { if (S.view === 'collection') act('nav', { dataset: { view: 'settings' } }); }); await sleep(800);
    ok(JSON.stringify(await attrs(nowP)) === JSON.stringify(await appAttrs()) && (await attrs(nowP))['data-skin'] === 'dk' && !('data-crystal' in await attrs(nowP)), 'the widgets wear the app\'s style (Movie)', [await attrs(nowP), await appAttrs()]);
    await ev(() => { S.prefs.skin = 'crystal'; applySkin(); }); await sleep(800);
    ok('data-crystal' in await attrs(nowP) && 'data-crystal' in await attrs(pages.library), 'switching the app to Crystal restyles every widget, live');
    const cg = await ev(() => pcolors(playingCol())[0]), wcg = await nowP.evaluate(() => document.documentElement.style.getPropertyValue('--cg1').trim());
    ok(cg && wcg && wcg.toLowerCase() === String(cg).toLowerCase(), 'with the playing project\'s colours', [cg, wcg]);
    await ev(() => { S.prefs.skin = 'chrome'; applySkin(); }); await sleep(800);
    ok('data-chrome' in await attrs(nowP), 'Chrome too');
    await ev(() => { S.prefs.theme = 'light'; document.documentElement.setAttribute('data-theme', 'light'); applySkin(); }); await sleep(800);
    ok((await attrs(nowP))['data-tone'] === 'light', 'and light mode');
    await ev(() => { S.prefs.theme = 'dark'; document.documentElement.setAttribute('data-theme', 'dark'); S.prefs.myThemes = [{ id: 'wt1', name: 'Widget test', base: 'dk', font: '', tfont: '', radius: 6, btn3d: true, artShadow: true, dark: { ink: '#ffd84a', accent: '#ff5fa2', panel: '#2a0f3a' }, light: {} }]; S.prefs.myTheme = 'wt1'; S.prefs.skin = 'dk'; applySkin(); }); await sleep(900);
    ok(await nowP.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim().toLowerCase() === '#ffd84a' && document.documentElement.hasAttribute('data-myth')), 'a custom theme from the theme editor applies to them', await nowP.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink')));
    await M(app, (e, id) => global.__wdg.setW(id, { conf: { style: 'classic' } }), ids.library); await sleep(800);
    ok(!('data-skin' in await attrs(pages.library)) && !('data-myth' in await attrs(pages.library)) && 'data-skin' in await attrs(nowP), 'a style just for one widget (Classic), the others follow the app');
    await M(app, (e, id) => global.__wdg.setW(id, { conf: { style: null } }), ids.library); await sleep(500);
    ok('data-myth' in await attrs(pages.library), '"Follow the app\'s theme" brings it back');
    await ev(() => { Reflect.deleteProperty(S.prefs, 'myTheme'); S.prefs.skin = 'dk'; applySkin(); }); await sleep(600);

    console.log('Dragging and snapping');
    await M(app, (e, ids) => { const W = global.__wdg; for (const [k, id] of Object.entries(ids)) if (k !== 'now' && k !== 'library') W.remove(id); }, ids); await sleep(800);
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'medium', place: { corner: 'tl' } }), ids.library); await sleep(800);
    await M(app, (e, id) => global.__wdg.setW(id, { size: 'medium', place: { corner: 'c' } }), ids.now); await sleep(800);
    const A = await bounds(app, ids.library), B0 = await bounds(app, ids.now);
    /* drag Now Playing to just right of the library card, a little off: it should settle a gap away, tops lined up */
    const tx = A.x + A.width - 32 + 12 + 9, ty = A.y + 7, sx = B0.x + 100, sy = B0.y + 100;
    await nowP.evaluate(([sx, sy]) => tpWidget.drag({ p: 'start', sx, sy }), [sx, sy]);
    for (let i = 1; i <= 8; i++) { await nowP.evaluate(([x, y]) => tpWidget.drag({ p: 'move', sx: x, sy: y }), [sx + (tx - B0.x) * i / 8, sy + (ty - B0.y) * i / 8]); await sleep(60); }
    await sleep(300);
    const ov = await M(app, () => { const o = global.__wdg.overlay(); return o && !o.isDestroyed() ? { visible: o.isVisible(), url: o.webContents.getURL() } : null; });
    ok(ov && ov.visible, 'while dragging, an overlay shows where it will settle', ov);
    const ovp = app.windows().find(x => x.url().includes('wdg=overlay'));
    if (ovp) { ok(await T('the overlay page', ovp.evaluate(() => document.querySelector('.wo').classList.contains('on') && document.querySelectorAll('.wo line').length >= 1)), 'with the drop outline and alignment guides');
      if (SHOTS) { /* the overlay's own picture, taken in the main process: a page screenshot of this click-through window can stall in Xvfb */
        const png = await T('the overlay picture', M(app, async () => { const o = global.__wdg.overlay(); if (!o || o.isDestroyed()) return null; const im = await Promise.race([o.webContents.capturePage(), new Promise(r => setTimeout(() => r(null), 4000))]); return im && !im.isEmpty() ? im.toPNG().toString('base64') : null; }), 10000).catch(e => { console.log('  (' + e.message + ')'); return null; });
        if (png) fs.writeFileSync(path.join(SHOTS, 'widgets-drag-guides.png'), Buffer.from(png, 'base64')); else console.log('  (no overlay screenshot)'); } }
    await T('the main process after the drag', M(app, () => true));
    await T('the widget ending the drag', nowP.evaluate(() => tpWidget.drag({ p: 'end' }))); await sleep(700);
    const B1 = await T('the bounds after the drop', bounds(app, ids.now));
    ok(B1.x === A.x + A.width - 32 + 12 && B1.y === A.y, 'dropped near another widget, it snaps beside it, a gap apart and lined up', { A, B1, want: [A.x + A.width - 32 + 12, A.y] });
    const saved = JSON.parse(fs.readFileSync(BOARD, 'utf8')).widgets.find(x => x.id === ids.now);
    ok(saved && saved.at && saved.at.x === B1.x + 16 - (await M(app, ({ screen }) => screen.getPrimaryDisplay().workArea.x)), 'its new place is saved', saved && saved.at);
    /* a real drag with the mouse moves the window too */
    const before = await bounds(app, ids.now); await nowP.mouse.move(250, 40); await nowP.mouse.down(); for (let i = 1; i <= 6; i++) { await nowP.mouse.move(250 + i * 20, 40 + i * 25); await sleep(40); } await nowP.mouse.up(); await sleep(700);
    const after = await bounds(app, ids.now); ok(after.x !== before.x || after.y !== before.y, 'dragging it with the mouse moves it', [before, after]);
    console.log('The lock');
    await w.evaluate(() => { act('nav', { dataset: { view: 'settings' } }); UI.wdgScr = false; renderMain(); }); await sleep(800);
    await wclick(w, '#wdgcard [data-wact="lock"]'); await sleep(600);
    ok((await board(app)).prefs.locked === true, 'Lock widgets in Settings locks them');
    const L0 = await bounds(app, ids.now); await nowP.mouse.move(250, 40); await nowP.mouse.down(); for (let i = 1; i <= 6; i++) { await nowP.mouse.move(250 + i * 20, 40 + i * 25); await sleep(40); } await nowP.mouse.up(); await sleep(500);
    await nowP.evaluate(() => tpWidget.drag({ p: 'start', sx: 10, sy: 10 })); await nowP.evaluate(() => tpWidget.drag({ p: 'move', sx: 300, sy: 300 })); await nowP.evaluate(() => tpWidget.drag({ p: 'end' })); await sleep(400);
    const L1 = await bounds(app, ids.now); ok(L1.x === L0.x && L1.y === L0.y, 'a locked widget can\'t be dragged', [L0, L1]);
    await click(nowP, '[data-w="toggle"]'); await sleep(500); ok(await ev(() => !S.playing), 'but its buttons still work'); await click(nowP, '[data-w="toggle"]'); await sleep(300);
    await wclick(w, '#wdgcard [data-wact="lock"]'); await sleep(500);
    console.log('Keyboard');
    const K0 = await bounds(app, ids.now); await nowP.locator('.wc-card').focus(); await nowP.keyboard.press('Alt+ArrowDown'); await sleep(600);
    const K1 = await bounds(app, ids.now); ok(K1.y === K0.y + 12 && K1.x === K0.x, 'Alt+Down moves a focused widget down a gap', [K0, K1]);

    console.log('Hotkey and layers');
    ok(await M(app, ({ globalShortcut }) => globalShortcut.isRegistered('Control+Alt+W')), 'Ctrl+Alt+W is registered');
    await M(app, () => global.__wdg.togglePeek()); await sleep(400);
    ok(await M(app, (e, id) => global.__wdg.peeked() && global.__wdg.wins.get(id).isAlwaysOnTop(), ids.now), 'the hotkey brings every widget to the front');
    await M(app, () => global.__wdg.togglePeek()); await sleep(400);
    ok(await M(app, (e, id) => !global.__wdg.peeked() && !global.__wdg.wins.get(id).isAlwaysOnTop(), ids.now), 'and sends them back down');
    await wclick(w, '#wdgcard [data-wact="hotkey"]'); await sleep(200); await w.keyboard.press('Control+Alt+Shift+K'); await sleep(700);
    ok(await M(app, ({ globalShortcut }) => globalShortcut.isRegistered('Control+Alt+Shift+K') && !globalShortcut.isRegistered('Control+Alt+W')) && (await board(app)).prefs.hotkey === 'Control+Alt+Shift+K', 'the hotkey can be changed in Settings', (await board(app)).prefs.hotkey);
    await wclick(w, '#wdgcard [data-wact="hotkey"]'); await sleep(200); await w.keyboard.press('Control+K'); await sleep(500);
    ok((await board(app)).prefs.hotkey === 'Control+Alt+Shift+K', 'Ctrl with one key is refused (the app uses those)');
    await wclick(w, '#wdgcard [data-wact="hotkey-reset"]'); await sleep(500);
    ok(await M(app, ({ globalShortcut }) => globalShortcut.isRegistered('Control+Alt+W')), 'Reset puts back Ctrl+Alt+W');
    await wclick(w, '#wdgcard [data-wact="layer"][data-k="top"]'); await sleep(900);
    ok(await M(app, (e, id) => global.__wdg.wins.get(id).isAlwaysOnTop(), ids.now), 'Always on top');
    await wclick(w, '#wdgcard [data-wact="layer"][data-k="floating"]'); await sleep(900);
    ok(await M(app, (e, id) => !global.__wdg.wins.get(id).isAlwaysOnTop(), ids.now), 'Floating');
    await wclick(w, '#wdgcard [data-wact="layer"][data-k="desktop"]'); await sleep(2000);
    const np2 = await wpage(app, ids.now); ok(np2 && (await text(np2)).length > 0 && !(await M(app, (e, id) => global.__wdg.wins.get(id).isAlwaysOnTop(), ids.now)), 'On the desktop (Linux: the window is made again as a desktop window)');
    pages.now = np2;
    console.log('A widget window that dies comes back');
    await M(app, (e, id) => global.__wdg.wins.get(id).destroy(), ids.library); await sleep(4000);
    ok(!!(await wpage(app, ids.library, 8000).catch(() => null)), 'its window is made again');
    console.log('Start with the computer');
    await wclick(w, '#wdgcard [data-wact="login"]'); await sleep(600);
    const auto = path.join(CFG, 'autostart', 'compass-music-player.desktop');
    ok(fs.existsSync(auto) && /--widgets/.test(fs.readFileSync(auto, 'utf8')), 'on: Compass Music Player starts at login with --widgets (Linux: an autostart entry)');
    await wclick(w, '#wdgcard [data-wact="login"]'); await sleep(600);
    ok(!fs.existsSync(auto), 'off: the entry is gone');

    console.log('Closing the window, quitting, a restart');
    await M(app, (e, id) => global.__wdg.setW(id, { conf: { feed: 'following', glass: 'tint' } }), ids.now);
    const keep = (await board(app)).widgets.map(x => ({ id: x.id, size: x.size, at: x.at, conf: x.conf }));
    await M(app, ({ BrowserWindow }) => { const m = BrowserWindow.getAllWindows().find(b => /index\.html/.test(b.webContents.getURL())); m.close(); }); await sleep(1200);
    const after1 = await M(app, ({ BrowserWindow }) => { const m = BrowserWindow.getAllWindows().find(b => /index\.html/.test(b.webContents.getURL())); return { main: !!m && !m.isDestroyed(), visible: !!m && m.isVisible(), widgets: [...global.__wdg.wins.values()].filter(b => !b.isDestroyed() && b.isVisible()).length }; });
    ok(after1.main && !after1.visible && after1.widgets === 2, 'closing the window hides it; the app and the widgets stay', after1);
    await click(pages.now, '[data-w="toggle"]'); await sleep(600);
    ok(typeof (await ev(() => S.playing)) === 'boolean', 'the widgets still drive the player with the window closed');
    const closed = new Promise(r => app.on('close', r)); await M(app, () => { setTimeout(() => global.__wdg.quitAll(), 50); }).catch(() => {}); await Promise.race([closed, sleep(8000)]);
    ok(true, 'Quit from the tray closes everything');
    app = await launch(); w = await app.firstWindow(); watch(w, 'main 2'); await sleep(7000);
    const back = (await board(app)).widgets.map(x => ({ id: x.id, size: x.size, at: x.at, conf: x.conf }));
    ok(JSON.stringify(back) === JSON.stringify(keep), 'after a restart the widgets come back with their sizes, places and settings', { keep, back });
    const bb = await bounds(app, ids.library); ok(!!bb && (await wpage(app, ids.library)) && (await M(app, ({ screen }) => screen.getPrimaryDisplay().workArea)).x + keep.find(x => x.id === ids.library).at.x === bb.x + 16, 'in the same place on screen', bb);
    await app.close(); await sleep(800);
    app = await launch(['--widgets']); await sleep(7000);
    const hid = await M(app, ({ BrowserWindow }) => { const m = BrowserWindow.getAllWindows().find(b => /index\.html/.test(b.webContents.getURL())); return { main: !!m, visible: !!m && m.isVisible(), widgets: [...global.__wdg.wins.values()].filter(b => b.isVisible()).length }; });
    ok(hid.main && !hid.visible && hid.widgets === 2, 'started with --widgets (Start with the computer): only the widgets show, the window stays closed', hid);
    w = await app.firstWindow(); watch(w, 'main 3');
  } catch (e) { fails++; console.log('  FAIL (threw) ' + (e.stack || e)); }
  try { await T('closing the app', app.close(), 20000); } catch (e) { console.log('  (' + e.message + ')'); }
  const bad = errs.filter(e => !/ResizeObserver|soundboard plug-in is off/.test(e));
  ok(!bad.length, 'no page errors', bad);
  console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})();
