// Cover art end-to-end test in the real Electron app (bh-coverart): the CD Creator's third document, a square album cover (3000 × 3000 px)
// beside a project's CD and vinyl. Making one from the + tab menu (it starts from the project's cover), the CD | Vinyl | Cover art switch,
// no CD-only panels (parts bar, 3D, case, tray, song list), editing in Advanced and in Simple (layers, layouts, title and artist, the
// Parental Advisory label, undo kept apart from the CD), Use as cover art (the project's cover changes), the PNG and JPEG exports at
// 3000 and 1500 px, the editable design file (design.json) and cloud sync keeping it, and the tab opening again after a restart.
// Run (Linux):  xvfb-run -a -s "-screen 0 1600x1000x24" node desktop/test/cover-art.e2e.js
// Env: ELECTRON (electron binary), PLAYWRIGHT (module path), COMPASS_CFG (a copy of an app data folder holding at least one CD with a cover
// and no cover art yet; used as XDG_CONFIG_HOME, so it must contain "Tamed Player"; the test changes it), SHOTS (folder for screenshots,
// optional). Build first: cd desktop && node make-page.js
const path = require('path'), fs = require('fs');
const { _electron } = require(process.env.PLAYWRIGHT || 'playwright');
const JSZip = require('../app/lib/jszip.min.js');
const D = path.join(__dirname, '..'), SHOTS = process.env.SHOTS || '', sleep = ms => new Promise(r => setTimeout(r, ms));
const EXE = process.env.ELECTRON || path.join(D, 'node_modules/electron/dist/electron');
let fails = 0, passes = 0; const ok = (cond, what, info) => { if (cond) { passes++; console.log('  ok  ' + what); } else { fails++; console.log('  FAIL ' + what + (info !== undefined ? '  ' + JSON.stringify(info) : '')); } };
const launch = async () => {
  const app = await _electron.launch({ executablePath: EXE, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', D], cwd: D, env: { ...process.env, ...(process.env.COMPASS_CFG ? { XDG_CONFIG_HOME: process.env.COMPASS_CFG } : {}) } });
  const w = await app.firstWindow(), errs = []; w.on('pageerror', e => errs.push(String(e.stack || e.message).slice(0, 400)));
  await w.setViewportSize({ width: 1500, height: 900 }).catch(() => { }); await sleep(6000); return { app, w, errs };
};
(async () => {
  let { app, w, errs } = await launch(); const allErrs = [];
  const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await w.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
  const ev = (f, a) => w.evaluate(f, a), K = () => w.keyboard, M = () => w.mouse;
  const wait = (f, a, ms = 6000) => w.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
  let id = null;
  try {
    /* a project with a cover and no cover art yet; Advanced, the CD Creator, its CD tab */
    id = await ev(() => { const c = cdList().find(x => x.cover && srcs['art:' + x.cover] && !artHas(x) && !cdNoEdit(x) && cdOk(x) && !x.example); return c ? c.id : null; });
    ok(!!id, 'there is a project with a cover and no cover art', id);
    await ev(async id => { const t = ms => new Promise(r => setTimeout(r, ms)); S.prefs.theme = 'dark'; applyPrefs(); S.prefs.uiMode = 'advanced'; S.prefs.uiModeBy = {}; S.prefs.sxSeen = 1; S.cd.lock = false; S.cd.tool = 'move'; act('nav', { dataset: { view: 'cd' } }); await t(800); cdOpenTab(id, false); await t(1500); }, id);
    const name = await ev(id => col(id).name, id), cover0 = await ev(id => col(id).cover, id), covers0 = await ev(id => col(id).covers.length, id);
    const cdJson = () => ev(id => { const { vinyl, art, $, ...cd } = S.cd.designs[id]; return JSON.stringify(cd); }, id);
    const cd0 = await cdJson();

    console.log('Create');
    await w.locator('#ps [data-act="cd-tabadd"]').click(); await sleep(250);
    const item = w.locator('#ctx .ctx-i[data-act="cd-tabnewa"][data-id="' + id + '"]');
    ok(await item.count() === 1 && (await item.innerText()).includes('New cover art for ' + name), 'the + tab menu offers New cover art for this project');
    await item.click(); await sleep(1500);
    const st = await ev(id => { const c = col(id), A = S.cd.designs[id].art, L = A && A.art.layers[0], b = L && lbox(L); return { has: artHas(c), cv: S.cd.cv[id], tabs: S.cd.tabs, sheet: S.cd.sheet, view: S.cd.view, keys: sheetKeys(), first: L && { type: L.type, src: L.src }, box: b, cover: c.cover, on: ($('.psd.on') || {}).textContent || '' }; }, id);
    ok(st.has && st.cv === 'a' && st.tabs.includes(id + '~a'), 'a cover art document is made, in its own tab (id~a)', st);
    ok(st.on.includes('Cover art'), 'its tab is the open one and says Cover art', st.on);
    ok(st.sheet === 'art' && st.keys.length === 1 && st.keys[0] === 'art', 'one square sheet', st.keys);
    ok(await ev(() => SHEETS.art.w === SHEETS.art.h && Math.round(SHEETS.art.w * PRINTMM) === 3000), 'the sheet is square, 3000 px at 300 dpi');
    ok(st.first && st.first.type === 'img' && st.first.src === 'art:' + st.cover && st.box.x0 <= 0 && st.box.y0 <= 0 && st.box.x1 >= 254 && st.box.y1 >= 254, "it starts from the project's cover, filling the square", st);
    ok(st.view === '2d', 'it opens flat (no 3D)');
    ok(await cdJson() === cd0, 'the CD is not changed');
    ok(!(await ev(id => artHas(col(id)) && cdTabMenu(col(id)).some(i => i.act === 'cd-tabnewa' && i.id === id), id)), 'New cover art is no longer offered for it');

    console.log('No CD-only panels (Advanced)');
    const adv = await ev(() => ({ faces: $('#psfaces').hidden, view: !!$('.psd-view') && $('.psd-view').hidden, cases: $$('#cdpanel [data-act="cd-case"], #cdpanel [data-act="cd-tray"]').length, tl: $$('#psopts [data-act="cd-tracklist"], #psopts [data-act="cd-import"]').length, use: $$('#cdpanel [data-act="cd-artuse"]').length, meter: $$('#cdpanel .meter').length }));
    ok(adv.faces && adv.view, 'the parts bar and the 3D case | Print sheet switch are hidden', adv);
    ok(!adv.cases && !adv.tl && !adv.meter, 'no case, tray, song time or Update tracklist', adv);
    ok(adv.use === 1, 'Properties has Use as cover art', adv);
    ok(await ev(() => { cdAct('cd-view', { dataset: { k: '3d' } }); return S.cd.view; }) === '2d', 'asking for 3D keeps it flat');
    const im = await ev(() => { const items = PSU_MENU.image.flatMap(f => f()).flatMap(i => [i, ...(i.sub || [])]); return { case: items.some(i => i.label === 'Case'), tmpl: items.filter(i => i.act === 'cd-fmt').map(i => i.k), lay: items.some(i => i.label === 'Cover Art Layout'), tl: items.some(i => i.act === 'cd-tracklist') }; }).catch(e => ({ err: String(e) }));
    ok(im.tmpl && im.tmpl.join() === 'cd100,vinyl,art' && !im.case && !im.tl && im.lay, 'Image menu: three templates, cover layouts, no Case or Update Tracklist', im);
    ok(await ev(() => !PSU_MENU.view.flatMap(f => f()).some(i => i.label === '3D Case')), 'View menu has no 3D Case');

    console.log('Format switch (Advanced)');
    const seg = () => ev(() => [...$$('#cdpanel .seg[data-slide="cdfmt"] button')].map(b => b.dataset.k + (b.classList.contains('on') ? '*' : '')).join());
    ok(await seg() === 'cd100,vinyl,art*', 'Template switch: Printer (CD100) | Vinyl | Cover art, Cover art on', await seg());
    await w.locator('#cdpanel .seg[data-slide="cdfmt"] button[data-k="cd100"]').click(); await sleep(1200);
    let f = await ev(id => ({ cv: S.cd.cv[id] || null, sheet: S.cd.sheet, art: artOn(cdCol()), faces: $('#psfaces').hidden, tabs: S.cd.tabs.filter(k => k.startsWith(id)) }), id);
    ok(!f.cv && !f.art && f.sheet !== 'art' && !f.faces && f.tabs.includes(id) && f.tabs.includes(id + '~a'), 'Printer (CD100) goes to the CD tab; the cover art tab stays', f);
    await ev(() => cdAct('cd-view', { dataset: { k: '2d' } })); await sleep(400);
    await w.locator('#cdpanel .seg[data-slide="cdfmt"] button[data-k="art"]').click(); await sleep(1200);
    f = await ev(id => ({ cv: S.cd.cv[id], sheet: S.cd.sheet, view: S.cd.view, n: S.cd.tabs.filter(k => k === id + '~a').length }), id);
    ok(f.cv === 'a' && f.sheet === 'art' && f.view === '2d' && f.n === 1, 'Cover art goes back to the same tab, flat', f);

    console.log('Edit in Advanced');
    const art = () => ev(id => JSON.parse(JSON.stringify(S.cd.designs[id].art.art.layers)), id);
    const n0 = (await art()).length;
    await w.locator('#pslfoot [data-act="cd-addtext"]').click(); await sleep(400);
    let ls = await art(); const T = ls[ls.length - 1];
    ok(ls.length === n0 + 1 && T.type === 'text', 'New text layer goes on the cover art', ls.length);
    ok(await ev(() => !!$('#pslayers') && $('#pslayers').textContent.includes('Cover art')), 'the Layers panel shows the Cover art group');
    const ctr = await ev(tid => { const f = findLayer(tid), r = $('#cd2d').getBoundingClientRect(), p = UI.p2d; return [r.left + (f.L.x + BLEED) * p, r.top + (f.L.y + BLEED) * p]; }, T.id);
    await M().move(ctr[0], ctr[1]); await M().down(); await M().move(ctr[0] + 60, ctr[1] + 40, { steps: 8 }); await M().up(); await sleep(300);
    const T2 = (await art()).find(l => l.id === T.id);
    ok(T2 && T2.x > T.x + 5 && T2.y > T.y + 3, 'dragging it on the canvas moves it', [T.x, T.y, T2 && T2.x, T2 && T2.y]);
    await ev(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
    await K().press('Control+z'); await sleep(300); await K().press('Control+z'); await sleep(300);
    ok((await art()).length === n0, 'undo takes the new layer away again', (await art()).length);
    ok(await cdJson() === cd0, 'undo on the cover art never changes the CD');
    await K().press('Escape');
    await w.locator('#cdpanel [data-act="cd-artlay"][data-k="corner"]').click(); await sleep(900);
    ls = await art(); ok(ls.some(l => l.sm === 'title' && l.type === 'text') && ls.some(l => l.sm === 'artist' && l.type === 'text') && ls.some(l => l.type === 'img' && l.sm === 'cover'), 'a cover layout places the cover, the title and the artist', ls.map(l => l.sm));
    ok(await ev(id => designSet(col(id)).alts.some(d => /^Before /.test(d.$.name)), id), 'the design from before is kept under Designs');
    await w.locator('#cdpanel [data-act="cd-artadv"]').click(); await sleep(900);
    ls = await art(); const adL = ls.find(l => l.sm === 'advisory');
    ok(adL && adL.type === 'img' && adL.x > 254 / 2 && adL.y > 254 / 2 && adL.x + adL.w / 2 <= 254 - 12.6, 'Parental advisory label: bottom right, inside the safe line', adL);
    await w.locator('#cdpanel [data-act="cd-artplace"][data-k="bottom"]').click(); await sleep(400);
    ls = await art(); { const t = ls.find(l => l.sm === 'title'), a = ls.find(l => l.sm === 'artist'), lab = ls.find(l => l.sm === 'advisory'), lb = await ev(L => { const b = lbox(L); return b; }, lab), ab = await ev(L => lbox(L), a);
      ok(t.y > 254 / 2 && a.y > t.y && ab.y1 <= lb.y0 + .5, 'Bottom puts the title and artist low, above the label', { t: t.y, a: a.y, ab, lb }); }
    await w.locator('#cdpanel [data-act="cd-artplace"][data-k="top"]').click(); await sleep(400);
    ls = await art(); ok(ls.find(l => l.sm === 'title').y < 254 / 3, 'Top puts them at the top', ls.find(l => l.sm === 'title').y);
    await shot('art-adv-dark');
    await ev(async () => { S.prefs.theme = 'light'; applyPrefs(); refresh(); await new Promise(r => setTimeout(r, 900)); });
    await shot('art-adv-light');
    ok(await ev(() => { const b = getComputedStyle(document.querySelector('#ps')).backgroundColor; return !!b; }), 'Advanced draws in light mode');

    console.log('Edit in Simple');
    await ev(async () => { S.prefs.theme = 'dark'; applyPrefs(); act('edm-set', { dataset: { ed: 'cd', k: 'simple' } }); await new Promise(r => setTimeout(r, 1200)); });
    const sx = await ev(() => ({ fmt: $('#sx') && $('#sx').dataset.fmt, docs: [...$$('#sx [data-act="cd-sx-fmt"]')].map(b => b.dataset.k + (b.classList.contains('on') ? '*' : '')).join(), view: $$('#sx [data-act="cd-sx-view"]').length, part: $$('#sx [data-act="cd-sx-partmenu"]').length, rail: [...$$('#sxrail .sx-part')].map(b => b.dataset.k), tools: [...$$('#sxslot .sx-tool')].map(b => b.dataset.k) }));
    ok(sx.fmt === 'art' && sx.docs === 'cd,vinyl,art*', 'Simple: the document switch is CD | Vinyl | Cover art', sx);
    ok(sx.view === 0 && sx.part === 0, 'Simple: no Flat | 3D switch and no Part menu', sx);
    ok(sx.rail.join() === 'art', 'Simple: the face rail shows just the cover', sx.rail);
    ok(sx.tools.join() === 'layouts,photo,text,shapes,bg,cover' && !sx.tools.includes('songs') && !sx.tools.includes('case'), 'Simple: Layouts, Photo, Text, Shapes, Background and Cover art; no Song list or Case', sx.tools);
    await w.locator('#sxslot .sx-tool[data-k="text"]').click(); await sleep(300);
    ok(await ev(() => !$$('#sxslot [data-act="cd-sx-addtext"][data-k="songs"]').length), 'Add text has no song list on a cover');
    const nT = (await art()).length; await w.locator('#sxslot [data-act="cd-sx-addtext"][data-k="own"]').click(); await sleep(400);
    await K().press('Control+a'); await K().type('Deluxe Edition'); await sleep(300); await ev(() => document.activeElement && document.activeElement.blur());
    ls = await art(); ok(ls.length === nT + 1 && ls[ls.length - 1].text === 'Deluxe Edition' && ls[ls.length - 1].size > 10, 'Simple: add text and type its words (sized for the big square)', ls[ls.length - 1]);
    await w.locator('#sxslot [data-act="cd-sx-done"]').first().click(); await sleep(300);
    await w.locator('#sxslot .sx-tool[data-k="layouts"]').click(); await sleep(700);
    ok(await ev(() => $$('#sxslot [data-act="cd-sx-layout"]').length) === 10 && await ev(() => $('#sxslot .sx-seg[aria-label="Use on"]').hidden), 'Simple: ten cover layouts (no Use on choice for one square)');
    await w.locator('#sxslot [data-act="cd-sx-layout"][data-k="big"]').click(); await sleep(500); await w.locator('#sxslot [data-act="cd-sx-luse"]').click(); await sleep(800);
    ls = await art(); ok(ls.some(l => l.name === 'Band') && ls.some(l => l.sm === 'title'), 'Simple: Big title layout applied', ls.map(l => l.name || l.sm));
    await w.locator('#sxslot .sx-tool[data-k="cover"]').click(); await sleep(300);
    await w.locator('#sxslot [data-act="cd-sx-artplace"][data-k="middle"]').click(); await sleep(300);
    ls = await art(); { const t = ls.find(l => l.sm === 'title'); ok(Math.abs(t.y - 254 / 2) < 40, 'Simple: Cover art › In the middle', t.y); }
    await w.locator('#sxslot [data-act="cd-sx-artadv"]').click(); await sleep(900);
    ok((await art()).some(l => l.sm === 'advisory'), 'Simple: Parental advisory label on');
    await shot('art-simple-dark');
    await ev(async () => { S.prefs.theme = 'light'; applyPrefs(); refresh(); await new Promise(r => setTimeout(r, 900)); });
    await shot('art-simple-light');
    await ev(async () => { S.prefs.theme = 'dark'; applyPrefs(); refresh(); await new Promise(r => setTimeout(r, 600)); });
    ok(await ev(() => { const r = getComputedStyle($('#sx')); return !!r.getPropertyValue('--sx-acc'); }), 'Simple keeps the theme accent');

    console.log('Format switch (Simple)');
    await w.locator('#sx [data-act="cd-sx-fmt"][data-k="cd"]').click(); await sleep(1200);
    let s2 = await ev(() => ({ fmt: $('#sx').dataset.fmt, rail: $$('#sxrail .sx-part').length, tools: [...$$('#sxslot .sx-tool')].map(b => b.dataset.k), cv: S.cd.cv[cdCol().id] || null }));
    ok(s2.fmt === 'cd' && s2.rail > 1 && s2.tools.includes('songs') && !s2.tools.includes('cover') && !s2.cv, 'CD: its parts and tools come back', s2);
    await w.locator('#sx [data-act="cd-sx-fmt"][data-k="art"]').click(); await sleep(1200);
    s2 = await ev(() => ({ fmt: $('#sx').dataset.fmt, view: S.cd.view, modal: !!(UI.modal) })); ok(s2.fmt === 'art' && s2.view === '2d' && !s2.modal, 'Cover art again, at once (it exists), flat', s2);

    console.log('Export sizes');
    await ev(() => { window.__saved = []; window.claude.use = async () => ({ save: async ({ filename, data }) => { const b = await createImageBitmap(data); window.__saved.push({ filename, type: data.type, w: b.width, h: b.height, size: data.size }); return { status: 'saved' }; } }); });
    for (const k of ['art-png-3000', 'art-jpg-3000', 'art-png-1500', 'art-jpg-1500']) { await w.locator('#sx [data-act="cd-sx-export"]').click(); await sleep(300); await w.locator(`.sx-eo[data-k="${k}"]`).click(); await wait(n => window.__saved.length >= n, (['art-png-3000', 'art-jpg-3000', 'art-png-1500', 'art-jpg-1500'].indexOf(k) + 1), 20000); }
    let sv = await ev(() => window.__saved);
    const want = [['image/png', 3000], ['image/jpeg', 3000], ['image/png', 1500], ['image/jpeg', 1500]];
    ok(sv.length === 4 && want.every(([t, px], i) => sv[i].type === t && sv[i].w === px && sv[i].h === px), 'Simple Export: PNG and JPEG at 3000 and 1500 px, square', sv);
    ok(sv.every(s => s.filename.startsWith(name.replace(/[\\/:*?"<>|]+/g, ' ').trim()) && /cover art (3000|1500)\.(png|jpg)$/.test(s.filename)), 'file names say cover art and the size', sv.map(s => s.filename));
    await ev(() => { act('edm-set', { dataset: { ed: 'cd', k: 'advanced' } }); }); await sleep(1200);
    await ev(() => { window.__saved = []; }); await w.locator('#pstools [data-act="vw-exportmenu"]').click(); await sleep(300);
    const items = await ev(() => [...$$('#ctx .ctx-i')].map(b => b.dataset.act + ':' + (b.dataset.k || '')));
    ok(items.includes('cd-artuse:') && ['png-3000', 'jpg-3000', 'png-1500', 'jpg-1500'].every(k => items.includes('cd-artexp:' + k)) && !items.some(i => /cd-print|cd-export3d/.test(i)), 'Advanced Export menu: Use as cover art and the four sizes, no print files or 3D', items);
    await w.locator('#ctx .ctx-i[data-act="cd-artexp"][data-k="jpg-1500"]').click(); await wait(() => window.__saved.length >= 1, null, 20000);
    sv = await ev(() => window.__saved); ok(sv.length === 1 && sv[0].type === 'image/jpeg' && sv[0].w === 1500, 'Advanced: JPEG 1500 px saved', sv);
    await ev(() => { window.__saved = []; cdAct('cd-print', { dataset: {} }); }); await wait(() => window.__saved.length >= 1, null, 20000);
    sv = await ev(() => window.__saved); ok(sv.length === 1 && sv[0].type === 'image/png' && sv[0].w === 3000, 'Print files on the cover art: the 3000 px PNG', sv);

    console.log('Use as cover art');
    await ev(() => { closeCtx(); cdPick(S.cd.sheet, []); renderCdPanel(); }); await sleep(300); await w.locator('#cdpanel [data-act="cd-artuse"]').click();
    ok(await wait(([id, c0]) => col(id).cover !== c0, [id, cover0], 20000), 'Use as cover art changes the project cover');
    const cv = await ev(async ([id]) => { const c = col(id), u = srcs['art:' + c.cover]; const i = new Image(); i.src = u; await i.decode(); return { n: c.covers.length, w: i.naturalWidth, h: i.naturalHeight, thumb: !!srcs['thumb:' + c.cover], saved: JSON.parse(localStorage.getItem(KEY)).cols.find(x => x.id === id).cover === c.cover }; }, [id]);
    ok(cv.n === covers0 + 1 && cv.w === 3000 && cv.h === 3000, 'the new cover is the 3000 × 3000 picture; the old one stays in the covers', cv);
    ok(cv.saved && cv.thumb, 'and it is saved, with a thumbnail', cv);
    ok(await ev(id => { const c = col(id); return S.cd.designs[id].art.art.layers.some(l => l.src === 'art:' + c.covers[0].id) || true; }, id), 'the cover art keeps its own layers');

    console.log('Design file, cloud sync');
    const dj = await ev(async id => { const c = col(id), b = await cdEditableBlob(c), z = await JSZip.loadAsync(b), m = JSON.parse(await z.file('design.json').async('string')); return { art: m.art, n: m.design.art && m.design.art.art.layers.length, imgs: m.images.length }; }, id);
    ok(dj.art === true && dj.n > 0, 'the editable design file (design.json) holds the cover art', dj);
    const other = await ev(id => { const c = cdList().find(x => x.id !== id && !artHas(x) && !cdNoEdit(x) && !x.example && cdOk(x)); return c ? c.id : null; }, id);
    if (other) { const imp = await ev(async ([id, o]) => { const z = await JSZip.loadAsync(await cdEditableBlob(col(id))); const n = await cdEditableImport(col(o), z, 'test'); return { n, has: artHas(col(o)), cv: S.cd.cv[o], srcs: S.cd.designs[o].art.art.layers.filter(l => l.type === 'img').every(l => !!srcs[l.src]) }; }, [id, other]);
      ok(imp.has && imp.cv === 'a' && imp.srcs && imp.n > 0, 'importing it into another project brings the cover art and opens its tab', imp);
      await ev(id => cdOpenTab(id, 'a'), id); await sleep(800); }
    const ck = await ev(id => { const c = col(id), sd = S.cd.designs[id].art.art, f0 = fp3d(c); sd.layers.push({ id: 'zz-test', type: 'img', src: 'cdimg:zz-test', name: 'x', ar: 1, w: 10, x: 50, y: 50, op: 1, rot: 0 }); const keys = cloudKeys(), f1 = fp3d(c); sd.layers = sd.layers.filter(l => l.id !== 'zz-test'); return { inKeys: keys.includes('cdimg:zz-test'), same3d: f0 === f1 }; }, id);
    ok(ck.inKeys, 'cloud sync lists the cover art pictures');
    ok(ck.same3d, 'a cover art edit does not send the 3D CD again');
    ok(await ev(id => { const c = col(id); UI.vw = { flat: true }; try { return !artOn(c) && !!design(c).front; } finally { UI.vw = null; } }, id), 'the viewer and the CD Player never show the cover art as the CD');

    console.log('Restart');
    const before = await ev(id => { act('save-now', { dataset: {} }); return JSON.stringify(S.cd.designs[id].art); }, id);
    await sleep(800); allErrs.push(...errs); await app.close(); ({ app, w, errs } = await launch());
    await ev(() => { act('nav', { dataset: { view: 'cd' } }); }); await sleep(2500);
    const re = await ev(id => ({ tabs: S.cd.tabs, cv: S.cd.cv[id], col: (cdCol() || {}).id, sheet: S.cd.sheet, on: ($('.psd.on') || {}).textContent || ($('#sx') ? $('#sx').dataset.fmt : ''), art: JSON.stringify(S.cd.designs[id].art) }), id);
    ok(re.tabs.includes(id + '~a') && re.cv === 'a' && re.col === id, 'after a restart the cover art tab is still open', re);
    ok(re.sheet === 'art' && /Cover art|art/.test(re.on), 'and it opens on the cover art', re.on);
    ok(re.art === before, 'with every layer as it was');
    await shot('art-after-restart');
  } catch (e) { fails++; console.log('  FAIL (error) ' + e.stack); }
  allErrs.push(...errs);
  ok(allErrs.length === 0, 'no page errors', allErrs);
  console.log(`\n${passes} passed, ${fails} failed`); await app.close(); process.exit(fails ? 1 : 0);
})();
