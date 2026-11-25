// Local test of the token server with Miniflare (D1 and R2 simulated in memory). Run: npm test
import { Miniflare } from 'miniflare';
import { readFileSync } from 'node:fs';

const { privateKey, publicKey } = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const TOKEN_KEY = JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey));
const mf = new Miniflare({ modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: new URL('../src/index.js', import.meta.url).pathname, compatibilityDate: '2025-06-01',
  d1Databases: ['DB'], r2Buckets: ['FILES'], bindings: { TOKEN_KEY, DEV_AUTH: '1', FIREBASE_PROJECT: 'compass-b7b11', ADMIN_EMAILS: 'admin@example.com' } });
const db = await mf.getD1Database('DB');
for (const st of readFileSync(new URL('../schema.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(st).run();
await (await mf.getR2Bucket('FILES')).put('releases/movie/01 Movie Intro.wav', 'RIFFdata', { httpMetadata: { contentType: 'audio/wav' } });

let fails = 0; const ok = (name, v) => { console.log((v ? 'PASS ' : 'FAIL ') + name); if (!v) fails++; };
const call = async (path, { as, body } = {}) => { const r = await mf.dispatchFetch('http://x' + path, { method: body ? 'POST' : 'GET', headers: { ...(as ? { authorization: 'Bearer dev:' + as } : {}), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { s: r.status, j }; };
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const pub = await crypto.subtle.importKey('jwk', (await call('/v1/key')).j.key, { name: 'Ed25519' }, false, ['verify']);
const verify = c => crypto.subtle.verify({ name: 'Ed25519' }, pub, unb64u(c.sig), new TextEncoder().encode(c.payload));

ok('health', (await call('/v1/health')).j.ok === true);
ok('signed out is refused', (await call('/v1/tokens')).s === 401);
ok('non-admin cannot make releases', (await call('/v1/admin/release', { as: 'u1:fan@example.com', body: { id: 'movie', title: 'Movie', artist: 'sxteen ways', free: true } })).s === 403);
ok('admin makes a free release', (await call('/v1/admin/release', { as: 'a1:admin@example.com', body: { id: 'movie', title: 'Movie', artist: 'sxteen ways', free: true, listed: true, files: ['01 Movie Intro.wav'] } })).j.ok);
ok('admin makes a 2-copy edition', (await call('/v1/admin/release', { as: 'a1:admin@example.com', body: { id: 'rare', title: 'Rare', artist: 'sxteen ways', size: 2 } })).j.ok);

const c1 = await call('/v1/claim', { as: 'u1:fan@example.com', body: { release: 'movie' } });
ok('claim a free album', c1.s === 200 && !c1.j.already); if (c1.s !== 200) console.log(c1);
ok('certificate signature checks out', await verify(c1.j.cert));
const forged = { ...c1.j.cert, payload: c1.j.cert.payload.slice(0, -2) + 'AA' };
ok('a changed certificate fails the check', !(await verify(forged)));
ok('unlimited copies are numbered too', JSON.parse(atob(c1.j.cert.payload.replace(/-/g, '+').replace(/_/g, '/'))).no === 1);
ok('claiming again gives the same token', (await call('/v1/claim', { as: 'u1:fan@example.com', body: { release: 'movie' } })).j.token === c1.j.token);
ok('paid album cannot be claimed free', (await call('/v1/claim', { as: 'u1:fan@example.com', body: { release: 'rare' } })).s === 402);

const codes = (await call('/v1/admin/codes', { as: 'a1:admin@example.com', body: { release: 'rare', count: 3, batch: 'meet and greet' } })).j.codes;
ok('admin makes 3 codes', codes && codes.length === 3);
const r1 = await call('/v1/redeem', { as: 'u2:a@example.com', body: { code: codes[0].toLowerCase().replace(/-/g, ' ') } });
ok('redeem a code (any case, any spacing)', r1.s === 200 && JSON.parse(atob(r1.j.cert.payload.replace(/-/g, '+').replace(/_/g, '/'))).no === 1);
ok('same code twice by someone else is refused', (await call('/v1/redeem', { as: 'u3:b@example.com', body: { code: codes[0] } })).s === 409);
ok('second copy', (await call('/v1/redeem', { as: 'u3:b@example.com', body: { code: codes[1] } })).s === 200);
const r3 = await call('/v1/redeem', { as: 'u4:c@example.com', body: { code: codes[2] } });
ok('third copy of a 2-copy edition is sold out', r3.s === 409 && /Sold out/.test(r3.j.error));
ok('a code that hit a sold-out edition stays unused', !(await db.prepare('SELECT used_by FROM codes WHERE used_by IS NOT NULL').all()).results.some(x => x.used_by === 'u4'));
ok('wrong code', (await call('/v1/redeem', { as: 'u4:c@example.com', body: { code: 'AAAA-BBBB-CCCC' } })).s === 404);

const list = await call('/v1/tokens', { as: 'u1:fan@example.com' });
ok('my tokens list', list.j.tokens.length === 1 && list.j.tokens[0].release === 'movie' && await verify(list.j.tokens[0].cert));
const dl = await mf.dispatchFetch('http://x/v1/files/movie/' + encodeURIComponent('01 Movie Intro.wav'), { headers: { authorization: 'Bearer dev:u1:fan@example.com' } });
ok('owner downloads a file', dl.status === 200 && (await dl.text()) === 'RIFFdata');
ok('non-owner cannot download', (await call('/v1/files/movie/' + encodeURIComponent('01 Movie Intro.wav'), { as: 'u9:x@example.com' })).s === 403);
ok('history kept', (await db.prepare("SELECT COUNT(*) n FROM events WHERE kind = 'mint'").first()).n === 3);

const put = (path, data, type) => mf.dispatchFetch('http://x' + path, { method: 'PUT', headers: { authorization: 'Bearer dev:a1:admin@example.com', 'content-type': type }, body: data });
{ const r = await put('/v1/admin/upload/movie/' + encodeURIComponent('02 Bring It Back.wav'), 'RIFF2', 'audio/wav'); ok('admin uploads a song', r.status === 200); if (r.status !== 200) console.log(await r.text()); }
ok('admin uploads a cover', (await put('/v1/admin/upload/movie/cover.jpg', 'JPEG', 'image/jpeg')).status === 200);
ok('non-admin cannot upload', (await mf.dispatchFetch('http://x/v1/admin/upload/movie/x.wav', { method: 'PUT', headers: { authorization: 'Bearer dev:u1:fan@example.com' }, body: 'x' })).status === 403);
await call('/v1/admin/release', { as: 'a1:admin@example.com', body: { id: 'movie', title: 'Movie', artist: 'sxteen ways', free: true, listed: true, price: 0 } });
const rel = (await call('/v1/admin/releases', { as: 'a1:admin@example.com' })).j.releases.find(r => r.id === 'movie');
ok('saving details keeps the files', rel.files.length === 2 && rel.cover === 'cover.jpg');
const store = (await call('/v1/store')).j.releases;
ok('public Store lists only listed releases', store.length === 1 && store[0].id === 'movie' && store[0].cover.startsWith('/v1/store/movie/cover') && store[0].songs.length === 2);
const cv = await mf.dispatchFetch('http://x/v1/store/movie/cover'); ok('cover is public', cv.status === 200 && (await cv.text()) === 'JPEG');
ok('owner sees cover and songs in the token', (await call('/v1/tokens', { as: 'u1:fan@example.com' })).j.tokens[0].files.join('|') === 'cover.jpg|01 Movie Intro.wav|02 Bring It Back.wav');
await call('/v1/admin/front', { as: 'a1:admin@example.com', body: { featured: 'movie', kicker: 'Out now', title: 'MOVIE' } });
ok('Store front is saved and public', (await call('/v1/store')).j.front.kicker === 'Out now');
{ const st = await call('/v1/stream', { as: 'u1:fan@example.com', body: { release: 'movie' } }); const u = st.j.urls && st.j.urls['01 Movie Intro.wav'];
  ok('owner gets stream links', !!u); const whole = await mf.dispatchFetch('http://x' + u); ok('stream link plays', whole.status === 200 && (await whole.text()) === 'RIFFdata');
  const part = await mf.dispatchFetch('http://x' + u, { headers: { range: 'bytes=2-4' } }); ok('stream link skips (range)', part.status === 206 && (await part.text()) === 'FFd');
  ok('a changed link is refused', (await mf.dispatchFetch('http://x' + u.slice(0, -3) + 'abc')).status === 403);
  ok('non-owner gets no links', (await call('/v1/stream', { as: 'u9:x@example.com', body: { release: 'movie' } })).s === 403); }
{ const as = 'Bearer dev:c1:c@example.com', go = (path, opt = {}) => mf.dispatchFetch('http://x' + path, { ...opt, headers: { authorization: as, ...(opt.headers || {}) } });
  const i0 = await (await go('/v1/cloud')).json(); ok('cloud account starts on the trial', i0.plan === 'trial' && i0.limit === 5 * 1024 ** 3 && i0.canUpload && i0.bytes === 0);
  ok('upload a song to the cloud', (await go('/v1/cloud/file/song1', { method: 'PUT', body: 'AUDIO123', headers: { 'content-type': 'audio/wav' } })).status === 200);
  ok('usage counts it', (await (await go('/v1/cloud')).json()).bytes === 8);
  ok('have tells which are uploaded', (await (await go('/v1/cloud/have', { method: 'POST', body: JSON.stringify({ keys: ['song1', 'song2'] }) })).json()).have.join() === 'song1');
  ok('save the library list', (await go('/v1/cloud/library', { method: 'PUT', body: JSON.stringify({ projects: [{ id: 'p1', name: 'Demo' }] }) })).status === 200);
  ok('read it back', (await (await go('/v1/cloud/library')).json()).projects[0].name === 'Demo');
  const ln = (await (await go('/v1/cloud/links', { method: 'POST', body: JSON.stringify({ keys: ['song1'] }) })).json()).links.song1; const pl = await mf.dispatchFetch('http://x' + ln);
  ok('phone play link for a cloud song', pl.status === 200 && (await pl.text()) === 'AUDIO123');
  ok("someone else can't read it", (await mf.dispatchFetch('http://x/v1/cloud/file/song1', { headers: { authorization: 'Bearer dev:c2:d@example.com' } })).status === 404);
  { // a big file in parts
    const st = await (await go('/v1/cloud/mpu', { method: 'POST', body: JSON.stringify({ key: 'big1', size: 6 * 1024 * 1024 + 3, type: 'audio/wav' }) })).json(); ok('big upload starts', !!st.id);
    const p1 = await (await go('/v1/cloud/mpu/1?key=big1&id=' + encodeURIComponent(st.id), { method: 'PUT', headers: { 'content-length': String(5 * 1024 * 1024) }, body: new Uint8Array(5 * 1024 * 1024).fill(7) })).json();
    const p2 = await (await go('/v1/cloud/mpu/2?key=big1&id=' + encodeURIComponent(st.id), { method: 'PUT', headers: { 'content-length': String(1024 * 1024 + 3) }, body: new Uint8Array(1024 * 1024 + 3).fill(9) })).json();
    const dn = await go('/v1/cloud/mpu/done', { method: 'POST', body: JSON.stringify({ key: 'big1', id: st.id, parts: [p1, p2] }) }); ok('big upload finishes and counts', dn.status === 200 && (await dn.json()).bytes === 8 + 6 * 1024 * 1024 + 3);
    const back = await go('/v1/cloud/file/big1'); ok('big file reads back whole', back.status === 200 && (await back.arrayBuffer()).byteLength === 6 * 1024 * 1024 + 3);
    ok('a big file over the limit is refused', (await go('/v1/cloud/mpu', { method: 'POST', body: JSON.stringify({ key: 'big2', size: 6 * 1024 ** 3 }) })).status === 413); }
  { const l = await (await go('/v1/cloud/files')).json(); ok('the cloud lists its files with sizes', Array.isArray(l.files) && l.files.some(f => f[1] > 0));
    const k = l.files[0][0], before = l.bytes; const r = await (await go('/v1/cloud/remove', { method: 'POST', body: JSON.stringify({ keys: [k] }) })).json();
    ok('removing files frees the space', r.ok && r.freed > 0 && r.bytes === before - r.freed && !(await (await go('/v1/cloud/files')).json()).files.some(f => f[0] === k)); }
  ok('requests start empty', (await (await go('/v1/cloud/requests')).json()).requests.length === 0);
  ok('a device asks for a project', (await go('/v1/cloud/requests', { method: 'PUT', body: JSON.stringify([{ id: 'p1', at: 1 }]) })).status === 200 && (await (await go('/v1/cloud/requests')).json()).requests[0].id === 'p1');
  await db.prepare('UPDATE cloud_users SET trial_start = ? WHERE uid = ?').bind(Date.now() - 8 * 864e5, 'c1').run();
  ok('after the trial week uploads stop', (await go('/v1/cloud/file/song2', { method: 'PUT', body: 'X' })).status === 402); }
{ // accounts from the release site: give and take back albums, set cloud plans (never files)
  const A = { as: 'a1:admin@example.com' }, uid = 'acct12345';
  ok('non-admin cannot look up accounts', (await call('/v1/admin/account/' + uid, { as: 'u1:fan@example.com' })).s === 403);
  const g = await call('/v1/admin/grant', { ...A, body: { uid, release: 'movie' } }); ok('admin gives an album', g.s === 200 && g.j.no > 0);
  const look = await call('/v1/admin/account/' + uid, A); ok('account shows the album', look.j.tokens.length === 1 && look.j.tokens[0].title === 'Movie' && look.j.tokens[0].origin === 'gift');
  ok('they see it in their albums', (await call('/v1/tokens', { as: uid + ':x@example.com' })).j.tokens.some(t => t.release === 'movie'));
  ok('admin takes it back', (await call('/v1/admin/revoke', { ...A, body: { token: g.j.token } })).s === 200);
  ok('gone from their albums', !(await call('/v1/tokens', { as: uid + ':x@example.com' })).j.tokens.length);
  ok('and they cannot stream it', (await call('/v1/stream', { as: uid + ':x@example.com', body: { release: 'movie' } })).s === 403);
  ok('supporter plan: 500 GB, always', (await call('/v1/admin/plan', { ...A, body: { uid, plan: 'supporter', gb: 500, note: 'early supporter' } })).s === 200);
  const c = (await call('/v1/admin/account/' + uid, A)).j.cloud; ok('plan shows up', c.plan === 'supporter' && c.limit === 500 * 1024 ** 3 && c.until === null && c.canUpload && c.note === 'early supporter');
  await db.prepare('UPDATE cloud_users SET trial_start = 0 WHERE uid = ?').bind(uid).run();
  ok('supporter can upload after the trial week', (await mf.dispatchFetch('http://x/v1/cloud/file/s1', { method: 'PUT', headers: { authorization: 'Bearer dev:' + uid + ':x@example.com' }, body: 'AB' })).status === 200);
  ok('a plan that ended stops uploads', (await call('/v1/admin/plan', { ...A, body: { uid, plan: 'plus', gb: 50, until: Date.now() - 1 } })).s === 400);
  await db.prepare('UPDATE cloud_users SET plan_until = ? WHERE uid = ?').bind(Date.now() - 1, uid).run();
  ok('expired plan refuses uploads', (await mf.dispatchFetch('http://x/v1/cloud/file/s2', { method: 'PUT', headers: { authorization: 'Bearer dev:' + uid + ':x@example.com' }, body: 'AB' })).status === 402);
  ok('restart the trial', (await call('/v1/admin/plan', { ...A, body: { uid, plan: 'trial' } })).s === 200 && (await call('/v1/admin/account/' + uid, A)).j.cloud.plan === 'trial');
  ok('bad account ID is refused', (await call('/v1/admin/account/' + encodeURIComponent('../x'), A)).s === 400); }
{ // CD design kit: panels baked to images, uploaded with the release and served to the Store
  const put = (path, data, type) => mf.dispatchFetch('http://x' + path, { method: 'PUT', headers: { authorization: 'Bearer dev:a1:admin@example.com', 'content-type': type }, body: data });
  ok('non-admin cannot upload a CD panel', (await mf.dispatchFetch('http://x/v1/admin/cdkit/movie/front', { method: 'PUT', headers: { authorization: 'Bearer dev:u1:fan@example.com' }, body: 'x' })).status === 403);
  ok('admin uploads CD panels', (await put('/v1/admin/cdkit/movie/front', 'PNGFRONT', 'image/png')).status === 200 && (await put('/v1/admin/cdkit/movie/tray', 'PNGTRAY', 'image/png')).status === 200);
  ok('kit details saved', (await call('/v1/admin/cdkit/movie', { as: 'a1:admin@example.com', body: { bleed: 3, caseType: 'jewel', fmt: 'cd100' } })).j.cdkit.keys.join() === 'front,tray');
  const st = (await call('/v1/store')).j.releases.find(r => r.id === 'movie'); ok('Store lists the kit', st && st.cdkit && st.cdkit.keys.length === 2 && st.cdkit.bleed === 3);
  const img = await mf.dispatchFetch('http://x/v1/store/movie/cd/front'); ok('Store serves a panel', img.status === 200 && (await img.text()) === 'PNGFRONT');
  ok('admin can take the design off', (await mf.dispatchFetch('http://x/v1/admin/cdkit/movie', { method: 'DELETE', headers: { authorization: 'Bearer dev:a1:admin@example.com' } })).status === 200 && !(await call('/v1/store')).j.releases.find(r => r.id === 'movie').cdkit); }
{ // edits made in the web app: an operation log the desktop applies, then acks
  const go = (path, body, who = 'e1:e@example.com') => mf.dispatchFetch('http://x' + path, { method: body === undefined ? 'GET' : 'POST', headers: who ? { authorization: 'Bearer dev:' + who, 'content-type': 'application/json' } : { 'content-type': 'application/json' }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const J = async r => ({ s: r.status, j: await r.json().catch(() => ({})) });
  ok('edits need sign-in', (await go('/v1/cloud/edits', undefined, null)).status === 401 && (await go('/v1/cloud/edits', { ops: [] }, null)).status === 401);
  ok('edits start empty', (await J(await go('/v1/cloud/edits'))).j.ops.length === 0);
  const ops = [{ id: 'op000001', op: 'newProject', col: { id: 'pw1', name: 'Web Project', type: 'ep', artists: ['me'], h1: 10, h2: 80, junk: 'x' } },
    { id: 'op000002', op: 'addTrack', colId: 'pw1', track: { id: 'tw1', title: 'First', ext: 'wav', dur: 12.5, size: 99, evil: '<x>' } },
    { id: 'op000003', op: 'renameTrack', trackId: 'tw1', title: '  Renamed  ' }, { id: 'op000004', op: 'reorder', colId: 'pw1', order: ['tw1'] },
    { id: 'op000005', op: 'addDisc', colId: 'pw1', discId: 'dw2', firstId: 'dw1', name: 'Bonus' }, { id: 'op000006', op: 'moveTrackDisc', colId: 'pw1', trackId: 'tw1', discId: 'dw2' },
    { id: 'op000007', op: 'setProjectMeta', colId: 'pw1', fields: { type: 'album', targetDate: '2026-12-01', meta: { label: 'Indie', bad: 1 } } }, { id: 'op000008', op: 'setCover', colId: 'pw1', coverId: 'cv1' }, { id: 'op000012', op: 'addCover', colId: 'pw1', coverId: 'cv2' }, { id: 'op000013', op: 'removeCover', colId: 'pw1', coverId: 'cv2' }];
  const a = await J(await go('/v1/cloud/edits', { ops })); ok('the web app adds edits', a.s === 200 && a.j.added === 10 && a.j.waiting === 10);
  const back = (await J(await go('/v1/cloud/edits'))).j.ops; ok('edits read back in order with a time', back.map(o => o.id).join() === ops.map(o => o.id).join() && back.every(o => o.at > 0));
  ok('only known fields are kept', !('junk' in back[0].col) && !('evil' in back[1].track) && back[1].track.ext === 'wav' && back[2].title === 'Renamed' && !('bad' in back[6].fields.meta) && back[6].fields.meta.label === 'Indie');
  ok('the same edit sent twice counts once', (await J(await go('/v1/cloud/edits', { ops: [ops[0]] }))).j.added === 0);
  ok("someone else can't see your edits", (await J(await go('/v1/cloud/edits', undefined, 'e2:f@example.com'))).j.ops.length === 0);
  const bad = async (o, why) => ok('refused: ' + why, (await go('/v1/cloud/edits', { ops: [o] })).status === 400);
  await bad({ id: 'op9', op: 'renameProject', colId: 'pw1', name: 'x' }, 'short op id'); await bad({ id: 'op000009', op: 'explode', colId: 'pw1' }, 'unknown op');
  await bad({ id: 'op000009', op: 'renameProject', colId: '../x', name: 'x' }, 'bad project id'); await bad({ id: 'op000009', op: 'renameProject', colId: 'pw1', name: '   ' }, 'empty name');
  await bad({ id: 'op000009', op: 'reorder', colId: 'pw1', order: 'tw1' }, 'order not a list'); await bad({ id: 'op000009', op: 'setProjectMeta', colId: 'pw1', fields: { type: 'folder' } }, 'folder type');
  await bad({ id: 'op000009', op: 'addTrack', colId: 'pw1', track: { id: 'a b' } }, 'bad song id'); await bad({ id: 'op000009', op: 'setTrackMeta', trackId: 'tw1', fields: { bpm: 9999 } }, 'bad tempo');
  ok('refused: not JSON', (await go('/v1/cloud/edits', '{nope')).status === 400); ok('refused: no ops', (await go('/v1/cloud/edits', { ops: [] })).status === 400);
  ok('refused: too many at once', (await go('/v1/cloud/edits', { ops: Array.from({ length: 201 }, (_, i) => ({ id: 'opbulk' + i, op: 'deleteProject', colId: 'x' })) })).status === 400);
  ok('refused: a huge request', (await go('/v1/cloud/edits', { ops: [{ id: 'op000010', op: 'setTrackMeta', trackId: 'tw1', fields: { lyrics: 'x'.repeat(600e3) } }] })).status === 413);
  ok('long text is cut to size', (await J(await go('/v1/cloud/edits', { ops: [{ id: 'op000011', op: 'setTrackMeta', trackId: 'tw1', fields: { lyrics: 'y'.repeat(30000), status: 'final' } }] }))).s === 200 && (await J(await go('/v1/cloud/edits'))).j.ops.find(o => o.id === 'op000011').fields.lyrics.length === 20000);
  const ack = await J(await go('/v1/cloud/edits/ack', { ids: ['op000001', 'op000002', 'nope!', 'op999999'] })); ok('the desktop acks what it applied', ack.s === 200 && ack.j.removed === 2 && ack.j.waiting === 9);
  ok('acked edits are gone, the rest wait', (await J(await go('/v1/cloud/edits'))).j.ops.map(o => o.id).join() === 'op000003,op000004,op000005,op000006,op000007,op000008,op000012,op000013,op000011');
  ok("ack needs sign-in", (await go('/v1/cloud/edits/ack', { ids: ['op000003'] }, null)).status === 401);
  { let added = 9, s = 200; for (let b = 0; s === 200 && b < 12; b++) { const r = await J(await go('/v1/cloud/edits', { ops: Array.from({ length: 200 }, (_, i) => ({ id: 'opcap' + b + '_' + i, op: 'renameProject', colId: 'pw1', name: 'n' + i })) })); s = r.s; if (s === 200) added = r.j.waiting; }
    ok('the log is capped (2000 waiting)', s === 409 && added <= 2000 && (await J(await go('/v1/cloud/edits'))).j.ops.length === added);
    ok('a full log still takes acks', (await J(await go('/v1/cloud/edits/ack', { ids: (await J(await go('/v1/cloud/edits'))).j.ops.map(o => o.id) }))).j.waiting === 0); } }
ok('an app can report an error', (await call('/v1/log', { as: 'u1:fan@example.com', body: { app: 'web', what: 'profile', detail: 'test' } })).s === 200);
ok('phone app page loads', (await (await mf.dispatchFetch('http://x/app')).text()).includes('Your albums, anywhere'));
ok('admin page loads', (await (await mf.dispatchFetch('http://x/admin')).text()).includes('Compass Releases'));
await mf.dispose();
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
