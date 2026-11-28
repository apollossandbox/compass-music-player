/* Desktop widgets (bh-widgets): the cards, and the app's side of them.
   Adapted from PC Widgets by Walid Mahmud, MIT. Source files: widgets/core/card.py (the card: its continuous-curve corner,
   squircle(), the gutter and the shadow, the drop outline), widgets/tiles/media.py (Now Playing: artwork, title over it, a slim
   progress bar with elapsed and remaining, round transport buttons), widgets/tiles/comms.py and headlines.py (a list tile's
   rows), widgets/ui (the Gallery: every widget previewed live at its real size, Add, a badge for the ones you have; the
   settings for each widget). See THIRD-PARTY.md.

   One file, three places:
   - in a widget window (app/widget.html?wdg=<id>): draws one card from what the app sends, and sends back what you press;
   - in the drag overlay (app/widget.html?wdg=overlay): the drop outline and the alignment guides;
   - in the app's own page (the "host"): feeds the widgets (what's playing, the library, the Launcher, the feed, messages, the
     theme) only when something changed, runs what they ask through the app's own actions (act(), msgSend, the Launcher's
     calls), and draws Settings › Widgets with the gallery. The widgets never sign in or play anything themselves.
   The cards use the app's own stylesheet (widget.html carries it) and the app's theme attributes and variables, so every style,
   custom theme, light and dark and Crystal's colours apply to them the same way, live. */
(() => {
'use strict';
const IS_W = !!window.tpWidget, IS_HOST = !IS_W && !!(window.tpDesktop && window.tpDesktop.widgets);
if (!IS_W && !IS_HOST) return;
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const ago = t => { const s = Math.max(0, (Date.now() - (+t || 0)) / 1000); return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + ' min' : s < 86400 ? Math.floor(s / 3600) + ' h' : s < 86400 * 7 ? Math.floor(s / 86400) + ' d' : new Date(+t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const SIZE_NAMES = { small: 'Small', medium: 'Medium', large: 'Large' };

/* ---------- the card's shape (card.py squircle): a continuous corner starts curving about 1.5 radii in and eases into the edge,
   where a plain rounded rectangle meets it with a visible kink. Used as a clip-path and for the rim and the drop outline. ---------- */
function squircle(x, y, w, h, radius) {
  const r = Math.min(radius, Math.min(w, h) / 2), a = Math.min(r * 1.5286, Math.min(w, h) / 2), c = a * 0.45, x2 = x + w, y2 = y + h, f = n => Math.round(n * 100) / 100;
  return `M${f(x + a)} ${f(y)}L${f(x2 - a)} ${f(y)}C${f(x2 - c)} ${f(y)} ${f(x2)} ${f(y + c)} ${f(x2)} ${f(y + a)}L${f(x2)} ${f(y2 - a)}C${f(x2)} ${f(y2 - c)} ${f(x2 - c)} ${f(y2)} ${f(x2 - a)} ${f(y2)}L${f(x + a)} ${f(y2)}C${f(x + c)} ${f(y2)} ${f(x)} ${f(y2 - c)} ${f(x)} ${f(y2 - a)}L${f(x)} ${f(y + a)}C${f(x)} ${f(y + c)} ${f(x + c)} ${f(y)} ${f(x + a)} ${f(y)}Z`;
}

/* ---------- the cards' own styles: layout only. Colours, buttons, fields and glass come from the app's theme (its variables and
   classes: .glass, .btn, .pbtn, .field, .po-av), so a theme change restyles them with no code here. ---------- */
const WCSS = `
html.wdg, html.wdg body { background: transparent !important; overflow: hidden; height: 100%; margin: 0; }
html.wdg body > :not(#wdg):not(script):not(style) { display: none !important; }
.wc { position: absolute; left: var(--m); top: var(--m); width: var(--cw); height: var(--ch); color: var(--ink); font-family: var(--f); font-size: 14px; line-height: 1.3; contain: layout style; }
.wc-sh { position: absolute; inset: 2px; border-radius: calc(var(--r) * 1.15); box-shadow: 0 10px 26px -10px rgba(0,0,0,.55), 0 2px 6px -2px rgba(0,0,0,.35); pointer-events: none; }
html[data-tone="light"] .wc-sh { box-shadow: 0 10px 26px -12px rgba(20,30,50,.35), 0 2px 5px -2px rgba(20,30,50,.2); }
.wc-card { position: absolute; inset: 0; overflow: hidden; clip-path: var(--clip); border-radius: var(--r); outline: none; }
.wc-wall { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.wc-wall > i { position: absolute; left: 0; top: 0; width: var(--dw, 100%); height: var(--dh, 100%); background: var(--wall) center / cover no-repeat; transform: translate3d(var(--dx, 0), var(--dy, 0), 0); will-change: transform; }
.wc-surf.glass { position: absolute; inset: 0; border-radius: var(--r); opacity: var(--wop, .62); -webkit-backdrop-filter: none !important; backdrop-filter: none !important; border: 0 !important; pointer-events: none; }
.wc[data-glass="solid"] .wc-surf.glass { opacity: 1; } .wc[data-glass="solid"] .wc-wall { display: none; }
html[data-crystal] .wc-surf.glass { background: linear-gradient(150deg, color-mix(in srgb, var(--cg1) 72%, var(--panel)), color-mix(in srgb, var(--cg2) 78%, var(--panel))) !important; }
html[data-crystal][data-tone="light"] .wc-surf.glass { background: linear-gradient(150deg, color-mix(in srgb, var(--cg1) 38%, #fff), color-mix(in srgb, var(--cg2) 32%, #fff)) !important; }
.wc-rim { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.wc-rim path { fill: none; stroke: color-mix(in srgb, var(--ink) 16%, transparent); stroke-width: 1; }
.wc.spot .wc-rim path { stroke: var(--accent, #78bcff); stroke-width: 3; transition: stroke-width .2s; }
.wc.bump { animation: wcbump .32s; } @keyframes wcbump { 30% { transform: translateX(-4px); } 60% { transform: translateX(3px); } }
.wc-in { position: absolute; inset: 0; padding: var(--pad, 16px); display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.wc-in.enter { animation: wcin .26s cubic-bezier(.2,.9,.3,1); } @keyframes wcin { from { opacity: 0; transform: scale(.96); } }
.wc :focus-visible { outline: 2px solid var(--accent, var(--ink)); outline-offset: 2px; }
.wc-card:focus-visible { outline: 3px solid var(--accent, var(--ink)); outline-offset: -3px; }
.wc-h { display: flex; align-items: center; gap: 8px; min-height: 26px; }
.wc-h b { font-size: 15px; font-weight: 800; letter-spacing: -.01em; }
.wc-h .grow, .wc .grow { flex: 1; min-width: 0; }
.wc-t { font-weight: 800; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wc-s { color: var(--ink2); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wc-2 { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.wc-ib { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: var(--ink); flex: none; transition: transform .12s, background .2s; }
.wc-ib:hover { background: color-mix(in srgb, var(--ink) 12%, transparent); } .wc-ib:active { transform: scale(.9); }
.wc-ib.sm { width: 28px; height: 28px; } .wc-ib.on { color: var(--accent, var(--ink)); }
.wc .pbtn { flex: none; color: var(--onink); }
.wc-empty { flex: 1; display: grid; place-items: center; text-align: center; gap: 8px; align-content: center; color: var(--ink2); font-size: 14px; }
.wc-empty b { color: var(--ink); font-size: 15px; display: block; }
.wc-empty .ic { margin: 0 auto; color: var(--ink2); }
.wc .btn.sm { font-size: 13px; }
.wc-tabs { display: flex; gap: 4px; }
.wc-tabs button { padding: 4px 11px; border-radius: 999px; font-weight: 700; font-size: 13px; color: var(--ink2); }
.wc-tabs button.on { background: color-mix(in srgb, var(--ink) 14%, transparent); color: var(--ink); }
.wc-badge { min-width: 20px; height: 20px; border-radius: 10px; padding: 0 6px; background: var(--accent, #78bcff); color: #06080c; font-size: 12px; font-weight: 800; display: inline-grid; place-items: center; }
.wc-cov { flex: none; border-radius: 12px; background: var(--panel2) center / cover no-repeat; box-shadow: 0 6px 16px -8px rgba(0,0,0,.6); position: relative; }
/* Now Playing (media.py) */
.wc-np.small .np-top { display: flex; align-items: flex-start; gap: 10px; }
.wc-np.small .wc-cov { width: 72px; height: 72px; }
.wc-np.small .np-ctl { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-left: auto; }
.wc-np.small .pbtn { width: 42px; height: 42px; }
.wc-np .np-meta { min-width: 0; margin-top: auto; cursor: pointer; }
.wc-np.medium .wc-in { flex-direction: row; gap: 14px; }
.wc-np.medium .wc-cov { width: 136px; height: 136px; cursor: pointer; }
.wc-np.medium .np-r { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.wc-np .np-row { display: flex; align-items: center; justify-content: center; gap: 10px; }
.wc-np.medium .np-row { justify-content: flex-start; margin-top: auto; }
.np-bar { position: relative; height: 5px; border-radius: 4px; background: color-mix(in srgb, var(--ink) 20%, transparent); overflow: hidden; cursor: pointer; touch-action: none; }
.np-bar > i { position: absolute; inset: 0; transform-origin: 0 50%; transform: scaleX(var(--p, 0)); background: linear-gradient(90deg, var(--np1, var(--ink)), var(--np2, var(--ink))); border-radius: inherit; will-change: transform; }
.np-times { display: flex; justify-content: space-between; font-size: 12px; color: var(--ink2); font-variant-numeric: tabular-nums; }
.wc-np.large .wc-in { --pad: 22px; gap: 10px; }
.wc-np.large .wc-cov { width: 100%; aspect-ratio: 1; border-radius: 16px; box-shadow: 0 16px 34px -14px rgba(0,0,0,.65); }
.wc-np.large .np-title { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.wc-np.large .wc-t { font-size: 19px; } .wc-np.large .wc-s { font-size: 15px; }
.wc-np.large .np-bar { height: 7px; margin-top: 4px; }
.wc-np.large .np-row { gap: 26px; margin: 2px 0; }
.wc-np.large .pbtn { width: 62px; height: 62px; }
.wc-np.large .np-row .wc-ib { width: 46px; height: 46px; }
.np-vol { display: flex; align-items: center; gap: 10px; color: var(--ink2); }
.np-vol input { flex: 1; accent-color: var(--ink); height: 18px; }
.np-dev { align-self: center; display: inline-flex; align-items: center; gap: 7px; padding: 7px 16px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 12%, transparent); font-weight: 700; font-size: 14px; }
.np-dev.on { color: #3ddc97; } html[data-tone="light"] .np-dev.on { color: #0b8a52; }
.np-eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 14px; } .np-eq i { width: 3px; background: var(--accent, var(--ink)); border-radius: 2px; height: 40%; }
.wc.playing .np-eq i { animation: npeq .9s ease-in-out infinite alternate; } .np-eq i:nth-child(2) { animation-delay: -.3s; } .np-eq i:nth-child(3) { animation-delay: -.6s; }
@keyframes npeq { to { height: 100%; } } @media (prefers-reduced-motion: reduce) { .wc.playing .np-eq i { animation: none; height: 70%; } .wc-in.enter { animation: none; } }
.wc-pop { position: absolute; right: 14px; z-index: 5; min-width: 190px; padding: 6px; border-radius: 14px; background: var(--panel); border: 1px solid var(--line); box-shadow: 0 14px 30px -10px rgba(0,0,0,.6); display: grid; gap: 2px; }
.wc-pop button { text-align: left; padding: 8px 10px; border-radius: 9px; font-size: 14px; display: flex; gap: 8px; align-items: center; }
.wc-pop button:hover, .wc-pop button:focus-visible { background: var(--hover); }
.wc-pop .on { color: var(--accent, var(--ink)); font-weight: 700; }
/* Launcher */
.wl-daws { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); gap: 8px; }
.wl-daw { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 8px 2px; border-radius: 14px; min-width: 0; font-size: 12px; font-weight: 700; }
.wl-daw:hover, .wl-row:hover, .wb-it:hover .wc-cov { background-color: color-mix(in srgb, var(--ink) 10%, transparent); }
.wl-daw img, .wl-daw .wl-ph { width: 40px; height: 40px; object-fit: contain; display: grid; place-items: center; }
.wl-daw span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wc-launcher.small .wl-daws { grid-template-columns: 1fr 1fr; flex: 1; } .wc-launcher.small .wl-daw img { width: 44px; height: 44px; }
.wl-list { display: grid; gap: 2px; overflow: hidden; }
.wl-row { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 10px; text-align: left; min-width: 0; }
.wl-row img { width: 26px; height: 26px; flex: none; } .wl-row .wc-s { font-size: 12px; } .wl-row .wc-t { font-size: 14px; font-weight: 700; }
.wl-sec { font-size: 12px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; color: var(--ink2); margin-top: 4px; }
/* Library */
.wb-grid { display: grid; grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); gap: 10px; }
.wc-library.small .wb-grid { grid-template-columns: 1fr 1fr; gap: 8px; flex: 1; }
.wb-it { position: relative; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.wb-it .wc-cov { width: 100%; aspect-ratio: 1; border-radius: 10px; }
.wb-play { position: absolute; left: 0; top: 0; width: 100%; aspect-ratio: 1; display: grid; place-items: center; color: #fff; opacity: 0; transition: opacity .15s; border-radius: 10px; background: rgba(0,0,0,.28); }
.wb-it:hover .wb-play, .wb-play:focus-visible, .wb-it.on .wb-play { opacity: 1; }
.wb-open { position: absolute; top: 4px; right: 4px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: rgba(0,0,0,.5); color: #fff; opacity: 0; transition: opacity .15s; }
.wb-it:hover .wb-open, .wb-open:focus-visible { opacity: 1; }
.wb-n { font-size: 12.5px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
.wb-q { display: flex; align-items: center; gap: 6px; } .wb-q .field { padding: 7px 12px; font-size: 14px; }
/* Feed and Messages (comms.py, headlines.py) */
.wf-list { display: grid; gap: 6px; overflow: hidden; align-content: start; flex: 1; min-height: 0; }
.wf-post { display: flex; gap: 10px; text-align: left; padding: 6px; border-radius: 12px; min-width: 0; }
.wf-post.c { align-items: center; padding: 4px 6px; } .wf-post.c .po-av { width: 30px; height: 30px; }
.wf-post:hover, .wm-row:hover { background: color-mix(in srgb, var(--ink) 9%, transparent); }
.wf-post .po-av, .wm-row .po-av, .wm-av { width: 34px; height: 34px; flex: none; font-size: 15px; }
.wm-av { border-radius: 50%; display: grid; place-items: center; font-weight: 800; color: #fff; background: hsl(var(--h, 210) 45% 42%) center / cover no-repeat; }
.wf-b { min-width: 0; flex: 1; display: grid; gap: 2px; }
.wf-b .wc-s { font-size: 12px; }
.wf-tx { font-size: 13.5px; line-height: 1.32; display: -webkit-box; -webkit-line-clamp: var(--lines, 2); -webkit-box-orient: vertical; overflow: hidden; white-space: normal; }
.wf-acts { display: flex; gap: 12px; color: var(--ink2); font-size: 12.5px; align-items: center; }
.wf-like { display: inline-flex; gap: 4px; align-items: center; padding: 2px 6px; border-radius: 999px; font-weight: 700; color: var(--ink2); }
.wf-like.on { color: #ff4d6d; } .wf-like.on svg { fill: currentColor; }
.wf-img { width: 52px; height: 52px; border-radius: 9px; flex: none; background: var(--panel2) center / cover no-repeat; }
.wm-row { display: flex; gap: 10px; align-items: center; padding: 6px; border-radius: 12px; min-width: 0; text-align: left; }
.wm-row.unread .wc-t::after { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--accent, #78bcff); margin-left: 6px; vertical-align: middle; }
.wm-big { font-size: 40px; font-weight: 800; line-height: 1; letter-spacing: -.03em; }
.wm-reply { display: flex; gap: 6px; align-items: center; } .wm-reply .field { padding: 8px 12px; font-size: 14px; }
.wm-to { font-size: 12.5px; color: var(--ink2); display: flex; gap: 6px; align-items: center; }
/* the drag overlay: the drop outline (card.py DropOutline) and the alignment guides */
.wo { position: fixed; inset: 0; pointer-events: none; }
.wo svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.wo .wo-out { fill: color-mix(in srgb, var(--accent, #78bcff) 14%, transparent); stroke: var(--accent, #78bcff); stroke-width: 2; stroke-dasharray: 7 6; opacity: 0; transition: opacity .14s; }
.wo.on .wo-out { opacity: 1; }
.wo line { stroke: var(--accent, #78bcff); stroke-width: 1.5; opacity: .9; }
/* Settings › Widgets: the gallery and your widgets (the app's page) */
.wg-gal { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
.wg-card { padding: 14px; display: grid; gap: 10px; align-content: start; }
.wg-card h3 { font-size: 16px; display: flex; align-items: center; gap: 8px; }
.wg-card h3 small { font-size: 12px; color: var(--ink2); font-weight: 700; }
.wg-prev { position: relative; border-radius: 18px; background: var(--wall, linear-gradient(135deg, #2a3442, #0b0f15)) center / cover; display: grid; place-items: center; overflow: hidden; min-height: 120px; padding: 10px; }
.wg-prev .wg-scale { position: relative; flex: none; pointer-events: none; }
.wg-prev .wg-scale > div { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.wg-prev .wc { position: relative; left: 0; top: 0; }
.wg-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.wg-mine { display: grid; gap: 12px; }
.wg-item { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 14px; padding: 14px; align-items: start; }
.wg-item .wg-prev { min-height: 150px; }
.wg-opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px 14px; }
.wg-opts label { display: grid; gap: 4px; font-size: 13px; font-weight: 700; color: var(--ink2); }
.wg-opts select, .wg-opts input[type=range] { width: 100%; }
.wg-opts .sel.box select { width: 100%; }
.wg-note { font-size: 13px; color: var(--ink2); margin: 0; }
.wg-key { font-family: var(--f); font-weight: 800; padding: 6px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--field); min-width: 120px; }
.wg-key.rec { outline: 2px solid var(--accent, #78bcff); }
@media (max-width: 760px) { .wg-item { grid-template-columns: minmax(0, 1fr); } }
`;
function injectCSS() { if (document.getElementById('wdg-css')) return; const st = document.createElement('style'); st.id = 'wdg-css'; st.textContent = WCSS; document.head.appendChild(st); }

/* ---------- drawing one card. D: the topics the app published (now, lib, launch, feed, msgs, acct, icons); W: the widget
   (kind, size, conf); ui: this card's own state (menu open, reply box, search results). Only HTML, so the gallery in the app
   draws the very same thing. ---------- */
const ICON = (D, n, sz = 18) => { const s = ((D && D.icons) || {})[n] || ''; return s.replace(/width="\d+" height="\d+"/, `width="${sz}" height="${sz}"`); };
const covStyle = (u, cols) => u ? `background-image:url('${E(u)}')` : `background-image:linear-gradient(135deg, ${E((cols || [])[0] || '#3a4556')}, ${E((cols || [])[1] || '#141820')})`;
const signedOut = (D, what) => `<div class="wc-empty">${ICON(D, what === 'feed' ? 'social' : 'lock', 30)}<div><b>${what === 'feed' ? 'Sign in to see your feed' : 'Sign in to see your messages'}</b></div><button class="btn sm primary" data-w="signin">Sign in</button></div>`;
function drawCard(W, D, ui) {
  D = D || {}; ui = ui || {}; const k = W.kind, sz = W.size;
  const body = k === 'now' ? drawNow(W, D, ui) : k === 'launcher' ? drawLauncher(W, D, ui) : k === 'library' ? drawLibrary(W, D, ui) : k === 'feed' ? drawFeed(W, D, ui) : k === 'messages' ? drawMsgs(W, D, ui) : drawSocial(W, D, ui);
  return `<div class="wc-in">${body}</div>`;
}
function npColors(n) { const c = (n && n.colors) || [], mix = x => `color-mix(in srgb, ${E(x)} 62%, var(--ink))`; return c.length ? `--np1:${mix(c[0])};--np2:${mix(c[1] || c[0])}` : ''; } // the song's colours, lifted toward the text colour so the bar reads on any glass
function drawNow(W, D, ui) {
  const n = D.now || {}, has = !!n.title, sz = W.size, pp = ICON(D, n.playing ? 'pause' : 'play', sz === 'large' ? 30 : 20), lab = n.playing ? 'Pause' : 'Play';
  const title = has ? E(n.title) : 'Nothing playing', sub = has ? E(n.sub || n.artist || '') : 'Play something in Compass Music Player';
  const cov = `<span class="wc-cov" style="${covStyle(n.cover, n.colors)}" ${sz === 'small' ? '' : `data-w="open-now" role="button" tabindex="-1" aria-label="Open the playing card"`}></span>`;
  const bar = `<div class="np-bar" data-w="seek" role="slider" tabindex="0" aria-label="Position in the song" aria-valuemin="0" aria-valuemax="${Math.round(n.dur || 0)}" aria-valuenow="0" style="${npColors(n)}"><i></i></div>`;
  if (sz === 'small') return `<div class="np-top">${cov}<div class="np-ctl"><button class="pbtn" data-w="toggle" aria-label="${lab}" title="${lab}">${pp}</button><button class="wc-ib sm" data-w="next" aria-label="Next" title="Next">${ICON(D, 'next', 16)}</button></div></div>
    <div class="np-meta" data-w="open" role="button" tabindex="0" aria-label="Open the playing card"><div class="wc-t wc-2" style="font-size:14.5px">${title}</div><div class="wc-s">${sub}</div></div>`;
  if (sz === 'medium') return `${cov}<div class="np-r"><div class="np-title" style="display:flex;gap:8px;align-items:center"><div class="grow"><div class="wc-t wc-2">${title}</div><div class="wc-s">${sub}</div></div><span class="np-eq" aria-hidden="true"><i></i><i></i><i></i></span></div>
    <div>${bar}<div class="np-times"><span class="np-cur">0:00</span><span class="np-rem">-${clock(n.dur)}</span></div></div>
    <div class="np-row"><button class="wc-ib" data-w="prev" aria-label="Previous" title="Previous">${ICON(D, 'prev', 18)}</button><button class="pbtn" data-w="toggle" aria-label="${lab}" title="${lab}">${pp}</button><button class="wc-ib" data-w="next" aria-label="Next" title="Next">${ICON(D, 'next', 18)}</button></div></div>`;
  /* large: the Now Playing card (docs/refs/player-island-expanded.png) */
  const dev = n.device ? `<button class="np-dev on" data-w="devices" aria-haspopup="menu">${ICON(D, 'devices', 16)} Playing on ${E(n.device)}</button>` : `<button class="np-dev" data-w="devices" aria-haspopup="menu">${ICON(D, 'devices', 16)} Compass Connect</button>`;
  const vol = Math.round((n.vol ?? 0.8) * 100);
  return `${cov}<div class="np-title"><div class="grow"><div class="wc-t">${title}</div><div class="wc-s">${sub}</div></div><button class="wc-ib" data-w="more" aria-label="More" title="More" aria-haspopup="menu" aria-expanded="${ui.menu === 'more'}">${ICON(D, 'dots', 20)}</button></div>
    <div>${bar}<div class="np-times"><span class="np-cur">0:00</span><span class="np-rem">-${clock(n.dur)}</span></div></div>
    <div class="np-row"><button class="wc-ib" data-w="prev" aria-label="Previous" title="Previous">${ICON(D, 'prev', 26)}</button><button class="pbtn" data-w="toggle" aria-label="${lab}" title="${lab}">${pp}</button><button class="wc-ib" data-w="next" aria-label="Next" title="Next">${ICON(D, 'next', 26)}</button></div>
    <div class="np-vol"><button class="wc-ib sm" data-w="mute" aria-label="${vol ? 'Mute' : 'Unmute'}" title="${vol ? 'Mute' : 'Unmute'}">${ICON(D, vol ? 'vol' : 'mute', 16)}</button><input type="range" min="0" max="100" value="${vol}" data-w="vol" aria-label="Volume"><span aria-hidden="true">${ICON(D, 'vol', 18)}</span></div>
    ${dev}${ui.menu === 'more' ? `<div class="wc-pop" role="menu" style="bottom:120px">${[
      ['shuffle', 'shuffle', n.shuf ? 'Shuffle is on' : 'Shuffle', n.shuf], ['repeat', 'repeat', n.rep === 'one' ? 'Repeat this song' : n.rep === 'all' ? 'Repeat album' : 'Repeat', !!n.rep],
      ['open-app', 'expand', 'Open in Compass Music Player'], ...(W.conf && W.conf.open ? [['close-card', 'shrink', 'Make it small again']] : []), ['options', 'gear', 'Widget options…']
    ].map(([a, ic, l, on]) => `<button role="menuitem" data-w="${a}" class="${on ? 'on' : ''}">${ICON(D, ic, 16)}${E(l)}</button>`).join('')}</div>` : ''}
    ${ui.menu === 'devices' ? `<div class="wc-pop" role="menu" style="bottom:64px">${(n.devices || []).length ? n.devices.map(d => `<button role="menuitem" data-w="hub-to" data-k="${E(d.id)}" class="${d.active ? 'on' : ''}">${ICON(D, d.here ? 'disc' : 'phone', 16)}${E(d.name)}${d.online ? '' : ' (offline)'}</button>`).join('') : `<p class="wg-note" style="padding:8px">${n.signedIn ? 'Open Compass on your phone or the web to play there.' : 'Sign in to play on your other devices.'}</p>`}</div>` : ''}`;
}
function drawLauncher(W, D, ui) {
  const L = D.launch || {}, daws = L.daws || [], sz = W.size;
  const daw = d => `<button class="wl-daw" data-w="daw" data-k="${E(d.id)}" title="Open ${E(d.name)}">${d.icon ? `<img src="${E(d.icon)}" alt="" draggable="false">` : `<span class="wl-ph">${ICON(D, 'disc', 30)}</span>`}<span>${E(d.name)}</span></button>`;
  if (!L.desk) return `<div class="wc-empty">${ICON(D, 'disc', 30)}<div><b>Launcher</b>Opening DAWs needs Compass Music Player for Windows or Mac.</div></div>`;
  if (!daws.length) return `<div class="wc-h"><b>Launcher</b></div><div class="wc-empty"><div>${L.busy ? 'Looking for DAWs…' : 'No DAWs found yet.'}</div><button class="btn sm" data-w="open-launcher">Open the Launcher</button></div>`;
  if (sz === 'small') return `<div class="wl-daws">${daws.slice(0, 4).map(daw).join('')}</div>`;
  const head = `<div class="wc-h"><b>Launcher</b><span class="grow"></span><button class="wc-ib sm" data-w="open-launcher" aria-label="Open the Launcher" title="Open the Launcher">${ICON(D, 'expand', 15)}</button></div>`;
  const row = `<div class="wl-daws" style="--n:${Math.min(4, Math.max(3, daws.length))}">${daws.slice(0, 4).map(daw).join('')}</div>`;
  if (sz === 'medium') return head + row;
  const R = L.recent || [];
  return `${head}${row}<div class="wl-sec">Recent projects</div><div class="wl-list">${R.length ? R.slice(0, 5).map(p => `<button class="wl-row" data-w="flp" data-k="${E(p.path)}" title="${E(p.path)}">${L.flIcon ? `<img src="${E(L.flIcon)}" alt="">` : ICON(D, 'folder', 22)}<span class="grow"><div class="wc-t">${E(p.name)}</div><div class="wc-s">${p.how === 'opened' ? 'Opened' : 'Saved'} ${E(ago(p.time))}${p.dir ? ' · ' + E(p.dir) : ''}</div></span>${ICON(D, 'play', 14)}</button>`).join('') : `<p class="wg-note">${L.fl ? 'No recent FL Studio projects yet.' : 'Recent projects show here for FL Studio.'}</p>`}</div>`;
}
function drawLibrary(W, D, ui) {
  const B = D.lib || {}, src = (W.conf && W.conf.source) === 'sidebar' ? 'sidebar' : 'recent', sz = W.size, list = ui.results || (src === 'sidebar' ? B.sidebar : B.recent) || [];
  const it = c => `<div class="wb-it${c.playing ? ' on' : ''}"><span class="wc-cov" style="${covStyle(c.cover, c.colors)}"></span><button class="wb-play" data-w="play-col" data-k="${E(c.id)}" aria-label="${c.playing ? 'Pause' : 'Play'} ${E(c.name)}" title="${c.playing ? 'Pause' : 'Play'}">${ICON(D, c.playing ? 'pause' : 'play', 22)}</button><button class="wb-open" data-w="open-col" data-k="${E(c.id)}" aria-label="Open ${E(c.name)} in Compass Music Player" title="Open in Compass Music Player">${ICON(D, 'expand', 13)}</button>${sz === 'small' ? '' : `<button class="wb-n" data-w="open-col" data-k="${E(c.id)}" tabindex="-1">${E(c.name)}</button>`}</div>`;
  if (!(B.recent || []).length && !(B.sidebar || []).length) return `<div class="wc-empty">${ICON(D, 'lib', 30)}<div><b>Your library is empty</b>Add songs in Compass Music Player.</div></div>`;
  if (sz === 'small') return `<div class="wb-grid">${list.slice(0, 4).map(it).join('')}</div>`;
  const tabs = `<div class="wc-tabs" role="tablist"><button role="tab" class="${src === 'recent' ? 'on' : ''}" aria-selected="${src === 'recent'}" data-w="lib-src" data-k="recent">Recent</button><button role="tab" class="${src === 'sidebar' ? 'on' : ''}" aria-selected="${src === 'sidebar'}" data-w="lib-src" data-k="sidebar">Pinned</button></div>`;
  if (sz === 'medium') return `<div class="wc-h"><b>Library</b><span class="grow"></span>${tabs}</div><div class="wb-grid" style="--n:4">${list.slice(0, 4).map(it).join('')}</div>`;
  return `<div class="wc-h"><b>Library</b><span class="grow"></span>${tabs}</div><label class="wb-q">${ICON(D, 'search', 16)}<input class="field" type="search" data-w="lib-q" placeholder="Search projects and albums" aria-label="Search projects and albums" value="${E(ui.q || '')}" autocomplete="off"></label>
    <div class="wb-grid" style="--n:4">${list.length ? list.slice(0, 8).map(it).join('') : `<p class="wg-note" style="grid-column:1/-1">Nothing matches “${E(ui.q || '')}”.</p>`}</div>`;
}
function feedTab(W) { const t = W.conf && W.conf.feed; return t === 'following' ? 'following' : 'foryou'; }
function feedBody(W, D, ui, n) {
  const F = D.feed || {}; if (!F.signedIn) return signedOut(D, 'feed');
  const tab = feedTab(W), L = (F.tabs || {})[tab], sz = W.size;
  const tabs = `<div class="wc-tabs" role="tablist"><button role="tab" class="${tab === 'foryou' ? 'on' : ''}" aria-selected="${tab === 'foryou'}" data-w="feed-tab" data-k="foryou">For you</button><button role="tab" class="${tab === 'following' ? 'on' : ''}" aria-selected="${tab === 'following'}" data-w="feed-tab" data-k="following">Following</button></div>`;
  const post = sz === 'medium' ? p => `<div class="wf-post c" data-w="open-post" data-k="${E(p.id)}" role="button" tabindex="0" aria-label="Post by ${E(p.name)}">${p.av || ''}<div class="wf-b"><div class="wc-s"><b style="color:var(--ink)">${E(p.name)}</b> · ${E(ago(p.at))}</div><div class="wf-tx" style="--lines:1">${E(p.text || p.kind)}</div></div><button class="wf-like${p.liked ? ' on' : ''}" data-w="like" data-k="${E(p.id)}" aria-pressed="${!!p.liked}" aria-label="${p.liked ? 'Unlike' : 'Like'}, ${p.likes || 0} likes">${ICON(D, 'heart', 15)}${p.likes || ''}</button></div>` : p => `<div class="wf-post" data-w="open-post" data-k="${E(p.id)}" role="button" tabindex="0" aria-label="Post by ${E(p.name)}">${p.av || ''}<div class="wf-b"><div class="wc-s"><b style="color:var(--ink)">${E(p.name)}</b> · ${E(ago(p.at))}</div>${p.text ? `<div class="wf-tx" style="--lines:${sz === 'small' ? 4 : 2}">${E(p.text)}</div>` : p.kind ? `<div class="wf-tx">${E(p.kind)}</div>` : ''}
    ${sz === 'small' ? '' : `<div class="wf-acts"><button class="wf-like${p.liked ? ' on' : ''}" data-w="like" data-k="${E(p.id)}" aria-pressed="${!!p.liked}" aria-label="${p.liked ? 'Unlike' : 'Like'}, ${p.likes || 0} likes">${ICON(D, 'heart', 15)}${p.likes || ''}</button><span>${ICON(D, 'bubble', 14).replace('class="ic"', 'class="ic" style="display:inline;vertical-align:-2px"')} ${p.replies || ''}</span></div>`}</div>${p.img && sz === 'large' ? `<span class="wf-img" style="background-image:url('${E(p.img)}')"></span>` : ''}</div>`;
  const list = !L ? `<div class="wc-empty"><div>Loading the feed…</div></div>` : L.err ? `<div class="wc-empty"><div>${E(L.err)}</div><button class="btn sm" data-w="refresh">Try again</button></div>` : !L.posts.length ? `<div class="wc-empty"><div>${tab === 'following' ? 'Nothing new from the people you follow.' : 'Nothing in the feed yet.'}</div></div>` : `<div class="wf-list">${L.posts.slice(0, n).map(post).join('')}</div>`;
  return { tabs, list };
}
function drawFeed(W, D, ui) {
  const F = D.feed || {}; if (!F.signedIn) return signedOut(D, 'feed');
  const b = feedBody(W, D, ui, W.size === 'small' ? 1 : W.size === 'medium' ? 2 : 3);
  return W.size === 'small' ? `<div class="wc-h"><b>${feedTab(W) === 'following' ? 'Following' : 'For you'}</b></div>${b.list}` : `<div class="wc-h"><b>Feed</b><span class="grow"></span>${b.tabs}</div>${b.list}`;
}
function msgBody(W, D, ui, n) {
  const M = D.msgs || {}; if (!M.signedIn) return signedOut(D, 'msgs');
  if (!M.ready) return `<div class="wc-empty">${ICON(D, 'lock', 28)}<div>${M.unread ? `<b>${M.unread} unread</b>` : ''}Open Messages in Compass Music Player to read them here.</div><button class="btn sm" data-w="open-msgs">Open Messages</button></div>`;
  const chats = M.chats || [];
  if (!chats.length) return `<div class="wc-empty">${ICON(D, 'mail', 28)}<div>No chats yet.</div></div>`;
  const row = c => `<div class="wm-row${c.unread ? ' unread' : ''}" data-w="open-chat" data-k="${E(c.id)}" role="button" tabindex="0" aria-label="${E(c.name)}${c.unread ? ', ' + c.unread + ' unread' : ''}">${c.av ? `<span class="wm-av" style="background-image:url('${E(c.av)}')"></span>` : `<span class="wm-av" style="--h:${+c.hue || 210}">${E((c.name || '?').replace(/^@/, '').slice(0, 1).toUpperCase())}</span>`}<div class="wf-b"><div class="wc-t" style="font-size:14px">${E(c.name)}</div><div class="wc-s">${E(c.preview || '')}</div></div>
    ${W.size === 'large' && c.canReply ? `<button class="wc-ib sm" data-w="reply-to" data-k="${E(c.id)}" aria-label="Reply to ${E(c.name)}" title="Reply">${ICON(D, 'send', 15)}</button>` : ''}</div>`;
  const list = `<div class="wf-list">${chats.slice(0, n).map(row).join('')}</div>`;
  const to = ui.replyTo && chats.find(c => c.id === ui.replyTo);
  const reply = W.size === 'large' && to ? `<div class="wm-to">Reply to <b style="color:var(--ink)">${E(to.name)}</b><span class="grow"></span><button class="wc-ib sm" data-w="reply-x" aria-label="Cancel the reply">${ICON(D, 'x', 14)}</button></div><form class="wm-reply" data-w="reply-form"><input class="field" data-w="reply-text" maxlength="2000" placeholder="Message" aria-label="Message to ${E(to.name)}" autocomplete="off" value="${E(ui.draft || '')}"><button class="btn sm primary" data-w="reply-send" ${ui.sending ? 'disabled' : ''}>${ui.sending ? 'Sending…' : 'Send'}</button></form>${ui.sendErr ? `<p class="wg-note" role="alert">${E(ui.sendErr)}</p>` : ''}` : '';
  return { list, reply, unread: M.unread || 0 };
}
function drawMsgs(W, D, ui) {
  const M = D.msgs || {}; if (!M.signedIn) return signedOut(D, 'msgs');
  const b = msgBody(W, D, ui, W.size === 'medium' ? 2 : 4); if (typeof b === 'string') return b;
  if (W.size === 'small') { const top = (M.chats || [])[0]; return `<div class="wc-h"><b>Messages</b></div><div class="wm-big">${b.unread}</div><div class="wc-s">${b.unread === 1 ? 'unread chat' : 'unread chats'}</div>${top ? `<div class="wm-row" data-w="open-chat" data-k="${E(top.id)}" role="button" tabindex="0" style="padding:4px 0;margin-top:auto"><div class="wf-b"><div class="wc-t" style="font-size:14px">${E(top.name)}</div><div class="wc-s wc-2">${E(top.preview || '')}</div></div></div>` : ''}`; }
  return `<div class="wc-h"><b>Messages</b>${b.unread ? `<span class="wc-badge">${b.unread}</span>` : ''}<span class="grow"></span><button class="wc-ib sm" data-w="open-msgs" aria-label="Open Messages" title="Open Messages">${ICON(D, 'expand', 15)}</button></div>${b.list}${b.reply}`;
}
function drawSocial(W, D, ui) {
  const tabs = (W.conf && Array.isArray(W.conf.tabs) && W.conf.tabs.length ? W.conf.tabs : ['feed', 'msgs']).filter(t => t === 'feed' || t === 'msgs');
  const cur = tabs.includes(W.conf && W.conf.tab) ? W.conf.tab : tabs[0], M = D.msgs || {};
  const head = tabs.length > 1 ? `<div class="wc-h"><div class="wc-tabs" role="tablist">${tabs.map(t => `<button role="tab" class="${t === cur ? 'on' : ''}" aria-selected="${t === cur}" data-w="soc-tab" data-k="${t}">${t === 'feed' ? 'Feed' : 'Messages'}${t === 'msgs' && M.unread ? ` <span class="wc-badge">${M.unread}</span>` : ''}</button>`).join('')}</div><span class="grow"></span>${cur === 'feed' && W.size === 'large' ? `<div class="wc-tabs"><button class="${feedTab(W) === 'foryou' ? 'on' : ''}" data-w="feed-tab" data-k="foryou">For you</button><button class="${feedTab(W) === 'following' ? 'on' : ''}" data-w="feed-tab" data-k="following">Following</button></div>` : ''}</div>`
    : `<div class="wc-h"><b>${cur === 'feed' ? 'Feed' : 'Messages'}</b></div>`;
  if (cur === 'feed') { const F = D.feed || {}; if (!F.signedIn) return head + signedOut(D, 'feed'); const b = feedBody(W, D, ui, W.size === 'medium' ? 2 : 3); return head + b.list; }
  if (!M.signedIn) return head + signedOut(D, 'msgs');
  const b = msgBody(W, D, ui, W.size === 'medium' ? 2 : 4); return head + (typeof b === 'string' ? b : b.list + b.reply);
}
/* the card's frame, around drawCard: shadow, the wallpaper's slice, the theme's glass, the rim */
function frameHTML(W, D, opt) {
  const [cw, ch] = opt.card, r = opt.radius || 26, glass = opt.glass || 'wall', id = 'r' + Math.random().toString(36).slice(2, 7);
  return `<div class="wc wc-${W.kind} wc-${W.kind === 'now' ? 'np' : W.kind} ${W.size}${(D.now || {}).playing ? ' playing' : ''}" data-glass="${glass}" style="--m:${opt.margin || 0}px;--cw:${cw}px;--ch:${ch}px;--r:${r}px;--wop:${opt.opacity ?? .62};--clip:path('${squircle(0, 0, cw, ch, r)}')${opt.wall && glass === 'wall' ? `;--wall:url('${opt.wall}')` : ''}">
    <div class="wc-sh"></div><div class="wc-card" tabindex="0" role="group" aria-label="${E(opt.title || '')} widget${opt.keys ? '. Alt and the arrow keys move it.' : ''}"><div class="wc-wall">${opt.wall && glass === 'wall' ? `<i style="${opt.place || ''}"></i>` : ''}</div><div class="wc-surf glass"></div>${drawCard(W, D, opt.ui)}</div>
    <svg class="wc-rim" viewBox="0 0 ${cw} ${ch}" aria-hidden="true"><path d="${squircle(.5, .5, cw - 1, ch - 1, r)}"/></svg></div>`;
}

/* ---------- the theme a card wears: the app's, or a style chosen for it ---------- */
const SKIN_ATTRS = ['data-skin', 'data-crystal', 'data-chrome', 'data-look', 'data-flatbtn', 'data-btn3d', 'data-noartsh', 'data-myth', 'data-mybg', 'data-myr', 'data-myfont'];
function themeFor(T, style) {
  if (!T) return null; const S = style && T.styles && T.styles[style];
  if (!S) return { attrs: T.attrs, style: T.style, cg: T.cg };
  const attrs = { ...T.attrs }; SKIN_ATTRS.forEach(a => delete attrs[a]); Object.assign(attrs, S);
  const style2 = (T.style || '').split(';').filter(d => { const k = d.split(':')[0].trim(); return k && !(T.myKeys || []).includes(k); }).join(';');
  return { attrs, style: style2, cg: T.cg };
}
function applyTheme(T, style) {
  const t = themeFor(T, style); if (!t) return; const r = document.documentElement;
  for (const a of [...r.attributes]) if (/^data-/.test(a.name) && !(a.name in t.attrs)) r.removeAttribute(a.name);
  for (const [k, v] of Object.entries(t.attrs || {})) if (r.getAttribute(k) !== v) r.setAttribute(k, v);
  r.style.cssText = t.style || ''; if (t.cg) { r.style.setProperty('--cg1', t.cg[0]); r.style.setProperty('--cg2', t.cg[1] || t.cg[0]); }
  for (const href of (T.fonts || [])) if (!document.querySelector(`link[data-wf="${CSS.escape(href)}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.wf = href; document.head.appendChild(l); }
}

/* ======================================== a widget window ======================================== */
if (IS_W) {
  const W = window.tpWidget, D = {}, ui = {}; let setup = null, place = null, root = null, tickT = null, moved = false;
  const isOverlay = /[?&]wdg=overlay(&|$)/.test(location.search);
  const boot = async () => {
    injectCSS(); document.documentElement.classList.add('wdg'); root = document.createElement('div'); root.id = 'wdg'; document.body.appendChild(root);
    if (isOverlay) return overlayBoot();
    const h = await W.hello(); setup = h; Object.assign(D, h.topics || {}); applyTheme(D.theme, setup.conf.style); paint();
    W.on('wdg:topic', (k, v) => { D[k] = v; if (k === 'theme') { applyTheme(v, setup.conf.style); return; } if (k === 'now' && setup.kind === 'now' && !ui.menu && quickNow()) return; if (k === 'wall' || relevant(k)) paint(); });
    W.on('wdg:setup', s => { const grew = s.size !== setup.size; setup = { ...setup, ...s }; applyTheme(D.theme, setup.conf.style); paint(grew); });
    W.on('wdg:place', p => { place = p; const i = root.querySelector('.wc-wall > i'); if (i) i.setAttribute('style', placeStyle()); });
    W.on('wdg:board', b => { setup.peeked = b.peeked; });
    W.on('wdg:spot', ms => { const c = root.querySelector('.wc'); if (!c) return; c.classList.add('spot'); setTimeout(() => c.classList.remove('spot'), ms); });
    W.on('wdg:bump', () => { const c = root.querySelector('.wc'); if (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } });
    wire(); document.title = setup.kinds[setup.kind].title + ' – Compass Music Player';
    window.WDGW = { ready: true, D, ui, setup: () => setup, paint }; // for tests
  };
  const relevant = k => ({ now: ['now'], launcher: ['launch'], library: ['lib', 'now'], feed: ['feed'], messages: ['msgs'], social: ['feed', 'msgs'] })[setup.kind].includes(k) || k === 'icons';
  const placeStyle = () => place ? `--dx:${place.x}px;--dy:${place.y}px;--dw:${place.w}px;--dh:${place.h}px` : '';
  function paint(enter) {
    const ae = document.activeElement, keep = ae && root.contains(ae) ? (ae.dataset.w || '') + ':' + (ae.dataset.k || '') : null, val = ae && ae.tagName === 'INPUT' ? [ae.value, ae.selectionStart] : null;
    const P = setup.prefs, glass = (setup.conf.glass || P.glass), op = setup.conf.opacity ?? P.opacity;
    root.innerHTML = frameHTML({ kind: setup.kind, size: setup.size, conf: setup.conf }, D, { card: setup.card, margin: setup.margin, radius: setup.radius, glass: glass === 'wall' && !(D.wall && D.wall.url) ? 'tint' : glass, opacity: op, wall: D.wall && D.wall.url, place: placeStyle(), title: setup.kinds[setup.kind].title, keys: true, ui });
    if (enter) { const i = root.querySelector('.wc-in'); if (i) i.classList.add('enter'); }
    if (keep) { const [w, k] = keep.split(':'), el = root.querySelector(`[data-w="${CSS.escape(w)}"]${k ? `[data-k="${CSS.escape(k)}"]` : ''}`); if (el) { el.focus({ preventScroll: true }); if (val && el.tagName === 'INPUT') { el.value = val[0]; try { el.setSelectionRange(val[1], val[1]); } catch (e) {} } } }
    tickNow();
  }
  /* what's playing: the same song with a new position, play state or volume changes only those, no redraw */
  function quickNow() {
    const n = D.now || {}, c = root.querySelector('.wc'); if (!c || c.dataset.song !== String(n.key || '') || c.dataset.pp !== String(!!n.playing) || c.dataset.dev !== String(n.device || '')) { paint(); const c2 = root.querySelector('.wc'); if (c2) { c2.dataset.song = String(n.key || ''); c2.dataset.pp = String(!!n.playing); c2.dataset.dev = String(n.device || ''); } return true; }
    const v = root.querySelector('[data-w="vol"]'); if (v && document.activeElement !== v && v.__p == null) v.value = Math.round((n.vol ?? .8) * 100);
    tickNow(); return true;
  }
  /* the progress bar ticks four times a second while playing, from the position and the time the app sent; nothing while paused */
  function tickNow() {
    clearInterval(tickT); if (setup.kind !== 'now') return; const n = D.now || {};
    const draw = () => { const p = Math.min(n.dur || 0, (n.pos || 0) + (n.playing ? (Date.now() - (n.at || Date.now())) / 1000 : 0)), f = n.dur ? p / n.dur : 0;
      for (const b of root.querySelectorAll('.np-bar')) { b.style.setProperty('--p', f.toFixed(4)); b.setAttribute('aria-valuenow', Math.round(p)); }
      for (const e of root.querySelectorAll('.np-cur')) { const t = clock(p); if (e.textContent !== t) e.textContent = t; }
      for (const e of root.querySelectorAll('.np-rem')) { const t = '-' + clock((n.dur || 0) - p); if (e.textContent !== t) e.textContent = t; } };
    draw(); if (n.playing && n.dur) tickT = setInterval(draw, 250);
  }
  const act = (a, args) => W.act(a, args);
  function wire() {
    let down = null;
    root.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; const t = e.target; if (t.closest('button, input, select, textarea, a, [data-w="seek"], .wc-pop')) return;
      if (!t.closest('.wc-card')) return; down = { x: e.screenX, y: e.screenY, id: e.pointerId, drag: false }; moved = false;
    });
    let raf = 0, last = null;
    root.addEventListener('pointermove', e => {
      if (!down || e.pointerId !== down.id) return;
      if (!down.drag && Math.hypot(e.screenX - down.x, e.screenY - down.y) > 4) { if (setup.prefs.locked) { down = null; return; } down.drag = true; moved = true; try { root.setPointerCapture(down.id); } catch (x) {} W.drag({ p: 'start', sx: down.x, sy: down.y }); }
      if (down.drag) { last = { p: 'move', sx: e.screenX, sy: e.screenY }; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (last) W.drag(last); }); }
    });
    const up = e => { if (!down) return; if (down.drag) { if (last) W.drag(last); W.drag({ p: 'end' }); } down = null; last = null; };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    /* the transparent gutter lets clicks through to the desktop; the card takes them */
    let over = null; const hov = on => { if (over !== on && !(down && down.drag)) { over = on; W.hover(on); } };
    document.addEventListener('mousemove', e => hov(!!(e.target.closest && e.target.closest('.wc-card'))));
    document.documentElement.addEventListener('mouseleave', () => hov(false));
    root.addEventListener('contextmenu', e => { if (e.target.closest('input, textarea')) return; e.preventDefault(); W.menu(); });
    root.addEventListener('click', e => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); return; } click(e); });
    document.addEventListener('keydown', key); // also when a redraw took the focus away
    root.addEventListener('input', e => { const t = e.target; if (t.dataset.w === 'vol') { clearTimeout(t.__t); t.__p = +t.value; t.__t = setTimeout(() => { act('vol', t.__p / 100); setTimeout(() => { t.__p = null; }, 400); }, 40); } if (t.dataset.w === 'lib-q') search(t.value); if (t.dataset.w === 'reply-text') ui.draft = t.value; });
    root.addEventListener('submit', e => { e.preventDefault(); send(); });
    /* seeking: click or drag along the bar */
    root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-w="seek"]'); if (!b || e.button !== 0) return; const f = ev => { const r = b.getBoundingClientRect(); return Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); };
      b.setPointerCapture(e.pointerId); b.style.setProperty('--p', f(e)); const mv = ev => b.style.setProperty('--p', f(ev)); const end = ev => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', end); act('seek', f(ev)); };
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', end); });
  }
  function key(e) {
    const t = e.target && e.target.closest ? e.target : document.body;
    if (e.altKey && /^Arrow/.test(e.key) && !t.closest('input')) { e.preventDefault(); const s = e.shiftKey ? 90 : 12; W.nudge(e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0); return; }
    if (t.dataset.w === 'seek' && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const n = D.now || {}; if (n.dur) { const p = (n.pos || 0) + (n.playing ? (Date.now() - n.at) / 1000 : 0); act('seek', Math.min(1, Math.max(0, (p + (e.key === 'ArrowRight' ? 5 : -5)) / n.dur))); } return; }
    if (e.key === 'Escape') { if (ui.menu) { ui.menu = null; paint(); return; } if (ui.replyTo) { ui.replyTo = null; paint(); return; } if (setup.conf.open) { W.open(false); return; } }
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute('role') === 'button') { e.preventDefault(); t.click(); }
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); W.menu(); }
  }
  let qT = null;
  function search(q) { ui.q = q; clearTimeout(qT); qT = setTimeout(async () => { if (!q.trim()) { ui.results = null; paint(); return; } const r = await W.ask('search', q); if (ui.q === q) { ui.results = (r && r.items) || []; paint(); } }, 180); }
  async function send() {
    const to = ui.replyTo, text = (ui.draft || '').trim(); if (!to || !text || ui.sending) return; ui.sending = true; ui.sendErr = ''; paint();
    const r = await W.ask('reply', { chat: to, text }); ui.sending = false;
    if (r && r.ok) { ui.draft = ''; ui.replyTo = null; } else ui.sendErr = (r && r.error) || 'Not sent'; paint();
  }
  function click(e) {
    const b = e.target.closest('[data-w]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'FORM') { if (ui.menu && !e.target.closest('.wc-pop')) { ui.menu = null; paint(); } return; }
    const a = b.dataset.w, k = b.dataset.k;
    if (ui.menu && !b.closest('.wc-pop') && a !== 'more' && a !== 'devices') { ui.menu = null; paint(); }
    switch (a) {
      case 'toggle': case 'next': case 'prev': case 'mute': case 'shuffle': case 'repeat': act(a); if (b.closest('.wc-pop')) { ui.menu = null; paint(); } break;
      case 'open': case 'open-now': if (setup.kind === 'now' && setup.base === 'small' && !setup.conf.open) W.open(true); else act('open-app'); break; // the small card opens into the big one
      case 'close-card': ui.menu = null; W.open(false); break;
      case 'more': ui.menu = ui.menu === 'more' ? null : 'more'; paint(); break;
      case 'devices': ui.menu = ui.menu === 'devices' ? null : 'devices'; paint(); break;
      case 'hub-to': ui.menu = null; act('hub-to', k); paint(); break;
      case 'options': ui.menu = null; paint(); W.menu(); break;
      case 'lib-src': W.set({ conf: { source: k } }); break;
      case 'feed-tab': W.set({ conf: { feed: k } }); break;
      case 'soc-tab': W.set({ conf: { tab: k } }); break;
      case 'reply-to': e.stopPropagation(); ui.replyTo = k; ui.sendErr = ''; paint(); { const i = root.querySelector('[data-w="reply-text"]'); if (i) i.focus(); } break;
      case 'reply-x': ui.replyTo = null; paint(); break;
      case 'reply-send': e.preventDefault(); send(); break;
      case 'like': e.stopPropagation(); act('like', k); break;
      case 'seek': case 'vol': case 'lib-q': case 'reply-text': break; // their own handlers
      default: act(a, k);
    }
  }
  /* the drag overlay: where the card will settle, and the edges it lines up with */
  async function overlayBoot() {
    document.documentElement.style.background = 'transparent';
    root.innerHTML = '<div class="wo"><svg aria-hidden="true"><path class="wo-out" d=""/><g class="wo-g"></g></svg></div>';
    const o = root.firstChild, p = o.querySelector('.wo-out'), g = o.querySelector('.wo-g');
    W.on('wdg:topic', (k, v) => { if (k === 'theme') applyTheme(v); });
    W.on('wdg:outline', t => { if (!t) { o.classList.remove('on'); g.innerHTML = ''; return; } p.setAttribute('d', squircle(t.x, t.y, t.w, t.h, t.r)); o.classList.add('on');
      g.innerHTML = (t.guides || []).map(l => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/>`).join(''); });
    try { const h = await W.overlay(); } catch (e) {}
    window.WDGW = { ready: true, overlay: true };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  return;
}

/* ======================================== the app's side (the host) ======================================== */
const TW = tpDesktop.widgets, H = { board: null, sent: {}, dirty: new Set(), covers: new Map(), feed: {}, lastLib: 0 };
const kinds = () => (H.board && H.board.widgets || []).map(w => w.kind);
const wants = (...ks) => kinds().some(k => ks.includes(k));
const publish = (topic, data) => { const j = JSON.stringify(data); if (H.sent[topic] === j) return; H.sent[topic] = j; TW.publish(topic, data); if (UI.wdgScr && S.view === 'settings') galleryRepaint(); };
/* a burst of changes goes out once, in a microtask: timers in a hidden window are slowed to once a minute, microtasks are not */
function dirty(t) { H.dirty.add(t); if (H.dirty.size > 1) return; Promise.resolve().then(flush); }
function flush() { const ts = [...H.dirty]; H.dirty.clear(); for (const t of ts) try { ({ theme: pubTheme, now: pubNow, lib: pubLib, launch: pubLaunch, feed: pubFeed, msgs: pubMsgs })[t](); } catch (e) { console.warn('widgets', t, e); } }

/* a cover for another window: blob: links only work in this page, so it goes over as a small JPEG (like mediaMeta does for Windows) */
function coverURL(src, px, then) {
  if (!src) return ''; if (/^data:/.test(src) && src.length < 300000) return src; const key = src + '@' + px, have = H.covers.get(key); if (have) return have === 'busy' ? '' : have;
  H.covers.set(key, 'busy'); const im = new Image(); im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'), s = Math.min(im.naturalWidth, im.naturalHeight);
    g.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, px, px); H.covers.set(key, cv.toDataURL('image/jpeg', .84)); } catch (e) { H.covers.delete(key); } if (H.covers.size > 200) H.covers.delete(H.covers.keys().next().value); then && then(); };
  im.onerror = () => H.covers.set(key, ''); im.src = src; return '';
}
const colCover = (c, px) => { try { return coverURL(px > 200 ? (artFull(c) || artOf(c)) : artOf(c), px, () => dirty(px > 200 ? 'now' : 'lib')); } catch (e) { return ''; } };

/* the theme: the attributes and variables applySkin and the theme editor put on <html>, Crystal's colours for what's playing,
   the fonts a custom theme loaded, and for "a style just for this widget" the attributes each style sets */
function pubTheme() {
  const r = document.documentElement, attrs = {}; for (const a of r.attributes) if (/^data-/.test(a.name) && a.name !== 'data-form') attrs[a.name] = a.value;
  const pc = typeof playingCol === 'function' && playingCol(), cg = pc ? pcolors(pc) : (() => { const g = document.getElementById('cgbg'), cs = getComputedStyle(g || r); return [cs.getPropertyValue('--cg1').trim() || '#5b6b8a', cs.getPropertyValue('--cg2').trim() || '#2c3346']; })();
  const fonts = [...document.querySelectorAll('link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]')].map(l => l.href).slice(0, 12);
  const tone = r.getAttribute('data-tone') || 'dark', styles = {};
  for (const [id] of (typeof SKINS === 'function' ? SKINS() : [])) { const s = { 'data-tone': tone }; if (id !== 'classic') s['data-skin'] = 'dk'; if (id === 'crystal') s['data-crystal'] = ''; if (id === 'chrome') s['data-chrome'] = ''; if (LOOKS.includes(id)) s['data-look'] = id;
    const b3 = !BTN3D_FLAT.includes(id); s[b3 ? 'data-btn3d' : 'data-flatbtn'] = ''; if (['classic', 'nightshift'].includes(id)) s['data-noartsh'] = ''; styles[id] = s; } // the same rules as applySkin, for a style that isn't the app's
  publish('theme', { attrs, style: r.style.cssText, cg: [cg[0], cg[1] || cg[0]], fonts, styles, myKeys: (typeof applyMyTheme === 'function' && applyMyTheme.set) || [] });
}
/* what's playing: song, cover, colours, where in the song and when that was read, volume, and the device playing it */
function pubNow() {
  const R = typeof hubRemote === 'function' && hubRemote(), t = S.cur && trk(S.cur), pc = t && ((UI.playColId && col(UI.playColId)) || playingCol()) || null;
  let n;
  if (R) { const s = R.s, rt = trk(hubRid(s.trackId)), rc = (s.colId && hubRcol(s.colId)) || (rt && ownerCol(rt)); n = { key: 'r:' + s.trackId, title: s.title || (rt && dispTitle(rt)) || 'Playing', sub: rc ? rc.name : '', playing: !s.paused, pos: hubPos(s), at: Date.now(), dur: s.duration || 0, vol: s.volume ?? 1, device: R.d.name, cover: rc ? colCover(rc, 360) : '', colors: rc ? pcolors(rc) : null }; }
  else if (t) n = { key: t.id + ':' + (UI.playSeq || 0), title: dispTitle(t), sub: pc && !isFolder(pc) ? pc.name : dispArtist(t), artist: dispArtist(t), playing: !!S.playing, pos: Engine.pos(), at: Date.now(), dur: Engine.dur() || verDur(t) || 0, vol: S.vol, cover: pc ? colCover(pc, 360) : '', colors: pc ? pcolors(pc) : null };
  else n = { key: '', title: '', playing: false, pos: 0, dur: 0, vol: S.vol };
  n.shuf = !!S.shuf; n.rep = S.rep || false; n.signedIn = !!(UI.acct && UI.acct.signedIn);
  n.devices = (HUB && HUB.snap && HUB.snap.devices || []).slice(0, 8).map(d => ({ id: d.id, name: d.id === HUB.id ? 'This computer' : d.name, online: !!d.online, active: HUB.snap.active === d.id, here: d.id === HUB.id }));
  n.pos = Math.round(n.pos * 10) / 10; const j = JSON.stringify({ ...n, at: 0, pos: Math.round(n.pos) });
  if (H.nowSig === j && Math.abs(H.nowPos - (n.pos - (n.playing ? (Date.now() - H.nowAt) / 1000 : 0))) < 1.5) return; // same song and state, and the position is where the widgets think it is
  const song = n.key + ':' + n.playing; if (H.nowSong !== song) { H.nowSong = song; dirty('lib'); } // the library's play marks
  H.nowSig = j; H.nowPos = n.pos; H.nowAt = Date.now(); publish('now', n);
  if (pc && H.cgFor !== pc.id) { H.cgFor = pc.id; dirty('theme'); } // Crystal paints the widgets with the playing project's colours
}
/* the library: recent (by when you last played them) and your sidebar's own order ("Pinned") */
function libItem(c) { const playing = !!(S.playing && S.cur && (isFolder(c) ? folderSongs(c).some(t => t.id === S.cur) : c.tracks.includes(S.cur))); return { id: c.id, name: c.name, artist: projArtist(c) || '', cover: colCover(c, 160), colors: pcolors(c), playing }; }
function libCols() { return S.cols.filter(c => !isFolder(c) && !c.archived && !c.example && (c.tracks || []).length); }
function pubLib() {
  if (!wants('library')) return; const all = libCols(), last = c => Math.max(0, ...c.tracks.map(id => (trk(id) || {}).lastPlayed || 0), c.created || 0);
  const recent = all.slice().sort((a, b) => last(b) - last(a)).slice(0, 8), side = [...sideProjects(), ...S.cols.filter(c => isMine(c) && !isFolder(c) && !c.archived)].filter(c => (c.tracks || []).length).slice(0, 8);
  publish('lib', { recent: recent.map(libItem), sidebar: side.map(libItem) });
}
/* the Launcher: the DAWs it found (and their icons) and recent FL Studio projects, through the Launcher's own calls */
async function pubLaunch(force) {
  if (!wants('launcher')) return; const d = tpDesktop.daw; if (!d) return publish('launch', { desk: false });
  S.daws = S.daws || {}; UI.dawIcons = UI.dawIcons || {};
  if (!UI.dawScan || force) { UI.dawScan = 'busy'; try { UI.dawScan = (await d.scan()) || {}; } catch (e) { UI.dawScan = {}; } }
  if (UI.dawScan === 'busy') return publish('launch', { desk: true, busy: true, daws: [] });
  const onMac = /Mac/i.test(navigator.platform || ''), found = id => (S.dawPick || {})[id] || S.daws[id] || UI.dawScan[id];
  const list = DAWS.filter(([id]) => onMac || !['logic', 'garageband'].includes(id)).map(([id, name]) => ({ id, name, path: found(id) })).filter(x => x.path);
  for (const x of list) if (!(x.path in UI.dawIcons)) { UI.dawIcons[x.path] = null; try { UI.dawIcons[x.path] = await d.icon(x.path); } catch (e) {} }
  let recent = Array.isArray(UI.lRecent) ? UI.lRecent : [];
  if (found('fl') && tpDesktop.flp && (force || !Array.isArray(UI.lRecent) || Date.now() - (H.flAt || 0) > 120e3)) { H.flAt = Date.now(); try { recent = UI.lRecent = (await tpDesktop.flp.recent(S.flDirs || [], S.flOpened || [], 9)) || []; } catch (e) {} }
  publish('launch', { desk: true, daws: list.map(x => ({ id: x.id, name: x.name, icon: UI.dawIcons[x.path] || '' })), fl: !!found('fl'), flIcon: found('fl') ? UI.dawIcons[found('fl')] || '' : '', recent: recent.slice(0, 6).map(p => ({ path: p.path, name: p.name, time: p.time, how: p.how, dir: p.dir })) });
}
/* the feed: For you and Following, fetched here (the Social page needn't be open), a few posts each */
const postOut = p => { const a = p.author || {}, m = (p.media || [])[0]; return { id: p.id, name: a.name || a.handle || '', handle: a.handle || '', av: socAv(a), text: String(p.text || '').replace(/\s+/g, ' ').trim().slice(0, 280), kind: p.song ? 'Shared a song' : p.release ? 'Shared an album' : (p.media || []).length ? 'Shared a picture' : '', img: m ? socPic(m.url) : '', likes: p.likes || 0, liked: !!p.liked, replies: p.replies || 0, at: p.created }; };
async function feedLoad(tab) {
  const F = H.feed[tab] || (H.feed[tab] = { posts: null, at: 0 }); if (F.busy) return; F.busy = true;
  const r = await srvJson('GET', '/v1/feed?tab=' + (tab === 'following' ? 'following' : 'foryou')).catch(e => ({ ok: false, error: e.message })); F.busy = false; F.at = Date.now();
  if (r && r.ok) { F.posts = (r.data.posts || []).slice(0, 8); F.err = null; } else F.err = (r && r.error) || 'Couldn\'t load the feed'; dirty('feed');
}
function pubFeed(force) {
  if (!wants('feed', 'social')) return; const signedIn = typeof socIn === 'function' && socIn();
  const tabs = new Set((H.board.widgets || []).filter(w => w.kind === 'feed' || w.kind === 'social').map(w => (w.conf && w.conf.feed) === 'following' ? 'following' : 'foryou'));
  if (signedIn) for (const t of tabs) { const F = H.feed[t]; if (force === true || !F || (!F.busy && Date.now() - F.at > 120e3)) feedLoad(t); }
  const out = {}; for (const t of tabs) { const F = H.feed[t]; if (F && (F.posts || F.err)) out[t] = F.err && !F.posts ? { err: F.err, posts: [] } : { posts: (F.posts || []).map(postOut) }; }
  publish('feed', { signedIn, tabs: out });
}
/* messages: the chats with unread ones first, each with its last message decrypted here (as the Messages page does) */
function pubMsgs(force) {
  if (!wants('messages', 'social')) return; const signedIn = typeof socIn === 'function' && socIn(), M = signedIn && msgM();
  if (signedIn && !UI.soc.m && !UI.msgBoot) { UI.msgBoot = true; msgInit(); }
  if (!M || M.st !== 'ready') { if (signedIn && (force === true || Date.now() - (H.unAt || 0) > 60e3)) { H.unAt = Date.now(); srvJson('GET', '/v1/msg/unread').then(r => { if (r && r.ok) { H.unread = r.data.unread; dirty('msgs'); } }).catch(() => {}); }
    return publish('msgs', { signedIn, ready: false, unread: H.unread || UI.socMsgN || 0 }); }
  if (force === true || Date.now() - (H.msgAt || 0) > 30e3) { H.msgAt = Date.now(); msgRefresh().catch(() => {}); }
  const chats = M.chats.filter(c => !c.archived).slice().sort((a, b) => (b.unread ? 1 : 0) - (a.unread ? 1 : 0) || tgActivity(b) - tgActivity(a)).slice(0, 8).map(c => {
    const L = c.last && M.plain.get(c.last.id + ':' + c.last.ver), mine = c.last && c.last.sender === M.uid && c.kind !== 'self' && c.kind !== 'channel', o = c.kind === 'dm' ? msgOther(c) : null, P = o && o.handle ? UI.soc.people[o.handle] : null;
    return { id: c.id, name: msgName(c), unread: c.muted ? 0 : c.unread || 0, preview: !c.last ? 'No messages yet' : !L ? 'New message' : (mine ? 'You: ' : '') + tgPreview(L), hue: typeof artHue === 'function' ? artHue(msgName(c)) : 210, av: P && P.avatar ? socPic(P.avatar) : '', canReply: typeof tgCanPost === 'function' ? !!tgCanPost(c) : c.kind !== 'channel', at: tgActivity(c) };
  });
  publish('msgs', { signedIn, ready: true, unread: M.chats.filter(c => !c.archived && !c.muted && c.unread).length, chats });
}
const icons = () => Object.fromEntries(['play', 'pause', 'next', 'prev', 'vol', 'mute', 'devices', 'dots', 'heart', 'search', 'bubble', 'expand', 'shrink', 'x', 'folder', 'disc', 'mail', 'lock', 'social', 'send', 'shuffle', 'repeat', 'gear', 'phone', 'lib', 'plus'].map(n => [n, ico(n, 24)]));

/* ---------- what the widgets ask for, run through the app's own actions ---------- */
const nav = view => { act('nav', { dataset: { view } }); };
const showApp = () => TW.showApp();
async function onAct(m) {
  const { a, args, req } = m || {}; let res = { ok: true };
  try {
    switch (a) {
      case 'toggle': case 'next': case 'prev': act(a, { dataset: {} }); break;
      case 'mute': act('pb-mute', { dataset: {} }); break;
      case 'shuffle': act('pb-shuf', { dataset: {} }); break;
      case 'repeat': act('rep', { dataset: {} }); break;
      case 'seek': { const f = Math.min(1, Math.max(0, +args || 0)), R = hubRemote(); if (R) hubCtl('seek', { position: f * (R.s.duration || 0) }); else if (S.cur) { Engine.seek(f * (Engine.dur() || 0)); renderBar(); } break; }
      case 'vol': { const v = Math.min(1, Math.max(0, +args || 0)); if (hubRemote()) { hubCtl('volume', { volume: v }); break; } S.vol = v; Engine.vol(v); $$('input[type=range][data-vol], #vol').forEach(r => { r.value = v; }); save(); renderBar(); break; }
      case 'hub-to': if (args === HUB.id) hubHere(); else hubTo(String(args)); break;
      case 'open-app': showApp(); break;
      case 'play-col': if (col(args)) act('play-col', { dataset: { id: String(args) } }); break;
      case 'open-col': if (col(args)) { showApp(); act('col', { dataset: { id: String(args) } }); } break;
      case 'search': { const q = String(args || '').trim().toLowerCase().slice(0, 80); res = { items: libCols().filter(c => (c.name + ' ' + (projArtist(c) || '')).toLowerCase().includes(q)).slice(0, 8).map(libItem) }; break; }
      case 'daw': act('daw-open', { dataset: { k: String(args) } }); break;
      case 'flp': act('fl-proj', { dataset: { k: String(args) } }); break;
      case 'open-launcher': showApp(); nav('launcher'); break;
      case 'signin': showApp(); act('acct-in', { dataset: {} }); break;
      case 'like': await wdgLike(String(args)); break;
      case 'open-post': showApp(); socFromModal(); socThread(String(args)); break;
      case 'open-msgs': showApp(); if (S.view !== 'social') nav('social'); break;
      case 'open-chat': showApp(); if (S.view !== 'social') nav('social'); setTimeout(() => { if (msgM()) msgOpenChat(String(args)); }, 60); break;
      case 'reply': { const c = args && msgM() && msgM().chats.find(x => x.id === args.chat), text = String((args && args.text) || '').trim().slice(0, 4000); if (!c || !text) throw new Error('That chat is gone');
        await msgSend(c.id, { text }); await msgLoad(c.id).catch(() => {}); msgRefresh().catch(() => {}); H.msgAt = Date.now(); dirty('msgs'); break; }
      case 'refresh': pubFeed(true); pubMsgs(true); break;
      default: res = { ok: false, error: 'Unknown' };
    }
  } catch (e) { res = { ok: false, error: String(e && e.message || e) }; }
  if (req) TW.reply(req, res);
}
async function wdgLike(id) {
  const all = Object.values(H.feed).flatMap(F => F.posts || []).filter(p => p.id === id); if (!all.length) return; const on = !all[0].liked;
  const set = (liked, likes) => all.forEach(p => { p.liked = liked; p.likes = likes; }); const before = [all[0].liked, all[0].likes]; set(on, Math.max(0, all[0].likes + (on ? 1 : -1))); dirty('feed');
  const r = await srvJson(on ? 'POST' : 'DELETE', '/v1/posts/' + encodeURIComponent(id) + '/like', on ? {} : undefined).catch(() => null);
  if (!r || !r.ok) set(...before); else { set(r.data.liked, r.data.likes); try { socCopies(id).forEach(p => { p.liked = r.data.liked; p.likes = r.data.likes; }); } catch (e) {} } dirty('feed');
}

/* ---------- Settings › Widgets ---------- */
const P = () => (H.board && H.board.prefs) || {};
const segW = (key, items, cur, wact, extra = '') => seg('wdg-' + key, items, cur, 'x', extra).replace(/data-act="x"/g, `data-wact="${wact}"`);
const swW = (on, label, wact) => `<button class="switch" role="switch" aria-checked="${!!on}" aria-label="${E(label)}" data-wact="${wact}"></button>`;
const keyLabel = k => String(k || '').replace(/Control/g, 'Ctrl').replace(/CommandOrControl/g, 'Ctrl').replace(/\+/g, ' + ');
const MODE_NOTE = { native: 'On the desktop: under your windows, over the wallpaper and icons, and still there after Show desktop.', bottom: 'On the desktop: under your windows. Windows did not show its desktop layer, so Show desktop (Win+D) hides them until you click.', type: 'On the desktop: at the desktop level, under every window.', none: 'This computer can\'t put widgets on the desktop layer, so "On the desktop" keeps them floating, under the windows you use.' };
function cardHTML() {
  if (!H.board) { refreshBoard(); return `<section class="set-card box" id="wdgcard"><h2>Desktop widgets</h2><p class="faint">Loading…</p></section>`; }
  const B = H.board, p = B.prefs, n = B.widgets.length, mac = B.platform === 'darwin';
  return `<section class="set-card box" id="wdgcard"><h2>Desktop widgets</h2>
    ${setRow('Widgets', '', `<div class="crow"><button class="btn sm primary" data-wact="open">${ico('grid', 14)} Widgets…</button>${n ? `<button class="btn sm" data-wact="peek">${B.peeked ? 'Send back' : 'Bring to front'}</button>` : ''}</div>`, n ? `${n} on your desktop. With widgets out, closing the window keeps Compass Music Player running in the ${mac ? 'menu bar' : 'tray'}.` : 'Now Playing, Launcher, Library, Feed and Messages, on your desktop.')}
    ${setRow('Where widgets sit', '', segW('layer', [['desktop', 'On the desktop'], ['floating', 'Floating'], ['top', 'Always on top']], p.layer, 'layer', 'wrap'), E(MODE_NOTE[B.mode] || ''))}
    ${setRow('Lock widgets', 'Locked widgets can\'t be dragged. Their buttons still work.', swW(p.locked, 'Lock widgets', 'lock'))}
    ${setRow('Snapping', 'Magnet lines widgets up with each other and the screen edges as you drag. The grid also pulls them onto even spacing.', segW('snap', [['magnet', 'Magnet'], ['grid', 'Magnet and grid'], ['off', 'Off']], p.snap, 'snap'))}
    ${setRow('Glass', 'Wallpaper glass shows your wallpaper, frosted, behind the widget. Tinted lets the desktop through.', segW('glass', [['wall', 'Wallpaper'], ['tint', 'Tinted'], ['solid', 'Solid']], p.glass, 'glass'))}
    ${p.glass === 'wall' ? setRow('Frost', '', segW('frost', [['none', 'None'], ['light', 'Light'], ['more', 'More']], p.frost, 'frost')) : ''}
    ${p.glass !== 'solid' ? setRow('Opacity', '', `<div class="set-slide"><input type="range" class="set-rng" id="wdg-op" min="20" max="100" step="1" value="${Math.round(p.opacity * 100)}" aria-label="Widget opacity"><output>${Math.round(p.opacity * 100)}%</output></div>`) : ''}
    ${setRow('Hotkey', `Brings every widget to the front, and sends them back.`, `<div class="crow"><button class="wg-key" data-wact="hotkey" aria-label="Hotkey: ${E(keyLabel(p.hotkey))}. Press to change">${E(keyLabel(p.hotkey) || 'None')}</button>${p.hotkey !== 'Control+Alt+W' ? `<button class="btn sm" data-wact="hotkey-reset">Reset</button>` : ''}</div>`, B.hotkeyOk === false ? 'Another app already uses this hotkey. Pick another.' : '')}
    ${setRow('Start with the computer', 'Your widgets come back when you sign in to the computer. The window stays closed until you open it.', swW(p.login, 'Start with the computer', 'login'))}
  </section>`;
}
function previewHTML(W, scale) {
  const B = H.board || {}, [c, r] = (B.kinds[W.kind].sizes[W.size] || [2, 2]), cw = c * (B.cell || 78) + (c - 1) * (B.gap || 12), ch = r * (B.cell || 78) + (r - 1) * (B.gap || 12), p = P(), glass = (W.conf && W.conf.glass) || p.glass;
  return `<div class="wg-scale" style="width:${Math.round(cw * scale)}px;height:${Math.round(ch * scale)}px" aria-hidden="true"><div style="width:${cw}px;height:${ch}px;transform:scale(${scale})">${frameHTML(W, { ...dataNow(), icons: H.icons }, { card: [cw, ch], margin: 0, radius: B.radius || 26, glass: glass === 'wall' && !(B.wall && B.wall.url) ? 'tint' : glass, opacity: (W.conf && W.conf.opacity) ?? p.opacity, wall: B.wall && B.wall.url, place: '--dw:400%;--dh:300%;--dx:-40%;--dy:-30%', title: B.kinds[W.kind].title })}</div></div>`;
}
const KIND_NOTE = { now: 'The playing card. Small opens into the big Now Playing card.', launcher: 'Your DAWs and recent projects, a click away.', library: 'Recent and pinned projects and albums. Click to play.', feed: 'The latest posts, For you or Following.', messages: 'Unread chats, with a quick reply in Large.', social: 'Feed and Messages in one card, with tabs.' };
function screenHTML() {
  const B = H.board; if (!B) { refreshBoard(); return `<button class="fl-back te-back" data-wact="back">${ico('chevL', 15)} Settings</button><p class="faint">Loading…</p>`; }
  H.galSize = H.galSize || {}; const have = k => B.widgets.filter(w => w.kind === k).length;
  const styles = [['', 'Follow the app\'s theme'], ...(typeof SKINS === 'function' ? SKINS() : [])];
  const sel = (wact, id, cur, items, label) => `<label>${label}<span class="sel box"><select data-wact="${wact}" data-id="${E(id)}">${items.map(([k, l]) => `<option value="${E(k)}" ${String(cur ?? '') === k ? 'selected' : ''}>${E(l)}</option>`).join('')}</select></span></label>`;
  const disp = B.displays || [];
  return `<button class="fl-back te-back" data-wact="back">${ico('chevL', 15)} Settings</button>
    <header class="head"><div><h1>Widgets</h1><p class="faint">Pick a widget and a size, then Add. It lands in the first free spot on your screen. Drag it anywhere; it lines up with the others.</p></div><div class="hact"><button class="btn" data-wact="peek">${B.peeked ? 'Send widgets back' : 'Bring widgets to the front'}</button></div></header>
    ${H.undo ? `<div class="box wg-row" style="padding:10px 14px;margin-bottom:12px"><span>${E((B.kinds[H.undo.kind] || {}).title || 'A widget')} was removed.</span><span class="grow"></span><button class="btn sm" data-wact="undo">Undo</button></div>` : ''}
    <h2 class="wg-h" style="margin:8px 0 10px">Gallery</h2>
    <div class="wg-gal" id="wdg-gal">${Object.entries(B.kinds).map(([k, K]) => { const sizes = Object.keys(K.sizes), s = sizes.includes(H.galSize[k]) ? H.galSize[k] : sizes.includes('medium') ? 'medium' : sizes[0];
      return `<article class="wg-card box" data-kind="${k}"><h3>${E(K.title)}${have(k) ? `<small>${have(k)} on your desktop</small>` : ''}</h3><p class="wg-note">${E(KIND_NOTE[k] || '')}</p><div class="wg-prev" data-prev="${E(JSON.stringify([{ kind: k, size: s, conf: {} }, s === 'large' ? (k === 'now' ? .46 : .62) : s === 'medium' ? .78 : .9]))}" style="${B.wall && B.wall.url ? `--wall:url('${B.wall.url}')` : ''}">${previewHTML({ kind: k, size: s, conf: {} }, s === 'large' ? (k === 'now' ? .46 : .62) : s === 'medium' ? .78 : .9)}</div>
        <div class="wg-row">${segW('gs-' + k, sizes.map(z => [z, SIZE_NAMES[z]]), s, 'gal-size').replace(/data-k="/g, `data-kind="${k}" data-k="`)}<span class="grow"></span><button class="btn sm primary" data-wact="add" data-kind="${k}" data-k="${s}">${ico('plus', 14)} Add</button></div></article>`; }).join('')}</div>
    <h2 class="wg-h" style="margin:22px 0 10px">On your desktop</h2>
    <div class="wg-mine">${B.widgets.length ? B.widgets.map(w => { const K = B.kinds[w.kind], c = w.conf || {};
      return `<article class="wg-item box" data-id="${E(w.id)}"><div class="wg-prev" data-prev="${E(JSON.stringify([{ kind: w.kind, size: w.size, conf: w.conf }, w.size === 'large' ? (w.kind === 'now' ? .24 : .4) : w.size === 'medium' ? .46 : .74]))}" style="${B.wall && B.wall.url ? `--wall:url('${B.wall.url}')` : ''}">${previewHTML(w, w.size === 'large' ? (w.kind === 'now' ? .24 : .4) : w.size === 'medium' ? .46 : .74)}</div>
        <div style="display:grid;gap:10px"><div class="wg-row"><b style="font-size:16px">${E(K.title)}</b><span class="grow"></span><button class="btn sm" data-wact="show" data-id="${E(w.id)}">Show on the desktop</button><button class="btn sm" data-wact="remove" data-id="${E(w.id)}">${ico('trash', 13)} Remove</button></div>
        <div class="wg-row">${segW('sz-' + w.id, Object.keys(K.sizes).map(z => [z, SIZE_NAMES[z]]), w.size, 'size').replace(/data-k="/g, `data-id="${E(w.id)}" data-k="`)}</div>
        <div class="wg-opts">${sel('w-style', w.id, c.style || '', styles, 'Style')}${sel('w-layer', w.id, c.layer || '', [['', 'Like all widgets'], ['desktop', 'On the desktop'], ['floating', 'Floating'], ['top', 'Always on top']], 'Where it sits')}
          ${sel('w-glass', w.id, c.glass || '', [['', 'Like all widgets'], ['wall', 'Wallpaper glass'], ['tint', 'Tinted'], ['solid', 'Solid']], 'Glass')}
          <label>Opacity<input type="range" min="20" max="100" value="${Math.round(((c.opacity ?? P().opacity) || .62) * 100)}" data-wact="w-op" data-id="${E(w.id)}" aria-label="Opacity"></label>
          ${w.kind === 'social' ? `<label>Tabs<span class="sel box"><select data-wact="w-tabs" data-id="${E(w.id)}">${[['feed,msgs', 'Feed and Messages'], ['feed', 'Feed only'], ['msgs', 'Messages only']].map(([k, l]) => `<option value="${k}" ${(c.tabs || ['feed', 'msgs']).join(',') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></span></label>` : ''}
          ${w.kind === 'feed' || w.kind === 'social' ? sel('w-feed', w.id, c.feed || 'foryou', [['foryou', 'For you'], ['following', 'Following']], 'Feed') : ''}
          ${w.kind === 'library' ? sel('w-src', w.id, c.source || 'recent', [['recent', 'Recent'], ['sidebar', 'Pinned (your sidebar\'s order)']], 'Shows') : ''}
          ${disp.length > 1 ? sel('w-disp', w.id, (w.at || {}).d || '', disp.map(d => [d.id, d.name + (d.primary ? ' (main)' : '')]), 'Display') : ''}
          ${sel('w-corner', w.id, '', [['', 'Move to…'], ['tl', 'Top left'], ['tr', 'Top right'], ['c', 'Middle'], ['bl', 'Bottom left'], ['br', 'Bottom right']], 'Position')}</div></div></article>`; }).join('') : `<p class="faint">No widgets yet. Add one from the gallery.</p>`}</div>
    <h2 class="wg-h" style="margin:22px 0 10px">Layouts</h2>
    <div class="box" style="padding:14px;display:grid;gap:10px"><p class="wg-note">Save where your widgets are, with their sizes and settings, and switch back to it later.</p>
      <div class="wg-row"><button class="btn sm" data-wact="pr-save" ${B.widgets.length ? '' : 'disabled'}>Save this layout</button></div>
      ${(B.presets || []).map(p => `<div class="wg-row"><b>${E(p.name)}</b><span class="faint small">${p.n} ${p.n === 1 ? 'widget' : 'widgets'}</span><span class="grow"></span><button class="btn sm" data-wact="pr-apply" data-k="${E(p.name)}">Apply</button><button class="btn sm" data-wact="pr-del" data-k="${E(p.name)}" aria-label="Delete ${E(p.name)}">${ico('trash', 13)}</button></div>`).join('')}</div>`;
}
/* new data: the previews redraw in place, nothing else on the screen moves */
function galleryRepaint() { if (H.galT) return; H.galT = setTimeout(() => { H.galT = null; if (!(UI.wdgScr && S.view === 'settings')) return; for (const el of document.querySelectorAll('.wdgscr [data-prev]')) { try { const [W, s] = JSON.parse(el.dataset.prev); el.innerHTML = previewHTML(W, s); } catch (e) {} } }, 1000); }
async function refreshBoard() { try { H.board = await TW.state(); } catch (e) { return; } boardChanged(); }
function boardChanged() { if (S.view === 'settings') { const c = $('#wdgcard'); if (UI.wdgScr) { renderMain(); } else if (c) { c.outerHTML = cardHTML(); if (typeof applySlides === 'function') applySlides(); } } dirty('lib'); dirty('feed'); dirty('msgs'); pubLaunch(); }
async function board(p) { H.board = await p; if (H.board && H.board.widgets) boardChanged(); else refreshBoard(); }
function recordKey(btn) {
  btn.classList.add('rec'); btn.textContent = 'Press keys…';
  const done = e => { if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); document.removeEventListener('keydown', done, true); btn.classList.remove('rec');
    if (e.key === 'Escape') { boardChanged(); return; }
    const mods = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean), k = e.code.replace(/^Key|^Digit/, '');
    if (!mods.length || !(e.ctrlKey || e.altKey || e.metaKey)) { toast('Use Ctrl, Alt or the Windows key with a letter or a number'); boardChanged(); return; }
    if (mods.join('+') === 'Control' && /^[A-Z0-9]$/.test(k)) { toast('Ctrl with one key is taken by Compass Music Player itself. Add Alt or Shift.'); boardChanged(); return; }
    board(TW.prefs({ hotkey: [...mods, k].join('+') })); };
  document.addEventListener('keydown', done, true);
}
/* clicks and changes in Settings › Widgets */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wact]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return; e.preventDefault(); e.stopPropagation(); const a = b.dataset.wact, k = b.dataset.k, id = b.dataset.id;
  switch (a) {
    case 'open': UI.wdgScr = true; renderMain(); { const m = $('#main'); if (m) m.scrollTop = 0; } break;
    case 'back': UI.wdgScr = false; renderMain(); break;
    case 'peek': board(TW.peek().then(() => TW.state())); break;
    case 'layer': case 'snap': case 'glass': case 'frost': board(TW.prefs({ [a]: k })); break;
    case 'lock': board(TW.prefs({ locked: !P().locked })); break;
    case 'login': board(TW.prefs({ login: !P().login })); break;
    case 'hotkey': recordKey(b); break;
    case 'hotkey-reset': board(TW.prefs({ hotkey: 'Control+Alt+W' })); break;
    case 'gal-size': H.galSize[b.dataset.kind] = k; renderMain(); break;
    case 'add': TW.add(b.dataset.kind, k).then(id2 => { toast(id2 ? 'Added ' + ((H.board.kinds[b.dataset.kind] || {}).title || 'the widget') + ' to your desktop' : 'Couldn\'t add the widget'); refreshBoard(); }); break;
    case 'show': TW.show(id); break;
    case 'remove': TW.remove(id).then(was => { refreshBoard(); if (was) undoToast(was); }); break;
    case 'size': board(TW.set(id, { size: k }).then(() => TW.state())); break;
    case 'undo': if (H.undo) TW.restore(H.undo).then(refreshBoard); H.undo = null; break;
    case 'pr-save': askText('Save this layout', 'Layout ' + ((H.board.presets || []).length + 1)).then(n => { if (n && n.trim()) TW.preset('save', n.trim()).then(refreshBoard); }); break;
    case 'pr-apply': TW.preset('apply', k).then(refreshBoard); break;
    case 'pr-del': TW.preset('remove', k).then(refreshBoard); break;
  }
}, true);
function undoToast(was) { H.undo = was; toast(((H.board && H.board.kinds[was.kind]) || {}).title + ' widget removed. Undo it in Settings › Widgets.'); }
document.addEventListener('change', e => {
  const t = e.target, a = t.dataset && t.dataset.wact; if (!a) return; const id = t.dataset.id, v = t.value;
  const conf = { 'w-style': { style: v || null }, 'w-layer': { layer: v || null }, 'w-glass': { glass: v || null }, 'w-op': { opacity: +v / 100 }, 'w-tabs': { tabs: v.split(',') }, 'w-feed': { feed: v }, 'w-src': { source: v } }[a];
  if (conf) board(TW.set(id, { conf }).then(() => TW.state()));
  else if (a === 'w-disp' || a === 'w-corner') { const w = H.board.widgets.find(x => x.id === id); board(TW.set(id, { place: { d: a === 'w-disp' ? v : (w.at || {}).d, corner: a === 'w-corner' ? v : 'tr' } }).then(() => TW.state())); }
}, true);
document.addEventListener('input', e => { if (e.target.id !== 'wdg-op') return; const v = +e.target.value; const o = e.target.parentElement.querySelector('output'); if (o) o.textContent = v + '%'; clearTimeout(H.opT); H.opT = setTimeout(() => board(TW.prefs({ opacity: v / 100 })), 120); }, true);

/* ---------- start ---------- */
TW.onAct(onAct);
TW.onEvent((k, d) => {
  if (k === 'board') { if (d && d.widgets) H.board = d; else if (d) H.board = { ...(H.board || {}), ...d }; boardChanged(); }
  else if (k === 'wall') { if (H.board) H.board.wall = d; }
  else if (k === 'open-settings') { UI.wdgScr = true; nav('settings'); }
  else if (k === 'removed' && d) { refreshBoard(); undoToast(d); }
});
const dataNow = () => { const o = {}; for (const [k, j] of Object.entries(H.sent)) { try { o[k] = JSON.parse(j); } catch (e) {} } return o; };
function start() {
  injectCSS(); // the cards' styles, for the previews in Settings
  H.icons = icons(); TW.publish('icons', H.icons);
  for (const p of players) for (const ev of ['play', 'pause', 'seeked', 'volumechange', 'durationchange', 'emptied']) p.addEventListener(ev, () => dirty('now'));
  refreshBoard().then(() => { ['theme', 'now', 'lib', 'feed', 'msgs'].forEach(dirty); pubLaunch(); });
  /* a slow look for news, only while a widget shows it: feed every 2 min, chats every 30 s; nothing is sent unless it changed */
  setInterval(() => { if (wants('feed', 'social')) pubFeed(); if (wants('messages', 'social')) pubMsgs(); if (wants('library')) pubLib(); }, 30e3);
  setInterval(() => { if (wants('launcher')) pubLaunch(); }, 120e3);
}
window.WDG = { dirty, cardHTML, screenHTML, on: () => !!UI.wdgScr, undo: () => { if (H.undo) TW.restore(H.undo).then(refreshBoard); H.undo = null; }, _H: H };
if (document.readyState === 'complete') setTimeout(start, 0); else window.addEventListener('load', () => setTimeout(start, 0));
})();
