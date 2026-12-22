// F · Bewegungssystem: alle Dauern nur aus --t1…--t4 (+ Ausnahmen), keine Layout-Eigenschaften in Übergängen (außer begründet)
export default (test, h) => {
  const { ok, seed } = h;
  // erlaubte Ausnahmen: [Selektor-Muster, Grund]
  const DUR_OK = [
    [/\.a4/, 'Mac-Schreibmodus: automatische, ruhige Inszenierung (1,1–2,2 s), kein Handgriff'],
    [/^#entry\.view$/, 'Mac-Blatt: Schatten-Rückweg 1,2 s gehört zum Schreibmodus'],
    [/\.app::before/, 'Schreibmodus: Verdunklung 1,3 s'],
    [/\.ptr\.spin svg/, 'Dauerschleife des Ladekreisels (infinite)'],
    [
      /\.mxf/,
      'Monat wechseln (bewegung-1): Zählzeile überblendet 0,35 s an Ort und Stelle – Erics abgenommener Prototyp-Wert (×1,25), bewusst außerhalb von --t1…--t4'
    ],
    [
      /\.row\.plt\b/,
      'Eintrag wechseln (bewegung-3, Mac): Text der neuen Karte wird in 0,38 s ab 0,135 s hell, während die Fläche (0,74 s) darunter ankommt – Erics abgenommene Prototyp-Werte (× 1,35), bewusst außerhalb von --t1…--t4'
    ],
    [
      /(#entry|\.sf)\.fx\b.*\.(closing|down)\b|\.sfc\b|^\.rep$/,
      'Blatt öffnen/schließen (bewegung-4, iPhone): Schließen 0,62 s --se, Kartenkopie blendet in 0,14 s linear aus – Erics abgenommene Prototyp-Werte, bewusst außerhalb von --t1…--t4 (Öffnen = --t4)'
    ],
    [
      /#home\.(ylock|ywk|yr)\b|#weekwrap \.ylay|\.otdy|\.yseg|#weekCount/,
      'Jahr öffnen/schließen (bewegung-5, iPhone) und Schalter „Monate | Übersicht“: Welle 0,2/0,35/0,688 s, Vorhang 0,875 s, Staffel 25/30/45/10 ms – Erics abgenommene Prototyp-Werte (C1 · Welle, × 1,25), bewusst außerhalb von --t1…--t4'
    ],
    [
      /\.ecaret/,
      'Schreibmarke (Mac): weiches Blinken 1,15 s (Dauerschleife), Mitgleiten in der Zeile 70 ms – schneller als --t1, sonst hinkt sie dem Tippen nach'
    ]
  ];
  const LAYOUT_OK = [
    [/\.weekwrap$/, 'Kopfblock (iPhone): eine Höhe, Liste hält per transform; Umbau würde Sticky-Kopf neu aufbauen'],
    [/\.todayline::(before|after)/, '1px-Haarlinie, ändert sich nur beim Wortwechsel'],
    [/\.rail-t/, 'Scrollleisten-Griff, 4px breit'],
    [/\.segi$/, '1px-Linie unter den Einstellungs-Reitern'],
    [/\.scp-h/, 'Mac-Heute-Kapsel 34×≤90px, rechtsbündig, verschiebt nichts'],
    [
      /\.scview$|\.scfoot$|\.sidecal\.snapping/,
      'Mac-Seitenleiste: Höhe folgt dem Trackpad (direkt), nur Einrasten animiert; eigene kleine Spalte'
    ],
    [/\.row\.snap::after/, 'Löschen-Fläche einer Zeile, absolut, nur beim Zuschnappen'],
    [
      /\.eimp|\.itx|\.pbox|\.isrc|\.irl|\.emem/,
      'Tagesimpuls: Höhe gleitet nur beim Tipp auf „Andere Frage laden“ (vor dem Schreiben), sonst steht er fest'
    ],
    [/\.ylay \.yh/, 'unsichtbare Trefferfläche (nur Hintergrundfarbe)'],
    [/\.view|\.sctabs|\.dsearch/, 'reduced-motion-Liste / Sammelregel']
  ];
  const LAYOUT =
    /^(top|left|right|bottom|inset|width|height|max-width|max-height|min-width|min-height|margin(-\w+)?|padding(-\w+)?|gap|font-size)$/;
  test('Bewegungssystem: Dauern nur t1–t4, keine Layout-Übergänge außer begründet', async ({ page }) => {
    const found = await page.evaluate(() => {
      const out = [];
      const root = getComputedStyle(document.documentElement);
      const walk = (rules, rm) => {
        for (const r of rules) {
          if (r.type === 4) {
            if (!/prefers-reduced-motion/.test(r.conditionText || r.media.mediaText)) walk(r.cssRules, rm);
          } else if (r.style && /transition|animation/.test(r.cssText)) {
            const split = (v, ch) => {
              const o = [];
              let d = 0,
                c = '';
              for (const x of v) {
                if (x === '(') d++;
                if (x === ')') d--;
                if (x === ch && !d) {
                  o.push(c);
                  c = '';
                } else c += x;
              }
              o.push(c);
              return o;
            };
            const td = [],
              tp = [],
              ad = [];
            for (const m of r.cssText.matchAll(
              /(transition-duration|transition-property|transition|animation-duration|animation)\s*:\s*([^;]+)/g
            )) {
              const k = m[1],
                v = m[2].trim();
              if (k === 'transition-duration') td.push(...split(v, ',').map((x) => x.trim()));
              else if (k === 'transition-property') tp.push(...split(v, ',').map((x) => x.trim()));
              else if (k === 'animation-duration') ad.push(...split(v, ',').map((x) => x.trim()));
              else
                for (const it of split(v, ',')) {
                  const t = split(it.trim(), ' ').filter((x) => x);
                  const time = t.find((x) => /^[\d.]+m?s$/.test(x) || /^var\(--t\d/.test(x));
                  if (k === 'transition') {
                    tp.push(t[0]);
                    if (time && t[0] !== 'visibility') td.push(time);
                  } else if (time) ad.push(time);
                }
            }
            out.push({ sel: r.selectorText, td: td.join(','), ad: ad.join(','), tp: tp.join(',') });
          }
        }
      };
      for (const ss of document.styleSheets) {
        try {
          walk(ss.cssRules);
        } catch (e) {}
      }
      return { out, t: ['--t1', '--t2', '--t3', '--t4'].map((v) => root.getPropertyValue(v).trim()) };
    });
    ok(found.t.join() === '.16s,.28s,.55s,.82s', 'Zeitgeber ' + found.t);
    ok(found.out.length > 150, 'zu wenige Regeln gelesen: ' + found.out.length);
    const bad = [],
      badL = [];
    const sec = (v) => (v.endsWith('ms') ? parseFloat(v) / 1000 : parseFloat(v));
    for (const r of found.out) {
      for (const d of [r.td, r.ad])
        for (const raw of (d || '')
          .split(/,(?![^(]*\))/)
          .map((x) => x.trim())
          .filter(Boolean)) {
          if (/var\(/.test(raw)) continue;
          // Literale nur für Licht (2,4 s, Rückfall Einbruch der Nacht html.ltn 3,6 s – licht-9) und die Ausnahmen; sonst var(--t1…--t4)
          const v = sec(raw);
          if (
            !v ||
            Math.abs(v - 2.4) < 1e-6 ||
            (Math.abs(v - 3.6) < 1e-6 && /^html\.ltn$|^::view-transition-(group|old|new)\(root\)$/.test(r.sel)) ||
            DUR_OK.some(([re]) => re.test(r.sel))
          )
            continue;
          bad.push(r.sel + ' ' + raw);
        }
      for (const p of (r.tp || '').split(',').map((x) => x.trim()))
        if (LAYOUT.test(p) && !LAYOUT_OK.some(([re]) => re.test(r.sel))) badL.push(r.sel + ' ' + p);
    }
    ok(
      !bad.length,
      'Dauern als Literale statt var(--t1…--t4) bzw. außerhalb des Systems: ' + bad.slice(0, 12).join(' | ')
    );
    ok(!badL.length, 'Layout-Eigenschaften in Übergängen: ' + badL.slice(0, 12).join(' | '));
  });

  // Dauern Ende-zu-Ende (inkl. Verzögerungen und Zeitgeber): vom Auslösen bis zum Ende aller laufenden Animationen
  // (getAnimations) bzw. bis SF/Timer ruhen
  const rec = () => {
    window.__rec = { t0: performance.now(), max: 0, sq: 0, who: '', on: true };
    const f = () => {
      const R = window.__rec;
      if (!R.on) return;
      for (const a of document.getAnimations()) {
        const e = a.effect;
        if (!e) continue;
        const ct = e.getComputedTiming();
        const el0 = e.target,
          sq = !!(
            el0 &&
            el0.closest &&
            (el0.closest('.sqc, .sqo, #eBody, #ePhotos, #eImp, .eact, #entryBtn') ||
              (e.pseudoElement && el0.classList.contains('enav')))
          );
        // band-18: das Band blendet erst nach der Folge ein, das gehört nicht zum Öffnen
        if (el0 && el0.closest && el0.closest('#band')) continue;
        // Dauerschleifen und das Licht (2,4 s) zählen nicht; die Folge beim Öffnen (bewegung-4) zählt eigens
        if (ct.iterations === Infinity || (ct.endTime > 2000 && !sq)) continue;
        if (sq) {
          const fin =
            (a.startTime != null ? a.startTime : performance.now() - (a.currentTime || 0)) + ct.endTime - R.t0;
          if (fin > (R.sq || 0)) R.sq = fin;
          continue;
        }
        const fin = (a.startTime != null ? a.startTime : performance.now() - (a.currentTime || 0)) + ct.endTime - R.t0;
        if (fin > R.max) {
          R.max = fin;
          const el = e.target;
          R.who = ((el && (el.id || el.className)) + '|' + (a.transitionProperty || a.animationName || 'waapi'))
            .toString()
            .slice(0, 40);
        }
      }
      requestAnimationFrame(f);
    };
    f();
  };
  const done = async (page, ms) => {
    await page.waitForTimeout(ms);
    return page.evaluate(() => {
      window.__rec.on = false;
      return { max: Math.round(window.__rec.max), sq: Math.round(window.__rec.sq), who: window.__rec.who };
    });
  };
  const many = () =>
    Array.from({ length: 40 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return {
        id: 'a' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Tag ' + i,
        text: 'Wir waren am Deich und haben lange gesprochen. Danach gab es Tee und eine längere Geschichte über den Winter in Ostfriesland.'
      };
    });
  const FRAME = 70; // Messtoleranz: startTime wird erst im nächsten Bild gesetzt (Layout der Vorbereitung eingerechnet)
  // bewegung-5: Jahresübersicht auf/zu ≤ 1,4 s statt 0,82 s – Erics Tempo (Prototyp C1 · Welle, × 1,25): Öffnen
  // bis die letzte Monatsspalte steht 175 + 20·25 + 688 ≈ 1363 ms,
  // Vorhang 875 ms; Schließen: Woche zurück 150 + 6·45 + 688 ≈ 1108 ms. Die Zeiten werden bewusst nicht gekürzt (Eric, 02.12.2026).
  // bewegung-4: Fläche öffnet in 0,82 s (--t4), die Folge (Strich, Datum, Anrede, Zeilen) endet spätestens nach
  // 1,15 + 14·0,075 + 0,9 ≈ 3,1 s; Schließen 0,62 s
  test(
    'Dauern Ende-zu-Ende: Eintrag öffnen ≤ 0,82 s (Folge ≤ 3,1 s), schließen ≤ 0,62 s, Jahresübersicht auf/zu ≤ 1,4 s',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(900);
      await page.evaluate(rec);
      await page.evaluate(() => document.querySelector('#list .row').click());
      let r = await done(page, 3500);
      ok(r.max <= 820 + FRAME, 'Eintrag öffnen: ' + r.max + ' ms (' + r.who + ')');
      ok(r.sq > 1500 && r.sq <= 3125 + FRAME, 'Folge beim Öffnen: ' + r.sq + ' ms');
      ok(await page.evaluate(() => !SF.on && !SQ.on), 'Zeitgeber: SF/Folge läuft nach 3,5 s noch (öffnen)');
      await page.evaluate(rec);
      await page.evaluate(() => document.getElementById('entryBtn').click());
      const t0 = Date.now();
      await page.waitForFunction(() => !SF.on, null, { timeout: 4000 });
      const settle = Date.now() - t0;
      r = await done(page, 1200);
      ok(r.max <= 620 + FRAME, 'Eintrag schließen: ' + r.max + ' ms (' + r.who + ')');
      ok(settle <= 700, 'Zeitgeber schließen: ' + settle + ' ms');
      await page.evaluate(rec);
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      r = await done(page, 1800);
      ok(r.max <= 1400 + FRAME, 'Jahr auf: ' + r.max + ' ms (' + r.who + ')');
      await page.evaluate(rec);
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      r = await done(page, 1800);
      ok(r.max <= 1400 + FRAME, 'Jahr zu: ' + r.max + ' ms (' + r.who + ')');
      ok(await page.evaluate(() => !S.yrT && !S.yr), 'Zeitgeber Jahr hängt');
    },
    ['iPhone'],
    null,
    { motion: true }
  );
};
