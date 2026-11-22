// Compass on the phone (/app): Library, Store, and a CD viewer inside the Library. Sign in with Google; owned albums stream from storage.
export const mobilePage = cfg => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b0b0c"><meta name="apple-mobile-web-app-capable" content="yes">
<title>Compass</title>
<style>
:root { --bg: #0b0b0c; --panel: #151517; --panel2: #1e1e21; --line: #2a2a2e; --ink: #f4f4f2; --ink2: #b9b9bd; --ink3: #808086; --ok: #3ccf7a; --safe-b: env(safe-area-inset-bottom, 0px); }
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; } html, body { margin: 0; height: 100%; background: var(--bg); color: var(--ink); font: 15px/1.4 Arial, Helvetica, sans-serif; overscroll-behavior: none; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; } [hidden] { display: none !important; }
@media (min-width: 900px) { #view { padding-left: max(16px, calc(50vw - 520px)) !important; padding-right: max(16px, calc(50vw - 520px)) !important; } .grid { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); } #mini { left: 50%; right: auto; width: 520px; transform: translateX(-50%); } nav { justify-content: center; grid-template-columns: 160px 160px; } }
#view { position: fixed; inset: 0 0 calc(64px + var(--safe-b)) 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: calc(14px + env(safe-area-inset-top, 0px)) 16px 120px; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; } .top h1 { margin: 0; font-size: 26px; } .ib { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: var(--ink2); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 16px 12px; } .cell b, .row b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; } .cell small, .row small { color: var(--ink3); font-size: 12.5px; }
.cov { position: relative; display: block; width: 100%; aspect-ratio: 1; border-radius: 8px; background: var(--panel2) center/cover; margin-bottom: 7px; box-shadow: 0 10px 24px -14px #000; }
.list { display: flex; flex-direction: column; } .row { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 12px; align-items: center; padding: 6px 0; text-align: left; } .row .cov { margin: 0; border-radius: 6px; }
.seal { color: var(--ok); vertical-align: -2px; margin-left: 4px; }
.seg { display: flex; gap: 6px; margin: 0 0 16px; } .seg button { height: 34px; padding: 0 14px; border-radius: 17px; background: var(--panel2); color: var(--ink2); font-weight: 700; font-size: 13.5px; } .seg button.on { background: var(--ink); color: #0b0b0c; }
.tr { display: flex; align-items: center; gap: 4px; } .acb { display: grid; place-items: center; width: 40px; height: 40px; }
.av { display: grid; place-items: center; border-radius: 50%; object-fit: cover; background: var(--panel2); color: var(--ink); font-weight: 800; flex: none; }
.acc-top { display: flex; align-items: center; gap: 16px; margin: 6px 0 22px; } .acc-top h2 { margin: 0; font-size: 22px; } .acc-top p { margin: 2px 0 0; color: var(--ink2); } .acc-top .faint { color: var(--ink3); font-size: 13px; }
.fld { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--ink3); } .inrow { display: flex; align-items: center; gap: 4px; height: 46px; padding: 0 14px; border-radius: 12px; background: var(--panel2); color: var(--ink2); font-size: 16px; text-transform: none; letter-spacing: 0; font-weight: 700; }
.inrow input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: var(--ink); font: inherit; font-size: 16px; } .lab { margin: 18px 0 8px; font-size: 12px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--ink3); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; } .chip { height: 38px; padding: 0 16px; border-radius: 19px; background: var(--panel2); color: var(--ink2); font-weight: 700; } .chip.on { background: var(--ink); color: #0b0b0c; }
.acc-box { margin-top: 18px; padding: 14px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); } .acc-box p { margin: 4px 0 0; color: var(--ink2); font-size: 13.5px; }
.msg { min-height: 20px; margin-top: 8px; text-align: center; font-size: 13.5px; } .msg.ok { color: var(--ok); } .msg.bad { color: #ff6b6b; }
.empty { text-align: center; color: var(--ink2); padding: 60px 10px; } .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 44px; padding: 0 20px; border-radius: 22px; background: var(--ink); color: #0b0b0c; font-weight: 700; } .btn.ghost { background: var(--panel2); color: var(--ink); }
.alb { text-align: center; } .alb .cov { width: min(72vw, 320px); margin: 6px auto 16px; border-radius: 10px; box-shadow: 0 24px 50px -24px #000; } .alb h2 { margin: 0; font-size: 22px; } .alb p { margin: 4px 0; color: var(--ink2); }
.acts { display: flex; justify-content: center; gap: 10px; margin: 16px 0 10px; }
.songs { list-style: none; margin: 10px 0 0; padding: 0; text-align: left; } .songs li button { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 10px; width: 100%; padding: 11px 2px; text-align: left; border-bottom: 1px solid var(--line); }
.songs li span { color: var(--ink3); text-align: right; } .songs li.on b { color: var(--ok); }
.back { display: inline-flex; align-items: center; gap: 4px; color: var(--ink2); margin-bottom: 8px; height: 36px; }
nav { position: fixed; left: 0; right: 0; bottom: 0; height: calc(64px + var(--safe-b)); padding-bottom: var(--safe-b); display: grid; grid-template-columns: 1fr 1fr; background: rgba(11,11,12,.94); border-top: 1px solid var(--line); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); z-index: 5; }
nav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 11px; color: var(--ink3); } nav button.on { color: var(--ink); }
#mini { position: fixed; left: 8px; right: 8px; bottom: calc(70px + var(--safe-b)); z-index: 6; display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px 40px; gap: 10px; align-items: center; padding: 8px; border-radius: 12px; background: var(--panel2); box-shadow: 0 10px 30px -10px #000; overflow: hidden; }
#mini .cov { margin: 0; border-radius: 6px; } #mini b { font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; } #mini small { font-size: 12px; color: var(--ink3); }
#mini i { position: absolute; left: 0; bottom: 0; height: 2px; background: var(--ink); }
#cd { position: fixed; inset: 0; z-index: 20; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; background: radial-gradient(120% 80% at 50% 20%, #26262b, #050506); display: flex; flex-direction: column; align-items: center; justify-content: center; padding-bottom: calc(170px + var(--safe-b)); touch-action: none; }
#cd .x { position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); left: 12px; width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14); color: #fff; display: grid; place-items: center; }
.case { --w: 300px; --h: 264px; --d: 22px; width: var(--w); height: var(--h); perspective: 1100px; }
.case .o { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .08s linear; }
.songs li.wait { opacity: .45; } .cov { position: relative; } .dlb { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; border: 1.6px solid #fff; color: #fff; background: rgba(0,0,0,.3); font-style: normal; } .cov .dlb { position: absolute; left: 6px; top: 6px; } .dlbtn { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; } .songs .upl { white-space: nowrap; } .dlbtn .dlb { width: 20px; height: 20px; border-color: currentColor; color: currentColor; background: none; } .upl { color: #f5a623; font-size: 12px; margin-left: auto; font-weight: 400; }
.case .f { position: absolute; backface-visibility: hidden; -webkit-backface-visibility: hidden; } .case .front { inset: 0; transform: translateZ(1px); border-radius: 4px; background: linear-gradient(135deg, rgba(255,255,255,.45), rgba(255,255,255,.1)); box-shadow: inset 0 0 0 1px rgba(255,255,255,.35); overflow: hidden; }
.case .front .art { position: absolute; top: 3%; bottom: 3%; left: 9%; right: 2.5%; background: #222 center/cover; } .case .front .hinge { position: absolute; left: 2%; top: 2%; bottom: 2%; width: 5%; background: linear-gradient(90deg, rgba(255,255,255,.55), rgba(255,255,255,.15)); border-radius: 2px; }
.case .front .gloss { position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,255,255,.35), transparent 38%, transparent 70%, rgba(255,255,255,.1)); }
.case .cback { inset: 0; transform: rotateY(180deg) translateZ(1px); background: #15151a center/cover; border-radius: 4px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
.case .cback .bk { position: absolute; inset: 0; padding: 9% 10%; background: linear-gradient(180deg, rgba(10,10,12,.82), rgba(10,10,12,.92)); color: #f2f2f2; font-size: 10px; line-height: 1.45; text-align: left; overflow: hidden; } .case .cback .bk b { display: block; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; margin-bottom: 8px; text-align: center; } .case .cback .bk ol { margin: 0; padding-left: 16px; } .case .cback .bk small { position: absolute; left: 10%; bottom: 6%; font-size: 9px; opacity: .7; } .case .cback.kit .bk { display: none; }
.case .l, .case .r, .case .t, .case .b { display: none; } .case .l, .case .r { top: 0; height: var(--h); width: var(--d); left: calc(50% - var(--d) / 2); } .case .l { transform: rotateY(-90deg) translateZ(calc(var(--w) / 2)); background: linear-gradient(90deg, #2a2a2e, #50505a 50%, #2a2a2e); } .case .r { transform: rotateY(90deg) translateZ(calc(var(--w) / 2)); background: rgba(220,225,235,.35); }
.case .t, .case .b { left: 0; width: var(--w); height: var(--d); top: calc(50% - var(--d) / 2); background: rgba(220,225,235,.3); } .case .t { transform: rotateX(90deg) translateZ(calc(var(--h) / 2)); } .case .b { transform: rotateX(-90deg) translateZ(calc(var(--h) / 2)); }
.cdc { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 22px calc(22px + var(--safe-b)); background: linear-gradient(transparent, rgba(0,0,0,.55)); }
.cdc input { width: 100%; accent-color: #fff; } .cdt { display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,.7); margin-top: 2px; }
.cdb { display: flex; justify-content: center; align-items: center; gap: 34px; margin-top: 8px; } .cdb button { width: 48px; height: 48px; font-size: 20px; color: #fff; } .cdb .pp { width: 64px; height: 64px; border-radius: 50%; background: #fff; color: #0b0b0c; font-size: 22px; }
.cap.cap-top { margin: 0 0 5vh; } .cap { margin-top: 5vh; min-height: 2.7em; text-align: center; font-weight: 700; font-size: clamp(15px, 4.2vw, 20px); line-height: 1.35; text-shadow: 0 2px 6px rgba(0,0,0,.7), 0 0 18px rgba(255,255,255,.25); } .cap span { display: block; }
.signin { text-align: center; padding-top: 18vh; } .signin h1 { font-size: 30px; margin: 10px 0 6px; } .signin p { color: var(--ink2); margin: 0 0 22px; }
.toast { position: fixed; left: 50%; bottom: calc(140px + var(--safe-b)); transform: translateX(-50%); background: var(--ink); color: #0b0b0c; padding: 10px 16px; border-radius: 10px; font-weight: 700; z-index: 30; max-width: 90vw; text-align: center; }
</style></head><body>
<main id="view"></main>
<div id="mini" hidden></div>
<nav id="nav"><button data-go="library" class="on"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4v16M9 4v16M14 4l6 16"/></svg>Library</button><button data-go="store"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>Store</button></nav>
<div id="cd" hidden></div>
<audio id="audio" preload="metadata"></audio>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script>
firebase.initializeApp(${JSON.stringify(cfg)});
const auth = firebase.auth(), $ = s => document.querySelector(s), A = $('#audio'), V = $('#view');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SEAL = '<svg class="seal" width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#0b0b0c" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const song = n => n.replace(/\\.[^.]+$/, '').replace(/^\\d+\\s*[-.]?\\s*/, ''), isImg = n => /^cover\\./i.test(n);
const coverUrl = id => '/v1/store/' + encodeURIComponent(id) + '/cover';
let st = { tab: 'library', lib: localStorage.getItem('lib') || 'albums', mine: null, store: null, open: null, layout: localStorage.getItem('layout') || 'grid' }, Q = { list: [], i: -1, rel: null };
const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2600); };
async function api(path, body) { const u = auth.currentUser; const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { ...(u ? { Authorization: 'Bearer ' + await u.getIdToken() } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Error ' + r.status); return j; }
async function loadMine() { st.mine = auth.currentUser ? (await api('/v1/tokens')).tokens : []; }
async function loadStore() { st.store = (await api('/v1/store')).releases; }

const FS = 'https://firestore.googleapis.com/v1/projects/' + ${JSON.stringify(cfg.projectId)} + '/databases/(default)/documents';
const ROLES = [['listener', 'Listener'], ['artist', 'Artist'], ['producer', 'Producer'], ['manager', 'Manager']];
async function fsReq(path, opt = {}) { const r = await fetch(FS + path, { ...opt, headers: { Authorization: 'Bearer ' + await auth.currentUser.getIdToken(), 'Content-Type': 'application/json' } }); const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error((j.error && j.error.message) || 'Error ' + r.status); e.status = r.status; throw e; } return j; }
const profKey = () => 'compass.prof.' + auth.currentUser.uid;
const profCache = () => { try { return JSON.parse(localStorage.getItem(profKey()) || 'null'); } catch (e) { return null; } };
const profKeep = p => { try { localStorage.setItem(profKey(), JSON.stringify(p)); } catch (e) { } };
function report(what, e) { api('/v1/log', { app: 'web', what, detail: String((e && (e.status ? e.status + ' ' : '') + (e.message || e)) || '') }).catch(() => {}); } // so a problem on a phone shows up on the release site
async function nameFromList() { // the username list is public: find the newest name this account holds
  const r = await fsReq(':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'usernames' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: auth.currentUser.uid } } } } }) });
  const names = (Array.isArray(r) ? r : []).filter(x => x.document).map(x => ({ n: x.document.name.split('/').pop(), at: (x.document.fields.at || {}).stringValue || '' })).sort((a, b) => a.at < b.at ? 1 : -1);
  return names.length ? names[0].n : null; }
async function loadProfile() { const u = auth.currentUser; st.profErr = null;
  for (let i = 0; i < 3; i++) {
    try { const j = await fsReq('/users/' + u.uid); st.prof = Object.fromEntries(Object.entries(j.fields || {}).map(([k, v]) => [k, v.stringValue ?? null])); profKeep(st.prof); return st.prof; }
    catch (e) { if (e.status === 404) { st.prof = profCache() || {}; break; } st.profErr = e; if (i < 2) await new Promise(r => setTimeout(r, 700 * (i + 1))); }
  }
  if (st.profErr) { report('profile-read', st.profErr); st.prof = profCache() || {}; } // couldn't read it: use the copy kept on this phone
  if (!st.prof.username) { try { const n = await nameFromList(); if (n) { st.prof = { ...st.prof, username: n }; profKeep(st.prof); } } catch (e) { report('profile-name', e); } }
  return st.prof; }
let saveProfile = async function (p) { const u = auth.currentUser, f = { ...p, name: p.name || u.displayName || '', email: u.email || '', photo: u.photoURL || '', updated: new Date().toISOString() }, keys = Object.keys(f).filter(k => f[k] != null);
  await fsReq('/users/' + u.uid + '?' + keys.map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', body: JSON.stringify({ fields: Object.fromEntries(keys.map(k => [k, { stringValue: String(f[k]).slice(0, 200) }])) }) }).catch(e => { report('profile-save', e); throw e; }); Object.assign(st.prof, f); }
const _save = saveProfile; saveProfile = async p => { await _save(p); profKeep(st.prof); };
async function claimName(raw) { const n = String(raw || '').trim().replace(/^@+/, '').toLowerCase(); if (!/^[a-z0-9_.]{2,20}$/.test(n)) throw new Error('Use 2 to 20 letters, numbers, _ or .'); if (n === st.prof.username) return n;
  try { await fsReq('/usernames?documentId=' + encodeURIComponent(n), { method: 'POST', body: JSON.stringify({ fields: { uid: { stringValue: auth.currentUser.uid }, at: { stringValue: new Date().toISOString() } } }) }); }
  catch (e) { if (e.status === 409) { let mine = false; try { const d = await fsReq('/usernames/' + encodeURIComponent(n)); mine = d.fields && d.fields.uid && d.fields.uid.stringValue === auth.currentUser.uid; } catch (x) { } if (!mine) throw new Error('@' + n + ' is taken'); } else throw new Error(e.status === 403 ? '@' + n + ' is reserved' : e.message); } // already yours (claimed earlier): just put it on the profile
  const old = st.prof.username; await saveProfile({ username: n }); if (old) fsReq('/usernames/' + encodeURIComponent(old), { method: 'DELETE' }).catch(() => {}); return n; }
const avatar = (sz = 34) => { const u = auth.currentUser; if (!u) return '<span class="av" style="width:' + sz + 'px;height:' + sz + 'px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></span>';
  return u.photoURL ? '<img class="av" src="' + esc(u.photoURL) + '" alt="" referrerpolicy="no-referrer" style="width:' + sz + 'px;height:' + sz + 'px">' : '<span class="av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc((u.displayName || u.email || '?')[0].toUpperCase()) + '</span>'; };
const acctBtn = () => '<button class="acb" data-acct="1" aria-label="Your account">' + avatar(32) + '</button>';
function renderAccount() {
  const u = auth.currentUser; if (!u) { V.innerHTML = '<button class="back" id="bk">‹ Back</button><div class="signin" style="padding-top:8vh"><h1>Your account</h1><p>Sign in to keep your albums and projects in one place.</p><button class="btn" id="si">Sign in with Google</button></div>'; $('#si').onclick = signIn; $('#bk').onclick = () => { st.acct = false; render(); }; return; }
  if (!st.prof) { V.innerHTML = '<div class="empty">Loading…</div>'; loadProfile().then(render); return; }
  const P = st.prof, roles = (P.roles || '').split(',').filter(Boolean), i = st.cinfo || {};
  V.innerHTML = '<button class="back" id="bk">‹ Back</button><div class="acc"><div class="acc-top">' + avatar(72) + '<div><h2>' + esc(P.name || u.displayName || 'You') + '</h2><p>' + (P.username ? '@' + esc(P.username) : 'No username yet') + '</p><p class="faint">' + esc(u.email || '') + '</p></div></div>'
    + '<label class="fld">Username<span class="inrow"><span>@</span><input id="un" value="' + esc(P.username || '') + '" placeholder="yourname" autocomplete="off" autocapitalize="none"></span></label>'
    + '<p class="lab">I am a</p><div class="chips">' + ROLES.map(([k, l]) => '<button class="chip' + (roles.includes(k) ? ' on' : '') + '" data-role="' + k + '">' + l + '</button>').join('') + '</div>'
    + '<button class="btn" id="psave" style="width:100%;margin-top:18px">Save</button><div class="msg" id="pmsg"></div>'
    + (i.limit ? '<div class="acc-box"><b>Cloud library</b><p>' + (i.bytes / 1024 ** 3).toFixed(2) + ' GB of ' + (i.limit / 1024 ** 3).toFixed(0) + ' GB used' + (i.trialEnds ? ' · free week ends ' + new Date(i.trialEnds).toLocaleDateString() : '') + '</p></div>' : '')
    + '<button class="btn ghost" id="out" style="width:100%;margin-top:18px">Sign out</button></div>';
  $('#bk').onclick = () => { st.acct = false; render(); }; $('#out').onclick = () => auth.signOut().then(() => { st.acct = false; st.prof = null; render(); });
  V.querySelectorAll('[data-role]').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#psave').onclick = async () => { const m = $('#pmsg'); m.textContent = 'Saving…'; m.className = 'msg'; try { await claimName($('#un').value); await saveProfile({ roles: [...V.querySelectorAll('[data-role].on')].map(b => b.dataset.role).join(',') }); m.textContent = 'Saved'; m.className = 'msg ok'; setTimeout(render, 600); } catch (e) { m.textContent = e.message; m.className = 'msg bad'; } };
  if (!st.cinfo) api('/v1/cloud').then(x => { st.cinfo = x; if (st.acct) render(); }).catch(() => {});
}
function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.go === st.tab));
  if (st.acct) return renderAccount();
  if (st.proj) return renderProject(st.proj);
  if (st.open) return renderAlbum();
  if (st.tab === 'store') return renderStore();
  if (!auth.currentUser) { V.innerHTML = '<div class="signin"><h1>Compass</h1><p>Your albums, anywhere.</p><button class="btn" id="si">Sign in with Google</button></div>'; $('#si').onclick = signIn; return; }
  if (!st.mine) { V.innerHTML = '<div class="empty">Loading…</div>'; loadMine().then(render).catch(e => { V.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }); return; }
  const L = st.mine, grid = st.layout === 'grid', seg = '<div class="seg">' + [['albums', 'Digital albums'], ['projects', 'Projects']].map(([k, l]) => '<button data-lib="' + k + '" class="' + (st.lib === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
  if (st.lib === 'projects') return renderProjects(seg);
  V.innerHTML = '<div class="top"><h1>Library</h1><span class="tr"><button class="ib" id="lay" aria-label="Show as ' + (grid ? 'a list' : 'a grid') + '">' + (grid ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>') + '</button>' + acctBtn() + '</span></div>'
    + seg + (L.length ? '<div class="' + (grid ? 'grid' : 'list') + '">' + L.map(t => '<button class="' + (grid ? 'cell' : 'row') + '" data-open="' + esc(t.release) + '" data-mine="1"><span class="cov" style="background-image:url(\\'' + coverUrl(t.release) + '\\')"></span><span><b>' + esc(t.title) + SEAL + '</b><small>' + esc(t.artist) + '</small></span></button>').join('') + '</div>'
      : '<div class="empty"><p>No albums yet.</p><button class="btn ghost" data-go="store">Open the Store</button></div>');
  $('#lay').onclick = () => { st.layout = grid ? 'list' : 'grid'; localStorage.setItem('layout', st.layout); render(); };
}
/* cloud library: the desktop app syncs it; this page reads it, adds songs and makes new projects */
async function loadCloud() { const [lib, info] = await Promise.all([api('/v1/cloud/library'), api('/v1/cloud')]); st.cloud = lib.empty ? { app: 'Compass', v: 1, cols: [], tracks: [], cd: {} } : lib; st.cinfo = info; st.clinks = st.clinks || {}; }
const isProj = c => !c.mine && c.type !== 'folder' && !c.archived && !c.cdOnly;
const tkey = t => (t.ver && (t.versions || []).some(v => v.id === t.ver)) ? t.ver : t.id;
async function links(keys) { const need = keys.filter(k => k && !st.clinks[k]); if (need.length) { const r = await api('/v1/cloud/links', { keys: need }); Object.assign(st.clinks, r.links); } return st.clinks; }
function projCov(c) { const k = c.cover ? 'art:' + c.cover : null; return k && st.clinks[k] ? "background-image:url('" + st.clinks[k] + "')" : 'background:linear-gradient(135deg,hsl(' + ((c.h1 || 200) % 360) + ' 45% 35%),hsl(' + ((c.h2 || 260) % 360) + ' 45% 22%))'; }
function renderProjects(seg) {
  if (!st.cloud) { V.innerHTML = '<div class="top"><h1>Library</h1>' + acctBtn() + '</div>' + seg + '<div class="empty">Loading…</div>'; loadCloud().then(() => links(st.cloud.cols.filter(isProj).map(c => c.cover && 'art:' + c.cover))).then(render).catch(e => { V.innerHTML = '<div class="top"><h1>Library</h1></div>' + seg + '<div class="empty">' + esc(e.message) + '</div>'; }); return; }
  const P = st.cloud.cols.filter(isProj), grid = st.layout === 'grid', i = st.cinfo || {};
  V.innerHTML = '<div class="top"><h1>Library</h1><span class="tr"><button class="ib" id="np" aria-label="New project"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>' + acctBtn() + '</span></div>' + seg
    + (P.length ? '<div class="' + (grid ? 'grid' : 'list') + '">' + P.map(c => '<button class="' + (grid ? 'cell' : 'row') + '" data-proj="' + esc(c.id) + '"><span class="cov" style="' + projCov(c) + '">' + (c.inCloud === false ? '<i class="dlb" title="On your computer, not in the cloud yet"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v10M7.5 10.5 12 15l4.5-4.5M6 19h12"/></svg></i>' : '') + '</span><span><b>' + esc(c.name) + '</b><small>' + (c.tracks || []).length + ((c.tracks || []).length === 1 ? ' song' : ' songs') + '</small></span></button>').join('') + '</div>'
      : '<div class="empty"><p><b>No projects yet</b></p><p>Make one here, or turn on the cloud library in the Compass desktop app.</p></div>')
    + (i.limit ? '<p class="faint" style="text-align:center;color:var(--ink3);font-size:12.5px;margin-top:22px">' + (i.bytes / 1024 ** 3).toFixed(2) + ' GB of ' + (i.limit / 1024 ** 3).toFixed(0) + ' GB' + (i.trialEnds ? ' · free week ends ' + new Date(i.trialEnds).toLocaleDateString() : '') + '</p>' : '');
  $('#np').onclick = newProject;
}
function renderProject(id) {
  const c = st.cloud.cols.find(x => x.id === id); if (!c) { st.proj = null; return render(); } const T = (c.tracks || []).map(tid => st.cloud.tracks.find(t => t.id === tid)).filter(Boolean);
  st.have = st.have || {}; const known = T.every(t => tkey(t) in st.have);
  if (!known || (st.haveAt || 0) < Date.now() - 5000) { const ks = T.map(tkey); api('/v1/cloud/have', { keys: ks }).then(r => { const h = new Set(r.have || []); ks.forEach(k => { st.have[k] = h.has(k); }); st.haveAt = Date.now(); if (st.proj === id) renderProject(id); }).catch(() => {}); }
  const ready = t => st.have[tkey(t)] !== false, missing = T.filter(t => !ready(t)).length, off = c.inCloud === false; st.asked = st.asked || {};
  clearTimeout(st.haveT); if (missing) st.haveT = setTimeout(() => { if (st.proj === id) { st.haveAt = 0; renderProject(id); } }, 5000); // still uploading from a computer: look again

  V.innerHTML = '<button class="back" id="bk">‹ Library</button><div class="alb"><span class="cov" style="' + projCov(c) + '"></span><h2>' + esc(c.name) + '</h2><p>' + T.length + (T.length === 1 ? ' song' : ' songs') + (missing ? ' · <span class="upl">' + (off ? (st.asked[id] ? 'waiting for your computer' : missing + ' on your computer only') : missing + ' still uploading') + '</span>' : '') + '</p><div class="acts">' + (off && missing ? '<button class="btn ghost dlbtn" id="dl"><i class="dlb"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v10M7.5 10.5 12 15l4.5-4.5M6 19h12"/></svg></i>' + (st.asked[id] ? 'Requested' : 'Download') + '</button>' : '') + (T.length > missing ? '<button class="btn" id="pl">Play</button>' : '') + '<button class="btn ghost" id="up">Add songs</button></div>'
    + '<ol class="songs">' + T.map((t, i) => '<li class="' + (Q.rel === 'p:' + id && Q.list[Q.i] && Q.list[Q.i].k === tkey(t) ? 'on' : '') + (ready(t) ? '' : ' wait') + '"><button data-ps="' + i + '" ' + (ready(t) ? '' : 'disabled') + '><span>' + (i + 1) + '</span><b>' + esc(t.title) + '</b>' + (ready(t) ? '' : '<small class="upl">' + (off ? 'Not uploaded' : 'Uploading…') + '</small>') + '</button></li>').join('') + '</ol><input type="file" id="upf" accept="audio/*" multiple hidden></div>';
  $('#bk').onclick = () => { st.proj = null; render(); };
  const play = async i => { const R = T.filter(ready), ks = R.map(tkey); await links(ks); Q = { rel: 'p:' + id, t: { title: c.name, artist: '', release: 'p:' + id }, list: R.map(t => ({ n: t.title, k: tkey(t), url: st.clinks[tkey(t)] })), i: -1 }; playAt(Math.max(0, R.indexOf(T[i]))); }; // only songs that are in the cloud yet
  if ($('#pl')) $('#pl').onclick = () => play(Math.max(0, T.findIndex(ready))); if (T.length) { V.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => play(+b.dataset.ps)); }
  $('#up').onclick = () => $('#upf').click(); $('#upf').onchange = e => upload(c.id, [...e.target.files]);
  if ($('#dl')) $('#dl').onclick = async () => { // the songs are only on a computer: ask it to upload them on its next sync
    try { const u = auth.currentUser, h = { Authorization: 'Bearer ' + await u.getIdToken(), 'Content-Type': 'application/json' };
      const q = await (await fetch('/v1/cloud/requests', { headers: h })).json(); const list = (q.requests || []).filter(x => x.id !== id); list.push({ id, at: Date.now() });
      const r = await fetch('/v1/cloud/requests', { method: 'PUT', headers: h, body: JSON.stringify(list) }); if (!r.ok) throw new Error('Error ' + r.status);
      st.asked[id] = true; toast('Asked your computer to upload ' + c.name + '. It plays here once it is in the cloud.'); renderProject(id); }
    catch (e) { report('download-ask', e); toast("Couldn't ask: " + (e.message || e)); } };
}
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
async function saveCloud() { await fetch('/v1/cloud/library', { method: 'PUT', headers: { Authorization: 'Bearer ' + await auth.currentUser.getIdToken(), 'Content-Type': 'application/json' }, body: JSON.stringify({ ...st.cloud, at: Date.now() }) }).then(r => { if (!r.ok) return r.json().then(j => { throw new Error(j.error || 'Save failed'); }); }); }
async function newProject() { const name = (prompt('Name your project') || '').trim(); if (!name) return; try { await loadCloud(); const h = Math.floor(Math.random() * 360);
  st.cloud.cols.push({ id: rid(), name, type: 'album', artists: [], tracks: [], covers: [], cover: null, tags: [], desc: '', created: Date.now(), h1: h, h2: (h + 50) % 360, vis: 'private' }); await saveCloud(); toast('Made ' + name); render(); } catch (e) { toast(e.message); } }
async function upload(cid, files) {
  files = files.filter(f => /^audio\\//.test(f.type) || /\\.(wav|mp3|flac|m4a|aac|ogg|aiff?)$/i.test(f.name)); if (!files.length) return toast('Choose audio files');
  try { await loadCloud(); const c = st.cloud.cols.find(x => x.id === cid); let n = 0;
    for (const f of files) { toast('Uploading ' + (++n) + ' of ' + files.length + '…'); const id = 'w' + rid(), r = await fetch('/v1/cloud/file/' + id, { method: 'PUT', headers: { Authorization: 'Bearer ' + await auth.currentUser.getIdToken(), 'Content-Type': f.type || 'audio/mpeg' }, body: f });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Upload failed'); }
      const dur = await new Promise(res => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(0); a.src = URL.createObjectURL(f); setTimeout(() => res(0), 6000); });
      st.cloud.tracks.push({ id, title: f.name.replace(/\\.[^.]+$/, '').replace(/^\\d+\\s*[-.]?\\s*/, ''), artist: '', features: [], featInTitle: false, status: 'demo', bpm: 0, key: '', dur, h1: 200, h2: 260, tags: '', lyrics: '', added: Date.now(), file: true, versions: [], ver: id, ext: (f.name.split('.').pop() || 'mp3').toLowerCase() }); c.tracks.push(id); }
    await saveCloud(); st.cinfo = await api('/v1/cloud'); toast('Added ' + files.length + ' song' + (files.length > 1 ? 's' : '')); render(); } catch (e) { toast(e.message); } }
function renderStore() {
  if (!st.store) { V.innerHTML = '<div class="empty">Loading…</div>'; loadStore().then(render).catch(e => { V.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }); return; }
  V.innerHTML = '<div class="top"><h1>Store</h1>' + acctBtn() + '</div>' + (st.store.length ? '<div class="grid">' + st.store.map(r => '<button class="cell" data-open="' + esc(r.id) + '"><span class="cov" style="background-image:url(\\'' + coverUrl(r.id) + '\\')"></span><b>' + esc(r.title) + '</b><small>' + esc(r.artist) + ' · ' + (r.free ? 'Free' : '$' + (r.price / 100).toFixed(2)) + '</small></button>').join('') + '</div>' : '<div class="empty">Nothing in the Store yet.</div>');
}
function renderAlbum() {
  const id = st.open, own = (st.mine || []).find(t => t.release === id), rel = (st.store || []).find(r => r.id === id);
  const title = own ? own.title : rel ? rel.title : '', artist = own ? own.artist : rel ? rel.artist : '', songs = own ? own.files.filter(n => !isImg(n)) : rel ? (rel.songs || []) : [];
  V.innerHTML = '<button class="back" id="bk">‹ ' + (st.tab === 'store' ? 'Store' : 'Library') + '</button><div class="alb"><span class="cov" style="background-image:url(\\'' + coverUrl(id) + '\\')"></span><h2>' + esc(title) + '</h2><p>' + esc(artist) + '</p>'
    + (own ? '<p style="color:var(--ok)">' + SEAL + ' Verified' + (own.no ? ' · #' + own.no + ' of ' + (own.size || '∞') : '') + '</p>' : '')
    + '<div class="acts">' + (own ? '<button class="btn" id="pl">Play</button><button class="btn ghost" id="cdv">View CD</button>' : rel && rel.free ? '<button class="btn" id="get">' + (auth.currentUser ? 'Get · Free' : 'Sign in to get it') + '</button>' : rel ? '<button class="btn ghost" disabled>$' + (rel.price / 100).toFixed(2) + ' · coming soon</button>' : '') + '</div>'
    + '<ol class="songs">' + songs.map((n, i) => '<li class="' + (Q.rel === id && Q.i === i ? 'on' : '') + '"><button data-song="' + i + '"' + (own ? '' : ' disabled') + '><span>' + (i + 1) + '</span><b>' + esc(song(n)) + '</b></button></li>').join('') + '</ol></div>';
  $('#bk').onclick = () => { st.open = null; render(); };
  if (own) { $('#pl').onclick = () => playAlbum(own, 0); $('#cdv').onclick = () => openCD(own); V.querySelectorAll('[data-song]').forEach(b => b.onclick = () => playAlbum(own, +b.dataset.song)); }
  const g = $('#get'); if (g) g.onclick = async () => { if (!auth.currentUser) return signIn(); g.disabled = true; try { await api('/v1/claim', { release: id }); st.mine = null; await loadMine(); toast('Added to your Library'); render(); } catch (e) { g.disabled = false; toast(e.message); } };
}
/* playback: signed links from the server, good for a few hours */
async function playAlbum(t, i) {
  if (Q.rel !== t.release) { const r = await api('/v1/stream', { release: t.release }); Q = { rel: t.release, t, list: t.files.filter(n => !isImg(n)).map(n => ({ n, url: r.urls[n] })), i: -1 }; }
  playAt(i);
}
function playAt(i) { if (i < 0 || i >= Q.list.length) return; Q.i = i; A.src = Q.list[i].url; A.play().catch(() => {}); mini(); if (st.open) renderAlbum();
  if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: song(Q.list[i].n), artist: Q.t.artist, album: Q.t.title, artwork: [{ src: location.origin + coverUrl(Q.rel), sizes: '512x512' }] }); navigator.mediaSession.setActionHandler('nexttrack', () => playAt(Q.i + 1)); navigator.mediaSession.setActionHandler('previoustrack', () => playAt(Q.i - 1)); } }
function mini() { const m = $('#mini'); if (Q.i < 0) return (m.hidden = true); m.hidden = false; m.innerHTML = '<span class="cov" style="background-image:url(\\'' + coverUrl(Q.rel) + '\\')"></span><button id="mt" style="text-align:left;min-width:0"><b>' + esc(song(Q.list[Q.i].n)) + '</b><small>' + esc(Q.t.artist) + '</small></button><button class="ib" id="mp" aria-label="Play or pause">' + (A.paused ? '▶' : '❚❚') + '</button><button class="ib" id="mn" aria-label="Next song">⏭</button><i id="mbar"></i>';
  $('#mp').onclick = () => A.paused ? A.play() : A.pause(); $('#mn').onclick = () => playAt(Q.i + 1); $('#mt').onclick = () => { st.open = Q.rel; st.tab = 'library'; render(); }; }
function cdSync() { const pp = $('#cdpp'); if (!pp) return; const on = cdT && Q.rel === cdT.release && Q.i >= 0; pp.textContent = on && !A.paused ? '❚❚' : '▶'; const sk = $('#cdseek'); if (sk && document.activeElement !== sk) sk.value = on && A.duration ? A.currentTime / A.duration * 1000 : 0; $('#cdt0').textContent = on ? fmt(A.currentTime) : '0:00'; $('#cdt1').textContent = on && A.duration ? fmt(A.duration) : '0:00'; }
A.onplay = A.onpause = () => { mini(); cdSync(); }; A.onended = () => playAt(Q.i + 1); A.ontimeupdate = () => { const b = $('#mbar'); if (b && A.duration) b.style.width = (A.currentTime / A.duration * 100) + '%'; const c = $('#cdcap'); if (c) c.innerHTML = cap(); cdSync(); };
/* CD viewer: a jewel case you turn with your finger */
const fmt = s => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function capTop() { const t = cdT; return t ? '<span>' + esc(t.title) + '</span><span>' + esc(t.artist) + '</span>' : ''; }
function cap() { const t = cdT; if (!t) return ''; const on = Q.rel === t.release && Q.i >= 0; return on ? '<span>' + esc(song(Q.list[Q.i].n)) + '</span><span>' + fmt(A.currentTime) + '-' + fmt(A.duration) + '</span>' : ''; }
let cdT = null;
function openCD(t) { cdT = t; const c = $('#cd'), u = coverUrl(t.release); c.hidden = false;
  c.innerHTML = '<button class="x" aria-label="Close">✕</button><div class="cap cap-top">' + capTop() + '</div><div class="case"><div class="o" id="co"><div class="f front"><span class="art" style="background-image:url(\\'' + u + '\\')"></span><i class="hinge"></i><i class="gloss"></i></div><div class="f cback" id="cdback" style="background-image:url(\\'' + u + '\\')"><div class="bk"><b>' + esc(t.title) + '</b><ol>' + (t.files || []).filter(n => !isImg(n)).map(n => '<li>' + esc(song(n)) + '</li>').join('') + '</ol><small>' + esc(t.artist) + '</small></div></div></div></div><div class="cap" id="cdcap">' + cap() + '</div><div class="cdc"><input type="range" id="cdseek" min="0" max="1000" value="0" aria-label="Position in the song"><div class="cdt"><span id="cdt0">0:00</span><span id="cdt1">0:00</span></div><div class="cdb"><button aria-label="Previous song" id="cdprev">⏮</button><button aria-label="Play or pause" id="cdpp" class="pp">▶</button><button aria-label="Next song" id="cdnext">⏭</button></div></div>';
  { const im = new Image(); im.onload = () => { const b = $('#cdback'); if (b) { b.style.backgroundImage = "url('" + im.src + "')"; b.classList.add('kit'); } }; im.src = '/v1/store/' + encodeURIComponent(t.release) + '/cd/tray'; } // the album's real CD back, when its release has one
  $('#cdprev').onclick = () => (A.currentTime > 3 ? (A.currentTime = 0) : playAt(Q.i - 1)); $('#cdnext').onclick = () => playAt(Q.i + 1);
  $('#cdpp').onclick = () => { if (Q.rel !== t.release || Q.i < 0) return playAlbum(t, 0); A.paused ? A.play() : A.pause(); };
  const sk = $('#cdseek'); sk.oninput = () => { if (A.duration) A.currentTime = sk.value / 1000 * A.duration; }; cdSync();
  const size = () => { const w = Math.round(Math.min(innerWidth * .74, 340, innerHeight * .4)), cs = c.querySelector('.case'); if (cs) { cs.style.setProperty('--w', w + 'px'); cs.style.setProperty('--h', Math.round(w * .88) + 'px'); cs.style.setProperty('--d', Math.round(w * .075) + 'px'); } }; size(); onresize = size; // plain pixels: some phone browsers drop 3D transforms built from min()
  let rx = -6, ry = -22, sx, sy, dragging = false, spin = true; const o = $('#co'), set = () => { o.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)'; }; set();
  const tick = () => { if (c.hidden) return; if (spin && !dragging) { ry += .25; set(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  c.onpointerdown = e => { if (e.target.closest('.x')) return; dragging = true; spin = false; sx = e.clientX; sy = e.clientY; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!dragging) return; ry += (e.clientX - sx) * .5; rx = Math.max(-40, Math.min(40, rx - (e.clientY - sy) * .4)); sx = e.clientX; sy = e.clientY; set(); };
  c.onpointerup = () => { dragging = false; }; c.querySelector('.x').onclick = () => { c.hidden = true; c.innerHTML = ''; cdT = null; }; }

// popup sign-in: redirect sign-in breaks on phone browsers that block other sites' storage (Firebase's login page lives on another domain)
function signIn() { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); auth.signInWithPopup(p).catch(e => { if (/popup-blocked|operation-not-supported/.test(e.code || '')) return auth.signInWithRedirect(p); if (!/popup-closed|cancelled-popup/.test(e.code || '')) toast(e.message); }); }
auth.getRedirectResult().catch(e => toast(e.message));
document.addEventListener('click', e => { if (e.target.closest('[data-acct]')) { st.acct = true; st.open = null; st.proj = null; render(); V.scrollTop = 0; return; } const lb = e.target.closest('[data-lib]'); if (lb) { st.lib = lb.dataset.lib; localStorage.setItem('lib', st.lib); render(); return; } const g = e.target.closest('[data-go]'); if (g) { st.tab = g.dataset.go; st.open = null; st.proj = null; st.acct = false; render(); return; } const pj = e.target.closest('[data-proj]'); if (pj) { st.proj = pj.dataset.proj; render(); V.scrollTop = 0; return; } const o = e.target.closest('[data-open]'); if (o) { st.open = o.dataset.open; if (!st.store && !o.dataset.mine) loadStore().then(render); render(); V.scrollTop = 0; } });
auth.onAuthStateChanged(u => { st.mine = null; st.cloud = null; st.prof = null; render(); if (u) loadProfile().then(p => { const k = 'compass.askedName.' + u.uid; let asked = false; try { asked = !!localStorage.getItem(k); } catch (e) { } if (!p.username && !st.profErr && !asked) { try { localStorage.setItem(k, '1'); } catch (e) { } st.acct = true; render(); } }); });
</script></body></html>`;
