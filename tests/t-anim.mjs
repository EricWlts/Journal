// F · Bewegungssystem: alle Dauern nur aus --t1…--t4 (+ Ausnahmen), keine Layout-Eigenschaften in Übergängen (außer begründet)
export default (test, h) => {
  const { ok } = h;
  const DUR = [0.16, 0.28, 0.55, 0.82, 2.4];
  // erlaubte Ausnahmen: [Selektor-Muster, Grund]
  const DUR_OK = [
    [/\.a4/, 'Mac-Schreibmodus: automatische, ruhige Inszenierung (1,1–2,2 s), kein Handgriff'],
    [/^#entry\.view$/, 'Mac-Blatt: Schatten-Rückweg 1,2 s gehört zum Schreibmodus'],
    [/\.app::before/, 'Schreibmodus: Verdunklung 1,3 s'],
    [/\.ptr\.spin svg/, 'Dauerschleife des Ladekreisels (infinite)'],
  ];
  const LAYOUT_OK = [
    [/\.weekwrap$/, 'Kopfblock (iPhone): eine Höhe, Liste hält per transform; Umbau würde Sticky-Kopf neu aufbauen'],
    [/\.todayline::(before|after)/, '1px-Haarlinie, ändert sich nur beim Wortwechsel'],
    [/\.rail-t/, 'Scrollleisten-Griff, 4px breit'],
    [/\.segi$/, '1px-Linie unter den Einstellungs-Reitern'],
    [/\.scp-h/, 'Mac-Heute-Kapsel 34×≤90px, rechtsbündig, verschiebt nichts'],
    [/\.scview$|\.scfoot$|\.sidecal\.snapping/, 'Mac-Seitenleiste: Höhe folgt dem Trackpad (direkt), nur Einrasten animiert; eigene kleine Spalte'],
    [/\.row\.snap::after/, 'Löschen-Fläche einer Zeile, absolut, nur beim Zuschnappen'],
    [/\.eimp|\.pbox|\.isrc|\.irl|\.emem/, 'Tagesimpuls/Erinnerung: einmal pro leerem Blatt, kleine Kästen, Text darunter rückt mit'],
    [/\.ylay \.yh/, 'unsichtbare Trefferfläche (nur Hintergrundfarbe)'],
    [/\.view|\.sctabs|\.dsearch/, 'reduced-motion-Liste / Sammelregel']
  ];
  const LAYOUT = /^(top|left|right|bottom|inset|width|height|max-width|max-height|min-width|min-height|margin(-\w+)?|padding(-\w+)?|gap|font-size)$/;
  test('Bewegungssystem: Dauern nur t1–t4, keine Layout-Übergänge außer begründet', async ({ page }) => {
    const found = await page.evaluate(() => {
      const out = [];
      const root = getComputedStyle(document.documentElement);
      const walk = (rules, rm) => { for (const r of rules) {
        if (r.type === 4) { if (!/prefers-reduced-motion/.test(r.conditionText || r.media.mediaText)) walk(r.cssRules, rm); }
        else if (r.style && /transition|animation/.test(r.cssText)) {
          const split = (v, ch) => { const o = []; let d = 0, c = ''; for (const x of v) { if (x === '(') d++; if (x === ')') d--; if (x === ch && !d) { o.push(c); c = ''; } else c += x; } o.push(c); return o; };
          const td = [], tp = [], ad = [];
          for (const m of r.cssText.matchAll(/(transition-duration|transition-property|transition|animation-duration|animation)\s*:\s*([^;]+)/g)) {
            const k = m[1], v = m[2].trim();
            if (k === 'transition-duration') td.push(...split(v, ',').map((x) => x.trim()));
            else if (k === 'transition-property') tp.push(...split(v, ',').map((x) => x.trim()));
            else if (k === 'animation-duration') ad.push(...split(v, ',').map((x) => x.trim()));
            else for (const it of split(v, ',')) { const t = split(it.trim(), ' ').filter((x) => x); const time = t.find((x) => /^[\d.]+m?s$/.test(x) || /^var\(--t\d/.test(x)); if (k === 'transition') { tp.push(t[0]); if (time && t[0] !== 'visibility') td.push(time); } else if (time) ad.push(time); }
          }
          out.push({ sel: r.selectorText, td: td.join(','), ad: ad.join(','), tp: tp.join(',') });
        }
      } };
      for (const ss of document.styleSheets) { try { walk(ss.cssRules); } catch (e) {} }
      return { out, t: ['--t1', '--t2', '--t3', '--t4'].map((v) => root.getPropertyValue(v).trim()) };
    });
    ok(found.t.join() === '.16s,.28s,.55s,.82s', 'Zeitgeber ' + found.t); ok(found.out.length > 150, 'zu wenige Regeln gelesen: ' + found.out.length);
    const bad = [], badL = [];
    const sec = (v) => (v.endsWith('ms') ? parseFloat(v) / 1000 : parseFloat(v));
    for (const r of found.out) {
      for (const d of [r.td, r.ad]) for (const raw of (d || '').split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean)) {
        if (/var\(/.test(raw)) continue;
        const v = sec(raw); if (!v || DUR.some((x) => Math.abs(x - v) < 1e-6) || DUR_OK.some(([re]) => re.test(r.sel))) continue;
        bad.push(r.sel + ' ' + raw);
      }
      for (const p of (r.tp || '').split(',').map((x) => x.trim())) if (LAYOUT.test(p) && !LAYOUT_OK.some(([re]) => re.test(r.sel))) badL.push(r.sel + ' ' + p);
    }
    ok(!bad.length, 'Dauern außerhalb des Systems: ' + bad.slice(0, 12).join(' | '));
    ok(!badL.length, 'Layout-Eigenschaften in Übergängen: ' + badL.slice(0, 12).join(' | '));
  });
};
