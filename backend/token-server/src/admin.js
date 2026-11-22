// The Compass release site (/admin): sign in with Google, create releases, upload songs and covers, make card codes.
export const adminPage = cfg => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Compass Releases</title>
<style>
:root { --bg: #0b0b0c; --panel: #151517; --panel2: #1d1d20; --line: #2a2a2e; --ink: #f4f4f2; --ink2: #b9b9bd; --ink3: #85858b; --ok: #3ccf7a; --bad: #ff6b6b; }
* { box-sizing: border-box; } body { margin: 0; background: var(--bg); color: var(--ink); font: 14px/1.5 Arial, sans-serif; }
main { max-width: 980px; margin: 0 auto; padding: 28px 16px 60px; } h1 { font-size: 28px; margin: 0; } h2 { font-size: 17px; margin: 0 0 12px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 22px; } .faint { color: var(--ink3); } .small { font-size: 12.5px; }
button, .btn { font: inherit; font-weight: 700; border: 1px solid var(--line); background: var(--panel2); color: var(--ink); border-radius: 10px; padding: 8px 14px; cursor: pointer; } button.primary { background: var(--ink); color: #0b0b0c; border-color: var(--ink); } button:disabled { opacity: .5; cursor: default; }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 18px; margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
.rel { display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 12px; background: var(--panel2); border: 1px solid var(--line); cursor: pointer; } .rel.on { border-color: var(--ink); }
.rel img, .rel .ph { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 8px; background: #26262a; } .rel b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 700; color: var(--ink2); text-transform: uppercase; letter-spacing: .04em; }
input, textarea { font: inherit; color: var(--ink); background: var(--panel2); border: 1px solid var(--line); border-radius: 10px; padding: 9px 11px; text-transform: none; letter-spacing: 0; font-weight: 400; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } .row3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; } .check { flex-direction: row; align-items: center; gap: 8px; text-transform: none; font-size: 14px; color: var(--ink); }
.drop { border: 2px dashed var(--line); border-radius: 14px; padding: 22px; text-align: center; color: var(--ink2); } .drop.over { border-color: var(--ink); color: var(--ink); }
.files { list-style: none; margin: 10px 0 0; padding: 0; } .files li { display: flex; justify-content: space-between; align-items: center; padding: 6px 4px; border-bottom: 1px solid var(--line); } .files li button { padding: 3px 9px; font-size: 12px; }
.msg { min-height: 20px; margin-top: 8px; } .msg.ok { color: var(--ok); } .msg.bad { color: var(--bad); }
pre { background: var(--panel2); border-radius: 10px; padding: 12px; max-height: 260px; overflow: auto; font-size: 13px; } [hidden] { display: none !important; }
@media (max-width: 640px) { .row, .row3 { grid-template-columns: 1fr; } }
</style></head><body><main>
<header><div><h1>Compass Releases</h1><div class="faint small">Albums made here are verified in Compass.</div></div><div id="who"></div></header>
<section class="card" id="signin"><h2>Sign in</h2><p class="faint">Use the Google account Compass knows as an admin.</p><button class="primary" id="go">Sign in with Google</button><div class="msg bad" id="smsg"></div></section>
<div id="app" hidden>
  <section class="card"><header style="margin:0 0 12px"><h2 style="margin:0">Releases</h2><button id="new">New release</button></header><div class="grid" id="rels"></div></section>
  <section class="card" id="edit" hidden><h2 id="etitle">New release</h2>
    <div class="row"><label>Release ID (a-z, 0-9, -)<input id="f-id" placeholder="artist-album"></label><label>Title<input id="f-title"></label></div>
    <div class="row3" style="margin-top:12px"><label>Artist<input id="f-artist"></label><label>Price (USD)<input id="f-price" type="number" min="0" step="0.01" value="0"></label><label>Copies (empty = unlimited)<input id="f-size" type="number" min="1" step="1"></label></div>
    <label style="margin-top:12px">Description<textarea id="f-desc" rows="3"></textarea></label>
    <div style="display:flex;gap:18px;margin-top:12px"><label class="check"><input type="checkbox" id="f-free"> Free to claim</label><label class="check"><input type="checkbox" id="f-listed"> Show in the Store</label></div>
    <div style="margin-top:14px;display:flex;gap:10px;align-items:center"><button class="primary" id="save">Save release</button><span class="faint small" id="minted"></span></div><div class="msg" id="emsg"></div>
    <div id="filesbox" hidden><h2 style="margin-top:18px">Songs and cover</h2><div class="drop" id="drop">Drop songs (WAV, MP3, FLAC) and a cover image here, or <button id="pick">choose files</button><input type="file" id="fileinput" multiple hidden></div>
      <p class="faint small">Songs play in file-name order, so start names with 01, 02… A cover image is saved as the album cover.</p><ul class="files" id="files"></ul><div class="msg" id="umsg"></div></div>
    <div id="codesbox" hidden><h2 style="margin-top:18px">Card codes</h2><div class="row3"><label>How many<input id="c-n" type="number" min="1" max="1000" value="25"></label><label>Batch name<input id="c-batch" placeholder="Meet and greet, May 2027"></label><label>&nbsp;<button id="mk">Make codes</button></label></div>
      <p class="faint small">Each code unlocks one verified copy, once. They're shown only now, so download them.</p><pre id="codes" hidden></pre><button id="dl" hidden>Download as CSV</button></div>
  </section>
</div>
</main>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script>
firebase.initializeApp(${JSON.stringify(cfg)});
const $ = s => document.querySelector(s), auth = firebase.auth(); let cur = null, rels = [], lastCodes = [];
const api = async (path, opt = {}) => { const t = await auth.currentUser.getIdToken(); const r = await fetch(path, { ...opt, headers: { Authorization: 'Bearer ' + t, ...(opt.body && !(opt.body instanceof Blob) && !(opt.body instanceof File) ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) } }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; };
const msg = (id, t, ok) => { const e = $(id); e.textContent = t || ''; e.className = 'msg ' + (ok ? 'ok' : t ? 'bad' : ''); };
$('#go').onclick = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e => msg('#smsg', e.message));
auth.onAuthStateChanged(async u => { if (!u) { $('#signin').hidden = false; $('#app').hidden = true; $('#who').innerHTML = ''; return; }
  $('#who').innerHTML = '<span class="faint small">' + u.email + '</span> <button id="out">Sign out</button>'; $('#out').onclick = () => auth.signOut();
  try { await load(); $('#signin').hidden = true; $('#app').hidden = false; } catch (e) { msg('#smsg', e.message === 'Admins only' ? 'This account is not a Compass admin.' : e.message); } });
async function load() { rels = (await api('/v1/admin/releases')).releases; $('#rels').innerHTML = rels.map(r => '<div class="rel' + (cur && cur.id === r.id ? ' on' : '') + '" data-id="' + r.id + '">' + (r.cover ? '<img src="/v1/store/' + r.id + '/cover?v=' + (r.updated || 0) + '" alt="">' : '<div class="ph"></div>') + '<b>' + esc(r.title) + '</b><span class="faint small">' + esc(r.artist) + ' · ' + (r.free ? 'Free' : '$' + (r.price / 100).toFixed(2)) + (r.listed ? '' : ' · hidden') + '</span><span class="faint small">' + r.minted + (r.size ? ' of ' + r.size : '') + ' owned</span></div>').join('') || '<p class="faint">No releases yet.</p>';
  document.querySelectorAll('.rel').forEach(el => el.onclick = () => openRel(rels.find(r => r.id === el.dataset.id))); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function openRel(r) { cur = r || null; $('#edit').hidden = false; $('#etitle').textContent = r ? r.title : 'New release'; $('#f-id').value = r ? r.id : ''; $('#f-id').disabled = !!r;
  $('#f-title').value = r ? r.title : ''; $('#f-artist').value = r ? r.artist : ''; $('#f-price').value = r ? (r.price / 100).toFixed(2) : '0'; $('#f-size').value = r && r.size ? r.size : ''; $('#f-desc').value = r ? r.description || '' : '';
  $('#f-free').checked = !!(r && r.free); $('#f-listed').checked = !!(r && r.listed); $('#minted').textContent = r ? r.minted + ' owned' : ''; $('#filesbox').hidden = $('#codesbox').hidden = !r; $('#codes').hidden = $('#dl').hidden = true; msg('#emsg'); msg('#umsg'); files(); load(); $('#edit').scrollIntoView({ behavior: 'smooth' }); }
function files() { if (!cur) return; const fs = [...(cur.cover ? [cur.cover] : []), ...cur.files]; $('#files').innerHTML = fs.map(f => '<li><span>' + esc(f) + (f === cur.cover ? ' <span class="faint small">(cover)</span>' : '') + '</span><button data-f="' + esc(f) + '">Remove</button></li>').join('') || '<li class="faint">No files yet.</li>';
  document.querySelectorAll('#files button').forEach(b => b.onclick = async () => { await api('/v1/admin/file/' + cur.id + '/' + encodeURIComponent(b.dataset.f), { method: 'DELETE' }); await refreshCur(); }); }
async function refreshCur() { await load(); cur = rels.find(r => r.id === cur.id); files(); }
$('#new').onclick = () => openRel(null);
$('#save').onclick = async () => { const b = { id: $('#f-id').value.trim(), title: $('#f-title').value.trim(), artist: $('#f-artist').value.trim(), price: Math.round(+$('#f-price').value * 100) || 0, size: $('#f-size').value ? +$('#f-size').value : null, description: $('#f-desc').value.trim(), free: $('#f-free').checked, listed: $('#f-listed').checked };
  try { await api('/v1/admin/release', { method: 'POST', body: JSON.stringify(b) }); msg('#emsg', 'Saved', true); await load(); openRel(rels.find(r => r.id === b.id)); } catch (e) { msg('#emsg', e.message); } };
async function upload(list) { for (const [i, f] of [...list].entries()) { msg('#umsg', 'Uploading ' + (i + 1) + ' of ' + list.length + ': ' + f.name + '…', true);
    try { await api('/v1/admin/upload/' + cur.id + '/' + encodeURIComponent(/^image\\//.test(f.type) ? 'cover.' + (f.name.split('.').pop() || 'jpg') : f.name), { method: 'PUT', body: f, headers: { 'Content-Type': f.type || 'application/octet-stream' } }); } catch (e) { msg('#umsg', f.name + ': ' + e.message); return; } }
  msg('#umsg', 'Uploaded ' + list.length + ' file' + (list.length > 1 ? 's' : ''), true); await refreshCur(); }
const drop = $('#drop'); drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); upload(e.dataTransfer.files); };
$('#pick').onclick = () => $('#fileinput').click(); $('#fileinput').onchange = e => { upload(e.target.files); e.target.value = ''; };
$('#mk').onclick = async () => { try { const r = await api('/v1/admin/codes', { method: 'POST', body: JSON.stringify({ release: cur.id, count: +$('#c-n').value, batch: $('#c-batch').value }) }); lastCodes = r.codes; $('#codes').textContent = r.codes.join('\\n'); $('#codes').hidden = $('#dl').hidden = false; } catch (e) { alert(e.message); } };
$('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['code,release,batch\\n' + lastCodes.map(c => c + ',' + cur.id + ',"' + $('#c-batch').value.replace(/"/g, '') + '"').join('\\n')], { type: 'text/csv' })); a.download = cur.id + '-codes.csv'; a.click(); };
</script></body></html>`;
