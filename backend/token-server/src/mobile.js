// Compass on the phone (/app): the desktop Music Player, laid out for a phone. Listening and downloading only (no uploads, no CD Creator):
// Library (digital albums, local albums, projects and folders from your cloud library), Search, the CD Player (viewer), Store and your account.
// Themes follow the desktop: Movie, Crystal or Classic, light or dark, read from your profile (you can change them here too).
export const mobilePage = cfg => `<!doctype html><html lang="en" data-skin="crystal" data-tone="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b0b0c"><meta name="apple-mobile-web-app-capable" content="yes">
<title>Compass</title>
<style>
/* ---------- themes (same names as the desktop) ---------- */
:root { --safe-b: env(safe-area-inset-bottom, 0px); --ok: #3ccf7a; --r: 16px;
  --bg: #0b0b0c; --bgimg: none; --panel: #151517; --panel2: #1e1e21; --line: #2a2a2e; --ink: #f4f4f2; --ink2: #b9b9bd; --ink3: #808086; --acc: #f4f4f2; --onacc: #0b0b0c;
  --btn: #1e1e21; --btnhi: transparent; --btnsh: none; --bar: rgba(11,11,12,.94); --glass: none; }
html[data-skin="classic"][data-tone="light"] { --bg: #ececea; --panel: #fff; --panel2: #e2e2e0; --line: #d4d4d1; --ink: #121214; --ink2: #45454a; --ink3: #7a7a80; --acc: #121214; --onacc: #fff; --btn: #e2e2e0; --bar: rgba(236,236,234,.94); }
html[data-skin="crystal"] { --bg: #10152a; --bgimg: radial-gradient(120% 70% at 10% 0%, rgba(125,162,255,.35), transparent 60%), radial-gradient(90% 60% at 100% 30%, rgba(231,182,255,.22), transparent 60%), linear-gradient(180deg, #1b2236, #0b0f1d);
  --panel: rgba(255,255,255,.07); --panel2: rgba(255,255,255,.11); --line: rgba(255,255,255,.14); --ink: #eef2ff; --ink2: rgba(230,236,255,.8); --ink3: rgba(214,222,250,.6); --acc: #7da2ff; --onacc: #0b1020;
  --btn: rgba(255,255,255,.12); --btnhi: rgba(255,255,255,.35); --btnsh: 0 8px 24px -12px rgba(0,0,0,.6); --bar: rgba(20,26,46,.72); --glass: blur(22px) saturate(1.5); }
html[data-skin="crystal"][data-tone="light"] { --bg: #e8edfb; --bgimg: radial-gradient(120% 70% at 10% 0%, rgba(125,162,255,.45), transparent 60%), radial-gradient(90% 60% at 100% 30%, rgba(231,182,255,.45), transparent 60%), linear-gradient(180deg, #eef2fd, #dfe5f7);
  --panel: rgba(255,255,255,.55); --panel2: rgba(255,255,255,.7); --line: rgba(40,60,110,.14); --ink: #141a2c; --ink2: rgba(20,26,44,.75); --ink3: rgba(20,26,44,.55); --acc: #3d63d8; --onacc: #fff;
  --btn: rgba(255,255,255,.7); --btnhi: #fff; --bar: rgba(238,242,253,.78); }
html[data-skin="dk"] { --bg: #0b0f17; --bgimg: radial-gradient(100% 50% at 50% -10%, rgba(120,140,170,.25), transparent 70%), linear-gradient(180deg, #121722, #07090e);
  --panel: #131821; --panel2: #1b212d; --line: #2a3140; --ink: #e8f0fa; --ink2: rgba(232,240,250,.86); --ink3: rgba(222,233,247,.66); --acc: #c9ced6; --onacc: #0b0f17;
  --btn: linear-gradient(180deg, #3a4150, #1a1f29); --btnhi: rgba(255,255,255,.28); --btnsh: inset 0 1px 0 rgba(255,255,255,.22), inset 0 -1px 0 rgba(0,0,0,.5), 0 3px 8px -3px rgba(0,0,0,.8); --bar: rgba(11,15,23,.92); }
html[data-skin="dk"][data-tone="light"] { --bg: #d6dbe2; --bgimg: radial-gradient(100% 50% at 50% -10%, rgba(255,255,255,.95), transparent 70%), linear-gradient(180deg, #e6e9ee, #c3c9d2);
  --panel: #eef0f3; --panel2: #dfe3e9; --line: #b8c0cb; --ink: #10151f; --ink2: #333b48; --ink3: #5d6675; --acc: #10151f; --onacc: #fff;
  --btn: linear-gradient(180deg, #ffffff, #cfd5dc); --btnhi: #fff; --btnsh: inset 0 1px 0 #fff, 0 1px 0 #9aa3ae, 0 3px 6px -3px rgba(30,45,70,.45); --bar: rgba(214,219,226,.92); }
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; } html, body { margin: 0; height: 100%; background: var(--bg); background-image: var(--bgimg); background-attachment: fixed; color: var(--ink); font: 15px/1.4 Arial, Helvetica, sans-serif; overscroll-behavior: none; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; } [hidden] { display: none !important; }
#view { position: fixed; inset: 0 0 calc(66px + var(--safe-b)) 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 120px; }

/* ---------- header, chips, sort row ---------- */
.top { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; } .top h1 { margin: 0; font-size: 21px; font-weight: 800; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.logo svg { width: 30px; height: 30px; } .logo { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; flex: none; }
.ib { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; color: var(--ink); background: var(--btn); box-shadow: var(--btnsh); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); flex: none; } .ib:active { transform: scale(.94); }
.chips { display: flex; gap: 8px; overflow-x: auto; margin: 0 -16px 12px; padding: 0 16px; scrollbar-width: none; } .chips::-webkit-scrollbar { display: none; }
.chip { flex: none; height: 34px; padding: 0 15px; border-radius: 17px; background: var(--btn); box-shadow: var(--btnsh); color: var(--ink2); font-weight: 700; font-size: 13.5px; -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); } .chip.on { background: var(--acc); color: var(--onacc); }
.sortrow { display: flex; align-items: center; justify-content: space-between; margin: 0 0 12px; color: var(--ink2); font-size: 13.5px; font-weight: 700; } .sortrow button { display: inline-flex; align-items: center; gap: 6px; height: 32px; }
/* ---------- cards ---------- */
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 14px; }
.card { position: relative; min-width: 0; text-align: left; } .card .art { position: relative; display: block; width: 100%; aspect-ratio: 1; border-radius: var(--r); background: var(--panel2) center/cover; box-shadow: 0 12px 26px -16px rgba(0,0,0,.7); overflow: hidden; }
.card .meta { display: grid; grid-template-columns: minmax(0, 1fr) 28px; align-items: start; margin-top: 8px; } .card b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14.5px; line-height: 1.25; }
.card small, .row small { display: flex; align-items: center; gap: 4px; color: var(--ink3); font-size: 12.5px; margin-top: 2px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.more { width: 28px; height: 28px; display: grid; place-items: center; color: var(--ink2); border-radius: 8px; }
.pbtn { position: absolute; right: 8px; bottom: 8px; width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; color: #fff; background: rgba(30,30,32,.72); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.aw { position: relative; } .coll { display: grid !important; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 6px; padding: 8px; background: var(--panel) !important; } .coll i { display: block; border-radius: 9px; background: var(--panel2) center/cover; min-height: 0; }
.list { display: flex; flex-direction: column; gap: 4px; } .row { display: grid; grid-template-columns: 58px minmax(0, 1fr) 28px; gap: 12px; align-items: center; padding: 5px 0; text-align: left; } .row .art { width: 58px; height: 58px; border-radius: 10px; background: var(--panel2) center/cover; overflow: hidden; display: block; } .row .art.coll { padding: 3px; gap: 2px; } .row .art.coll i { border-radius: 3px; } .row b { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 14.5px; }
.seal { color: var(--ok); flex: none; vertical-align: -2px; } .pin { flex: none; opacity: .8; }
.dlb { position: absolute; left: 8px; top: 8px; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: rgba(0,0,0,.45); color: #fff; }
/* ---------- album / project page ---------- */
.back { display: inline-flex; align-items: center; gap: 4px; color: var(--ink2); margin-bottom: 8px; height: 36px; font-weight: 700; }
.alb { text-align: center; } .alb .art { width: min(70vw, 300px); aspect-ratio: 1; margin: 4px auto 16px; border-radius: 18px; background: var(--panel2) center/cover; box-shadow: 0 24px 50px -24px #000; display: block; } .alb h2 { margin: 0; font-size: 22px; } .alb p { margin: 4px 0; color: var(--ink2); }
.acts { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; margin: 16px 0 10px; }
.acts { align-items: center; gap: 14px; } /* same keys as the desktop app: round CD key with the Compass logo, round white play */
.rkey, .rplay { display: inline-grid; place-items: center; border-radius: 50%; border: 0; cursor: pointer; transition: transform .2s cubic-bezier(.3,1.6,.5,1), box-shadow .15s; -webkit-tap-highlight-color: transparent; }
.rkey { width: 48px; height: 48px; color: #e8edf4; background: linear-gradient(180deg, #2a3039, #161a20); box-shadow: inset 0 1px 0 rgba(255,255,255,.14), 0 0 0 1px rgba(255,255,255,.06), 0 6px 16px -6px rgba(0,0,0,.7); }
.rkey.cdk { width: auto; height: 48px; padding: 0 20px 0 14px; border-radius: 999px; display: inline-flex; align-items: center; gap: 9px; font: 700 15px/1 Arial, sans-serif; letter-spacing: .02em; } /* the desktop's CD pill: Compass logo + CD */
.rplay { width: 60px; height: 60px; color: #0b0d11; background: linear-gradient(180deg, #ffffff, #dfe3e8); box-shadow: inset 0 -2px 0 rgba(0,0,0,.08), 0 8px 20px -8px rgba(0,0,0,.6); }
.rplay svg { margin-left: 2px; } .rkey:active, .rplay:active { transform: scale(.92); }
html[data-tone="light"] .rkey { color: #2b3038; background: linear-gradient(180deg, #ffffff, #e6e9ee); box-shadow: inset 0 1px 0 #fff, 0 0 0 1px rgba(0,0,0,.08), 0 6px 14px -8px rgba(20,30,45,.45); } html[data-tone="light"] .rplay { color: #fff; background: linear-gradient(180deg, #2a3039, #12161c); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 44px; padding: 0 20px; border-radius: 22px; background: var(--acc); color: var(--onacc); font-weight: 700; } .btn.ghost { background: var(--btn); color: var(--ink); box-shadow: var(--btnsh); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); } .btn:active { transform: scale(.97); } .btn[disabled] { opacity: .5; }
.songs { list-style: none; margin: 10px 0 0; padding: 0; text-align: left; } .songs li { display: grid; grid-template-columns: minmax(0, 1fr) 36px; align-items: center; border-bottom: 1px solid var(--line); }
.songs li > button:first-child { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 12px 2px; text-align: left; min-width: 0; } .songs li b { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; }
.songs li span { color: var(--ink3); text-align: right; } .songs li.on b { color: var(--acc); } .songs li.wait { opacity: .45; } .songs .sdl { width: 36px; height: 36px; display: grid; place-items: center; color: var(--ink3); }
.disc-h { display: flex; align-items: center; gap: 8px; margin: 22px 2px 2px; font-weight: 800; font-size: 15px; text-align: left; } .disc-h svg { width: 18px; height: 18px; } .disc-play { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: var(--ink); background: var(--btn); box-shadow: var(--btnsh); } .disc-play:active { transform: scale(.9); } /* tap the disc to play that disc */ .disc-h small { color: var(--ink3); font-weight: 400; font-size: 12.5px; }
.upl { color: #f5a623; font-size: 12px; font-weight: 400; white-space: nowrap; }
/* ---------- sheet (the ⋯ menu, settings) ---------- */
#sheet { position: fixed; inset: 0; z-index: 40; background: rgba(0,0,0,.45); display: flex; align-items: flex-end; } #sheet > div { width: 100%; max-width: 560px; margin: 0 auto; padding: 8px 10px calc(14px + var(--safe-b)); border-radius: 20px 20px 0 0; background: var(--panel); background-color: var(--bg); background-image: var(--bgimg); box-shadow: 0 -10px 40px rgba(0,0,0,.4); max-height: 82vh; overflow-y: auto; animation: up .22s ease-out; }
@keyframes up { from { transform: translateY(30px); opacity: .4; } }
#sheet h3 { margin: 10px 8px 6px; font-size: 13px; letter-spacing: .06em; text-transform: uppercase; color: var(--ink3); } #sheet .si { display: flex; align-items: center; gap: 12px; width: 100%; height: 50px; padding: 0 10px; border-radius: 12px; font-weight: 700; text-align: left; } #sheet .si:active { background: var(--panel2); } #sheet .si.on::after { content: '✓'; margin-left: auto; color: var(--acc); }
#sheet .grab { width: 40px; height: 5px; border-radius: 3px; background: var(--line); margin: 2px auto 6px; }
.sw { display: inline-flex; gap: 3px; } .sw i { width: 14px; height: 14px; border-radius: 50%; border: 1px solid rgba(128,128,128,.4); }
/* ---------- mini player + bottom tabs ---------- */
#mini { position: fixed; left: 8px; right: 8px; bottom: calc(72px + var(--safe-b)); z-index: 6; display: grid; grid-template-columns: 44px minmax(0, 1fr) 40px 40px; gap: 8px; align-items: center; height: 54px; padding: 5px 6px 5px 5px; border-radius: 27px; background: var(--bar); box-shadow: 0 10px 30px -10px rgba(0,0,0,.6); border: 1px solid var(--line); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); overflow: hidden; }
#mini .disc { width: 44px; height: 44px; border-radius: 50%; background: var(--panel2) center/cover; position: relative; } #mini .disc::after { content: ''; position: absolute; inset: 40%; border-radius: 50%; background: var(--bar); } #mini.live .disc { animation: spin 6s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }
#mini .mt { text-align: left; min-width: 0; } #mini b { font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; } #mini small { font-size: 12px; color: var(--ink3); display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
#mini .ib { width: 40px; height: 40px; border-radius: 50%; background: none; box-shadow: none; } #mini .ring { --p: 0; width: 44px; height: 44px; border-radius: 50%; padding: 2.5px; background: conic-gradient(var(--ink) calc(var(--p) * 1%), color-mix(in srgb, var(--ink) 16%, transparent) 0); } #mini .ring .disc { width: 39px; height: 39px; display: block; } /* song progress: a ring around the cover */
nav { position: fixed; left: 0; right: 0; bottom: 0; height: calc(66px + var(--safe-b)); padding-bottom: var(--safe-b); display: grid; grid-template-columns: repeat(5, 1fr); align-items: center; background: var(--bar); border-top: 1px solid var(--line); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); z-index: 5; }
nav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; height: 100%; font-size: 10.5px; color: var(--ink3); font-weight: 700; } nav button.on { color: var(--ink); } nav .mid svg { width: 44px; height: 44px; } nav .mid span { display: none; }
/* ---------- wide screens (the web app on a computer): the bottom bar becomes a sidebar ---------- */
@media (min-width: 900px) {
  :root { --side: 232px; }
  nav { top: 0; bottom: 0; right: auto; width: var(--side); height: auto; padding: 22px 14px; display: flex; flex-direction: column; align-items: stretch; gap: 4px; border-top: 0; border-right: 1px solid var(--line); }
  nav button { flex-direction: row; justify-content: flex-start; gap: 14px; height: 48px; padding: 0 14px; border-radius: 12px; font-size: 15px; color: var(--ink2); }
  nav button svg { width: 22px; height: 22px; flex: none; }
  nav button:hover { background: color-mix(in srgb, var(--ink) 7%, transparent); color: var(--ink); }
  nav button.on { background: color-mix(in srgb, var(--ink) 11%, transparent); color: var(--ink); }
  nav .mid svg { width: 22px; height: 22px; } nav .mid span { display: inline; } /* the CD Player is an ordinary item here */
  #view { left: var(--side); bottom: 0; padding-bottom: 140px; padding-left: max(28px, calc((100vw - var(--side)) / 2 - 560px)) !important; padding-right: max(28px, calc((100vw - var(--side)) / 2 - 560px)) !important; }
  #mini { left: calc(var(--side) + (100vw - var(--side)) / 2) !important; bottom: 20px; width: min(620px, calc(100vw - var(--side) - 48px)); transform: translateX(-50%); height: 62px; border-radius: 31px; grid-template-columns: 50px minmax(0, 1fr) 44px 44px; }
  #mini .ring { width: 50px; height: 50px; } #mini .ring .disc { width: 45px; height: 45px; } #mini b { font-size: 15px; } #mini small { font-size: 13px; } #mini .ib svg { width: 24px; height: 24px; }
  .grid { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)) !important; gap: 26px 20px; }
  .card b { font-size: 15.5px; } .card small, .row small { font-size: 13.5px; }
  .pbtn { width: 44px; height: 44px; right: 10px; bottom: 10px; border-radius: 50%; } .pbtn svg { width: 22px; height: 22px; }
  .ib { width: 42px; height: 42px; } .ib svg { width: 21px; height: 21px; }
  .chip { height: 38px; padding: 0 18px; font-size: 14.5px; border-radius: 19px; }
  #cd, #np { left: var(--side); }
  #sheet { left: var(--side); align-items: center; } #sheet > div { border-radius: 20px; max-width: 480px; }
}
/* ---------- CD Player (viewer) ---------- */
#cd { position: fixed; inset: 0; z-index: 20; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; background: var(--bg); background-image: radial-gradient(120% 80% at 50% 20%, rgba(255,255,255,.08), transparent 70%), var(--bgimg); color: var(--ink); display: flex; flex-direction: column; align-items: center; justify-content: center; padding-bottom: calc(180px + var(--safe-b)); touch-action: none; }
#cd .x { position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); left: 12px; } #cd .dsel { position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); right: 12px; display: flex; gap: 8px; }
#cd.grid-on > * { flex-shrink: 0; } /* nothing squeezes when there are many discs */
#cd.grid-on { justify-content: flex-start; padding: calc(12px + env(safe-area-inset-top, 0px)) 16px calc(150px + var(--safe-b)); overflow-y: auto; touch-action: pan-y; }
.cdg-top { display: flex; align-items: center; gap: 12px; width: 100%; max-width: 1100px; } #cd .cdg-top .x { position: static; } .cdg-h { font-size: 20px; } .grow { flex: 1; }
.cdg-tools { display: flex; gap: 8px; width: 100%; max-width: 1100px; margin: 14px 0 10px; } .cdg-tools input { font-size: 16px !important; flex: 1; min-width: 0; height: 40px; border-radius: 20px; padding: 0 16px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); font: inherit; box-shadow: inset 0 1px 3px rgba(0,0,0,.35); }
.cdg-tools select { height: 40px; border-radius: 20px; padding: 0 12px; border: 1px solid var(--line); background: var(--btn); color: var(--ink); font: inherit; font-weight: 700; }
.cdg-f { width: 100%; max-width: 1100px; margin: 0 0 8px; padding: 0; }
.cdg { width: 100%; max-width: 1100px; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 22px 16px; }
.cdg-i { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; min-width: 0; padding: 8px 4px; border-radius: 14px; animation: cdgIn .35s cubic-bezier(.2,.9,.3,1.1) both; animation-delay: calc(var(--n) * 25ms); } .cdg-i:active { transform: scale(.96); } .cdg-i.now { background: color-mix(in srgb, var(--ink) 8%, transparent); }
@keyframes cdgIn { from { opacity: 0; transform: translateY(8px); } }
.cdg-i b { font-size: 14px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 6px; } .cdg-i small { font-size: 12.5px; color: var(--ink3); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jc { position: relative; width: 100%; max-width: 160px; aspect-ratio: 1.1; border-radius: 4px; background: linear-gradient(135deg, rgba(255,255,255,.5), rgba(255,255,255,.12)); box-shadow: 0 2px 4px rgba(0,0,0,.3), 0 16px 30px -14px rgba(0,0,0,.85), inset 0 0 0 1px rgba(255,255,255,.35); transform: perspective(500px) rotateY(-14deg); }
.jc-art { position: absolute; top: 4%; bottom: 4%; left: 10%; right: 3%; background: #222 center/cover; } .jc-hinge { position: absolute; left: 2.5%; top: 3%; bottom: 3%; width: 5%; background: linear-gradient(90deg, rgba(255,255,255,.55), rgba(255,255,255,.15)); border-radius: 2px; } .jc-gloss { position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,255,255,.4), transparent 36%, transparent 72%, rgba(255,255,255,.12)); border-radius: 4px; }
.cdtop-l { position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); left: 12px; display: flex; gap: 8px; z-index: 2; } #cd .cdtop-l .x { position: static; }
.cdhint { margin: 6px 16px 0; font-size: 12.5px; color: var(--ink3); text-align: center; max-width: 420px; }
.cdtools { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 10px 0 2px; } .cdtools .btn { height: 36px; padding: 0 14px; font-size: 13.5px; } .cdtools .btn.on { background: var(--acc); color: var(--onacc); }
.cdlist { width: min(520px, calc(100vw - 32px)); max-height: 30vh; overflow-y: auto; margin-top: 8px; border-radius: 14px; background: color-mix(in srgb, var(--panel) 88%, transparent); box-shadow: 0 2px 4px rgba(0,0,0,.25), 0 14px 32px -14px rgba(0,0,0,.7); touch-action: pan-y; }
.cdlist ol { list-style: none; margin: 0; padding: 6px; } .cdlist button { display: flex; gap: 12px; width: 100%; padding: 10px 12px; border-radius: 10px; text-align: left; font-weight: 600; } .cdlist button:active { background: var(--line); } .cdlist span { width: 22px; text-align: right; color: var(--ink3); font-variant-numeric: tabular-nums; }
.case.open .front { transform: translateZ(1px) rotateY(-112deg); transform-origin: left center; transition: transform .6s cubic-bezier(.2,.8,.3,1); } .case .front { transition: transform .5s cubic-bezier(.2,.8,.3,1); transform-origin: left center; }
@media (min-width: 900px) { .cdg { grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); } .cdlist { position: absolute; right: 24px; top: 80px; width: 320px; max-height: calc(100vh - 300px); margin: 0; } }
#cd > * { flex-shrink: 0; } #cd.has3d { padding-bottom: calc(28px + var(--safe-b)); justify-content: space-between; } #cd.lt3d { color: #12161d; } #cd.lt3d .cap span + span, #cd.lt3d .cdt { color: rgba(18,22,29,.65); } /* dark text on the light studio */
#cd.has3d .case { height: auto !important; flex: 1 1 auto !important; min-height: 180px; width: 100% !important; } /* the 3D case gets all the room between the title and the controls */
.cd3d { position: absolute; inset: 0; width: 100% !important; height: 100% !important; display: block; touch-action: none; z-index: 0; } #cd > :not(.cd3d) { position: relative; z-index: 1; } #cd > .cdtop-l, #cd > .dsel { position: absolute; z-index: 2; } /* the studio is the whole screen */
.case { --w: 300px; --h: 264px; --d: 22px; width: var(--w); height: var(--h); perspective: 1100px; }
.case .o { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .08s linear; }
.case .f { position: absolute; backface-visibility: hidden; -webkit-backface-visibility: hidden; } .case .front { inset: 0; transform: translateZ(1px); border-radius: 4px; background: linear-gradient(135deg, rgba(255,255,255,.45), rgba(255,255,255,.1)); box-shadow: inset 0 0 0 1px rgba(255,255,255,.35); overflow: hidden; }
.case .front .cart { position: absolute; top: 3%; bottom: 3%; left: 9%; right: 2.5%; background: #222 center/cover; } .case .front .hinge { position: absolute; left: 2%; top: 2%; bottom: 2%; width: 5%; background: linear-gradient(90deg, rgba(255,255,255,.55), rgba(255,255,255,.15)); border-radius: 2px; }
.case .front .gloss { position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,255,255,.35), transparent 38%, transparent 70%, rgba(255,255,255,.1)); }
.case .cback { inset: 0; transform: rotateY(180deg) translateZ(1px); background: #15151a center/cover; border-radius: 4px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
.case .cback .bk { position: absolute; inset: 0; padding: 9% 10%; background: linear-gradient(180deg, rgba(10,10,12,.82), rgba(10,10,12,.92)); color: #f2f2f2; font-size: 10px; line-height: 1.45; text-align: left; overflow: hidden; } .case .cback .bk b { display: block; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; margin-bottom: 8px; text-align: center; } .case .cback .bk ol { margin: 0; padding-left: 16px; } .case .cback .bk small { position: absolute; left: 10%; bottom: 6%; font-size: 9px; opacity: .7; } .case .cback.kit .bk { display: none; }
.cdc { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 22px calc(22px + var(--safe-b)); }
.cdc input { width: 100%; accent-color: var(--acc); } .cdt { display: flex; justify-content: space-between; font-size: 12px; color: var(--ink3); margin-top: 2px; }
.cdb { display: flex; justify-content: center; align-items: center; gap: 30px; margin-top: 8px; } .cdb button { width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; color: var(--ink); background: var(--btn); box-shadow: var(--btnsh); } .cdb .pp { width: 66px; height: 66px; background: var(--acc); color: var(--onacc); }
.cap.cap-top { margin: 56px 0 2vh; } .cap { margin-top: 5vh; min-height: 2.7em; text-align: center; font-weight: 700; font-size: clamp(15px, 4.2vw, 20px); line-height: 1.35; } .cap span { display: block; } .cap span + span { font-weight: 400; color: var(--ink2); font-size: .85em; }
/* ---------- Now Playing ---------- */
#np { position: fixed; inset: 0; z-index: 18; background: var(--bg); background-image: var(--bgimg); display: flex; flex-direction: column; padding: calc(12px + env(safe-area-inset-top, 0px)) 22px calc(26px + var(--safe-b)); animation: up .22s ease-out; }
#np .nptop { display: flex; align-items: center; justify-content: space-between; } #np .nptop small { color: var(--ink3); font-weight: 700; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }
#np .npart { width: min(84vw, 380px, 44vh); aspect-ratio: 1; margin: 4vh auto 3vh; border-radius: 18px; background: var(--panel2) center/cover; box-shadow: 0 30px 60px -28px #000; }
#np h2 { margin: 0; font-size: 22px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } #np p { margin: 2px 0 0; color: var(--ink2); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
#np input[type=range] { width: 100%; margin: 22px 0 2px; accent-color: var(--acc); height: 28px; } #np .npt { display: flex; justify-content: space-between; font-size: 12px; color: var(--ink3); font-variant-numeric: tabular-nums; }
#np .npb { display: flex; align-items: center; justify-content: center; gap: 28px; margin-top: 14px; } #np .npb button { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; color: var(--ink); background: var(--btn); box-shadow: var(--btnsh); } #np .npb button svg { width: 22px; height: 22px; } #np .npb .pp { width: 76px; height: 76px; background: var(--acc); color: var(--onacc); } #np .npb .pp svg { width: 28px; height: 28px; }
#np .npx { display: flex; justify-content: center; gap: 10px; margin-top: auto; padding-top: 18px; }
/* ---------- misc ---------- */
.empty { text-align: center; color: var(--ink2); padding: 60px 10px; } .faint { color: var(--ink3); }
.signin { text-align: center; padding-top: 16vh; } .signin h1 { font-size: 30px; margin: 10px 0 6px; } .signin p { color: var(--ink2); margin: 0 0 22px; }
.search { display: flex; align-items: center; gap: 8px; height: 46px; padding: 0 14px; border-radius: 14px; background: var(--btn); box-shadow: var(--btnsh); margin-bottom: 14px; } .search input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: var(--ink); font: inherit; font-size: 16px; }
.av { display: grid; place-items: center; border-radius: 50%; object-fit: cover; background: var(--panel2); color: var(--ink); font-weight: 800; flex: none; }
.acc-top { display: flex; align-items: center; gap: 16px; margin: 6px 0 22px; } .acc-top h2 { margin: 0; font-size: 22px; } .acc-top p { margin: 2px 0 0; color: var(--ink2); }
.fld { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--ink3); } .inrow { display: flex; align-items: center; gap: 4px; height: 46px; padding: 0 14px; border-radius: 12px; background: var(--panel2); color: var(--ink2); font-size: 16px; text-transform: none; letter-spacing: 0; font-weight: 700; }
.inrow input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: var(--ink); font: inherit; font-size: 16px; } .lab { margin: 18px 0 8px; font-size: 12px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--ink3); }
.rolechips { display: flex; flex-wrap: wrap; gap: 8px; }
.acc-box { margin-top: 18px; padding: 14px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); } .acc-box p { margin: 4px 0 0; color: var(--ink2); font-size: 13.5px; }
.msg { min-height: 20px; margin-top: 8px; text-align: center; font-size: 13.5px; } .msg.ok { color: var(--ok); } .msg.bad { color: #ff6b6b; }
.toast { position: fixed; left: 50%; bottom: calc(140px + var(--safe-b)); transform: translateX(-50%); background: var(--acc); color: var(--onacc); padding: 10px 16px; border-radius: 12px; font-weight: 700; z-index: 50; max-width: 90vw; text-align: center; }
.sec-h { margin: 22px 0 10px; font-size: 17px; font-weight: 800; }
/* ---------- Song Details sheet (bh-details): the ⋯ on a project song ---------- */
#dsw { position: fixed; inset: 0; z-index: 35; background: rgba(0,0,0,.5); display: flex; align-items: flex-end; justify-content: center; }
.dsw-box { position: relative; width: 100%; max-height: calc(100% - 28px - env(safe-area-inset-top, 0px)); overflow-y: auto; overscroll-behavior: contain; border-radius: 22px 22px 0 0; background: var(--panel); background-color: var(--bg); background-image: var(--bgimg); box-shadow: 0 -10px 40px rgba(0,0,0,.45); padding-bottom: var(--safe-b); }
.dsw-box.dsw-in { animation: up .22s ease-out; }
.dsw-l { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 58px 22px 22px; text-align: center; border-bottom: 1px solid var(--line); }
.dsw-x { position: absolute; left: 14px; top: 14px; }
.dsw-title { margin: 0; font-size: 24px; font-weight: 800; line-height: 1.2; color: var(--ink); overflow-wrap: anywhere; }
.dsw-meta { margin: 0; font-size: 16px; font-weight: 700; color: var(--ink2); }
.dsw-wave { display: block; width: 100%; height: 86px; margin: 10px 0 0; color: var(--ink3); --on: var(--acc); touch-action: none; cursor: pointer; }
.dsw-file { margin: 0; max-width: 100%; font: 13.5px/1.5 ui-monospace, Menlo, Consolas, monospace; color: var(--ink3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsw-more { height: 38px; padding: 0 18px; font-size: 14px; margin-top: 4px; }
.dsw-r { display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 22px; }
.dsw-h { margin: 4px 4px 0; font-size: 13px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--ink2); }
.dsw-card { border-radius: 14px; background: var(--panel); border: 1px solid var(--line); overflow: hidden; }
.dsw-row, .dsw-share > button:first-child { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 52px; padding: 0 16px; text-align: left; font-size: 16px; font-weight: 700; color: var(--ink); }
.dsw-row + .dsw-row { border-top: 1px solid var(--line); } .dsw-row:active { background: var(--panel2); }
.dsw-row > svg, .dsw-share > button:first-child > svg { flex: none; color: var(--ink2); } .dsw-row > span, .dsw-share span { flex: 1; min-width: 0; }
.dsw-row > small { font-size: 14px; font-weight: 600; color: var(--ink2); } .dsw-row > svg:last-child:not(:first-child) { color: var(--ink3); }
.dsw-share { padding: 0 10px 0 0; } .dsw-share > button:first-child { padding-right: 6px; } .dsw-share .btn { height: 36px; padding: 0 14px; font-size: 13.5px; flex: none; }
.dsw-s { display: flex; flex-direction: column; gap: 14px; padding: 14px 18px calc(22px + var(--safe-b)); }
.dsw-top { display: flex; justify-content: space-between; } .dsw-sub { margin: -6px 0 0; font-size: 15px; color: var(--ink2); }
.dsw-chips { display: flex; flex-wrap: wrap; gap: 10px; } .dsw-chip { display: inline-flex; align-items: center; height: 38px; padding: 0 16px; border-radius: 999px; background: var(--btn); box-shadow: var(--btnsh); font-size: 15px; font-weight: 700; color: var(--ink); }
.dsw-tech { display: flex; flex-wrap: wrap; gap: 4px 18px; margin: 0; min-height: 21px; font: 14px/1.5 ui-monospace, Menlo, Consolas, monospace; color: var(--ink2); }
.dsw-player { display: flex; align-items: center; gap: 16px; } .dsw-player .dsw-wave { flex: 1; min-width: 0; height: 64px; margin: 0; } .dsw-play { flex: none; width: 56px; height: 56px; } .dsw-play:disabled { opacity: .45; }
.dsw-vlist { display: flex; flex-direction: column; gap: 14px; padding-top: 8px; }
.dsw-ver { position: relative; display: flex; align-items: center; gap: 6px; padding: 0 8px 0 16px; min-height: 66px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); }
.dsw-ver.on { border: 2px solid var(--acc); }
.dsw-vtag { position: absolute; left: 14px; top: 0; transform: translateY(-50%); padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 800; letter-spacing: .04em; line-height: 17px; color: var(--onacc); background: var(--acc); }
.dsw-vmain { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; padding: 13px 0 11px; } .dsw-vmain b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 15px/1.35 ui-monospace, Menlo, Consolas, monospace; } .dsw-vmain small { font-size: 13.5px; color: var(--ink2); }
.dsw-vm { background: none; box-shadow: none; color: var(--ink); }
.dsw-foot { display: flex; flex-direction: column; gap: 10px; padding-top: 4px; } .dsw-wide { width: 100%; height: 50px; font-size: 16px; }
.dsw-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } .dsw-stat { display: flex; flex-direction: column; gap: 2px; padding: 15px 16px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); } .dsw-stat b { font-size: 23px; } .dsw-stat span { font-size: 14px; font-weight: 600; color: var(--ink2); }
.dsw-note { padding: 14px 16px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); font-size: 16px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.songs li.has-more { grid-template-columns: minmax(0, 1fr) 36px 40px; } .songs .smore { width: 40px; height: 40px; display: grid; place-items: center; color: var(--ink2); }
@media (min-width: 900px) {
  #dsw { left: var(--side); align-items: center; }
  .dsw-box { width: min(900px, calc(100% - 48px)); max-height: calc(100% - 48px); border-radius: 22px; padding-bottom: 0; } .dsw-box.dsw-s { width: min(580px, calc(100% - 48px)); padding: 16px 24px 24px; }
  .dsw-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 560px; }
  .dsw-l { justify-content: center; padding: 72px 32px 40px; border-bottom: 0; border-right: 1px solid var(--line); } .dsw-wave { height: 104px; }
  .dsw-r { padding: 24px; background: color-mix(in srgb, var(--panel2) 45%, transparent); } .dsw-row:hover { background: var(--panel2); }
}
</style></head><body>
<main id="view"></main>
<div id="mini" hidden></div>
<nav id="nav"></nav>
<div id="np" hidden></div><div id="cd" hidden></div><div id="sheet" hidden></div>
<audio id="audio" preload="metadata"></audio>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script>
firebase.initializeApp(${JSON.stringify(cfg)});
const auth = firebase.auth(), $ = s => document.querySelector(s), A = $('#audio'), V = $('#view');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const I = { // 2D icons
  mp: '<svg width="44" height="44" viewBox="0 0 100 100" aria-hidden="true"><path d="M50.73 81.62 L49.15 80.91 L47.57 80.14 L46.00 79.31 L44.43 78.42 L42.87 77.47 L41.33 76.47 L39.81 75.41 L38.31 74.30 L36.83 73.13 L35.38 71.92 L33.96 70.67 L32.57 69.37 L31.22 68.04 L29.90 66.67 L28.63 65.26 L27.40 63.82 L26.22 62.35 L25.08 60.86 L24.00 59.35 L22.97 57.82 L22.00 56.27 L21.08 54.70 L20.22 53.13 L19.42 51.55 L18.69 49.97 L18.02 48.39 L17.41 46.81 L16.88 45.24 L16.41 43.68 L16.01 42.13 L15.67 40.60 L15.41 39.09 L15.22 37.59 L15.10 36.13 L15.06 34.69 L15.08 33.29 L15.18 31.91 L15.34 30.58 L15.58 29.28 L15.89 28.03 L16.27 26.83 L16.72 25.67 L17.23 24.56 L17.82 23.50 L18.47 22.49 L19.18 21.55 L19.96 20.66 L20.79 19.83 L21.69 19.06 L22.65 18.36 L23.66 17.72 L24.73 17.15 L25.84 16.64 L27.01 16.21 L28.23 15.84 L29.48 15.54 L30.79 15.31 L32.13 15.16 L33.50 15.07 L34.91 15.06 L36.36 15.12 L37.83 15.25 L39.32 15.45 L40.84 15.72 M49.27 18.38 L50.85 19.09 L52.43 19.86 L54.00 20.69 L55.57 21.58 L57.13 22.53 L58.67 23.53 L60.19 24.59 L61.69 25.70 L63.17 26.87 L64.62 28.08 L66.04 29.33 L67.43 30.63 L68.78 31.96 L70.10 33.33 L71.37 34.74 L72.60 36.18 L73.78 37.65 L74.92 39.14 L76.00 40.65 L77.03 42.18 L78.00 43.73 L78.92 45.30 L79.78 46.87 L80.58 48.45 L81.31 50.03 L81.98 51.61 L82.59 53.19 L83.12 54.76 L83.59 56.32 L83.99 57.87 L84.33 59.40 L84.59 60.91 L84.78 62.41 L84.90 63.87 L84.94 65.31 L84.92 66.71 L84.82 68.09 L84.66 69.42 L84.42 70.72 L84.11 71.97 L83.73 73.17 L83.28 74.33 L82.77 75.44 L82.18 76.50 L81.53 77.51 L80.82 78.45 L80.04 79.34 L79.21 80.17 L78.31 80.94 L77.35 81.64 L76.34 82.28 L75.27 82.85 L74.16 83.36 L72.99 83.79 L71.77 84.16 L70.52 84.46 L69.21 84.69 L67.87 84.84 L66.50 84.93 L65.09 84.94 L63.64 84.88 L62.17 84.75 L60.68 84.55 L59.16 84.28" fill="none" stroke="currentColor" stroke-width="6.6" stroke-linecap="butt"/><ellipse cx="50.00" cy="50.00" rx="4.4" ry="2.9" transform="rotate(45 50.00 50.00)" fill="currentColor"/></svg>', // the Compass Music Player logo (same as the desktop)
  logo: '<svg width="30" height="30" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><circle cx="32" cy="32" r="22"/><path d="M41 23 35.5 35.5 23 41l5.5-12.5z" fill="currentColor" stroke="none"/><circle cx="32" cy="32" r="3" fill="var(--bg)" stroke="none"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
  next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M5 5v14l10-7zM17 5h2v14h-2z"/></svg>', prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 5v14L9 12zM5 5h2v14H5z"/></svg>',
  more: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  dl: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>',
  cd: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>',
  lib: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4v16M9 4v16M14 4l6 16"/></svg>',
  store: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  grid: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
  list: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  sort: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chevL: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>', chevR: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  pin: '<svg class="pin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/></svg>',
  seal: '<svg class="seal" width="14" height="14" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#0b0b0c" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
const song = n => n.split(/[\\/]/).pop().replace(/\\.[^.]+$/, '').replace(/^\\d+\\s*[-.]?\\s*/, ''), isImg = n => /^cover\\./i.test(n);
const coverUrl = id => '/v1/store/' + encodeURIComponent(id) + '/cover', MOVIE = 'sxteen-ways-movie';
let st = { tab: 'library', chip: localStorage.getItem('chip') === 'albums' ? 'albums' : 'projects', /* two choices only: Projects or Albums */ sort: localStorage.getItem('sort') || 'recent', layout: localStorage.getItem('layout') || 'grid', mine: null, store: null, cloud: null, open: null, proj: null, folder: null, acct: false, q: '' };
let Q = { list: [], i: -1, rel: null, t: null };
const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2600); };
async function api(path, body) { const u = auth.currentUser; const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { ...(u ? { Authorization: 'Bearer ' + await u.getIdToken() } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Error ' + r.status); return j; }
async function loadMine() { st.mine = auth.currentUser ? (await api('/v1/tokens')).tokens : []; applyTheme(); }
async function loadStore() { st.store = (await api('/v1/store')).releases; }

/* ---------- themes: the desktop's Movie, Crystal and Classic, light or dark ---------- */
const THEMES = [['dk', 'Movie', ['#0b0f17', '#c9ced6', '#3a7be0']], ['crystal', 'Crystal', ['#7da2ff', '#e7b6ff', '#1b2236']], ['classic', 'Classic', ['#131315', '#27272b', '#f4f4f2']]];
const ownsMovie = () => (st.mine || []).some(t => t.release === MOVIE);
const themeOk = k => k !== 'dk' || ownsMovie();
function themePick() { const loc = localStorage.getItem('skin'), pr = (st.prof || {}).skin; for (const k of [loc, pr]) if (k && THEMES.some(t => t[0] === k) && themeOk(k)) return k; return ownsMovie() ? 'dk' : 'crystal'; }
function tonePick() { const loc = localStorage.getItem('tone'), pr = (st.prof || {}).tone; const k = loc || pr || 'auto'; return k === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : k; }
function applyTheme() { const r = document.documentElement; r.dataset.skin = themePick(); r.dataset.tone = tonePick(); const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(r).getPropertyValue('--bg').trim() || '#0b0b0c'; }
matchMedia('(prefers-color-scheme: light)').addEventListener && matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
applyTheme();

/* ---------- profile (shared with the desktop) ---------- */
const FS = 'https://firestore.googleapis.com/v1/projects/' + ${JSON.stringify(cfg.projectId)} + '/databases/(default)/documents';
const ROLES = [['listener', 'Listener'], ['artist', 'Artist'], ['producer', 'Producer'], ['manager', 'Manager']];
async function fsReq(path, opt = {}) { const r = await fetch(FS + path, { ...opt, headers: { Authorization: 'Bearer ' + await auth.currentUser.getIdToken(), 'Content-Type': 'application/json' } }); const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error((j.error && j.error.message) || 'Error ' + r.status); e.status = r.status; throw e; } return j; }
const profKey = () => 'compass.prof.' + auth.currentUser.uid;
const profCache = () => { try { return JSON.parse(localStorage.getItem(profKey()) || 'null'); } catch (e) { return null; } };
const profKeep = p => { try { localStorage.setItem(profKey(), JSON.stringify(p)); } catch (e) { } };
function report(what, e) { api('/v1/log', { app: 'web', what, detail: String((e && (e.status ? e.status + ' ' : '') + (e.message || e)) || '') }).catch(() => {}); }
async function nameFromList() { const r = await fsReq(':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'usernames' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: auth.currentUser.uid } } } } }) });
  const names = (Array.isArray(r) ? r : []).filter(x => x.document && ((x.document.fields || {}).held || {}).stringValue !== '1').map(x => ({ n: x.document.name.split('/').pop(), at: ((x.document.fields || {}).at || {}).stringValue || '' })); const prev = (profCache() || {}).username; if (prev && names.some(x => x.n === prev)) return prev; names.sort((a, b) => a.at.localeCompare(b.at) || a.n.localeCompare(b.n)); return names.length ? names[0].n : null; } // reserved names are never shown as yours
async function loadProfile() { const u = auth.currentUser; st.profErr = null;
  for (let i = 0; i < 3; i++) { try { const j = await fsReq('/users/' + u.uid); st.prof = Object.fromEntries(Object.entries(j.fields || {}).map(([k, v]) => [k, v.stringValue ?? null])); profKeep(st.prof); break; } catch (e) { if (e.status === 404) { st.prof = {}; profKeep(st.prof); break; } /* no profile on the server is the truth (new account or a reset): never bring back an old copy from this phone */ st.profErr = e; if (i < 2) await new Promise(r => setTimeout(r, 700 * (i + 1))); } }
  if (st.profErr) { report('profile-read', st.profErr); st.prof = profCache() || {}; }
  /* no guessing a username from the names this account holds: reserved names would show up as yours. With no username the app asks for one. */
  applyTheme(); return st.prof; }
async function saveProfile(p) { const u = auth.currentUser, f = { ...p, name: p.name || u.displayName || '', email: u.email || '', photo: u.photoURL || '', updated: new Date().toISOString() }, keys = Object.keys(f).filter(k => f[k] != null);
  await fsReq('/users/' + u.uid + '?' + keys.map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', body: JSON.stringify({ fields: Object.fromEntries(keys.map(k => [k, { stringValue: String(f[k]).slice(0, 200) }])) }) }).catch(e => { report('profile-save', e); throw e; }); Object.assign(st.prof, f); profKeep(st.prof); }
async function claimName(raw) { const n = String(raw || '').trim().replace(/^@+/, '').toLowerCase(); if (!/^[a-z0-9_.]{2,20}$/.test(n)) throw new Error('Use 2 to 20 letters, numbers, _ or .'); if (n === st.prof.username) return n;
  try { await fsReq('/usernames?documentId=' + encodeURIComponent(n), { method: 'POST', body: JSON.stringify({ fields: { uid: { stringValue: auth.currentUser.uid }, at: { stringValue: new Date().toISOString() } } }) }); }
  catch (e) { if (e.status === 409) { let mine = false; try { const d = await fsReq('/usernames/' + encodeURIComponent(n)); mine = d.fields && d.fields.uid && d.fields.uid.stringValue === auth.currentUser.uid; } catch (x) { } if (!mine) throw new Error('@' + n + ' is taken'); } else throw new Error(e.status === 403 ? '@' + n + ' is reserved' : e.message); }
  const old = st.prof.username; await saveProfile({ username: n }); if (old) fsReq('/usernames/' + encodeURIComponent(old), { method: 'DELETE' }).catch(() => {}); return n; }
const avatar = (sz = 34) => { const u = auth.currentUser; if (!u) return '<span class="av" style="width:' + sz + 'px;height:' + sz + 'px">' + I.user + '</span>';
  return u.photoURL ? '<img class="av" src="' + esc(u.photoURL) + '" alt="" referrerpolicy="no-referrer" style="width:' + sz + 'px;height:' + sz + 'px">' : '<span class="av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc((u.displayName || u.email || '?')[0].toUpperCase()) + '</span>'; };

/* ---------- cloud library (the desktop syncs it; the phone reads it) ---------- */
async function loadCloud() { const [lib, info] = await Promise.all([api('/v1/cloud/library'), api('/v1/cloud')]); st.cloud = lib.empty ? { cols: [], tracks: [] } : lib; st.cinfo = info; st.clinks = st.clinks || {};
  await links(st.cloud.cols.map(c => c.cover && 'art:' + c.cover).filter(Boolean)).catch(() => {}); }
const tkey = t => (t.ver && (t.versions || []).some(v => v.id === t.ver)) ? t.ver : t.id;
async function links(keys, fresh) { st.clinks = st.clinks || {}; st.clinkAt = st.clinkAt || {}; const old = Date.now() - 5 * 3600e3; /* cloud links last 6 hours: older ones are fetched again */ const need = keys.filter(k => k && (fresh || !st.clinks[k] || (st.clinkAt[k] || 0) < old)); if (need.length) { const r = await api('/v1/cloud/links', { keys: need }); Object.assign(st.clinks, r.links); const now = Date.now(); for (const k of Object.keys(r.links || {})) st.clinkAt[k] = now; } return st.clinks; }
const colArt = c => { const k = c && c.cover ? 'art:' + c.cover : null; return k && (st.clinks || {})[k] ? "background-image:url('" + st.clinks[k] + "')" : c ? 'background:linear-gradient(135deg,hsl(' + ((c.h1 || 200) % 360) + ' 45% 35%),hsl(' + ((c.h2 || 260) % 360) + ' 45% 22%))' : ''; };
const colOf = id => (st.cloud && st.cloud.cols || []).find(c => c.id === id);
const colTracks = c => (c.tracks || []).map(id => st.cloud.tracks.find(t => t.id === id)).filter(Boolean);
const verified = c => !!(c.srvTok || c.verified);
function discGroups(c, T) { const D = Array.isArray(c.discs) ? c.discs : []; if (D.length < 2) return [{ name: '', list: T }]; const of = c.discOf || {}, first = D[0].id;
  return D.map((d, i) => ({ name: d.name || 'Disc ' + (i + 1), list: T.filter(t => (D.some(x => x.id === of[t.id]) ? of[t.id] : first) === d.id) })).filter(g => g.list.length); }
function fileDiscs(files) { const m = new Map(); for (const f of files) { const k = (/^(dis[ck]\s*\d+|cd\s*\d+)[\\/]/i.exec(f) || [])[1] || ''; if (!m.has(k)) m.set(k, []); m.get(k).push(f); } return m.size < 2 ? [{ name: '', list: files }] : [...m].map(([k, list]) => ({ name: k.replace(/^dis[ck]\s*/i, 'Disc ').replace(/^cd\s*/i, 'Disc '), list })); }

/* everything in your Library, as cards: digital albums (owned copies), local albums, projects and folders */
function items() { const out = [], cols = (st.cloud && st.cloud.cols) || [], inFolder = new Set(cols.filter(c => c.type === 'folder').flatMap(f => f.kids || []));
  for (const t of st.mine || []) out.push({ kind: 'dig', id: t.release, title: t.title, sub: t.artist, art: "background-image:url('" + coverUrl(t.release) + "')", seal: 1, when: t.minted || 0, grp: 'albums' });
  for (const c of cols) { if (c.archived || c.cdOnly || c.example || (c.mine && verified(c)) || (inFolder.has(c.id) && !st.folder)) continue; if (st.folder && !(colOf(st.folder).kids || []).includes(c.id)) continue;
    if (c.type === 'folder') { const ks = (c.kids || []).map(colOf).filter(Boolean); out.push({ kind: 'folder', id: c.id, title: c.name, sub: ks.length + (ks.length === 1 ? ' item' : ' items'), kids: ks, pin: c.pinned, when: c.created || 0, grp: 'projects' }); continue; }
    const n = (c.tracks || []).length; out.push({ kind: 'col', id: c.id, title: c.name, sub: (c.artists && c.artists[0]) || (c.mine ? 'Album' : n + (n === 1 ? ' song' : ' songs')), art: colArt(c), pin: c.pinned, when: c.created || 0, grp: c.mine ? 'albums' : 'projects', off: c.inCloud === false }); }
  if (st.folder) return out.filter(x => x.kind !== 'dig');
  return out; }
const sorted = L => { const by = st.sort; return [...L].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (by === 'name' ? a.title.localeCompare(b.title) : by === 'artist' ? (a.sub || '').localeCompare(b.sub || '') : (b.when || 0) - (a.when || 0))); };
function artHTML(x, cls) { if (x.kind === 'folder') { const k = x.kids.slice(0, 4); while (k.length < 4) k.push(null); return '<span class="' + cls + ' coll">' + k.map(c => '<i style="' + (c ? colArt(c) : '') + '"></i>').join('') + '</span>'; } return '<span class="' + cls + '" style="' + x.art + '">' + (x.off ? '<i class="dlb" title="On your computer, not in the cloud yet">' + I.dl + '</i>' : '') + '</span>'; }
function cardHTML(x) { const sub = (x.pin ? I.pin : '') + '<span>' + esc(x.sub || '') + '</span>', key = 'data-k="' + x.kind + ':' + esc(x.id) + '"';
  if (st.layout === 'list') return '<div class="row"><button ' + key + ' data-open="1" style="display:contents">' + artHTML(x, 'art') + '<span style="min-width:0;text-align:left"><b>' + esc(x.title) + (x.seal ? ' ' + I.seal : '') + '</b><small>' + sub + '</small></span></button><button class="more" ' + key + ' data-more="1" aria-label="More">' + I.more + '</button></div>';
  return '<div class="card"><div class="aw"><button ' + key + ' data-open="1" style="display:block;width:100%">' + artHTML(x, 'art') + '</button>' + (x.kind !== 'folder' ? '<button class="pbtn" ' + key + ' data-playk="1" aria-label="Play ' + esc(x.title) + '">' + I.play + '</button>' : '') + '</div><div class="meta"><button ' + key + ' data-open="1" style="text-align:left;min-width:0"><b>' + esc(x.title) + (x.seal ? ' ' + I.seal : '') + '</b><small>' + sub + '</small></button><button class="more" ' + key + ' data-more="1" aria-label="More">' + I.more + '</button></div></div>'; }
const findItem = k => { const [kind, ...r] = k.split(':'), id = r.join(':'); return items().find(x => x.kind === kind && x.id === id) || (st.store || []).map(s => ({ kind: 'store', id: s.id, title: s.title, sub: s.artist })).find(x => kind === 'store' && x.id === id); };

/* ---------- screens ---------- */
const header = (title, extra = '') => '<div class="top"><span class="logo">' + I.mp + '</span><h1>' + esc(title) + '</h1>' + extra + '<button class="ib" data-go="search" aria-label="Search">' + I.search + '</button><button class="ib" data-settings="1" aria-label="Settings">' + I.gear + '</button></div>';
let cdHeld = false, cdHoldT = 0;
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('nav [data-go="cd"]'); if (!b) return; cdHeld = false; clearTimeout(cdHoldT); cdHoldT = setTimeout(() => { cdHeld = true; if (navigator.vibrate) navigator.vibrate(12); openDiscs(); }, 450); }, true);
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(cdHoldT), true));
function renderNav() { const t = [['search', I.search.replace('20', '22').replace('20', '22'), 'Search'], ['library', I.lib, 'Library'], ['cd', I.mp, ''], ['store', I.store, 'Store'], ['account', I.user, 'You']];
  $('#nav').innerHTML = t.map(([k, ic, l]) => '<button data-go="' + k + '" class="' + (k === 'cd' ? 'mid' : '') + (st.tab === k && !st.acct || (k === 'account' && st.acct) ? ' on' : '') + '" aria-label="' + (l || 'CD Player') + '">' + ic + '<span>' + (l || 'CD Player') + '</span></button>').join(''); }
function render() { renderNav(); mini();
  if (st.acct) return renderAccount();
  if (st.proj) return renderProject(st.proj);
  if (st.open) return renderAlbum();
  if (st.tab === 'store') return renderStore();
  if (st.tab === 'search') return renderSearch();
  if (!auth.currentUser) { V.innerHTML = header('Music Player') + '<div class="signin"><h1>Compass</h1><p>Your albums and projects, anywhere.</p><button class="btn" id="si">Sign in with Google</button></div>'; $('#si').onclick = signIn; return; }
  if (!st.mine || !st.cloud) { V.innerHTML = header('Music Player') + '<div class="empty">Loading…</div>'; Promise.all([st.mine ? 0 : loadMine(), st.cloud ? 0 : loadCloud().catch(e => { report('cloud-read', e); st.cloud = { cols: [], tracks: [] }; })]).then(render).catch(e => { V.innerHTML = header('Music Player') + '<div class="empty">' + esc(e.message) + '</div>'; }); return; }
  renderLibrary(); }
function renderLibrary() {
  const f = st.folder && colOf(st.folder), all = items(), chips = [['projects', 'Projects'], ['albums', 'Albums']];
  let L = f ? all : all.filter(x => x.grp === (st.chip === 'albums' ? 'albums' : 'projects'));
  L = f ? sorted(L) : st.chip === 'albums' ? [...sorted(L.filter(x => x.kind === 'dig')), ...sorted(L.filter(x => x.kind !== 'dig'))] : sorted(L); /* albums: digital albums first, then local ones */ const sortName = { recent: 'Recents', name: 'Name', artist: 'Artist' }[st.sort];
  V.innerHTML = (f ? '<button class="back" data-up="1">' + I.chevL + ' Library</button>' + '<div class="top"><h1>' + esc(f.name) + '</h1></div>' : header('Music Player'))
    + (f ? '' : '<div class="chips">' + chips.map(([k, l]) => '<button class="chip' + (st.chip === k ? ' on' : '') + '" data-chip="' + k + '">' + l + '</button>').join('') + '</div>')
    + '<div class="sortrow"><button data-sort="1">' + I.sort + ' ' + sortName + '</button><button data-layout="1" aria-label="Show as ' + (st.layout === 'grid' ? 'a list' : 'a grid') + '">' + (st.layout === 'grid' ? I.list : I.grid) + '</button></div>'
    + (L.length ? '<div class="' + (st.layout === 'grid' ? 'grid' : 'list') + '">' + L.map(cardHTML).join('') + '</div>' : '<div class="empty"><p><b>Nothing here yet</b></p><p>Albums you get from the Store and the projects in your cloud library show up here. Turn on the cloud library in the Compass desktop app to see your projects.</p></div>')
    + (st.cinfo && st.cinfo.limit && !f ? '<p class="faint" style="text-align:center;font-size:12.5px;margin-top:22px">Cloud: ' + (st.cinfo.bytes / 1024 ** 3).toFixed(2) + ' GB of ' + (st.cinfo.limit / 1024 ** 3).toFixed(0) + ' GB</p>' : ''); }
function renderSearch() { const q = st.q.trim().toLowerCase(), L = q ? items().filter(x => (x.title + ' ' + (x.sub || '')).toLowerCase().includes(q)) : [], S = q && st.store ? st.store.filter(r => (r.title + ' ' + r.artist).toLowerCase().includes(q)) : [];
  if (!st.store) loadStore().then(() => st.tab === 'search' && render()).catch(() => {}); if (auth.currentUser && (!st.mine || !st.cloud)) { Promise.all([st.mine ? 0 : loadMine(), st.cloud ? 0 : loadCloud().catch(() => { st.cloud = { cols: [], tracks: [] }; })]).then(() => st.tab === 'search' && render()); }
  V.innerHTML = header('Search') + '<label class="search">' + I.search + '<input id="sq" type="search" placeholder="Albums, projects, artists" value="' + esc(st.q) + '" autocomplete="off"></label>'
    + (q ? (L.length ? '<p class="sec-h">Your Library</p><div class="list">' + L.map(x => cardHTML({ ...x })).join('') + '</div>' : '') + (S.length ? '<p class="sec-h">Store</p><div class="list">' + S.map(r => '<div class="row"><button data-store="' + esc(r.id) + '" style="display:contents"><span class="art" style="background-image:url(\\'' + coverUrl(r.id) + '\\')"></span><span style="min-width:0;text-align:left"><b>' + esc(r.title) + '</b><small>' + esc(r.artist) + '</small></span></button><span></span></div>').join('') + '</div>' : '') + (!L.length && !S.length ? '<div class="empty">No matches.</div>' : '') : '<div class="empty faint">Search your Library and the Store.</div>');
  const inp = $('#sq'); inp.oninput = () => { st.q = inp.value; const p = inp.selectionStart; render(); const n = $('#sq'); n.focus(); try { n.setSelectionRange(p, p); } catch (e) { } }; if (!q) inp.focus(); }
const lay = st.layout;
function renderStore() {
  if (!st.store) { V.innerHTML = header('Store') + '<div class="empty">Loading…</div>'; loadStore().then(render).catch(e => { V.innerHTML = header('Store') + '<div class="empty">' + esc(e.message) + '</div>'; }); return; }
  const byArtist = {}; for (const r of st.store) (byArtist[r.artist] = byArtist[r.artist] || []).push(r);
  V.innerHTML = header('Store') + (st.store.length ? Object.entries(byArtist).map(([a, rs]) => '<p class="sec-h">' + esc(a) + '</p><div class="grid">' + rs.map(r => '<div class="card"><button data-store="' + esc(r.id) + '" style="display:block;width:100%"><span class="art" style="background-image:url(\\'' + coverUrl(r.id) + '\\')"></span></button><div class="meta"><button data-store="' + esc(r.id) + '" style="text-align:left;min-width:0"><b>' + esc(r.title) + ((st.mine || []).some(t => t.release === r.id) ? ' ' + I.seal : '') + '</b><small>' + (r.free ? 'Free' : '$' + (r.price / 100).toFixed(2)) + '</small></button></div></div>').join('') + '</div>').join('') : '<div class="empty">Nothing in the Store yet.</div>'); }
function renderAlbum() {
  const id = st.open, own = (st.mine || []).find(t => t.release === id), rel = (st.store || []).find(r => r.id === id);
  if (!own && !rel && !st.store) { loadStore().then(render); V.innerHTML = '<div class="empty">Loading…</div>'; return; }
  const title = own ? own.title : rel ? rel.title : '', artist = own ? own.artist : rel ? rel.artist : '', songs = own ? own.files.filter(n => !isImg(n)) : rel ? (rel.songs || []) : [];
  V.innerHTML = '<button class="back" data-back="1">' + I.chevL + ' ' + (st.tab === 'store' ? 'Store' : st.tab === 'search' ? 'Search' : 'Library') + '</button><div class="alb"><span class="art" style="background-image:url(\\'' + coverUrl(id) + '\\')"></span><h2>' + esc(title) + '</h2><p>' + esc(artist) + '</p>'
    + (own ? '<p style="color:var(--ok)">' + I.seal + ' Verified digital album' + (own.no ? ' · #' + own.no + ' of ' + (own.size || '∞') : '') + '</p>' : '')
    + '<div class="acts">' + (own ? '<button class="rkey" id="dla" aria-label="Download" title="Download">' + I.dl + '</button><button class="rplay" id="pl" aria-label="Play" title="Play">' + I.play.replace(/width="\\d+" height="\\d+"/, 'width="22" height="22"') + '</button><button class="rkey cdk" id="cdv" aria-label="CD Player" title="CD Player">' + I.mp.replace(/width="\\d+" height="\\d+"/, 'width="22" height="22"') + '<span>CD</span></button>' : rel && rel.free ? '<button class="btn" id="get">' + (auth.currentUser ? 'Get · Free' : 'Sign in to get it') + '</button>' : rel ? '<button class="btn ghost" disabled>$' + (rel.price / 100).toFixed(2) + ' · coming soon</button>' : '') + '</div>'
    + fileDiscs(songs).map(g => (g.name ? '<p class="disc-h"><button class="disc-play" data-song="' + songs.indexOf(g.list[0]) + '"' + (own ? '' : ' disabled') + ' aria-label="Play ' + esc(g.name) + '">' + I.mp + '</button>' + esc(g.name) + '</p>' : '') + '<ol class="songs">' + g.list.map((n, k) => { const i = songs.indexOf(n); return '<li class="' + (Q.rel === id && Q.i === i ? 'on' : '') + '"><button data-song="' + i + '"' + (own ? '' : ' disabled') + '><span>' + (k + 1) + '</span><b>' + esc(song(n.split(/[\\/]/).pop())) + '</b><span></span></button>' + (own ? '<button class="sdl" data-sdl="' + i + '" aria-label="Download ' + esc(song(n)) + '">' + I.dl + '</button>' : '<span></span>') + '</li>'; }).join('') + '</ol>').join('') + '</div>';
  if (own) { $('#pl').onclick = () => playAlbum(own, 0); $('#cdv').onclick = () => openCD(discFor('dig:' + id)); $('#dla').onclick = () => downloadAlbum(own); V.querySelectorAll('[data-song]').forEach(b => b.onclick = () => playAlbum(own, +b.dataset.song)); V.querySelectorAll('[data-sdl]').forEach(b => b.onclick = () => downloadDigital(own, [songs[+b.dataset.sdl]])); }
  const g = $('#get'); if (g) g.onclick = async () => { if (!auth.currentUser) return signIn(); g.disabled = true; try { await api('/v1/claim', { release: id }); st.mine = null; await loadMine(); toast('Added to your Library'); render(); } catch (e) { g.disabled = false; toast(e.message); } }; }
function renderProject(id) {
  const c = colOf(id); if (!c) { st.proj = null; return render(); } const T = colTracks(c);
  st.have = st.have || {}; const known = T.every(t => tkey(t) in st.have);
  if (!known || (st.haveAt || 0) < Date.now() - 5000) { const ks = T.map(tkey); api('/v1/cloud/have', { keys: ks }).then(r => { const h = new Set(r.have || []); ks.forEach(k => { st.have[k] = h.has(k); }); st.haveAt = Date.now(); if (st.proj === id) renderProject(id); }).catch(() => {}); }
  const ready = t => st.have[tkey(t)] !== false, missing = T.filter(t => !ready(t)).length, off = c.inCloud === false; st.asked = st.asked || {};
  clearTimeout(st.haveT); if (missing) st.haveT = setTimeout(() => { if (st.proj === id) { st.haveAt = 0; renderProject(id); } }, 5000);
  V.innerHTML = '<button class="back" data-back="1">' + I.chevL + ' ' + (st.folder ? esc((colOf(st.folder) || {}).name || 'Folder') : 'Library') + '</button><div class="alb"><span class="art" style="' + colArt(c) + '"></span><h2>' + esc(c.name) + '</h2><p>' + esc((c.artists && c.artists[0]) || '') + (c.artists && c.artists[0] ? ' · ' : '') + T.length + (T.length === 1 ? ' song' : ' songs') + (missing ? ' · <span class="upl">' + (off ? (st.asked[id] ? 'waiting for your computer' : missing + ' on your computer only') : missing + ' still uploading') + '</span>' : '') + '</p>'
    + '<div class="acts">' + (T.length > missing ? '<button class="rkey" id="dla" aria-label="Download" title="Download">' + I.dl + '</button><button class="rplay" id="pl" aria-label="Play" title="Play">' + I.play.replace(/width="\\d+" height="\\d+"/, 'width="22" height="22"') + '</button><button class="rkey cdk" id="cdv" aria-label="CD Player" title="CD Player">' + I.mp.replace(/width="\\d+" height="\\d+"/, 'width="22" height="22"') + '<span>CD</span></button>' : '') + (off && missing ? '<button class="btn ghost" id="ask">' + (st.asked[id] ? 'Requested' : 'Get it from my computer') + '</button>' : '') + '</div>'
    + discGroups(c, T).map(g => (g.name ? '<p class="disc-h"><button class="disc-play" data-ps="' + T.indexOf(g.list.find(ready) || g.list[0]) + '" aria-label="Play ' + esc(g.name) + '">' + I.mp + '</button>' + esc(g.name) + '</p>' : '') + '<ol class="songs">' + g.list.map((t, n) => { const i = T.indexOf(t); return '<li class="has-more ' + (Q.rel === 'p:' + id && Q.list[Q.i] && Q.list[Q.i].k === tkey(t) ? 'on' : '') + (ready(t) ? '' : ' wait') + '"><button data-ps="' + i + '" ' + (ready(t) ? '' : 'disabled') + '><span>' + (n + 1) + '</span><b>' + esc(t.title) + '</b>' + (ready(t) ? '<span></span>' : '<small class="upl">' + (off ? 'On your computer' : 'Uploading…') + '</small>') + '</button>' + (ready(t) ? '<button class="sdl" data-pdl="' + i + '" aria-label="Download ' + esc(t.title) + '">' + I.dl + '</button>' : '<span></span>') + '<button class="smore" data-pmore="' + i + '" aria-label="Details for ' + esc(t.title) + '" title="Details">' + I.more + '</button></li>'; }).join('') + '</ol>').join('') + '</div>';
  if ($('#pl')) { $('#pl').onclick = () => playCol(c, Math.max(0, T.findIndex(ready))); $('#cdv').onclick = () => openCD(discFor('col:' + id)); $('#dla').onclick = () => downloadCol(c, T.filter(ready)); }
  V.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => playCol(c, +b.dataset.ps)); V.querySelectorAll('[data-pdl]').forEach(b => b.onclick = () => downloadCol(c, [T[+b.dataset.pdl]])); V.querySelectorAll('[data-pmore]').forEach(b => b.onclick = () => dswOpen(c, T[+b.dataset.pmore])); /* ⋯: the Details sheet (bh-details) */
  if ($('#ask')) $('#ask').onclick = async () => { // the songs are only on a computer: ask it to send them to the cloud on its next sync
    try { const u = auth.currentUser, h = { Authorization: 'Bearer ' + await u.getIdToken(), 'Content-Type': 'application/json' }; const q = await (await fetch('/v1/cloud/requests', { headers: h })).json(); const list = (q.requests || []).filter(x => x.id !== id); list.push({ id, at: Date.now() });
      const r = await fetch('/v1/cloud/requests', { method: 'PUT', headers: h, body: JSON.stringify(list) }); if (!r.ok) throw new Error('Error ' + r.status); st.asked[id] = true; toast('Asked your computer to send ' + c.name + ' to the cloud.'); renderProject(id); } catch (e) { report('download-ask', e); toast("Couldn't ask: " + (e.message || e)); } }; }
function renderAccount() {
  const u = auth.currentUser; if (!u) { V.innerHTML = header('You') + '<div class="signin" style="padding-top:8vh"><h1>Your account</h1><p>Sign in to see your albums and projects.</p><button class="btn" id="si">Sign in with Google</button></div>'; $('#si').onclick = signIn; return; }
  if (!st.prof) { V.innerHTML = header('You') + '<div class="empty">Loading…</div>'; loadProfile().then(render); return; }
  const P = st.prof, roles = (P.roles || '').split(',').filter(Boolean), i = st.cinfo || {};
  V.innerHTML = header('You') + '<div class="acc-top">' + avatar(72) + '<div><h2>' + esc(P.name || u.displayName || 'You') + '</h2><p>' + (P.username ? '@' + esc(P.username) : 'No username yet') + '</p><p class="faint">' + esc(u.email || '') + '</p></div></div>'
    + '<label class="fld">Username<span class="inrow"><span>@</span><input id="un" value="' + esc(P.username || '') + '" placeholder="yourname" autocomplete="off" autocapitalize="none"></span></label>'
    + '<p class="lab">I am a</p><div class="rolechips">' + ROLES.map(([k, l]) => '<button class="chip' + (roles.includes(k) ? ' on' : '') + '" data-role="' + k + '">' + l + '</button>').join('') + '</div>'
    + '<button class="btn" id="psave" style="width:100%;margin-top:18px">Save</button><div class="msg" id="pmsg"></div>'
    + '<div class="acc-box"><b>Theme</b><p>' + esc((THEMES.find(t => t[0] === themePick()) || [])[1] || '') + ' · ' + (tonePick() === 'light' ? 'Light' : 'Dark') + '. It follows the Compass desktop app; change it here for this phone.</p><button class="btn ghost" data-settings="1" style="margin-top:10px">Change theme</button></div>'
    + (i.limit ? '<div class="acc-box"><b>Cloud library</b><p>' + (i.bytes / 1024 ** 3).toFixed(2) + ' GB of ' + (i.limit / 1024 ** 3).toFixed(0) + ' GB used</p></div>' : '')
    + '<button class="btn ghost" id="out" style="width:100%;margin-top:18px">Sign out</button>';
  $('#out').onclick = () => auth.signOut().then(() => { st.acct = false; st.prof = null; render(); });
  V.querySelectorAll('[data-role]').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#psave').onclick = async () => { const m = $('#pmsg'); m.textContent = 'Saving…'; m.className = 'msg'; try { await claimName($('#un').value); await saveProfile({ roles: [...V.querySelectorAll('[data-role].on')].map(b => b.dataset.role).join(',') }); m.textContent = 'Saved'; m.className = 'msg ok'; setTimeout(render, 600); } catch (e) { m.textContent = e.message; m.className = 'msg bad'; } };
  if (!st.cinfo) api('/v1/cloud').then(x => { st.cinfo = x; if (st.acct) render(); }).catch(() => {}); }

/* ---------- sheets: the ⋯ menu, sort, settings ---------- */
function sheet(title, rows) { const s = $('#sheet'); s.hidden = false; s.innerHTML = '<div><div class="grab"></div>' + (title ? '<h3>' + esc(title) + '</h3>' : '') + rows.map((r, i) => r.head ? '<h3>' + esc(r.head) + '</h3>' : '<button class="si' + (r.on ? ' on' : '') + '" data-si="' + i + '"' + (r.disabled ? ' disabled style="opacity:.45"' : '') + '>' + (r.icon || '') + '<span>' + esc(r.label) + '</span>' + (r.right || '') + '</button>').join('') + '</div>';
  s.onclick = e => { const b = e.target.closest('[data-si]'); if (b) { const r = rows[+b.dataset.si]; s.hidden = true; if (r.run) r.run(); return; } if (e.target === s) s.hidden = true; }; }
function moreSheet(k) { const x = findItem(k); if (!x) return; const rows = [];
  if (x.kind === 'folder') { rows.push({ label: 'Open', icon: I.lib, run: () => { st.folder = x.id; render(); } }); }
  else { rows.push({ label: 'Play', icon: I.play, run: () => playItem(x) }, { label: 'Open CD Player', icon: I.mp, run: () => openCD(discFor(k)) }, { label: 'Download', icon: I.dl, run: () => x.kind === 'dig' ? downloadAlbum(st.mine.find(t => t.release === x.id)) : downloadCol(colOf(x.id)) }, { label: 'Open', icon: I.lib, run: () => openItem(x) }); }
  sheet(x.title, rows); }
function settingsSheet() { const sk = themePick(), loc = localStorage.getItem('tone') || (st.prof || {}).tone || 'auto';
  sheet('Settings', [{ head: 'Theme' }, ...THEMES.map(([k, l, sw]) => ({ label: l + (themeOk(k) ? '' : ' (comes with Movie by sxteen ways)'), on: sk === k, disabled: !themeOk(k), icon: '<span class="sw">' + sw.map(c => '<i style="background:' + c + '"></i>').join('') + '</span>', run: () => { localStorage.setItem('skin', k); applyTheme(); render(); } })),
    { head: 'Light or dark' }, ...[['auto', 'Match this phone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => ({ label: l, on: loc === k, run: () => { localStorage.setItem('tone', k); applyTheme(); render(); } })),
    { label: 'Use my desktop theme', icon: I.logo.replace(/30/g, '20'), run: () => { localStorage.removeItem('skin'); localStorage.removeItem('tone'); applyTheme(); render(); toast('Following your desktop theme'); } },
    { head: 'Account' }, { label: auth.currentUser ? 'Your account' : 'Sign in', icon: I.user, run: () => { if (!auth.currentUser) return signIn(); st.acct = true; render(); } }]); }

/* ===================== Song Details sheet (bh-details) =====================
   The ⋯ on a song in a project opens the same Details sheet as the desktop app, with only what works on the web:
   Insights, Notes (read-only), Add to queue (while this project plays), Export, and More info with the versions,
   read-only (the active version, key and BPM are changed on the desktop). Share shows once openShare exists. */
const DSW = { pk: {}, peaks: {}, info: {}, raf: 0, c: null, t: null, screen: 'main', qadd: null };
const dswSvg = (d, sz) => '<svg width="' + (sz || 20) + '" height="' + (sz || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
const DSWI = { share: dswSvg('M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'), link: dswSvg('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', 15), chart: dswSvg('M4 20V11M10 20V5M16 20v-8M21 20H3'),
  note: dswSvg('M6 3h9l4 4v14H6zM15 3v4h4'), queue: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5l9 7-9 7zM17 5h2v14h-2z"/></svg>', dl: dswSvg('M12 4v11M7 10l5 5 5-5M5 20h14'), chev: dswSvg('M9 6l6 6-6 6', 15) };
const dswVers = t => [{ id: t.id, name: 'Original', orig: true, added: t.added, dur: t.dur, note: t.note }].concat(t.versions || []);
const dswCur = t => dswVers(t).find(v => v.id === t.ver) || dswVers(t)[0];
const dswLen = s => { s = Math.round(s || 0); const m = Math.floor(s / 60), r = s % 60; return m ? m + 'm ' + r + 's' : r + 's'; };
const dswKey = k => String(k || '').replace(/ ?major$/i, ' Maj').replace(/ ?minor$/i, ' Min');
const dswWhen = ts => ts ? new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
const dswReady = t => (st.have || {})[tkey(t)] !== false;
const dswOn = () => !!(DSW.c && DSW.t && Q.rel === 'p:' + DSW.c.id && Q.i >= 0 && Q.list[Q.i] && Q.list[Q.i].k === tkey(DSW.t));
const dswTech = t => { const f = DSW.info[tkey(t)] || {}; return [f.sr ? +(f.sr / 1000).toFixed(1) + ' kHz' : '', f.bits ? f.bits + '-bit' : '', f.fmt || String(t.ext || '').toUpperCase(), f.size ? (f.size / 1048576).toFixed(1) + ' MB' : ''].filter(Boolean).map(x => '<span>' + esc(x) + '</span>').join(''); };
function dswMain(c, t) {
  const row = (k, icon, label, small, more) => '<button class="dsw-row" data-dsw="' + k + '">' + icon + '<span>' + esc(label) + '</span>' + (small ? '<small>' + esc(small) + '</small>' : '') + (more ? DSWI.chev : '') + '</button>';
  const card = rows => rows.filter(Boolean).length ? '<div class="dsw-card">' + rows.filter(Boolean).join('') + '</div>' : '';
  const ready = dswReady(t), qOk = ready && Q.rel === 'p:' + c.id && Q.i >= 0 && !dswOn(), meta = [t.dur ? dswLen(dswCur(t).dur || t.dur) : '', dswKey(t.key), t.bpm ? t.bpm + ' BPM' : ''].filter(Boolean).join(' • ');
  return '<div class="dsw-main"><section class="dsw-l"><button class="ib dsw-x" data-dsw="close" aria-label="Close">' + I.x + '</button><h2 class="dsw-title">' + esc(t.title) + '</h2><p class="dsw-meta">' + esc(meta) + '</p>'
    + '<canvas class="dsw-wave" aria-label="Waveform"></canvas><p class="dsw-file">' + esc(ready ? (dswCur(t).orig ? 'Original' : dswCur(t).name) + ' · ' + String(t.ext || 'mp3').toUpperCase() : 'Still on your computer') + '</p>'
    + '<button class="btn ghost dsw-more" data-dsw="info">More info</button></section><section class="dsw-r"><h3 class="dsw-h">Details</h3>'
    + (typeof openShare === 'function' ? '<div class="dsw-card"><div class="dsw-row dsw-share"><button data-dsw="share">' + DSWI.share + '<span>Share</span></button><button class="btn ghost" data-dsw="copylink">' + DSWI.link + ' Copy link</button></div></div>' : '')
    + card([row('insights', DSWI.chart, 'Insights', (t.plays || 0) + ((t.plays || 0) === 1 ? ' play' : ' plays'), 1), dswCur(t).note ? row('notes', DSWI.note, 'Notes', '', 1) : '', qOk ? row('queue', DSWI.queue, 'Add to queue') : ''])
    + card([ready ? row('export', DSWI.dl, 'Export') : '']) + '</section></div>';
}
function dswSub(c, t, sc) {
  const top = '<div class="dsw-top"><button class="ib" data-dsw="back" aria-label="Back">' + I.chevL + '</button><button class="ib" data-dsw="close" aria-label="Close">' + I.x + '</button></div>', done = '<div class="dsw-foot"><button class="btn dsw-wide" data-dsw="' + (sc === 'info' ? 'close' : 'back') + '">Done</button></div>';
  if (sc === 'insights') { const p = t.plays || 0, s = t.listened || 0, hm = v => { v = Math.round(v); const h = Math.floor(v / 3600), m = Math.floor(v % 3600 / 60); return h ? h + 'h ' + m + 'm' : m ? m + 'm' : v + 's'; }, day = ts => ts ? new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    const tile = (v, l) => '<div class="dsw-stat"><b>' + esc(v) + '</b><span>' + esc(l) + '</span></div>';
    return top + '<h2 class="dsw-title">Insights</h2><p class="dsw-sub">' + esc(t.title) + ' · plays from your computer</p><div class="dsw-stats">' + tile(String(p), p === 1 ? 'play' : 'plays') + tile(s ? hm(s) : '–', 'time listened') + tile(p ? hm(s / p) : '–', 'average per play') + tile(day(t.lastPlayed) || 'Not yet', 'last played') + tile(day(t.added) || '–', 'added') + tile(String((st.cloud.cols || []).filter(o => (o.tracks || []).includes(t.id) && o.type !== 'folder').length), 'in projects') + '</div>' + done; }
  if (sc === 'notes') { const v = dswCur(t); return top + '<h2 class="dsw-title">Notes</h2><p class="dsw-sub">For ' + esc(v.orig ? 'the original' : v.name) + '. Change notes on your computer.</p><div class="dsw-note">' + esc(v.note || '') + '</div>' + done; }
  const on = dswOn() && !A.paused, cur = dswCur(t);
  return top + '<h2 class="dsw-title">' + esc(t.title) + '</h2><div class="dsw-chips"><span class="dsw-chip">Key: ' + esc(dswKey(t.key) || '–') + '</span><span class="dsw-chip">BPM: ' + esc(t.bpm ? String(t.bpm) : '–') + '</span></div>'
    + '<p class="dsw-tech">' + dswTech(t) + '</p><div class="dsw-player"><button class="rplay dsw-play" data-dsw="play" aria-label="' + (on ? 'Pause' : 'Play') + '"' + (dswReady(t) ? '' : ' disabled') + '>' + (on ? I.pause : I.play).replace(/width="16" height="16"/, 'width="22" height="22"') + '</button><canvas class="dsw-wave" aria-label="Waveform"></canvas></div>'
    + '<h3 class="dsw-h">Versions</h3><div class="dsw-vlist">' + dswVers(t).map(v => '<div class="dsw-ver' + (v.id === cur.id ? ' on' : '') + '">' + (v.id === cur.id ? '<span class="dsw-vtag">Active Version</span>' : '') + '<span class="dsw-vmain"><b>' + esc(v.orig ? 'Original' : v.name || 'Version') + '</b><small>' + esc([dswWhen(v.added), v.dur ? fmt(v.dur) : ''].filter(Boolean).join(' · ')) + '</small></span><button class="ib dsw-vm" data-dsw="vmenu" data-v="' + esc(v.id) + '" aria-label="Options for ' + esc(v.name) + '">' + I.more + '</button></div>').join('') + '</div>' + done;
}
function dswEl() { let d = $('#dsw'); if (d) return d; d = document.createElement('div'); d.id = 'dsw'; d.hidden = true; document.body.appendChild(d);
  d.addEventListener('click', e => { if (e.target === d) return dswClose(); const b = e.target.closest('[data-dsw]'); if (b) dswAct(b.dataset.dsw, b); });
  d.addEventListener('pointerdown', e => { const cv = e.target.closest('canvas.dsw-wave'); if (!cv || !DSW.t || !dswReady(DSW.t)) return; const r = cv.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    if (dswOn() && A.duration) { A.currentTime = f * A.duration; dswDraw(); return; } const T = colTracks(DSW.c); playCol(DSW.c, T.indexOf(DSW.t)).then(() => { const go = () => { if (A.duration) A.currentTime = f * A.duration; }; if (A.readyState >= 1) go(); else A.addEventListener('loadedmetadata', go, { once: true }); }); });
  return d; }
function dswOpen(c, t, sc) { if (!c || !t) return; DSW.c = c; DSW.t = t; DSW.screen = sc || 'main'; const d = dswEl(), was = !d.hidden; d.hidden = false;
  d.innerHTML = '<div class="dsw-box' + (DSW.screen === 'main' ? '' : ' dsw-s') + (was ? '' : ' dsw-in') + '" role="dialog" aria-modal="true" aria-label="' + esc(t.title) + ' details">' + (DSW.screen === 'main' ? dswMain(c, t) : dswSub(c, t, DSW.screen)) + '</div>';
  dswLoad(t); dswDraw(); dswLoop(); }
function dswClose() { const d = $('#dsw'); if (d) { d.hidden = true; d.innerHTML = ''; } DSW.t = null; }
async function dswLoad(t) { const k = tkey(t); if (DSW.pk[k] || DSW.peaks[k] || !dswReady(t)) return;
  DSW.peaks[k] = (async () => { await links([k]); const r = await fetch(st.clinks[k]); if (!r.ok) throw new Error('Error ' + r.status); const ab = await r.arrayBuffer(), u = new Uint8Array(ab), dv = new DataView(ab), s4 = o => String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]), f = { size: ab.byteLength, fmt: String(t.ext || '').toUpperCase() };
    try { if (s4(0) === 'RIFF' && s4(8) === 'WAVE') { f.fmt = 'WAV'; let p = 12; while (p + 8 <= u.length) { const sz = dv.getUint32(p + 4, true); if (s4(p) === 'fmt ') { f.sr = dv.getUint32(p + 12, true); f.bits = dv.getUint16(p + 22, true); break; } p += 8 + sz + (sz & 1); } } else if (s4(0) === 'fLaC') { f.fmt = 'FLAC'; f.sr = (u[18] << 12) | (u[19] << 4) | (u[20] >> 4); f.bits = (((u[20] & 1) << 4) | (u[21] >> 4)) + 1; } } catch (e) { }
    DSW.info[k] = f; dswTechPaint(); const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext, buf = await new Ctx(1, 1, 44100).decodeAudioData(ab.slice(0));
    const N = 150, len = buf.length, per = Math.max(1, Math.floor(len / N)), d = buf.getChannelData(0), out = []; let mx = 0; for (let i = 0; i < N; i++) { let m = 0; const s0 = i * per, s1 = Math.min(len, s0 + per), sp = Math.max(1, Math.floor((s1 - s0) / 500)); for (let s = s0; s < s1; s += sp) { const v = d[s] < 0 ? -d[s] : d[s]; if (v > m) m = v; } out.push(m); if (m > mx) mx = m; }
    DSW.pk[k] = out.map(v => mx ? v / mx : 0); dswDraw(); })().catch(() => { DSW.pk[k] = null; });
}
function dswTechPaint() { const e = $('#dsw .dsw-tech'); if (e && DSW.t) e.innerHTML = dswTech(DSW.t); }
function dswDraw() { if (!DSW.t) return; const P = DSW.pk[tkey(DSW.t)], on = dswOn(), prog = on && A.duration ? Math.min(1, A.currentTime / A.duration) : 0;
  document.querySelectorAll('#dsw canvas.dsw-wave').forEach(cv => { const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const x = cv.getContext('2d'), cs = getComputedStyle(cv), base = cs.color, hi = cs.getPropertyValue('--on').trim() || base; x.clearRect(0, 0, w, h);
    if (!P) { x.globalAlpha = .5; x.fillStyle = base; x.fillRect(0, h / 2 - dpr, w, 2 * dpr); x.globalAlpha = 1; return; }
    const N = P.length, bw = w / N, gap = Math.max(1, bw * .28); for (let i = 0; i < N; i++) { const bh = Math.max(2 * dpr, P[i] * h * .92); x.fillStyle = (i + .5) / N <= prog ? hi : base; x.fillRect(i * bw + gap / 2, (h - bh) / 2, Math.max(1, bw - gap), bh); }
    if (on) { x.fillStyle = hi; x.fillRect(Math.min(w - 2 * dpr, prog * w), 0, 2 * dpr, h); } }); }
function dswLoop() { if (DSW.raf) return; let last = ''; const tick = () => { if (!DSW.t || $('#dsw').hidden) { DSW.raf = 0; return; } const on = dswOn(), k = on + ':' + Math.round((A.currentTime || 0) * 8) + ':' + A.paused;
  if (k !== last) { last = k; dswDraw(); const b = $('#dsw .dsw-play'); if (b) { const pl = on && !A.paused; if (b.dataset.pl !== String(pl)) { b.dataset.pl = String(pl); b.innerHTML = (pl ? I.pause : I.play).replace(/width="16" height="16"/, 'width="22" height="22"'); b.setAttribute('aria-label', pl ? 'Pause' : 'Play'); } } }
  DSW.raf = requestAnimationFrame(tick); }; DSW.raf = requestAnimationFrame(tick); }
async function dswAct(a, b) { const c = DSW.c, t = DSW.t; if (!c || !t) return;
  if (a === 'close') return dswClose(); if (a === 'back') return dswOpen(c, t, 'main'); if (a === 'info' || a === 'insights' || a === 'notes') return dswOpen(c, t, a);
  if (a === 'share') return openShare('track', t.id); if (a === 'copylink') return openShare('track', t.id, { copy: true });
  if (a === 'export') return downloadCol(c, [t]);
  if (a === 'play') { if (dswOn()) return A.paused ? A.play() : A.pause(); return playCol(c, colTracks(c).indexOf(t)); }
  if (a === 'queue') { if (!(Q.rel === 'p:' + c.id && Q.i >= 0)) return; try { await links([tkey(t)]); } catch (e) { return toast(e.message); } const n = DSW.qadd && DSW.qadd.i === Q.i ? DSW.qadd.n : 0;
    Q.list.splice(Q.i + 1 + n, 0, { n: t.title, k: tkey(t), url: st.clinks[tkey(t)], ext: t.ext }); DSW.qadd = { i: Q.i, n: n + 1 }; toast('Added ' + t.title + ' to the queue'); return dswOpen(c, t, DSW.screen); }
  if (a === 'vmenu') { const v = dswVers(t).find(o => o.id === b.dataset.v); if (!v) return; sheet(v.orig ? 'Original' : v.name, [{ label: 'Export version', icon: I.dl, run: async () => { try { await links([v.id]); if (!st.clinks[v.id]) throw new Error('This version is not in the cloud yet'); toast('Downloading…'); await saveFile(st.clinks[v.id], (t.title + (v.orig ? '' : ' - ' + v.name)).replace(/[:*?"<>|/]/g, '') + '.' + (t.ext || 'mp3')); toast('Downloaded'); } catch (e) { toast(e.message || 'Download failed'); } } }]); } }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && DSW.t && $('#sheet').hidden) dswClose(); });
addEventListener('resize', () => { if (DSW.t) dswDraw(); });
/* =================== end Song Details sheet (bh-details) =================== */

/* ---------- playback ---------- */
function openItem(x) { if (x.kind === 'dig') { st.open = x.id; st.proj = null; } else if (x.kind === 'folder') { st.folder = x.id; } else if (x.kind === 'col') { st.proj = x.id; st.open = null; } render(); V.scrollTop = 0; }
function playItem(x) { if (x.kind === 'dig') { const t = st.mine.find(m => m.release === x.id); if (t) playAlbum(t, 0); } else if (x.kind === 'col') { const c = colOf(x.id); if (c) playCol(c, 0); } }
async function playAlbum(t, i) { try { if (Q.rel !== t.release) { const r = await api('/v1/stream', { release: t.release }); Q = { rel: t.release, t: { title: t.title, artist: t.artist, art: "background-image:url('" + coverUrl(t.release) + "')", cover: location.origin + coverUrl(t.release) }, list: t.files.filter(n => !isImg(n)).map(n => ({ n: song(n), url: r.urls[n], file: n })), i: -1 }; } playAt(i); } catch (e) { toast(e.message); } }
async function playCol(c, i) { try { const T = colTracks(c), have = st.have || {}, R = T.filter(t => have[tkey(t)] !== false); if (!R.length) return toast('These songs are not in the cloud yet'); await links(R.map(tkey));
  Q = { rel: 'p:' + c.id, t: { title: c.name, artist: (c.artists && c.artists[0]) || '', art: colArt(c), cover: (st.clinks || {})['art:' + c.cover] || '' }, list: R.map(t => ({ n: t.title, k: tkey(t), url: st.clinks[tkey(t)], ext: t.ext })), i: -1 }; playAt(Math.max(0, R.indexOf(T[i]))); } catch (e) { toast(e.message); } }
function playAt(i) { if (i < 0 || i >= Q.list.length) return; Q.i = i; A.src = Q.list[i].url; A.play().catch(() => {}); mini(); if (st.open || st.proj) render(); cdRefresh();
  if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: Q.list[i].n, artist: Q.t.artist, album: Q.t.title, artwork: Q.t.cover ? [{ src: Q.t.cover, sizes: '512x512' }] : [] }); navigator.mediaSession.setActionHandler('nexttrack', () => playAt(Q.i + 1)); navigator.mediaSession.setActionHandler('previoustrack', () => playAt(Q.i - 1));
    const H = (k, f) => { try { navigator.mediaSession.setActionHandler(k, f); } catch (e) { } }; H('play', () => A.play()); H('pause', () => A.pause());
    H('seekto', d => { if (d && d.seekTime != null) A.currentTime = d.seekTime; }); H('seekbackward', d => { A.currentTime = Math.max(0, A.currentTime - ((d && d.seekOffset) || 10)); }); H('seekforward', d => { A.currentTime = Math.min(A.duration || 0, A.currentTime + ((d && d.seekOffset) || 10)); }); } if (!$('#np').hidden) npPaint(true); }
function mini() { const m = $('#mini'); if (Q.i < 0 || !Q.list[Q.i]) { m.hidden = true; return; } m.hidden = false; m.classList.toggle('live', !A.paused);
  const key = Q.i + '|' + Q.list[Q.i].n + '|' + Q.t.art; // same song: only swap the play/pause icon, nothing redraws
  if (m.dataset.k === key && $('#mp')) { if ($('#mp').dataset.s !== String(A.paused)) { $('#mp').innerHTML = A.paused ? I.play : I.pause; $('#mp').dataset.s = String(A.paused); } return; }
  m.dataset.k = key;
  m.innerHTML = '<span class="ring" id="mring"><span class="disc" style="' + Q.t.art + '"></span></span><button class="mt" id="mt"><b>' + esc(Q.list[Q.i].n) + '</b><small>' + esc([Q.t.title, Q.t.artist].filter(Boolean).join(' · ')) + '</small></button><button class="ib" id="mp" data-s="' + A.paused + '" aria-label="Play or pause">' + (A.paused ? I.play : I.pause) + '</button><button class="ib" id="mn" aria-label="Next song">' + I.next + '</button>';
  $('#mp').onclick = () => A.paused ? A.play() : A.pause(); $('#mn').onclick = () => playAt(Q.i + 1); $('#mt').onclick = openNP; m.querySelector('.ring').onclick = openNP; }
const curDisc = () => Q.rel && Q.rel.startsWith('p:') ? discFor('col:' + Q.rel.slice(2)) : discFor('dig:' + Q.rel);
function openNP() { if (Q.i < 0) return; const n = $('#np'); n.hidden = false; npPaint(true); }
function npPaint(full) { const n = $('#np'); if (n.hidden || Q.i < 0 || !Q.list[Q.i]) return; const d = A.duration || 0, t = A.currentTime || 0;
  if (full || !n.firstChild) { n.innerHTML = '<div class="nptop"><button class="ib" id="npx" aria-label="Close">' + I.chevL.replace('m15 5-7 7 7 7', 'm5 9 7 7 7-7') + '</button><small>Now playing</small><button class="ib" id="npcd" aria-label="CD Player">' + I.mp + '</button></div><span class="npart" style="' + Q.t.art + '"></span><h2 id="npn"></h2><p id="npa"></p><input type="range" id="npseek" min="0" max="1000" value="0" aria-label="Position in the song"><div class="npt"><span id="np0">0:00</span><span id="np1">0:00</span></div><div class="npb"><button id="npprev" aria-label="Previous song">' + I.prev + '</button><button class="pp" id="nppp" aria-label="Play or pause">' + I.play + '</button><button id="npnext" aria-label="Next song">' + I.next + '</button></div><div class="npx"><button class="btn ghost" id="npdl">' + I.dl + ' Download song</button></div>';
    $('#npx').onclick = () => { n.hidden = true; n.innerHTML = ''; }; $('#npcd').onclick = () => { n.hidden = true; n.innerHTML = ''; openCD(curDisc()); };
    $('#npprev').onclick = () => (A.currentTime > 3 ? (A.currentTime = 0) : playAt(Q.i - 1)); $('#npnext').onclick = () => playAt(Q.i + 1); $('#nppp').onclick = () => A.paused ? A.play() : A.pause();
    const sk = $('#npseek'); sk.oninput = () => { if (A.duration) { A.currentTime = sk.value / 1000 * A.duration; $('#np0').textContent = fmt(A.currentTime); } };
    $('#npdl').onclick = () => { const it = Q.list[Q.i]; saveFile(it.url, it.file ? it.file.split(/[\\/]/).pop() : (it.n || 'song').replace(/[\\/:*?"<>|]/g, '') + '.' + (it.ext || 'mp3')).then(() => toast('Downloaded')).catch(e => toast(e.message)); }; }
  $('#npn').textContent = Q.list[Q.i].n; $('#npa').textContent = [Q.t.artist, Q.t.title].filter(Boolean).join(' · '); $('#nppp').innerHTML = A.paused ? I.play : I.pause;
  const sk = $('#npseek'); if (document.activeElement !== sk) sk.value = d ? t / d * 1000 : 0; if (document.activeElement !== sk) $('#np0').textContent = fmt(t); $('#np1').textContent = d ? '-' + fmt(d - t) : '0:00'; }
A.onplay = A.onpause = () => { mini(); cdSync(); npPaint(); }; A.onloadedmetadata = () => npPaint(); A.onended = () => playAt(Q.i + 1); A.ontimeupdate = () => { const b = $('#mring'); if (b && A.duration) b.style.setProperty('--p', (A.currentTime / A.duration * 100).toFixed(2)); const c = $('#cdcap'); if (c) c.innerHTML = cap(); cdSync(); npPaint();
  if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && A.duration && isFinite(A.duration)) { try { navigator.mediaSession.setPositionState({ duration: A.duration, position: Math.min(A.currentTime, A.duration), playbackRate: A.playbackRate || 1 }); } catch (e) { } } };

/* ---------- downloads: save songs to this phone ---------- */
async function saveFile(url, name) { const r = await fetch(url); if (!r.ok) throw new Error('Download failed (' + r.status + ')'); const b = await r.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function downloadDigital(t, files) { if (!t) return; try { const r = await api('/v1/stream', { release: t.release }), L = (files || t.files.filter(n => !isImg(n))); let n = 0; for (const f of L) { toast('Downloading ' + (++n) + ' of ' + L.length + '…'); await saveFile(r.urls[f], f); } toast('Downloaded ' + L.length + (L.length === 1 ? ' song' : ' songs')); } catch (e) { toast(e.message); } }
const downloadAlbum = t => downloadDigital(t);
async function downloadCol(c, T) { if (!c) return; try { T = T || colTracks(c).filter(t => (st.have || {})[tkey(t)] !== false); if (!T.length) return toast('These songs are not in the cloud yet'); await links(T.map(tkey)); let n = 0;
  for (const t of T) { toast('Downloading ' + (++n) + ' of ' + T.length + '…'); await saveFile(st.clinks[tkey(t)], (t.title || 'song').replace(/[\\\\/:*?"<>|]/g, '') + '.' + (t.ext || 'mp3')); } toast('Downloaded ' + T.length + (T.length === 1 ? ' song' : ' songs')); } catch (e) { toast(e.message); } }

/* ---------- CD Player: a jewel case you turn with your finger; arrows go through your discs ---------- */
const fmt = s => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function discs() { return sorted(items().filter(x => x.kind !== 'folder')).map(x => discFor(x.kind + ':' + x.id)).filter(Boolean); }
function discFor(k) { const [kind, ...r] = String(k).split(':'), id = r.join(':');
  if (kind === 'dig') { const t = (st.mine || []).find(m => m.release === id); if (!t) return null; return { key: 'dig:' + id, rel: id, title: t.title, artist: t.artist, art: "background-image:url('" + coverUrl(id) + "')", songs: t.files.filter(n => !isImg(n)).map(song), back: '/v1/store/' + encodeURIComponent(id) + '/cd/tray', kit: (() => { const r = (st.store || []).find(x => x.id === id); return r && r.cdkit && r.cdkit.keys ? { keys: r.cdkit.keys, base: '/v1/store/' + encodeURIComponent(id) + '/cd/' } : null; })(), model: (() => { const r = (st.store || []).find(x => x.id === id); return !st.store || (r && r.cdkit && r.cdkit.model) || !r ? '/v1/store/' + encodeURIComponent(id) + '/cd/model' : null; })(), play: i => playAlbum(t, i) }; }
  const c = colOf(id); if (!c) return null; return { key: 'col:' + id, rel: 'p:' + id, title: c.name, artist: (c.artists && c.artists[0]) || '', art: colArt(c), songs: colTracks(c).map(t => t.title), back: null, artKey: c.cover ? 'art:' + c.cover : null, model: () => links(['cd3d:' + id], true).then(L => L['cd3d:' + id] || null).catch(() => null), modelKey: 'cd3d:' + id, play: i => playCol(c, i) }; } // the desktop app uploads each project's real case
let cdD = null;
/* ---------- the real 3D CD: the release's .glb (made by Export for release in the desktop app), drawn with three.js.
   Sized and sharpened per device: phones and low-memory devices get a lower pixel ratio and smaller textures.
   Loaded models stay in memory, so going back to a disc is instant. Without a model, the simple case is shown. ---------- */
const cdRot = { rx: 0, ry: 0, n: 0 }, MODELS = new Map(), cdCase = {};
let threeP = null;
function loadScript(src) { return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.crossOrigin = 'anonymous'; sc.onload = res; sc.onerror = () => rej(new Error('3D library did not load')); document.head.appendChild(sc); }); }
const loadThree = () => threeP = threeP || loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').then(() => loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js')).catch(e => { threeP = null; throw e; });
function devQ() { const mem = navigator.deviceMemory || 4, phone = matchMedia('(pointer: coarse)').matches, small = Math.min(innerWidth, innerHeight) < 500;
  return { dpr: Math.min(devicePixelRatio || 1, mem < 4 ? 1.5 : 2), aa: !(phone && mem < 4), tex: mem < 4 ? 1024 : phone || small ? 1536 : 2048 }; }
function shrinkTextures(root, max) { const seen = new Set(); root.traverse(o => { const ms = o.material ? [].concat(o.material) : []; for (const m of ms) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap']) { const t = m[k], im = t && t.image; if (!im || seen.has(t)) continue; seen.add(t); const w = im.width || 0, h = im.height || 0; if (Math.max(w, h) <= max) continue; const r = max / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); t.image = cv; t.needsUpdate = true; } }); }
function cdHint(c, d) { if (!d.modelKey || c.hidden || cdD !== d || c.querySelector('.cdhint')) return; const cap = c.querySelector('.cdtools'); if (cap) cap.insertAdjacentHTML('beforebegin', '<p class="cdhint">Open Compass Music Player on your computer with the cloud on, and this CD\u2019s 3D case comes here.</p>'); }
/* a real jewel case built here from the cover (and the back card when the release has one), for discs whose editor case isn't in the cloud yet:
   clear hinged lid, cover insert, black tray with the back card, a printed disc, and the same "Take disc out" animation as the desktop model */
const imgOf = st => { const m = /url\(['"]?([^'")]+)['"]?\)/.exec(st || ''); return m ? m[1] : null; };
function texFrom(url, fallbackStyle, alt) { return new Promise(res => { const T3 = THREE; const done = t => { t.encoding = T3.sRGBEncoding; t.anisotropy = 4; res(t); };
  const paint = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 512, 512); const cols = (fallbackStyle || '').match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)/gi) || ['#3a3f4a', '#15171c']; g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1] || cols[0]); x.fillStyle = g; x.fillRect(0, 0, 512, 512); done(new T3.CanvasTexture(cv)); };
  /* fetched and decoded like the library's covers (any image type, any size), then scaled to a device-sized texture */
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); const bm = await createImageBitmap(await r.blob()); const m = devQ().tex, k = Math.min(1, m / Math.max(bm.width, bm.height)), cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(bm.width * k)); cv.height = Math.max(2, Math.round(bm.height * k)); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); bm.close && bm.close(); return new T3.CanvasTexture(cv); };
  (async () => { for (const u of [url, alt]) { if (!u) continue; try { return done(await get(u)); } catch (e) { console.warn('cd art', u, e.message); } } paint(); })(); }); } // the panel, else the cover, else the album's colors
async function jewelCase(d) {
  let art = imgOf(d.art); if (d.artKey) { try { art = (await links([d.artKey], true))[d.artKey] || art; } catch (e) { } } /* a fresh link: the one from when the page opened may have expired */
  const T3 = THREE, W = 14.2, H = 12.5, K = d.kit || {}, has = k => K.keys && K.keys.includes(k) && K.base;
  /* the CD editor's printed panels when the release has them (front booklet, tray card, disc face, inside), the cover otherwise */
  const cover = await texFrom(has('front') ? K.base + 'front' : art, d.art, art), back = await texFrom(has('tray') ? K.base + 'tray' : null, d.art, art), discArt = has('disc') ? await texFrom(K.base + 'disc', d.art, art) : null, inside = has('inside') ? await texFrom(K.base + 'inside', d.art, art) : null;
  const root = new T3.Group(), clear = new T3.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .06, transparent: true, opacity: .22, clearcoat: 1, clearcoatRoughness: .05, side: T3.DoubleSide, depthWrite: false });
  const black = new T3.MeshStandardMaterial({ color: 0x0d0e10, roughness: .55, metalness: .1 }), paper = m => new T3.MeshStandardMaterial({ map: m, roughness: .62, metalness: 0 });
  const tray = new T3.Mesh(new T3.BoxGeometry(W, H, .62), black); tray.position.z = -.31; root.add(tray);
  const backCard = new T3.Mesh(new T3.PlaneGeometry(W - .5, H - .3), paper(back)); backCard.rotation.y = Math.PI; backCard.position.z = -.63; root.add(backCard);
  const spine = new T3.Mesh(new T3.BoxGeometry(.5, H, .62), new T3.MeshStandardMaterial({ color: 0x1a1c20, roughness: .4 })); spine.position.set(-W / 2 + .25, 0, -.31); root.add(spine);
  // the disc: printed with the cover, a clear hub
  const discTex = discArt || cover.clone(); discTex.needsUpdate = true; const disc = new T3.Group(); disc.name = 'Disc';
  const face = new T3.Mesh(new T3.CircleGeometry(5.9, 96), paper(discTex)); face.position.z = .07; disc.add(face);
  const edge = new T3.Mesh(new T3.CylinderGeometry(5.9, 5.9, .12, 96, 1, true), new T3.MeshStandardMaterial({ color: 0xc9ccd2, metalness: .9, roughness: .25 })); edge.rotation.x = Math.PI / 2; disc.add(edge);
  const hub = new T3.Mesh(new T3.CircleGeometry(1.1, 48), new T3.MeshStandardMaterial({ color: 0x9aa0a8, metalness: .6, roughness: .3, transparent: true, opacity: .85 })); hub.position.z = .075; disc.add(hub);
  const hole = new T3.Mesh(new T3.CircleGeometry(.4, 32), black); hole.position.z = .08; disc.add(hole);
  disc.position.set(.25, 0, .02); root.add(disc);
  // the lid: hinged on the left, clear plastic with the cover insert under it
  const lidPivot = new T3.Group(); lidPivot.name = 'Lid'; lidPivot.position.set(-W / 2, 0, .2); root.add(lidPivot);
  const lid = new T3.Mesh(new T3.BoxGeometry(W, H, .26), clear); lid.position.set(W / 2, 0, .13); lidPivot.add(lid);
  const insert = new T3.Mesh(new T3.PlaneGeometry(W - .9, H - .35), paper(cover)); insert.position.set(W / 2 + .3, 0, .005); lidPivot.add(insert);
  if (inside) { const ins = new T3.Mesh(new T3.PlaneGeometry(W - .9, H - .35), paper(inside)); ins.rotation.y = Math.PI; ins.position.set(W / 2 + .3, 0, .002); lidPivot.add(ins); } // the booklet's inside shows when the case opens
  const hinge = new T3.Mesh(new T3.BoxGeometry(.55, H, .3), new T3.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: .2, clearcoat: 1 })); hinge.position.set(.28, 0, .13); lidPivot.add(hinge);
  const q = y => new T3.Quaternion().setFromEuler(new T3.Euler(0, y, 0)).toArray();
  const anims = [new T3.AnimationClip('Take disc out', 2, [new T3.QuaternionKeyframeTrack('Lid.quaternion', [0, .9], [...q(0), ...q(-1.95)]), new T3.VectorKeyframeTrack('Disc.position', [0, .9, 1.45, 2], [.25, 0, .02, .25, 0, .02, 7.5, 0, 2.6, 15, 0, .45])])];
  return { scene: root, anims, made: true };
}
async function cd3d(c, d) {
  const q = devQ(), mkey = d.modelKey || d.model || d.key; let entry = MODELS.get(mkey);
  try {
    await loadThree();
    if (!entry) { const url = d.model ? (typeof d.model === 'function' ? await d.model() : d.model) : null; let g = null;
      if (url) g = await new Promise(res => new THREE.GLTFLoader().load(url, res, undefined, () => res(null)));
      if (g) { shrinkTextures(g.scene, q.tex); entry = { scene: g.scene, anims: g.animations || [] }; MODELS.set(mkey, entry); if (MODELS.size > 6) MODELS.delete(MODELS.keys().next().value); }
      else entry = await jewelCase(d); } // the editor's case isn't in the cloud yet: a real jewel case made from the cover
  } catch (e) { return; } // no 3D at all on this device: keep the simple case
  if (c.hidden || cdD !== d) return;
  const box = c.querySelector('.case'); if (!box) return;
  const cv = document.createElement('canvas'); cv.className = 'cd3d'; box.style.visibility = 'hidden'; c.classList.add('has3d'); c.prepend(cv); // the case's spot keeps the layout; the 3D case is drawn behind, filling the screen
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: q.aa, alpha: true, powerPreference: 'low-power' }); R.setPixelRatio(q.dpr); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .01, 100), pivot = new THREE.Group(), obj = entry.scene;
  /* the same studio as the desktop viewer: soft-box reflections for the glass, key and rim lights, gradient backdrop, floor and contact shadow */
  { const T3 = THREE, pm = new T3.PMREMGenerator(R), es = new T3.Scene(), sg = new T3.SphereGeometry(30, 32, 16), cols = [], pos = sg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const k = .12 + .75 * Math.max(0, pos.getY(i) / 30); cols.push(k, k, k * 1.03); }
    sg.setAttribute('color', new T3.Float32BufferAttribute(cols, 3)); es.add(new T3.Mesh(sg, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide })));
    [[16, 7, -10, 14, 14], [5, 20, 18, 2, 8], [14, 3, 0, -9, 18]].forEach(([w, h, x, y, z]) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: 0xffffff, side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); });
    scene.environment = pm.fromScene(es, .03).texture; pm.dispose();
    scene.add(new T3.HemisphereLight(0xffffff, 0x333338, .55)); const dl = new T3.DirectionalLight(0xffffff, .9); dl.position.set(6, 10, 14); scene.add(dl);
    const rimL = new T3.DirectionalLight(0xdfe8ff, .7); rimL.position.set(-12, 6, -10); scene.add(rimL); }
  const grad = (w, h, paint) => { const k = document.createElement('canvas'); k.width = w; k.height = h; paint(k.getContext('2d'), w, h); const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; return t; };
  const LT = document.documentElement.dataset.tone === 'light'; /* light mode: a light studio */ if (LT) { R.toneMappingExposure = 1.12; c.classList.add('lt3d'); }
  scene.background = grad(512, 512, (x, w, h) => { const g = x.createRadialGradient(w / 2, h * .42, 0, w / 2, h * .42, w * .75); if (LT) { g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#e9ecf0'); g.addColorStop(1, '#c9cfd7'); } else { g.addColorStop(0, '#4a4a50'); g.addColorStop(.45, '#232326'); g.addColorStop(1, '#0a0a0b'); } x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const bb = new THREE.Box3().setFromObject(obj), size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
  obj.position.sub(mid); pivot.add(obj); scene.add(pivot);
  { const fl = grad(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); if (LT) { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(226,230,236,.9)'); g.addColorStop(1, 'rgba(200,206,214,0)'); } else { g.addColorStop(0, 'rgba(70,70,76,1)'); g.addColorStop(.55, 'rgba(36,36,40,.9)'); g.addColorStop(1, 'rgba(12,12,13,0)'); } x.fillStyle = g; x.fillRect(0, 0, w, h); }),
      sh = grad(128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), S0 = Math.max(size.x, size.y);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(S0 * 8, S0 * 8), new THREE.MeshBasicMaterial({ map: fl, transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -size.y / 2 - S0 * .02; scene.add(floor);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(S0 * 1.9, S0 * .7), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = floor.position.y + S0 * .004; scene.add(shadow); }
  /* the studio fills the whole CD Player screen; the case sits in the open space between the title and the controls */
  const fit = () => { const w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = w / h;
    const top = (c.querySelector('.cap-top') || { getBoundingClientRect: () => ({ bottom: 90 }) }).getBoundingClientRect().bottom, bot = (c.querySelector('.cdtools') || c.querySelector('.cdc') || { getBoundingClientRect: () => ({ top: h - 220 }) }).getBoundingClientRect().top, room = Math.max(160, bot - top), mid = (top + bot) / 2;
    const tv = Math.tan(cam.fov * Math.PI / 360), rH = Math.max(size.x, size.z) * .62, rV = size.y * .62;
    base = Math.max(rV / tv / (room / h * .9), rH / (tv * cam.aspect) / .82); cam.setViewOffset(w, h, 0, (h / 2 - mid), w, h); cam.near = base / 100; cam.far = base * 12; place(); /* far enough for the pulled-back view */ cam.updateProjectionMatrix(); last = -1; };
  let last = -1, mixer = null, act = null, open = false, animTo = 0, base = 1, zoom = 1, zoomTo = 1, lookX = 0, lookXTo = 0;
  const place = () => { cam.position.set(lookX, size.y * .12 * zoom, base * zoom); cam.lookAt(lookX, -size.y * .04, 0); cam.updateProjectionMatrix(); }; // open: the camera pulls back so the lid and the disc fit
  fit(); addEventListener('resize', fit);
  const full = entry.anims.find(a => /open/i.test(a.name) && !/disc/i.test(a.name)) || entry.anims.find(a => /disc out/i.test(a.name)) || entry.anims[0];
  const lidT = full ? full.tracks.filter(k => /^lid\\b/i.test(k.name.split('.')[0])) : [], clip = lidT.length ? new THREE.AnimationClip('Open case', Math.max(...lidT.map(k => k.times[k.times.length - 1])), lidT) : full; /* Open case: only the lid swings open; the disc stays in */
  if (clip) { mixer = new THREE.AnimationMixer(obj); act = mixer.clipAction(clip); act.clampWhenFinished = true; act.setLoop(THREE.LoopOnce, 1); }
  /* Disc: the disc on its own, centred, always spinning */
  const discObj = obj.getObjectByName('Disc'), V3 = THREE.Vector3; let discOn = false, spinner = null, dHome = null, dAxis = null, hidden = [];
  cdCase.disc = discObj ? on => { if (on === discOn) return; discOn = on; last = -1;
    if (on) { if (open && act) { open = false; act.stop(); off = home; obj.position.copy(home); } zoomTo = .9; lookXTo = 0; pivot.rotation.set(0, 0, 0); pivot.updateMatrixWorld(true);
      dHome = { parent: discObj.parent, p: discObj.position.clone(), q: discObj.quaternion.clone() };
      const box = new THREE.Box3().setFromObject(discObj), sz = box.getSize(new V3()), c0 = box.getCenter(new V3());
      dAxis = sz.x <= sz.y && sz.x <= sz.z ? new V3(1, 0, 0) : sz.y <= sz.z ? new V3(0, 1, 0) : new V3(0, 0, 1);
      spinner = new THREE.Group(); pivot.add(spinner); spinner.position.copy(pivot.worldToLocal(c0)); spinner.updateMatrixWorld(true); spinner.attach(discObj); spinner.position.set(0, 0, 0);
      hidden = []; obj.traverse(o => { if (o.isMesh && o.visible) { let k = o; while (k && k !== discObj) k = k.parent; if (!k) { o.visible = false; hidden.push(o); } } }); }
    else { hidden.forEach(o => { o.visible = true; }); hidden = []; dHome.parent.attach(discObj); discObj.position.copy(dHome.p); discObj.quaternion.copy(dHome.q); pivot.remove(spinner); spinner = null; zoomTo = 1; } } : null;
  { const b = document.getElementById('cddisc'); if (b) b.hidden = !discObj; }
  /* open: the case turns around its spine and the spine sits in the middle of the screen */
  const lidO = obj.getObjectByName('Lid'), home = obj.position.clone(), spineAt = home.clone(); let off = home.clone();
  if (lidO) { pivot.rotation.set(0, 0, 0); pivot.updateMatrixWorld(true); const h = pivot.worldToLocal(lidO.getWorldPosition(new THREE.Vector3())); spineAt.set(home.x - h.x, home.y, home.z - h.z); }
  const clock = new THREE.Clock();
  cdCase.toggle = mixer ? () => { if (discOn) cdCase.disc(false); open = !open; zoomTo = open ? 2.05 : 1; lookXTo = 0; off = open ? spineAt : home; act.paused = false; act.timeScale = open ? 1 : -1; if (open && act.time === 0) act.reset(); act.play(); animTo = performance.now() + 2600; } : null;
  cdCase.close = () => { if (discOn) cdCase.disc(false); if (mixer && open) cdCase.toggle(); }; cdCase.isOpen = () => open; cdCase.isDisc = () => discOn;
  const loop = () => { if (c.hidden || cdD !== d || !cv.isConnected) { cv.remove(); c.classList.remove('has3d', 'lt3d'); removeEventListener('resize', fit); if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(obj); } if (discOn) cdCase.disc(false); cdCase.toggle = cdCase.close = cdCase.isOpen = cdCase.disc = cdCase.isDisc = null; pivot.remove(obj); R.dispose(); return; } // closed: free the GPU, keep the model in memory
    const dt = clock.getDelta(), anim = mixer && performance.now() < animTo; if (anim) mixer.update(dt);
    if (obj.position.distanceToSquared(off) > 1e-10) { obj.position.lerp(off, Math.min(1, dt * 5)); last = -1; }
    if (Math.abs(zoom - zoomTo) > .002 || Math.abs(lookX - lookXTo) > .002) { const k = Math.min(1, dt * 5); zoom += (zoomTo - zoom) * k; lookX += (lookXTo - lookX) * k; place(); last = -1; }
    if (spinner) spinner.rotateOnAxis(dAxis, -Math.min(dt, .05) * 2.4); if (cdRot.n !== last || anim || spinner) { last = cdRot.n; pivot.rotation.set(-cdRot.rx * Math.PI / 180, cdRot.ry * Math.PI / 180, 0); R.render(scene, cam); } requestAnimationFrame(loop); }; // draws only when it turns or the lid moves
  requestAnimationFrame(loop);
}
function capTop() { return cdD ? '<span>' + esc(cdD.title) + '</span><span>' + esc(cdD.artist) + '</span>' : ''; }
function cap() { if (!cdD) return ''; const on = Q.rel === cdD.rel && Q.i >= 0; return on ? '<span>' + esc(Q.list[Q.i].n) + '</span><span>' + fmt(A.currentTime) + ' – ' + fmt(A.duration) + '</span>' : ''; }
function cdSync() { const pp = $('#cdpp'); if (!pp || !cdD) return; const on = Q.rel === cdD.rel && Q.i >= 0; pp.innerHTML = on && !A.paused ? I.pause : I.play; const sk = $('#cdseek'); if (sk && document.activeElement !== sk) sk.value = on && A.duration ? A.currentTime / A.duration * 1000 : 0; $('#cdt0').textContent = on ? fmt(A.currentTime) : '0:00'; $('#cdt1').textContent = on && A.duration ? fmt(A.duration) : '0:00'; }
function cdRefresh() { if (cdD && !$('#cd').hidden) { const c = $('#cdcap'); if (c) c.innerHTML = cap(); cdSync(); } }
/* ---------- All discs: every disc, searchable and sorted, like the desktop CD Player ---------- */
const cdG = { q: '', sort: localStorage.getItem('cdsort') || 'recent', f: 'all' };
function openDiscs() { cdD = null; const c = $('#cd'); c.hidden = false; c.classList.add('grid-on'); c.onpointerdown = c.onpointermove = c.onpointerup = null; onresize = null;
  c.innerHTML = '<div class="cdg-top"><button class="ib x" aria-label="Close">' + I.x + '</button><b class="cdg-h">All discs</b><span class="grow"></span></div>'
    + '<div class="cdg-tools"><input id="cdgq" type="search" placeholder="Search discs" value="' + esc(cdG.q) + '" autocomplete="off"><select id="cdgs" aria-label="Sort">' + [['recent', 'Recent'], ['name', 'Name'], ['artist', 'Artist']].map(([k, l]) => '<option value="' + k + '"' + (cdG.sort === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div>'
    + '<div class="chips cdg-f">' + [['all', 'All discs'], ['projects', 'Projects'], ['albums', 'Albums']].map(([k, l]) => '<button class="chip' + (cdG.f === k ? ' on' : '') + '" data-cdf="' + k + '">' + l + '</button>').join('') + '</div><div class="cdg" id="cdg"></div>';
  const paint = () => { const q = cdG.q.trim().toLowerCase(), by = cdG.sort;
    let L = items().filter(x => x.kind !== 'folder').filter(x => cdG.f === 'all' || x.grp === cdG.f).filter(x => !q || (x.title + ' ' + (x.sub || '')).toLowerCase().includes(q));
    L = [...L].sort((a, b) => by === 'name' ? a.title.localeCompare(b.title) : by === 'artist' ? (a.sub || '').localeCompare(b.sub || '') : (b.when || 0) - (a.when || 0));
    const D = L.map(x => discFor(x.kind + ':' + x.id)).filter(Boolean);
    $('#cdg').innerHTML = D.length ? D.map((d, i) => '<button class="cdg-i' + (Q.rel === d.rel && Q.i >= 0 ? ' now' : '') + '" data-cdk="' + esc(d.key) + '" style="--n:' + Math.min(i, 12) + '"><span class="jc"><span class="jc-art" style="' + d.art + '"></span><i class="jc-hinge"></i><i class="jc-gloss"></i></span><b>' + esc(d.title) + '</b><small>' + esc(d.artist || '') + '</small></button>').join('') : '<p class="faint">' + (q ? 'No discs match.' : 'No discs yet. Albums and projects show up here.') + '</p>'; };
  paint();
  $('#cdgq').oninput = e => { cdG.q = e.target.value; paint(); }; $('#cdgs').onchange = e => { cdG.sort = e.target.value; localStorage.setItem('cdsort', cdG.sort); paint(); };
  c.onclick = e => { const f = e.target.closest('[data-cdf]'); if (f) { cdG.f = f.dataset.cdf; c.querySelectorAll('[data-cdf]').forEach(b => b.classList.toggle('on', b === f)); paint(); return; }
    const k = e.target.closest('[data-cdk]'); if (k) { const d = discFor(k.dataset.cdk); if (d) openCD(d, true); return; }
    if (e.target.closest('.x')) { c.hidden = true; c.innerHTML = ''; c.classList.remove('grid-on'); c.onclick = null; renderNav(); } };
}
function openCD(d, fromGrid) { const c0 = $('#cd'); c0.classList.remove('grid-on'); c0.onclick = null; if (!d) { const L = discs(); d = (Q.rel && L.find(x => x.rel === Q.rel)) || L[0]; } if (!d) return toast('No discs yet. Albums and projects show up here.'); cdD = d; const c = $('#cd'); c.hidden = false; const L = discs(), at = L.findIndex(x => x.key === d.key);
  c.innerHTML = '<div class="cdtop-l"><button class="ib x" aria-label="Close">' + I.x + '</button><button class="ib cdall" id="cdall" aria-label="All discs" title="All discs">' + I.grid + '</button></div>' + (L.length > 1 ? '<div class="dsel"><button class="ib" id="dprev" aria-label="Previous disc">' + I.chevL + '</button><button class="ib" id="dnext" aria-label="Next disc">' + I.chevR + '</button></div>' : '') + '<div class="cap cap-top">' + capTop() + '</div><div class="case"><div class="o" id="co"><div class="f front"><span class="cart" style="' + d.art + '"></span><i class="hinge"></i><i class="gloss"></i></div><div class="f cback" id="cdback" style="' + d.art + '"><div class="bk"><b>' + esc(d.title) + '</b><ol>' + d.songs.map(n => '<li>' + esc(n) + '</li>').join('') + '</ol><small>' + esc(d.artist) + '</small></div></div></div></div><div class="cap" id="cdcap">' + cap() + '</div><div class="cdtools"><button class="btn ghost sm" id="cdopen">Open case</button><button class="btn ghost sm" id="cddisc" hidden>Disc</button><button class="btn ghost sm" id="cdflip">Flip</button><button class="btn ghost sm" id="cdreset">Reset</button><button class="btn ghost sm" id="cdsongs">Songs</button></div><div class="cdlist" id="cdlist" hidden><ol>' + d.songs.map((n, i) => '<li><button data-cdi="' + i + '"><span>' + (i + 1) + '</span>' + esc(n) + '</button></li>').join('') + '</ol></div><div class="cdc"><input type="range" id="cdseek" min="0" max="1000" value="0" aria-label="Position in the song"><div class="cdt"><span id="cdt0">0:00</span><span id="cdt1">0:00</span></div><div class="cdb"><button aria-label="Previous song" id="cdprev">' + I.prev + '</button><button aria-label="Play or pause" id="cdpp" class="pp">' + I.play + '</button><button aria-label="Next song" id="cdnext">' + I.next + '</button></div></div>';
  if (d.back) { const im = new Image(); im.onload = () => { const b = $('#cdback'); if (b) { b.style.backgroundImage = "url('" + im.src + "')"; b.classList.add('kit'); } }; im.src = d.back; }
  if ($('#dprev')) { $('#dprev').onclick = () => openCD(L[(at - 1 + L.length) % L.length]); $('#dnext').onclick = () => openCD(L[(at + 1) % L.length]); }
  $('#cdprev').onclick = () => (A.currentTime > 3 ? (A.currentTime = 0) : playAt(Q.i - 1)); $('#cdnext').onclick = () => playAt(Q.i + 1);
  $('#cdpp').onclick = () => { if (Q.rel !== d.rel || Q.i < 0) return d.play(0); A.paused ? A.play() : A.pause(); }; // Load disc: this disc plays from the top
  const sk = $('#cdseek'); sk.oninput = () => { if (A.duration && Q.rel === d.rel) A.currentTime = sk.value / 1000 * A.duration; }; cdSync();
  const size = () => { const w = Math.round(Math.min(innerWidth * .74, 340, innerHeight * .4)), cs = c.querySelector('.case'); if (cs) { cs.style.setProperty('--w', w + 'px'); cs.style.setProperty('--h', Math.round(w * .88) + 'px'); cs.style.setProperty('--d', Math.round(w * .075) + 'px'); } }; size(); onresize = size;
  let rx = -6, ry = -22, sx, sy, dragging = false, spin = true; const o = $('#co'), set = () => { o.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)'; cdRot.rx = rx; cdRot.ry = ry; cdRot.n++; }; set(); cd3d(c, d); /* every disc is 3D: the editor's case when it's in the cloud, otherwise one made from the cover */
  /* spins by default; touching it stops the spin; it spins again after 5 s untouched or when the next song starts (not while the case is open) */
  let touchedAt = 0, songAt = Q.i + '|' + (Q.list[Q.i] || {}).n;
  const tick = () => { if (c.hidden || cdD !== d) return; const now = performance.now(), song = Q.i + '|' + (Q.list[Q.i] || {}).n;
    if (!spin && !dragging && !cdOpen() && !discView() && (now - touchedAt > 5000 || song !== songAt)) spin = true; songAt = song;
    if (spin && !dragging) { ry += .25; set(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const cdOpen = () => !!(cdCase.isOpen && cdCase.isOpen()) || !!(c.querySelector('.case.open')); const discView = () => !!(cdCase.isDisc && cdCase.isDisc());
  c.onpointerdown = e => { if (e.target.closest('button, input, .cdlist')) return; dragging = true; spin = false; touchedAt = performance.now(); sx = e.clientX; sy = e.clientY; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!dragging) return; ry += (e.clientX - sx) * .5; rx = Math.max(-40, Math.min(40, rx - (e.clientY - sy) * .4)); sx = e.clientX; sy = e.clientY; set(); };
  c.onpointerup = () => { dragging = false; touchedAt = performance.now(); }; c.querySelector('.x').onclick = () => { c.hidden = true; c.innerHTML = ''; cdD = null; renderNav(); };
  $('#cdall').onclick = () => openDiscs();
  $('#cdflip').onclick = () => { spin = false; touchedAt = performance.now(); ry += 180; set(); }; $('#cdreset').onclick = () => { $('#cddisc').classList.remove('on'); $('#cdopen').classList.remove('on'); spin = true; rx = -6; ry = -22; set(); cdCase.close && cdCase.close(); c.querySelector('.case') && c.querySelector('.case').classList.remove('open'); };
  $('#cddisc').onclick = () => { if (!cdCase.disc) return; const on = !discView(); cdCase.disc(on); $('#cddisc').classList.toggle('on', on); $('#cdopen').classList.remove('on'); spin = !on; rx = on ? -8 : -6; ry = on ? 0 : -22; touchedAt = performance.now(); set(); };
  $('#cdopen').onclick = () => { $('#cddisc').classList.remove('on'); spin = false; touchedAt = performance.now(); ry = Math.round(ry / 360) * 360 - 18; rx = -6; set(); if (cdCase.toggle) cdCase.toggle(); else { const cs = c.querySelector('.case'); if (cs) cs.classList.toggle('open'); } };
  $('#cdsongs').onclick = () => { const l = $('#cdlist'); l.hidden = !l.hidden; $('#cdsongs').classList.toggle('on', !l.hidden); };
  $('#cdlist').onclick = e => { const b = e.target.closest('[data-cdi]'); if (b) d.play(+b.dataset.cdi); }; }

/* ---------- sign-in and taps ---------- */
function signIn() { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); auth.signInWithPopup(p).catch(e => { if (/popup-blocked|operation-not-supported/.test(e.code || '')) return auth.signInWithRedirect(p); if (!/popup-closed|cancelled-popup/.test(e.code || '')) toast(e.message); }); }
auth.getRedirectResult().catch(e => toast(e.message));
document.addEventListener('click', e => { const t = e.target;
  const g = t.closest('[data-go]'); if (g) { const k = g.dataset.go; if (k === 'cd') { if (cdHeld) { cdHeld = false; return; } return Q.i >= 0 && Q.list[Q.i] && !A.paused ? openCD() : openDiscs(); } /* playing (not paused): that song's CD; otherwise every disc */ if (k === 'account') { st.acct = true; } else { st.tab = k; st.acct = false; } st.open = null; st.proj = null; if (k !== 'library') st.folder = null; render(); V.scrollTop = 0; return; }
  if (t.closest('[data-settings]')) return settingsSheet();
  const ch = t.closest('[data-chip]'); if (ch) { st.chip = ch.dataset.chip; localStorage.setItem('chip', st.chip); render(); return; }
  if (t.closest('[data-layout]')) { st.layout = st.layout === 'grid' ? 'list' : 'grid'; localStorage.setItem('layout', st.layout); render(); return; }
  if (t.closest('[data-sort]')) return sheet('Sort by', [['recent', 'Recents'], ['name', 'Name'], ['artist', 'Artist']].map(([k, l]) => ({ label: l, on: st.sort === k, run: () => { st.sort = k; localStorage.setItem('sort', k); render(); } })));
  if (t.closest('[data-up]')) { st.folder = null; render(); return; }
  if (t.closest('[data-back]')) { if (st.open) st.open = null; else st.proj = null; render(); return; }
  const mo = t.closest('[data-more]'); if (mo) return moreSheet(mo.dataset.k);
  const pk = t.closest('[data-playk]'); if (pk) { const x = findItem(pk.dataset.k); if (x) playItem(x); return; }
  const op = t.closest('[data-open]'); if (op) { const x = findItem(op.dataset.k); if (x) openItem(x); return; }
  const so = t.closest('[data-store]'); if (so) { st.open = so.dataset.store; render(); V.scrollTop = 0; return; } });
auth.onAuthStateChanged(u => { st.mine = null; st.cloud = null; st.prof = null; st.folder = null; render(); if (u) loadProfile().then(p => { render(); const k = 'compass.askedName.' + u.uid; let asked = false; try { asked = !!localStorage.getItem(k); } catch (e) { } if (!p.username && !st.profErr && !asked) { try { localStorage.setItem(k, '1'); } catch (e) { } st.acct = true; render(); } }); });
render();
</script></body></html>`;
