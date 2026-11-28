// The admin panel's own routes (/admin, src/admin.js). index.js calls panelRoute() inside its admin block, after the admin check,
// so every route here is admin-only. Returns null for anything it does not handle.
//   GET    /v1/admin/overview                       counts for the dashboard tiles and the newest admin activity
//   GET    /v1/admin/status                         read-only configuration: payments, storage, migrations (Settings page)
//   GET    /v1/admin/logs?limit=&before=&app=&q=    client error logs, newest first; before = the last id you have
//   GET    /v1/admin/reports?status=open|done|all   message reports, newest first
//   POST   /v1/admin/reports/:id {status}           open, resolved (stored as 'done', as /v1/msg/admin uses) or dismissed
//   GET    /v1/admin/audit?limit=&before=           what admins changed, newest first
//   GET    /v1/admin/folders                        album folders with how many releases each holds
//   POST   /v1/admin/folders {id?, name, sort}      make (no id) or rename/reorder a folder; {order: [ids]} sets every folder's place
//   DELETE /v1/admin/folders/:id                    delete a folder; its releases go to no folder
//   POST   /v1/admin/releases/folder {ids, folder}  move releases into a folder (folder null = no folder)
//   GET    /v1/admin/codes                          card and wholesale code batches: made, used (the codes themselves are never kept)
//   GET    /v1/admin/profile-list?q=&limit=&before= profiles (D1) for the Profiles page, newest first
// The folder and audit routes need migration 021 (release_folders, releases.folder, admin_audit); without it they answer 500 "apply migration 021".
import { payConfig, weekOf, weekBounds } from './charts.js';

const NEED_021 = 'The admin panel tables are missing: apply migration 021 (migrations-021-artists-panel.sql)';
const is021 = e => /release_folders|admin_audit|no such column: (\w+\.)?folder|has no column named folder/i.test(String(e && e.message || e));
const clampInt = (v, lo, hi, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const rid = () => 'f_' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
const first = async (stmt, d = null) => { try { return await stmt.first(); } catch (e) { return d; } };

/* one row in admin_audit; never throws (a missing table must not stop the change itself) */
export async function audit(env, user, action, target, detail) {
  try {
    await env.DB.prepare('INSERT INTO admin_audit (at, uid, email, action, target, detail) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(Date.now(), user && user.uid || null, user && user.email || null, String(action).slice(0, 60), target == null ? null : String(target).slice(0, 200), detail == null ? null : (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 2000)).run();
    return true;
  } catch (e) { return false; }
}

export async function panelRoute(req, env, p, m, body, user, h) {
  const { json, fail } = h, DB = env.DB, url = new URL(req.url), q = url.searchParams;
  if (!/^\/v1\/admin\/(overview|status|logs|reports|audit|folders|releases\/folder|codes|profile-list)(\/|$)/.test(p)) return null;
  if (p === '/v1/admin/codes' && m !== 'GET') return null; // POST /v1/admin/codes (make codes) stays in index.js
  try { return await panel(); } catch (e) { if (is021(e)) return fail(500, NEED_021); throw e; }

  async function panel() {
    /* ---------- overview ---------- */
    if (p === '/v1/admin/overview' && m === 'GET') {
      const now = Date.now(), wk = weekBounds(weekOf(now)), n = async (sql, ...v) => { const r = await first(DB.prepare(sql).bind(...v)); return r ? Object.values(r)[0] || 0 : 0; };
      const rel = await first(DB.prepare('SELECT COUNT(*) total, COALESCE(SUM(listed), 0) listed FROM releases')) || { total: 0, listed: 0 };
      const tok = await first(DB.prepare('SELECT COUNT(*) minted, COUNT(redeemed) opened FROM tokens')) || { minted: 0, opened: 0 };
      const prof = await first(DB.prepare('SELECT COUNT(*) total, COUNT(handle) handles, COALESCE(SUM(verified), 0) verified FROM profiles')) || { total: 0, handles: 0, verified: 0 };
      const live = 'livemode = 1 AND refunded_at IS NULL AND note IS NULL';
      const salesAll = await first(DB.prepare(`SELECT COUNT(*) n, COALESCE(SUM(amount_cents), 0) cents FROM sales WHERE ${live}`)) || { n: 0, cents: 0 };
      const salesWeek = await first(DB.prepare(`SELECT COUNT(*) n, COALESCE(SUM(amount_cents), 0) cents FROM sales WHERE ${live} AND created_at >= ? AND created_at < ?`).bind(wk.from, wk.to)) || { n: 0, cents: 0 };
      const cloud = await first(DB.prepare('SELECT COUNT(*) users, COALESCE(SUM(bytes), 0) bytes FROM cloud_users')) || { users: 0, bytes: 0 };
      let recent = null, needs021 = false;
      try { recent = (await DB.prepare('SELECT * FROM admin_audit ORDER BY id DESC LIMIT 8').all()).results; } catch (e) { needs021 = true; }
      return json({
        accounts: await n('SELECT COUNT(*) FROM (SELECT uid FROM profiles UNION SELECT uid FROM cloud_users UNION SELECT owner FROM tokens)'),
        profiles: { total: prof.total, handles: prof.handles, verified: prof.verified },
        releases: { total: rel.total, listed: rel.listed, unlisted: rel.total - rel.listed },
        copies: { minted: tok.minted, opened: tok.opened },
        sales: { week: { count: salesWeek.n, cents: salesWeek.cents, label: wk.label }, all: { count: salesAll.n, cents: salesAll.cents } },
        cloud: { users: cloud.users, bytes: cloud.bytes },
        errors24h: await n('SELECT COUNT(*) FROM client_logs WHERE at > ?', now - 864e5),
        reportsOpen: await n("SELECT COUNT(*) FROM msg_reports WHERE status = 'open'"),
        recent, needs021,
      });
    }
    /* ---------- configuration (read-only) ---------- */
    if (p === '/v1/admin/status' && m === 'GET') {
      const has = async sql => { try { await DB.prepare(sql).first(); return true; } catch (e) { return false; } };
      const pay = payConfig(env);
      return json({
        pay: { on: pay.on, missing: pay.missing },
        storage: !!env.FILES, chats: !!env.CHATS, devices: !!env.HUBS,
        firebaseProject: env.FIREBASE_PROJECT || '', firebaseWebKey: !!env.FIREBASE_WEB_KEY, tokenKey: !!env.TOKEN_KEY, msgPepper: !!env.MSG_PEPPER,
        admins: String(env.ADMIN_EMAILS || '').split(',').map(s => s.trim()).filter(Boolean),
        devAuth: env.DEV_AUTH === '1',
        migrations: { '020': await has('SELECT upc FROM releases LIMIT 1'), '021': await has('SELECT id FROM release_folders LIMIT 1') && await has('SELECT folder FROM releases LIMIT 1') && await has('SELECT id FROM admin_audit LIMIT 1'), '028': await has('SELECT uid FROM msg_bans LIMIT 1') },
      });
    }
    /* ---------- client logs ---------- */
    if (p === '/v1/admin/logs' && m === 'GET') {
      const limit = clampInt(q.get('limit'), 1, 200, 50), before = clampInt(q.get('before'), 0, Number.MAX_SAFE_INTEGER, 0), app = (q.get('app') || '').slice(0, 20), text = (q.get('q') || '').trim().slice(0, 80);
      const where = [], v = [];
      if (before) { where.push('l.id < ?'); v.push(before); }
      if (app) { where.push('l.app = ?'); v.push(app); }
      if (text) { where.push("(l.what LIKE ? ESCAPE '\\' OR l.detail LIKE ? ESCAPE '\\' OR l.uid = ?)"); const like = '%' + text.replace(/[\\%_]/g, c => '\\' + c) + '%'; v.push(like, like, text); }
      const rows = (await DB.prepare('SELECT l.*, pr.handle FROM client_logs l LEFT JOIN profiles pr ON pr.uid = l.uid' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY l.id DESC LIMIT ?').bind(...v, limit + 1).all()).results;
      const more = rows.length > limit; if (more) rows.pop();
      const apps = (await DB.prepare('SELECT app, COUNT(*) n FROM client_logs WHERE app IS NOT NULL AND app != \'\' GROUP BY app ORDER BY n DESC LIMIT 30').all()).results;
      return json({ logs: rows, next: more ? rows[rows.length - 1].id : null, apps });
    }
    /* ---------- message reports ---------- */
    if (p === '/v1/admin/reports' && m === 'GET') {
      const st = q.get('status') || 'open', where = st === 'all' ? '' : st === 'open' ? "WHERE r.status = 'open'" : "WHERE r.status != 'open'";
      const rows = (await DB.prepare(`SELECT r.*, a.handle reporter_handle, b.handle reported_handle FROM msg_reports r LEFT JOIN profiles a ON a.uid = r.reporter LEFT JOIN profiles b ON b.uid = r.reported_uid ${where} ORDER BY r.at DESC LIMIT 200`).all()).results;
      const counts = await first(DB.prepare("SELECT COUNT(*) total, COALESCE(SUM(status = 'open'), 0) open FROM msg_reports")) || { total: 0, open: 0 };
      return json({ reports: rows.map(r => { let payload = null; try { payload = JSON.parse(r.payload); } catch (e) { } return { ...r, payload }; }), open: counts.open, total: counts.total });
    }
    { const rm = p.match(/^\/v1\/admin\/reports\/(\d+)$/); if (rm && m === 'POST') {
      const st = { open: 'open', resolved: 'done', done: 'done', dismissed: 'dismissed' }[String(body.status || '')]; if (!st) return fail(400, 'status must be open, resolved or dismissed');
      const r = await DB.prepare('UPDATE msg_reports SET status = ? WHERE id = ?').bind(st, +rm[1]).run(); if (!r.meta.changes) return fail(404, 'No such report');
      await audit(env, user, 'report.' + (st === 'done' ? 'resolve' : st === 'open' ? 'reopen' : 'dismiss'), 'report ' + rm[1]);
      return json({ ok: true, id: +rm[1], status: st }); } }
    /* ---------- audit trail ---------- */
    if (p === '/v1/admin/audit' && m === 'GET') {
      const limit = clampInt(q.get('limit'), 1, 200, 50), before = clampInt(q.get('before'), 0, Number.MAX_SAFE_INTEGER, 0);
      const rows = (await DB.prepare('SELECT * FROM admin_audit' + (before ? ' WHERE id < ?' : '') + ' ORDER BY id DESC LIMIT ?').bind(...(before ? [before] : []), limit + 1).all()).results;
      const more = rows.length > limit; if (more) rows.pop();
      return json({ rows, next: more ? rows[rows.length - 1].id : null });
    }
    /* ---------- folders for albums ---------- */
    if (p === '/v1/admin/folders' && m === 'GET') {
      const folders = (await DB.prepare('SELECT f.*, (SELECT COUNT(*) FROM releases r WHERE r.folder = f.id) count FROM release_folders f ORDER BY f.sort, f.created').all()).results;
      const none = await DB.prepare('SELECT COUNT(*) n FROM releases WHERE folder IS NULL OR folder NOT IN (SELECT id FROM release_folders)').first();
      return json({ folders, none: none.n });
    }
    if (p === '/v1/admin/folders' && m === 'POST') {
      if (Array.isArray(body.order)) { // the whole order at once: [id, id, ...]
        const ids = body.order.map(String).slice(0, 500); if (!ids.length) return fail(400, 'order is empty');
        await DB.batch(ids.map((id, i) => DB.prepare('UPDATE release_folders SET sort = ? WHERE id = ?').bind(i, id)));
        const names = new Map((await DB.prepare('SELECT id, name FROM release_folders').all()).results.map(f => [f.id, f.name]));
        await audit(env, user, 'folder.reorder', null, ids.map(id => names.get(id) || id).join(', '));
        return json({ ok: true });
      }
      const name = String(body.name || '').trim().slice(0, 80), sort = body.sort == null ? null : clampInt(body.sort, -1e6, 1e6, 0);
      if (body.id) {
        const f = await DB.prepare('SELECT * FROM release_folders WHERE id = ?').bind(String(body.id)).first(); if (!f) return fail(404, 'No such folder');
        if ('name' in body && !name) return fail(400, 'A folder needs a name');
        await DB.prepare('UPDATE release_folders SET name = ?, sort = ? WHERE id = ?').bind(name || f.name, sort == null ? f.sort : sort, f.id).run();
        if (name && name !== f.name) await audit(env, user, 'folder.rename', f.name, f.name + ' → ' + name);
        return json({ ok: true, folder: { ...f, name: name || f.name, sort: sort == null ? f.sort : sort } });
      }
      if (!name) return fail(400, 'A folder needs a name');
      const top = await DB.prepare('SELECT COALESCE(MAX(sort), -1) s FROM release_folders').first();
      const folder = { id: rid(), name, sort: sort == null ? top.s + 1 : sort, created: Date.now() };
      await DB.prepare('INSERT INTO release_folders (id, name, sort, created) VALUES (?, ?, ?, ?)').bind(folder.id, folder.name, folder.sort, folder.created).run();
      await audit(env, user, 'folder.create', name);
      return json({ ok: true, folder });
    }
    { const fd = p.match(/^\/v1\/admin\/folders\/([^/]+)$/); if (fd && m === 'DELETE') {
      const id = decodeURIComponent(fd[1]), f = await DB.prepare('SELECT * FROM release_folders WHERE id = ?').bind(id).first(); if (!f) return fail(404, 'No such folder');
      const res = await DB.batch([DB.prepare('UPDATE releases SET folder = NULL WHERE folder = ?').bind(id), DB.prepare('DELETE FROM release_folders WHERE id = ?').bind(id)]);
      await audit(env, user, 'folder.delete', f.name, res[0].meta.changes ? res[0].meta.changes + ' release' + (res[0].meta.changes === 1 ? '' : 's') + ' to no folder' : null);
      return json({ ok: true, moved: res[0].meta.changes }); } }
    if (p === '/v1/admin/releases/folder' && m === 'POST') {
      const ids = Array.isArray(body.ids) ? [...new Set(body.ids.map(String))].slice(0, 500) : []; if (!ids.length) return fail(400, 'Pick some releases');
      let folder = body.folder == null || body.folder === '' ? null : String(body.folder), f = null;
      if (folder) { f = await DB.prepare('SELECT * FROM release_folders WHERE id = ?').bind(folder).first(); if (!f) return fail(404, 'No such folder'); }
      const r = await DB.prepare('UPDATE releases SET folder = ? WHERE id IN (SELECT value FROM json_each(?))').bind(folder, JSON.stringify(ids)).run();
      await audit(env, user, 'release.folder', ids.join(', '), f ? 'to ' + f.name : 'to no folder');
      return json({ ok: true, moved: r.meta.changes });
    }
    /* ---------- code batches ---------- */
    if (p === '/v1/admin/codes' && m === 'GET') {
      const rows = (await DB.prepare('SELECT c.release, c.batch, COUNT(*) made, COUNT(c.used_by) used, MIN(c.created) created, MAX(c.used_at) last_used, r.title, r.artist FROM codes c LEFT JOIN releases r ON r.id = c.release GROUP BY c.release, c.batch ORDER BY created DESC LIMIT 500').all()).results;
      return json({ batches: rows });
    }
    /* ---------- profiles (D1) ---------- */
    if (p === '/v1/admin/profile-list' && m === 'GET') {
      const limit = clampInt(q.get('limit'), 1, 200, 50), before = clampInt(q.get('before'), 0, Number.MAX_SAFE_INTEGER, 0), text = (q.get('q') || '').trim().replace(/^@+/, '').slice(0, 80);
      const where = [], v = [];
      if (before) { where.push('joined < ?'); v.push(before); }
      if (text) { const like = '%' + text.replace(/[\\%_]/g, c => '\\' + c) + '%'; where.push("(handle LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR artist LIKE ? ESCAPE '\\' OR uid = ?)"); v.push(like, like, like, text); }
      if (q.get('verified') === '1') where.push('verified = 1');
      const rows = (await DB.prepare('SELECT uid, handle, name, artist, roles, verified, avatar, joined, private FROM profiles' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY joined DESC LIMIT ?').bind(...v, limit + 1).all()).results;
      const more = rows.length > limit; if (more) rows.pop();
      return json({ profiles: rows.map(r => ({ ...r, avatar: r.avatar ? '/v1/' + r.avatar : null })), next: more ? rows[rows.length - 1].joined : null });
    }
    return null;
  }
}
