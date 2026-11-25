// Link sharing: a song or a whole project gets a link that plays in any browser (modelled on untitled.stream's share window).
// The audio and cover stay in the owner's cloud (R2 users/<uid>/files/<key>); a share only points at them.
//   Owner (signed in, owner only):
//     POST   /v1/shares {kind, ref, title, artist, cover, items, allowDownload, requireAccount, skin}
//                                       make the share for a song or project, or return the one that exists for that ref
//                                       (its title, cover and songs are brought up to date when sent; its settings are not)
//     GET    /v1/shares?ref=&kind=      look up the share for a song or project ({share: null} if there is none)
//     PATCH  /v1/shares/:id {...}       change settings or songs (PUT and POST do the same: the desktop shell only sends GET/POST/PUT/DELETE)
//     POST   /v1/shares/:id/reset       a new address: the old link stops working
//     DELETE /v1/shares/:id             turn the link off (PATCH {disabled: false} turns it back on)
//   Public:
//     GET  /s/:id                       the share page (cover, play, waveform with seek, tracklist, download)
//     GET  /s/:id/meta                  JSON for the page (never cached; with a sign-in token it also returns a play pass)
//     GET  /s/:id/a/:n                  song n, with HTTP Range (seeking)
//     GET  /s/:id/cover                 the cover (cacheable)
//     GET  /s/:id/d/:n                  download song n (only when downloads are allowed)
//     POST /s/:id/play {n}              count a play
// "Only people signed in" (require_account): the audio, download and play routes need a sign-in token or the
// short-lived signed pass from /meta (an audio element can't send a header), same idea as streamLink in index.js.
const keyOk = k => typeof k === 'string' && /^[A-Za-z0-9:_.-]{1,120}$/.test(k);
const idOk = s => /^[A-Za-z0-9_-]{10,12}$/.test(s);
const SKINS = ['crystal', 'dk', 'classic'];
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const newId = () => b64u(crypto.getRandomValues(new Uint8Array(8))); // 11 url-safe characters
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MIME = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', ogg: 'audio/ogg', opus: 'audio/ogg', aiff: 'audio/aiff', aif: 'audio/aiff', webm: 'audio/webm' };
const EXT = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/flac': 'flac', 'audio/x-flac': 'flac', 'audio/ogg': 'ogg', 'audio/aiff': 'aiff', 'audio/x-aiff': 'aiff', 'audio/webm': 'webm' };

/* ---------- play passes: signed, short-lived, tied to the share's current address ---------- */
let passKey = null;
async function mac(env) { if (!passKey) { const { d } = JSON.parse(env.TOKEN_KEY); passKey = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('share:' + d)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); } return passKey; }
async function passMake(env, id, uid) { const body = b64u(new TextEncoder().encode(JSON.stringify({ s: id, u: uid, e: Date.now() + 6 * 3600e3 }))); return body + '.' + b64u(await crypto.subtle.sign('HMAC', await mac(env), new TextEncoder().encode(body))); }
async function passCheck(env, t, id) { const [body, sig] = String(t || '').split('.'); if (!sig) return false; let ok = false; try { ok = await crypto.subtle.verify('HMAC', await mac(env), unb64u(sig), new TextEncoder().encode(body)); } catch (e) { } if (!ok) return false; try { const x = JSON.parse(new TextDecoder().decode(unb64u(body))); return x.s === id && x.e > Date.now(); } catch (e) { return false; } }

/* ---------- input ---------- */
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const flag = (b, ...names) => { for (const n of names) if (n in b) return b[n] ? 1 : 0; return undefined; };
function cleanItems(raw) {
  if (!Array.isArray(raw)) return null;
  const out = []; for (const x of raw.slice(0, 300)) { if (!x || !keyOk(x.key)) return null;
    const it = { id: str(x.id || x.key, 64), title: str(x.title, 200) || 'Untitled', key: x.key, dur: Math.max(0, Math.min(86400, +x.dur || 0)) };
    if (typeof x.w === 'string' && /^[A-Za-z0-9_-]{8,400}$/.test(x.w)) it.w = x.w; // waveform: one character per bar, 0-63
    if (typeof x.ext === 'string' && /^[a-z0-9]{1,5}$/i.test(x.ext)) it.ext = x.ext.toLowerCase();
    out.push(it); }
  return out;
}
async function missingKeys(env, uid, keys) { // every file a share points at must be in this owner's cloud
  const u = [...new Set(keys.filter(Boolean))], gone = [];
  for (let i = 0; i < u.length; i += 50) { const part = u.slice(i, i + 50), heads = await Promise.all(part.map(k => env.FILES.head(`users/${uid}/files/${k}`))); heads.forEach((h, j) => { if (!h) gone.push(part[j]); }); }
  return gone;
}
const parseItems = s => { try { const a = JSON.parse(s.items || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const ownerView = (s, origin) => ({ id: s.id, url: origin + '/s/' + s.id, kind: s.kind, ref: s.ref, title: s.title, artist: s.artist, coverKey: s.cover_key || null, items: parseItems(s), allowDownload: !!s.allow_download, requireAccount: !!s.require_account, disabled: !!s.disabled, plays: s.plays || 0, skin: s.skin || 'crystal', created: s.created, updated: s.updated });

/* ---------- R2 file with Range ---------- */
async function serveFile(env, req, key, extra = {}) {
  const head = await env.FILES.head(key); if (!head) return null;
  const size = head.size, rg = req.headers.get('range'), mm = rg && rg.match(/^bytes=(\d*)-(\d*)$/), ct = extra.type || (head.httpMetadata && head.httpMetadata.contentType) || 'application/octet-stream';
  const base = { 'content-type': ct, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'accept-ranges': 'bytes', 'access-control-allow-origin': '*', 'cache-control': extra.cache || 'private, max-age=300', ...(head.httpEtag ? { etag: head.httpEtag } : {}), ...(extra.headers || {}) };
  if (mm && (mm[1] || mm[2])) {
    let start, end; if (mm[1]) { start = +mm[1]; end = mm[2] ? Math.min(+mm[2], size - 1) : size - 1; } else { start = Math.max(0, size - +mm[2]); end = size - 1; }
    if (!(start < size) || start > end) return new Response(null, { status: 416, headers: { ...base, 'content-range': `bytes */${size}` } });
    const obj = req.method === 'HEAD' ? null : await env.FILES.get(key, { range: { offset: start, length: end - start + 1 } });
    return new Response(obj ? obj.body : null, { status: 206, headers: { ...base, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) } });
  }
  const obj = req.method === 'HEAD' ? null : await env.FILES.get(key);
  return new Response(obj ? obj.body : null, { headers: { ...base, 'content-length': String(size) } });
}

export async function shareRoute(req, env, { json, fail, firebaseUser }) {
  const url = new URL(req.url), p = url.pathname, m = req.method, origin = url.origin;
  if (!p.startsWith('/v1/shares') && !p.startsWith('/s/')) return null;
  if (m === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type, range', 'access-control-allow-methods': 'GET, HEAD, POST, PUT, PATCH, DELETE' } });
  const nocache = r => { r.headers.set('cache-control', 'no-store'); return r; };

  /* ---------- owner ---------- */
  if (p.startsWith('/v1/shares')) {
    const user = await firebaseUser(req, env); if (!user) return fail(401, 'Sign in first');
    if (!env.FILES) return fail(503, 'Cloud storage is not switched on');
    const body = ['POST', 'PUT', 'PATCH'].includes(m) ? await req.json().catch(() => ({})) || {} : {};
    if (p === '/v1/shares' && m === 'GET') {
      const ref = str(url.searchParams.get('ref'), 64), kind = url.searchParams.get('kind'); if (!ref) return fail(400, 'Say which song or project');
      const s = await env.DB.prepare('SELECT * FROM shares WHERE uid = ? AND ref = ?' + (kind ? ' AND kind = ?' : '') + ' ORDER BY created LIMIT 1').bind(...[user.uid, ref, ...(kind ? [kind] : [])]).first();
      return nocache(json({ share: s ? ownerView(s, origin) : null }));
    }
    if (p === '/v1/shares' && m === 'POST') {
      const kind = body.kind === 'project' ? 'project' : body.kind === 'track' ? 'track' : null, ref = str(body.ref, 64); if (!kind || !ref) return fail(400, 'Say what to share (a song or a project)');
      const old = await env.DB.prepare('SELECT * FROM shares WHERE uid = ? AND kind = ? AND ref = ?').bind(user.uid, kind, ref).first();
      const items = body.items == null ? null : cleanItems(body.items); if (body.items != null && !items) return fail(400, 'The song list looks wrong');
      if (!old && !(items && items.length)) return fail(400, 'Nothing to share yet: add songs first');
      if (kind === 'track' && items && items.length !== 1) return fail(400, 'A song link shares one song');
      const cover = body.cover === undefined ? undefined : body.cover && keyOk(body.cover) ? body.cover : null;
      const gone = await missingKeys(env, user.uid, [...(items || []).map(x => x.key), cover]); if (gone.length) return json({ error: 'Some files are not in your cloud yet', missing: gone }, 409);
      const now = Date.now(), skin = SKINS.includes(body.skin) ? body.skin : undefined;
      if (old) { // already shared: bring its title, cover and songs up to date, keep its settings
        const merged = items ? keepWaves(items, parseItems(old)) : null;
        await env.DB.prepare('UPDATE shares SET title = ?, artist = ?, cover_key = ?, items = ?, skin = ?, updated = ? WHERE id = ?').bind(body.title != null ? str(body.title, 200) : old.title, body.artist != null ? str(body.artist, 200) : old.artist, cover === undefined ? old.cover_key : cover, merged ? JSON.stringify(merged) : old.items, skin || old.skin, now, old.id).run();
        return json({ share: ownerView(await env.DB.prepare('SELECT * FROM shares WHERE id = ?').bind(old.id).first(), origin), existing: true });
      }
      for (let i = 0; i < 5; i++) { const id = newId();
        const r = await env.DB.prepare('INSERT OR IGNORE INTO shares (id, uid, kind, ref, title, artist, cover_key, items, allow_download, require_account, disabled, created, updated, plays, skin) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?)')
          .bind(id, user.uid, kind, ref, str(body.title, 200) || (items[0] && items[0].title) || 'Untitled', str(body.artist, 200), cover || null, JSON.stringify(items), flag(body, 'allowDownload', 'allow_download') || 0, flag(body, 'requireAccount', 'require_account') || 0, now, now, skin || 'crystal').run();
        if (r.meta.changes) return json({ share: ownerView(await env.DB.prepare('SELECT * FROM shares WHERE id = ?').bind(id).first(), origin) }); }
      return fail(500, "Couldn't make a link. Try again.");
    }
    const om = p.match(/^\/v1\/shares\/([A-Za-z0-9_-]{10,12})(\/reset)?$/); if (!om) return fail(404, 'Not found');
    const s = await env.DB.prepare('SELECT * FROM shares WHERE id = ?').bind(om[1]).first();
    if (!s || s.uid !== user.uid) return fail(404, 'No such link'); // someone else's link looks the same as no link
    if (om[2]) { if (m !== 'POST') return fail(405, 'Not allowed');
      for (let i = 0; i < 5; i++) { const id = newId(); const r = await env.DB.prepare('UPDATE OR IGNORE shares SET id = ?, updated = ? WHERE id = ?').bind(id, Date.now(), s.id).run(); if (r.meta.changes) return json({ share: ownerView({ ...s, id, updated: Date.now() }, origin), old: s.id }); }
      return fail(500, "Couldn't make a new link. Try again."); }
    if (m === 'DELETE') { await env.DB.prepare('UPDATE shares SET disabled = 1, updated = ? WHERE id = ?').bind(Date.now(), s.id).run(); return json({ share: ownerView({ ...s, disabled: 1 }, origin) }); }
    if (m === 'GET') return nocache(json({ share: ownerView(s, origin) }));
    if (!['PATCH', 'PUT', 'POST'].includes(m)) return fail(405, 'Not allowed');
    const set = {}, dl = flag(body, 'allowDownload', 'allow_download'), ra = flag(body, 'requireAccount', 'require_account'), off = flag(body, 'disabled');
    if (dl !== undefined) set.allow_download = dl; if (ra !== undefined) set.require_account = ra; if (off !== undefined) set.disabled = off;
    if (body.title != null) set.title = str(body.title, 200) || s.title; if (body.artist != null) set.artist = str(body.artist, 200); if (SKINS.includes(body.skin)) set.skin = body.skin;
    const keys = [];
    if (body.items != null) { const it = cleanItems(body.items); if (!it || !it.length) return fail(400, 'The song list looks wrong'); if (s.kind === 'track' && it.length !== 1) return fail(400, 'A song link shares one song'); set.items = JSON.stringify(keepWaves(it, parseItems(s))); keys.push(...it.map(x => x.key)); }
    if (body.cover !== undefined) { set.cover_key = body.cover && keyOk(body.cover) ? body.cover : null; if (set.cover_key) keys.push(set.cover_key); }
    const gone = await missingKeys(env, user.uid, keys); if (gone.length) return json({ error: 'Some files are not in your cloud yet', missing: gone }, 409);
    const cols = Object.keys(set); if (cols.length) await env.DB.prepare(`UPDATE shares SET ${cols.map(c => c + ' = ?').join(', ')}, updated = ? WHERE id = ?`).bind(...cols.map(c => set[c]), Date.now(), s.id).run();
    return json({ share: ownerView(await env.DB.prepare('SELECT * FROM shares WHERE id = ?').bind(s.id).first(), origin) });
  }

  /* ---------- public ---------- */
  const pm = p.match(/^\/s\/([^/]+)(?:\/(meta|cover|play|a|d)(?:\/(\d{1,3}))?)?\/?$/); if (!pm) return offPage(404);
  const id = pm[1], what = pm[2] || 'page', n = pm[3] == null ? null : +pm[3];
  const s = idOk(id) ? await env.DB.prepare('SELECT * FROM shares WHERE id = ?').bind(id).first() : null;
  const live = s && !s.disabled;
  if (what === 'page') { if (m !== 'GET' && m !== 'HEAD') return fail(405, 'Not allowed'); return live ? sharePage(s, origin, env) : offPage(s ? 410 : 404); }
  if (!live) return nocache(fail(s ? 410 : 404, 'This link is off'));
  const items = parseItems(s), ver = s.updated || 0;
  // signed in, or holding this share's pass (an audio element can't send a header)
  const allowed = async () => !s.require_account || await passCheck(env, url.searchParams.get('t'), s.id) || !!(await firebaseUser(req, env));
  if (what === 'meta') {
    let pass = null, signedIn = false; const u = await firebaseUser(req, env); if (u) { signedIn = true; if (s.require_account) pass = await passMake(env, s.id, u.uid); }
    const open = !s.require_account || signedIn, q = pass ? '?t=' + encodeURIComponent(pass) : '';
    return nocache(json({ id: s.id, kind: s.kind, title: s.title, artist: s.artist || '', cover: s.cover_key ? `/s/${s.id}/cover?v=${ver}` : null, allowDownload: !!s.allow_download, requireAccount: !!s.require_account, signedIn, plays: s.plays || 0,
      items: items.map((x, i) => ({ n: i, title: x.title, dur: x.dur || 0, w: x.w || null, ...(open ? { src: `/s/${s.id}/a/${i}${q}`, dl: s.allow_download ? `/s/${s.id}/d/${i}${q}` : null } : {}) })) }));
  }
  if (what === 'cover') { if (!s.cover_key || !env.FILES) return fail(404, 'No cover'); const key = `users/${s.uid}/files/${s.cover_key}`, h = await env.FILES.head(key), ct = h && h.httpMetadata && h.httpMetadata.contentType; // only real image types: an owner's file must never run as a page on this site
    const r = h && await serveFile(env, req, key, { cache: 'public, max-age=86400', type: /^image\/(png|jpeg|webp|gif|avif)$/.test(ct || '') ? ct : 'application/octet-stream' }); return r || fail(404, 'No cover'); }
  if (what === 'play') { if (m !== 'POST') return fail(405, 'Not allowed'); if (!(await allowed())) return fail(401, 'Sign in to listen'); await env.DB.prepare('UPDATE shares SET plays = plays + 1 WHERE id = ? AND disabled = 0').bind(s.id).run(); return nocache(json({ ok: true })); }
  if (what === 'a' || what === 'd') {
    if (m !== 'GET' && m !== 'HEAD') return fail(405, 'Not allowed');
    const it = n == null ? null : items[n]; if (!it) return fail(404, 'No such song'); if (!env.FILES) return fail(503, 'Cloud storage is not switched on');
    if (what === 'd' && !s.allow_download) return fail(403, "Downloads aren't allowed on this link");
    if (!(await allowed())) return fail(401, 'Sign in to listen');
    const key = `users/${s.uid}/files/${it.key}`, head = await env.FILES.head(key); if (!head) return fail(404, 'This song is not in the cloud any more');
    const ct0 = head.httpMetadata && head.httpMetadata.contentType, type = ct0 && /^audio\/[a-z0-9.+-]+$/i.test(ct0) ? ct0 : MIME[it.ext] || 'audio/mpeg'; // audio types only (never HTML)
    const ext = it.ext || EXT[type] || 'mp3', name = (it.title || 'song').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 120) || 'song';
    const headers = what === 'd' ? { 'content-disposition': `attachment; filename="${name.replace(/[^\x20-\x7e]/g, '_')}.${ext}"; filename*=UTF-8''${encodeURIComponent(name + '.' + ext)}` } : {};
    return (await serveFile(env, req, key, { type, headers, cache: 'private, max-age=300' })) || fail(404, 'This song is not in the cloud any more');
  }
  return fail(404, 'Not found');
}
// a song that comes back without a waveform keeps the one it had (the web app can't draw one; the desktop can)
function keepWaves(items, old) { const byKey = new Map(old.filter(x => x.w).map(x => [x.key, x.w])); return items.map(x => x.w || !byKey.has(x.key) ? x : { ...x, w: byKey.get(x.key) }); }

/* ---------- pages ---------- */
const LOGO = '<svg width="22" height="22" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="32" r="22"/><path d="M41 23 35.5 35.5 23 41l5.5-12.5z" fill="currentColor" stroke="none"/></svg>';
const CSS = `
:root { --ok: #3ccf7a; --bg: #0b0b0c; --bgimg: none; --panel: #151517; --panel2: #1e1e21; --line: #2a2a2e; --ink: #f4f4f2; --ink2: #c9c9cd; --ink3: #9a9aa0; --acc: #f4f4f2; --onacc: #0b0b0c; --btn: #1e1e21; --btnsh: none; --glass: none; --wave: rgba(244,244,242,.28); color-scheme: dark; }
html[data-tone="light"] { --bg: #ececea; --panel: #fff; --panel2: #e2e2e0; --line: #d4d4d1; --ink: #121214; --ink2: #3c3c41; --ink3: #5f5f66; --acc: #121214; --onacc: #fff; --btn: #e2e2e0; --wave: rgba(18,18,20,.22); color-scheme: light; }
html[data-skin="crystal"] { --bg: #10152a; --bgimg: radial-gradient(120% 70% at 10% 0%, rgba(125,162,255,.35), transparent 60%), radial-gradient(90% 60% at 100% 30%, rgba(231,182,255,.22), transparent 60%), linear-gradient(180deg, #1b2236, #0b0f1d); --panel: rgba(255,255,255,.07); --panel2: rgba(255,255,255,.12); --line: rgba(255,255,255,.16); --ink: #f2f5ff; --ink2: rgba(236,240,255,.86); --ink3: rgba(220,228,252,.7); --acc: #9db8ff; --onacc: #0b1020; --btn: rgba(255,255,255,.13); --btnsh: inset 0 1px 0 rgba(255,255,255,.3), 0 8px 24px -12px rgba(0,0,0,.6); --glass: blur(22px) saturate(1.5); --wave: rgba(236,240,255,.3); }
html[data-skin="crystal"][data-tone="light"] { --bg: #e8edfb; --bgimg: radial-gradient(120% 70% at 10% 0%, rgba(125,162,255,.45), transparent 60%), radial-gradient(90% 60% at 100% 30%, rgba(231,182,255,.45), transparent 60%), linear-gradient(180deg, #eef2fd, #dfe5f7); --panel: rgba(255,255,255,.6); --panel2: rgba(255,255,255,.78); --line: rgba(40,60,110,.16); --ink: #10162a; --ink2: rgba(16,22,42,.82); --ink3: rgba(16,22,42,.64); --acc: #2f55c9; --onacc: #fff; --btn: rgba(255,255,255,.75); --btnsh: inset 0 1px 0 #fff, 0 6px 18px -10px rgba(30,50,110,.45); --wave: rgba(16,22,42,.22); }
html[data-skin="dk"] { --bg: #06080c; --bgimg: radial-gradient(100% 50% at 50% -10%, rgba(120,140,170,.25), transparent 70%), linear-gradient(180deg, #0f131a, #06080c); --panel: #0f131a; --panel2: #1b212d; --line: #2a3140; --ink: #eef3fa; --ink2: rgba(238,243,250,.88); --ink3: rgba(226,235,247,.7); --acc: #78bcff; --onacc: #06080c; --btn: linear-gradient(180deg, #3a4150, #1a1f29); --btnsh: inset 0 1px 0 rgba(255,255,255,.22), inset 0 -1px 0 rgba(0,0,0,.5), 0 3px 8px -3px rgba(0,0,0,.8); --wave: rgba(238,243,250,.28); }
html[data-skin="dk"][data-tone="light"] { --bg: #d6dbe2; --bgimg: radial-gradient(100% 50% at 50% -10%, rgba(255,255,255,.95), transparent 70%), linear-gradient(180deg, #e6e9ee, #c3c9d2); --panel: #eef0f3; --panel2: #dfe3e9; --line: #b8c0cb; --ink: #0d121b; --ink2: #2b3340; --ink3: #4f5868; --acc: #1f5fae; --onacc: #fff; --btn: linear-gradient(180deg, #ffffff, #cfd5dc); --btnsh: inset 0 1px 0 #fff, 0 1px 0 #9aa3ae, 0 3px 6px -3px rgba(30,45,70,.45); --wave: rgba(13,18,27,.22); }
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html { background: var(--bg); } html, body { margin: 0; min-height: 100%; color: var(--ink); font: 17px/1.45 Arial, Helvetica, sans-serif; }
body::before { content: ''; position: fixed; inset: 0; z-index: -1; background: var(--bg); background-image: var(--bgimg); } /* fixed backdrop (phones ignore background-attachment: fixed) */
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; } a { color: inherit; } [hidden] { display: none !important; }
button:focus-visible, a:focus-visible, .wave:focus-visible { outline: 3px solid var(--acc); outline-offset: 3px; }
main { max-width: 980px; min-height: 100vh; margin: 0 auto; padding: max(28px, env(safe-area-inset-top)) 16px max(28px, env(safe-area-inset-bottom)); display: flex; flex-direction: column; justify-content: center; }
.hero { display: grid; grid-template-columns: minmax(220px, 360px) minmax(0, 1fr); gap: 40px; align-items: center; }
.cover { width: 100%; aspect-ratio: 1; border-radius: 18px; background: var(--panel2) center/cover; box-shadow: 0 30px 60px -28px rgba(0,0,0,.85); display: grid; place-items: center; color: var(--ink3); }
.kind { margin: 0 0 6px; font-size: 14px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--ink3); }
h1 { margin: 0; font-size: clamp(28px, 5vw, 44px); line-height: 1.1; font-weight: 800; overflow-wrap: anywhere; }
.artist { margin: 8px 0 0; font-size: 20px; color: var(--ink2); font-weight: 700; } .sub { margin: 4px 0 0; color: var(--ink3); font-size: 15px; }
.acts { display: flex; align-items: center; gap: 16px; margin: 26px 0 18px; flex-wrap: wrap; }
.play { width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center; color: #0b0d11; background: linear-gradient(180deg, #ffffff, #c9ced6); box-shadow: inset 0 1px 0 #fff, inset 0 -2px 0 rgba(0,0,0,.12), 0 0 0 1px rgba(0,0,0,.18), 0 12px 26px -10px rgba(0,0,0,.7); transition: transform .2s cubic-bezier(.3,1.6,.5,1); flex: none; }
.play:active { transform: scale(.93); } .play svg { width: 30px; height: 30px; } .play .pi { margin-left: 4px; }
html[data-tone="light"] .play { color: #fff; background: linear-gradient(180deg, #3a414c, #12161c); box-shadow: inset 0 1px 0 rgba(255,255,255,.25), 0 12px 24px -12px rgba(20,30,45,.6); }
.btn { display: inline-flex; align-items: center; gap: 9px; height: 50px; padding: 0 22px; border-radius: 25px; font-weight: 700; font-size: 16px; color: var(--ink); background: var(--btn); box-shadow: var(--btnsh); border: 1px solid var(--line); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); text-decoration: none; }
.btn.main { color: #0b0d11; background: linear-gradient(180deg, #ffffff, #c9ced6); border-color: rgba(0,0,0,.15); box-shadow: inset 0 1px 0 #fff, 0 6px 16px -8px rgba(0,0,0,.6); }
.btn:active { transform: scale(.97); } .btn svg { width: 20px; height: 20px; }
.wavebox { margin-top: 6px; } .now { margin: 0 0 8px; font-weight: 700; font-size: 16px; color: var(--ink2); min-height: 1.4em; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.wave { position: relative; height: 64px; cursor: pointer; touch-action: none; border-radius: 8px; }
.wave .bars { position: absolute; inset: 0; display: flex; align-items: center; gap: 2px; } .wave .bars i { flex: 1; min-width: 1px; border-radius: 2px; background: var(--wave); }
.wave .fill { position: absolute; inset: 0; clip-path: inset(0 calc(100% - var(--p, 0%)) 0 0); } .wave .fill i { background: var(--acc); }
.wave .head { position: absolute; top: -4px; bottom: -4px; left: var(--p, 0%); width: 2px; margin-left: -1px; background: var(--ink); border-radius: 1px; opacity: .9; }
.times { display: flex; justify-content: space-between; margin-top: 6px; font-size: 14px; color: var(--ink3); font-variant-numeric: tabular-nums; }
.list { list-style: none; margin: 36px 0 0; padding: 0; border-top: 1px solid var(--line); }
.list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; border-bottom: 1px solid var(--line); }
.list .row { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 15px 6px; text-align: left; min-width: 0; font-size: 17px; }
.list .row span:first-child { color: var(--ink3); text-align: right; font-variant-numeric: tabular-nums; } .list .row b { font-weight: 700; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .list .row small { color: var(--ink3); font-size: 15px; font-variant-numeric: tabular-nums; }
.list li.on .row b, .list li.on .row span:first-child { color: var(--acc); } .list li:hover { background: color-mix(in srgb, var(--ink) 5%, transparent); }
.list .dl { width: 46px; height: 46px; display: grid; place-items: center; color: var(--ink2); border-radius: 12px; } .list .dl svg { width: 20px; height: 20px; }
.gate { margin: 26px 0 0; padding: 20px; border-radius: 18px; background: var(--panel); border: 1px solid var(--line); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); } .gate b { font-size: 19px; } .gate p { margin: 6px 0 16px; color: var(--ink2); }
footer { margin: 48px 0 0; padding-top: 0; text-align: center; font-size: 14px; color: var(--ink3); } footer a { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; padding: 8px 14px; border-radius: 20px; font-weight: 700; } footer a:hover { color: var(--ink); background: var(--panel); }
.msg { margin: 10px 0 0; color: #ff8080; font-weight: 700; } .msg:empty { display: none; } html[data-tone="light"] .msg { color: #c0262d; }
.off { min-height: 80vh; display: grid; place-items: center; text-align: center; } .off h1 { font-size: 34px; margin: 18px 0 8px; } .off p { color: var(--ink2); max-width: 420px; margin: 0 auto 26px; font-size: 18px; } .off .mark svg { width: 64px; height: 64px; color: var(--ink3); }
@media (max-width: 720px) { .hero { grid-template-columns: 1fr; gap: 22px; text-align: center; } .cover { max-width: min(76vw, 340px); margin: 0 auto; } .acts { justify-content: center; } .artist { font-size: 18px; } main { padding-top: max(20px, env(safe-area-inset-top)); } }
`;
const toneScript = "(function(){var r=document.documentElement,q=matchMedia('(prefers-color-scheme: light)');function t(){r.setAttribute('data-tone',q.matches?'light':'dark')}t();q.addEventListener&&q.addEventListener('change',t)})();";
const shell = (head, body, skin) => `<!doctype html><html lang="en" data-skin="${esc(skin || 'crystal')}" data-tone="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head}<style>${CSS}</style><script>${toneScript}</script></head><body>${body}</body></html>`;

function offPage(status) {
  return new Response(shell('<title>This link is off · Compass Music Player</title><meta name="robots" content="noindex">', `<main class="off"><div><span class="mark">${LOGO}</span><h1>This link is off</h1><p>The person who shared it turned it off or made a new link. Ask them for the new one.</p><a class="btn main" href="/app">Open Compass Music Player</a></div></main>`),
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

function sharePage(s, origin, env) {
  const items = parseItems(s), n = items.length, dur = items.reduce((a, x) => a + (x.dur || 0), 0), fmtMin = t => Math.round(t / 60) + ' min';
  const kindTxt = s.kind === 'project' ? 'Project' : 'Song', desc = [s.artist, s.kind === 'project' ? n + (n === 1 ? ' song' : ' songs') + (dur ? ', ' + fmtMin(dur) : '') : 'Song', 'Listen on Compass Music Player'].filter(Boolean).join(' · ');
  const img = s.cover_key ? `${origin}/s/${s.id}/cover?v=${s.updated || 0}` : '';
  const head = `<title>${esc(s.title)}${s.artist ? ' · ' + esc(s.artist) : ''}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="noindex">
<meta property="og:type" content="${s.kind === 'project' ? 'music.album' : 'music.song'}"><meta property="og:site_name" content="Compass Music Player"><meta property="og:title" content="${esc(s.title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(origin + '/s/' + s.id)}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta property="og:image:alt" content="${esc('Cover of ' + s.title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(img)}">` : '<meta name="twitter:card" content="summary">'}<meta name="twitter:title" content="${esc(s.title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="theme-color" content="#10152a">`;
  const fb = { apiKey: env.FIREBASE_WEB_KEY || '', authDomain: env.FIREBASE_PROJECT + '.firebaseapp.com', projectId: env.FIREBASE_PROJECT };
  const boot = JSON.stringify({ id: s.id, kind: s.kind, fb }).replace(/</g, '\\u003c');
  const body = `<main><section class="hero"><div class="cover" id="cover" role="img" aria-label="${esc('Cover of ' + s.title)}" ${img ? `style="background-image:url('/s/${s.id}/cover?v=${s.updated || 0}')"` : ''}>${img ? '' : LOGO.replace(/22/g, '96')}</div>
<div><p class="kind">${kindTxt}</p><h1>${esc(s.title)}</h1>${s.artist ? `<p class="artist">${esc(s.artist)}</p>` : ''}<p class="sub" id="sub">${esc(s.kind === 'project' ? n + (n === 1 ? ' song' : ' songs') + (dur ? ' · ' + fmtMin(dur) : '') : '')}</p>
<div id="player"><div class="acts"><button class="play" id="pp" aria-label="Play"><svg class="pi" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg></button><span id="dlw"></span></div>
<div class="wavebox"><p class="now" id="now" aria-live="polite"></p><div class="wave" id="wave" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="bars" id="bars"></div><div class="bars fill" id="fill"></div><span class="head"></span></div><div class="times"><span id="cur">0:00</span><span id="tot">0:00</span></div></div></div>
<div class="gate" id="gate" hidden><b>Sign in to listen</b><p>Whoever shared this asked listeners to sign in with a Compass account first.</p><button class="btn main" id="signin">Sign in with Google</button><p class="msg" id="gmsg"></p></div>
<p class="msg" id="msg" role="alert"></p></div></section>
<ol class="list" id="list" ${s.kind === 'project' ? '' : 'hidden'}></ol>
<footer><a href="/app">${LOGO}<span>Made with Compass Music Player</span></a></footer></main><audio id="au" preload="metadata"></audio>
<script>(${pageMain.toString()})(${boot});</script>`;
  return new Response(shell(head, body, s.skin), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

/* The share page's own script. It runs in the browser (this function is sent as text), so it can't use anything from this file. */
function pageMain(B) {
  var $ = function (q) { return document.getElementById(q); }, A = $('au'), M = null, cur = -1, counted = {}, auth = null, bars = 120;
  var PLAY = '<svg class="pi" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>';
  var DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  var AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function peaks(it) { // the desktop sends real peaks; otherwise a soft shape that is the same every time for this song
    if (it && it.w) { var o = []; for (var i = 0; i < it.w.length; i++) o.push(Math.max(0, AB.indexOf(it.w[i])) / 63); return o; }
    var seed = 0, k = String(B.id) + ':' + (it ? it.n : 0); for (var j = 0; j < k.length; j++) seed = (seed * 31 + k.charCodeAt(j)) >>> 0;
    var out = []; for (var b = 0; b < bars; b++) { seed = (seed * 1664525 + 1013904223) >>> 0; out.push(.35 + .45 * Math.abs(Math.sin(b / 7 + (seed % 100) / 60)) * (.6 + (seed % 1000) / 2500)); } return out;
  }
  function drawWave(it) { var p = peaks(it), n = Math.min(p.length, innerWidth < 560 ? 70 : 120), h = '';
    for (var i = 0; i < n; i++) { var v = p[Math.floor(i * p.length / n)]; h += '<i style="height:' + Math.max(8, Math.round(v * 100)) + '%"></i>'; }
    $('bars').innerHTML = h; $('fill').innerHTML = h; }
  function msg(t) { $('msg').textContent = t || ''; }
  function api(path, opt) { opt = opt || {}; var h = {}; var go = function (tok) { if (tok) h.Authorization = 'Bearer ' + tok; if (opt.body) h['Content-Type'] = 'application/json'; return fetch(path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Error ' + r.status); return j; }); }); };
    return auth && auth.currentUser ? auth.currentUser.getIdToken().then(go) : go(null); }
  function load() { return api('/s/' + B.id + '/meta').then(function (j) { M = j; paint(); }).catch(function (e) { msg(e.message); }); }
  function paint() {
    var locked = M.requireAccount && !M.signedIn; $('gate').hidden = !locked; $('player').hidden = locked;
    $('dlw').innerHTML = M.allowDownload && !locked ? '<a class="btn" id="dlb" href="#">' + DL + '<span>' + (M.items.length > 1 ? 'Download all' : 'Download') + '</span></a>' : '';
    var dlb = $('dlb'); if (dlb) dlb.onclick = function (e) { e.preventDefault(); M.items.forEach(function (it, i) { setTimeout(function () { var a = document.createElement('a'); a.href = it.dl; a.download = ''; document.body.appendChild(a); a.click(); a.remove(); }, i * 700); }); };
    if (B.kind === 'project') $('list').innerHTML = M.items.map(function (it, i) { return '<li class="' + (i === cur ? 'on' : '') + '"><button class="row" data-n="' + i + '"' + (locked ? ' disabled' : '') + '><span>' + (i + 1) + '</span><b>' + esc(it.title) + '</b><small>' + (it.dur ? fmt(it.dur) : '') + '</small></button>' + (it.dl ? '<a class="dl" href="' + esc(it.dl) + '" download aria-label="Download ' + esc(it.title) + '">' + DL + '</a>' : '<span></span>') + '</li>'; }).join('');
    if (cur < 0) { pick(0, false); } }
  function pick(i, go) { var it = M.items[i]; if (!it || !it.src) return; if (cur !== i) { cur = i; A.src = it.src; drawWave(it); $('now').textContent = M.items.length > 1 ? (i + 1) + '. ' + it.title : ''; $('tot').textContent = fmt(it.dur); setP(0);
      var L = $('list').children; for (var k = 0; k < L.length; k++) L[k].classList.toggle('on', k === i);
      if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: it.title, artist: M.artist || '', album: B.kind === 'project' ? document.querySelector('h1').textContent : '', artwork: M.cover ? [{ src: M.cover, sizes: '512x512' }] : [] }); } catch (e) { } } }
    if (go) A.play().catch(function (e) { msg("Couldn't play: " + e.message); }); }
  function setP(f) { f = Math.max(0, Math.min(1, f || 0)); $('wave').style.setProperty('--p', (f * 100).toFixed(2) + '%'); $('wave').setAttribute('aria-valuenow', Math.round(f * 100)); $('wave').setAttribute('aria-valuetext', fmt(A.currentTime) + ' of ' + fmt(A.duration || (M.items[cur] || {}).dur)); }
  function dur() { return isFinite(A.duration) && A.duration > 0 ? A.duration : (M.items[cur] || {}).dur || 0; }
  function seekTo(f) { var d = dur(); if (!d) return; try { A.currentTime = Math.max(0, Math.min(d - .05, f * d)); } catch (e) { } setP(f); $('cur').textContent = fmt(f * d); }
  $('pp').onclick = function () { if (!M || cur < 0) return; if (A.paused) A.play().catch(function (e) { msg("Couldn't play: " + e.message); }); else A.pause(); };
  A.addEventListener('play', function () { $('pp').innerHTML = PAUSE; $('pp').setAttribute('aria-label', 'Pause'); msg(''); });
  A.addEventListener('pause', function () { $('pp').innerHTML = PLAY; $('pp').setAttribute('aria-label', 'Play'); });
  A.addEventListener('playing', function () { if (counted[cur]) return; counted[cur] = 1; var t = (M.items[cur].src.split('?t=')[1]) || ''; api('/s/' + B.id + '/play' + (t ? '?t=' + t : ''), { method: 'POST', body: { n: cur } }).catch(function () {}); });
  A.addEventListener('timeupdate', function () { if (drag) return; var d = dur(); setP(d ? A.currentTime / d : 0); $('cur').textContent = fmt(A.currentTime); });
  A.addEventListener('loadedmetadata', function () { $('tot').textContent = fmt(dur()); });
  A.addEventListener('ended', function () { if (cur + 1 < M.items.length) pick(cur + 1, true); else { setP(0); A.currentTime = 0; } });
  A.addEventListener('error', function () { if (A.src) msg("This song couldn't load. The link may have changed: reload the page."); });
  var W = $('wave'), drag = false; var at = function (e) { var r = W.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
  W.addEventListener('pointerdown', function (e) { if (!M || cur < 0) return; drag = true; W.setPointerCapture(e.pointerId); setP(at(e)); });
  W.addEventListener('pointermove', function (e) { if (drag) { setP(at(e)); $('cur').textContent = fmt(Math.max(0, Math.min(1, at(e))) * dur()); } });
  W.addEventListener('pointerup', function (e) { if (!drag) return; drag = false; seekTo(at(e)); });
  W.addEventListener('pointercancel', function () { drag = false; });
  W.addEventListener('keydown', function (e) { var d = dur(); if (!d) return; var step = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : e.key === 'Home' ? -1e9 : e.key === 'End' ? 1e9 : 0; if (!step) return; e.preventDefault(); seekTo((A.currentTime + step) / d); });
  $('list').addEventListener('click', function (e) { var b = e.target.closest('.row'); if (!b) return; var i = +b.dataset.n; if (i === cur) { if (A.paused) A.play(); else A.pause(); } else pick(i, true); });
  document.addEventListener('keydown', function (e) { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $('pp').click(); } });
  if ('mediaSession' in navigator) { try { navigator.mediaSession.setActionHandler('nexttrack', function () { pick(cur + 1, true); }); navigator.mediaSession.setActionHandler('previoustrack', function () { if (A.currentTime > 3 || cur === 0) A.currentTime = 0; else pick(cur - 1, true); }); } catch (e) { } }
  var resizeT; addEventListener('resize', function () { clearTimeout(resizeT); resizeT = setTimeout(function () { if (M && cur >= 0) drawWave(M.items[cur]); }, 150); });
  drawWave(null);
  function loadFb() { if (window.firebase) return Promise.resolve(); var one = function (src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error("Couldn't load sign-in")); }; document.head.appendChild(s); }); };
    return one('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js').then(function () { return one('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js'); }); }
  $('signin').onclick = function () { $('gmsg').textContent = ''; loadFb().then(function () { if (!auth) { firebase.initializeApp(B.fb); auth = firebase.auth(); }
    var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return auth.signInWithPopup(p).catch(function (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) return auth.signInWithRedirect(p); throw e; }); })
    .then(function () { cur = -1; return load(); }).catch(function (e) { if (!/popup-closed|cancelled-popup/.test(e.code || '')) $('gmsg').textContent = e.message; }); };
  load().then(function () { if (M && M.requireAccount && !M.signedIn) loadFb().then(function () { if (!auth) { firebase.initializeApp(B.fb); auth = firebase.auth(); } auth.onAuthStateChanged(function (u) { if (u && !M.signedIn) { cur = -1; load(); } }); }).catch(function () {}); });
}
