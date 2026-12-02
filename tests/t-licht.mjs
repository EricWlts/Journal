// L/M · Licht: Stufen färben Papier und Kopf, Kupfer nur Jahreslinie; Sonnenzeiten aus eigener Rechnung (Ort aus Standort oder Zeitzone); Nachtmodus von Hand
export default (test, h) => {
  const { ok } = h;
  // Farbe/Wert einer CSS-Angabe als Computed-Wert (rgb/rgba) lesen
  const col = (page, expr) => page.evaluate((e) => { const p = document.createElement('i'); p.style.color = e; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; }, expr);
  const rgb = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
  const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const stage = async (page, st, night = false) => { await page.evaluate(([s, n]) => { document.documentElement.dataset.light = s; document.documentElement.classList.toggle('night', n); }, [st, night]); await page.waitForTimeout(450); };
  const at = async (page, hour) => { await page.evaluate((hh) => { const D = Date, off = new D().setHours(hh, 5, 0, 0) - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, hour); };
  const heads = { tag: '#24211d', daemmerung: '#2a211c', abend: '#1c1815', spaet: '#181512' };
  const lines = { tag: '#c27a52', daemmerung: '#c27a52', abend: '#c27a52', spaet: '#c27a52' };
  const glow = { tag: null, daemmerung: [204, 126, 82, .36], abend: null, spaet: null };
  const papers = { tag: ['#f8f3e9', '#e6dece'], daemmerung: ['#f1e9d9', '#dcd1bd'], abend: ['#eadfcb', '#d3c7b1'], spaet: ['#e2d5bd', '#c9bca4'] };

  test('Licht: Kopfton, Jahreslinie, Verlauf je Stufe', async ({ page, device }) => {
    for (const st of ['tag', 'daemmerung', 'abend', 'spaet']) {
      await stage(page, st);
      ok(await col(page, 'var(--sheetbg)') === rgb(papers[st][0]) && await col(page, 'var(--paper)') === rgb(papers[st][1]), st + ' Papier');
      const r = await page.evaluate(() => { const q = (s) => document.querySelector(s); return {
        hero: getComputedStyle(q('#home > .hero')).backgroundColor, body: getComputedStyle(document.body).backgroundColor,
        yl: getComputedStyle(device_yl(), '::after').backgroundColor,
        grad: [...document.querySelectorAll('#stickyTitle,#yLineW,#mwd,#weekwrap,.hero.herorest')].map((el) => getComputedStyle(el).backgroundImage).concat(getComputedStyle(q('.hero.herorest'), '::after').backgroundImage).join(' | ') };
        function device_yl() { return [...document.querySelectorAll('.yline')].find((x) => x.offsetParent) || q('.yline'); } });
      ok(r.hero === rgb(heads[st]) && r.body === rgb(heads[st]), st + ' Kopfton ' + r.hero + ' / ' + r.body);
      ok(r.yl === rgb(lines[st]), st + ' Jahreslinie ' + r.yl);
      ok(/linear-gradient/.test(r.grad), st + ' Verlauf ' + r.grad);
      const hg = await col(page, 'var(--hg)'), a = alpha(hg);
      if (glow[st]) { const g = glow[st]; ok(hg.startsWith('rgba(' + g.slice(0, 3).join(', ')) && Math.abs(a - g[3]) < .006, st + ' Verlauffarbe ' + hg); } else ok(a === 0, st + ' Verlauf nachts: ' + hg);
    }
  });

  test('Licht: Korn 5,5 %, statisch, ohne Klicks', async ({ page, device }) => {
    await stage(page, 'tag');
    const r = await page.evaluate((dev) => { const q = (s) => document.querySelector(s), g = (el, p) => getComputedStyle(el, '::before');
      const els = dev === 'iPhone' ? ['#home > .hero', '#stickyTitle', '#yLineW'] : ['#home > .hero', '#stickyTitle', '.hero.herorest'];
      return { grain: els.map((s) => { const c = g(q(s)); return [s, c.opacity, c.pointerEvents, c.animationName, /icons\/grain\.png/.test(c.backgroundImage), c.position]; }) }; }, device);
    for (const x of r.grain) ok(x[1] === '0.055' && x[2] === 'none' && x[3] === 'none' && x[4] && x[5] === 'absolute', 'Korn ' + JSON.stringify(x));
  });

  test('Licht: Blatt hat überall einen einheitlichen Papierton (kein Verlauf, keine Vignette, kein Korn)', async ({ page, device }) => {
    await h.newEntryViaUI(page, device);
    for (const st of ['tag', 'daemmerung', 'abend', 'spaet']) {
      await stage(page, st);
      const r = await page.evaluate(() => { const e = document.getElementById('entry'), c = getComputedStyle(e); return { bg: c.backgroundImage, b: getComputedStyle(e, '::before').backgroundImage, a: getComputedStyle(e, '::after').backgroundImage }; });
      const fade = (g) => { const m = g.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g); if (!m || m.length !== 2) return false; const v = m.map((x) => { const n = x.match(/[\d.]+/g).map(Number).slice(0, 3); return /^color/.test(x) ? n.map((c) => c * 255) : n; }); return v[0].every((c, i) => Math.abs(c - v[1][i]) < 1); }; // schreiben-6 (Mac): oben löst sich der Text im selben Papierton auf – kein Tonwechsel
      ok(r.bg === 'none' && (r.b === 'none' || fade(r.b)) && r.a === 'none', st + ': ' + JSON.stringify(r));
    }
  });

  test('Licht: Nachtmodus – Kopf, Verlauf aus', async ({ page }) => {
    await stage(page, 'tag', true);
    const r = await page.evaluate(() => { return { hero: getComputedStyle(document.querySelector('#home > .hero')).backgroundColor,
      tc: document.querySelector('meta[name=theme-color]').content }; });
    ok(r.hero === rgb('#0d0b09'), 'Nacht-Kopf ' + r.hero);
    ok(alpha(await col(page, 'var(--hg)')) === 0, 'Nacht: Verlauf'); ok(alpha(await col(page, 'var(--yc)')) === 1 && (await col(page, 'var(--yc)')) === rgb('#c27a52'), 'Nacht: Jahreslinie');
    ok(await page.evaluate(() => { setTheme(); return true; }), 'setTheme');
  });

  test('Licht: Sonne selbst gerechnet – Leer am 21.6., 21.12., 28.11. ≤ 5 min, richtige Stufe; ohne Standort Ort aus der Zeitzone', async ({ page }) => {
    // Bezug: NOAA-Sonnenrechner (Meeus) für 53,2° N, 7,5° O
    const REF = [['2026-06-21', 2, 303, 1321], ['2026-12-21', 1, 522, 974], ['2026-11-28', 1, 497, 979]];
    const r = await page.evaluate((REF) => REF.map(([d, tz, r0, s0]) => {
      // UTC-Mittag des Tages; Minuten in Ortszeit = UTC-Minuten des Geräts in die Zeitzone von Leer umgerechnet
      const t = sunTimes(new Date(d + 'T12:00:00'), 53.2, 7.5), off = new Date(d + 'T12:00:00').getTimezoneOffset() + tz * 60;
      return { d, r: t.r + off, s: t.s + off, r0, s0 }; }), REF);
    for (const x of r) ok(Math.abs(x.r - x.r0) <= 5 && Math.abs(x.s - x.s0) <= 5, 'Sonnenzeiten ' + JSON.stringify(x));
    // Stufen am 28.11. in Leer (Aufgang 8:17, Untergang 16:19): 7:00 spät, 7:40 Tag, 15:30 Dämmerung, 17:10 Abend, 17:55 spät
    const g = await page.evaluate(() => { localStorage.setItem('journal.loc', JSON.stringify({ lat: 53.2, lon: 7.5 }));
      const sh = new Date('2026-11-28T12:00:00').getTimezoneOffset() + 60; /* Gerätezeit ↔ Ortszeit Leer */
      const at = (h, m) => lightStage(new Date(new Date('2026-11-28T00:00:00').getTime() + (h * 60 + m - sh) * 6e4));
      const o = { a: at(7, 0), b: at(7, 40), c: at(15, 30), d: at(17, 10), e: at(17, 55), own: sunPlace().own };
      localStorage.removeItem('journal.loc'); return o; });
    ok(g.a === 'spaet' && g.b === 'tag' && g.c === 'daemmerung' && g.d === 'abend' && g.e === 'spaet' && g.own, 'Stufen: ' + JSON.stringify(g));
    const p = await page.evaluate(() => sunPlace()); ok(!p.own && isFinite(p.lat) && isFinite(p.lon), 'Zeitzonen-Ort: ' + JSON.stringify(p));
    ok(await page.evaluate(() => (localStorage.getItem('journal.light') || 'auto') === 'auto' && S.light === 'auto'), 'Automatisch ist vorausgewählt');
  });

  test('Licht: Papierkontrast – Haupttext ≥ 9:1, Nebentext ≥ 4,5:1 in allen Stufen (Blatt, Fläche, Karte)', async ({ page, device }) => {
    const bad = [];
    for (const st of ['tag', 'daemmerung', 'abend', 'spaet']) {
      await stage(page, st);
      const r = await page.evaluate(() => {
        const num = (c) => c.match(/[\d.]+/g).map(Number), lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        const L = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]), cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
        const mix = (f, b) => { const a = f.length > 3 ? f[3] : 1; return [0, 1, 2].map((i) => f[i] * a + b[i] * (1 - a)); };
        const pr = (host, v) => { const i = document.createElement('i'); i.style.color = v; host.appendChild(i); const c = num(getComputedStyle(i).color); i.remove(); return c; };
        const list = document.getElementById('list'), entry = document.getElementById('entry');
        const sheet = pr(entry, 'var(--sheetbg)'), paper = pr(list, 'var(--paper)'), card = mix(pr(list, 'var(--card)'), paper);
        return { ib: cr(pr(entry, 'var(--ink)'), sheet), nb: cr(pr(entry, 'var(--dimtext)'), sheet), ic: cr(pr(list, 'var(--ink)'), card), nc: cr(pr(list, 'var(--dimtext)'), card), np: cr(pr(list, 'var(--dimtext)'), paper) }; });
      if (r.ib < 9 || r.ic < 9 || r.nb < 4.5 || r.nc < 4.5 || r.np < 4.5) bad.push(st + ' ' + JSON.stringify(r));
    }
    ok(!bad.length, 'zu wenig Kontrast: ' + bad.join(' | '));
  });

  test('Licht: Übergang 2,4 s, cubic-bezier(.4,0,.2,1) auf Variablen und Papier', async ({ page }) => {
    const r = await page.evaluate(() => { const c = getComputedStyle(document.documentElement), l = getComputedStyle(document.getElementById('list')), hm = getComputedStyle(document.getElementById('home'));
      return { p: c.transitionProperty, d: c.transitionDuration, f: c.transitionTimingFunction, ed: hm.transitionProperty + ' ' + hm.transitionDuration, ef: hm.transitionTimingFunction, ld: l.transitionProperty + ' ' + l.transitionDuration }; });
    ok(/--head/.test(r.p) && /--paper/.test(r.p) && /--ink/.test(r.p) && /--hg\b/.test(r.p), 'Eigenschaften: ' + r.p);
    ok(r.d.split(',').every((x) => x.trim() === '2.4s') && r.f.split('),').every((x) => /cubic-bezier\(0\.4, 0, 0\.2, 1/.test(x)), 'html: ' + r.d + ' ' + r.f);
    ok(/background-color 2\.4s/.test(r.ed) && /background-color.*2\.4s/.test(r.ld) && /0\.4, 0, 0\.2, 1/.test(r.ef), 'Papier: ' + r.ed + ' | ' + r.ld + ' | ' + r.ef);
    // Wirkung: nach dem Stufenwechsel ist der Kopf erst nach einiger Zeit am Ziel
    await page.evaluate(() => { document.documentElement.dataset.light = 'tag'; }); await page.waitForTimeout(2800);
    await page.evaluate(() => { document.documentElement.dataset.light = 'spaet'; }); await page.waitForTimeout(600);
    const mid = await page.evaluate(() => getComputedStyle(document.querySelector('#home > .hero')).backgroundColor);
    ok(mid !== 'rgb(24, 21, 18)' && mid !== 'rgb(36, 33, 29)', 'kein weicher Übergang: ' + mid);
    await page.waitForTimeout(2200);
    ok(await page.evaluate(() => getComputedStyle(document.querySelector('#home > .hero')).backgroundColor) === 'rgb(24, 21, 18)', 'Ziel nicht erreicht');
  }, ['iPhone', 'Mac'], null, { motion: true });
};
