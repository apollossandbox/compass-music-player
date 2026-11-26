// The Compass release site (/admin): sign in with Google, create releases, upload songs and covers, make card codes,
// set chart codes (UPC, ISRC) and see sales with the weekly report (bh-charts). Movie look: gunmetal panels, chrome buttons, silver main button.
import { checkUpc, checkIsrc, gtinOk, isrcDash, chartStatus, songsOf, jparse, AUDIO, PRICE_FLOOR } from './charts.js';
const SHARED = [gtinOk, checkUpc, checkIsrc, chartStatus].map(f => f.toString()).join('\n') + `\nconst isrcDash = ${isrcDash}, songsOf = ${songsOf}, jparse = ${jparse}, AUDIO = ${AUDIO}, PRICE_FLOOR = ${PRICE_FLOOR};`; // the same checks as the server
export const adminPage = cfg => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Compass Releases</title>
<style>
:root { --bg: #06080c; --panel: #0f131a; --panel2: #171d27; --line: #2a3240; --ink: #eef3fa; --ink2: #b7c2d3; --ink3: #95a1b4; --acc: #78bcff; --ok: #5fe39a; --bad: #ff8a8a; --warn: #ffcf6b; color-scheme: dark;
  --btn: linear-gradient(#2e3846, #1b222c 50%, #131820 51%, #1e2530); --btnb: #3d4a5e; --btnsh: inset 0 1px 0 rgba(255,255,255,.16), 0 1px 3px rgba(0,0,0,.55); --silver: linear-gradient(#ffffff, #d6dce4 48%, #b5bfcb 52%, #e6eaef); --onsilver: #0b0f17; --silverb: #7f8a99; }
@media (prefers-color-scheme: light) { :root { --bg: #d9dee5; --panel: #f4f6f9; --panel2: #e3e7ed; --line: #a8b2bf; --ink: #0b111b; --ink2: #2c3747; --ink3: #4a5668; --acc: #0d5bb8; --ok: #11743a; --bad: #b3261e; --warn: #7a4f00; color-scheme: light;
  --btn: linear-gradient(#fdfdfe, #e4e8ed 50%, #d3d9e0 51%, #eef1f4); --btnb: #9aa5b4; --btnsh: inset 0 1px 0 #fff, 0 1px 2px rgba(0,0,0,.2); --silver: linear-gradient(#ffffff, #c2cad5 48%, #98a4b4 52%, #cfd6df); --onsilver: #0b111b; --silverb: #566173; } }
* { box-sizing: border-box; } body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 Arial, Helvetica, sans-serif; }
main { max-width: 980px; margin: 0 auto; padding: 28px 16px 60px; } h1 { font-size: 28px; margin: 0; } h2 { font-size: 17px; margin: 0 0 12px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 22px; } .faint { color: var(--ink3); } .small { font-size: 14px; }
button, .btn { font: inherit; font-weight: 700; border: 1px solid var(--btnb); background: var(--btn); box-shadow: var(--btnsh); color: var(--ink); border-radius: 10px; padding: 8px 15px; cursor: pointer; }
button.primary { background: var(--silver); color: var(--onsilver); border-color: var(--silverb); } button:active:not(:disabled) { transform: translateY(1px); box-shadow: inset 0 2px 4px rgba(0,0,0,.4); } button:disabled { opacity: .5; cursor: default; }
:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
.badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 13px; font-weight: 700; border: 1px solid var(--line); color: var(--ink2); background: var(--panel); } .badge.ok { color: var(--ok); border-color: currentColor; } .badge.bad { color: var(--bad); border-color: currentColor; } .badge.warn { color: var(--warn); border-color: currentColor; }
.warn { color: var(--warn); font-weight: 700; margin: 8px 0 0; } .field-msg { font-size: 14px; margin-top: 2px; text-transform: none; letter-spacing: 0; font-weight: 400; } .field-msg.ok { color: var(--ok); } .field-msg.bad { color: var(--bad); font-weight: 700; } input.bad { border-color: var(--bad); }
.ready { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; background: var(--panel2); font-size: 15px; } .ready ul { margin: 6px 0 0; padding-left: 20px; color: var(--ink2); }
.isrc { display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: 4px 12px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line); } .isrc > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .isrc .field-msg { grid-column: 1 / -1; }
.note { border-left: 4px solid var(--acc); background: var(--panel2); border-radius: 8px; padding: 10px 14px; margin: 0 0 14px; } .note.off { border-left-color: var(--warn); } .note code { font-size: 14px; color: var(--ink); }
.totals { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0; } .totals div { background: var(--panel2); border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px; min-width: 130px; } .totals b { display: block; font-size: 22px; } .totals span { color: var(--ink2); font-size: 14px; }
@media (max-width: 640px) { .isrc { grid-template-columns: 1fr; } }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 18px; margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
.rel { display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 12px; background: var(--panel2); border: 1px solid var(--line); cursor: pointer; } .rel.on { border-color: var(--ink); }
.rel img, .rel .ph { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 8px; background: var(--panel); } .rel b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 700; color: var(--ink2); text-transform: uppercase; letter-spacing: .04em; }
input, textarea { font: inherit; color: var(--ink); background: var(--panel2); border: 1px solid var(--line); border-radius: 10px; padding: 9px 11px; text-transform: none; letter-spacing: 0; font-weight: 400; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } .row3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; } .check { flex-direction: row; align-items: center; gap: 8px; text-transform: none; font-size: 16px; color: var(--ink); }
.drop { border: 2px dashed var(--line); border-radius: 14px; padding: 22px; text-align: center; color: var(--ink2); } .drop.over { border-color: var(--ink); color: var(--ink); }
.files { list-style: none; margin: 10px 0 0; padding: 0; } .files li { display: flex; justify-content: space-between; align-items: center; padding: 6px 4px; border-bottom: 1px solid var(--line); } .files li button { padding: 3px 9px; font-size: 12px; }
.acc-tbl { max-height: 460px; overflow: auto; border: 1px solid var(--line, #2a3240); border-radius: 12px; } .acc-tbl table { width: 100%; border-collapse: collapse; font-size: 15px; } .acc-tbl th { position: sticky; top: 0; background: var(--panel, #0f131a); text-align: left; padding: 10px 12px; font-size: 13px; color: var(--ink2, #b7c2d3); } .acc-tbl td { padding: 10px 12px; border-top: 1px solid var(--line, #2a3240); } .acc-tbl tbody tr { cursor: pointer; } .acc-tbl tbody tr:hover { background: rgba(120,188,255,.1); } .acc-tbl td small { display: block; color: var(--ink2, #b7c2d3); font-size: 12.5px; }
.acct-h { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; margin-bottom: 6px; } .acct-h b { font-size: 18px; } code { font-size: 12px; color: var(--ink2); user-select: all; }
.sub { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); } .sub h3 { font-size: 14px; margin: 0 0 8px; } .inline { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; } .inline input, .inline select { flex: 1 1 150px; min-width: 0; }
select { font: inherit; color: var(--ink); background: var(--panel2); border: 1px solid var(--line); border-radius: 10px; padding: 9px 11px; }
.tok { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 7px 4px; border-bottom: 1px solid var(--line); } .tok button { padding: 3px 9px; font-size: 12px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 12px; } .chip { display: inline-flex; align-items: center; gap: 4px; padding: 4px 4px 4px 10px; border-radius: 999px; background: var(--panel2); border: 1px solid var(--line); font-weight: 700; font-size: 13px; } .chip button { border: 0; background: none; padding: 0 6px; color: var(--ink3); font-size: 15px; line-height: 1; } .chip button:hover { color: var(--bad); }
.sf { display: grid; grid-template-columns: minmax(0, 1fr) 270px; gap: 16px; } @media (max-width: 860px) { .sf { grid-template-columns: 1fr; } }
.sf-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; } .sf-bar select { padding: 6px 9px; } .grow { flex: 1; }
.sf-scale { position: relative; overflow: hidden; border-radius: 12px; border: 1px solid var(--line); background: #0b0b0c; } .sf-scale.over { outline: 2px dashed var(--ink); }
.sf-page { position: absolute; left: 0; top: 0; transform-origin: 0 0; padding: 28px 32px 30px; font: 14px/1.5 Arial, sans-serif; color: #f4f4f2; }
.sf-page h1 { margin: 0; font-size: 28px; } .pv-psub { margin: 2px 0 0; color: #85858b; }
.pv-hero { position: relative; height: 240px; border-radius: 16px; overflow: hidden; margin: 6px 0 0; display: flex; align-items: flex-end; background: #26262a center/cover; } .pv-shade { position: absolute; inset: 0; }
.pv-txt { position: relative; z-index: 1; padding: 22px; color: #fff; } .pv-hero.center { justify-content: center; text-align: center; } .pv-hero.dark .pv-txt { color: #111; }
.pv-txt small { text-transform: uppercase; letter-spacing: .1em; font-weight: 700; opacity: .8; font-size: 12px; } .pv-txt h2 { font-size: 32px; margin: 4px 0; } .pv-txt p { margin: 0 0 12px; opacity: .85; }
.pv-btn { display: inline-block; padding: 9px 16px; border-radius: 999px; background: #f4f4f2; color: #0b0b0c; font-weight: 700; font-size: 13px; } .pv-hero.dark .pv-btn { background: #111; color: #fff; }
.pv-safe { position: absolute; z-index: 2; left: 50%; top: 50%; transform: translate(-50%, -50%); border: 2px dashed #3ccf7a; pointer-events: none; }
.sf-spec { font-size: 13px; color: var(--ink2); } .sf-spec h3 { margin: 0 0 6px; color: var(--ink); font-size: 14px; } .sf-spec ul { margin: 0 0 10px; padding-left: 18px; } .sf-spec li { margin-bottom: 6px; } .sf-spec img { width: 100%; border-radius: 8px; border: 1px solid var(--line); margin-bottom: 8px; display: block; }
.msg { min-height: 20px; margin-top: 8px; } .msg.ok { color: var(--ok); } .msg.bad { color: var(--bad); }
pre { background: var(--panel2); border-radius: 10px; padding: 12px; max-height: 260px; overflow: auto; font-size: 13px; } [hidden] { display: none !important; }
@media (max-width: 640px) { .row, .row3 { grid-template-columns: 1fr; } }
</style></head><body><main>
<header><div><h1>Compass Releases</h1><div class="faint small">Albums made here are verified in Compass.</div></div><div id="who"></div></header>
<section class="card" id="signin"><h2>Sign in</h2><p class="faint">Use the Google account Compass knows as an admin.</p><button class="primary" id="go">Sign in with Google</button><div class="msg bad" id="smsg"></div></section>
<div id="app" hidden>
  <section class="card"><header style="margin:0 0 12px"><h2 style="margin:0">Releases</h2><button id="new">New release</button></header><div class="drop" id="zdrop" style="margin-bottom:14px">Drop a Compass .zip here (a project download or a "- disc" export) to make a release from it, or <button id="zpick">choose a zip</button><input type="file" id="zinput" accept=".zip" hidden></div><div class="msg" id="zmsg"></div><div class="grid" id="rels"></div></section>
  <section class="card" id="sales"><h2>Sales</h2><p class="faint small" style="margin-top:-6px">Paid checkout through Stripe. A sale counts for the charts in the Luminate tracking week (Friday 00:00 to Thursday 23:59, US Eastern) in which the buyer opens the album, if it was paid with a US billing address and not refunded. Free claims, card codes and gifts never count.</p>
    <div class="note" id="paystate"></div>
    <div class="inline"><select id="sl-rel" aria-label="Album"></select><select id="sl-week" aria-label="Tracking week"></select><button id="sl-load">Show sales</button><button class="primary" id="sl-report">Download weekly report</button></div>
    <div class="totals" id="sl-totals"></div><div class="faint small" id="sl-ex"></div>
    <div class="acc-tbl" style="margin-top:10px"><table><thead><tr><th>Bought (US Eastern)</th><th>Album</th><th>Price</th><th>Billing</th><th>Opened</th><th>Status</th></tr></thead><tbody id="sl-rows"></tbody></table></div><div class="msg" id="sl-msg"></div></section>
  <section class="card"><h2>Store front</h2><p class="faint small" style="margin-top:-6px">The top of the Music Store in the app. The preview below is drawn the way the app draws it. Leave a box empty to use the default.</p>
    <div class="sf">
      <div class="sf-left">
        <div class="sf-bar"><span class="faint small">Preview at</span><select id="sf-w"><option value="900">Small window (900 px)</option><option value="1300" selected>Typical window (1300 px)</option><option value="1650">Full HD, full screen (1650 px)</option></select><span class="grow"></span><button id="sf-pick">Choose banner image</button><button id="sf-rm" hidden>Remove image</button><input type="file" id="sf-file" accept="image/jpeg,image/png,image/webp" hidden></div>
        <div class="sf-scale" id="sf-scale"><div class="sf-page" id="sf-page"><h1 id="pv-ptitle"></h1><p class="pv-psub" id="pv-psub"></p><section class="pv-hero" id="pv-hero"><i class="pv-shade" id="pv-shade"></i><div class="pv-txt" id="pv-txt"><small id="pv-kick"></small><h2 id="pv-title"></h2><p id="pv-sub"></p><span class="pv-btn" id="pv-btn"></span></div><span class="pv-safe" id="pv-safe" hidden></span></section></div></div>
        <label class="check" style="margin-top:8px"><input type="checkbox" id="sf-guides"> Show the safe area on the preview</label>
        <div class="msg" id="smsg3"></div>
      </div>
      <div class="sf-spec"><h3>Banner image</h3>
        <ul><li><b>3000 × 600 px</b> (5 : 1). JPG, PNG or WebP, under 6 MB.</li><li>Keep faces, logos and text in the art inside the <b>middle 2200 × 440</b>. The left and right edges are cut off in narrow windows; the top and bottom in very wide ones.</li><li>The words sit <b>bottom-left</b> (or centered). Keep the bottom-left <b>1200 × 380</b> calm so they stay readable.</li><li>No image: the banner release's cover is used, cropped the same way.</li></ul>
        <img id="sf-tplimg" alt="Template: safe area, text zone and example text at their real size and place"><button id="sf-tpl">Download the template (3000 × 600)</button></div>
    </div>
    <div class="row" style="margin-top:14px"><label>Page title<input id="s-ptitle" placeholder="Music Store"></label><label>Page subtitle<input id="s-psub" placeholder="New releases from artists on Compass."></label></div>
    <div class="row" style="margin-top:12px"><label>Banner release (what the button opens)<select id="s-feat" style="font:inherit;color:var(--ink);background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:9px 11px"></select></label><label>Small label<input id="s-kicker" placeholder="New release"></label></div>
    <div class="row3" style="margin-top:12px"><label>Banner title<input id="s-title" placeholder="The release's title"></label><label>Banner line<input id="s-sub" placeholder="The artist"></label><label>Button<input id="s-btn" placeholder="View album"></label></div>
    <div class="row3" style="margin-top:12px"><label>Darkening <span class="faint" id="s-shadev"></span><input id="s-shade" type="range" min="0" max="100" value="75"></label><label>Words<select id="s-ink"><option value="light">White</option><option value="dark">Black</option></select></label><label>Place words<select id="s-align"><option value="left">Bottom left</option><option value="center">Bottom center</option></select></label></div>
    <div style="margin-top:12px"><button class="primary" id="s-save">Save Store front</button></div><div class="msg" id="smsg2"></div></section>
  <section class="card"><h2>Accounts</h2><p class="faint small" style="margin-top:-6px">Find someone to change their username, give or take back albums, and set their cloud plan. Their files stay private: this site never opens them.</p>
    <div class="inline"><input id="a-q" placeholder="@username, account ID or email" autocomplete="off"><button class="primary" id="a-find">Find</button><button id="a-all">All accounts</button></div><div class="msg" id="amsg"></div>
    <div id="a-list" hidden><div class="inline" style="margin:10px 0"><input id="a-filter" placeholder="Filter by name, username or email" autocomplete="off"><span class="faint small" id="a-count"></span></div><div class="acc-tbl"><table><thead><tr><th>Account</th><th>Email</th><th>Cloud plan</th><th>Used</th><th>Last sync</th></tr></thead><tbody id="a-rows"></tbody></table></div></div>
    <div id="a-view" hidden>
      <div class="acct-h"><b id="a-who"></b><span class="faint" id="a-mail"></span><code id="a-uid"></code></div><div class="faint small" id="a-roles"></div>
      <div class="sub"><h3>Username</h3><div class="inline"><input id="a-name" placeholder="new username" autocomplete="off"><button id="a-rename">Change username</button></div><div class="msg" id="a-nmsg"></div></div>
      <div class="sub"><h3>Albums</h3><div id="a-toks"></div><div class="inline" style="margin-top:10px"><select id="a-rel"></select><button id="a-give">Give album</button></div><div class="msg" id="a-tmsg"></div></div>
      <div class="sub"><h3>Cloud plan</h3><div class="faint small" id="a-plan-now"></div>
        <div class="row3" style="margin-top:10px"><label>Plan<select id="a-plan"><option value="trial">Free trial (5 GB, 1 week, starts over)</option><option value="supporter">Supporter (500 GB, always)</option><option value="custom">Custom</option></select></label><label>Storage (GB)<input id="a-gb" type="number" min="1" step="1"></label><label>Ends (empty = never)<input id="a-until" type="date"></label></div>
        <label style="margin-top:10px">Note<input id="a-note" placeholder="early supporter"></label>
        <div style="margin-top:10px"><button class="primary" id="a-plan-save">Save plan</button></div><div class="msg" id="a-pmsg"></div></div>
    </div>
    <div class="sub"><h3>Reset all profiles</h3><p class="faint small">Deletes every profile (name, username, roles, picture, theme) and frees every username except your @sxteenways. Cloud files, cloud plans and everyone's cloud library list stay. Everyone picks a username again the next time they open Compass Music Player. This can't be undone.</p>
      <div class="inline"><input id="z-ok" placeholder="type RESET" autocomplete="off"><button id="z-go">Reset all profiles</button></div><div class="msg" id="zmsg"></div></div></section>
  <section class="card"><h2>Reserved names</h2><p class="faint small" style="margin-top:-6px">Names held by your account, so nobody else can take them. Give one to someone, or let it go so anyone can claim it.</p>
    <div class="chips" id="r-list"><span class="faint small">Loading…</span></div>
    <div class="inline"><input id="r-add" placeholder="names to hold, e.g. drake, kendricklamar" autocomplete="off"><button id="r-hold">Hold</button></div>
    <div class="inline" style="margin-top:10px"><input id="r-name" placeholder="name" autocomplete="off"><input id="r-to" placeholder="give to: @username, account ID or email" autocomplete="off"><button id="r-give">Give name</button></div><div class="msg" id="rmsg"></div></section>
  <section class="card" id="edit" hidden><h2 id="etitle">New release</h2>
    <div class="row"><label>Release ID (a-z, 0-9, -)<input id="f-id" placeholder="artist-album"></label><label>Title<input id="f-title"></label></div>
    <div class="row3" style="margin-top:12px"><label>Artist<input id="f-artist"></label><label>Price (USD)<input id="f-price" type="number" min="0" step="0.01" value="0"></label><label>Copies (empty = unlimited)<input id="f-size" type="number" min="1" step="1"></label></div>
    <p class="warn" id="f-pricewarn" role="status" hidden></p>
    <div class="row" style="margin-top:12px"><label>Artist's Compass username (for their profile and Follow)<input id="f-auser" placeholder="sxteenways" autocomplete="off"></label><label>Theme that comes with it<select id="f-theme"><option value="">None</option><option value="dk">Movie</option><option value="crystal">Crystal</option><option value="classic">Classic</option></select></label></div>
    <label style="margin-top:12px">Description<textarea id="f-desc" rows="3"></textarea></label>
    <div style="display:flex;gap:18px;margin-top:12px;flex-wrap:wrap"><label class="check"><input type="checkbox" id="f-free"> Free to claim</label><label class="check"><input type="checkbox" id="f-listed"> Show in the Store</label><label class="check"><input type="checkbox" id="f-checkout"> Sell with checkout (card payment through Stripe)</label></div>
    <div class="sub" id="chartbox"><h3>Chart tracking (Billboard via Luminate)</h3>
      <div class="row"><label>UPC (UPC-A, 12 digits, or EAN-13)<input id="f-upc" inputmode="numeric" autocomplete="off" placeholder="036000291452"><span class="field-msg" id="f-upcmsg" role="status"></span></label><div class="ready" id="f-ready" role="status"></div></div>
      <div id="isrcbox" style="margin-top:12px"><h3 style="margin-bottom:2px">ISRC for each song</h3><p class="faint small" style="margin:0 0 4px">Format CC-XXX-YY-NNNNN, with or without dashes. Every song needs its own ISRC, registered with Luminate.</p><div id="isrcs"></div></div></div>
    <div style="margin-top:14px;display:flex;gap:10px;align-items:center"><button class="primary" id="save">Save release</button><span class="faint small" id="minted"></span></div><div class="msg" id="emsg"></div>
    <div id="filesbox" hidden><h2 style="margin-top:18px">Songs and cover</h2><div class="drop" id="drop">Drop the <b>Export for release</b> zip here, or songs (WAV, MP3, FLAC), a cover image and the 3D CD, or <button id="pick">choose files</button><input type="file" id="fileinput" multiple hidden></div>
      <p class="faint small">Songs play in file-name order, so start names with 01, 02… A cover image is saved as the album cover. The zip from <b>Export for release</b> in the app (named <i>Artist - Album (date).zip</i>) fills in everything: numbered songs, cover and the 3D CD case the Store shows. A <b>.glb</b> or the <b>3D CD</b> folder on its own sets just the case.</p><ul class="files" id="files"></ul><div class="msg" id="umsg"></div><p class="small" id="kitinfo" style="margin-top:12px"></p></div>
    <div id="codesbox" hidden><h2 style="margin-top:18px">Card codes</h2><div class="row3"><label>How many<input id="c-n" type="number" min="1" max="1000" value="25"></label><label>Batch name<input id="c-batch" placeholder="Meet and greet, May 2027"></label><label>&nbsp;<button id="mk">Make codes</button></label></div>
      <p class="faint small">Each code unlocks one verified copy, once. They're shown only now, so download them.</p><pre id="codes" hidden></pre><button id="dl" hidden>Download as CSV</button></div>
  </section>
</div>
</main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script>
${SHARED}
firebase.initializeApp(${JSON.stringify(cfg)});
const $ = s => document.querySelector(s), auth = firebase.auth(); let cur = null, rels = [], lastCodes = [];
const api = async (path, opt = {}) => { const t = await auth.currentUser.getIdToken(); const r = await fetch(path, { ...opt, headers: { Authorization: 'Bearer ' + t, ...(opt.body && !(opt.body instanceof Blob) && !(opt.body instanceof File) ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) } }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; };
const msg = (id, t, ok) => { const e = $(id); e.textContent = t || ''; e.className = 'msg ' + (ok ? 'ok' : t ? 'bad' : ''); };
$('#go').onclick = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e => msg('#smsg', e.message));
auth.onAuthStateChanged(async u => { if (!u) { $('#signin').hidden = false; $('#app').hidden = true; $('#who').innerHTML = ''; return; }
  $('#who').innerHTML = '<span class="faint small">' + u.email + '</span> <button id="out">Sign out</button>'; $('#out').onclick = () => auth.signOut();
  try { await load(); $('#signin').hidden = true; $('#app').hidden = false; loadNames(); loadSales(); } catch (e) { msg('#smsg', e.message === 'Admins only' ? 'This account is not a Compass admin.' : e.message); } });
async function loadFront() { const f = (await api('/v1/admin/front')).front || {}; $('#s-feat').innerHTML = '<option value="">Newest release</option>' + rels.filter(r => r.listed).map(r => '<option value="' + r.id + '"' + (f.featured === r.id ? ' selected' : '') + '>' + esc(r.title) + ' · ' + esc(r.artist) + '</option>').join('');
  $('#s-ptitle').value = f.pageTitle || ''; $('#s-psub').value = f.pageSub || ''; $('#s-kicker').value = f.kicker || ''; $('#s-title').value = f.title || ''; $('#s-sub').value = f.sub || ''; $('#s-btn').value = f.button || '';
  front = f; $('#s-shade').value = f.shade >= 0 ? f.shade : 75; $('#s-ink').value = f.ink || 'light'; $('#s-align').value = f.align || 'left'; requestAnimationFrame(sfPaint); }
async function load() { const L = await api('/v1/admin/releases'); rels = L.releases; pay = L.pay || { on: false, missing: [] }; loadFront().catch(() => {}); salesFilters(); $('#rels').innerHTML = rels.map(r => '<div class="rel' + (cur && cur.id === r.id ? ' on' : '') + '" data-id="' + r.id + '">' + (r.cover ? '<img src="/v1/store/' + r.id + '/cover?v=' + (r.updated || 0) + '" alt="">' : '<div class="ph"></div>') + '<b>' + esc(r.title) + '</b><span class="faint small">' + esc(r.artist) + ' · ' + (r.free ? 'Free' : '$' + (r.price / 100).toFixed(2)) + (r.listed ? '' : ' · hidden') + '</span><span class="faint small">' + r.minted + (r.size ? ' of ' + r.size : '') + ' owned</span>' + (r.free ? '' : r.chart && r.chart.ready ? '<span><span class="badge ok">Chart-ready</span></span>' : '<span><span class="badge warn" title="' + esc(r.chart ? 'Needs: ' + r.chart.missing.join(', ') : '') + '">Not chart-ready</span></span>') + '</div>').join('') || '<p class="faint">No releases.</p>';
  document.querySelectorAll('.rel').forEach(el => el.onclick = () => openRel(rels.find(r => r.id === el.dataset.id))); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function openRel(r) { cur = r || null; $('#edit').hidden = false; $('#etitle').textContent = r ? r.title : 'New release'; $('#f-id').value = r ? r.id : ''; $('#f-id').disabled = !!r;
  $('#f-auser').value = r && r.artist_user ? r.artist_user : ''; $('#f-theme').value = r && r.theme ? r.theme : ''; $('#f-title').value = r ? r.title : ''; $('#f-artist').value = r ? r.artist : ''; $('#f-price').value = r ? (r.price / 100).toFixed(2) : '0'; $('#f-size').value = r && r.size ? r.size : ''; $('#f-desc').value = r ? r.description || '' : '';
  $('#f-free').checked = !!(r && r.free); $('#f-listed').checked = !!(r && r.listed); $('#f-checkout').checked = !!(r && r.checkout); $('#f-upc').value = r && r.upc ? r.upc : ''; isrcDraft = {}; $('#isrcs').innerHTML = ''; $('#isrcbox').hidden = !r; chartForm(); $('#minted').textContent = r ? r.minted + ' owned' : ''; $('#filesbox').hidden = $('#codesbox').hidden = !r; $('#codes').hidden = $('#dl').hidden = true; msg('#emsg'); msg('#umsg'); files(); load(); $('#edit').scrollIntoView({ behavior: 'smooth' }); }
function kitInfo() { const el = $('#kitinfo'); if (!el || !cur) return; let k = null; try { k = JSON.parse(cur.cdkit || 'null'); } catch (e) { }
  if (k && ((k.keys && k.keys.length) || k.model)) { k.keys = k.keys || []; el.innerHTML = '<b>CD design included</b> <span class="faint">· ' + k.keys.length + ' panels' + (k.model ? ' · 3D model (' + (k.model.size / 1e6).toFixed(1) + ' MB)' : '') + ' · the Store shows the real case</span> <button id="kitrm" style="margin-left:8px;padding:3px 9px;font-size:12px">Remove</button>'; $('#kitrm').onclick = async () => { if (!confirm('Take the CD design off ' + cur.title + '? The Store will show a plain case.')) return; await api('/v1/admin/cdkit/' + cur.id, { method: 'DELETE' }); refreshCur(); }; }
  else el.innerHTML = '<span class="faint">No CD design yet. In the app, use <b>Export for release</b>, then drop that zip (or its <b>.glb</b>) above.</span>'; }
function files() { if (!cur) return; kitInfo(); isrcRows(); const fs = [...(cur.cover ? [cur.cover] : []), ...cur.files]; $('#files').innerHTML = fs.map(f => '<li><span>' + esc(f) + (f === cur.cover ? ' <span class="faint small">(cover)</span>' : '') + '</span><button data-f="' + esc(f) + '">Remove</button></li>').join('') || '<li class="faint">No files.</li>';
  document.querySelectorAll('#files button').forEach(b => b.onclick = async () => { await api('/v1/admin/file/' + cur.id + '/' + encodeURIComponent(b.dataset.f), { method: 'DELETE' }); await refreshCur(); }); }
let T3L = null; // three.js and its glTF reader, loaded the first time a model is dropped
const loadJS = u => new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = u; sc.onload = res; sc.onerror = () => rej(new Error("Couldn't load " + u.split('/').pop())); document.head.appendChild(sc); });
async function glbPanels(file) { // each case panel is its own material named panel:<sheet>; the kit details ride along in the model
  if (!T3L) T3L = loadJS('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').then(() => loadJS('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js'));
  await T3L; const gl = await new Promise((res, rej) => new THREE.GLTFLoader().parse(file instanceof ArrayBuffer ? file : null, '', res, rej));
  let meta = null; const got = {}; gl.scene.traverse(o => { if (o.userData && o.userData.compassKit) meta = o.userData.compassKit;
    (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(mt => { const m = /^panel:([a-zA-Z]{2,12})$/.exec(mt.name || ''); if (m && mt.map && mt.map.image && !got[m[1]]) got[m[1]] = mt.map.image; }); });
  const out = [];
  for (const [k, im] of Object.entries(got)) { const w = im.width, h = im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
    x.translate(0, h); x.scale(1, -1); x.drawImage(im, 0, 0); // models store pictures upside down
    out.push([k, await new Promise(r => cv.toBlob(r, 'image/png'))]); }
  return { panels: out, meta }; }
async function cdUpload(id, o) { // o: { model (.glb file), panels [[sheet, png]], meta (kit.json text) }
  try {
    let panels = o.panels || [], meta = o.meta ? JSON.parse(o.meta) : null;
    if (o.model && !panels.length && !o.keep) { msg('#umsg', 'Reading the 3D CD…', true); const g = await glbPanels(await o.model.arrayBuffer()); panels = g.panels; meta = meta || g.meta;
      if (!panels.length) msg('#umsg', 'This model is from an older Compass, so the Store can\\'t read its case from it. Export it again with Export for release (or drop the whole 3D CD folder).'); }
    if (panels.length) { await api('/v1/admin/cdkit/' + id, { method: 'DELETE' }).catch(() => {});
      for (const [i, [k, b]] of panels.entries()) { msg(o.quiet ? '#zmsg' : '#umsg', 'Uploading the CD design: panel ' + (i + 1) + ' of ' + panels.length + '…', true); await api('/v1/admin/cdkit/' + id + '/' + k, { method: 'PUT', body: b, headers: { 'Content-Type': 'image/png' } }); }
      if (meta) await api('/v1/admin/cdkit/' + id, { method: 'POST', body: JSON.stringify(meta) }); }
    if (o.model) { msg(o.quiet ? '#zmsg' : '#umsg', 'Uploading the 3D model (' + (o.model.size / 1e6).toFixed(1) + ' MB)…', true); await api('/v1/admin/cdkit/' + id + '/model', { method: 'PUT', body: o.model, headers: { 'Content-Type': 'model/gltf-binary' } }); }
    if (!o.quiet && (panels.length || o.model)) msg('#umsg', 'CD design ' + (panels.length ? 'uploaded (' + panels.length + ' panels' + (o.model ? ' and the 3D model' : '') + '). The Store shows this case.' : 'model saved.'), true);
    return true;
  } catch (e) { msg(o.quiet ? '#zmsg' : '#umsg', 'CD design: ' + e.message); return false; } }
/* ---------- chart tracking: UPC, ISRCs, price floor and chart-ready, checked as you type with the same checks as the server ---------- */
let pay = { on: false, missing: [] }, isrcDraft = {};
const fieldMsg = (el, t, good) => { el.textContent = t || ''; el.className = 'field-msg' + (t ? good ? ' ok' : ' bad' : ''); };
function isrcRows() { const box = $('#isrcs'); if (!box) return; const songs = cur ? songsOf(cur) : [];
  box.querySelectorAll('input[data-file]').forEach(i => { isrcDraft[i.dataset.file] = i.value; }); // typed but not saved yet: kept when the list redraws
  $('#isrcbox').hidden = !cur; if (!cur) return;
  box.innerHTML = songs.length ? songs.map(f => { const v = f in isrcDraft ? isrcDraft[f] : isrcDash((cur.isrcs || {})[f] || ''); return '<div class="isrc"><span title="' + esc(f) + '">' + esc(f) + '</span><input data-file="' + esc(f) + '" value="' + esc(v) + '" placeholder="US-S1Z-99-00001" autocomplete="off" aria-label="ISRC for ' + esc(f) + '"><span class="field-msg" role="status"></span></div>'; }).join('') : '<p class="faint small">Upload the songs first, then add their ISRCs here.</p>';
  box.querySelectorAll('input[data-file]').forEach(i => i.oninput = chartForm); chartForm(); }
function chartForm() { // checks every chart field, shows what's wrong under it, and returns what Save sends
  const out = { body: {}, bad: '' }, cents = Math.round(+$('#f-price').value * 100) || 0, free = $('#f-free').checked, w = $('#f-pricewarn');
  w.hidden = free || cents >= PRICE_FLOOR; w.textContent = cents > 0 ? 'Below $7.99, Billboard does not count digital album sales.' : 'At $0 there is nothing to pay: tick Free to claim so people can get it. Free copies never count for the charts.';
  const u = checkUpc($('#f-upc').value); fieldMsg($('#f-upcmsg'), u.ok ? (u.value ? u.kind + ', check digit correct' : '') : u.error, u.ok); $('#f-upc').classList.toggle('bad', !u.ok);
  if (!u.ok) out.bad = 'UPC: ' + u.error; out.body.upc = u.ok ? u.value : null; out.body.checkout = $('#f-checkout').checked;
  const isrcs = {}, seen = {};
  document.querySelectorAll('#isrcs input[data-file]').forEach(i => { const c = checkIsrc(i.value), m = i.parentNode.querySelector('.field-msg'); let t = c.ok ? '' : c.error;
    if (c.ok && c.value) { if (seen[c.value]) t = 'The same ISRC as ' + seen[c.value] + '. Each song needs its own.'; else { seen[c.value] = i.dataset.file; isrcs[i.dataset.file] = c.value; } }
    fieldMsg(m, t, !t); i.classList.toggle('bad', !!t); if (t && !out.bad) out.bad = 'ISRC for ' + i.dataset.file + ': ' + t; });
  if (cur) out.body.isrcs = isrcs;
  const st = chartStatus({ upc: out.body.upc, files: cur ? cur.files : [], isrcs: cur ? isrcs : {}, price: cents, free, checkout: out.body.checkout }, pay), box = $('#f-ready');
  box.innerHTML = free ? '<span class="badge">Free</span> <span class="faint small">Free claims are not counted for the charts.</span>' : st.ready ? '<span class="badge ok">Chart-ready</span> <span class="small">Sales of this album can be reported to Luminate.</span>' : '<span class="badge warn">Not chart-ready</span><ul>' + st.missing.map(x => '<li>Needs ' + esc(x) + '</li>').join('') + '</ul>';
  return out; }
['#f-price', '#f-upc'].forEach(id => $(id).addEventListener('input', chartForm)); ['#f-free', '#f-checkout'].forEach(id => $(id).addEventListener('change', chartForm));
/* ---------- Sales: the list, totals and the weekly report for Luminate ---------- */
const etTime = t => t ? new Date(t).toLocaleString('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
let salesWeeks = null, salesReasons = {}; const cap = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
function salesFilters() { const sel = $('#sl-rel'), v = sel.value; sel.innerHTML = '<option value="">All albums</option>' + rels.filter(r => !r.free).map(r => '<option value="' + esc(r.id) + '">' + esc(r.title) + ' · ' + esc(r.artist) + '</option>').join(''); sel.value = v;
  const ps = $('#paystate'); ps.className = 'note' + (pay.on ? '' : ' off');
  ps.innerHTML = pay.on ? '<b>Checkout is on.</b> Albums with Sell with checkout ticked and a price show Buy in the app and on the web.' : '<b>Checkout is off.</b> Missing on the Worker: ' + pay.missing.map(k => '<code>' + esc(k) + '</code>').join(', ') + '. Set them in the Cloudflare dashboard (Workers › compass-tokens › Settings › Variables and Secrets) or with <code>wrangler secret put NAME</code>. Free claims, card codes and grants keep working.'; }
async function loadSales() { const q = new URLSearchParams(); if ($('#sl-rel').value) q.set('release', $('#sl-rel').value); if ($('#sl-week').value) q.set('week', $('#sl-week').value); msg('#sl-msg', 'Loading…', true);
  try { const j = await api('/v1/admin/sales?' + q); salesReasons = j.reasons || {}; pay = j.pay || pay;
    if (!salesWeeks) { salesWeeks = j.weeks; $('#sl-week').innerHTML = '<option value="">All weeks (newest 500)</option>' + j.weeks.map((w, i) => '<option value="' + w.week + '">' + (i ? '' : 'This week: ') + esc(w.label) + '</option>').join(''); }
    const T = j.totals, money = c => '$' + (c / 100).toFixed(2);
    $('#sl-totals').innerHTML = '<div><b>' + T.sales + '</b><span>Sales listed</span></div><div><b>' + money(T.gross) + '</b><span>Gross (live, not refunded)</span></div><div><b>' + T.counted + '</b><span>Counted for the charts' + (j.week ? '' : ' (opened, US, kept)') + '</span></div><div><b>' + money(T.countedGross) + '</b><span>Counted gross</span></div><div><b>' + T.refunded + '</b><span>Refunded</span></div>';
    const ex = T.excluded ? Object.entries(T.excluded) : []; $('#sl-ex').textContent = j.week ? (ex.length ? 'Not counted this week: ' + ex.map(([k, n]) => n + ' ' + (salesReasons[k] || k)).join(', ') + '.' : 'Nothing was left out this week.') : 'Choose a tracking week to see what the report counts.';
    const rows = $('#sl-rows'); rows.innerHTML = j.sales.length ? j.sales.map(s => '<tr><td>' + esc(etTime(s.created)) + (s.livemode ? '' : ' <span class="badge">Test</span>') + '</td><td>' + esc(s.title || s.release) + (s.no ? ' <small>#' + s.no + '</small>' : '') + '</td><td>' + money(s.amount) + '</td><td>' + esc([s.country, s.postal].filter(Boolean).join(' ')) + '</td><td>' + esc(etTime(s.redeemed) || 'Sealed') + '</td><td>' + (s.status === 'counted' ? '<span class="badge ok">Counted</span>' : '<span class="badge' + (s.note ? ' bad' : '') + '">' + esc(cap(salesReasons[s.status] || s.status)) + '</span>') + (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</td></tr>').join('') : '<tr><td colspan="6" class="faint">No sales yet.</td></tr>';
    msg('#sl-msg', ''); } catch (e) { msg('#sl-msg', e.message); } }
$('#sl-load').onclick = loadSales; $('#sl-rel').onchange = loadSales; $('#sl-week').onchange = loadSales;
$('#sl-report').onclick = async () => { const b = $('#sl-report'); if (!salesWeeks) await loadSales(); const wk = $('#sl-week').value || (salesWeeks && salesWeeks[0].week); if (!wk) return; b.disabled = true;
  try { const t = await auth.currentUser.getIdToken(), q = new URLSearchParams({ week: wk }); if ($('#sl-rel').value) q.set('release', $('#sl-rel').value);
    const r = await fetch('/v1/admin/sales/report?' + q, { headers: { Authorization: 'Bearer ' + t } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The report could not be made');
    const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = 'compass-sales-week-' + wk + '.csv'; a.click();
    msg('#sl-msg', 'Report for the week starting ' + wk + ': ' + r.headers.get('x-units') + ' counted, ' + r.headers.get('x-excluded') + ' left out (listed at the end of the file).', true); } catch (e) { msg('#sl-msg', e.message); } b.disabled = false; };
async function refreshCur() { await load(); cur = rels.find(r => r.id === cur.id); files(); }
$('#new').onclick = () => openRel(null);
$('#s-save').onclick = async () => { try { await api('/v1/admin/front', { method: 'POST', body: JSON.stringify({ featured: $('#s-feat').value, pageTitle: $('#s-ptitle').value.trim(), pageSub: $('#s-psub').value.trim(), kicker: $('#s-kicker').value.trim(), title: $('#s-title').value.trim(), sub: $('#s-sub').value.trim(), button: $('#s-btn').value.trim(), shade: +$('#s-shade').value, ink: $('#s-ink').value, align: $('#s-align').value }) }); msg('#smsg2', 'Saved. The app shows it within a minute.', true); } catch (e) { msg('#smsg2', e.message); } };
$('#save').onclick = async () => { const ch = chartForm(); if (ch.bad) { msg('#emsg', ch.bad); return; } const b = { ...ch.body, artistUser: $('#f-auser').value.trim(), theme: $('#f-theme').value, id: $('#f-id').value.trim(), title: $('#f-title').value.trim(), artist: $('#f-artist').value.trim(), price: Math.round(+$('#f-price').value * 100) || 0, size: $('#f-size').value ? +$('#f-size').value : null, description: $('#f-desc').value.trim(), free: $('#f-free').checked, listed: $('#f-listed').checked };
  try { await api('/v1/admin/release', { method: 'POST', body: JSON.stringify(b) }); msg('#emsg', 'Saved', true); await load(); openRel(rels.find(r => r.id === b.id)); } catch (e) { msg('#emsg', e.message); } };
async function upload(list, paths) { list = [...list]; paths = paths || list.map(f => f.webkitRelativePath || f.name);
  // the 3D CD: a .glb, the kit (kit.json and its panels), or a "3D CD" folder; the rest of that folder (print files, preview, readme) is skipped
  const inCD = i => /(^|\\/)3D CD\\//i.test(paths[i]), glbs = list.filter(f => /\\.glb$/i.test(f.name)), kj = list.find(f => /^kit\\.json$/i.test(f.name));
  let kitKeys = []; if (kj) { try { kitKeys = JSON.parse(await kj.text()).keys || []; } catch (e) { } }
  const panels = list.filter((f, i) => /\\.png$/i.test(f.name) && (kitKeys.includes(f.name.replace(/\\.png$/i, '')) || /(^|\\/)kit\\//i.test(paths[i])));
  const songs = list.filter((f, i) => !glbs.includes(f) && f !== kj && !panels.includes(f) && !inCD(i) && !/\\.(txt|json)$/i.test(f.name));
  if (glbs.length || panels.length) { const ok = await cdUpload(cur.id, { model: glbs[0], panels: panels.map(f => [f.name.replace(/\\.png$/i, ''), f]), meta: kj ? await kj.text() : null }); if (!ok) return; }
  if (songs.length) await uploadSongs(songs); else await refreshCur(); }
async function uploadSongs(list) { for (const [i, f] of [...list].entries()) { msg('#umsg', 'Uploading ' + (i + 1) + ' of ' + list.length + ': ' + f.name + '…', true);
    try { await api('/v1/admin/upload/' + cur.id + '/' + encodeURIComponent(/^image\\//.test(f.type) ? 'cover.' + (f.name.split('.').pop() || 'jpg') : f.name), { method: 'PUT', body: f, headers: { 'Content-Type': f.type || 'application/octet-stream' } }); } catch (e) { msg('#umsg', f.name + ': ' + e.message); return; } }
  msg('#umsg', 'Uploaded ' + list.length + ' file' + (list.length > 1 ? 's' : ''), true); await refreshCur(); }
/* a Compass zip becomes a release: project downloads carry project.json; "- disc" exports carry Tracks/, Artwork/ and Tracklist.txt */
const AUD = /\\.(wav|mp3|flac|m4a|aac|ogg|aiff?)$/i, IMG = /\\.(jpe?g|png|webp)$/i, MIME = { wav: 'audio/wav', mp3: 'audio/mpeg', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', aif: 'audio/aiff', aiff: 'audio/aiff', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const slug = t => String(t).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
const extOf = n => (n.match(/\\.([a-z0-9]+)$/i) || [, 'bin'])[1].toLowerCase();
async function zipRelease(file, into) { // into: the release that is open (the Songs and cover box), else one is made from the zip
  const M = into ? '#umsg' : '#zmsg';
  msg(M, 'Reading ' + file.name + '…', true);
  let z; try { z = await JSZip.loadAsync(file); } catch (e) { return msg(M, "This is not a zip file Compass Music Player can read."); }
  const all = Object.values(z.files).filter(f => !f.dir && !/(^|\\/)(__MACOSX|3D CD)\\//.test(f.name) && !/(^|\\/)\\._/.test(f.name));
  const pj = all.find(f => /(^|\\/)project\\.json$/.test(f.name)), base = pj ? pj.name.replace(/project\\.json$/, '') : '';
  let title = file.name.replace(/\\.zip$/i, '').replace(/ - disc$/i, ''), artist = '', desc = '', songs = [], cover = null;
  const rj = all.find(f => /(^|\\/)release\\.json$/.test(f.name)); let relMeta = null; try { relMeta = rj ? JSON.parse(await rj.async('string')) : null; } catch (e) { }
  { const m = /^(.+?) - (.+?) \\((\\d{4}-\\d{2}-\\d{2})\\)$/.exec(title); if (m) { artist = m[1]; title = m[2]; } } // "Artist - Album (2026-11-22).zip"
  if (relMeta) { title = relMeta.title || title; artist = relMeta.artist || artist; desc = relMeta.desc || desc; songs = all.filter(f => AUD.test(f.name) && /(^|\\/)Tracks\\//.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); }
  else if (pj) {
    const meta = JSON.parse(await pj.async('string')); title = (meta.project && meta.project.name) || title; artist = meta.artist || ''; desc = (meta.project && meta.project.desc) || '';
    songs = (meta.tracks || []).map(t => t.file && z.file(base + t.file)).filter(Boolean);
    const cv = ((meta.project && meta.project.covers) || []).find(c => c.active) || ((meta.project && meta.project.covers) || [])[0]; cover = cv && cv.file && z.file(base + cv.file);
  } else {
    const tl = all.find(f => /(^|\\/)Tracklist\\.txt$/i.test(f.name)); if (tl) { const L = (await tl.async('string')).split(/\\r?\\n/); title = L[0] || title; artist = (L[1] || '').split(' · ')[0] || ''; }
    songs = all.filter(f => AUD.test(f.name) && !/\\/versions\\//i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }
  if (!songs.length) songs = all.filter(f => AUD.test(f.name) && !/\\/versions\\//i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  cover = cover || all.find(f => IMG.test(f.name) && /(^|\\/)(artwork\\/)?cover[^/]*$/i.test(f.name)) || all.find(f => IMG.test(f.name));
  if (!songs.length && cur && Object.values(z.files).some(f => /\\.glb$|(^|\\/)kit\\/kit\\.json$/i.test(f.name))) { // just the 3D CD: put it on the release that's open
    const ents = Object.values(z.files).filter(f => !f.dir && !/(^|\\/)__MACOSX\\//.test(f.name)), fl = [];
    for (const f of ents) if (/\\.glb$|(^|\\/)kit\\/[^/]+\\.(png|json)$/i.test(f.name)) fl.push([new File([await f.async('blob')], f.name.split('/').pop(), { type: /\\.png$/i.test(f.name) ? 'image/png' : '' }), f.name]);
    return upload(fl.map(x => x[0]), fl.map(x => x[1])); }
  if (!songs.length) return msg(M, 'No songs found in that zip.');
  if (!artist) artist = prompt('Who is the artist on ' + title + '?', '') || '';
  if (!artist) return msg(M, 'A release needs an artist.');
  const id = into ? into.id : slug(artist + '-' + title), had = rels.some(r => r.id === id);
  if (had && (!into || (into.files || []).length) && !confirm((into ? into.title : title) + ' already has songs. Replace its songs and cover with this zip?')) return msg(M, '');
  const old = had ? rels.find(r => r.id === id) : null;
  if (!into) await api('/v1/admin/release', { method: 'POST', body: JSON.stringify({ id, title, artist, description: old ? old.description : desc, price: old ? old.price : 0, size: old ? old.size : null, free: old ? !!old.free : false, listed: old ? !!old.listed : false }) });
  if (old) for (const f of old.files) await api('/v1/admin/file/' + id + '/' + encodeURIComponent(f), { method: 'DELETE' });
  const up = async (name, entry) => { const ext = extOf(entry.name); const b = await entry.async('blob'); await api('/v1/admin/upload/' + id + '/' + encodeURIComponent(name), { method: 'PUT', body: new Blob([b], { type: MIME[ext] || 'application/octet-stream' }), headers: { 'Content-Type': MIME[ext] || 'application/octet-stream' } }); };
  try {
    for (const [i, f] of songs.entries()) { msg(M, 'Uploading song ' + (i + 1) + ' of ' + songs.length + '…', true); const nm = f.name.split('/').pop(); await up(/^\\d+/.test(nm) ? nm : String(i + 1).padStart(2, '0') + ' ' + nm, f); }
    if (cover) { msg(M, 'Uploading the cover…', true); await up('cover.' + extOf(cover.name), cover); }
    // the CD design: a Full export from the app carries each panel baked to an image in "3D CD/kit/"
    var kitN = 0; const kitFiles = Object.values(z.files).filter(f => !f.dir && /(^|\\/)3D CD\\/kit\\/[a-zA-Z]{2,12}\\.png$/.test(f.name)), kj = Object.values(z.files).find(f => /(^|\\/)3D CD\\/kit\\/kit\\.json$/.test(f.name));
    if (kitFiles.length) { await api('/v1/admin/cdkit/' + id, { method: 'DELETE' }).catch(() => {});
      for (const [i, f] of kitFiles.entries()) { msg(M, 'Uploading the CD design: panel ' + (i + 1) + ' of ' + kitFiles.length + '…', true); const key = f.name.split('/').pop().replace(/\\.png$/, ''); await api('/v1/admin/cdkit/' + id + '/' + key, { method: 'PUT', body: new Blob([await f.async('blob')], { type: 'image/png' }), headers: { 'Content-Type': 'image/png' } }); }
      if (kj) await api('/v1/admin/cdkit/' + id, { method: 'POST', body: await kj.async('string') }); kitN = kitFiles.length; }
    { const g = Object.values(z.files).find(f => !f.dir && /(^|\\/)3D CD\\/[^/]+\\.glb$/i.test(f.name)); if (g) { msg(M, 'Uploading the 3D CD…', true); await cdUpload(id, { model: new File([await g.async('blob')], g.name.split('/').pop()), panels: [], meta: null, keep: !!kitN, quiet: true }); if (!kitN) kitN = 1; } }
  } catch (e) { return msg(M, 'Upload stopped: ' + e.message); }
  msg(M, title + ': ' + songs.length + ' songs' + (cover ? ', the cover' : '') + (kitN ? ' and the CD design' : '') + ' uploaded.' + (kitN ? '' : ' No CD design in this zip: use Export for release in the app to include one.') + ' Set the price and Store options below.', true);
  await load(); openRel(rels.find(r => r.id === id));
}
const zd = $('#zdrop'); zd.ondragover = e => { e.preventDefault(); zd.classList.add('over'); }; zd.ondragleave = () => zd.classList.remove('over');
zd.ondrop = async e => { e.preventDefault(); zd.classList.remove('over'); for (const f of [...e.dataTransfer.files].filter(f => /\\.zip$/i.test(f.name))) await zipRelease(f); };
$('#zpick').onclick = () => $('#zinput').click(); $('#zinput').onchange = async e => { for (const f of [...e.target.files]) await zipRelease(f); e.target.value = ''; };
const drop = $('#drop'); drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = async e => { e.preventDefault(); drop.classList.remove('over');
  const ents = [...e.dataTransfer.items || []].map(it => it.webkitGetAsEntry && it.webkitGetAsEntry()).filter(Boolean);
  if (ents.some(x => x.isDirectory)) { const fl = [], ps = []; // a folder: read everything in it
    const walk = async (en, path) => { if (en.isFile) { const f = await new Promise((res, rej) => en.file(res, rej)); fl.push(f); ps.push(path + en.name); return; }
      const rd = en.createReader(); let batch; do { batch = await new Promise((res, rej) => rd.readEntries(res, rej)); for (const c of batch) await walk(c, path + en.name + '/'); } while (batch.length); };
    for (const en of ents) await walk(en, ''); return upload(fl, ps); }
  const fs = [...e.dataTransfer.files], zips = fs.filter(f => /\\.zip$/i.test(f.name)); if (zips.length) zips.reduce((p, f) => p.then(() => zipRelease(f, cur)), Promise.resolve()); /* a release zip fills the release that's open */ const rest = fs.filter(f => !/\\.zip$/i.test(f.name)); if (rest.length) upload(rest); };
$('#pick').onclick = () => $('#fileinput').click(); $('#fileinput').onchange = e => { const fl = [...e.target.files], zs = fl.filter(f => /\\.zip$/i.test(f.name)); zs.reduce((p, f) => p.then(() => zipRelease(f, cur)), Promise.resolve()); const rest = fl.filter(f => !zs.includes(f)); if (rest.length) upload(rest); e.target.value = ''; };
$('#mk').onclick = async () => { try { const r = await api('/v1/admin/codes', { method: 'POST', body: JSON.stringify({ release: cur.id, count: +$('#c-n').value, batch: $('#c-batch').value }) }); lastCodes = r.codes; $('#codes').textContent = r.codes.join('\\n'); $('#codes').hidden = $('#dl').hidden = false; } catch (e) { alert(e.message); } };
$('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['code,release,batch\\n' + lastCodes.map(c => c + ',' + cur.id + ',"' + $('#c-batch').value.replace(/"/g, '') + '"').join('\\n')], { type: 'text/csv' })); a.download = cur.id + '-codes.csv'; a.click(); };

/* ---------- accounts and usernames: profiles and names live in Firestore (the developer account may change them; see firestore.rules) ---------- */
const BUILTIN = ['sxteenways', 'jesse', 'alexis', 'dris', 'idris', 'akon', 'west', 'young', 'youngwade', 'sxteen', 'ways', 'thedarkknight', 'walid', 'chrome', 'chromehendrixx', 'cpayne', 'collumm', 'tamed', 'trulytamed', 'aiden', 'johnny', 'lucian', 'bandit', 'sweater', 'angel', 'jayden', 'jay', '16', 'compass', 'admin', 'support', 'help', 'official', 'store', 'marketplace'];
const SYSTEM_NAMES = ['compass', 'admin', 'support', 'help', 'official', 'store', 'marketplace']; /* always held by you so nobody can pose as Compass */
const FSB = 'https://firestore.googleapis.com/v1/projects/' + firebase.app().options.projectId + '/databases/(default)/documents';
const fs = async (path, opt = {}) => { const t = await auth.currentUser.getIdToken(); const r = await fetch(FSB + path, { ...opt, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } }); const j = await r.json().catch(() => ({})); return { s: r.status, j }; };
const fsErr = x => x.s === 403 ? 'Firestore denied the request. Paste the new rules into Firebase (backend/firestore.rules), then try again.' : (x.j.error && x.j.error.message) || 'Firestore error ' + x.s;
const str = f => Object.fromEntries(Object.entries((f && f.fields) || {}).map(([k, v]) => [k, v.stringValue != null ? v.stringValue : v.integerValue]));
const me = () => auth.currentUser.uid, NAME_OK = n => /^[a-z0-9_.]{2,20}$/.test(n), clean = n => String(n || '').trim().replace(/^@+/, '').toLowerCase();
const query = async (coll, field, value) => { const x = await fs(':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } }, limit: 500 } }) }); if (x.s !== 200) throw new Error(fsErr(x)); return (x.j || []).filter(d => d.document).map(d => ({ id: d.document.name.split('/').pop(), ...str(d.document) })); };
const nameDoc = async n => { const x = await fs('/usernames/' + encodeURIComponent(n)); return x.s === 404 ? null : x.s === 200 ? str(x.j) : Promise.reject(new Error(fsErr(x))); };
const makeName = async (n, uid, isHeld) => { const x = await fs('/usernames?documentId=' + encodeURIComponent(n), { method: 'POST', body: JSON.stringify({ fields: { uid: { stringValue: uid }, at: { stringValue: new Date().toISOString() }, ...(isHeld ? { held: { stringValue: '1' } } : {}) } }) }); if (x.s !== 200) throw new Error(x.s === 409 ? '@' + n + ' is taken' : fsErr(x)); };
const dropName = async n => { const x = await fs('/usernames/' + encodeURIComponent(n), { method: 'DELETE' }); if (x.s !== 200 && x.s !== 404) throw new Error(fsErr(x)); };
async function resolve(q) { // @username, email or account ID → account ID
  q = String(q || '').trim(); if (!q) throw new Error('Type a username, account ID or email');
  if (q.includes('@') && !q.startsWith('@')) { const r = await query('users', 'email', q.toLowerCase()); if (!r.length) throw new Error('No account with that email'); return r[0].id; }
  const n = clean(q); if (NAME_OK(n)) { const d = await nameDoc(n); if (d) return d.uid; if (q.startsWith('@')) throw new Error('Nobody has @' + n); }
  if (!/^[A-Za-z0-9]{6,128}$/.test(q)) throw new Error('No account found'); return q;
}
/* give a username to an account: takes it from your held names if needed, frees their old one (reserved ones come back to you) */
async function setName(uid, n) {
  n = clean(n); if (!NAME_OK(n)) throw new Error('Use 2 to 20 letters, numbers, _ or .');
  const prof = await fs('/users/' + encodeURIComponent(uid)), old = prof.s === 200 ? str(prof.j).username : null;
  const d = await nameDoc(n);
  if (d && d.uid !== uid) { if (d.uid !== me()) throw new Error('@' + n + ' belongs to another account. Change theirs first.'); await dropName(n); }
  if (!d || d.uid !== uid) await makeName(n, uid);
  const x = await fs('/users/' + encodeURIComponent(uid) + '?updateMask.fieldPaths=username&updateMask.fieldPaths=updated', { method: 'PATCH', body: JSON.stringify({ fields: { username: { stringValue: n }, updated: { stringValue: new Date().toISOString() } } }) });
  if (x.s !== 200) throw new Error(fsErr(x));
  if (old && old !== n) { const od = await nameDoc(old).catch(() => null); if (od && od.uid === uid) { await dropName(old); if (BUILTIN.includes(old) && uid !== me()) await makeName(old, me()).catch(() => {}); } }
  return n;
}
/* reset: every profile document and every username go; the library lists under users/<id>/library stay (deleting a document leaves its subcollections) */
async function listIds(coll) { const out = []; let tok = ''; do { const x = await fs('/' + coll + '?pageSize=300&mask.fieldPaths=uid' + (tok ? '&pageToken=' + encodeURIComponent(tok) : '')); if (x.s !== 200) throw new Error(fsErr(x)); (x.j.documents || []).forEach(d => out.push(decodeURIComponent(d.name.split('/').pop()))); tok = x.j.nextPageToken || ''; } while (tok); return out; }
async function resetProfiles(say) {
  const users = await listIds('users'), names = await listIds('usernames'); let u = 0, n = 0;
  for (const id of users) { const x = await fs('/users/' + encodeURIComponent(id), { method: 'DELETE' }); if (x.s !== 200 && x.s !== 404) throw new Error(fsErr(x)); u++; say('Profiles: ' + u + ' of ' + users.length); }
  for (const nm of names) { if (nm === 'sxteenways') continue; await dropName(nm); n++; say('Usernames: ' + n + ' of ' + (names.length - 1)); }
  if (names.includes('sxteenways')) await dropName('sxteenways'); await makeName('sxteenways', me());
  const x = await fs('/users/' + me() + '?updateMask.fieldPaths=username&updateMask.fieldPaths=updated', { method: 'PATCH', body: JSON.stringify({ fields: { username: { stringValue: 'sxteenways' }, updated: { stringValue: new Date().toISOString() } } }) }); if (x.s !== 200) throw new Error(fsErr(x));
  return { u, n };
}
let held = [];
/* your own username: the one on your profile, else @sxteenways. Every other name you hold is marked held, so the apps never show it as yours. */
async function keepMain() {
  const pr = await fs('/users/' + me()), cur = pr.s === 200 && pr.j && pr.j.fields && pr.j.fields.username && pr.j.fields.username.stringValue, main = cur && held.includes(cur) ? cur : 'sxteenways';
  for (const n of held) { const want = n === main ? '0' : '1'; await fs('/usernames/' + encodeURIComponent(n) + '?updateMask.fieldPaths=held', { method: 'PATCH', body: JSON.stringify({ fields: { held: { stringValue: want } } }) }).catch(() => {}); }
  if (cur !== main && held.includes(main)) await fs('/users/' + me() + '?updateMask.fieldPaths=username', { method: 'PATCH', body: JSON.stringify({ fields: { username: { stringValue: main } } }) }).catch(() => {});
}
async function loadNames() {
  try {
    held = (await query('usernames', 'uid', me())).map(d => d.id);
    const missing = SYSTEM_NAMES.filter(n => !held.includes(n)); // hold the built-in reserved names once, so they all live in this one list
    for (const n of missing) { if (!(await nameDoc(n))) { await makeName(n, me(), true).catch(() => {}); held.push(n); } }
    await keepMain().catch(() => {}); // reserved names never show as your username; yours stays put
    held.sort(); $('#r-list').innerHTML = held.length ? held.map(n => '<span class="chip" data-n="' + esc(n) + '">@' + esc(n) + '<button title="Release username" data-drop="' + esc(n) + '">×</button></span>').join('') : '<span class="faint small">None.</span>';
    document.querySelectorAll('#r-list .chip').forEach(c => c.onclick = e => { if (e.target.dataset.drop) return; $('#r-name').value = c.dataset.n; $('#r-to').focus(); });
    document.querySelectorAll('#r-list [data-drop]').forEach(b => b.onclick = async () => { const n = b.dataset.drop; if (!confirm('Let @' + n + ' go? Anyone can claim it after this.')) return; try { await dropName(n); msg('#rmsg', '@' + n + ' is free now', true); loadNames(); } catch (e) { msg('#rmsg', e.message); } });
  } catch (e) { $('#r-list').innerHTML = ''; msg('#rmsg', e.message); }
}
$('#r-hold').onclick = async () => { const ns = $('#r-add').value.split(/[\\s,]+/).map(clean).filter(Boolean), done = [], bad = [];
  for (const n of ns) { if (!NAME_OK(n)) { bad.push('@' + n + ' (2 to 20 letters, numbers, _ or .)'); continue; } try { await makeName(n, me(), true); done.push('@' + n); } catch (e) { bad.push(e.message); } }
  $('#r-add').value = ''; msg('#rmsg', [done.length ? 'Holding ' + done.join(', ') : '', bad.join('. ')].filter(Boolean).join('. '), !bad.length); loadNames(); };
$('#r-add').onkeydown = e => { if (e.key === 'Enter') $('#r-hold').click(); };
$('#r-give').onclick = async () => { try { const uid = await resolve($('#r-to').value), n = await setName(uid, $('#r-name').value); msg('#rmsg', '@' + n + ' now belongs to ' + uid, true); $('#r-name').value = $('#r-to').value = ''; loadNames(); if (acct && acct.uid === uid) findAcct(uid); } catch (e) { msg('#rmsg', e.message); } };

let acct = null;
const gb = b => (b / 1024 ** 3).toFixed(b < 10 * 1024 ** 3 ? 2 : 0) + ' GB', day = t => new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
async function findAcct(q) {
  msg('#amsg', 'Looking…', true);
  try {
    const uid = await resolve(q), prof = await fs('/users/' + encodeURIComponent(uid)), P = prof.s === 200 ? str(prof.j) : {}, A = await api('/v1/admin/account/' + encodeURIComponent(uid));
    acct = { uid, P, A }; msg('#amsg', prof.s === 403 ? fsErr(prof) : '', prof.s !== 403); $('#a-view').hidden = false;
    $('#a-who').textContent = P.username ? '@' + P.username : (P.name || 'No username'); $('#a-mail').textContent = [P.name && P.username ? P.name : '', P.email || ''].filter(Boolean).join(' · '); $('#a-uid').textContent = uid;
    $('#a-roles').textContent = P.roles ? 'Roles: ' + P.roles.split(',').join(', ') : prof.s === 404 ? 'No profile. This person has not set up an account.' : '';
    $('#a-toks').innerHTML = A.tokens.length ? A.tokens.map(t => '<div class="tok"><span><b>' + esc(t.title) + '</b> <span class="faint small">' + esc(t.artist) + ' · #' + t.no + ' of ' + (t.size || '∞') + ' · ' + esc(t.origin) + ' · ' + day(t.minted) + '</span></span><button data-tok="' + t.id + '">Take back</button></div>').join('') : '<p class="faint small">No albums.</p>';
    document.querySelectorAll('#a-toks [data-tok]').forEach(b => b.onclick = async () => { const t = A.tokens.find(x => x.id === b.dataset.tok); if (!confirm('Take ' + t.title + ' #' + t.no + ' back from this account? It loses the verified badge.')) return; try { await api('/v1/admin/revoke', { method: 'POST', body: JSON.stringify({ token: t.id }) }); msg('#a-tmsg', t.title + ' taken back', true); findAcct(uid); } catch (e) { msg('#a-tmsg', e.message); } });
    const mine = new Set(A.tokens.map(t => t.release)); $('#a-rel').innerHTML = rels.filter(r => !mine.has(r.id)).map(r => '<option value="' + r.id + '">' + esc(r.title) + ' · ' + esc(r.artist) + (r.size ? ' (' + Math.max(0, r.size - r.minted) + ' left)' : '') + '</option>').join('') || '<option value="">They have every release</option>';
    const C = A.cloud; $('#a-plan-now').textContent = C ? (C.plan === 'trial' ? 'Free trial' : C.plan[0].toUpperCase() + C.plan.slice(1)) + ' · ' + gb(C.bytes) + ' of ' + gb(C.limit) + ' used · ' + (C.until ? (C.until > Date.now() ? 'ends ' : 'ended ') + day(C.until) : 'never ends') + (C.note ? ' · ' + C.note : '') : 'Cloud library not in use.';
    $('#a-plan').value = !C || C.plan === 'trial' ? 'trial' : C.plan === 'supporter' ? 'supporter' : 'custom'; planForm(C); $('#a-note').value = C ? C.note : '';
  } catch (e) { $('#a-view').hidden = true; acct = null; msg('#amsg', e.message); }
}
function planForm(C) { const k = $('#a-plan').value; $('#a-gb').disabled = $('#a-until').disabled = k !== 'custom';
  $('#a-gb').value = k === 'supporter' ? 500 : k === 'trial' ? 5 : C && C.plan !== 'trial' ? Math.round(C.limit / 1024 ** 3) : 50;
  $('#a-until').value = k === 'custom' && C && C.until && C.plan !== 'trial' ? new Date(C.until).toISOString().slice(0, 10) : ''; }
$('#a-plan').onchange = () => planForm(acct && acct.A.cloud);
const findNew = () => { ['#a-nmsg', '#a-tmsg', '#a-pmsg'].forEach(i => msg(i, '')); findAcct($('#a-q').value); };
/* every account: Firestore profiles (name, username, email) joined with cloud records from the server, newest first; click one to open it */
let allAccts = [];
async function listAccts() { msg('#amsg', 'Loading accounts…', true);
  try { const users = []; let tok = '';
    do { const x = await fs('/users?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : '')); if (x.s !== 200) throw new Error(fsErr(x)); (x.j.documents || []).forEach(d => users.push({ uid: d.name.split('/').pop(), ...str(d) })); tok = x.j.nextPageToken || ''; } while (tok && users.length < 10000);
    const cl = (await api('/v1/admin/accounts')).accounts || [], byId = new Map(cl.map(c => [c.uid, c]));
    allAccts = users.map(u => ({ ...u, cloud: byId.get(u.uid) || null })); const seen = new Set(users.map(u => u.uid)); cl.filter(c => !seen.has(c.uid)).forEach(c => allAccts.push({ uid: c.uid, cloud: c }));
    allAccts.sort((a, b) => ((b.cloud && b.cloud.libraryAt) || Date.parse(b.updated || '') || 0) - ((a.cloud && a.cloud.libraryAt) || Date.parse(a.updated || '') || 0));
    msg('#amsg', ''); $('#a-list').hidden = false; drawAccts(); } catch (e) { msg('#amsg', e.message); } }
function drawAccts() { const q = $('#a-filter').value.trim().toLowerCase(), L = allAccts.filter(a => !q || [a.name, a.username, a.email, a.uid].some(v => String(v || '').toLowerCase().includes(q)));
  $('#a-count').textContent = L.length + ' of ' + allAccts.length + ' accounts';
  const rows = $('#a-rows'); rows.textContent = '';
  for (const a of L) { const tr = document.createElement('tr'), C = a.cloud, cell = (t, s) => { const td = document.createElement('td'); td.textContent = t; if (s) { const sm = document.createElement('small'); sm.textContent = s; td.appendChild(sm); } tr.appendChild(td); };
    cell(a.username ? '@' + a.username : (a.name || 'No profile'), a.username && a.name ? a.name : a.uid); cell(a.email || '');
    cell(C ? (C.plan === 'trial' ? 'Free trial' : C.plan[0].toUpperCase() + C.plan.slice(1)) + ' · ' + gb(C.limit) : 'No cloud yet', C && C.until ? (C.canUpload ? 'until ' : 'ended ') + day(C.until) : '');
    cell(C ? gb(C.bytes) : ''); cell(C && C.libraryAt ? day(C.libraryAt) : '');
    tr.onclick = () => { $('#a-q').value = a.uid; findNew(); $('#a-view').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; rows.appendChild(tr); } }
$('#a-all').onclick = listAccts; $('#a-filter').oninput = drawAccts;
$('#a-find').onclick = findNew; $('#a-q').onkeydown = e => { if (e.key === 'Enter') findNew(); };
$('#z-go').onclick = async () => { if ($('#z-ok').value.trim() !== 'RESET') return msg('#zmsg', 'Type RESET first'); const b = $('#z-go'); b.disabled = true;
  try { const r = await resetProfiles(t => msg('#zmsg', t, true)); $('#z-ok').value = ''; msg('#zmsg', 'Done: ' + r.u + ' profiles and ' + r.n + ' usernames cleared. You are @sxteenways.', true); loadNames(); } catch (e) { msg('#zmsg', e.message); } b.disabled = false; };
$('#a-rename').onclick = async () => { try { const n = await setName(acct.uid, $('#a-name').value); $('#a-name').value = ''; msg('#a-nmsg', 'Username is now @' + n + '. Their app shows it next time it loads the profile.', true); findAcct(acct.uid); loadNames(); } catch (e) { msg('#a-nmsg', e.message); } };
$('#a-give').onclick = async () => { const rel = $('#a-rel').value; if (!rel) return; try { const r = await api('/v1/admin/grant', { method: 'POST', body: JSON.stringify({ uid: acct.uid, release: rel }) }); msg('#a-tmsg', r.already ? 'They already had it' : 'Given: copy #' + r.no, true); load().then(() => findAcct(acct.uid)); } catch (e) { msg('#a-tmsg', e.message); } };
$('#a-plan-save').onclick = async () => { const k = $('#a-plan').value, u = $('#a-until').value;
  try { await api('/v1/admin/plan', { method: 'POST', body: JSON.stringify({ uid: acct.uid, plan: k, gb: +$('#a-gb').value, until: k === 'custom' && u ? new Date(u + 'T23:59:59').getTime() : null, note: $('#a-note').value }) }); msg('#a-pmsg', 'Plan saved', true); findAcct(acct.uid); } catch (e) { msg('#a-pmsg', e.message); } };

/* ---------- Store front editor: live preview drawn like the app, banner upload, and a template image ---------- */
let front = {};
const sfv = id => $(id).value.trim();
function sfPaint() {
  const W = +$('#sf-w').value, box = $('#sf-scale'), page = $('#sf-page'), k = Math.min(1, box.clientWidth / W);
  page.style.width = W + 'px'; page.style.transform = 'scale(' + k + ')'; box.style.height = Math.ceil(page.offsetHeight * k) + 'px';
  const listed = rels.filter(r => r.listed), feat = rels.find(r => r.id === $('#s-feat').value) || listed[0] || null, hero = $('#pv-hero');
  $('#pv-ptitle').textContent = sfv('#s-ptitle') || 'Music Store'; $('#pv-psub').textContent = sfv('#s-psub') || 'New releases from artists on Compass.';
  $('#pv-kick').textContent = sfv('#s-kicker') || 'New release'; $('#pv-title').textContent = sfv('#s-title') || (feat ? feat.title : 'Album title'); $('#pv-sub').textContent = sfv('#s-sub') || (feat ? feat.artist : 'Artist'); $('#pv-btn').textContent = sfv('#s-btn') || 'View album';
  const img = front.image ? front.image : feat && feat.cover ? '/v1/store/' + feat.id + '/cover?v=' + (feat.updated || 0) : '';
  hero.style.backgroundImage = img ? "url('" + img + "')" : 'none';
  const sh = +$('#s-shade').value / 100, dark = $('#s-ink').value === 'dark'; $('#s-shadev').textContent = Math.round(sh * 100) + '%';
  $('#pv-shade').style.background = dark ? 'linear-gradient(0deg, rgba(255,255,255,' + sh + '), transparent 70%)' : 'linear-gradient(0deg, rgba(0,0,0,' + sh + '), transparent 70%)';
  hero.classList.toggle('dark', dark); hero.classList.toggle('center', $('#s-align').value === 'center');
  // safe area: the middle 2200 x 440 of a 3000 x 600 image, as it lands at this width
  const hw = hero.clientWidth, hh = 240, sc = Math.max(hw / 3000, hh / 600), g = $('#pv-safe'); g.hidden = !$('#sf-guides').checked; g.style.width = Math.round(2200 * sc) + 'px'; g.style.height = Math.round(440 * sc) + 'px';
  $('#sf-rm').hidden = !front.image;
}
['#s-ptitle', '#s-psub', '#s-kicker', '#s-title', '#s-sub', '#s-btn', '#s-shade'].forEach(id => $(id).addEventListener('input', sfPaint));
['#s-feat', '#s-ink', '#s-align', '#sf-w', '#sf-guides'].forEach(id => $(id).addEventListener('change', sfPaint));
addEventListener('resize', () => { if (!$('#app').hidden) sfPaint(); });
async function sfUpload(file) {
  if (!file || !/^image\\/(jpeg|png|webp)$/.test(file.type)) return msg('#smsg3', 'Use a JPG, PNG or WebP image.');
  const dim = await new Promise(r => { const im = new Image(); im.onload = () => r([im.naturalWidth, im.naturalHeight]); im.onerror = () => r([0, 0]); im.src = URL.createObjectURL(file); });
  const warn = !dim[0] ? '' : dim[0] < 2400 ? ' It is ' + dim[0] + ' × ' + dim[1] + ', so it will look soft on big screens (3000 × 600 is best).' : Math.abs(dim[0] / dim[1] - 5) > .6 ? ' It is ' + dim[0] + ' × ' + dim[1] + ' (not 5 : 1), so more of it gets cropped.' : '';
  msg('#smsg3', 'Uploading…', true);
  try { const r = await api('/v1/admin/front/image', { method: 'PUT', body: file, headers: { 'Content-Type': file.type } }); front = r.front; sfPaint(); msg('#smsg3', 'Banner image saved. It shows in the app right away.' + warn, !warn); } catch (e) { msg('#smsg3', e.message); }
}
$('#sf-pick').onclick = () => $('#sf-file').click(); $('#sf-file').onchange = e => { sfUpload(e.target.files[0]); e.target.value = ''; };
$('#sf-rm').onclick = async () => { if (!confirm('Remove the banner image? The banner release cover is used instead.')) return; const r = await api('/v1/admin/front/image', { method: 'DELETE' }); front = r.front; sfPaint(); msg('#smsg3', 'Banner image removed', true); };
{ const b = $('#sf-scale'); b.ondragover = e => { e.preventDefault(); b.classList.add('over'); }; b.ondragleave = () => b.classList.remove('over'); b.ondrop = e => { e.preventDefault(); b.classList.remove('over'); sfUpload(e.dataTransfer.files[0]); }; }
/* the template: 3000 x 600 with the safe area, the text zone and example words at their real size and place */
function sfTemplate() {
  const c = document.createElement('canvas'); c.width = 3000; c.height = 600; const x = c.getContext('2d'), k = 3000 / 1300;
  const g = x.createLinearGradient(0, 0, 3000, 600); g.addColorStop(0, '#2b3a55'); g.addColorStop(1, '#5a2a3a'); x.fillStyle = g; x.fillRect(0, 0, 3000, 600);
  x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 3000, 600);
  x.setLineDash([24, 16]); x.lineWidth = 6; x.strokeStyle = '#3ccf7a'; x.strokeRect(400, 80, 2200, 440);
  x.strokeStyle = '#f5a623'; x.strokeRect(10, 220, 1200, 370); x.setLineDash([]);
  x.font = 'bold 34px Arial'; x.fillStyle = '#3ccf7a'; x.fillText('SAFE AREA  2200 × 440  (always visible)', 424, 128);
  x.fillStyle = '#f5a623'; x.fillText('WORDS  1200 × 380  (keep calm)', 34, 262);
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = 'bold 30px Arial'; x.fillText('3000 × 600 px', 2700, 50); x.fillText('cropped in narrow windows', 2560, 580); x.fillText('cropped in narrow windows', 20, 50);
  const pad = 22 * k, bottom = 600 - pad; x.fillStyle = '#fff';
  x.font = 'bold ' + Math.round(34 * k) + 'px Arial'; const btnW = x.measureText('View album').width * .42 + 32 * k;
  x.fillStyle = '#f4f4f2'; const by = bottom - 36 * k; x.beginPath(); x.roundRect ? x.roundRect(pad, by, btnW, 36 * k, 18 * k) : x.rect(pad, by, btnW, 36 * k); x.fill();
  x.fillStyle = '#0b0b0c'; x.font = 'bold ' + Math.round(13 * k) + 'px Arial'; x.fillText('View album', pad + 16 * k, by + 24 * k);
  x.fillStyle = 'rgba(255,255,255,.85)'; x.font = Math.round(14 * k) + 'px Arial'; x.fillText('Artist name', pad, by - 18 * k);
  x.fillStyle = '#fff'; x.font = 'bold ' + Math.round(32 * k) + 'px Arial'; x.fillText('Album title', pad, by - 46 * k);
  x.fillStyle = 'rgba(255,255,255,.8)'; x.font = 'bold ' + Math.round(12 * k) + 'px Arial'; x.fillText('N E W   R E L E A S E', pad, by - 92 * k);
  return c;
}
{ const c = sfTemplate(); $('#sf-tplimg').src = c.toDataURL('image/jpeg', .85); $('#sf-tpl').onclick = () => c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'compass-store-banner-template-3000x600.png'; a.click(); }, 'image/png'); }
</script></body></html>`;
