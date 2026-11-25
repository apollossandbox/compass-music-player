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
ok('a draft album cannot be claimed', (await call('/v1/claim', { as: 'u1:fan@example.com', body: { release: 'rare' } })).s === 404);
await call('/v1/admin/release', { as: 'a1:admin@example.com', body: { id: 'rare', title: 'Rare', artist: 'sxteen ways', size: 2, listed: true } });
ok('paid album cannot be claimed free', (await call('/v1/claim', { as: 'u1:fan@example.com', body: { release: 'rare' } })).s === 402);
await call('/v1/admin/release', { as: 'a1:admin@example.com', body: { id: 'rare', title: 'Rare', artist: 'sxteen ways', size: 2 } });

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
    const p1 = await (await go('/v1/cloud/mpu/1?key=big1&id=' + encodeURIComponent(st.id), { method: 'PUT', body: new Uint8Array(5 * 1024 * 1024).fill(7), headers: { 'content-length': String(5 * 1024 * 1024) } })).json();
    const p2 = await (await go('/v1/cloud/mpu/2?key=big1&id=' + encodeURIComponent(st.id), { method: 'PUT', body: new Uint8Array(1024 * 1024 + 3).fill(9), headers: { 'content-length': String(1024 * 1024 + 3) } })).json();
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
ok('an app can report an error', (await call('/v1/log', { as: 'u1:fan@example.com', body: { app: 'web', what: 'profile', detail: 'test' } })).s === 200);
ok('phone app page loads', (await (await mf.dispatchFetch('http://x/app')).text()).includes('Your albums and projects, anywhere'));
ok('admin page loads', (await (await mf.dispatchFetch('http://x/admin')).text()).includes('Compass Releases'));
{ // link sharing: a song or a project gets a link that plays in any browser
  const O = 'sh1:owner@example.com', X = 'sh2:other@example.com', H = as => ({ authorization: 'Bearer dev:' + as });
  const req = (path, { as, method = 'GET', body, headers } = {}) => mf.dispatchFetch('http://x' + path, { method, headers: { ...(as ? H(as) : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...(headers || {}) }, body: body ? JSON.stringify(body) : undefined });
  const J = async (path, o) => { const r = await req(path, o); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { s: r.status, j, r }; };
  const up = (k, data, type) => mf.dispatchFetch('http://x/v1/cloud/file/' + encodeURIComponent(k), { method: 'PUT', headers: { ...H(O), 'content-type': type }, body: data });
  ok('owner uploads songs and a cover', (await up('trkA', '0123456789', 'audio/mpeg')).status === 200 && (await up('trkB', 'RIFFsecond', 'audio/wav')).status === 200 && (await up('art:c1', 'PNGCOVER', 'image/png')).status === 200);
  const item = { id: 't1', title: 'First <Song>', key: 'trkA', dur: 61, w: 'AAAAzzzz0000____' };
  ok('signed out cannot make links', (await J('/v1/shares', { method: 'POST', body: { kind: 'track', ref: 't1', items: [item] } })).s === 401);
  { const r = await J('/v1/shares', { as: O, method: 'POST', body: { kind: 'track', ref: 't1', title: 'First <Song>', items: [{ ...item, key: 'nope' }] } }); ok('a song that is not in the cloud is refused, with what is missing', r.s === 409 && r.j.missing.join() === 'nope'); }
  ok("someone else's cloud file can't be shared", (await J('/v1/shares', { as: X, method: 'POST', body: { kind: 'track', ref: 't1', items: [item] } })).s === 409);
  const c1 = await J('/v1/shares', { as: O, method: 'POST', body: { kind: 'track', ref: 't1', title: 'First <Song>', artist: 'Owner', cover: 'art:c1', items: [item], skin: 'dk' } });
  const sh = c1.j.share; ok('owner makes a song link', c1.s === 200 && /^[A-Za-z0-9_-]{10,12}$/.test(sh.id) && sh.url === 'http://x/s/' + sh.id && !sh.allowDownload && !sh.requireAccount && !sh.disabled);
  { const again = await J('/v1/shares', { as: O, method: 'POST', body: { kind: 'track', ref: 't1', title: 'First Song v2', items: [{ ...item, w: undefined, title: 'First Song v2' }] } }); ok('asking again returns the same link (and keeps its waveform)', again.j.share.id === sh.id && again.j.existing && again.j.share.items[0].title === 'First Song v2' && again.j.share.items[0].w === item.w); }
  ok('owner looks the link up by song', (await J('/v1/shares?ref=t1&kind=track', { as: O })).j.share.id === sh.id);
  ok('nobody else finds it', (await J('/v1/shares?ref=t1', { as: X })).j.share === null);
  ok("someone else can't change it", (await J('/v1/shares/' + sh.id, { as: X, method: 'PATCH', body: { allowDownload: true } })).s === 404);
  ok("someone else can't reset or turn it off", (await J('/v1/shares/' + sh.id + '/reset', { as: X, method: 'POST' })).s === 404 && (await J('/v1/shares/' + sh.id, { as: X, method: 'DELETE' })).s === 404);
  { const pg = await req('/s/' + sh.id), h = await pg.text(); ok('the share page plays in any browser', pg.status === 200 && h.includes('First Song v2') && h.includes('og:image') && h.includes('/s/' + sh.id + '/cover') && h.includes('Made with Compass Music Player') && h.includes('data-skin="dk"') && !/untitled/i.test(h.replace(/'Untitled'/g, ''))); }
  { const r = await J('/s/' + sh.id + '/meta'); ok('meta lists the song with a play address, never cached', r.s === 200 && r.j.items.length === 1 && r.j.items[0].src === '/s/' + sh.id + '/a/0' && r.j.items[0].dl === null && r.r.headers.get('cache-control') === 'no-store'); }
  { const a = await req('/s/' + sh.id + '/a/0'); ok('audio plays', a.status === 200 && (await a.text()) === '0123456789' && a.headers.get('accept-ranges') === 'bytes' && a.headers.get('content-type') === 'audio/mpeg');
    const r1 = await req('/s/' + sh.id + '/a/0', { headers: { range: 'bytes=2-4' } }); ok('audio seeks (Range)', r1.status === 206 && (await r1.text()) === '234' && r1.headers.get('content-range') === 'bytes 2-4/10');
    const r2 = await req('/s/' + sh.id + '/a/0', { headers: { range: 'bytes=7-' } }); ok('open-ended Range', r2.status === 206 && (await r2.text()) === '789');
    const r3 = await req('/s/' + sh.id + '/a/0', { headers: { range: 'bytes=-3' } }); ok('suffix Range', r3.status === 206 && (await r3.text()) === '789');
    ok('Range past the end is refused', (await req('/s/' + sh.id + '/a/0', { headers: { range: 'bytes=50-60' } })).status === 416);
    ok('no such song', (await req('/s/' + sh.id + '/a/5')).status === 404); }
  { const cv = await req('/s/' + sh.id + '/cover'); ok('the cover is public and cacheable', cv.status === 200 && (await cv.text()) === 'PNGCOVER' && /max-age=\d{4,}/.test(cv.headers.get('cache-control'))); }
  ok('downloads are off by default', (await req('/s/' + sh.id + '/d/0')).status === 403);
  ok('owner allows downloads (PUT works like PATCH)', (await J('/v1/shares/' + sh.id, { as: O, method: 'PUT', body: { allowDownload: true } })).j.share.allowDownload === true);
  { const d = await req('/s/' + sh.id + '/d/0'); ok('download comes as a file named after the song', d.status === 200 && /attachment/.test(d.headers.get('content-disposition')) && /First Song v2\.mp3/.test(d.headers.get('content-disposition')) && (await d.text()) === '0123456789');
    ok('meta offers the download', (await J('/s/' + sh.id + '/meta')).j.items[0].dl === '/s/' + sh.id + '/d/0'); }
  ok('a play is counted', (await J('/s/' + sh.id + '/play', { method: 'POST', body: { n: 0 } })).s === 200 && (await J('/s/' + sh.id + '/play', { method: 'POST', body: { n: 0 } })).s === 200 && (await J('/v1/shares?ref=t1', { as: O })).j.share.plays === 2);
  // only people signed in
  ok('owner limits the link to people signed in', (await J('/v1/shares/' + sh.id, { as: O, method: 'PATCH', body: { requireAccount: true } })).j.share.requireAccount === true);
  { const m0 = await J('/s/' + sh.id + '/meta'); ok('signed out: the page shows what it is, but no audio', m0.s === 200 && m0.j.requireAccount && !m0.j.signedIn && m0.j.items[0].title === 'First Song v2' && !m0.j.items[0].src);
    ok('signed out: audio, download and play count are refused', (await req('/s/' + sh.id + '/a/0')).status === 401 && (await req('/s/' + sh.id + '/d/0')).status === 401 && (await J('/s/' + sh.id + '/play', { method: 'POST', body: {} })).s === 401);
    const m1 = await J('/s/' + sh.id + '/meta', { as: X }); const src = m1.j.items[0].src; ok('signed in: a play pass comes with the audio address', m1.j.signedIn && /\?t=/.test(src));
    const a1 = await req(src, { headers: { range: 'bytes=0-1' } }); ok('the pass plays (and seeks)', a1.status === 206 && (await a1.text()) === '01');
    ok('a changed pass is refused', (await req(src.slice(0, -4) + 'AAAA')).status === 401);
    ok('a sign-in header works too', (await req('/s/' + sh.id + '/a/0', { as: X })).status === 200);
    // reset: a new address, the old one (and its passes) stop working
    const rs = await J('/v1/shares/' + sh.id + '/reset', { as: O, method: 'POST' }); const nid = rs.j.share && rs.j.share.id;
    ok('reset gives a new link', rs.s === 200 && nid && nid !== sh.id && rs.j.old === sh.id);
    { const old = await req('/s/' + sh.id), h = await old.text(); ok('the old link is off', old.status === 404 && h.includes('This link is off')); }
    ok("the old link's audio and meta are gone", (await req('/s/' + sh.id + '/a/0')).status === 404 && (await req('/s/' + sh.id + '/meta')).status === 404);
    ok("the old pass doesn't open the new link", (await req('/s/' + nid + '/a/0?t=' + src.split('?t=')[1])).status === 401);
    ok('the new link keeps its settings and plays', (await J('/v1/shares?ref=t1', { as: O })).j.share.id === nid && (await req('/s/' + nid + '/a/0', { as: X })).status === 200);
    // turn it off and on
    ok('owner turns the link off', (await J('/v1/shares/' + nid, { as: O, method: 'DELETE' })).j.share.disabled === true);
    { const off = await req('/s/' + nid), h = await off.text(); ok('a turned-off link shows the off page', off.status === 410 && h.includes('This link is off') && !h.includes('First Song')); }
    ok('a turned-off link plays nothing', (await req('/s/' + nid + '/a/0', { as: X })).status === 410 && (await req('/s/' + nid + '/meta')).status === 410 && (await req('/s/' + nid + '/cover')).status === 410);
    ok('owner turns it back on', (await J('/v1/shares/' + nid, { as: O, method: 'PATCH', body: { disabled: false, requireAccount: false } })).j.share.disabled === false && (await req('/s/' + nid + '/a/0')).status === 200); }
  // a whole project
  { const items = [{ id: 'a', title: 'One', key: 'trkA', dur: 10 }, { id: 'b', title: 'Two', key: 'trkB', dur: 20, ext: 'wav' }];
    const p = await J('/v1/shares', { as: O, method: 'POST', body: { kind: 'project', ref: 'p1', title: 'The Project', artist: 'Owner', items } }); ok('owner shares a project', p.s === 200 && p.j.share.kind === 'project' && p.j.share.items.length === 2);
    const h = await (await req('/s/' + p.j.share.id)).text(); ok('the project page has a tracklist', h.includes('The Project') && h.includes('2 songs') && h.includes('id="list"'));
    const m = await J('/s/' + p.j.share.id + '/meta'); ok('project meta lists songs in order', m.j.items.map(x => x.title).join() === 'One,Two' && m.j.items[1].src === '/s/' + p.j.share.id + '/a/1');
    const b = await req('/s/' + p.j.share.id + '/a/1'); ok('second song plays as WAV', b.status === 200 && b.headers.get('content-type') === 'audio/wav' && (await b.text()) === 'RIFFsecond');
    ok('songs can be reordered', (await J('/v1/shares/' + p.j.share.id, { as: O, method: 'PATCH', body: { items: [items[1], items[0]] } })).j.share.items[0].title === 'Two');
    ok('a song link shares one song', (await J('/v1/shares', { as: O, method: 'POST', body: { kind: 'track', ref: 't9', items } })).s === 400);
    ok('an unknown link shows the off page', (await req('/s/NoSuchLink1')).status === 404); }
  { // an owner's file can never run as a web page on this site
    await up('evil', '<script>alert(1)</script>', 'text/html'); await up('art:evil', '<script>alert(1)</script>', 'text/html');
    const e = await J('/v1/shares', { as: O, method: 'POST', body: { kind: 'track', ref: 'ev', cover: 'art:evil', items: [{ id: 'ev', title: 'Evil', key: 'evil' }] } });
    const a = await req('/s/' + e.j.share.id + '/a/0'), c = await req('/s/' + e.j.share.id + '/cover');
    ok('files are served as audio or images only, never as pages', a.headers.get('content-type') === 'audio/mpeg' && a.headers.get('x-content-type-options') === 'nosniff' && /sandbox/.test(a.headers.get('content-security-policy')) && c.headers.get('content-type') === 'application/octet-stream'); }
}
await mf.dispose();
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
