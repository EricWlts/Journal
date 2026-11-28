// iPhone-Kopf (Startseite): Ring um den gewählten Tag nie beschnitten, Jahreszahl nie beschnitten, Liste mit fester 16px-Rundung unter dem Kopf, keine Lücke zwischen Kopf und Liste
export default (test, h) => {
  const { ok } = h;
  const M = { motion: true };
  const days = (n, step, from) => Array.from({ length: n }, (_, i) => { const d = new Date(from[0], from[1], from[2]); d.setDate(d.getDate() - i * step); return { id: 'k' + i, date: d.toLocaleDateString('sv-SE'), title: 'Tag ' + i, text: 'Text ' + i + ' lang genug für eine Karte am Deich und noch etwas mehr Text dahinter.' }; });
  const hold = async (page) => { const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 20, y: 700 }] }); return c; }; // Finger bleibt liegen: kein Einrasten
  const scrollTo = async (page, y) => { await page.evaluate((s) => { document.getElementById('home').scrollTop = s; }, y); await page.waitForTimeout(110); };
  const hideRail = (page) => page.addStyleTag({ content: '.rail,.scrub{display:none!important}' });
  // Bildpunkte: Screenshot-Ausschnitt in einer leeren Zweitseite per Canvas dekodieren (keine Zusatzpakete)
  const grab = async (page, clip) => {
    const dp = page.__dp || (page.__dp = await page.context().newPage());
    const png = await page.screenshot({ clip });
    const r = await dp.evaluate(async (b64) => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const cv = new OffscreenCanvas(bm.width, bm.height), cx = cv.getContext('2d'); cx.drawImage(bm, 0, 0); return { w: bm.width, h: bm.height, d: Array.from(cx.getImageData(0, 0, bm.width, bm.height).data) }; }, png.toString('base64'));
    const k = r.w / clip.width;
    return { lum: (x, y) => { const px = Math.max(0, Math.min(r.w - 1, Math.round((x - clip.x) * k))), py = Math.max(0, Math.min(r.h - 1, Math.round((y - clip.y) * k))), i = (py * r.w + px) * 4; return (r.d[i] + r.d[i + 1] + r.d[i + 2]) / 3; },
      max: (x, y) => { let m = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const v = this.lum; m = Math.max(m, 0); } return m; } };
  };
  const pin = async (page, stage) => { await page.evaluate((st) => { const r = document.documentElement; r.style.transition = 'none'; r.dataset.light = st; void r.offsetWidth; }, stage); await page.waitForTimeout(80); };
  const headLum = (page) => page.evaluate(() => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;background:var(--head);width:1px;height:1px'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor.match(/\d+/g).map(Number); e.remove(); return (c[0] + c[1] + c[2]) / 3; });

  const ringGeo = (page) => page.evaluate(() => {
    const wk = document.getElementById('weekwrap'), sel = wk.querySelectorAll('.mpanel')[1].querySelector('.is-sel'); if (!sel) return null;
    const d = sel.querySelector('.dot'), r = d.getBoundingClientRect(), w = wk.getBoundingClientRect(), mw = document.getElementById('mwd').getBoundingClientRect();
    const p = S.hp == null ? 1 : S.hp, vis = w.top + 48 + (wk.classList.contains('mopen') ? (S.hch || 240) * (1 - p) : 0);
    return { top: r.top - 4, bot: r.bottom + 4, cx: r.left + r.width / 2, cy: r.top + r.height / 2, head: mw.bottom, vis, op: +getComputedStyle(sel).opacity * +getComputedStyle(d, '::before').opacity, p };
  });

  test('Kopf: Ring um den gewählten Tag ist beim Einklappen per Scroll vollständig sichtbar', async ({ page, errors }) => {
    await h.seed(page, days(70, 3, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()])); await page.waitForTimeout(400); await hideRail(page);
    await page.evaluate(() => S.monthToggle()); await page.waitForFunction(() => S.mOpen && S.hp === 0, null, { timeout: 3000 }); await page.waitForTimeout(500);
    await hold(page); const hl = await headLum(page); let checked = 0;
    for (const y of [0, 40, 80, 120, 160, 200, 240, 285, 330]) {
      await scrollTo(page, y); const g = await ringGeo(page); if (!g || g.op < 0.9) continue;
      ok(g.top >= g.head - 0.01 && g.bot <= g.vis + 0.01 + 4, `Ring außerhalb des Kopfs bei ${y}: ${JSON.stringify(g)}`); // Ring (Box inkl. 1px Linie) liegt zwischen Kopfunterkante und sichtbarem Block
      const px = await grab(page, { x: Math.max(0, g.cx - 30), y: Math.max(0, g.cy - 30), width: 60, height: 60 });
      const R = 21.5, c = { x: Math.max(0, g.cx - 30) + 30 - (g.cx - Math.max(0, g.cx - 30) - 30), y: 0 };
      const x0 = Math.max(0, g.cx - 30), y0 = Math.max(0, g.cy - 30);
      for (const [nm, dx, dy] of [['oben', 0, -R], ['unten', 0, R], ['links', -R, 0], ['rechts', R, 0]]) {
        let m = 0; for (let ex = -0.7; ex <= 0.7; ex += 0.35) for (let ey = -0.7; ey <= 0.7; ey += 0.35) m = Math.max(m, px.lum(g.cx + dx + ex, g.cy + dy + ey));
        ok(m > hl + 90, `Ring ${nm} bei ${y} beschnitten (Helligkeit ${m.toFixed(0)}, Kopf ${hl.toFixed(0)}, Geo ${JSON.stringify(g)})`);
      } checked++;
    }
    ok(checked >= 5, 'zu wenige Positionen geprüft: ' + checked);
    ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
  }, ['iPhone'], null, { ...M, cdp: true });

  test('Kopf: Ring bleibt beim Ein- und Ausfahren per Titel-Tipp vollständig sichtbar', async ({ page }) => {
    await h.seed(page, days(40, 3, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()])); await page.waitForTimeout(400);
    await page.evaluate(() => { window.__g = []; (function f() { const wk = document.getElementById('weekwrap'), sel = wk.querySelectorAll('.mpanel')[1].querySelector('.is-sel'); if (sel) { const d = sel.querySelector('.dot'), r = d.getBoundingClientRect(), w = wk.getBoundingClientRect(), mw = document.getElementById('mwd').getBoundingClientRect(), p = S.hp == null ? 1 : S.hp;
      window.__g.push({ top: r.top - 4, bot: r.bottom + 4, head: mw.bottom, vis: w.top + 48 + (wk.classList.contains('mopen') ? (S.hch || 240) * (1 - p) : 0), op: +getComputedStyle(sel).opacity * +getComputedStyle(d, '::before').opacity, p }); } window.__r = requestAnimationFrame(f); })(); });
    await page.evaluate(() => S.monthToggle()); await page.waitForTimeout(900); await scrollTo(page, 60); await page.evaluate(() => S.monthToggle()); await page.waitForTimeout(900); await page.evaluate(() => S.monthToggle()); await page.waitForTimeout(900);
    const g = await page.evaluate(() => { cancelAnimationFrame(window.__r); return window.__g; });
    ok(g.length > 30, 'zu wenige Bilder: ' + g.length);
    const bad = g.filter((x) => x.op > 0.9 && (x.top < x.head - 0.5 || x.bot > x.vis + 4.5));
    ok(!bad.length, 'Ring beschnitten in ' + bad.length + ' Bildern, z. B. ' + JSON.stringify(bad[0]));
  }, ['iPhone'], null, M);

  test('Kopf: Jahreszahl wird beim Scrollen über Monats- und Jahresgrenzen nie beschnitten', async ({ page, errors }) => {
    await h.seed(page, days(110, 3, [2027, 3, 25])); await page.waitForTimeout(400); await hold(page); let seen = 0;
    for (let y = 300; y < 2600; y += 20) {
      await scrollTo(page, y);
      const r = await page.evaluate(() => [...document.querySelectorAll('#homeTitle, #homeTitleNext')].map((el) => {
        const yy = el.querySelector('.y'); if (!yy || +getComputedStyle(el).opacity < 0.02) return null;
        const b = el.getBoundingClientRect(), k = b.width / (el.offsetWidth || 1), cp = (getComputedStyle(el).clipPath.match(/-?[\d.]+px/g) || []).map(parseFloat), yb = yy.getBoundingClientRect();
        return { y: yy.textContent, right: yb.right, left: yb.left, clipR: b.right - (cp[1] || 0) * k, clipL: b.left - (cp[3] || 0) * k, clipT: b.top - (cp[0] || 0) * k, top: yb.top };
      }).filter(Boolean));
      for (const t of r) { seen++; ok(t.right + 4 <= t.clipR && t.left >= t.clipL, 'Jahreszahl ' + t.y + ' beschnitten bei ' + y + ': ' + JSON.stringify(t)); }
    }
    ok(seen > 40, 'zu wenige Titel geprüft: ' + seen); ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
  }, ['iPhone'], null, { ...M, cdp: true });

  test('Kopf: Liste hat 16px-Rundung oben, Kopf und Liste ohne Lücke und ohne durchscheinenden Text', async ({ page, errors }) => {
    await h.seed(page, days(60, 2, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()])); await page.waitForTimeout(400); await hideRail(page); await pin(page, 'tag'); // Lichtstufe fest (sonst hängt der Vergleich mit dem Kopfton von der Uhrzeit ab: Morgen/Abend haben den Verlauf --hg)
    ok(await page.evaluate(() => { const c = getComputedStyle(document.getElementById('list')); return c.borderTopLeftRadius === '16px' && c.borderTopRightRadius === '16px'; }), 'Liste ohne 16px-Rundung');
    const hl = await headLum(page); let n = 0;
    for (const y of [0, 100, 250, 290, 330, 400, 560, 800]) {
      await scrollTo(page, y); await page.waitForTimeout(150);
      const g = await page.evaluate(() => { const w = document.getElementById('weekwrap').getBoundingClientRect(), l = document.getElementById('list').getBoundingClientRect(), capped = document.getElementById('weekwrap').classList.contains('capped'), d = document.querySelectorAll('#weekwrap .mpanel')[1].querySelector('.is-sel .dot').getBoundingClientRect(); return { bottom: w.top + 48, listTop: l.top, capped, dx: d.left + d.width / 2 }; });
      if (!g.capped) continue; n++;
      const px = await grab(page, { x: 0, y: g.bottom - 8, width: 390, height: 16 });
      for (const dy of [-1]) for (let x = 2; x < 388; x += 3) if (Math.abs(x - g.dx) > 8) ok(Math.abs(px.lum(x, g.bottom + dy) - hl) < 22, `Lücke/Durchscheinen über der Kante bei ${y}: x ${x}, dy ${dy}, Helligkeit ${px.lum(x, g.bottom + dy).toFixed(0)}`);
      for (const x of [1.5, 388.5]) ok(Math.abs(px.lum(x, g.bottom + 2) - hl) < 22, `Außenecke 2px unter der Kopfkante nicht Kopffarbe bei ${y}: x ${x}, ${px.lum(x, g.bottom + 2).toFixed(0)}`);
      ok(px.lum(195, g.bottom + 6) > hl + 60, `Mitte unter der Kante nicht Papier/Karte bei ${y}`);
    }
    ok(n >= 3, 'zu wenige gekappte Zustände: ' + n); ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
  }, ['iPhone'], null, M);

  test('Kopf: Plus-Knopf weicht beim Scrollen nach unten ohne am linken Rand zu erscheinen', async ({ page }) => {
    await h.seed(page, days(40, 3, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()])); await page.waitForTimeout(400);
    await page.evaluate(() => { window.__l = []; (function f() { const r = document.getElementById('homePlus').getBoundingClientRect(); window.__l.push([r.left, +getComputedStyle(document.getElementById('homePlus')).opacity]); window.__r = requestAnimationFrame(f); })(); });
    for (const y of [150, 400, 700, 300, 0]) { await scrollTo(page, y); await page.waitForTimeout(450); }
    const l = await page.evaluate(() => { cancelAnimationFrame(window.__r); return window.__l; });
    ok(l.length > 20, 'zu wenige Bilder'); const bad = l.filter((x) => x[0] < 200);
    ok(!bad.length, 'Knopf stand am linken Rand: ' + JSON.stringify(bad[0]));
  }, ['iPhone'], null, M);

  test('Kopf: Ecken unter dem Kopf tragen denselben Verlauf wie das Stück darüber (Morgen, Abend)', async ({ page, errors }) => {
    await h.seed(page, days(60, 2, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()])); await page.waitForTimeout(400); await hideRail(page);
    let n = 0;
    for (const stage of ['tag', 'daemmerung']) {
      await pin(page, stage);
      for (const y of [250, 400, 800]) {
        await scrollTo(page, y); await page.waitForTimeout(150);
        const g = await page.evaluate(() => { const w = document.getElementById('weekwrap'); return { bottom: w.getBoundingClientRect().top + 48, capped: w.classList.contains('capped') }; });
        if (!g.capped) continue; n++;
        const px = await grab(page, { x: 0, y: g.bottom - 8, width: 390, height: 16 });
        for (const x of [1.5, 388.5]) { const a = px.lum(x, g.bottom - 2), b = px.lum(x, g.bottom + 2); ok(Math.abs(a - b) < 9, `${stage} bei ${y}: flache Kante an der Ecke x ${x}: darüber ${a.toFixed(0)}, Ecke ${b.toFixed(0)}`); }
      }
    }
    ok(n >= 4, 'zu wenige gekappte Zustände: ' + n); ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
  }, ['iPhone'], null, M);
};
