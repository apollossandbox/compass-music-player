// The admin panel's routes (src/panel-api.js) and its page (src/admin.js). Miniflare runs the Worker with D1 and R2 in memory. Run: npm test
import { Miniflare } from 'miniflare';
import { readFileSync } from 'node:fs';
import { adminPage } from '../src/admin.js';

let fails = 0; const ok = (name, v) => { console.log((v ? 'PASS ' : 'FAIL ') + name); if (!v) fails++; };
const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const stmts = sql => sql.replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean);
const { privateKey } = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const TOKEN_KEY = JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey));
async function worker(sql) {
  const mf = new Miniflare({ modules: true, modulesRoot: new URL('../../..', import.meta.url).pathname, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: new URL('../src/index.js', import.meta.url).pathname, compatibilityDate: '2025-06-01',
    d1Databases: ['DB'], r2Buckets: ['FILES'], bindings: { TOKEN_KEY, DEV_AUTH: '1', FIREBASE_PROJECT: 'compass-b7b11', ADMIN_EMAILS: 'admin@example.com' } });
  const db = await mf.getD1Database('DB'); for (const st of stmts(sql)) await db.prepare(st).run();
  const call = async (path, { as = 'a1:admin@example.com', body, method } = {}) => { const r = await mf.dispatchFetch('http://x' + path, { method: method || (body ? 'POST' : 'GET'), headers: { ...(as ? { authorization: 'Bearer dev:' + as } : {}), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { s: r.status, j, h: r.headers }; };
  return { mf, db, call };
}
const { mf, db, call } = await worker(schema);
const FAN = 'u1:fan@example.com', now = Date.now();

/* ---------- seed ---------- */
for (const [id, title, listed] of [['alpha', 'Alpha', 1], ['beta', 'Beta', 1], ['gamma', 'Gamma', 0], ['delta', 'Delta', 1]]) await call('/v1/admin/release', { body: { id, title, artist: 'Band', listed: !!listed, free: true } });
for (const [uid, handle, verified, artist] of [['p1', 'nova', 1, 'Nova'], ['p2', 'ivy', 0, 'Ivy'], ['p3', 'sam', 0, '']]) await db.prepare('INSERT INTO profiles (uid, handle, name, artist, verified, joined) VALUES (?, ?, ?, ?, ?, ?)').bind(uid, handle, handle, artist, verified, now - 1000 * uid.charCodeAt(1)).run();
await call('/v1/admin/grant', { body: { uid: 'buyer0001', release: 'alpha' } }); await call('/v1/admin/grant', { body: { uid: 'buyer0002', release: 'alpha' } });
await db.prepare('UPDATE tokens SET redeemed = ? WHERE owner = ?').bind(now, 'buyer0001').run();
await db.prepare('INSERT INTO cloud_users (uid, bytes, trial_start, plan) VALUES (?, ?, ?, ?), (?, ?, ?, ?)').bind('buyer0001', 1000, now, 'trial', 'p1', 500, now, 'trial').run();
const sale = (id, cents, at, extra = {}) => db.prepare('INSERT INTO sales (id, release, uid, amount_cents, currency, stripe_session, livemode, created_at, refunded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, 'alpha', 'buyer0001', cents, 'usd', 'cs_' + id, extra.live ?? 1, at, extra.refunded ?? null).run();
await sale('s1', 999, now - 3600e3); await sale('s2', 999, now - 60 * 864e5); await sale('s3', 999, now - 3600e3, { live: 0 }); await sale('s4', 999, now - 3600e3, { refunded: now });
for (let i = 0; i < 12; i++) await db.prepare('INSERT INTO client_logs (uid, at, app, what, detail) VALUES (?, ?, ?, ?, ?)').bind(i % 2 ? 'p1' : 'buyer0001', now - (12 - i) * 60e3 - (i === 0 ? 2 * 864e5 : 0), i % 3 ? 'desktop' : 'phone', i === 5 ? 'odd 100% thing' : 'play failed', 'detail ' + i).run();
for (const [r, who, st] of [['p2', 'p3', 'open'], ['p1', 'p3', 'open'], ['p1', 'p2', 'done']]) await db.prepare('INSERT INTO msg_reports (reporter, chat_id, reported_uid, reason, payload, at, status) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(r, 'c1', who, 'spam', JSON.stringify({ messages: [{ id: 'm', sender: who, at: now, text: 'buy now' }], server: [] }), now, st).run();

/* ---------- admins only ---------- */
for (const [p, m] of [['/v1/admin/overview'], ['/v1/admin/status'], ['/v1/admin/logs'], ['/v1/admin/reports'], ['/v1/admin/audit'], ['/v1/admin/folders'], ['/v1/admin/codes'], ['/v1/admin/profile-list'], ['/v1/admin/folders', { name: 'x' }], ['/v1/admin/releases/folder', { ids: ['alpha'], folder: null }], ['/v1/admin/reports/1', { status: 'resolved' }]]) {
  ok('non-admin gets 403: ' + (m ? 'POST ' : 'GET ') + p, (await call(p, { as: FAN, body: m })).s === 403);
}
ok('signed out gets 401', (await call('/v1/admin/overview', { as: null })).s === 401);
ok('non-admin cannot delete a folder', (await call('/v1/admin/folders/x', { as: FAN, method: 'DELETE' })).s === 403);

/* ---------- overview ---------- */
{ const o = (await call('/v1/admin/overview')).j;
  ok('overview: releases listed / unlisted', o.releases.total === 4 && o.releases.listed === 3 && o.releases.unlisted === 1);
  ok('overview: copies minted and opened', o.copies.minted === 2 && o.copies.opened === 1);
  ok('overview: profiles and verified', o.profiles.handles === 3 && o.profiles.verified === 1);
  ok('overview: accounts = profiles, cloud and owners together', o.accounts === 5); // p1 p2 p3 buyer0001 buyer0002
  ok('overview: sales this week (live, not refunded)', o.sales.week.count === 1 && o.sales.week.cents === 999 && /^Fri /.test(o.sales.week.label));
  ok('overview: sales all time', o.sales.all.count === 2 && o.sales.all.cents === 1998);
  ok('overview: cloud storage', o.cloud.users === 2 && o.cloud.bytes === 1500);
  ok('overview: client errors in the last 24 h', o.errors24h === 11);
  ok('overview: open reports', o.reportsOpen === 2);
  ok('overview: recent activity (empty yet)', Array.isArray(o.recent) && o.recent.length === 0 && o.needs021 === false); }
{ const s = (await call('/v1/admin/status')).j; ok('status: migrations and storage', s.migrations['020'] && s.migrations['021'] && s.storage === true && s.devAuth === true && s.admins[0] === 'admin@example.com' && s.pay.on === false); }

/* ---------- folders ---------- */
const f1 = (await call('/v1/admin/folders', { body: { name: 'Albums' } })).j.folder, f2 = (await call('/v1/admin/folders', { body: { name: 'Singles' } })).j.folder;
ok('folders: made with ids and places', f1 && f2 && f1.id !== f2.id && f2.sort === f1.sort + 1);
ok('folders: a name is needed', (await call('/v1/admin/folders', { body: { name: '  ' } })).s === 400);
ok('folders: rename', (await call('/v1/admin/folders', { body: { id: f1.id, name: 'LPs' } })).j.folder.name === 'LPs');
ok('folders: rename an unknown folder is 404', (await call('/v1/admin/folders', { body: { id: 'nope', name: 'X' } })).s === 404);
await call('/v1/admin/folders', { body: { order: [f2.id, f1.id] } });
{ const L = (await call('/v1/admin/folders')).j; ok('folders: listed in the new order', L.folders.map(f => f.id).join() === [f2.id, f1.id].join() && L.none === 4); }
await call('/v1/admin/folders', { body: { id: f1.id, sort: -5 } });
ok('folders: sort on its own moves one', (await call('/v1/admin/folders')).j.folders[0].id === f1.id);
{ const r = await call('/v1/admin/releases/folder', { body: { ids: ['alpha', 'beta', 'nope'], folder: f1.id } }); ok('move: two releases into a folder', r.j.moved === 2); }
ok('move: into an unknown folder is 404', (await call('/v1/admin/releases/folder', { body: { ids: ['gamma'], folder: 'nope' } })).s === 404);
ok('move: no ids is 400', (await call('/v1/admin/releases/folder', { body: { ids: [], folder: null } })).s === 400);
{ const L = (await call('/v1/admin/folders')).j; ok('folders: counts', L.folders.find(f => f.id === f1.id).count === 2 && L.none === 2); }
{ const R = (await call('/v1/admin/releases')).j.releases; ok('releases list carries the folder', R.find(r => r.id === 'alpha').folder === f1.id && R.find(r => r.id === 'gamma').folder === null); }
await call('/v1/admin/release', { body: { id: 'alpha', title: 'Alpha (new title)', artist: 'Band', listed: true, free: true } });
ok('saving a release keeps its folder', (await db.prepare('SELECT folder FROM releases WHERE id = ?').bind('alpha').first()).folder === f1.id);
await call('/v1/admin/releases/folder', { body: { ids: ['beta'], folder: null } });
ok('move: to no folder', (await db.prepare('SELECT folder FROM releases WHERE id = ?').bind('beta').first()).folder === null);
await call('/v1/admin/releases/folder', { body: { ids: ['delta'], folder: f2.id } });
{ const r = await call('/v1/admin/folders/' + f1.id, { method: 'DELETE' }); ok('delete folder: its releases go to no folder', r.j.ok && r.j.moved === 1 && (await db.prepare('SELECT folder FROM releases WHERE id = ?').bind('alpha').first()).folder === null); }
ok('delete folder: gone, the other stays', (await call('/v1/admin/folders')).j.folders.map(f => f.id).join() === f2.id);
ok('delete an unknown folder is 404', (await call('/v1/admin/folders/nope', { method: 'DELETE' })).s === 404);

/* ---------- logs ---------- */
{ const a = (await call('/v1/admin/logs?limit=5')).j, b = (await call('/v1/admin/logs?limit=5&before=' + a.next)).j, c = (await call('/v1/admin/logs?limit=5&before=' + b.next)).j;
  ok('logs: newest first', a.logs[0].detail === 'detail 11' && a.logs.every((l, i) => !i || l.id < a.logs[i - 1].id));
  ok('logs: pages do not overlap and end', a.logs.length === 5 && b.logs.length === 5 && c.logs.length === 2 && c.next === null && b.logs[0].id < a.logs[4].id);
  ok('logs: profile handle joined', a.logs.some(l => l.handle === 'nova'));
  ok('logs: apps with counts', a.apps.find(x => x.app === 'desktop').n === 8 && a.apps.find(x => x.app === 'phone').n === 4); }
ok('logs: filter by app', (await call('/v1/admin/logs?app=phone')).j.logs.every(l => l.app === 'phone'));
ok('logs: search what and detail', (await call('/v1/admin/logs?q=detail%207')).j.logs.map(l => l.detail).join() === 'detail 7');
ok('logs: % is a plain character', (await call('/v1/admin/logs?q=' + encodeURIComponent('100%'))).j.logs.length === 1 && (await call('/v1/admin/logs?q=' + encodeURIComponent('%'))).j.logs.length === 1);
ok('logs: search by account ID', (await call('/v1/admin/logs?q=p1')).j.logs.length === 6);
ok('logs: limit is capped', (await call('/v1/admin/logs?limit=99999')).j.logs.length === 12);

/* ---------- reports ---------- */
{ const o = (await call('/v1/admin/reports')).j; ok('reports: open ones by default, with handles and payload', o.reports.length === 2 && o.open === 2 && o.total === 3 && o.reports[0].reported_handle === 'sam' && o.reports[0].payload.messages[0].text === 'buy now');
  const id = o.reports[0].id, r = await call('/v1/admin/reports/' + id, { body: { status: 'resolved' } });
  ok('reports: resolve', r.j.status === 'done' && (await db.prepare('SELECT status FROM msg_reports WHERE id = ?').bind(id).first()).status === 'done');
  ok('reports: resolved list', (await call('/v1/admin/reports?status=done')).j.reports.length === 2 && (await call('/v1/admin/reports?status=all')).j.reports.length === 3);
  await call('/v1/admin/reports/' + id, { body: { status: 'open' } }); ok('reports: reopen', (await call('/v1/admin/reports')).j.open === 2);
  ok('reports: a bad status is 400', (await call('/v1/admin/reports/' + id, { body: { status: 'zap' } })).s === 400);
  ok('reports: an unknown report is 404', (await call('/v1/admin/reports/99999', { body: { status: 'dismissed' } })).s === 404); }

/* ---------- audit ---------- */
{ const a = (await call('/v1/admin/audit?limit=100')).j, acts = a.rows.map(r => r.action);
  ok('audit: newest first', a.rows.every((r, i) => !i || r.id < a.rows[i - 1].id) && a.rows[0].action === 'report.reopen');
  ok('audit: folder, move and report changes are recorded', ['folder.create', 'folder.rename', 'folder.reorder', 'folder.delete', 'release.folder', 'report.resolve'].every(x => acts.includes(x)));
  ok('audit: who and what', a.rows.every(r => r.email === 'admin@example.com' && r.uid === 'a1' && r.at > 0) && a.rows.find(r => r.action === 'folder.rename').detail === 'Albums → LPs' && a.rows.some(r => r.action === 'folder.create' && r.target === 'Albums') && a.rows.find(r => r.action === 'folder.reorder').detail === 'Singles, LPs');
  ok('audit: failed changes are not recorded', !a.rows.some(r => r.action === 'report.dismiss'));
  const p1 = (await call('/v1/admin/audit?limit=3')).j, p2 = (await call('/v1/admin/audit?limit=3&before=' + p1.next)).j;
  ok('audit: paging', p1.rows.length === 3 && p2.rows.length === 3 && p2.rows[0].id < p1.rows[2].id); }
ok('overview: recent activity', (await call('/v1/admin/overview')).j.recent.length === 8);

/* ---------- code batches, profile list ---------- */
await call('/v1/admin/codes', { body: { release: 'beta', count: 3, batch: 'Show' } });
await db.prepare("UPDATE codes SET used_by = 'x', used_at = ? WHERE rowid = (SELECT MIN(rowid) FROM codes)").bind(now).run();
{ const b = (await call('/v1/admin/codes')).j.batches; ok('codes: batches with made and used, never the codes', b.length === 1 && b[0].made === 3 && b[0].used === 1 && b[0].title === 'Beta' && !JSON.stringify(b).includes('hash')); }
{ const a = (await call('/v1/admin/profile-list')).j, v = (await call('/v1/admin/profile-list?verified=1')).j, q = (await call('/v1/admin/profile-list?q=%40iv')).j, pg = (await call('/v1/admin/profile-list?limit=2')).j;
  ok('profile list: newest first, filters', a.profiles.length === 3 && v.profiles.map(x => x.handle).join() === 'nova' && q.profiles.map(x => x.handle).join() === 'ivy');
  ok('profile list: paging', pg.profiles.length === 2 && pg.next && (await call('/v1/admin/profile-list?limit=2&before=' + pg.next)).j.profiles.length === 1); }
ok('routes it does not own fall through (404)', (await call('/v1/admin/nothing-here')).s === 404);

/* ---------- the page ---------- */
{ const r = await mf.dispatchFetch('http://x/admin'), html = await r.text();
  ok('page: served with no-store and the frame guard', r.status === 200 && r.headers.get('cache-control') === 'no-store' && r.headers.get('x-frame-options') === 'DENY');
  ok('page: DEV_AUTH offers the local test sign-in, without Firebase', html.includes('id="dev-uid"') && !html.includes('firebase-app-compat')); }
for (const dev of [false, true]) { const html = adminPage({ apiKey: 'k', authDomain: 'a', projectId: 'p' }, dev), inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let compiles = true; for (const s of inline) { try { new Function(s); } catch (e) { compiles = false; console.log(e.message); } }
  ok('page (' + (dev ? 'dev' : 'production') + '): its scripts compile', inline.length === 2 && compiles);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); ok('page (' + (dev ? 'dev' : 'production') + '): ids are unique', ids.length === new Set(ids).size);
  if (!dev) ok('page (production): Google sign-in only, no dev token', !html.includes('id="dev-uid"') && html.includes('firebase-auth-compat') && html.includes('const CFG = {"apiKey":"k"') && html.includes('DEV = false'));
  ok('page (' + (dev ? 'dev' : 'production') + '): every sidebar page has a section', ['overview', 'releases', 'artists', 'store', 'codes', 'accounts', 'profiles', 'reports', 'sales', 'logs', 'audit', 'settings'].every(p => html.includes('href="#/' + p + '"') && html.includes('data-page="' + p + '"')));
  const secs = [...html.matchAll(/<details class="sec[^"]*" data-sec="([^"]+)" id="sec-\1"( open)?>/g)].map(m => [m[1], !!m[2]]), open = k => (secs.find(x => x[0] === k) || [])[1];
  ok('page: the release editor is collapsible groups, Details open', ['r-details', 'r-artist', 'r-checkout', 'r-chart', 'r-songs', 'r-cover', 'r-kit'].every(k => secs.some(x => x[0] === k)) && open('r-details') && !['r-artist', 'r-checkout', 'r-chart', 'r-songs', 'r-cover', 'r-kit'].some(open));
  ok('page: every group has a summary line', secs.length > 20 && secs.every(([k]) => html.includes('id="sum-' + k + '"'))); }
await mf.dispose();

/* ---------- before migration 021: clear message, the rest keeps working ---------- */
{ const { mf: mf0, call: c0 } = await worker(schema.split('-- @@021')[0]);
  const f = await c0('/v1/admin/folders'); ok('no 021: folders say apply migration 021', f.s === 500 && /apply migration 021/.test(f.j.error));
  ok('no 021: making a folder too', /apply migration 021/.test((await c0('/v1/admin/folders', { body: { name: 'A' } })).j.error));
  ok('no 021: moving releases too', /apply migration 021/.test((await c0('/v1/admin/releases/folder', { body: { ids: ['a'], folder: null } })).j.error));
  ok('no 021: audit too', /apply migration 021/.test((await c0('/v1/admin/audit')).j.error));
  const o = await c0('/v1/admin/overview'); ok('no 021: overview still works and says so', o.s === 200 && o.j.needs021 === true && o.j.recent === null);
  await c0('/v1/admin/release', { body: { id: 'one', title: 'One', artist: 'A' } }); await c0('/v1/log', { as: 'u1:fan@example.com', body: { app: 'web', what: 'x' } });
  ok('no 021: logs still work', (await c0('/v1/admin/logs')).j.logs.length === 1);
  ok('no 021: the releases list still works', (await c0('/v1/admin/releases')).j.releases.length === 1);
  ok('no 021: status says not applied', (await c0('/v1/admin/status')).j.migrations['021'] === false);
  await mf0.dispose(); }

console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
