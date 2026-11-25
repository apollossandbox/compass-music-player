// Cloud library: each account's projects, songs, covers and CD designs, kept in R2 under users/<uid>/.
//   GET  /v1/cloud                    usage, limit, trial end, when the library list was last saved
//   GET  /v1/cloud/library            the library list (JSON the desktop app writes)
//   PUT  /v1/cloud/library            save the library list
//   POST /v1/cloud/have {keys}        which files are already in the cloud (so only new ones upload)
//   PUT  /v1/cloud/file/:key          upload a file (song, cover, CD image)
//   GET  /v1/cloud/file/:key          download a file
//   POST /v1/cloud/links {keys}       short-lived play links for the phone
//   POST /v1/cloud/mpu, PUT /v1/cloud/mpu/:n, POST /v1/cloud/mpu/done   big files in parts (a request can't be over 100 MB)
// Free trial: 5 GB for one week. After that, uploads stop until a plan is chosen.
// Other plans are set from the release site: a size (limit_bytes) and an end date (plan_until, NULL = always), e.g. the 500 GB supporter plan.
export const TRIAL_BYTES = 5 * 1024 ** 3, TRIAL_MS = 7 * 864e5;
const keyOk = k => typeof k === 'string' && /^[A-Za-z0-9:_.-]{1,120}$/.test(k);

export async function account(env, uid) {
  let a = await env.DB.prepare('SELECT * FROM cloud_users WHERE uid = ?').bind(uid).first();
  if (!a) { const now = Date.now(); await env.DB.prepare('INSERT OR IGNORE INTO cloud_users (uid, bytes, trial_start, plan) VALUES (?, 0, ?, ?)').bind(uid, now, 'trial').run(); a = { uid, bytes: 0, trial_start: now, plan: 'trial', library_at: null }; }
  return a;
}
export const limitOf = a => a.plan === 'trial' ? TRIAL_BYTES : (a.limit_bytes || TRIAL_BYTES);
export const canUpload = a => a.plan === 'trial' ? Date.now() < a.trial_start + TRIAL_MS : !a.plan_until || Date.now() < a.plan_until;

export async function cloudRoute(req, env, user, p, m, json, fail, streamLink) {
  if (!p.startsWith('/v1/cloud')) return null;
  if (!env.FILES) return fail(503, 'Cloud storage is not switched on');
  const a = await account(env, user.uid), base = `users/${user.uid}/`;
  const info = () => ({ bytes: a.bytes, limit: limitOf(a), plan: a.plan, trialEnds: a.plan === 'trial' ? a.trial_start + TRIAL_MS : null, planUntil: a.plan_until || null, canUpload: canUpload(a), libraryAt: a.library_at });
  if (p === '/v1/cloud' && m === 'GET') return json(info());
  if (p === '/v1/cloud/library' && m === 'GET') { const o = await env.FILES.get(base + 'library.json'); return o ? new Response(o.body, { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } }) : json({ empty: true }); }
  if (p === '/v1/cloud/library' && m === 'PUT') {
    const text = await req.text(); if (text.length > 60e6) return fail(413, 'Library list is too big'); try { JSON.parse(text); } catch (e) { return fail(400, 'Not a library list'); }
    const now = Date.now(); await env.FILES.put(base + 'library.json', text, { httpMetadata: { contentType: 'application/json' } }); await env.DB.prepare('UPDATE cloud_users SET library_at = ? WHERE uid = ?').bind(now, user.uid).run(); a.library_at = now; return json({ ok: true, ...info() });
  }
  // projects another device asked for: the computer that has them uploads them on its next sync
  if (p === '/v1/cloud/requests' && m === 'GET') { const o = await env.FILES.get(base + 'requests.json'); return json({ requests: o ? JSON.parse(await o.text()) : [] }); }
  if (p === '/v1/cloud/requests' && m === 'PUT') { const body = await req.json().catch(() => null); const list = Array.isArray(body) ? body.filter(x => x && typeof x.id === 'string').slice(0, 500).map(x => ({ id: x.id.slice(0, 64), at: +x.at || Date.now() })) : []; await env.FILES.put(base + 'requests.json', JSON.stringify(list), { httpMetadata: { contentType: 'application/json' } }); return json({ ok: true, requests: list }); }
  if (p === '/v1/cloud/files' && m === 'GET') { // every file in your cloud with its size (for managing what's up there)
    const files = []; let cursor; for (let i = 0; i < 50; i++) { const l = await env.FILES.list({ prefix: base + 'files/', cursor, limit: 1000 }); for (const o of l.objects) files.push([o.key.slice(base.length + 6), o.size]); if (!l.truncated) break; cursor = l.cursor; }
    return json({ files, ...info() });
  }
  if (p === '/v1/cloud/remove' && m === 'POST') { // take files out of the cloud (the projects stay listed)
    const body = await req.json().catch(() => ({})), keys = (body.keys || []).filter(keyOk).slice(0, 5000); let freed = 0;
    for (let i = 0; i < keys.length; i += 50) { const heads = await Promise.all(keys.slice(i, i + 50).map(k => env.FILES.head(base + 'files/' + k))); const gone = keys.slice(i, i + 50).filter((k, j) => heads[j]); heads.forEach(h => { if (h) freed += h.size; }); if (gone.length) await env.FILES.delete(gone.map(k => base + 'files/' + k)); }
    if (freed) { await env.DB.prepare('UPDATE cloud_users SET bytes = MAX(0, bytes - ?) WHERE uid = ?').bind(freed, user.uid).run(); a.bytes = Math.max(0, a.bytes - freed); }
    return json({ ok: true, freed, ...info() });
  }
  if (p === '/v1/cloud/have' && m === 'POST') {
    const body = await req.json().catch(() => ({})), keys = (body.keys || []).filter(keyOk).slice(0, 5000), have = [];
    for (let i = 0; i < keys.length; i += 100) { const chunk = keys.slice(i, i + 100); const res = await Promise.all(chunk.map(k => env.FILES.head(base + 'files/' + k))); res.forEach((h, j) => { if (h) have.push(chunk[j]); }); }
    return json({ have });
  }
  if (p === '/v1/cloud/links' && m === 'POST') {
    const body = await req.json().catch(() => ({})), out = {}; for (const k of (body.keys || []).filter(keyOk).slice(0, 500)) out[k] = await streamLink(env, '@' + user.uid, 'files/' + k, user.uid); return json({ links: out });
  }
  // big files go up in parts: start, send each part, finish
  if (p === '/v1/cloud/mpu' && m === 'POST') {
    const body = await req.json().catch(() => ({})), k = body.key; if (!keyOk(k)) return fail(400, 'Bad file name');
    if (!canUpload(a)) return fail(402, a.plan === 'trial' ? 'Your free cloud week has ended. Choose a plan to keep uploading.' : 'Your cloud plan has ended. Choose a plan to keep uploading.');
    const size = +body.size; if (!(size > 0)) return fail(400, 'Say how big the file is'); const old = await env.FILES.head(base + 'files/' + k); if (a.bytes + size - (old ? old.size : 0) > limitOf(a)) return fail(413, 'Your cloud storage is full');
    const up = await env.FILES.createMultipartUpload(base + 'files/' + k, { httpMetadata: { contentType: String(body.type || 'application/octet-stream') } }); return json({ id: up.uploadId });
  }
  { const pm = p.match(/^\/v1\/cloud\/mpu\/(\d{1,4})$/); if (pm && m === 'PUT') {
    const k = new URL(req.url).searchParams.get('key'), id = new URL(req.url).searchParams.get('id'); if (!keyOk(k) || !id) return fail(400, 'Bad upload');
    const len = +req.headers.get('content-length'); if (!canUpload(a) || !(len > 0) || a.bytes + len > limitOf(a)) return fail(413, 'Your cloud storage is full'); const part = await env.FILES.resumeMultipartUpload(base + 'files/' + k, id).uploadPart(+pm[1], len > 0 && req.body ? req.body : await req.arrayBuffer());
    return json({ n: part.partNumber, etag: part.etag }); } }
  if (p === '/v1/cloud/mpu/done' && m === 'POST') {
    const body = await req.json().catch(() => ({})), k = body.key; if (!keyOk(k) || !body.id || !Array.isArray(body.parts)) return fail(400, 'Bad upload');
    const key = base + 'files/' + k, old = await env.FILES.head(key);
    const obj = await env.FILES.resumeMultipartUpload(key, body.id).complete(body.parts.map(x => ({ partNumber: +x.n, etag: String(x.etag) })));
    const grow = obj.size - (old ? old.size : 0);
    if (a.bytes + grow > limitOf(a)) { await env.FILES.delete(key); if (old) await env.DB.prepare('UPDATE cloud_users SET bytes = MAX(0, bytes - ?) WHERE uid = ?').bind(old.size, user.uid).run(); return fail(413, 'Your cloud storage is full'); } // the finished file is checked too: a wrong size at the start can't get past the limit
    await env.DB.prepare('UPDATE cloud_users SET bytes = MAX(0, bytes + ?) WHERE uid = ?').bind(grow, user.uid).run(); a.bytes += grow; return json({ ok: true, ...info() });
  }
  if (p === '/v1/cloud/mpu/abort' && m === 'POST') { const body = await req.json().catch(() => ({})); if (keyOk(body.key) && body.id) { try { await env.FILES.resumeMultipartUpload(base + 'files/' + body.key, body.id).abort(); } catch (e) { } } return json({ ok: true }); }
  const fm = p.match(/^\/v1\/cloud\/file\/([^/]+)$/); if (fm) {
    const k = decodeURIComponent(fm[1]); if (!keyOk(k)) return fail(400, 'Bad file name'); const key = base + 'files/' + k;
    if (m === 'GET') { const o = await env.FILES.get(key); if (!o) return fail(404, 'Not in the cloud'); return new Response(o.body, { headers: { 'content-type': o.httpMetadata && o.httpMetadata.contentType || 'application/octet-stream', 'access-control-allow-origin': '*' } }); }
    if (m === 'PUT') {
      if (!canUpload(a)) return fail(402, a.plan === 'trial' ? 'Your free cloud week has ended. Choose a plan to keep uploading.' : 'Your cloud plan has ended. Choose a plan to keep uploading.');
      const len = +req.headers.get('content-length'), old = await env.FILES.head(key);
      const body = len > 0 && req.body ? req.body : await req.arrayBuffer(), size = len > 0 ? len : body.byteLength, grow = size - (old ? old.size : 0);
      if (a.bytes + grow > limitOf(a)) return fail(413, 'Your cloud storage is full');
      await env.FILES.put(key, body, { httpMetadata: { contentType: req.headers.get('content-type') || 'application/octet-stream' } });
      await env.DB.prepare('UPDATE cloud_users SET bytes = MAX(0, bytes + ?) WHERE uid = ?').bind(grow, user.uid).run(); a.bytes += grow; return json({ ok: true, ...info() });
    }
    if (m === 'DELETE') { const old = await env.FILES.head(key); if (old) { await env.FILES.delete(key); await env.DB.prepare('UPDATE cloud_users SET bytes = MAX(0, bytes - ?) WHERE uid = ?').bind(old.size, user.uid).run(); } return json({ ok: true }); }
  }
  return fail(404, 'Not found');
}
