// Notes: each account's notes for projects and songs, kept in R2 at users/<uid>/notes.json.
//   GET /v1/notes    the notes document: { v, at, notes: [...], gone: { id: deletedAt } }
//   PUT /v1/notes    send your notes; the server merges them with what it has (by note id, newest `updated` wins;
//                    a deletion wins over any older edit) and returns the merged document.
// Free for every signed-in user, whatever their cloud plan: notes never touch the cloud quota (cloud_users is not read
// or written here), and the document is capped at NOTES_MAX bytes instead.
// Room to grow: a note can carry `folder` (a folder id) and `links` (ids of other notes), so folders and a main note
// that links others can come later without changing the format.
export const NOTES_MAX = 2 * 1024 * 1024; // 2 MB
const ID = /^[A-Za-z0-9_-]{1,40}$/, KIND = /^[a-z]{1,16}$/, GONE_MS = 90 * 864e5;
const num = x => (typeof x === 'number' && isFinite(x) && x > 0 ? Math.floor(x) : 0);
const str = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');

// one note, cleaned: only known fields, bounded sizes. Returns null for anything that isn't a note.
export function cleanNote(n) {
  if (!n || typeof n !== 'object' || !ID.test(n.id || '') || !KIND.test(n.kind || '')) return null;
  const ref = str(n.ref, 120); if (!ref) return null;
  const o = { id: n.id, kind: n.kind, ref, title: str(n.title, 300), body: str(n.body, 400000), created: num(n.created), updated: num(n.updated) };
  if (!o.created) o.created = o.updated; if (!o.updated) o.updated = o.created;
  if (typeof n.folder === 'string' && ID.test(n.folder)) o.folder = n.folder;
  if (Array.isArray(n.links)) o.links = n.links.filter(x => typeof x === 'string' && ID.test(x)).slice(0, 200);
  return o;
}
function cleanDoc(d) {
  const notes = {}, gone = {};
  if (d && typeof d.gone === 'object' && d.gone) for (const [k, v] of Object.entries(d.gone)) if (ID.test(k) && num(v)) gone[k] = num(v);
  for (const n of (d && Array.isArray(d.notes) ? d.notes : [])) { const c = cleanNote(n); if (c) notes[c.id] = c; }
  return { notes, gone };
}
// merge b into a: per note id the newest `updated` wins; a deletion wins over edits made before it
export function mergeNotes(a, b) {
  const notes = { ...a.notes }, gone = { ...a.gone };
  for (const [k, v] of Object.entries(b.gone)) if (!(gone[k] >= v)) gone[k] = v;
  for (const n of Object.values(b.notes)) { const o = notes[n.id]; if (!o || n.updated > o.updated) notes[n.id] = n; }
  const old = Date.now() - GONE_MS;
  for (const [k, v] of Object.entries(gone)) { if (notes[k] && notes[k].updated > v) delete gone[k]; else { delete notes[k]; if (v < old) delete gone[k]; } }
  return { notes, gone };
}
const outDoc = m => ({ v: 1, at: Date.now(), notes: Object.values(m.notes).sort((x, y) => y.updated - x.updated), gone: m.gone });

export async function notesRoute(req, env, user, p, m, json, fail) {
  if (p !== '/v1/notes') return null;
  if (!user) return fail(401, 'Sign in first');
  if (!env.FILES) return fail(503, 'Cloud storage is not switched on');
  const key = `users/${user.uid}/notes.json`;
  const read = async () => { const o = await env.FILES.get(key); if (!o) return { notes: {}, gone: {} }; try { return cleanDoc(JSON.parse(await o.text())); } catch (e) { return { notes: {}, gone: {} }; } };
  if (m === 'GET') return json(outDoc(await read()));
  if (m === 'PUT') {
    const big = () => fail(413, 'Your notes are over 2 MB. Shorten or delete some notes.');
    if (+(req.headers.get('content-length') || 0) > NOTES_MAX) return big();
    const buf = await req.arrayBuffer(); if (buf.byteLength > NOTES_MAX) return big();
    let d; try { d = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { return fail(400, 'Not a notes document'); }
    if (!d || typeof d !== 'object' || !Array.isArray(d.notes)) return fail(400, 'Not a notes document');
    const out = outDoc(mergeNotes(await read(), cleanDoc(d))), body = JSON.stringify(out);
    if (new TextEncoder().encode(body).length > NOTES_MAX) return big();
    await env.FILES.put(key, body, { httpMetadata: { contentType: 'application/json' } });
    return json(out);
  }
  return fail(405, 'Use GET or PUT');
}
