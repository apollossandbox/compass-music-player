// Social page end to end in the real Electron app (bh-social): two, then three, app windows signed in as different people,
// each with UI.tokTest.json forwarding to one local Miniflare worker (the real backend/token-server/src/index.js with D1 and R2;
// DEV_AUTH tokens dev:<uid>:<email>). Posts, likes, replies and profiles; encrypted DMs and a group with the real shared/e2e.js
// crypto in each app; PIN restore on a new computer; the server never sees the text; full canvas and Esc; screenshots at
// 1500x900 and 1100x700, dark and light.
// Run (Linux): xvfb-run -a -s "-screen 0 1600x1000x24" node desktop/test/social.e2e.js
// Env: COMPASS_CFG (an app data folder, used as XDG_CONFIG_HOME; copied for each window, never changed), SHOTS (folder for
// screenshots, optional), ELECTRON, PLAYWRIGHT. Build first: cd desktop && node make-page.js; cd backend/token-server && npm install.
const { _electron } = require(process.env.PLAYWRIGHT || 'playwright'); const fs = require('fs'), zlib = require('zlib'), path = require('path'), os = require('os');
const W = path.join(__dirname, '..'), WT = path.join(__dirname, '../..'), EXE = process.env.ELECTRON || path.join(W, 'node_modules/electron/dist/electron');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'compass-social-')), SHOTS = process.env.SHOTS || '';
if (!process.env.COMPASS_CFG) { console.error('Set COMPASS_CFG to an app data folder (it holds "Tamed Player")'); process.exit(2); }
const { Miniflare } = require(path.join(WT, 'backend/token-server/node_modules/miniflare'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (name, v, info) => { console.log((v ? 'PASS ' : 'FAIL ') + name + (!v && info !== undefined ? '  ' + JSON.stringify(info).slice(0, 500) : '')); if (!v) fails++; };

/* a real PNG, drawn by f(x, y) -> [r, g, b] */
function png(w, h, f) { const row = w * 3 + 1, raw = Buffer.alloc(row * h); for (let y = 0; y < h; y++) { raw[y * row] = 0; for (let x = 0; x < w; x++) { const c = f(x, y); raw.set(c, y * row + 1 + x * 3); } }
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([len, td, crc]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); }
const grad = (a, b) => (x, y, w = 1, h = 1) => a.map((v, i) => Math.round(v + (b[i] - v) * ((x + y) % 997) / 997));
const avatar = (c1, c2) => png(240, 240, (x, y) => { const d = Math.hypot(x - 120, y - 96); return d < 46 ? c2 : (y > 150 && Math.hypot(x - 120, y - 250) < 100) ? c2 : c1; });
const scene = (sky, sun, ground) => png(960, 600, (x, y) => y > 420 + 30 * Math.sin(x / 90) ? ground.map((v, i) => Math.round(v * (0.75 + 0.25 * (y - 400) / 200))) : Math.hypot(x - 690, y - 210) < 80 ? sun : sky.map((v, i) => Math.round(v + (255 - v) * y / 900)));
const dataUrl = b => 'data:image/png;base64,' + b.toString('base64');

(async () => {
  /* ---------- the server ---------- */
  const { privateKey } = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const TOKEN_KEY = JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey));
  const mf = new Miniflare({ modules: true, modulesRoot: path.resolve(WT), modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: WT + '/backend/token-server/src/index.js', compatibilityDate: '2024-11-01', host: '127.0.0.1', port: 0,
    d1Databases: ['DB'], r2Buckets: ['FILES'], bindings: { TOKEN_KEY, DEV_AUTH: '1', FIREBASE_PROJECT: 'compass-b7b11', ADMIN_EMAILS: 'admin@example.com' } });
  const base = String(await mf.ready).replace(/\/$/, ''), db = await mf.getD1Database('DB');
  for (const st of fs.readFileSync(WT + '/backend/token-server/schema.sql', 'utf8').replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(st).run();
  const call = async (as, p, { method, body, raw, type } = {}) => { const r = await fetch(base + p, { method: method || (body || raw ? 'POST' : 'GET'), headers: { authorization: 'Bearer dev:' + as, 'content-type': type || 'application/json' }, body: raw || (body ? JSON.stringify(body) : undefined) }); const j = await r.json().catch(() => ({})); return { s: r.status, j }; };
  const U = { alice: 'ua:alice@example.com', bob: 'ub:bob@example.com', cara: 'uc:cara@example.com', admin: 'a1:admin@example.com' };
  for (const [h, as, name, c1, c2] of [['alice', U.alice, 'Alice Moreno', [44, 92, 160], [235, 210, 180]], ['bob', U.bob, 'Bob Okafor', [150, 60, 40], [250, 220, 190]], ['cara', U.cara, 'Cara Lin', [40, 120, 90], [245, 230, 210]]]) {
    await call(as, '/v1/me/handle', { body: { handle: h } }); await call(as, '/v1/me/profile', { method: 'PUT', body: { name, bio: h === 'bob' ? 'Producer. Drums, 808s and late nights. Building beats in FL Studio.' : h === 'cara' ? 'Singer-songwriter.' : 'Listening to everything.' } });
    await call(as, '/v1/me/avatar', { body: { data: dataUrl(avatar(c1, c2)) } }); }
  await db.prepare("UPDATE profiles SET verified = 1 WHERE handle = 'bob'").run();
  await call(U.admin, '/v1/admin/release', { body: { id: 'movie', title: 'Movie', artist: 'sxteen ways', free: true, listed: true } });
  await call(U.admin, '/v1/admin/upload/movie/cover.png', { method: 'PUT', raw: png(400, 400, (x, y) => [180 - (y >> 2), 20 + (x >> 3), 40]), type: 'image/png' });
  for (const [a, b] of [['ua', 'ub'], ['ua', 'uc'], ['uc', 'ua']]) await db.prepare("INSERT INTO follows (follower, followee, at, state) VALUES (?, ?, ?, 'ok')").bind(a, b, Date.now()).run();
  const t0 = Date.now();
  const pb = await call(U.bob, '/v1/posts', { body: { text: 'New beat tape is almost done. Mixing the last two tracks this weekend. Which cover do you like more?', media: [{ data: dataUrl(scene([30, 60, 120], [255, 200, 80], [20, 40, 30])) }, { data: dataUrl(scene([120, 40, 90], [255, 240, 200], [40, 20, 40])) }] } });
  const pc = await call(U.cara, '/v1/posts', { body: { text: 'This album has been on repeat all week. @bob you need to hear track 4.', release: 'movie' } });
  await call(U.cara, '/v1/posts', { body: { text: 'Studio day!', media: [{ data: dataUrl(scene([200, 120, 60], [255, 250, 220], [60, 40, 30])) }] } });
  await call(U.bob, '/v1/posts/' + pb.j.post.id + '/like', { body: {} }); await call(U.cara, '/v1/posts/' + pb.j.post.id + '/like', { body: {} });
  await call(U.cara, '/v1/posts', { body: { text: 'The second one!', reply_to: pb.j.post.id } });
  await db.prepare('UPDATE posts SET created = created - ? WHERE id = ?').bind(3 * 3600e3, pb.j.post.id).run();
  ok('server: seeded', pb.s === 200 && pc.s === 200, [pb.j, pc.j]);

  /* ---------- app windows ---------- */
  const apps = [];
  async function open(who, cfgName) {
    const CFG = path.join(TMP, cfgName); fs.rmSync(CFG, { recursive: true, force: true }); fs.cpSync(process.env.COMPASS_CFG, CFG, { recursive: true }); for (const d of fs.readdirSync(CFG)) fs.rmSync(CFG + '/' + d + '/live', { recursive: true, force: true });
    const app = await _electron.launch({ executablePath: EXE, args: ['--no-sandbox', W], cwd: W, env: { ...process.env, XDG_CONFIG_HOME: CFG } });
    const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(e.message)); w.on('requestfailed', r => { if (/^file:/.test(r.url())) errs.push('failed: ' + r.url().slice(-90)); }); w.on('response', r => { if ((r.status() >= 400 && !/\/v1\/(msg|u|posts|feed|me)\b/.test(r.url())) || r.status() >= 500) errs.push(r.status() + ': ' + r.request().method() + ' ' + r.url().slice(-90)); }); /* a server error (500) always counts, with its address */ w.on('console', m => { if (m.type() === 'error' && !/ERR_UPLOAD_FILE_CHANGED|ERR_FAILED|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION/.test(m.text())) errs.push('console: ' + m.text()); });
    await w.setViewportSize({ width: 1500, height: 900 }); await sleep(6000);
    const [uid, email] = U[who].split(':');
    await w.evaluate(async ([base, uid, email, name]) => {
      UI.socApi = base;
      UI.tokTest = { json: async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { authorization: 'Bearer dev:' + uid + ':' + email, 'content-type': 'application/json' }, body: b == null ? undefined : typeof b === 'string' ? b : JSON.stringify(b) }); const j = await r.json().catch(() => ({})); return r.ok ? { ok: true, data: j } : { ok: false, error: j.error || 'HTTP ' + r.status }; } };
      UI.acct = { available: true, signedIn: true, uid, name, email }; UI.acctProfile = null; await profSync(); acctChip();
      UI.srv = null; /* the Store list comes from the real server; leave it */
    }, [base, uid, email, who]);
    const o = { app, w, errs, who, CFG }; apps.push(o); return o;
  }
  const go = (o, v) => o.w.evaluate(v => act('nav', { dataset: { view: v } }), v);
  const until = async (o, fn, arg, ms = 20000) => { try { await o.w.waitForFunction(fn, arg, { timeout: ms, polling: 250 }); return true; } catch (e) { return false; } };
  const shot = (o, name) => SHOTS ? (fs.mkdirSync(SHOTS, { recursive: true }), o.w.screenshot({ path: path.join(SHOTS, name + '.png') })) : null;

  const A = await open('alice', 'cfg-a');
  /* sidebar: Social sits right above the Music Store, shown by default */
  const nav = await A.w.evaluate(() => [...document.querySelectorAll('#side .navbtn')].map(b => b.dataset.view));
  ok('sidebar: Social is right above the Music Store', nav.indexOf('social') >= 0 && nav.indexOf('social') === nav.indexOf('store') - 1, nav);
  ok('sidebar: its icon is drawn', await A.w.evaluate(() => !!document.querySelector('#side .navbtn[data-view="social"] svg path[d]')));
  await go(A, 'social');
  ok('page: no back-to-Library button (it is a page)', await A.w.evaluate(() => !document.querySelector('#main .fl-back, #main [data-act="nav"][data-view="library"]')));
  ok('feed: posts from people alice follows', await until(A, () => document.querySelectorAll('#soc-fb .po[data-post]').length >= 3));
  const feed = await A.w.evaluate(() => ({ names: [...document.querySelectorAll('#soc-fb .po-name')].map(e => e.textContent), seal: !!document.querySelector('#soc-fb .po-seal svg'), imgs: document.querySelectorAll('#soc-fb .po-media img').length, rel: (document.querySelector('#soc-fb .po-rel b') || {}).textContent, likes: (document.querySelector('#soc-fb .po-act.like span') || {}).textContent }));
  ok('feed: names, verified seal, pictures and the album card show', feed.names.includes('Bob Okafor') && feed.names.includes('Cara Lin') && feed.seal && feed.imgs >= 3 && feed.rel === 'Movie', feed);
  await A.w.evaluate(() => { const s = document.querySelector('#soc-fs'); s.scrollTop = s.scrollHeight; }); await sleep(800); await A.w.evaluate(() => { document.querySelector('#soc-fs').scrollTop = 0; });
  ok('feed: pictures load from the server', await until(A, () => [...document.querySelectorAll('#soc-fb .po-media img, #soc-fb .po-rel img')].every(i => i.complete && i.naturalWidth > 0)), await A.w.evaluate(() => [...document.querySelectorAll('#soc-fb .po-media img, #soc-fb .po-rel img')].map(i => [i.src.slice(-40), i.complete, i.naturalWidth])));
  /* post with a picture through the composer */
  await A.w.click('#soc-text'); await A.w.keyboard.type('First post from the desktop app! Listening to @bob all day.');
  const pic = path.join(TMP, 'pick.png'); fs.writeFileSync(pic, scene([20, 90, 140], [255, 230, 120], [30, 60, 40]));
  const [fc] = await Promise.all([A.w.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), A.w.click('[data-act="soc-addpic"]')]);
  ok('composer: the picture button opens a file dialog', !!fc); if (fc) await fc.setFiles(pic);
  ok('composer: the picture shows before posting', await until(A, () => document.querySelectorAll('#soc-fb .sc-pic').length === 1));
  await A.w.evaluate(() => act('soc-relpick', { dataset: { k: 'movie' } })); ok('composer: an album can be attached', await until(A, () => !!document.querySelector('#soc-fb .sc-rel')));
  await A.w.click('[data-act="soc-post"]');
  ok('post: it appears at the top of the feed', await until(A, () => { const p = document.querySelector('#soc-fb .po[data-post]'); return p && /First post from the desktop/.test(p.textContent) && p.querySelectorAll('.po-media img').length === 1 && !!p.querySelector('.po-rel'); }));
  const srvPost = (await db.prepare("SELECT * FROM posts WHERE uid = 'ua'").first());
  ok('post: saved on the server with its picture and album', srvPost && /First post/.test(srvPost.text) && JSON.parse(srvPost.media).length === 1 && srvPost.release === 'movie', srvPost);
  ok('post: an @mention is a link to the profile', await A.w.evaluate(() => !!document.querySelector('#soc-fb .po .po-at[data-k="bob"]')));
  /* like */
  const bobPost = pb.j.post.id;
  await A.w.click(`#soc-fb .po[data-post="${bobPost}"] .po-act.like`);
  ok('like: the heart fills and the count goes up', await until(A, id => { const b = document.querySelector(`#soc-fb .po[data-post="${id}"] .po-act.like`); return b && b.classList.contains('on') && b.textContent.trim() === '3'; }, bobPost));
  ok('like: saved on the server', await (async () => { await sleep(500); return !!(await db.prepare("SELECT 1 FROM post_likes WHERE uid = 'ua' AND post = ?").bind(bobPost).first()); })());
  /* thread and reply */
  await A.w.click(`#soc-fb .po[data-post="${bobPost}"] .po-text`);
  ok('thread: clicking a post opens it with its replies and a Back button', await until(A, () => !!document.querySelector('#soc-fb .po.big') && document.querySelectorAll('#soc-fb .po:not(.big)').length >= 1 && !!document.querySelector('#soc-fh [data-act="soc-back"]')));
  await A.w.click('#soc-rtext'); await A.w.keyboard.type('Love the first cover.'); await A.w.click('[data-act="soc-post"][data-reply="1"]');
  ok('reply: it shows under the post', await until(A, () => [...document.querySelectorAll('#soc-fb .po:not(.big) .po-text')].some(e => /Love the first cover/.test(e.textContent))));
  ok('reply: the post counts it', await A.w.evaluate(() => document.querySelector('#soc-fb .po.big [data-act="soc-reply"] span').textContent === '2'));
  await shot(A, 'thread-1500');
  await A.w.click('#soc-fh [data-act="soc-back"]'); ok('back: the feed again', await until(A, () => !!document.querySelector('#soc-text')));
  /* profile */
  await A.w.click(`#soc-fb .po[data-post="${bobPost}"] .po-name`);
  ok('profile: clicking a name opens their profile window (header, follow button)', await until(A, () => { const b = document.querySelector('#modal .pf'); return b && /Bob Okafor/.test(b.textContent) && /@bob/.test(b.textContent) && /Following/.test(b.textContent); }));
  await shot(A, 'profile-1500');
  await A.w.evaluate(() => closeModal());

  /* ---------- messages: set up, DM, request, pictures, group, history on a new computer ---------- */
  ok('messages: asks to turn on encrypted messages', await until(A, () => !!document.querySelector('#msg-pin2')));
  await A.w.fill('#msg-pin', '1234'); await A.w.fill('#msg-pin2', '9999'); await A.w.click('[data-act="msg-setup"]');
  ok('messages: PINs that differ are refused', await until(A, () => /don.t match/.test((document.querySelector('#soc-mb .soc-err') || {}).textContent || '')));
  await A.w.fill('#msg-pin', '1234'); await A.w.fill('#msg-pin2', '1234'); await A.w.click('[data-act="msg-setup"]');
  ok('messages: set up (identity, device, PIN backup)', await until(A, () => !!document.querySelector('#soc-ml .sm-tabs'), null, 40000));
  const idA = await db.prepare("SELECT * FROM msg_identities WHERE uid = 'ua'").first(), devA = (await db.prepare("SELECT * FROM devices WHERE uid = 'ua'").all()).results, bkA = await db.prepare("SELECT * FROM key_backups WHERE uid = 'ua'").first();
  ok('messages: the server has the public keys, one device and a PIN backup', !!idA && devA.length === 1 && !!bkA && !/"d"/.test(idA.ecdh_pub + idA.sign_pub + devA[0].ecdh_pub), { devs: devA.length });
  ok('messages: the keys are kept in this computer\'s IndexedDB, private keys not extractable', await A.w.evaluate(async () => { const k = await MSGDB.get('keys:ua'); return !!k && k.device.ecdh.privateKey instanceof CryptoKey && k.device.ecdh.privateKey.extractable === false && k.identity.id === '@ua'; }));

  const B = await open('bob', 'cfg-b'); await go(B, 'social');
  ok('bob: feed loads in his own window', await until(B, () => document.querySelectorAll('#soc-fb .po[data-post]').length >= 1));
  await B.w.fill('#msg-pin', '5678'); await B.w.fill('#msg-pin2', '5678'); await B.w.click('[data-act="msg-setup"]');
  ok('bob: messages set up', await until(B, () => !!document.querySelector('#soc-ml .sm-tabs'), null, 40000));

  await A.w.click('#soc-mh [data-act="msg-new"]'); await A.w.fill('#msg-to', 'bob'); await A.w.press('#msg-to', 'Enter');
  ok('alice: a new chat with @bob opens', await until(A, () => !!document.querySelector('#soc-mtext') && /Bob/.test((document.querySelector('#soc-mch') || {}).textContent || '')));
  await A.w.click('#soc-mtext'); await A.w.keyboard.type('Hey Bob! The beat tape sounds amazing. Secret word: pineapple-71'); await A.w.keyboard.press('Enter');
  ok('alice: her message shows as sent', await until(A, () => [...document.querySelectorAll('#soc-mcb .mb.me:not(.pend) .mb-t')].some(e => /pineapple-71/.test(e.textContent))));
  const [fc2] = await Promise.all([A.w.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), A.w.click('[data-act="msg-pic"]')]); if (fc2) await fc2.setFiles(pic);
  ok('alice: a picture waits in the composer', await until(A, () => !!document.querySelector('#soc-mpic .mc-chip')));
  await A.w.click('#soc-mtext'); await A.w.keyboard.type('Cover idea'); await A.w.click('[data-act="msg-send"]');
  ok('alice: the picture is sent (encrypted attachment)', await until(A, () => !!document.querySelector('#soc-mcb .mb.me:not(.pend) .mb-img img')));
  /* the server holds only ciphertext */
  const rows = (await db.prepare('SELECT ciphertext FROM messages').all()).results.map(r => r.ciphertext || '').join(' '), blobs = (await db.prepare('SELECT key FROM msg_blobs').all()).results;
  const R2 = await mf.getR2Bucket('FILES'); let blobText = ''; for (const b of blobs) blobText += Buffer.from(await (await R2.get(b.key)).arrayBuffer()).toString('latin1');
  ok('server: no plaintext in messages (not even base64)', rows.length > 100 && !/pineapple/i.test(rows) && !rows.includes(Buffer.from('pineapple').toString('base64').slice(0, 10)) && !/Cover idea/.test(rows));
  ok('server: the picture is stored encrypted (no PNG/WebP header)', blobs.length === 1 && !/PNG|WEBP|RIFF/.test(blobText.slice(0, 64)), blobs.length);
  /* bob: a request (he doesn't follow alice) */
  ok('bob: the chat lands in Requests', await until(B, () => /Requests\s*1/.test((document.querySelector('#soc-ml .sm-tabs') || {}).textContent || ''), null, 20000));
  ok('bob: the sidebar shows a count on Social', await until(B, () => (document.querySelector('#side .navbtn[data-view="social"] em') || {}).textContent === '1'));
  await B.w.click('#soc-ml [data-act="msg-box"][data-k="requests"]');
  ok('bob: the request preview is decrypted on his computer', await until(B, () => /You: |Cover idea|pineapple/.test((document.querySelector('#soc-ml .sm-row') || {}).textContent || '')));
  await B.w.click('#soc-ml .sm-row');
  ok('bob: the request shows Accept, Delete, Block', await until(B, () => !!document.querySelector('[data-act="msg-accept"]') && !!document.querySelector('[data-act="msg-block"]')));
  ok('bob: alice\'s text decrypts for bob', await until(B, () => [...document.querySelectorAll('#soc-mcb .mb:not(.me) .mb-t')].some(e => /pineapple-71/.test(e.textContent))));
  ok('bob: alice\'s picture decrypts for bob', await until(B, () => { const i = document.querySelector('#soc-mcb .mb:not(.me) .mb-img img'); return i && i.complete && i.naturalWidth > 100; }));
  await B.w.click('[data-act="msg-accept"]');
  ok('bob: accepted, the chat moves to Chats', await until(B, () => !document.querySelector('[data-act="msg-accept"]') && !!document.querySelector('#soc-mtext')));
  ok('alice: her last message shows Seen once bob has read it', await until(A, () => /Seen/.test((document.querySelector('#soc-mcb') || {}).textContent || ''), null, 20000));
  await B.w.evaluate(() => { const M = msgM(); if (!M.open) { const c = M.chats[0]; if (c) msgOpenChat(c.id); } });
  await until(B, () => !!document.querySelector('#soc-mtext'));
  await B.w.click('#soc-mtext'); await B.w.keyboard.type('Thanks Alice! Sending you the stems tonight.'); await B.w.keyboard.press('Enter');
  ok('alice: bob\'s reply arrives by polling and decrypts', await until(A, () => [...document.querySelectorAll('#soc-mcb .mb:not(.me) .mb-t')].some(e => /stems tonight/.test(e.textContent)), null, 20000));
  await shot(A, 'conv-1500'); await shot(B, 'conv-bob-1500');

  /* a group: alice, bob and cara (cara sets up messages from the server side with the same crypto library) */
  await A.w.click('#soc-mh [data-act="msg-new"]'); await A.w.evaluate(() => act('msg-new', { dataset: { k: 'group' } }));
  await A.w.fill('#msg-gname', 'Beat tape crew'); await A.w.fill('#msg-to', '@bob'); await A.w.click('[data-act="msg-mkgroup"]');
  ok('group: made and opened, named for everyone (encrypted meta message)', await until(A, () => /Beat tape crew/.test((document.querySelector('#soc-mch') || {}).textContent || '')));
  await A.w.click('#soc-mtext'); await A.w.keyboard.type('Group chat for the release plan'); await A.w.keyboard.press('Enter');
  ok('group: bob sees it under its name in Requests and can read it', await (async () => { await B.w.evaluate(() => act('msg-box', { dataset: { k: 'requests' } })); const seen = await until(B, () => /Beat tape crew/.test((document.querySelector('#soc-ml') || {}).textContent || ''), null, 20000); if (!seen) return false; await B.w.evaluate(() => { const M = msgM(), c = M.reqs.find(x => x.kind === 'group'); msgOpenChat(c.id); }); return until(B, () => [...document.querySelectorAll('#soc-mcb .mb-t')].some(e => /release plan/.test(e.textContent))); })());

  /* full canvas and Esc */
  await A.w.click('#soc-mh [data-act="soc-full"]');
  ok('full canvas: messages fill the page, the sidebar stays', await A.w.evaluate(() => document.querySelector('.soc').dataset.full === 'msg' && getComputedStyle(document.querySelector('.soc-feed')).display === 'none' && document.querySelector('.soc-msg').getBoundingClientRect().width > 900 && document.querySelector('#side').getBoundingClientRect().width > 100));
  ok('full canvas: chat list and conversation side by side', await A.w.evaluate(() => getComputedStyle(document.querySelector('#soc-ml')).display !== 'none' && getComputedStyle(document.querySelector('#soc-mc')).display !== 'none'));
  await A.w.evaluate(() => act('nav', { dataset: { view: 'library' } })); await sleep(400); await go(A, 'social'); await sleep(600);
  ok('full canvas: remembered when you come back', await A.w.evaluate(() => S.socFull === 'msg' && document.querySelector('.soc').dataset.full === 'msg'));
  await A.w.keyboard.press('Escape'); await sleep(300);
  ok('Esc: back to both columns', await A.w.evaluate(() => !S.socFull && document.querySelector('.soc').dataset.full === '' && getComputedStyle(document.querySelector('.soc-feed')).display !== 'none'));
  await A.w.click('#soc-fh [data-act="soc-full"]');
  ok('full canvas: the feed can fill the page too', await A.w.evaluate(() => document.querySelector('.soc').dataset.full === 'feed' && getComputedStyle(document.querySelector('.soc-msg')).display === 'none'));
  await A.w.click('#soc-fh [data-act="soc-full"]'); ok('its button brings back the split', await A.w.evaluate(() => !S.socFull));

  /* infinite scroll: 30 more posts from bob */
  { const st = []; for (let i = 0; i < 30; i++) st.push(db.prepare('INSERT INTO posts (id, uid, text, created) VALUES (?, ?, ?, ?)').bind('scroll' + String(i).padStart(10, '0'), 'ub', 'Older post number ' + i, t0 - 86400e3 * (i + 2))); await db.batch(st); }
  await A.w.evaluate(() => act('soc-reload', { dataset: {} })); await until(A, () => document.querySelectorAll('#soc-fb .po[data-post]').length === 20);
  await A.w.evaluate(() => { const s = document.querySelector('#soc-fs'); s.scrollTop = s.scrollHeight; });
  ok('feed: scrolling down loads the next page', await until(A, () => document.querySelectorAll('#soc-fb .po[data-post]').length >= 34));
  await A.w.evaluate(() => { document.querySelector('#soc-fs').scrollTop = 0; });

  /* history on a new computer: alice's PIN */
  const A2 = await open('alice', 'cfg-a2'); await go(A2, 'social');
  ok('new computer: asks for the messages PIN', await until(A2, () => !!document.querySelector('#msg-pin') && !document.querySelector('#msg-pin2'), null, 30000));
  await A2.w.fill('#msg-pin', '0000'); await A2.w.click('[data-act="msg-unlock"]');
  ok('new computer: a wrong PIN says how many tries are left', await until(A2, () => /9 tries left/.test((document.querySelector('#soc-mb') || {}).textContent || ''), null, 30000));
  await A2.w.fill('#msg-pin', '1234'); await A2.w.click('[data-act="msg-unlock"]');
  ok('new computer: the right PIN unlocks', await until(A2, () => !!document.querySelector('#soc-ml .sm-tabs'), null, 40000));
  ok('new computer: two devices for alice now', (await db.prepare("SELECT COUNT(*) n FROM devices WHERE uid = 'ua' AND revoked IS NULL").first()).n === 2);
  await A2.w.evaluate(() => { const M = msgM(), c = M.chats.find(x => x.kind === 'dm'); msgOpenChat(c.id); });
  ok('new computer: old messages decrypt with the restored identity', await until(A2, () => [...document.querySelectorAll('#soc-mcb .mb-t')].some(e => /pineapple-71/.test(e.textContent)) && [...document.querySelectorAll('#soc-mcb .mb-t')].some(e => /stems tonight/.test(e.textContent)), null, 20000));
  ok('new computer: old pictures decrypt too', await until(A2, () => { const i = document.querySelector('#soc-mcb .mb-img img'); return i && i.complete && i.naturalWidth > 100; }));
  await A2.w.click('#soc-mtext'); await A2.w.keyboard.type('Sent from my other computer'); await A2.w.keyboard.press('Enter');
  ok('bob reads a message from alice\'s new device', await (async () => { await B.w.evaluate(() => { const M = msgM(), c = M.chats.find(x => x.kind === 'dm'); act('msg-box', { dataset: { k: 'inbox' } }); msgOpenChat(c.id); }); return until(B, () => [...document.querySelectorAll('#soc-mcb .mb-t')].some(e => /other computer/.test(e.textContent)), null, 20000); })());
  ok('alice\'s first computer gets it too (it is encrypted to all her devices)', await until(A, () => [...document.querySelectorAll('#soc-mcb .mb-t')].some(e => /other computer/.test(e.textContent)), null, 20000) || await (async () => { await A.w.evaluate(() => { const M = msgM(), c = M.chats.find(x => x.kind === 'dm'); msgOpenChat(c.id); }); return until(A, () => [...document.querySelectorAll('#soc-mcb .mb-t')].some(e => /other computer/.test(e.textContent)), null, 15000); })());
  ok('server: still no plaintext anywhere in messages', !/other computer|pineapple|release plan|Beat tape/i.test((await db.prepare('SELECT ciphertext FROM messages').all()).results.map(r => r.ciphertext || '').join(' ')));
  await A2.app.close(); apps.splice(apps.indexOf(A2), 1);

  /* signed out */
  const sOut = await A.w.evaluate(async () => { const keep = UI.acct; UI.acct = { available: true, signedIn: false }; renderMain(); await new Promise(r => setTimeout(r, 300)); const t = [...document.querySelectorAll('.soc .soc-empty h3')].map(e => e.textContent), b = document.querySelectorAll('.soc [data-act="acct-in"]').length; UI.acct = keep; return { t, b }; });
  ok('signed out: a sign-in prompt in both columns (and the sidebar)', sOut.b >= 2 && sOut.t.length === 2, sOut);
  await A.w.evaluate(async () => { renderMain(); });
  await until(A, () => !!document.querySelector('#soc-ml') && msgM().chats.some(x => x.kind === 'dm'), null, 30000); /* the chats load again after signing back in (slow on a busy machine) */


  /* ---------- song posts (bh-songposts): artists only, the player box in its theme, plays, library adds, stats ---------- */
  const wav = (secs, rate = 8000, hz = 440) => { const n = Math.round(secs * rate), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / rate * hz * 2 * Math.PI) * 9000 * (1 - (i % rate) / rate * .5)), 44 + i * 2); return b; };
  const longWav = path.join(TMP, 'Night Drive.wav'), shortWav = path.join(TMP, 'Short Loop.wav'); fs.writeFileSync(longWav, wav(380)); fs.writeFileSync(shortWav, wav(7, 8000, 330));
  ok('songs: a long test song (over one 5 MiB part)', fs.statSync(longWav).size > 5.5 * 1024 * 1024);
  /* alice is not an artist: the song button explains and opens the Artist profile tab */
  await go(A, 'social'); await A.w.evaluate(() => { UI.soc.stack = []; S.socFull = ''; save(); renderMain(); socPaintFeed(); }); await sleep(500);
  await A.w.click('#soc-fb [data-act="sb-pick"]');
  ok('songs: a listener sees why songs are locked', await until(A, () => /Switch on your artist profile to post songs/.test((document.querySelector('.scs-lock') || {}).textContent || '')));
  await shot(A, 'song-locked-1500');
  await A.w.click('.scs-lock [data-act="sb-artist"]');
  ok('songs: its button opens the profile at the Artist profile tab', await until(A, () => UI.modal && UI.modal.kind === 'profile' && UI.pf && UI.pf.tab === 'artist'));
  await A.w.evaluate(() => closeModal()); await sleep(300);
  ok('songs: the server refuses a listener\'s upload too', await A.w.evaluate(async () => { const r = await srvJson('POST', '/v1/posts/audio', { size: 1000 }); return !r.ok && /artist profile/i.test(r.error); }));
  /* bob is an artist */
  await db.prepare("UPDATE profiles SET artist_on = 1, artist = 'Bob O' WHERE handle = 'bob'").run();
  await B.w.evaluate(async () => { await profSync(); UI.soc.stack = []; S.socFull = ''; renderMain(); socPaintFeed(); }); await sleep(500);
  const pickFile = async (o, file) => { await o.w.click('#soc-fb [data-act="sb-pick"]'); await until(o, () => !!document.querySelector('#ctx [data-act="sb-file"]'));
    const [fc] = await Promise.all([o.w.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), o.w.click('#ctx [data-act="sb-file"]')]); if (fc) await fc.setFiles(file); return !!fc; };
  ok('songs: an artist picks a song file', await pickFile(B, longWav));
  ok('songs: the title is filled in from the file', await until(B, () => (document.querySelector('#soc-stitle') || {}).value === 'Night Drive'));
  ok('songs: the player look starts at Current theme, with a preview', await B.w.evaluate(() => document.querySelector('.scs [data-act="sb-theme"][data-k="current"]').classList.contains('on') && !!document.querySelector('.scs-prev .sbx') && !document.querySelector('.scs-prev .sbx').getAttribute('style')));
  await B.w.click('.scs [data-act="sb-theme"][data-k="custom"]');
  await B.w.evaluate(() => { const set = (k, v) => { const i = document.querySelector('#soc-sc-' + k); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; set('accent', '#ff7a00'); set('bg', '#2a1406'); set('bg2', '#06080c'); set('text', '#fff4e8'); });
  ok('songs: custom colours change the preview live', await B.w.evaluate(() => { const st = document.querySelector('.scs-prev .sbx').getAttribute('style'); return /--sb-acc:#ff7a00/.test(st) && /#2a1406/.test(st) && getComputedStyle(document.querySelector('.scs-prev .sbx-play')).backgroundColor === 'rgb(255, 122, 0)'; }));
  await shot(B, 'song-composer-1500');
  await B.w.click('#soc-text'); await B.w.keyboard.type('Night Drive, out now.'); await B.w.click('[data-act="soc-post"]:not([data-reply="1"])');
  ok('songs: uploading shows progress', await until(B, () => !!document.querySelector('.scs-up'), null, 8000));
  ok('songs: the song post appears with its player in custom colours', await until(B, () => { const b = document.querySelector('#soc-fb .po .sbx'); return b && b.dataset.kind === 'custom' && /--sb-acc:#ff7a00/.test(b.getAttribute('style')) && /Night Drive/.test(b.textContent); }, null, 60000));
  const songRow = await db.prepare("SELECT x.id, x.song FROM posts x WHERE x.uid = 'ub' AND x.song IS NOT NULL ORDER BY x.created DESC").first();
  ok('songs: on the server, a 2-part WAV with its theme', songRow && JSON.parse(songRow.song).size === fs.statSync(longWav).size && JSON.parse(songRow.song).type === 'audio/wav' && JSON.parse(songRow.song).theme.accent === '#ff7a00', songRow && songRow.song);
  /* a short song from a project in the library, with the project's theme (when this test profile has a song with audio) */
  const proj = await B.w.evaluate(async () => { for (const c of S.cols.filter(c => !isFolder(c) && !c.example)) for (const t of colTracks(c)) { if (t.post) continue; const b = await DB.get(keyOf(t)); if (b && b.size < 45e6) return { tid: t.id, cid: c.id, name: c.name, title: t.title }; } return null; });
  if (proj) { await B.w.evaluate(p => sbPickTrack(p.tid, p.cid), proj); await until(B, () => !!document.querySelector('#soc-stitle'));
    ok('songs: from a project, its theme can be chosen', await B.w.evaluate(() => !document.querySelector('.scs [data-act="sb-theme"][data-k="project"]').disabled));
    await B.w.click('.scs [data-act="sb-theme"][data-k="project"]'); await B.w.click('[data-act="soc-post"]:not([data-reply="1"])');
    ok('songs: a project-theme song is posted', await until(B, () => { const b = document.querySelector('#soc-fb .po .sbx'); return b && b.dataset.kind === 'project'; }, null, 120000)); }
  else ok('songs: (this test profile has no project song with audio; project theme checked in the unit of the composer only)', true);
  ok(await pickFile(B, shortWav) && await until(B, () => (document.querySelector('#soc-stitle') || {}).value === 'Short Loop'), 'songs: a short song, current theme');
  await B.w.click('[data-act="soc-post"]:not([data-reply="1"])');
  ok('songs: posted in the viewer\'s current theme', await until(B, () => { const b = document.querySelector('#soc-fb .po .sbx'); return b && b.dataset.kind === 'current' && /Short Loop/.test(b.textContent) && !b.getAttribute('style'); }, null, 30000));
  const shortId = await B.w.evaluate(() => document.querySelector('#soc-fb .po .sbx').dataset.song), nightId = songRow.id;
  /* alice listens */
  await A.w.evaluate(() => { UI.soc.feed.at = 0; socFeedLoad(); });
  ok('songs: the listener\'s feed shows the song posts', await until(A, id => !!document.querySelector(`#soc-fb .sbx[data-song="${id}"]`), shortId, 20000));
  ok('songs: "current" uses the listener\'s own theme, custom uses the poster\'s colours', await A.w.evaluate(([s, n]) => { const a = document.querySelector(`#soc-fb .sbx[data-song="${s}"]`), b = document.querySelector(`#soc-fb .sbx[data-song="${n}"]`); return !!a && !!b && !a.getAttribute('style') && getComputedStyle(b.querySelector('.sbx-play')).backgroundColor === 'rgb(255, 122, 0)' && getComputedStyle(a).backgroundImage !== getComputedStyle(b).backgroundImage; }, [shortId, nightId]));
  await A.w.evaluate(id => document.querySelector(`#soc-fb .sbx[data-song="${id}"]`).scrollIntoView({ block: 'center' }), nightId); await sleep(400); await shot(A, 'song-feed-1500');
  await A.w.click(`#soc-fb .sbx[data-song="${shortId}"] [data-act="sb-play"]`);
  ok('songs: the box plays', await until(A, () => !SB.a.paused && SB.a.currentTime > 0.3, null, 10000));
  ok('songs: the button turns to pause and time moves', await until(A, id => { const b = document.querySelector(`#soc-fb .sbx[data-song="${id}"]`); return b.classList.contains('playing') && /Pause/.test(b.querySelector('.sbx-play').getAttribute('aria-label')) && b.querySelector('.sbx-cur').textContent !== '0:00' && +b.querySelector('.sbx-seek').value > 1; }, shortId, 8000));
  ok('songs: the app\'s own player starting stops the song box', await A.w.evaluate(async () => { players[0].dispatchEvent(new Event('play')); await new Promise(r => setTimeout(r, 200)); const p = SB.a.paused; SB.a.play(); return p; }));
  ok('songs: a short song counts as a play once it has been heard to the end', await until(A, () => SB.counted, null, 15000) && await (async () => { await sleep(800); return !!(await db.prepare("SELECT 1 FROM post_plays WHERE post = ? AND uid = 'ua' AND source = 'feed'").bind(shortId).first()); })());
  ok('songs: the public play count goes up in the box', await until(A, id => /1 play/.test(document.querySelector(`#soc-fb .sbx[data-song="${id}"] .sbx-plays`).textContent), shortId));
  await A.w.click(`#soc-fb .sbx[data-song="${shortId}"] [data-act="sb-save"]`); await A.w.click(`#soc-fb .sbx[data-song="${nightId}"] [data-act="sb-save"]`);
  ok('songs: added to the library, streaming from the post', await until(A, ([s, n]) => [s, n].every(id => S.tracks.some(t => t.post && t.post.id === id && srcs[t.id] && /\/v1\/pub\/songs\//.test(srcs[t.id]))), [shortId, nightId]));
  ok('songs: the box says it is in your library', await A.w.evaluate(id => /In your library/.test(document.querySelector(`#soc-fb .sbx[data-song="${id}"] [data-act="sb-save"]`).textContent), shortId));
  ok('songs: it plays from the Library through the main player', await A.w.evaluate(async id => { const t = S.tracks.find(t => t.post && t.post.id === id); playTrack(t.id); await new Promise(r => setTimeout(r, 1500)); return audio.dataset.tid === t.id && /\/v1\/pub\/songs\//.test(audio.src) && !audio.error && SB.a.paused; }, shortId));
  await A.w.evaluate(() => { if (S.playing) toggle(); });
  await A.w.click(`#soc-fb .sbx[data-song="${nightId}"] .po-act.like, #soc-fb .po[data-post="${nightId}"] .po-act.like`).catch(() => { });
  /* the artist removes Night Drive: library copies say so */
  ok('songs: the artist deletes a song post', await B.w.evaluate(async id => (await srvJson('DELETE', '/v1/posts/' + id)).ok, nightId));
  ok('songs: its audio is gone from the server', !(await (await mf.getR2Bucket('FILES')).head(JSON.parse(songRow.song).key)));
  await A.w.evaluate(async () => { UI.sbSyncAt = 0; await sbLibSync(); });
  ok('songs: the library copy is marked no longer available', await A.w.evaluate(id => { const t = S.tracks.find(t => t.post && t.post.id === id); return !!t && t.post.gone === true && !srcs[t.id]; }, nightId));
  ok('songs: playing it says so instead of failing', await A.w.evaluate(async id => { const t = S.tracks.find(t => t.post && t.post.id === id); playTrack(t.id); await new Promise(r => setTimeout(r, 200)); return /no longer available/.test(document.querySelector('#toast').textContent); }, nightId));
  /* stats for the artist */
  await B.w.evaluate(id => { UI.soc.feed.at = 0; return socFeedLoad(); }, shortId); await until(B, id => !!document.querySelector(`#soc-fb .sbx[data-song="${id}"] [data-act="sb-stats"]`), shortId);
  ok('stats: the listener has no Stats button', await A.w.evaluate(id => !document.querySelector(`.sbx[data-song="${id}"] [data-act="sb-stats"]`), shortId));
  await B.w.click(`#soc-fb .sbx[data-song="${shortId}"] [data-act="sb-stats"]`);
  ok('stats: plays, listeners, library adds and likes for the poster', await until(B, () => { const t = [...document.querySelectorAll('.sgs-t')].map(x => x.textContent); return t.length === 4 && /^1Plays/.test(t[0]) && /^1Listeners/.test(t[1]) && /^1Library adds/.test(t[2]); }, null, 15000), await B.w.evaluate(() => [...document.querySelectorAll('.sgs-t')].map(x => x.textContent)));
  ok('stats: a 7-day chart', await B.w.evaluate(() => document.querySelectorAll('.sgs-ch .sgs-b').length === 7));
  await shot(B, 'song-stats-1500');
  await B.w.click('[data-act="sb-days"][data-k="30"]'); ok('stats: 30 days', await until(B, () => document.querySelectorAll('.sgs-ch .sgs-b').length === 30));
  await B.w.evaluate(() => openProfile(null, 'artist'));
  ok('stats: per song in the artist profile tab', await until(B, () => /Short Loop/.test((document.querySelector('.pfa-songs') || {}).textContent || '') && !!document.querySelector('.pfa-songs [data-act="sb-statsgo"]'), null, 15000));
  await shot(B, 'song-artist-tab-1500'); await B.w.evaluate(() => closeModal());
  /* Explore and Notifications from the right sidebar */
  await B.w.click('#soc-side [data-act="soc-nav"][data-k="notif"]');
  ok('notifications: alice\'s follow shows for bob', await until(B, () => [...document.querySelectorAll('.nt')].some(x => /Alice Moreno/.test(x.textContent) && /followed you/.test(x.textContent)), null, 15000));
  await shot(B, 'notifications-1500');
  await A.w.click('#soc-side [data-act="soc-nav"][data-k="explore"]');
  ok('explore: latest posts and people to follow', await until(A, () => document.querySelectorAll('#soc-fb .po').length > 0 && /Latest posts/.test(document.querySelector('#soc-fb').textContent), null, 15000));
  await shot(A, 'explore-1500');
  await A.w.click('#soc-side [data-act="soc-nav"][data-k="home"]'); await until(A, () => !!document.querySelector('#soc-text'));

  /* ---------- panels: swap by dragging a header, stack, and the right sidebar ---------- */
  ok('panels: the sidebar sits on the right of the canvas, the app sidebar stays on the left', await A.w.evaluate(() => { const s = document.querySelector('#soc-side').getBoundingClientRect(), c = document.querySelector('.soc-canvas').getBoundingClientRect(), app = document.querySelector('#side').getBoundingClientRect(); return s.left > c.right - 1 && app.right <= c.left + 1; }));
  ok('panels: the account row is at the bottom of the social sidebar, the floating account button is hidden', await A.w.evaluate(() => { const me = document.querySelector('#soc-side .ss-me').getBoundingClientRect(), side = document.querySelector('#soc-side').getBoundingClientRect(); return me.bottom > side.bottom - 80 && getComputedStyle(document.querySelector('#acctchip')).display === 'none'; }));
  await A.w.dragAndDrop('#soc-fh h1', '#soc-mslot .sm-tabs');
  ok('panels: dragging the feed header onto Messages swaps them', await until(A, () => socLay().first === 'msg' && document.querySelector('.soc-msg').getBoundingClientRect().left < document.querySelector('.soc-feed').getBoundingClientRect().left));
  await shot(A, 'swapped-1500');
  await A.w.evaluate(() => socLaySet('stack')); await sleep(400);
  ok('panels: stacked, one above the other', await A.w.evaluate(() => { const a = document.querySelector('.soc-msg').getBoundingClientRect(), b = document.querySelector('.soc-feed').getBoundingClientRect(); return document.querySelector('.soc').dataset.mode === 'stack' && Math.abs(a.left - b.left) < 2 && a.bottom <= b.top + 1; }));
  await shot(A, 'stacked-1500');
  await A.w.evaluate(() => { socLaySet('side'); socLaySet('swap'); }); await sleep(300);
  ok('panels: the arrangement is remembered', await A.w.evaluate(() => S.socLay.mode === 'side' && S.socLay.first === 'feed'));

  /* ---------- the floating Message button ---------- */
  ok('message button: hidden while Messages shows on the Feed page', await A.w.evaluate(() => document.querySelector('#msgfab').hidden));
  await A.w.evaluate(() => socLaySet('feed')); await sleep(400);
  ok('message button: shown on the Feed page when Messages is hidden', await A.w.evaluate(() => !document.querySelector('#msgfab').hidden && /Message/.test(document.querySelector('#msgfab').textContent)));
  await A.w.click('#msgfab'); await sleep(400);
  ok('message button: there it brings Messages back into the page', await A.w.evaluate(() => !S.socFull && document.querySelector('#msgfab').hidden && !!document.querySelector('#soc-mslot #soc-mb')));
  await go(A, 'library'); await sleep(600);
  ok('message button: on other pages it shows, as a compact pill above the player bar', await A.w.evaluate(() => { const f = document.querySelector('#msgfab'), r = f.getBoundingClientRect(), bar = document.querySelector('#bar').getBoundingClientRect(); return !f.hidden && r.height >= 44 && r.height <= 52 && r.bottom <= bar.top && r.right > innerWidth - 60; }));
  await A.w.click('#msgfab');
  ok('message button: opens Messages as a floating panel (the same element, no doubled ids)', await until(A, () => !document.querySelector('#msgfloat').hidden && !!document.querySelector('#msgfloat #soc-mb #soc-ml') && document.querySelectorAll('#soc-mb').length === 1 && document.querySelectorAll('#soc-mh').length === 1));
  await A.w.click('#msgfloat .sm-row'); ok('message button: chat list, then a conversation', await until(A, () => !!document.querySelector('#msgfloat #soc-mtext') && [...document.querySelectorAll('#msgfloat .mb-t')].length > 0));
  await shot(A, 'float-1500');
  await B.w.evaluate(async () => { const M = msgM(), c = M.chats.find(x => x.kind === 'dm'); msgOpenChat(c.id); await new Promise(r => setTimeout(r, 800)); const t = document.querySelector('#soc-mtext'); t.value = 'Ping from the Feed page'; msgSendNow(c.id); });
  ok('message button: the floating panel polls like the page does', await until(A, () => [...document.querySelectorAll('#msgfloat .mb-t')].some(e => /Ping from the Feed page/.test(e.textContent)), null, 20000));
  await A.w.keyboard.press('Escape'); await sleep(300);
  ok('message button: Esc closes it, and it is remembered closed', await A.w.evaluate(() => document.querySelector('#msgfloat').hidden && S.msgFloat === false));
  await A.w.click('#msgfab'); await sleep(300); ok('message button: remembered open', await A.w.evaluate(() => S.msgFloat === true && !document.querySelector('#msgfloat').hidden));
  await A.w.evaluate(() => openModal('profile')); await sleep(500);
  ok('message button: hidden while a window is open', await A.w.evaluate(() => document.querySelector('#msgfab').hidden && document.querySelector('#msgfloat').hidden));
  await A.w.evaluate(() => closeModal()); await sleep(500);
  await A.w.evaluate(() => { S.cd.home = false; S.view = 'cd'; refresh(); }); await sleep(900);
  ok('message button: hidden in the CD Creator editor', await A.w.evaluate(() => document.querySelector('#msgfab').hidden));
  await A.w.evaluate(() => { S.cd.home = true; act('nav', { dataset: { view: 'social' } }); }); await sleep(800);
  ok('message button: back on the Feed page, Messages is in the page again', await A.w.evaluate(() => document.querySelector('#msgfab').hidden && document.querySelector('#msgfloat').hidden && !!document.querySelector('#soc-mslot #soc-mb')));
  await A.w.evaluate(() => { S.msgFloat = false; save(); });
  /* before the database update (022/023) the feed says so, whether the server answers 503 or the older "Server error" */
  for (const err of ["The feed isn't available yet", 'Server error']) {
    const shown = await A.w.evaluate(async err => { const real = UI.tokTest.json; UI.tokTest.json = async (m, p, b) => /^\/v1\/(feed|explore|notifications)/.test(p) ? { ok: false, error: err } : real(m, p, b);
      UI.soc.feed = null; UI.soc.stack = []; socPaintFeed(); await socFeedLoad(); const t = document.querySelector('#soc-fb').textContent; UI.tokTest.json = real; UI.soc.feed = null; await socFeedLoad(); return t; }, err);
    ok(`not ready: "${err}" shows "The feed isn't available yet"`, /The feed isn't available yet/.test(shown) && !/Server error/.test(shown), shown.slice(0, 200)); }
  /* ---------- screenshots: 1500x900 and 1100x700, dark and light ---------- */
  await A.w.evaluate(() => { const M = msgM(), c = M.chats.find(x => x.kind === 'dm'); act('msg-box', { dataset: { k: 'inbox' } }); msgOpenChat(c.id); });
  for (const [ww, hh] of [[1500, 900], [1100, 700]]) for (const tone of ['dark', 'light']) {
    await A.w.setViewportSize({ width: ww, height: hh }); await A.w.evaluate(t => act('pref-theme', { dataset: { k: t } }), tone); await sleep(500);
    const tag = `${ww}-${tone}`;
    await A.w.evaluate(() => { S.socFull = ''; const M = msgM(); M.open = null; save(); renderMain(); msgPaint(); }); await sleep(700); await shot(A, 'split-' + tag);
    await A.w.evaluate(() => { const M = msgM(), c = M.chats.find(x => x.kind === 'dm'); msgOpenChat(c.id); }); await sleep(1200); await shot(A, 'conv-split-' + tag);
    await A.w.evaluate(() => act('soc-full', { dataset: { k: 'feed' } })); await sleep(600); await shot(A, 'feed-full-' + tag);
    await A.w.evaluate(() => { S.socFull = ''; act('soc-full', { dataset: { k: 'msg' } }); }); await sleep(900); await shot(A, 'msg-full-' + tag);
    const lay = await A.w.evaluate(() => { const r = e => e && e.getBoundingClientRect(), main = r(document.querySelector('#main')), soc = r(document.querySelector('.soc')), bar = r(document.querySelector('#bar')); return { mainW: main.width, socBottom: soc.bottom, barTop: bar && bar.top, hScroll: document.querySelector('#main').scrollWidth > document.querySelector('#main').clientWidth + 1 }; });
    ok(`layout ${tag}: no sideways scroll, clear of the player bar`, !lay.hScroll && (!lay.barTop || lay.socBottom <= lay.barTop + 1), lay);
    await A.w.evaluate(() => { S.socFull = ''; save(); renderMain(); });
    await A.w.evaluate(() => { UI.soc.stack = []; renderMain(); socPaintFeed(); const b = document.querySelector('#soc-fb .sbx'); if (b) b.scrollIntoView({ block: 'center' }); }); await sleep(600); await shot(A, 'songs-split-' + tag);
    await A.w.evaluate(() => { document.querySelector('#soc-fs').scrollTop = 0; act('nav', { dataset: { view: 'library' } }); }); await sleep(500); await A.w.evaluate(() => { S.msgFloat = true; save(); mfSync(); }); await sleep(700); await shot(A, 'float-' + tag);
    ok(`message button ${tag}: the floating panel stays clear of the player bar and inside the window`, await A.w.evaluate(() => { const p = document.querySelector('#msgfloat').getBoundingClientRect(), bar = document.querySelector('#bar').getBoundingClientRect(); return p.bottom <= bar.top && p.top >= 0 && p.left >= 0; }));
    await A.w.evaluate(() => { S.msgFloat = false; save(); act('nav', { dataset: { view: 'social' } }); }); await sleep(600);
  }
  await A.w.evaluate(() => act('pref-theme', { dataset: { k: 'dark' } }));
  /* not ours: the account button shows the avatar from the real server (profPic), and this test profile has no UI sounds */
  for (const o of apps) { const e = o.errs.filter(x => !/\/sounds\/|ERR_FILE_NOT_FOUND|compassmusicplayer\.workers\.dev\/v1\/pub\/(avatars|posts)|status of 40[34]|\/v1\/artist\//.test(x)); /* 403: the test's own refused upload; /v1/artist/: the profile window asks for a listener's artist page */ ok(`no page errors (${o.who})`, !e.length, e); }
  for (const o of apps) await o.app.close().catch(() => { });
  fs.rmSync(TMP, { recursive: true, force: true });
  await mf.dispose();
  console.log(fails ? `\n${fails} failed` : '\nall passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
