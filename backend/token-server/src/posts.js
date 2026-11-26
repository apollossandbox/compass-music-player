// Posts for the Social page, like X (migration 022). Kept in D1; pictures in R2 under pub/posts/<uid>/<random>.<ext>.
// Who sees a post follows its author's profile (src/profiles.js): a public profile's posts are readable by anyone, signed out
// too; a private profile's only by its approved followers and itself. A block (either way) hides posts both ways.
//   POST   /v1/posts {text, media: [{data: 'data:image/(webp|jpeg|png);base64,...'}], release?, reply_to?}   → { ok, post }   (signed in, needs a @handle)
//          text up to 500 characters; up to 4 pictures of up to 1.5 MB each (checked by their bytes, not their names); release = a listed Store release
//   GET    /v1/feed?cursor=                  → { posts, next }: your posts and those of people you follow (approved), newest first   (signed in)
//   GET    /v1/u/:handle/posts?cursor=       → { posts, next }: someone's posts, newest first                                       (optional)
//   GET    /v1/posts/:id                     → { post, replies } (replies oldest first)                                             (optional)
//   DELETE /v1/posts/:id                     the author or an admin; its pictures and likes go with it
//   POST   /v1/posts/:id/like, DELETE /v1/posts/:id/like   → { ok, liked, likes }
//   GET    /v1/pub/posts/:uid/:file          a post's picture, cached for a year                                                    (public)
// A post: { id, author: { handle, name, avatar, verified }, text, media: [{ url, w, h }], release: { id, title, artist, cover } | null,
//           reply_to, created, likes, liked, replies }. Lists and replies leave out replies (feed, profile) and authors without a @handle.
import { pngSize, jpegSize, webpSize, getProfileByHandle, relation } from './profiles.js';
import { artistNames } from './artists.js';
import { hit, clientIp, slowDown } from './limits.js';

export const MAX_TEXT = 500, MAX_MEDIA = 4, MAX_PIC = 1.5 * 1024 * 1024, PAGE = 20, MAX_REPLIES = 200, MAX_SIDE = 8192;
const EXT_TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
const MAX_BODY = MAX_MEDIA * (Math.ceil(MAX_PIC * 4 / 3) + 64) + 16 * 1024; // four base64 pictures and the text
const CTRL = /[\u0000-\u0009\u000b-\u001f\u007f]/;
const rand = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
const newId = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12)))).replace(/\+/g, '-').replace(/\//g, '_');
const idOk = s => typeof s === 'string' && /^[A-Za-z0-9_-]{16}$/.test(s);
const dec = s => { try { return decodeURIComponent(s); } catch (e) { return null; } };
const pic = k => k ? '/v1/' + k : null;

async function readCapped(req, max) { // the body, or null when it is bigger than max
  const cl = req.headers.get('content-length'); if (cl != null && +cl > max) { if (req.body) req.body.cancel().catch(() => {}); return null; }
  if (!req.body) return new Uint8Array(0);
  const rd = req.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.byteLength; if (n > max) { rd.cancel().catch(() => {}); return null; } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.byteLength; } return out;
}
/** A picture from a data: URL: its bytes, size and kind, or { error }. The bytes decide the kind, never the label. */
export function readPicture(d) {
  const m = typeof d === 'string' && d.match(/^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return { error: 'Each picture must be a WebP, JPEG or PNG data: URL' };
  if (Math.floor(m[2].length * 3 / 4) > MAX_PIC + 3) return { error: 'Keep each picture under 1.5 MB', status: 413 };
  let b; try { b = Uint8Array.from(atob(m[2].replace(/\s+/g, '')), c => c.charCodeAt(0)); } catch (e) { return { error: 'That picture is not valid base64' }; }
  if (b.byteLength > MAX_PIC) return { error: 'Keep each picture under 1.5 MB', status: 413 };
  const sz = (w => w && { ...w, ext: 'webp' })(webpSize(b)) || pngSize(b) || jpegSize(b);
  if (!sz) return { error: 'Use a WebP, JPEG or PNG picture', status: 415 };
  if (sz.animated) return { error: 'Animated pictures are not supported', status: 415 };
  if (!(sz.w > 0 && sz.h > 0 && sz.w <= MAX_SIDE && sz.h <= MAX_SIDE)) return { error: 'That picture is too large (up to 8192 pixels a side)' };
  return { bytes: b, w: sz.w, h: sz.h, ext: sz.ext };
}
/** Text of a post: trimmed, newlines kept, up to 500 characters. */
export function cleanText(v) {
  if (v == null) return { value: '' };
  if (typeof v !== 'string') return { error: 'The text must be text' };
  const t = v.replace(/\r\n?/g, '\n').trim();
  if (CTRL.test(t)) return { error: 'The text has characters that aren\'t allowed' };
  if ([...t].length > MAX_TEXT) return { error: `A post can be up to ${MAX_TEXT} characters` };
  return { value: t };
}
// cursors: "<created>-<id>", newest first
const cursorOf = s => { const c = String(s || '').match(/^(\d{1,16})-([A-Za-z0-9_-]{16})$/); return c ? [+c[1], c[2]] : [Number.MAX_SAFE_INTEGER, '~']; };

// the columns every list reads: the post, its author's card, and whether the viewer liked it
const COLS = `x.*, p.handle a_handle, p.name a_name, p.avatar a_avatar, p.verified a_verified, EXISTS(SELECT 1 FROM post_likes l WHERE l.post = x.id AND l.uid = ?1) a_liked`;
// nobody sees posts across a block, whichever side made it
const NOBLOCK = `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.uid = ?1 AND b.blocked = x.uid) OR (b.uid = x.uid AND b.blocked = ?1))`;
// a private author's posts: to approved followers and to the author
const SEEN = `(p.private = 0 OR x.uid = ?1 OR EXISTS (SELECT 1 FROM follows f WHERE f.follower = ?1 AND f.followee = x.uid AND f.state = 'ok'))`;

async function releasesOf(env, ids) {
  const want = [...new Set(ids.filter(Boolean))]; if (!want.length) return {};
  const rows = (await env.DB.prepare('SELECT id, title, artist, cover, updated, artist_user FROM releases WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(want)).all()).results;
  const names = await artistNames(env, rows.map(r => r.artist_user)), out = {};
  for (const r of rows) out[r.id] = { id: r.id, title: r.title, artist: names[r.artist_user] || r.artist, cover: r.cover ? `/v1/store/${encodeURIComponent(r.id)}/cover?v=${r.updated || 0}` : null };
  return out;
}
async function postsOut(env, rows) {
  const rels = await releasesOf(env, rows.map(r => r.release));
  return rows.map(r => ({ id: r.id, author: { handle: r.a_handle, name: r.a_name || '', avatar: pic(r.a_avatar), verified: !!r.a_verified }, text: r.text,
    media: (() => { try { return (JSON.parse(r.media || '[]') || []).map(m => ({ url: pic(m.key), w: m.w, h: m.h })); } catch (e) { return []; } })(),
    release: r.release ? rels[r.release] || null : null, reply_to: r.reply_to || null, created: r.created, likes: r.likes, liked: !!r.a_liked, replies: r.replies }));
}
async function page(env, viewer, where, binds, cursor) {
  const [cAt, cId] = cursorOf(cursor);
  const rows = (await env.DB.prepare(`SELECT ${COLS} FROM posts x JOIN profiles p ON p.uid = x.uid AND p.handle IS NOT NULL
    WHERE ${where} AND ${NOBLOCK} AND (x.created < ?2 OR (x.created = ?2 AND x.id < ?3)) ORDER BY x.created DESC, x.id DESC LIMIT ?4`).bind(viewer || '', cAt, cId, PAGE + 1, ...binds).all()).results;
  const more = rows.length > PAGE, list = rows.slice(0, PAGE), last = list[list.length - 1];
  return { posts: await postsOut(env, list), next: more ? last.created + '-' + last.id : null };
}
// one post the viewer may see (author has a handle, no block, private only to followers), or null
const visible = (env, viewer, id) => env.DB.prepare(`SELECT ${COLS}, p.uid a_uid FROM posts x JOIN profiles p ON p.uid = x.uid AND p.handle IS NOT NULL WHERE x.id = ?2 AND ${NOBLOCK} AND ${SEEN}`).bind(viewer || '', id).first();

export async function postsRoute(req, env, { json, fail, signedIn, isAdmin }) {
  const url = new URL(req.url), p = url.pathname, m = req.method, DB = env.DB;
  const mine = p === '/v1/feed' || p === '/v1/posts' || p.startsWith('/v1/posts/') || p.startsWith('/v1/pub/posts/') || /^\/v1\/u\/[^/]+\/posts$/.test(p);
  if (!mine) return null;
  let me; const who = async () => me === undefined ? (me = await signedIn()) : me;

  /* ---------- pictures (public: their names can't be guessed) ---------- */
  if (p.startsWith('/v1/pub/posts/')) {
    const pm = p.match(/^\/v1\/pub\/posts\/([A-Za-z0-9_-]{1,128})\/([a-f0-9]{24})\.(webp|jpg|png)$/); if (!pm) return fail(404, 'No picture');
    if (m !== 'GET') return fail(405, 'Not allowed');
    const obj = env.FILES && await env.FILES.get(`pub/posts/${pm[1]}/${pm[2]}.${pm[3]}`); if (!obj) return fail(404, 'No picture');
    return new Response(obj.body, { headers: { 'content-type': EXT_TYPES[pm[3]], 'content-length': String(obj.size), 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'access-control-allow-origin': '*' } });
  }

  /* ---------- someone's posts (signed out too) ---------- */
  { const um = p.match(/^\/v1\/u\/([^/]+)\/posts$/); if (um) {
    if (m !== 'GET') return fail(405, 'Not allowed');
    const u = await who(), viewer = u ? u.uid : null, row = await getProfileByHandle(env, dec(um[1]) || ''); if (!row) return fail(404, 'No such profile');
    const r = viewer ? await relation(env, viewer, row.uid) : null;
    if (r && r.blockedBy) return fail(404, 'No such profile'); // they blocked you: you can't see them at all
    if (r && r.blocked) return json({ error: 'You blocked this profile', blocked: true }, 403);
    if (row.private && viewer !== row.uid && !(r && r.following === 'ok')) return json({ error: 'This profile is private', private: true }, 403);
    return json(await page(env, viewer, 'x.uid = ?5 AND x.reply_to IS NULL', [row.uid], url.searchParams.get('cursor')));
  } }

  /* ---------- one post and its replies (signed out too) ---------- */
  const pm = p.match(/^\/v1\/posts\/([^/]+)(\/like)?$/);
  if (pm && !pm[2] && m === 'GET') {
    const u = await who(), viewer = u ? u.uid : null, id = dec(pm[1]); if (!idOk(id)) return fail(404, 'No such post');
    const row = await visible(env, viewer, id); if (!row) return fail(404, 'No such post');
    const reps = (await DB.prepare(`SELECT ${COLS} FROM posts x JOIN profiles p ON p.uid = x.uid AND p.handle IS NOT NULL WHERE x.reply_to = ?2 AND ${NOBLOCK} AND ${SEEN} ORDER BY x.created, x.id LIMIT ?3`).bind(viewer || '', id, MAX_REPLIES).all()).results;
    const [post] = await postsOut(env, [row]);
    return json({ post, replies: await postsOut(env, reps) });
  }

  /* ---------- everything below needs sign-in ---------- */
  const u = await who(); if (!u) return fail(401, 'Sign in first');

  if (p === '/v1/feed') {
    if (m !== 'GET') return fail(405, 'Not allowed');
    return json(await page(env, u.uid, "x.reply_to IS NULL AND (x.uid = ?1 OR EXISTS (SELECT 1 FROM follows f WHERE f.follower = ?1 AND f.followee = x.uid AND f.state = 'ok'))", [], url.searchParams.get('cursor')));
  }

  if (p === '/v1/posts') {
    if (m !== 'POST') return fail(405, 'Not allowed');
    if (await hit(env, u.uid + ':post', 30, 3600e3) || await hit(env, u.uid + ':postDay', 200, 864e5) || await hit(env, 'ip:' + clientIp(req) + ':post', 120, 3600e3)) return slowDown(json, 600);
    const raw = await readCapped(req, MAX_BODY); if (!raw) return fail(413, 'That post is too large (up to 4 pictures of 1.5 MB each)');
    let b; try { b = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { return fail(400, 'Send JSON'); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return fail(400, 'Send a JSON object');
    const me0 = await DB.prepare('SELECT uid, handle FROM profiles WHERE uid = ?').bind(u.uid).first(); if (!me0 || !me0.handle) return fail(409, 'Pick a username first');
    const t = cleanText(b.text); if (t.error) return json({ error: t.error, field: 'text' }, 400);
    const media = b.media == null ? [] : b.media; if (!Array.isArray(media)) return json({ error: 'media must be a list', field: 'media' }, 400);
    if (media.length > MAX_MEDIA) return json({ error: `Up to ${MAX_MEDIA} pictures`, field: 'media' }, 400);
    const pics = []; for (const x of media) { const r = readPicture(x && x.data); if (r.error) return json({ error: r.error, field: 'media' }, r.status || 400); pics.push(r); }
    let release = null; if (b.release != null && b.release !== '') {
      if (typeof b.release !== 'string' || !(await DB.prepare('SELECT 1 x FROM releases WHERE id = ? AND listed = 1').bind(b.release).first())) return json({ error: 'That album is not in the Store', field: 'release' }, 400);
      release = b.release; }
    let replyTo = null; if (b.reply_to != null && b.reply_to !== '') {
      if (!idOk(b.reply_to) || !(await visible(env, u.uid, b.reply_to))) return json({ error: 'That post is gone', field: 'reply_to' }, 404);
      replyTo = b.reply_to; }
    if (!t.value && !pics.length && !release) return json({ error: 'Write something or add a picture', field: 'text' }, 400);
    if (pics.length && !env.FILES) return fail(503, 'Storage is not enabled');
    const keys = [];
    try { for (const x of pics) { const key = `pub/posts/${u.uid}/${rand()}.${x.ext}`; await env.FILES.put(key, x.bytes, { httpMetadata: { contentType: EXT_TYPES[x.ext], cacheControl: 'public, max-age=31536000, immutable' } }); keys.push({ key, w: x.w, h: x.h }); } }
    catch (e) { if (keys.length) await env.FILES.delete(keys.map(k => k.key)).catch(() => {}); throw e; }
    const id = newId(), now = Date.now(), st = [DB.prepare('INSERT INTO posts (id, uid, text, media, release, reply_to, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, u.uid, t.value, keys.length ? JSON.stringify(keys) : null, release, replyTo, now)];
    if (replyTo) st.push(DB.prepare('UPDATE posts SET replies = replies + 1 WHERE id = ?').bind(replyTo));
    await DB.batch(st);
    const [post] = await postsOut(env, [await visible(env, u.uid, id)]);
    return json({ ok: true, post });
  }

  if (pm) {
    const id = dec(pm[1]); if (!idOk(id)) return fail(404, 'No such post');
    if (pm[2]) { // like / unlike
      if (m !== 'POST' && m !== 'DELETE') return fail(405, 'Not allowed');
      if (await hit(env, u.uid + ':like', 600, 3600e3)) return slowDown(json);
      if (!(await visible(env, u.uid, id))) return fail(404, 'No such post');
      const r = m === 'POST' ? await DB.prepare('INSERT OR IGNORE INTO post_likes (post, uid, at) VALUES (?, ?, ?)').bind(id, u.uid, Date.now()).run() : await DB.prepare('DELETE FROM post_likes WHERE post = ? AND uid = ?').bind(id, u.uid).run();
      if (r.meta.changes) await DB.prepare(`UPDATE posts SET likes = MAX(0, likes ${m === 'POST' ? '+' : '-'} 1) WHERE id = ?`).bind(id).run();
      const n = await DB.prepare('SELECT likes FROM posts WHERE id = ?').bind(id).first();
      return json({ ok: true, liked: m === 'POST', likes: n ? n.likes : 0 });
    }
    if (m === 'DELETE') {
      const row = await DB.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first(); if (!row) return fail(404, 'No such post');
      if (row.uid !== u.uid && !isAdmin(u)) { // someone else's: as if it weren't there unless you can see it
        return (await visible(env, u.uid, id)) ? fail(403, 'Only its author can delete this post') : fail(404, 'No such post'); }
      const st = [DB.prepare('DELETE FROM posts WHERE id = ?').bind(id), DB.prepare('DELETE FROM post_likes WHERE post = ?').bind(id)];
      if (row.reply_to) st.push(DB.prepare('UPDATE posts SET replies = MAX(0, replies - 1) WHERE id = ?').bind(row.reply_to));
      await DB.batch(st);
      let keys = []; try { keys = (JSON.parse(row.media || '[]') || []).map(x => x.key).filter(k => typeof k === 'string' && k.startsWith('pub/posts/')); } catch (e) { }
      if (keys.length && env.FILES) await env.FILES.delete(keys);
      return json({ ok: true });
    }
    return fail(405, 'Not allowed');
  }
  return fail(404, 'Not found');
}
