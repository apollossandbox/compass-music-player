// End-to-end encrypted messages: DMs and groups (docs/plan-messaging.md). The crypto is shared/e2e.js.
// The server stores only ciphertext, signatures and per-device wrapped keys. It never sees text, pictures or file names;
// it knows who talks to whom and when, sizes, and membership (needed for delivery and blocking abuse).
// The one exception is Report: the reporter's device decrypts the messages they choose and sends them on purpose.
//
// All routes are under /v1/msg and need sign-in (Firebase ID token). "who" is a uid, or "@handle".
// Keys and devices
//   GET  /v1/msg/identity                     my identity public keys (or null)
//   POST /v1/msg/identity {ecdh, sign, reset} publish my identity; reset replaces it (old devices are revoked, history is lost)
//   GET  /v1/msg/keys/:who                    someone's identity and devices (to check old messages)
//   POST /v1/msg/devices {id, ecdh, sign, cert, name}   register this device (cert = identity signature; max 10 devices)
//   GET  /v1/msg/devices                      my devices
//   DELETE /v1/msg/devices/:id                remove one of my devices
// PIN backup of the identity
//   PUT  /v1/msg/backup {blob, secret, verifier, vsalt, iter}  GET /v1/msg/backup  POST /v1/msg/backup/unlock {verifier}  DELETE /v1/msg/backup
// Chats
//   POST /v1/msg/chats {kind:'dm', with} | {kind:'group', members, nameEnc}
//   GET  /v1/msg/chats?box=inbox|requests&since=&device=   list, each with members, unread and the last message (polling uses since)
//   GET  /v1/msg/unread                       totals for the sidebar badge
//   GET  /v1/msg/chats/:id?device=            one chat
//   GET  /v1/msg/chats/:id/keys               member identities and devices to encrypt to
//   POST /v1/msg/chats/:id/members {add:[who]}   POST .../members/remove {who}   POST .../leave   POST .../role {who, role}
//   POST /v1/msg/chats/:id/mute {muted}   POST .../name {nameEnc}
//   POST /v1/msg/chats/:id/accept | decline | block       message requests
// Messages
//   POST /v1/msg/chats/:id/messages {id, device, kind, ct, sig, keys:[{device, wrapped}] | skey:{keyId, n}, atts}
//   GET  /v1/msg/chats/:id/messages?device=&after=<ver>|before=<seq>&limit=
//   POST /v1/msg/chats/:id/messages/:mid/edit {device, ct, sig, keys | skey}   POST .../:mid/delete
//   POST /v1/msg/chats/:id/read {seq}   POST /v1/msg/chats/:id/typing
//   PUT  /v1/msg/chats/:id/att (raw bytes, or JSON {data: base64url})   GET /v1/msg/chats/:id/att/:att (?json=1: {data, size, expires, preview})
//   PUT  /v1/msg/chats/:id/att?previewOf=:att  an encrypted MP3 preview of one of my attachments (bh-stream): it expires with it,
//                                             and GET .../att/:att names it in x-preview
//   POST /v1/msg/chats/:id/cloudref {key, name}   GET /v1/msg/chats/:id/ref/:ref (plays the MP3 copy s:<key> when there is one)
//   GET  /v1/msg/chats/:id/ref/:ref?dl=1      the original file, as a download
//   GET  /v1/msg/chats/:id/ws?token=&device=  WebSocket for live events (Durable Object per chat)
// Settings and abuse
//   GET/PUT /v1/msg/settings {allow: everyone|following|friends|nobody}
//          Friends (mutual follows, bh-social2) always land in the inbox, never in Requests (unless you chose nobody).
//   POST /v1/msg/report {chatId, who, reason, messages:[{id, sender, at, text}]}
//   GET  /v1/msg/admin/reports   POST /v1/msg/admin/reports/:id {status}     (admin)
import { verifyDevice, verifyMessage, importPublicKeys, b64u, unb64u, utf8 } from '../../../shared/e2e.js';
import { parseRange } from './limits.js';
import { account as cloudAccount, limitOf as cloudLimitOf, canUpload as cloudCanUpload, take as cloudTake, giveBack as cloudGiveBack } from './cloud.js';

export const MAX_DEVICES = 10, MAX_MEMBERS = 100, MAX_PIN_TRIES = 10, CHANGE_WINDOW = 24 * 3600e3;
export const MAX_CT = 96 * 1024, MAX_ATT = 25 * 1024 * 1024, KINDS = ['msg', 'skey', 'react', 'meta'];
/* files in chats: a file sent in a chat lasts one week and counts against nobody's storage; downloading is free. A file already in your cloud is shared by reference and lasts while it's there. Saving a shared file into your own cloud counts against your storage. */
export const ATT_TTL = 7 * 24 * 3600e3, MAX_ATT_LIVE = 2 * 1024 ** 3; // per person: at most 2 GB of chat files that haven't expired yet
const mediaType = t => { t = String(t || '').toLowerCase().split(';')[0].trim(); return /^(audio|video|model)\/[a-z0-9.+-]+$/.test(t) || (/^image\/[a-z0-9.+-]+$/.test(t) && !t.includes('svg')) ? t : 'application/octet-stream'; };
const fileKeyOk = k => typeof k === 'string' && /^[A-Za-z0-9:._-]{1,200}$/.test(k) && !k.includes('..');
const EXPIRED = 'This file expired. Files sent in chats last one week; ask them to send it again.';
/* hourly: delete files sent in chats once their week is up */
export async function msgCleanup(env) { if (!env.DB || !env.FILES) return 0; const rows = (await env.DB.prepare('SELECT key FROM msg_blobs WHERE expires IS NOT NULL AND expires < ? LIMIT 500').bind(Date.now()).all()).results || []; if (!rows.length) return 0; const keys = rows.map(r => r.key); await env.FILES.delete(keys); await env.DB.prepare('DELETE FROM msg_blobs WHERE key IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys)).run(); return keys.length; }
// per user: [count, window ms]
export const LIMITS = { send: [60, 60e3], sendDay: [3000, 864e5], typing: [30, 60e3], chat: [30, 3600e3], member: [100, 3600e3], att: [60, 3600e3], unlock: [30, 3600e3], report: [20, 864e5], device: [20, 864e5], identity: [5, 864e5], other: [600, 60e3] };

/* ---------- profiles: handles, follows, blocks ----------
   Profiles (src/profiles.js, branch bh-profiles) own these tables. Until it lands, this reads the tables its plan names
   (profiles, follows, blocks) and treats missing tables as "no handle, no follows, no blocks". To wire it up, point these
   five functions at profiles.js. */
const safe = async (f, dflt) => { try { return await f(); } catch (e) { return dflt; } };
export const social = {
  getUidByHandle: (env, handle) => safe(async () => { const r = await env.DB.prepare('SELECT uid FROM profiles WHERE handle = ? COLLATE NOCASE').bind(String(handle).replace(/^@/, '')).first(); return r ? r.uid : null; }, null),
  handles: (env, uids) => safe(async () => Object.fromEntries((await env.DB.prepare('SELECT uid, handle FROM profiles WHERE uid IN (SELECT value FROM json_each(?))').bind(JSON.stringify(uids)).all()).results.map(r => [r.uid, r.handle])), {}),
  follows: (env, follower, followee) => safe(async () => !!(await env.DB.prepare("SELECT 1 FROM follows WHERE follower = ? AND followee = ? AND state = 'ok'").bind(follower, followee).first()), false),
  isBlocked: (env, a, b) => safe(async () => !!(await env.DB.prepare('SELECT 1 FROM blocks WHERE (uid = ? AND blocked = ?) OR (uid = ? AND blocked = ?)').bind(a, b, b, a).first()), false),
  block: (env, uid, other) => env.DB.prepare('INSERT OR IGNORE INTO blocks (uid, blocked, at) VALUES (?, ?, ?)').bind(uid, other, Date.now()).run(),
};

/* ---------- small helpers ---------- */
/* bh-stream: the previews of these attachments (needs migration 014; before it, none) */
const previewsOf = async (DB, chatId, atts) => !atts.length ? [] : safe(async () => ((await DB.prepare('SELECT preview FROM msg_blobs WHERE key IN (SELECT value FROM json_each(?)) AND preview IS NOT NULL').bind(JSON.stringify(atts.map(a => `msg/${chatId}/${a}`))).all()).results || []).map(r => r.preview), []);
const rid = (n = 16) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const isB64u = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);
const idOk = (s, min = 8, max = 64) => typeof s === 'string' && s.length >= min && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);
const uidOk = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(s);
const jwkOk = j => j && typeof j === 'object' && j.kty === 'EC' && j.crv === 'P-256' && isB64u(j.x, 43) && isB64u(j.y, 43);
const pubJwk = j => ({ kty: 'EC', crv: 'P-256', x: j.x, y: j.y });
const sameString = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };

/** PIN check against the stored verifier. Pure, so the lockout rule is easy to test. row: { verifier, tries, locked }. */
export function pinAttempt(row, given) {
  if (row.locked || row.tries >= MAX_PIN_TRIES) return { ok: false, locked: true, triesLeft: 0, row: { ...row, locked: 1 } };
  const ok = sameString(row.verifier, given), tries = ok ? 0 : row.tries + 1, locked = !ok && tries >= MAX_PIN_TRIES ? 1 : 0;
  return { ok, locked: !!locked, triesLeft: MAX_PIN_TRIES - tries, row: { ...row, tries, locked } };
}

/* the server-side pepper: verifiers are stored as an HMAC and the server secret is stored encrypted, so a copy of the
   database alone can't be used to guess PINs. Set MSG_PEPPER as a secret; falls back to the token key. */
let pepperFor = null, pepperKeys = null;
async function pepper(env) {
  const material = env.MSG_PEPPER || (env.TOKEN_KEY ? JSON.parse(env.TOKEN_KEY).d : '');
  if (!material) throw new Error('MSG_PEPPER is not set');
  if (pepperFor !== material) {
    const dig = async s => crypto.subtle.digest('SHA-256', utf8(s));
    pepperKeys = { mac: await crypto.subtle.importKey('raw', await dig('compass-msg-verifier:' + material), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
      aes: await crypto.subtle.importKey('raw', await dig('compass-msg-secret:' + material), 'AES-GCM', false, ['encrypt', 'decrypt']) };
    pepperFor = material;
  }
  return pepperKeys;
}
const verifierHash = async (env, v) => b64u(await crypto.subtle.sign('HMAC', (await pepper(env)).mac, unb64u(v)));
async function sealSecret(env, s) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, (await pepper(env)).aes, unb64u(s))); const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return b64u(o); }
async function openSecret(env, s) { const b = unb64u(s); return b64u(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, (await pepper(env)).aes, b.subarray(12))); }

/* ---------- rate limits (per user, fixed windows in D1) ---------- */
async function overLimit(env, uid, action) {
  const [max, ms] = LIMITS[action] || LIMITS.other, now = Date.now(), win = Math.floor(now / ms) * ms;
  const r = await env.DB.prepare('INSERT INTO msg_rate (k, win, n) VALUES (?, ?, 1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1 RETURNING n').bind(uid + ':' + action, win).first();
  if (Math.random() < 0.01) await env.DB.prepare('DELETE FROM msg_rate WHERE win < ?').bind(now - 2 * 864e5).run();
  return r.n > max ? Math.ceil((win + ms - now) / 1000) : 0;
}

/* ---------- real time: fan-out logic (plain class, tested on its own) and the Durable Object around it ---------- */
export class ChatHub {
  /** sockets(): the open sockets; meta(ws): { uid, device }; send/close are the WebSocket methods. */
  constructor({ sockets, meta, now = () => Date.now() }) { this.sockets = sockets; this.meta = meta; this.now = now; this.lastTyping = new Map(); }
  /** Send an event to every socket in the chat (except the device that caused it). Returns how many got it. */
  publish(ev) {
    let n = 0;
    for (const ws of this.sockets()) {
      const m = this.meta(ws) || {};
      if (ev.t === 'kick') { if (m.uid === ev.uid) { try { ws.close(4003, 'Removed from the chat'); } catch (e) { } n++; } continue; }
      if (ev.except && m.device === ev.except) continue;
      try { ws.send(JSON.stringify({ ...ev, except: undefined })); n++; } catch (e) { }
    }
    return n;
  }
  /** A message from a client: ping, or typing (at most one every 2 seconds per socket). */
  receive(ws, data) {
    if (typeof data !== 'string' || data.length > 1000) return;
    let msg; try { msg = JSON.parse(data); } catch (e) { return; }
    const m = this.meta(ws) || {};
    if (msg.t === 'ping') { try { ws.send(JSON.stringify({ t: 'pong', at: this.now() })); } catch (e) { } return; }
    if (msg.t === 'typing') {
      const last = this.lastTyping.get(ws); if (last !== undefined && this.now() - last < 2000) return; this.lastTyping.set(ws, this.now());
      this.publish({ t: 'typing', chatId: m.chatId, uid: m.uid, except: m.device });
    }
  }
}
// One per chat. Holds the WebSockets (hibernation API, so idle chats cost nothing) and fans out events the worker posts.
export class ChatRoom {
  constructor(state, env) { this.state = state; this.hub = new ChatHub({ sockets: () => state.getWebSockets(), meta: ws => ws.deserializeAttachment() }); }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/connect') {
      const pair = new WebSocketPair(), meta = { uid: u.searchParams.get('uid'), device: u.searchParams.get('device'), chatId: u.searchParams.get('chat') };
      this.state.acceptWebSocket(pair[1], [meta.uid]); pair[1].serializeAttachment(meta);
      pair[1].send(JSON.stringify({ t: 'hello', chatId: meta.chatId }));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    if (u.pathname === '/event' && req.method === 'POST') return new Response(JSON.stringify({ sent: this.hub.publish(await req.json()) }));
    return new Response('Not found', { status: 404 });
  }
  webSocketMessage(ws, data) { this.hub.receive(ws, data); }
  webSocketClose(ws, code) { try { ws.close(code, 'bye'); } catch (e) { } }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch (e) { } }
}
async function fanout(env, chatId, ev) {
  if (!env.CHATS) return; // no Durable Object binding: clients poll
  try { await env.CHATS.get(env.CHATS.idFromName(chatId)).fetch('https://chat/event', { method: 'POST', body: JSON.stringify({ chatId, ...ev }) }); } catch (e) { }
}

/* ---------- lookups ---------- */
const identityOut = r => r ? { id: '@' + r.uid, ecdh: JSON.parse(r.ecdh_pub), sign: JSON.parse(r.sign_pub) } : null;
const deviceOut = (d, self) => ({ id: d.device_id, ecdh: JSON.parse(d.ecdh_pub), sign: JSON.parse(d.sign_pub), cert: d.cert, created: d.created, revoked: d.revoked || null, ...(self ? { name: d.name || '', lastSeen: d.last_seen || null } : {}) });
const getIdentity = (env, uid) => env.DB.prepare('SELECT * FROM msg_identities WHERE uid = ?').bind(uid).first();
async function resolve(env, who) {
  if (typeof who !== 'string' || !who) return null;
  if (who.startsWith('@')) return social.getUidByHandle(env, who.slice(1));
  return uidOk(who) ? who : null;
}
async function membership(env, chatId, uid) {
  if (!idOk(chatId)) return null;
  return env.DB.prepare('SELECT c.*, m.role, m.state, m.joined_seq, m.last_read, m.muted, m.invited_by FROM chats c JOIN chat_members m ON m.chat_id = c.id WHERE c.id = ? AND m.uid = ?').bind(chatId, uid).first();
}
async function myDevice(env, uid, id) {
  if (!idOk(id)) return null;
  return env.DB.prepare('SELECT * FROM devices WHERE device_id = ? AND uid = ? AND revoked IS NULL').bind(id, uid).first();
}
// every device (and identity) a message must be wrapped for: all current members, whatever their inbox state
const COVERAGE = "SELECT d.device_id AS device_id FROM chat_members m JOIN devices d ON d.uid = m.uid AND d.revoked IS NULL WHERE m.chat_id = ? UNION SELECT '@' || m.uid FROM chat_members m JOIN msg_identities i ON i.uid = m.uid WHERE m.chat_id = ?";
const coverage = async (env, chatId) => new Set((await env.DB.prepare(COVERAGE).bind(chatId, chatId).all()).results.map(r => r.device_id));
/** Who to encrypt to: { epoch, members: [{ uid, handle, role, identity, devices }] }. Revoked devices are included (marked) so old messages can be checked. */
async function keyList(env, chat) {
  const mem = (await env.DB.prepare('SELECT m.uid, m.role, i.uid AS iuid, i.ecdh_pub, i.sign_pub FROM chat_members m LEFT JOIN msg_identities i ON i.uid = m.uid WHERE m.chat_id = ? ORDER BY m.joined, m.uid').bind(chat.id).all()).results;
  const devs = (await env.DB.prepare('SELECT d.* FROM devices d JOIN chat_members m ON m.uid = d.uid WHERE m.chat_id = ? ORDER BY d.created').bind(chat.id).all()).results;
  const handles = await social.handles(env, mem.map(m => m.uid));
  return { epoch: chat.epoch, members: mem.map(m => ({ uid: m.uid, handle: handles[m.uid] || null, role: m.role, identity: m.iuid ? identityOut({ uid: m.uid, ecdh_pub: m.ecdh_pub, sign_pub: m.sign_pub }) : null, devices: devs.filter(d => d.uid === m.uid).map(d => deviceOut(d)) })) };
}
async function msgSettings(env, uid) { const r = await env.DB.prepare('SELECT allow FROM msg_settings WHERE uid = ?').bind(uid).first(); return { allow: r ? r.allow : 'everyone' }; }
/** Where a new chat from `from` lands for `to`: 'inbox' (they follow you; friends always), 'request', or null (not allowed).
    allow = friends: only friends (both follow each other) can start a chat. */
export async function gate(env, from, to) {
  if (await social.isBlocked(env, from, to)) return null;
  const { allow } = await msgSettings(env, to);
  if (allow === 'nobody') return null;
  const theyFollow = await social.follows(env, to, from);
  if (allow === 'friends') return theyFollow && await social.follows(env, from, to) ? 'inbox' : null;
  if (theyFollow) return 'inbox';
  return allow === 'everyone' ? 'request' : null;
}
/** Two people just became friends (a follow back or an approved request): a DM request between them moves to the inbox. */
export async function friendsInbox(env, a, b) {
  return safe(async () => (await env.DB.prepare("UPDATE chat_members SET state = 'inbox' WHERE state = 'request' AND uid IN (?1, ?2) AND chat_id = (SELECT id FROM chats WHERE dm_key = ?3)").bind(a, b, [a, b].sort().join('|')).run()).meta.changes, 0);
}

const msgOut = r => ({ id: r.id, chatId: r.chat_id, seq: r.seq, ver: r.ver, kind: r.kind, sender: r.sender_uid, device: r.sender_device, at: r.at,
  ct: r.ciphertext || null, sig: r.sig || null, skey: r.skey_id ? (r.skey_n == null ? { keyId: r.skey_id } : { keyId: r.skey_id, n: r.skey_n }) : null,
  wrapped: r.wrapped || null, idWrapped: r.id_wrapped || null, atts: r.atts ? JSON.parse(r.atts) : [], edited: r.edited || null, deleted: r.deleted || null });

async function chatList(env, uid, { ids, box, since = 0, device } = {}) {
  const now = Date.now(), states = box === 'requests' ? ['request'] : box === 'all' ? ['inbox', 'request', 'hidden', 'declined'] : ['inbox'];
  const where = ids ? 'c.id IN (SELECT value FROM json_each(?))' : 'me.state IN (SELECT value FROM json_each(?))';
  const rows = (await env.DB.prepare(`SELECT c.id, c.kind, c.name_enc, c.epoch, c.ver, c.updated, c.created, me.role, me.state, me.muted, me.last_read, me.joined_seq,
      (SELECT COUNT(*) FROM messages x WHERE x.chat_id = c.id AND x.seq > me.last_read AND x.seq > me.joined_seq AND x.kind = 'msg' AND x.sender_uid != me.uid) AS unread
    FROM chat_members me JOIN chats c ON c.id = me.chat_id
    WHERE me.uid = ? AND ${where} AND (c.updated > ? OR EXISTS (SELECT 1 FROM chat_members t WHERE t.chat_id = c.id AND t.uid != me.uid AND t.typing_at > ?))
    ORDER BY c.updated DESC LIMIT 100`).bind(uid, JSON.stringify(ids || states), since, now - 6000).all()).results;
  if (!rows.length) return [];
  const cids = JSON.stringify(rows.map(r => r.id));
  const mem = (await env.DB.prepare('SELECT chat_id, uid, role, state, last_read, delivered, typing_at FROM chat_members WHERE chat_id IN (SELECT value FROM json_each(?)) ORDER BY joined').bind(cids).all()).results;
  const last = (await env.DB.prepare(`SELECT x.*, k1.wrapped AS wrapped, k2.wrapped AS id_wrapped FROM messages x
      LEFT JOIN message_keys k1 ON k1.message_id = x.id AND k1.device_id = ? LEFT JOIN message_keys k2 ON k2.message_id = x.id AND k2.device_id = ?
      WHERE x.id IN (SELECT (SELECT y.id FROM messages y WHERE y.chat_id = j.value AND y.kind IN ('msg', 'tomb') ORDER BY y.seq DESC LIMIT 1) FROM json_each(?) j)`).bind(device || '', '@' + uid, cids).all()).results;
  const handles = await social.handles(env, [...new Set(mem.map(m => m.uid))]);
  return rows.map(c => {
    const l = last.find(x => x.chat_id === c.id);
    return { id: c.id, kind: c.kind, nameEnc: c.name_enc || null, epoch: c.epoch, ver: c.ver, updated: c.updated, created: c.created, role: c.role, state: c.state, muted: !!c.muted, lastRead: c.last_read, unread: c.unread,
      members: mem.filter(m => m.chat_id === c.id).map(m => ({ uid: m.uid, handle: handles[m.uid] || null, role: m.role, pending: m.state === 'request', lastRead: m.last_read, delivered: m.delivered, typing: m.uid !== uid && m.typing_at > now - 6000 })),
      last: l && l.seq > c.joined_seq ? msgOut(l) : null };
  });
}

/* ---------- checking an envelope (send and edit) ---------- */
const STALE = (body, list) => ({ status: 409, body: { ...body, ...list } });
async function checkEnvelope(env, chat, uid, b, msgId, { edit } = {}) {
  const dev = await myDevice(env, uid, b.device); if (!dev) return { status: 403, body: { error: 'Register this device first' } };
  if (!isB64u(b.ct, MAX_CT)) return { status: 400, body: { error: 'The message is missing or too large' } };
  if (!isB64u(b.sig, 200)) return { status: 400, body: { error: 'Signature missing' } };
  if (!(await verifyMessage({ id: dev.device_id, sign: JSON.parse(dev.sign_pub) }, { chatId: chat.id, id: msgId, device: dev.device_id, ct: b.ct, sig: b.sig }))) return { status: 400, body: { error: 'Bad signature' } };
  const kind = edit ? edit.kind : b.kind;
  let keys = null, skey = null;
  if (Array.isArray(b.keys)) {
    if (b.keys.length > MAX_MEMBERS * (MAX_DEVICES + 1)) return { status: 400, body: { error: 'Too many keys' } };
    const seen = new Set();
    for (const k of b.keys) {
      if (!k || typeof k.device !== 'string' || k.device.length > 140 || !isB64u(k.wrapped, 100) || seen.has(k.device)) return { status: 400, body: { error: 'Bad key list' } };
      seen.add(k.device);
    }
    const want = await coverage(env, chat.id);
    if (want.size !== seen.size || [...want].some(d => !seen.has(d))) return STALE({ error: 'The devices in this chat changed. Encrypt again.', code: 'stale-devices' }, await keyList(env, chat));
    keys = b.keys;
    if (kind === 'skey') { if (!b.skey || !idOk(b.skey.keyId, 16, 64)) return { status: 400, body: { error: 'Sender key id missing' } }; skey = { keyId: b.skey.keyId, n: null }; }
  } else if (b.skey && chat.kind === 'group' && kind !== 'skey') {
    if (!idOk(b.skey.keyId, 16, 64) || !Number.isInteger(b.skey.n) || b.skey.n < 0 || b.skey.n > 0xffffffff) return { status: 400, body: { error: 'Invalid sender key' } };
    const sk = await env.DB.prepare('SELECT * FROM sender_keys WHERE chat_id = ? AND device_id = ? AND key_id = ?').bind(chat.id, dev.device_id, b.skey.keyId).first();
    // the key must be from this membership epoch (no one has left since) and must have reached every current device
    const missing = sk && sk.epoch === chat.epoch ? (await env.DB.prepare(`SELECT COUNT(*) AS n FROM (${COVERAGE}) cv WHERE NOT EXISTS (SELECT 1 FROM message_keys k WHERE k.message_id = ? AND k.device_id = cv.device_id)`).bind(chat.id, chat.id, sk.message_id).first()).n : -1;
    if (missing !== 0) return STALE({ error: 'Make and send a new sender key first.', code: 'stale-sender-key' }, await keyList(env, chat));
    skey = { keyId: b.skey.keyId, n: b.skey.n };
  } else return { status: 400, body: { error: chat.kind === 'dm' ? 'A DM needs a key for every device' : 'Send keys or a sender key' } };
  return { dev, keys, skey };
}
function keyInserts(env, msgId, keys) {
  const out = [];
  for (let i = 0; i < keys.length; i += 400) out.push(env.DB.prepare("INSERT INTO message_keys (message_id, device_id, wrapped) SELECT ?, json_extract(value, '$.device'), json_extract(value, '$.wrapped') FROM json_each(?)").bind(msgId, JSON.stringify(keys.slice(i, i + 400).map(k => ({ device: k.device, wrapped: k.wrapped })))));
  return out;
}

/* ---------- routes ---------- */
export async function msgRoute(req, env, p, m, { firebaseUser, isAdmin, json, fail }) {
  if (!p.startsWith('/v1/msg/')) return null;
  const url = new URL(req.url), q = k => url.searchParams.get(k);
  const sock = p.match(/^\/v1\/msg\/chats\/([^/]+)\/ws$/);
  /* a browser WebSocket can't send headers. bh-sec3: it gets a ticket first (POST /v1/msg/chats/:id/ws-ticket {device}, signed
     in as usual) and connects with ?t=<ticket>: single use, one minute, for that chat and device only, so no sign-in token ends
     up in URLs or logs. ?token= (the old way) still works for one release, then goes. */
  let user = null, ticket = null;
  if (sock && q('t')) { ticket = await env.DB.prepare('DELETE FROM ws_tickets WHERE ticket = ? AND expires > ? RETURNING uid, chat_id, device').bind(String(q('t')).slice(0, 100), Date.now()).first();
    if (!ticket || ticket.chat_id !== sock[1] || ticket.device !== q('device')) return fail(401, 'Sign in first'); user = { uid: ticket.uid, ticket: true }; }
  else user = await firebaseUser(sock && q('token') ? new Request(req.url, { headers: { authorization: 'Bearer ' + q('token') } }) : req, env); // DEPRECATED ?token=: remove in the release after next
  if (!user) return fail(401, 'Sign in first');
  if (user.ticket && !(sock && m === 'GET')) return fail(401, 'Sign in first');
  const uid = user.uid, now = Date.now(), DB = env.DB;
  const limited = async action => { const s = await overLimit(env, uid, action); return s ? json({ error: 'Too many requests. Wait a moment and try again.', retryAfter: s }, 429) : null; };
  if (!(m === 'POST' && /\/(messages|typing)$/.test(p))) { const l = await limited('other'); if (l) return l; } // sending and typing have their own limits
  const body = (m === 'POST' || m === 'PUT') && !/\/att$/.test(p) ? await req.json().catch(() => ({})) : {};

  /* identity and devices */
  if (p === '/v1/msg/identity' && m === 'GET') return json({ identity: identityOut(await getIdentity(env, uid)) });
  if (p === '/v1/msg/identity' && m === 'POST') {
    if (!jwkOk(body.ecdh) || !jwkOk(body.sign)) return fail(400, 'Bad keys');
    try { await importPublicKeys({ id: '@' + uid, ecdh: pubJwk(body.ecdh), sign: pubJwk(body.sign) }); } catch (e) { return fail(400, 'Bad keys'); }
    const have = await getIdentity(env, uid);
    if (have && !body.reset) return json({ error: 'You already have message keys', identity: identityOut(have) }, 409);
    { const l = await limited('identity'); if (l) return l; }
    const st = [DB.prepare('INSERT INTO msg_identities (uid, ecdh_pub, sign_pub, created) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET ecdh_pub = excluded.ecdh_pub, sign_pub = excluded.sign_pub, created = excluded.created').bind(uid, JSON.stringify(pubJwk(body.ecdh)), JSON.stringify(pubJwk(body.sign)), now)];
    if (have) st.push( // a reset: old devices were certified by the old identity, the old backup holds the old key, and group sender keys must be replaced
      DB.prepare('UPDATE devices SET revoked = ? WHERE uid = ? AND revoked IS NULL').bind(now, uid),
      DB.prepare('DELETE FROM key_backups WHERE uid = ?').bind(uid),
      DB.prepare('UPDATE chats SET epoch = epoch + 1, updated = ? WHERE id IN (SELECT chat_id FROM chat_members WHERE uid = ?)').bind(now, uid));
    await DB.batch(st);
    return json({ identity: identityOut(await getIdentity(env, uid)), reset: !!have });
  }
  { const km = p.match(/^\/v1\/msg\/keys\/([^/]+)$/); if (km && m === 'GET') {
    const who = await resolve(env, decodeURIComponent(km[1])); const idr = who && await getIdentity(env, who); if (!idr) return fail(404, "This person has not set up messages");
    const devs = (await DB.prepare('SELECT * FROM devices WHERE uid = ? ORDER BY created').bind(who).all()).results;
    return json({ uid: who, identity: identityOut(idr), devices: devs.map(d => deviceOut(d, who === uid)) });
  } }
  if (p === '/v1/msg/devices' && m === 'GET') return json({ devices: (await DB.prepare('SELECT * FROM devices WHERE uid = ? ORDER BY created').bind(uid).all()).results.map(d => deviceOut(d, true)) });
  if (p === '/v1/msg/devices' && m === 'POST') {
    const idr = await getIdentity(env, uid); if (!idr) return fail(400, 'Set up your message keys first');
    if (!idOk(body.id, 16, 64) || !jwkOk(body.ecdh) || !jwkOk(body.sign) || !isB64u(body.cert, 200)) return fail(400, 'Bad device');
    const dpub = { id: body.id, ecdh: pubJwk(body.ecdh), sign: pubJwk(body.sign) };
    try { await importPublicKeys(dpub); } catch (e) { return fail(400, 'Bad keys'); }
    if (!(await verifyDevice(identityOut(idr), dpub, body.cert))) return fail(400, "This device isn't signed by your message keys");
    const have = await DB.prepare('SELECT * FROM devices WHERE device_id = ?').bind(body.id).first();
    if (have && (have.uid !== uid || have.revoked || have.ecdh_pub !== JSON.stringify(dpub.ecdh) || have.sign_pub !== JSON.stringify(dpub.sign))) return fail(409, 'That device id is taken; make new device keys');
    if (!have) {
      { const l = await limited('device'); if (l) return l; }
      const n = (await DB.prepare('SELECT COUNT(*) AS n FROM devices WHERE uid = ? AND revoked IS NULL').bind(uid).first()).n;
      if (n >= MAX_DEVICES) return fail(409, `You can have ${MAX_DEVICES} devices. Remove one first.`);
      await DB.prepare('INSERT INTO devices (device_id, uid, ecdh_pub, sign_pub, cert, name, created, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(body.id, uid, JSON.stringify(dpub.ecdh), JSON.stringify(dpub.sign), body.cert, String(body.name || '').slice(0, 60), now, now).run();
      await DB.prepare('UPDATE chats SET updated = ? WHERE id IN (SELECT chat_id FROM chat_members WHERE uid = ?)').bind(now, uid).run();
    } else if (body.name != null) await DB.prepare('UPDATE devices SET name = ? WHERE device_id = ?').bind(String(body.name).slice(0, 60), body.id).run();
    return json({ device: deviceOut(await DB.prepare('SELECT * FROM devices WHERE device_id = ?').bind(body.id).first(), true) });
  }
  { const dm = p.match(/^\/v1\/msg\/devices\/([^/]+)$/); if (dm && m === 'DELETE') {
    const r = await DB.prepare('UPDATE devices SET revoked = ? WHERE device_id = ? AND uid = ? AND revoked IS NULL').bind(now, decodeURIComponent(dm[1]), uid).run();
    if (!r.meta.changes) return fail(404, 'No such device');
    await DB.prepare('UPDATE chats SET updated = ? WHERE id IN (SELECT chat_id FROM chat_members WHERE uid = ?)').bind(now, uid).run();
    return json({ ok: true });
  } }

  /* PIN backup */
  if (p === '/v1/msg/backup' && m === 'PUT') {
    if (!(await getIdentity(env, uid))) return fail(400, 'Set up your message keys first');
    if (!isB64u(body.blob, 8000) || !isB64u(body.secret, 43) || unb64u(body.secret).length !== 32 || !isB64u(body.verifier, 43) || !isB64u(body.vsalt, 43)) return fail(400, 'Bad backup');
    const iter = body.iter | 0; if (iter < 100000 || iter > 10000000) return fail(400, 'Bad backup');
    await DB.prepare('INSERT INTO key_backups (uid, blob, server_secret, verifier, vsalt, iter, tries, locked, updated) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?) ON CONFLICT(uid) DO UPDATE SET blob = excluded.blob, server_secret = excluded.server_secret, verifier = excluded.verifier, vsalt = excluded.vsalt, iter = excluded.iter, tries = 0, locked = 0, updated = excluded.updated')
      .bind(uid, body.blob, await sealSecret(env, body.secret), await verifierHash(env, body.verifier), body.vsalt, iter, now).run();
    return json({ ok: true });
  }
  if (p === '/v1/msg/backup' && m === 'GET') {
    const b = await DB.prepare('SELECT vsalt, iter, tries, locked, updated FROM key_backups WHERE uid = ?').bind(uid).first();
    return json(b ? { exists: true, vsalt: b.vsalt, iter: b.iter, triesLeft: b.locked ? 0 : MAX_PIN_TRIES - b.tries, locked: !!b.locked, updated: b.updated } : { exists: false });
  }
  if (p === '/v1/msg/backup' && m === 'DELETE') { await DB.prepare('DELETE FROM key_backups WHERE uid = ?').bind(uid).run(); return json({ ok: true }); }
  if (p === '/v1/msg/backup/unlock' && m === 'POST') {
    { const l = await limited('unlock'); if (l) return l; }
    if (!isB64u(body.verifier, 43)) return fail(400, 'PIN check missing');
    const row = await DB.prepare('SELECT * FROM key_backups WHERE uid = ?').bind(uid).first(); if (!row) return fail(404, 'No backup');
    // take a try first, atomically, so guesses sent in parallel can't go past the limit
    const got = !row.locked && await DB.prepare('UPDATE key_backups SET tries = tries + 1 WHERE uid = ? AND locked = 0 AND tries < ? RETURNING tries').bind(uid, MAX_PIN_TRIES).first();
    if (!got) { await DB.prepare('UPDATE key_backups SET locked = 1 WHERE uid = ?').bind(uid).run(); return json({ error: 'Too many wrong PINs. The backup is locked; reset your message keys to start again.', locked: true, triesLeft: 0 }, 423); }
    const r = pinAttempt({ verifier: row.verifier, tries: got.tries - 1, locked: 0 }, await verifierHash(env, body.verifier));
    if (r.ok) { await DB.prepare('UPDATE key_backups SET tries = 0 WHERE uid = ? AND locked = 0').bind(uid).run(); return json({ blob: row.blob, secret: await openSecret(env, row.server_secret) }); }
    if (r.locked) await DB.prepare('UPDATE key_backups SET locked = 1 WHERE uid = ?').bind(uid).run();
    return json({ error: 'Wrong PIN', triesLeft: r.triesLeft, locked: r.locked }, 403);
  }

  /* settings, badge, reports */
  if (p === '/v1/msg/settings' && m === 'GET') return json(await msgSettings(env, uid));
  if (p === '/v1/msg/settings' && (m === 'PUT' || m === 'POST')) {
    if (!['everyone', 'following', 'friends', 'nobody'].includes(body.allow)) return fail(400, 'Pick everyone, following, friends or nobody');
    await DB.prepare('INSERT INTO msg_settings (uid, allow) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET allow = excluded.allow').bind(uid, body.allow).run(); return json({ allow: body.allow });
  }
  if (p === '/v1/msg/unread' && m === 'GET') {
    const r = await DB.prepare(`SELECT
        (SELECT COUNT(*) FROM chat_members me JOIN messages x ON x.chat_id = me.chat_id AND x.seq > me.last_read AND x.seq > me.joined_seq AND x.kind = 'msg' AND x.sender_uid != me.uid WHERE me.uid = ? AND me.state = 'inbox' AND me.muted = 0) AS unread,
        (SELECT COUNT(*) FROM chat_members WHERE uid = ? AND state = 'request') AS requests`).bind(uid, uid).first();
    return json({ unread: r.unread, requests: r.requests });
  }
  if (p === '/v1/msg/report' && m === 'POST') {
    const chat = await membership(env, body.chatId, uid); if (!chat) return fail(404, 'No such chat');
    { const l = await limited('report'); if (l) return l; }
    const msgs = Array.isArray(body.messages) ? body.messages.slice(0, 50).map(x => ({ id: String(x && x.id || '').slice(0, 64), sender: String(x && x.sender || '').slice(0, 128), at: +(x && x.at) || null, text: String(x && x.text || '').slice(0, 4000) })) : [];
    /* bh-sec3: each reported message must be a real message in this chat; what the server knows about it (sender, device, time,
       its signature and a hash of its ciphertext) is kept with the report, and the sender and time come from there, not the reporter */
    const server = [];
    for (const x of msgs) { const row = await DB.prepare("SELECT id, seq, kind, sender_uid, sender_device, at, sig, ciphertext, edited, deleted FROM messages WHERE id = ? AND chat_id = ?").bind(x.id, chat.id).first();
      if (!row) return fail(400, 'Some of those messages are not in this chat');
      server.push({ id: row.id, seq: row.seq, kind: row.kind, sender: row.sender_uid, device: row.sender_device, at: row.at, sig: row.sig || null, ctHash: row.ciphertext ? b64u(await crypto.subtle.digest('SHA-256', utf8(row.ciphertext))) : null, edited: row.edited || null, deleted: row.deleted || null });
      x.sender = row.sender_uid; x.at = row.at; }
    let who = await resolve(env, body.who) || (msgs.find(x => x.sender && x.sender !== uid) || {}).sender || null;
    if (who && !(await DB.prepare('SELECT 1 FROM chat_members WHERE chat_id = ? AND uid = ?').bind(chat.id, who).first()) && !server.some(x => x.sender === who)) return fail(400, 'That person is not in this chat');
    const r = await DB.prepare('INSERT INTO msg_reports (reporter, chat_id, reported_uid, reason, payload, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id').bind(uid, chat.id, who, String(body.reason || '').slice(0, 500), JSON.stringify({ messages: msgs, server }), now).first();
    return json({ ok: true, id: r.id });
  }
  if (p.startsWith('/v1/msg/admin/')) {
    if (!isAdmin(user, env)) return fail(403, 'Admins only');
    if (p === '/v1/msg/admin/reports' && m === 'GET') return json({ reports: (await DB.prepare('SELECT * FROM msg_reports ORDER BY at DESC LIMIT 200').all()).results.map(r => ({ ...r, payload: JSON.parse(r.payload) })) });
    const ar = p.match(/^\/v1\/msg\/admin\/reports\/(\d+)$/);
    if (ar && m === 'POST') { await DB.prepare('UPDATE msg_reports SET status = ? WHERE id = ?').bind(['open', 'done', 'dismissed'].includes(body.status) ? body.status : 'done', +ar[1]).run(); return json({ ok: true }); }
    return fail(404, 'Not found');
  }

  /* chats */
  if (p === '/v1/msg/chats' && m === 'GET') {
    const device = q('device'); if (device && !(await myDevice(env, uid, device))) return fail(403, 'Register this device first');
    if (device) await DB.prepare('UPDATE devices SET last_seen = ? WHERE device_id = ?').bind(now, device).run();
    return json({ chats: await chatList(env, uid, { box: q('box') || 'inbox', since: +q('since') || 0, device }), now });
  }
  if (p === '/v1/msg/chats' && m === 'POST') {
    if (!(await getIdentity(env, uid))) return fail(400, 'Set up your message keys first');
    { const l = await limited('chat'); if (l) return l; }
    if (body.kind === 'dm') {
      const other = await resolve(env, body.with); if (!other || other === uid) return fail(400, 'Select a recipient');
      if (!(await getIdentity(env, other))) return fail(404, "This person has not set up messages");
      if (await social.isBlocked(env, uid, other)) return fail(403, "You can't message this person");
      const dmKey = [uid, other].sort().join('|'), have = await DB.prepare('SELECT id FROM chats WHERE dm_key = ?').bind(dmKey).first();
      if (have) { await DB.prepare("UPDATE chat_members SET state = 'inbox' WHERE chat_id = ? AND uid = ? AND state IN ('hidden', 'declined')").bind(have.id, uid).run(); return json({ chat: (await chatList(env, uid, { ids: [have.id] }))[0], existing: true }); }
      const where = await gate(env, uid, other); if (!where) return fail(403, "This person does not accept messages from you");
      const id = rid(12);
      await DB.batch([
        DB.prepare("INSERT INTO chats (id, kind, created_by, created, dm_key, updated) VALUES (?, 'dm', ?, ?, ?, ?)").bind(id, uid, now, dmKey, now),
        DB.prepare("INSERT INTO chat_members (chat_id, uid, role, state, joined, invited_by) VALUES (?, ?, 'member', 'inbox', ?, NULL), (?, ?, 'member', ?, ?, ?)").bind(id, uid, now, id, other, where, now, uid)]);
      return json({ chat: (await chatList(env, uid, { ids: [id] }))[0] });
    }
    if (body.kind === 'group') {
      const list = Array.isArray(body.members) ? body.members.slice(0, MAX_MEMBERS * 2) : [];
      if (body.nameEnc != null && !isB64u(body.nameEnc, 4000)) return fail(400, 'Invalid group name');
      const add = [], skipped = [];
      for (const who of list) {
        const u = await resolve(env, who);
        if (!u || u === uid || add.some(a => a.uid === u)) { if (u !== uid) skipped.push({ who, reason: 'unknown' }); continue; }
        if (!(await getIdentity(env, u))) { skipped.push({ who, reason: 'no-keys' }); continue; }
        const where = await gate(env, uid, u); if (!where) { skipped.push({ who, reason: 'not-allowed' }); continue; }
        if (add.length >= MAX_MEMBERS - 1) { skipped.push({ who, reason: 'full' }); continue; }
        add.push({ uid: u, where });
      }
      const id = rid(12);
      await DB.batch([
        DB.prepare("INSERT INTO chats (id, kind, name_enc, created_by, created, updated) VALUES (?, 'group', ?, ?, ?, ?)").bind(id, body.nameEnc || null, uid, now, now),
        DB.prepare("INSERT INTO chat_members (chat_id, uid, role, state, joined) VALUES (?, ?, 'owner', 'inbox', ?)").bind(id, uid, now),
        ...add.map(a => DB.prepare("INSERT INTO chat_members (chat_id, uid, role, state, joined, invited_by) VALUES (?, ?, 'member', ?, ?, ?)").bind(id, a.uid, a.where, now, uid))]);
      return json({ chat: (await chatList(env, uid, { ids: [id] }))[0], skipped });
    }
    return fail(400, 'kind must be dm or group');
  }

  const cm = p.match(/^\/v1\/msg\/chats\/([A-Za-z0-9_-]+)(\/.*)?$/); if (!cm) return fail(404, 'Not found');
  const chat = await membership(env, cm[1], uid); if (!chat) return fail(404, 'No such chat'); // members only, and nobody learns a chat exists
  const sub = cm[2] || '', isGroup = chat.kind === 'group', isAdminRole = chat.role === 'owner' || chat.role === 'admin';
  const touch = () => DB.prepare('UPDATE chats SET updated = ? WHERE id = ?').bind(now, chat.id).run();

  if (sub === '/ws-ticket' && m === 'POST') {
    const device = String(body.device || ''); if (!(await myDevice(env, uid, device))) return fail(403, 'Register this device first');
    const t = b64u(crypto.getRandomValues(new Uint8Array(24))); await DB.prepare('INSERT INTO ws_tickets (ticket, uid, chat_id, device, expires) VALUES (?, ?, ?, ?, ?)').bind(t, uid, chat.id, device, now + 60e3).run();
    return json({ ticket: t, expires: now + 60e3, url: `/v1/msg/chats/${chat.id}/ws?t=${encodeURIComponent(t)}&device=${encodeURIComponent(device)}` });
  }
  if (sub === '/ws' && m === 'GET') {
    if ((req.headers.get('upgrade') || '').toLowerCase() !== 'websocket') return fail(426, 'Open this as a WebSocket');
    if (!env.CHATS) return fail(503, 'Live updates are off; poll /v1/msg/chats instead');
    const device = q('device'); if (!(await myDevice(env, uid, device))) return fail(403, 'Register this device first');
    // the original request goes on (it carries the upgrade); who and which device are set here, never by the client
    return env.CHATS.get(env.CHATS.idFromName(chat.id)).fetch(new Request(`https://chat/connect?uid=${encodeURIComponent(uid)}&device=${encodeURIComponent(device)}&chat=${chat.id}`, req));
  }
  if (sub === '' && m === 'GET') {
    const device = q('device'); if (device && !(await myDevice(env, uid, device))) return fail(403, 'Register this device first');
    return json({ chat: (await chatList(env, uid, { ids: [chat.id], device }))[0] });
  }
  if (sub === '/keys' && m === 'GET') return json(await keyList(env, chat));

  /* membership */
  if (sub === '/members' && m === 'POST') {
    if (!isGroup) return fail(400, "You can't add people to a DM; start a group");
    if (!isAdminRole) return fail(403, 'Only admins can add people');
    { const l = await limited('member'); if (l) return l; }
    let count = (await DB.prepare('SELECT COUNT(*) AS n FROM chat_members WHERE chat_id = ?').bind(chat.id).first()).n;
    const added = [], skipped = [];
    for (const who of (Array.isArray(body.add) ? body.add : []).slice(0, MAX_MEMBERS)) {
      const u = await resolve(env, who);
      if (!u || u === uid) { skipped.push({ who, reason: 'unknown' }); continue; }
      if (await DB.prepare('SELECT 1 FROM chat_members WHERE chat_id = ? AND uid = ?').bind(chat.id, u).first()) { skipped.push({ who, reason: 'member' }); continue; }
      if (!(await getIdentity(env, u))) { skipped.push({ who, reason: 'no-keys' }); continue; }
      const where = await gate(env, uid, u); if (!where) { skipped.push({ who, reason: 'not-allowed' }); continue; }
      if (count >= MAX_MEMBERS) { skipped.push({ who, reason: 'full' }); continue; }
      // a new member sees only what is sent after they join
      await DB.prepare("INSERT INTO chat_members (chat_id, uid, role, state, joined, joined_seq, invited_by) SELECT ?, ?, 'member', ?, ?, ver, ? FROM chats WHERE id = ?").bind(chat.id, u, where, now, uid, chat.id).run();
      added.push(u); count++;
    }
    if (added.length) { await touch(); await fanout(env, chat.id, { t: 'members', added }); }
    return json({ added, skipped });
  }
  const removeMember = async (who, reason) => {
    const st = [DB.prepare('DELETE FROM chat_members WHERE chat_id = ? AND uid = ?').bind(chat.id, who),
      DB.prepare('UPDATE chats SET epoch = epoch + 1, updated = ? WHERE id = ?').bind(now, chat.id)]; // every sender key is replaced
    await DB.batch(st);
    const left = (await DB.prepare("SELECT uid, role FROM chat_members WHERE chat_id = ? ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, joined").bind(chat.id).all()).results;
    if (left.length && left[0].role !== 'owner') await DB.prepare("UPDATE chat_members SET role = 'owner' WHERE chat_id = ? AND uid = ?").bind(chat.id, left[0].uid).run(); // the group always has an owner
    await fanout(env, chat.id, { t: 'members', removed: who, reason }); await fanout(env, chat.id, { t: 'kick', uid: who });
  };
  if (sub === '/members/remove' && m === 'POST') {
    if (!isGroup) return fail(400, 'This is a direct message');
    const who = await resolve(env, body.who), target = who && await DB.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND uid = ?').bind(chat.id, who).first();
    if (!target) return fail(404, "They aren't in this group");
    if (who === uid) return fail(400, 'Use leave');
    if (!isAdminRole || target.role === 'owner' || (target.role === 'admin' && chat.role !== 'owner')) return fail(403, "You can't remove this person");
    await removeMember(who, 'removed'); return json({ ok: true });
  }
  if (sub === '/leave' && m === 'POST') {
    if (!isGroup) { await DB.prepare("UPDATE chat_members SET state = 'hidden' WHERE chat_id = ? AND uid = ?").bind(chat.id, uid).run(); return json({ ok: true, hidden: true }); }
    await removeMember(uid, 'left'); return json({ ok: true });
  }
  if (sub === '/role' && m === 'POST') {
    if (!isGroup) return fail(400, 'This is a direct message');
    if (chat.role !== 'owner') return fail(403, 'Only the owner can change roles');
    const who = await resolve(env, body.who); if (!who || who === uid || !(await DB.prepare('SELECT 1 FROM chat_members WHERE chat_id = ? AND uid = ?').bind(chat.id, who).first())) return fail(404, "They aren't in this group");
    if (!['admin', 'member', 'owner'].includes(body.role)) return fail(400, 'Role must be admin, member or owner');
    const st = [DB.prepare('UPDATE chat_members SET role = ? WHERE chat_id = ? AND uid = ?').bind(body.role, chat.id, who)];
    if (body.role === 'owner') st.push(DB.prepare("UPDATE chat_members SET role = 'admin' WHERE chat_id = ? AND uid = ?").bind(chat.id, uid));
    await DB.batch(st); await touch(); await fanout(env, chat.id, { t: 'members', role: body.role, uid: who });
    return json({ ok: true });
  }
  if (sub === '/mute' && m === 'POST') { await DB.prepare('UPDATE chat_members SET muted = ? WHERE chat_id = ? AND uid = ?').bind(body.muted ? 1 : 0, chat.id, uid).run(); return json({ ok: true, muted: !!body.muted }); }
  if (sub === '/name' && m === 'POST') {
    if (!isGroup) return fail(400, 'This is a direct message'); if (!isAdminRole) return fail(403, 'Only admins can rename the group');
    if (body.nameEnc != null && !isB64u(body.nameEnc, 4000)) return fail(400, 'Invalid group name');
    await DB.prepare('UPDATE chats SET name_enc = ?, updated = ? WHERE id = ?').bind(body.nameEnc || null, now, chat.id).run(); await fanout(env, chat.id, { t: 'chat' }); return json({ ok: true });
  }

  /* message requests */
  if (sub === '/accept' && m === 'POST') { await DB.prepare("UPDATE chat_members SET state = 'inbox' WHERE chat_id = ? AND uid = ?").bind(chat.id, uid).run(); return json({ ok: true }); }
  if ((sub === '/decline' || sub === '/block') && m === 'POST') {
    const other = isGroup ? chat.invited_by : (await DB.prepare('SELECT uid FROM chat_members WHERE chat_id = ? AND uid != ?').bind(chat.id, uid).first() || {}).uid;
    if (sub === '/block') { if (!other) return fail(400, 'Nobody to block'); await social.block(env, uid, other); }
    if (isGroup) await removeMember(uid, 'left'); else await DB.prepare("UPDATE chat_members SET state = 'declined' WHERE chat_id = ? AND uid = ?").bind(chat.id, uid).run();
    return json({ ok: true, blocked: sub === '/block' ? other : undefined });
  }

  /* messages */
  if (sub === '/messages' && m === 'POST') {
    { const l = await limited('send') || await limited('sendDay'); if (l) return l; }
    if (!idOk(body.id, 16, 64)) return fail(400, 'Message ID is missing');
    if (!KINDS.includes(body.kind || 'msg')) return fail(400, 'Unknown kind'); body.kind = body.kind || 'msg';
    if (!isGroup && body.kind === 'skey') return fail(400, 'DMs have no sender keys');
    let other = null;
    if (!isGroup) { other = (await DB.prepare('SELECT uid FROM chat_members WHERE chat_id = ? AND uid != ?').bind(chat.id, uid).first() || {}).uid; if (other && await social.isBlocked(env, uid, other)) return fail(403, "You can't message this person"); }
    const atts = Array.isArray(body.atts) ? body.atts.slice(0, 10) : [];
    for (const a of atts) if (!idOk(a, 16, 40) || !(await DB.prepare('SELECT 1 FROM msg_blobs WHERE key = ? AND uid = ?').bind(`msg/${chat.id}/${a}`, uid).first())) return fail(400, 'Unknown attachment');
    const chk = await checkEnvelope(env, chat, uid, body, body.id); if (chk.status) return json(chk.body, chk.status);
    if (await DB.prepare('SELECT 1 FROM messages WHERE id = ?').bind(body.id).first()) return fail(409, 'Message ID is already in use');
    if (chk.skey && body.kind === 'skey' && await DB.prepare('SELECT 1 FROM sender_keys WHERE chat_id = ? AND device_id = ? AND key_id = ?').bind(chat.id, chk.dev.device_id, chk.skey.keyId).first()) return fail(409, 'Make a new sender key; a key is never sent twice');
    const st = [
      DB.prepare('UPDATE chats SET ver = ver + 1, updated = ? WHERE id = ?').bind(now, chat.id),
      DB.prepare('INSERT INTO messages (id, chat_id, seq, ver, kind, sender_uid, sender_device, at, ciphertext, sig, skey_id, skey_n, atts, size) SELECT ?, ?, ver, ver, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM chats WHERE id = ?')
        .bind(body.id, chat.id, body.kind, uid, chk.dev.device_id, now, body.ct, body.sig, chk.skey ? chk.skey.keyId : null, chk.skey ? chk.skey.n : null, atts.length ? JSON.stringify(atts) : null, body.ct.length, chat.id),
      ...(chk.keys ? keyInserts(env, body.id, chk.keys) : []),
      // sending reads the chat, accepts a request and brings a hidden chat back; a DM someone hid or declined comes back to them
      DB.prepare("UPDATE chat_members SET last_read = (SELECT ver FROM chats WHERE id = ?), state = CASE WHEN state IN ('request', 'hidden', 'declined') THEN 'inbox' ELSE state END, typing_at = NULL WHERE chat_id = ? AND uid = ?").bind(chat.id, chat.id, uid),
      DB.prepare("UPDATE chat_members SET state = CASE state WHEN 'hidden' THEN 'inbox' WHEN 'declined' THEN 'request' ELSE state END WHERE chat_id = ? AND uid != ?").bind(chat.id, uid),
    ];
    if (body.kind === 'skey') st.push(DB.prepare('INSERT INTO sender_keys (chat_id, device_id, key_id, epoch, message_id, created) VALUES (?, ?, ?, ?, ?, ?)').bind(chat.id, chk.dev.device_id, chk.skey.keyId, chat.epoch, body.id, now));
    await DB.batch(st);
    const saved = await DB.prepare('SELECT seq, ver, at FROM messages WHERE id = ?').bind(body.id).first();
    await fanout(env, chat.id, { t: 'message', id: body.id, seq: saved.seq, ver: saved.ver, kind: body.kind, sender: uid, device: chk.dev.device_id, at: now, except: chk.dev.device_id });
    return json({ id: body.id, seq: saved.seq, ver: saved.ver, at: now });
  }
  if (sub === '/messages' && m === 'GET') {
    const device = q('device'), dev = await myDevice(env, uid, device); if (!dev) return fail(403, 'Register this device first');
    const limit = Math.max(1, Math.min(200, +q('limit') || 100)), before = +q('before') || 0, after = +q('after') || 0;
    const cols = `SELECT x.*, k1.wrapped AS wrapped, k2.wrapped AS id_wrapped FROM messages x LEFT JOIN message_keys k1 ON k1.message_id = x.id AND k1.device_id = ? LEFT JOIN message_keys k2 ON k2.message_id = x.id AND k2.device_id = ?`;
    const rows = before
      ? (await DB.prepare(`${cols} WHERE x.chat_id = ? AND x.seq > ? AND x.seq < ? ORDER BY x.seq DESC LIMIT ?`).bind(device, '@' + uid, chat.id, chat.joined_seq, before, limit).all()).results.reverse()
      : (await DB.prepare(`${cols} WHERE x.chat_id = ? AND x.seq > ? AND x.ver > ? ORDER BY x.ver LIMIT ?`).bind(device, '@' + uid, chat.id, chat.joined_seq, after, limit).all()).results;
    const top = rows.reduce((a, r) => Math.max(a, r.seq), 0);
    await DB.batch([DB.prepare('UPDATE devices SET last_seen = ? WHERE device_id = ?').bind(now, device),
      DB.prepare('UPDATE chat_members SET delivered = MAX(delivered, ?) WHERE chat_id = ? AND uid = ?').bind(top, chat.id, uid)]);
    return json({ messages: rows.map(msgOut), ver: chat.ver, more: rows.length === limit });
  }
  { const mm = sub.match(/^\/messages\/([A-Za-z0-9_-]+)\/(edit|delete)$/); if (mm && m === 'POST') {
    const msg = await DB.prepare('SELECT * FROM messages WHERE id = ? AND chat_id = ?').bind(mm[1], chat.id).first();
    if (!msg || msg.deleted) return fail(404, 'No such message');
    if (msg.sender_uid !== uid) return fail(403, 'Only the sender can do that');
    if (msg.kind === 'skey') return fail(400, "Sender keys can't be changed");
    if (now - msg.at > CHANGE_WINDOW) return fail(403, 'Messages can only be changed for 24 hours');
    if (mm[2] === 'edit') {
      { const l = await limited('send'); if (l) return l; }
      const chk = await checkEnvelope(env, chat, uid, body, msg.id, { edit: msg }); if (chk.status) return json(chk.body, chk.status);
      await DB.batch([
        DB.prepare('UPDATE chats SET ver = ver + 1, updated = ? WHERE id = ?').bind(now, chat.id),
        DB.prepare('UPDATE messages SET ciphertext = ?, sig = ?, sender_device = ?, skey_id = ?, skey_n = ?, size = ?, edited = ?, ver = (SELECT ver FROM chats WHERE id = ?) WHERE id = ?').bind(body.ct, body.sig, chk.dev.device_id, chk.skey ? chk.skey.keyId : null, chk.skey ? chk.skey.n : null, body.ct.length, now, chat.id, msg.id),
        DB.prepare('DELETE FROM message_keys WHERE message_id = ?').bind(msg.id),
        ...(chk.keys ? keyInserts(env, msg.id, chk.keys) : [])]);
    } else {
      const atts = msg.atts ? JSON.parse(msg.atts) : [];
      for (const p of await previewsOf(DB, chat.id, atts)) if (!atts.includes(p)) atts.push(p); /* bh-stream: an attachment's preview goes with it */
      await DB.batch([ // delete for everyone: only a tombstone is left
        DB.prepare('UPDATE chats SET ver = ver + 1, updated = ? WHERE id = ?').bind(now, chat.id),
        DB.prepare("UPDATE messages SET kind = 'tomb', ciphertext = NULL, sig = NULL, skey_id = NULL, skey_n = NULL, atts = NULL, size = 0, deleted = ?, ver = (SELECT ver FROM chats WHERE id = ?) WHERE id = ?").bind(now, chat.id, msg.id),
        DB.prepare('DELETE FROM message_keys WHERE message_id = ?').bind(msg.id),
        DB.prepare('DELETE FROM msg_blobs WHERE key IN (SELECT value FROM json_each(?))').bind(JSON.stringify(atts.map(a => `msg/${chat.id}/${a}`)))]);
      if (env.FILES) for (const a of atts) await env.FILES.delete(`msg/${chat.id}/${a}`);
    }
    const v = (await DB.prepare('SELECT ver FROM messages WHERE id = ?').bind(msg.id).first()).ver;
    await fanout(env, chat.id, { t: mm[2] === 'edit' ? 'edit' : 'delete', id: msg.id, ver: v });
    return json({ ok: true, ver: v });
  } }
  if (sub === '/read' && m === 'POST') {
    const seq = Math.min(Math.max(0, body.seq | 0), chat.ver);
    await DB.batch([DB.prepare('UPDATE chat_members SET last_read = MAX(last_read, ?), delivered = MAX(delivered, ?) WHERE chat_id = ? AND uid = ?').bind(seq, seq, chat.id, uid), DB.prepare('UPDATE chats SET updated = ? WHERE id = ?').bind(now, chat.id)]);
    await fanout(env, chat.id, { t: 'read', uid, seq });
    return json({ ok: true, seq });
  }
  if (sub === '/typing' && m === 'POST') {
    { const l = await limited('typing'); if (l) return l; }
    await DB.prepare('UPDATE chat_members SET typing_at = ? WHERE chat_id = ? AND uid = ?').bind(now, chat.id, uid).run();
    await fanout(env, chat.id, { t: 'typing', uid });
    return json({ ok: true });
  }

  /* attachments: opaque encrypted blobs, chat members only */
  if (sub === '/att' && m === 'PUT') {
    if (!env.FILES) return fail(503, 'Storage is not enabled');
    { const l = await limited('att'); if (l) return l; }
    if (+(req.headers.get('content-length') || 0) > MAX_ATT) return fail(413, 'Attachments can be up to 25 MB');
    /* bh-social: the desktop app's page can only send JSON, so it may send { data: <base64url of the encrypted blob> } instead of the raw bytes */
    let buf; if (/^application\/json/i.test(req.headers.get('content-type') || '')) { let j = null; try { j = await req.json(); } catch (e) { } let b = null; try { b = j && typeof j.data === 'string' && j.data && unb64u(j.data); } catch (e) { } if (!b) return fail(400, 'Send { data: the encrypted file as base64url }'); buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
    else buf = await req.arrayBuffer();
    if (!buf.byteLength) return fail(400, 'Empty attachment'); if (buf.byteLength > MAX_ATT) return fail(413, 'Attachments can be up to 25 MB');
    /* bh-stream: ?previewOf=<att> is a small encrypted MP3 of one of my attachments in this chat, for playing (the server can't
       read either, so the sender's app makes it). One per attachment; it expires when the original does. */
    const of = new URL(req.url).searchParams.get('previewOf'); let exp = now + ATT_TTL;
    if (of != null) { if (!idOk(of, 16, 40)) return fail(400, 'Unknown attachment');
      const o = await DB.prepare('SELECT * FROM msg_blobs WHERE key = ? AND uid = ?').bind(`msg/${chat.id}/${of}`, uid).first(); if (!o) return fail(404, 'Unknown attachment');
      if (o.expires && now > o.expires) return fail(410, EXPIRED); if (o.preview) return fail(409, 'That attachment already has a preview');
      if (await DB.prepare('SELECT 1 FROM msg_blobs WHERE chat_id = ? AND preview = ?').bind(chat.id, of).first()) return fail(400, "A preview can't have its own preview");
      exp = o.expires || exp; }
    const att = rid(18), key = `msg/${chat.id}/${att}`;
    // chats aren't free storage: one person's files that haven't expired yet stay under MAX_ATT_LIVE (checked and counted in one step)
    const held = await DB.prepare('INSERT INTO msg_blobs (key, chat_id, uid, size, created, expires) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COALESCE(SUM(size), 0) FROM msg_blobs WHERE uid = ?3 AND expires > ?5) + ?4 <= ?7')
      .bind(key, chat.id, uid, buf.byteLength, now, exp, MAX_ATT_LIVE).run();
    if (!held.meta.changes) return fail(413, 'You have sent a lot of files this week. Files sent in chats last one week; try again when some have expired, or share them from your cloud.');
    try { await env.FILES.put(key, buf, { httpMetadata: { contentType: 'application/octet-stream' } }); } catch (e) { await DB.prepare('DELETE FROM msg_blobs WHERE key = ?').bind(key).run(); throw e; }
    if (of != null) { await DB.prepare('UPDATE msg_blobs SET preview = ? WHERE key = ?').bind(att, `msg/${chat.id}/${of}`).run(); return json({ att, previewOf: of, size: buf.byteLength, expires: exp }); }
    return json({ att, size: buf.byteLength, expires: exp });
  }
  { const am = sub.match(/^\/att\/([A-Za-z0-9_-]{16,40})$/); if (am && m === 'GET') {
    const key = `msg/${chat.id}/${am[1]}`, row = await DB.prepare('SELECT * FROM msg_blobs WHERE key = ?').bind(key).first();
    if (row && row.expires && now > row.expires) { if (env.FILES) await env.FILES.delete(key); await DB.prepare('DELETE FROM msg_blobs WHERE key = ?').bind(key).run(); return fail(410, EXPIRED); }
    const obj = env.FILES && await env.FILES.get(key); if (!obj) return fail(row ? 410 : 404, row ? EXPIRED : 'No such attachment');
    const left = row && row.expires ? Math.max(0, Math.floor((row.expires - now) / 1000)) : 31536000;
    if (q('json') === '1') return json({ data: b64u(new Uint8Array(await obj.arrayBuffer())), size: obj.size, expires: row && row.expires || null, preview: row && row.preview || null }); // bh-social: for pages that only read JSON
    return new Response(obj.body, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(obj.size), 'cache-control': 'private, max-age=' + left, ...(row && row.expires ? { 'x-expires': String(row.expires) } : {}), ...(row && row.preview ? { 'x-preview': row.preview } : {}), 'access-control-expose-headers': 'x-expires, x-preview', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*' } });
  } }
  /* a file already in your cloud, shared by reference: it lasts as long as it's in your cloud (not end-to-end encrypted: cloud files are stored as uploaded) */
  if (sub === '/cloudref' && m === 'POST') {
    if (!env.FILES) return fail(503, 'Storage is not enabled');
    { const l = await limited('att'); if (l) return l; }
    if (!fileKeyOk(body.key)) return fail(400, 'Select a file from your cloud');
    const head = await env.FILES.head(`users/${uid}/files/${body.key}`); if (!head) return fail(404, "This file is not in your cloud");
    const ref = rid(18), name = typeof body.name === 'string' ? body.name.replace(/[\u0000-\u001f]/g, '').slice(0, 200) : null;
    await DB.prepare('INSERT INTO msg_refs (id, chat_id, uid, file_key, name, size, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(ref, chat.id, uid, body.key, name, head.size, now).run();
    return json({ ref, size: head.size, name, expires: null });
  }
  { const rm = sub.match(/^\/ref\/([A-Za-z0-9_-]{16,40})$/); if (rm && m === 'GET') {
    const row = await DB.prepare('SELECT * FROM msg_refs WHERE id = ? AND chat_id = ?').bind(rm[1], chat.id).first(); if (!row) return fail(404, 'No such file');
    /* bh-stream: playing gets the sender's MP3 streaming copy (s:<key>) when there is one; ?dl=1 always gets the original, as a download */
    const dl = new URL(req.url).searchParams.get('dl') === '1', rg = req.headers.get('range');
    let key = `users/${row.uid}/files/${row.file_key}`, head = null, stream = false;
    if (!dl && env.FILES && !/^s:/.test(row.file_key)) { const sk = `users/${row.uid}/files/s:${row.file_key}`; head = await env.FILES.head(sk); if (head) { key = sk; stream = true; } }
    if (!head) head = env.FILES && await env.FILES.head(key); if (!head) return fail(410, 'The sender removed this file from their cloud.');
    const type = stream ? 'audio/mpeg' : mediaType(head.httpMetadata && head.httpMetadata.contentType), safe = { 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=300', 'access-control-allow-origin': '*', ...(dl ? { 'content-disposition': 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(row.name || 'file') } : {}) };
    const R = parseRange(rg, head.size); if (R) { const size = head.size, { start, end } = R; if (R.bad) return new Response(null, { status: 416, headers: { ...safe, 'content-range': `bytes */${size}` } });
      const part = await env.FILES.get(key, { range: { offset: start, length: end - start + 1 } }); return new Response(part.body, { status: 206, headers: { ...safe, 'content-type': type, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) } }); }
    const obj = await env.FILES.get(key); return new Response(obj.body, { headers: { ...safe, 'content-type': type, 'content-length': String(obj.size) } });
  } }
  /* save a file someone shared into your own cloud: it counts against your storage (downloading to your computer is free) */
  if (sub === '/save' && m === 'POST') {
    if (!env.FILES) return fail(503, 'Storage is not enabled');
    if (body.att) return fail(400, 'Files sent in a chat are end-to-end encrypted: the app opens them on your device and uploads them to your cloud.');
    const row = typeof body.ref === 'string' && await DB.prepare('SELECT * FROM msg_refs WHERE id = ? AND chat_id = ?').bind(body.ref, chat.id).first(); if (!row) return fail(404, 'No such file');
    const as = body.as === undefined ? 'shared-' + row.id : body.as; if (!fileKeyOk(as)) return fail(400, 'Bad file name');
    const src = await env.FILES.get(`users/${row.uid}/files/${row.file_key}`); if (!src) return fail(410, 'The sender removed this file from their cloud.');
    const a = await cloudAccount(env, uid), dest = `users/${uid}/files/${as}`, old = await env.FILES.head(dest), grow = src.size - (old ? old.size : 0);
    if (!cloudCanUpload(a)) { src.body.cancel(); return fail(402, 'Your cloud plan has ended. Downloading to your computer is still available at no cost.'); }
    // the same rules as an upload (cloud.js): room is taken in one step, and a file being replaced must still be the one measured
    if (!(await cloudTake(env, uid, grow, cloudLimitOf(a)))) { src.body.cancel(); return fail(413, 'Not enough cloud storage. Downloading to your computer is still available at no cost.'); }
    let w = null; try { w = await env.FILES.put(dest, src.body, { httpMetadata: { contentType: mediaType(src.httpMetadata && src.httpMetadata.contentType) }, ...(old ? { onlyIf: { etagMatches: old.etag } } : {}) }); } finally { if (!w) await cloudGiveBack(env, uid, grow); }
    if (!w) return fail(409, 'The file in your cloud has changed. Try again.');
    if (grow < 0) await cloudGiveBack(env, uid, -grow);
    const bytes = ((await DB.prepare('SELECT bytes FROM cloud_users WHERE uid = ?').bind(uid).first()) || {}).bytes;
    return json({ ok: true, key: as, size: src.size, bytes, limit: cloudLimitOf(a) });
  }
  return fail(404, 'Not found');
}
