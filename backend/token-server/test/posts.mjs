// Posts and the feed (022, src/posts.js): posting, pictures checked by their bytes, Store release cards, replies, likes,
// privacy (private profiles, blocks both ways), signed-out reading, pagination, deleting and rate limits. Miniflare, D1 and R2 in memory. Run: npm test
import { Miniflare } from 'miniflare';
import { readFileSync } from 'node:fs';

const { privateKey } = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const TOKEN_KEY = JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey));
const mf = new Miniflare({ modules: true, modulesRoot: new URL('../../..', import.meta.url).pathname, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: new URL('../src/index.js', import.meta.url).pathname,
  compatibilityDate: '2024-11-01', d1Databases: ['DB'], r2Buckets: ['FILES'], bindings: { TOKEN_KEY, DEV_AUTH: '1', FIREBASE_PROJECT: 'compass-b7b11', ADMIN_EMAILS: 'admin@example.com' } });
const db = await mf.getD1Database('DB'), r2 = await mf.getR2Bucket('FILES');
for (const st of readFileSync(new URL('../schema.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(st).run();

let fails = 0; const ok = (name, v, info) => { console.log((v ? 'PASS ' : 'FAIL ') + name + (!v && info !== undefined ? '  ' + JSON.stringify(info).slice(0, 400) : '')); if (!v) fails++; };
const call = async (path, { as, body, method } = {}) => { const r = await mf.dispatchFetch('http://x' + path, { method: method || (body ? 'POST' : 'GET'), headers: { ...(as ? { authorization: 'Bearer dev:' + as } : {}), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const ct = r.headers.get('content-type') || ''; let j; if (ct.includes('json')) j = await r.json(); else j = new Uint8Array(await r.arrayBuffer()); return { s: r.status, j, h: r.headers }; };
const A = 'ua:a@example.com', B = 'ub:b@example.com', C = 'uc:c@example.com', D = 'ud:d@example.com', E = 'ue:e@example.com', ADMIN = 'a1:admin@example.com', NOH = 'un:n@example.com';

/* pictures: real headers, made here */
const b64 = b => Buffer.from(b).toString('base64');
const png = (w, h, pad = 0) => { const b = new Uint8Array(33 + pad); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]); const dv = new DataView(b.buffer); dv.setUint32(16, w); dv.setUint32(20, h); return b; };
const jpg = (w, h) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);
const webp = (w, h, animated) => { const b = new Uint8Array(40), s = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0)); s(0, 'RIFF'); new DataView(b.buffer).setUint32(4, 32, true); s(8, 'WEBP');
  if (animated) { s(12, 'VP8X'); b[20] = 0x02; return b; }
  s(12, 'VP8L'); b[20] = 0x2f; const v = ((w - 1) & 0x3fff) | (((h - 1) & 0x3fff) << 14); new DataView(b.buffer).setUint32(21, v >>> 0, true); return b; };
const gif = new TextEncoder().encode('GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!');
const data = (type, b) => ({ data: `data:image/${type};base64,${b64(b)}` });

// profiles: a, b, c, e public; d private; "un" has no username
for (const [u, h] of [[A, 'alice'], [B, 'bob'], [C, 'cara'], [D, 'dana'], [E, 'eve']]) await call('/v1/me/handle', { as: u, body: { handle: h } });
await call('/v1/me/profile', { as: A, method: 'PUT', body: { name: 'Alice A' } });
await call('/v1/me/profile', { as: D, method: 'PUT', body: { private: true } });
await call('/v1/me/profile', { as: NOH });
await db.prepare("UPDATE profiles SET verified = 1 WHERE handle = 'alice'").run();
await call('/v1/admin/release', { as: ADMIN, body: { id: 'movie', title: 'Movie', artist: 'sxteen ways', free: true, listed: true } });
await call('/v1/admin/release', { as: ADMIN, body: { id: 'draft', title: 'Draft', artist: 'sxteen ways', free: true } });

/* ---------- posting ---------- */
ok('signed out: the feed is 401', (await call('/v1/feed')).s === 401);
ok('signed out: posting is 401', (await call('/v1/posts', { body: { text: 'hi' } })).s === 401);
ok('no username yet: posting asks for one', (await call('/v1/posts', { as: NOH, body: { text: 'hi' } })).s === 409);
let r = await call('/v1/posts', { as: A, body: { text: '  Hello Compass\r\nsecond line  ' } });
const p1 = r.j.post;
ok('a text post', r.s === 200 && r.j.ok && p1 && /^[A-Za-z0-9_-]{16}$/.test(p1.id) && p1.text === 'Hello Compass\nsecond line', r.j);
ok('the post shape', p1 && p1.author.handle === 'alice' && p1.author.name === 'Alice A' && p1.author.verified === true && p1.author.avatar === null && Array.isArray(p1.media) && p1.media.length === 0
  && p1.release === null && p1.reply_to === null && typeof p1.created === 'number' && p1.likes === 0 && p1.liked === false && p1.replies === 0, p1);
ok('500 characters is fine', (await call('/v1/posts', { as: E, body: { text: '🎵'.repeat(500) } })).s === 200);
ok('501 characters is refused', (await call('/v1/posts', { as: E, body: { text: 'x'.repeat(501) } })).s === 400);
ok('an empty post is refused', (await call('/v1/posts', { as: E, body: { text: '   ' } })).s === 400);
ok('control characters are refused', (await call('/v1/posts', { as: E, body: { text: 'a\u0007b' } })).s === 400);
ok('text must be text', (await call('/v1/posts', { as: E, body: { text: 5 } })).s === 400);

/* ---------- pictures ---------- */
r = await call('/v1/posts', { as: A, body: { text: 'pics', media: [data('png', png(640, 480)), data('jpeg', jpg(1200, 800)), data('webp', webp(300, 200))] } });
const p2 = r.j.post;
ok('three pictures (PNG, JPEG, WebP) with their sizes', r.s === 200 && p2.media.length === 3 && p2.media[0].w === 640 && p2.media[0].h === 480 && p2.media[1].w === 1200 && p2.media[1].h === 800 && p2.media[2].w === 300 && p2.media[2].h === 200, r.j);
ok('picture links are under /v1/pub/posts/<uid>/', p2 && p2.media.every(x => /^\/v1\/pub\/posts\/ua\/[a-f0-9]{24}\.(png|jpg|webp)$/.test(x.url)), p2 && p2.media);
{ const g = await call(p2.media[0].url);
  ok('a picture is served signed out, cached for a year, as its real type', g.s === 200 && g.h.get('content-type') === 'image/png' && /max-age=31536000/.test(g.h.get('cache-control')) && g.h.get('x-content-type-options') === 'nosniff' && g.j.length === 33);
  ok('it is stored in R2 under pub/posts/<uid>/', !!(await r2.head(p2.media[0].url.slice(4)))); }
ok('an unknown picture is 404', (await call('/v1/pub/posts/ua/0123456789abcdef01234567.png')).s === 404);
ok('a picture path that does not fit is 404', (await call('/v1/pub/posts/ua/../x.png')).s === 404);
r = await call('/v1/posts', { as: A, body: { media: [data('jpeg', png(100, 100))] } });
ok('the bytes decide the type, not the label (a PNG called JPEG is kept as PNG)', r.s === 200 && /\.png$/.test(r.j.post.media[0].url), r.j);
ok('five pictures are refused', (await call('/v1/posts', { as: E, body: { media: Array(5).fill(data('png', png(10, 10))) } })).s === 400);
ok('a GIF labelled PNG is refused (415)', (await call('/v1/posts', { as: E, body: { media: [data('png', gif)] } })).s === 415);
ok('an animated WebP is refused (415)', (await call('/v1/posts', { as: E, body: { media: [data('webp', webp(10, 10, true))] } })).s === 415);
ok('an SVG is refused', (await call('/v1/posts', { as: E, body: { media: [{ data: 'data:image/svg+xml;base64,' + b64(new TextEncoder().encode('<svg/>')) }] } })).s === 400);
ok('a link instead of a picture is refused', (await call('/v1/posts', { as: E, body: { media: [{ data: 'https://example.com/x.png' }] } })).s === 400);
ok('random bytes are refused (415)', (await call('/v1/posts', { as: E, body: { media: [data('png', crypto.getRandomValues(new Uint8Array(64)))] } })).s === 415);
ok('a picture over 1.5 MB is refused (413)', (await call('/v1/posts', { as: E, body: { media: [data('png', png(100, 100, 1.6 * 1024 * 1024))] } })).s === 413);
ok('a picture of 1.4 MB is fine', (await call('/v1/posts', { as: E, body: { media: [data('png', png(100, 100, 1.4 * 1024 * 1024))] } })).s === 200);
ok('a zero-sized picture is refused', (await call('/v1/posts', { as: E, body: { media: [data('png', png(0, 10))] } })).s === 400);
ok('a refused post leaves no pictures behind', (await r2.list({ prefix: 'pub/posts/ue/' })).objects.length === 1);

/* ---------- album cards ---------- */
r = await call('/v1/posts', { as: B, body: { text: 'listen', release: 'movie' } });
const pb = r.j.post;
ok('a post with a Store album card', r.s === 200 && pb.release && pb.release.id === 'movie' && pb.release.title === 'Movie' && pb.release.artist === 'sxteen ways' && pb.release.cover === null, r.j);
ok('an album that is not in the Store is refused', (await call('/v1/posts', { as: B, body: { text: 'x', release: 'draft' } })).s === 400);
ok('an unknown album is refused', (await call('/v1/posts', { as: B, body: { text: 'x', release: 'nope' } })).s === 400);
ok('an album card alone is a post', (await call('/v1/posts', { as: B, body: { release: 'movie' } })).s === 200);

/* ---------- the feed: you and the people you follow ---------- */
r = await call('/v1/follow/alice', { as: B, body: {} }); ok('bob follows alice', r.s === 200 && r.j.following === 'ok', r.j);
let f = await call('/v1/feed', { as: B });
ok('your feed has your posts and those of people you follow, newest first', f.s === 200 && f.j.posts.some(x => x.author.handle === 'alice') && f.j.posts.some(x => x.author.handle === 'bob') && f.j.posts.every((x, i, a) => i === 0 || a[i - 1].created >= x.created), f.j);
ok('nobody else is in it', f.j.posts.every(x => ['alice', 'bob'].includes(x.author.handle)));
ok('a feed that fits one page has no next', f.j.next === null);
f = await call('/v1/feed', { as: C });
ok('someone who follows nobody sees only their own (none)', f.s === 200 && f.j.posts.length === 0 && f.j.next === null);

/* ---------- private profiles ---------- */
r = await call('/v1/posts', { as: D, body: { text: 'for followers only' } }); const pd = r.j.post;
ok('a private profile can post', r.s === 200);
ok('its own feed has it', (await call('/v1/feed', { as: D })).j.posts.some(x => x.id === pd.id));
ok('its posts are private signed out', (await call('/v1/u/dana/posts')).s === 403);
ok('and to someone who does not follow', (await call('/v1/u/dana/posts', { as: C })).s === 403);
ok('a single private post is hidden signed out', (await call('/v1/posts/' + pd.id)).s === 404);
await call('/v1/follow/dana', { as: A, body: {} });
ok('a pending request does not show them', !(await call('/v1/feed', { as: A })).j.posts.some(x => x.id === pd.id) && (await call('/v1/u/dana/posts', { as: A })).s === 403);
ok('nor can a pending follower like or reply', (await call('/v1/posts/' + pd.id + '/like', { as: A, body: {} })).s === 404 && (await call('/v1/posts', { as: A, body: { text: 'hi', reply_to: pd.id } })).s === 404);
await call('/v1/me/requests/ua', { as: D, body: { action: 'approve' } });
ok('once approved, they are in the follower\'s feed', (await call('/v1/feed', { as: A })).j.posts.some(x => x.id === pd.id));
ok('and on the profile for them', (await call('/v1/u/dana/posts', { as: A })).j.posts.length === 1);
ok('and the profile itself sees them', (await call('/v1/u/dana/posts', { as: D })).j.posts.length === 1);

/* ---------- public profiles: readable signed out ---------- */
r = await call('/v1/u/alice/posts');
ok('a public profile\'s posts, signed out', r.s === 200 && r.j.posts.length === 3 && r.j.posts.every(x => x.author.handle === 'alice' && x.liked === false), r.j);
ok('handles are case-insensitive and take @', (await call('/v1/u/%40ALICE/posts')).j.posts.length === 3);
ok('an unknown profile is 404', (await call('/v1/u/nobody/posts')).s === 404);
ok('a single public post, signed out', (await call('/v1/posts/' + p1.id)).s === 200);
ok('the profile routes still work beside posts', (await call('/v1/u/alice')).s === 200 && (await call('/v1/u/alice/followers')).s === 200);

/* ---------- likes ---------- */
r = await call('/v1/posts/' + p1.id + '/like', { as: B, body: {} });
ok('like', r.s === 200 && r.j.liked === true && r.j.likes === 1, r.j);
ok('liking twice counts once', (await call('/v1/posts/' + p1.id + '/like', { as: B, body: {} })).j.likes === 1);
await call('/v1/posts/' + p1.id + '/like', { as: C, body: {} });
f = await call('/v1/feed', { as: B });
ok('the feed says you liked it, with the count', (x => x && x.liked === true && x.likes === 2)(f.j.posts.find(x => x.id === p1.id)));
ok('someone else\'s view says they did not', (await call('/v1/posts/' + p1.id, { as: A })).j.post.liked === false);
r = await call('/v1/posts/' + p1.id + '/like', { as: B, method: 'DELETE' });
ok('unlike', r.s === 200 && r.j.liked === false && r.j.likes === 1);
ok('unliking again changes nothing', (await call('/v1/posts/' + p1.id + '/like', { as: B, method: 'DELETE' })).j.likes === 1);
ok('signed out cannot like', (await call('/v1/posts/' + p1.id + '/like', { body: {} })).s === 401);
ok('liking an unknown post is 404', (await call('/v1/posts/AAAAAAAAAAAAAAAA/like', { as: B, body: {} })).s === 404);

/* ---------- replies ---------- */
r = await call('/v1/posts', { as: B, body: { text: 'nice one', reply_to: p1.id } }); const rp = r.j.post;
ok('a reply', r.s === 200 && rp.reply_to === p1.id, r.j);
await call('/v1/posts', { as: C, body: { text: 'agreed', reply_to: p1.id } });
r = await call('/v1/posts/' + p1.id);
ok('the post counts its replies and lists them oldest first', r.j.post.replies === 2 && r.j.replies.length === 2 && r.j.replies[0].id === rp.id && r.j.replies[1].author.handle === 'cara', r.j);
ok('replies stay out of the feed', !(await call('/v1/feed', { as: B })).j.posts.some(x => x.reply_to));
ok('and out of the profile list', !(await call('/v1/u/bob/posts')).j.posts.some(x => x.reply_to));
ok('replying to an unknown post is 404', (await call('/v1/posts', { as: B, body: { text: 'x', reply_to: 'AAAAAAAAAAAAAAAA' } })).s === 404);
ok('a bad reply id is refused', (await call('/v1/posts', { as: B, body: { text: 'x', reply_to: '../x' } })).s === 404);

/* ---------- blocks hide posts both ways ---------- */
await call('/v1/block/bob', { as: A, body: {} });
ok('blocked: their profile posts are 404 to the blocked person', (await call('/v1/u/alice/posts', { as: B })).s === 404);
ok('the blocker gets "you blocked them"', (await call('/v1/u/bob/posts', { as: A })).s === 403);
ok('the blocked person cannot open, like or reply to a post', (await call('/v1/posts/' + p1.id, { as: B })).s === 404 && (await call('/v1/posts/' + p1.id + '/like', { as: B, body: {} })).s === 404 && (await call('/v1/posts', { as: B, body: { text: 'x', reply_to: p1.id } })).s === 404);
ok('the blocker cannot open the blocked person\'s post either', (await call('/v1/posts/' + pb.id, { as: A })).s === 404);
ok('the blocked person\'s reply is hidden from the blocker', !(await call('/v1/posts/' + p1.id, { as: A })).j.replies.some(x => x.author.handle === 'bob'));
ok('but others still see it', (await call('/v1/posts/' + p1.id, { as: C })).j.replies.some(x => x.author.handle === 'bob'));
await db.prepare("INSERT OR IGNORE INTO follows (follower, followee, at, state) VALUES ('ub', 'ua', 1, 'ok')").run(); // a follow left over across a block
ok('a feed never shows a blocked author, even with a follow left over', !(await call('/v1/feed', { as: B })).j.posts.some(x => x.author.handle === 'alice'));
await db.prepare("DELETE FROM follows WHERE follower = 'ub' AND followee = 'ua'").run();
await call('/v1/block/bob', { as: A, method: 'DELETE' });
ok('unblocked: visible again', (await call('/v1/posts/' + p1.id, { as: B })).s === 200);

/* ---------- pagination ---------- */
{ const st = []; for (let i = 0; i < 45; i++) st.push(db.prepare('INSERT INTO posts (id, uid, text, created) VALUES (?, ?, ?, ?)').bind('pg' + String(i).padStart(14, '0'), 'uc', 'page ' + i, 1000 + Math.floor(i / 3))); await db.batch(st); // ties on created: the id breaks them
  const seen = []; let cur = '', pages = 0;
  for (;;) { const x = await call('/v1/u/cara/posts' + (cur ? '?cursor=' + encodeURIComponent(cur) : ''), { as: C }); pages++; seen.push(...x.j.posts.map(p => p.id)); if (!x.j.next || pages > 10) break; cur = x.j.next; }
  ok('pages of 20 walk every post once, newest first', pages === 3 && seen.length === 45 && new Set(seen).size === 45 && seen[0] === 'pg' + String(44).padStart(14, '0') && seen[44] === 'pg' + String(0).padStart(14, '0'), { pages, n: seen.length });
  const f1 = await call('/v1/feed', { as: C }); ok('the feed pages too', f1.j.posts.length === 20 && !!f1.j.next);
  const f2 = await call('/v1/feed?cursor=' + encodeURIComponent(f1.j.next), { as: C }); ok('the next page carries on where the first stopped', f2.j.posts.length === 20 && !f2.j.posts.some(x => f1.j.posts.some(y => y.id === x.id)));
  ok('a bad cursor starts from the top', (await call('/v1/feed?cursor=zzz', { as: C })).j.posts[0].id === f1.j.posts[0].id); }

/* ---------- deleting ---------- */
ok('someone else cannot delete your post', (await call('/v1/posts/' + p2.id, { as: C, method: 'DELETE' })).s === 403);
ok('signed out cannot delete', (await call('/v1/posts/' + p2.id, { method: 'DELETE' })).s === 401);
const keys = p2.media.map(x => x.url.slice(4));
await call('/v1/posts/' + p2.id + '/like', { as: C, body: {} });
r = await call('/v1/posts/' + p2.id, { as: A, method: 'DELETE' });
ok('the author deletes a post', r.s === 200 && (await call('/v1/posts/' + p2.id)).s === 404);
ok('its pictures are deleted from R2', (await Promise.all(keys.map(k => r2.head(k)))).every(x => !x));
ok('its likes go with it', !(await db.prepare('SELECT 1 FROM post_likes WHERE post = ?').bind(p2.id).first()));
r = await call('/v1/posts/' + rp.id, { as: B, method: 'DELETE' });
ok('deleting a reply lowers its post\'s count', r.s === 200 && (await call('/v1/posts/' + p1.id)).j.post.replies === 1);
ok('an admin can delete anyone\'s post', (await call('/v1/posts/' + pb.id, { as: ADMIN, method: 'DELETE' })).s === 200 && (await call('/v1/posts/' + pb.id)).s === 404);
ok('deleting an unknown post is 404', (await call('/v1/posts/AAAAAAAAAAAAAAAA', { as: A, method: 'DELETE' })).s === 404);
ok('a private post someone cannot see is 404 to them, not 403', (await call('/v1/posts/' + pd.id, { as: C, method: 'DELETE' })).s === 404);

/* ---------- a deleted profile's posts disappear from lists ---------- */
await call('/v1/me/profile', { as: E, method: 'DELETE' });
ok('posts of a deleted profile are not shown', (await call('/v1/u/eve/posts')).s === 404 && !(await call('/v1/feed', { as: E })).j.posts.length);

/* ---------- rate limit ---------- */
{ let last = 0; for (let i = 0; i < 31; i++) last = (await call('/v1/posts', { as: C, body: { text: 'flood ' + i } })).s;
  ok('posting is rate-limited (30 an hour)', last === 429); }

console.log(fails ? `\n${fails} failed` : '\nall passed'); await mf.dispose(); process.exit(fails ? 1 : 0);
