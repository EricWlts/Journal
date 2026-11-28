// C · Jahresstreifen: --yp (Kupfer bis heute), heller Abschnitt .ym für den gezeigten Monat (nur transform), Gleiten beim Monatswechsel, Kopplung ans Scrollen, im Jahr ausgeblendet
export default (test, h) => {
  const { ok, seed } = h; const M = { motion: true };
  const many = () => Array.from({ length: 50 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i * 3); return { id: 'j' + i, date: d.toLocaleDateString('sv-SE'), title: 'Tag ' + i, text: 'Text ' + i + ' lang genug für eine Karte am Deich.' }; });
  // Abschnitt relativ zur sichtbaren Linie: Lage/Breite in px, dazu die Linienbreite
  const meas = (page) => page.evaluate(() => {
    const l = [...document.querySelectorAll('.yline')].find((x) => x.offsetParent), r = l.getBoundingClientRect(), b = l.querySelector('.ym').getBoundingClientRect(), cs = getComputedStyle(l.querySelector('.ym'));
    return { w: r.width, x: b.left - r.left, bw: b.width, h: cs.height, rad: cs.borderTopLeftRadius, bg: cs.backgroundColor, op: cs.opacity, yp: l.style.getPropertyValue('--yp'), mx: l.style.getPropertyValue('--mx'), title: l.title, cls: l.className };
  });
  const expect = (y, m, w) => { const s = Math.round((new Date(y, m, 1) - new Date(y, 0, 1)) / 864e5), n = new Date(y, m + 1, 0).getDate(), d = ((y % 4 === 0 && y % 100) || y % 400 === 0) ? 366 : 365; return { x: s / d * w, bw: n / d * w }; };
  const shownMonth = (page, device) => page.evaluate((dev) => { if (dev === 'iPhone') return [S.hm.y, S.hm.m]; const r = S.side.mode === 'week' ? weekRef(S.side.w) : null; return r ? [r.getFullYear(), r.getMonth()] : [S.side.y, S.side.m]; }, device);

  test('Jahreslinie: --yp ≈ Tag/Jahr, Abschnitt Maße und Lage zum gezeigten Monat', async ({ page, device, errors }) => {
    await seed(page, many()); await page.waitForTimeout(500);
    const r = await meas(page), n = new Date(), y0 = new Date(n.getFullYear(), 0, 1), days = (new Date(n.getFullYear() + 1, 0, 1) - y0) / 864e5;
    const want = (n - y0) / 864e5 / days * 100;
    ok(Math.abs(parseFloat(r.yp) - want) < 0.5, '--yp ' + r.yp + ' erwartet ' + want.toFixed(2));
    ok(/^Tag \d+ von 36[56]$/.test(r.title), 'Titel ' + r.title);
    ok(r.h === '3px' && r.rad === '2px' && r.bg === 'rgba(244, 239, 229, 0.55)', 'Maße/Farbe ' + r.h + ' ' + r.rad + ' ' + r.bg);
    const [y, m] = await shownMonth(page, device), e = expect(y, m, r.w);
    ok(Math.abs(r.x - e.x) <= 1 && Math.abs(r.bw - e.bw) <= 1, 'Lage ' + r.x.toFixed(1) + '/' + r.bw.toFixed(1) + ' erwartet ' + e.x.toFixed(1) + '/' + e.bw.toFixed(1));
    await page.evaluate(() => document.documentElement.classList.add('night')); await page.waitForTimeout(500);
    const nb = (await meas(page)).bg; ok(/rgba\(244, 239, 229, 0\.\d+\)/.test(nb) && nb !== 'rgba(244, 239, 229, 0.55)', 'Nachtton ' + nb);
    ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
  });

  test('Jahreslinie: Monatswechsel gleitet an die neue Stelle', async ({ page, device }) => {
    await seed(page, many()); await page.waitForTimeout(500);
    const a = await meas(page);
    if (device === 'iPhone') { await page.evaluate(() => { S.monthToggle(); }); await page.waitForTimeout(900); await page.evaluate(() => hmMove(1, null, false)); }
    else { await page.evaluate(() => setSideMode('month')); await page.waitForTimeout(900); await page.locator('#sidecal .scp-a[data-dir="1"]').click(); }
    await page.waitForTimeout(150); const mid = await meas(page); await page.waitForTimeout(1000); const b = await meas(page);
    const [y, m] = await shownMonth(page, device), e = expect(y, m, b.w);
    ok(Math.abs(b.x - e.x) <= 1 && Math.abs(b.bw - e.bw) <= 1, 'neue Lage ' + b.x.toFixed(1) + '/' + b.bw.toFixed(1) + ' erwartet ' + e.x.toFixed(1) + '/' + e.bw.toFixed(1));
    ok(Math.abs(a.x - b.x) > 5, 'Abschnitt hat sich nicht bewegt ' + a.x + ' → ' + b.x);
    const lo = Math.min(a.x, b.x) - 1, hi = Math.max(a.x, b.x) + 1;
    ok(mid.x > lo && mid.x < hi && Math.abs(mid.x - b.x) > 0.5, 'mitten im Gleiten ' + mid.x.toFixed(1) + ' (' + a.x.toFixed(1) + ' → ' + b.x.toFixed(1) + ')');
  }, ['iPhone', 'Mac'], null, M);

  test('Jahreslinie: im Jahr ausgeblendet', async ({ page, device }) => {
    await seed(page, many()); await page.waitForTimeout(500);
    ok((await meas(page)).op === '1', 'Abschnitt nicht sichtbar');
    if (device === 'iPhone') await page.evaluate(() => { S.monthToggle(); }), await page.waitForTimeout(900), await page.evaluate(() => { yrEnter(); });
    else await page.evaluate(() => setSideMode('year'));
    await page.waitForTimeout(1500); const o = await meas(page);
    ok(o.op === '0', 'im Jahr sichtbar: ' + o.op);
  }, ['iPhone', 'Mac'], null, M);

  test('Jahreslinie: Scrollen koppelt den Abschnitt stufenlos an die Liste', async ({ page, device }) => {
    await seed(page, many()); await page.waitForTimeout(500);
    const sc = device === 'iPhone' ? '#home' : '#list', seen = new Set(); let linked = false;
    if (device === 'Mac') await page.evaluate(() => { const L = document.getElementById('list'); L.dispatchEvent(new WheelEvent('wheel', { deltaY: 2000, cancelable: true, bubbles: true })); });
    await page.waitForTimeout(700);
    const end = await page.evaluate((s) => document.querySelector(s).scrollHeight, sc);
    for (let y = 0; y < Math.min(end, 6000); y += 40) {
      await page.evaluate(([s, v]) => { document.querySelector(s).scrollTop = v; }, [sc, y]); await page.waitForTimeout(40);
      const r = await meas(page); const mx = parseFloat(r.mx); linked = linked || /ymL/.test(r.cls);
      if (/ymL/.test(r.cls)) seen.add(mx.toFixed(3));
    }
    const vals = [...seen].map(Number).sort((p, q) => p - q);
    ok(linked, 'Kopplung (Klasse ymL) nie aktiv');
    // gekoppelt: mehr verschiedene Werte als Monate (Zwischenwerte), kein Zeit-Übergang
    ok(vals.length >= 4, 'zu wenige Zwischenwerte: ' + vals.join(','));
    const tr = await page.evaluate(() => getComputedStyle([...document.querySelectorAll('.yline')].find((x) => x.offsetParent).querySelector('.ym')).transitionProperty);
    ok(!/transform/.test(tr) || !(await meas(page)).cls.includes('ymL'), 'Übergang noch aktiv: ' + tr);
    await page.evaluate((s) => { document.querySelector(s).scrollTop = 0; }, sc); await page.waitForTimeout(600);
    ok(!/ymL/.test((await meas(page)).cls), 'Kopplung am Listenanfang nicht gelöst');
  }, ['iPhone', 'Mac'], null, M);

  test('Jahreslinie: über die Jahresgrenze nicht quer fahren, sondern aus- und einblenden (gekoppelt + Zeit-Übergang)', async ({ page }) => {
    await seed(page, many()); await page.waitForTimeout(600);
    const r = await page.evaluate(async () => {
      const out = { link: [], seq: null }; const D = MONTHS[11] + '|2025', J = MONTHS[0] + '|2026', Ap = MONTHS[3] + '|2026', Mr = MONTHS[2] + '|2026';
      const l = [...document.querySelectorAll('.yline')].find((x) => x.offsetParent), g = (n) => parseFloat(l.style.getPropertyValue(n));
      for (const p of [0, .25, .49, .51, .75, 1]) { yMonthLink(D, J, p); out.link.push({ p, mx: g('--mx'), mo: g('--mo') }); }
      yMonthLink(Mr, Ap, .5); out.same = { mo: g('--mo') }; // gleiches Jahr: kein Ausblenden, Mitte zwischen den Monaten
      yMonthLink(null); YM.k = ''; yMonthShow(2025, 11); await new Promise((r) => setTimeout(r, 900));
      const mx0 = g('--mx'); yMonthShow(2026, 0);
      const gh = l.querySelector('.ymx'), m = l.querySelector('.ym');
      out.seq = { ghost: !!gh, ghMx: gh && parseFloat(gh.style.getPropertyValue('--mx')), mx0, mx1: g('--mx'), jump: m.classList.contains('ymj'), tr: getComputedStyle(m).transitionProperty, op: +getComputedStyle(m).opacity };
      await new Promise((r) => setTimeout(r, 800)); out.gone = !l.querySelector('.ymx'); out.end = +getComputedStyle(m).opacity;
      return out;
    });
    const L = r.link; ok(Math.abs(L[0].mo - 1) < .01 && L[0].mx === L[1].mx && L[1].mx === L[2].mx && L[1].mo > .45 && L[1].mo < .55, 'alt: ' + JSON.stringify(L));
    ok(L[2].mo < .05 && L[3].mo < .05 && L[3].mx === L[4].mx && L[4].mx === L[5].mx && L[4].mo > .45 && L[5].mo > .99 && L[3].mx < L[0].mx, 'neu: ' + JSON.stringify(L));
    ok(r.same.mo === 1, 'gleiches Jahr blendet: ' + JSON.stringify(r.same));
    ok(r.seq.ghost && r.seq.ghMx === r.seq.mx0 && r.seq.mx1 < r.seq.mx0 && r.seq.jump && r.seq.op < .5 && r.gone && r.end > .99, 'Zeit-Übergang: ' + JSON.stringify(r.seq));
  }, ['iPhone', 'Mac'], null, M);
};
