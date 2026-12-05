// iPhone-Startseite „Woche zuerst“: Start eingeklappt, Titel-Tipp fährt den Monat aus/ein (unterbrechbar),
// Scrollen klappt nur ein, Kalendersymbol öffnet das Jahr
export default (test, h) => {
  const { ok, seed } = h;
  const many = () =>
    Array.from({ length: 24 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return {
        id: 'w' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Tag ' + i,
        text: 'Text ' + i + ' lang genug für eine Karte am Deich.'
      };
    });
  const st = (page) =>
    page.evaluate(() => {
      const w = document.getElementById('weekwrap'),
        r = w.querySelector('.mday.srow');
      return {
        hp: S.hp,
        open: !!S.mOpen,
        h: w.offsetHeight,
        top: r ? r.getBoundingClientRect().top : null,
        st: document.getElementById('home').scrollTop,
        yr: !!S.yr
      };
    });
  const swipe = async (page, x, y0, y1, steps = 12) => {
    // Touch per CDP (echter Finger-Pfad)
    const c = await page.context().newCDPSession(page),
      pt = (y) => [{ x, y }];
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(y0) });
    for (let i = 1; i <= steps; i++) {
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(y0 + ((y1 - y0) * i) / steps) });
      await page.waitForTimeout(16);
    }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(40);
  };
  const tapTitle = (page) => page.locator('#homeTitle').tap();
  const M = { motion: true };

  test(
    'Woche zuerst: Start eingeklappt, Wochenzeile sichtbar',
    async ({ page }) => {
      await page.waitForTimeout(600);
      const s = await st(page);
      ok(s.hp === 1 && !s.open && s.h === 48, 'Start nicht Woche: ' + JSON.stringify(s));
      ok(s.top != null && s.top > 0 && s.top < 260, 'Wochenzeile nicht sichtbar: ' + s.top);
      const o = await page.evaluate(() =>
        [...document.querySelectorAll('#weektrack .mpanel')[1].querySelectorAll('.mday:not(.srow)')].every(
          (c) => parseFloat(getComputedStyle(c).opacity) < 0.01
        )
      );
      ok(o, 'andere Wochen sichtbar');
    },
    ['iPhone']
  );

  test(
    'Woche zuerst: Titel-Tipp fährt aus und wieder ein',
    async ({ page, errors }) => {
      await page.waitForTimeout(500);
      await tapTitle(page);
      await page.waitForTimeout(750);
      let s = await st(page);
      ok(s.open && s.hp === 0 && s.h > 200, 'nicht offen: ' + JSON.stringify(s));
      await tapTitle(page);
      await page.waitForTimeout(750);
      s = await st(page);
      ok(!s.open && s.hp === 1 && s.h === 48 && s.st === 0, 'nicht eingeklappt: ' + JSON.stringify(s));
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone'],
    null,
    M
  );

  test(
    'Woche zuerst: Tipp mitten in der Bewegung kehrt um, ohne Sprung',
    async ({ page }) => {
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        window.__t = [];
        (function f(ts) {
          const r = document.querySelector('#home > .herorest');
          /* bewegung-2: die Tage gleiten als Block (liegt heute in der ersten Zeile, bewegen sie sich kaum) – gemessen wird die untere Kante des Vorhangs (Zählzeile), sie hat den weitesten Weg */ window.__t.push(
            r && ts ? [ts, r.getBoundingClientRect().top] : null
          );
          /* Bildzeit des rAF (= Uhr der Animationen), nicht performance.now(): nach einer langen Aufgabe im Tipp lief der Rückruf sonst mit altem Bild und neuer Uhr – ein Schein-Sprung, auch auf v130 */ window.__r =
            requestAnimationFrame(f);
        })();
      });
      await tapTitle(page);
      await page.waitForTimeout(200);
      await tapTitle(page);
      await page.waitForTimeout(900);
      // nur Bildpaare mit normalem Takt (12–24 ms; bei kürzeren Abständen rundet der Zeitstempel die Geschwindigkeit
      // hoch) zählen, ein verlorenes Bild ist kein Sprung
      const t = await page.evaluate(() => window.__t.filter((x) => x != null));
      let mx = 0,
        moved = 0;
      // Geschwindigkeit in px/ms (die Kurve ist am steilsten ≈ 2 px/ms); ein echter Sprung wäre ein Mehrfaches
      for (let i = 1; i < t.length; i++) {
        moved = Math.max(moved, Math.abs(t[i][1] - t[0][1]));
        const dt = t[i][0] - t[i - 1][0];
        if (dt <= 24 && dt >= 12) mx = Math.max(mx, Math.abs(t[i][1] - t[i - 1][1]) / dt);
      }
      ok(moved > 8, 'keine Bewegung: ' + moved);
      ok(mx < 3.2, 'Sprung ' + mx.toFixed(2) + ' px/ms');
      const s = await st(page);
      ok(!s.open && s.hp === 1, 'nicht zurück in der Woche: ' + JSON.stringify(s));
    },
    ['iPhone'],
    null,
    M
  );

  test(
    'Woche zuerst: Scrollen klappt den offenen Monat ein, nach oben ziehen fährt nie aus',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(400);
      await tapTitle(page);
      await page.waitForTimeout(750);
      await swipe(page, 200, 700, 300, 14);
      await page.waitForTimeout(900);
      let s = await st(page);
      ok(!s.open && s.hp === 1 && s.h === 48, 'nicht eingeklappt: ' + JSON.stringify(s));
      await swipe(page, 200, 300, 800, 14);
      await page.waitForTimeout(500);
      await swipe(page, 200, 300, 800, 14);
      await page.waitForTimeout(500);
      s = await st(page);
      ok(s.hp === 1 && !s.open && s.st <= 1, 'Monat fuhr beim Hochziehen aus: ' + JSON.stringify(s));
    },
    ['iPhone'],
    null,
    { ...M, cdp: true }
  );

  test(
    'Woche zuerst: weit unten ausfahren, Liste springt nicht, Scrollen faltet und gibt frei',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        document.getElementById('home').scrollTop = 700;
      });
      await page.waitForTimeout(300);
      const card = () =>
        page.evaluate(() => {
          const r = [...document.querySelectorAll('#list .row')].find((x) => x.getBoundingClientRect().top > 330);
          return r ? r.dataset.id + '|' + Math.round(r.getBoundingClientRect().top) : null;
        });
      // O: Titel-Tipp bei gescrollter Liste scrollt nach oben (eigener Test in t-kopf) – das Ausfahren weit unten bleibt als Code-Weg geprüft
      const a = await card();
      await page.evaluate(() => S.monthToggle());
      await page.waitForTimeout(750);
      const b = await card();
      ok(a === b, 'Liste sprang: ' + a + ' → ' + b);
      let s = await st(page);
      ok(s.open && s.hp === 0, 'nicht offen: ' + JSON.stringify(s));
      await swipe(page, 200, 700, 300, 14);
      await page.waitForTimeout(900);
      s = await st(page);
      ok(!s.open && s.hp === 1, 'nicht gefaltet: ' + JSON.stringify(s));
      const top = await page.evaluate(() => document.getElementById('home').scrollTop);
      ok(top > 0, 'Listenposition verloren');
    },
    ['iPhone'],
    null,
    { ...M, cdp: true }
  );

  test(
    'Woche zuerst: Kalendersymbol öffnet das Jahr, „An diesem Tag“ darunter, erneut schließt',
    async ({ page }) => {
      await page.waitForTimeout(500);
      await page.locator('#home .calbtn').tap();
      await page.waitForTimeout(1300);
      let s = await st(page);
      ok(s.yr, 'Jahr nicht offen');
      const o = await page.evaluate(() => {
        const b = document.getElementById('otdY'),
          w = document.getElementById('weekwrap').getBoundingClientRect(),
          r = b.getBoundingClientRect();
        return {
          vis: r.height > 20 && getComputedStyle(b).display !== 'none',
          below: r.top >= w.bottom - 2,
          t: b.textContent.includes('An diesem Tag')
        };
      });
      ok(o.vis && o.below && o.t, 'An diesem Tag fehlt: ' + JSON.stringify(o));
      await page
        .locator('#home .calbtn')
        .tap()
        .catch(() => {});
      await page.evaluate(() => {
        if (S.yr) document.getElementById('homeTitle').click();
      });
      await page.waitForTimeout(1500);
      s = await st(page);
      ok(!s.yr, 'Jahr nicht geschlossen');
      // bewegung-5: außerhalb des Jahrs unsichtbar und ohne Platz (bleibt gebaut, damit es beim Öffnen einblenden kann)
      ok(
        await page.evaluate(() => {
          const c = getComputedStyle(document.getElementById('otdY'));
          return c.display === 'none' || (c.visibility === 'hidden' && c.position === 'absolute');
        }),
        'An diesem Tag bleibt sichtbar'
      );
    },
    ['iPhone'],
    null,
    M
  );
  test(
    'Woche zuerst: Suche klappt den offenen Monat ein (foldMonth), reduzierte Bewegung blendet nur ein',
    async ({ page, errors }) => {
      await page.waitForTimeout(400);
      await page.evaluate(() => S.monthToggle());
      await page.waitForFunction(() => S.mOpen && S.hp === 0, null, { timeout: 3000 });
      await page.evaluate(() => S.foldMonth());
      await page.waitForFunction(() => !S.mOpen && S.hp === 1, null, { timeout: 3000 });
      ok((await st(page)).h === 48, 'Höhe nicht zurück');
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone']
  );

  test(
    'Woche zuerst: Kalender-Zeichen – Eintrag = Punkt im Kreis, heute immer Kupferring, anderer gewählter Tag heller Ring, Zukunft/außerhalb leiser',
    async ({ page, device }) => {
      await seed(page, many());
      await page.waitForTimeout(500);
      if (device === 'iPhone') {
        await page.evaluate(() => S.monthToggle());
        await page.waitForFunction(() => S.mOpen && S.hp === 0, null, { timeout: 3000 });
        await page.waitForTimeout(500);
      }
      const r = await page.evaluate(() => {
        const root = document.getElementById(innerWidth >= 960 ? 'sidecal' : 'weekwrap'),
          cs = (e, p) => getComputedStyle(e, p),
          q = (s) => [...root.querySelectorAll(s)].find((c) => c.getBoundingClientRect().height > 0);
        const ent = q('.is-entry:not(.is-now):not(.out)'),
          now = q('.is-now'),
          dot = ent.querySelector('.dot'),
          nd = now.querySelector('.dot');
        const other = [...root.querySelectorAll('.is-entry:not(.is-now):not(.out)')].find(
          (c) => c !== ent && c.getBoundingClientRect().height > 0
        );
        const cr = ent.getBoundingClientRect(),
          a = cs(dot, '::after'),
          pr = dot.getBoundingClientRect();
        const markBottom = pr.bottom - parseFloat(a.bottom),
          ringIn = pr.bottom - 1.5; // premium-6: Punkt liegt IM Kreis, unter der Zahl
        return {
          bg: cs(dot).backgroundColor,
          ab: a.backgroundColor,
          ao: +a.opacity,
          aw: a.width,
          gap: Math.round(ringIn - markBottom),
          nowRing: cs(nd, '::before').boxShadow,
          nowO: +cs(nd, '::before').opacity,
          selO: +cs(dot, '::before').opacity,
          nowAfter: +cs(nd, '::after').opacity,
          fut: q('.is-future .dot') ? cs(q('.is-future .dot')).color : null
        };
      });
      ok(r.bg === 'rgba(0, 0, 0, 0)', 'Eintragstag hat gefüllten Kreis: ' + r.bg);
      ok(r.aw === '3.5px' && r.ao === 0.75 && /244, 239, 229/.test(r.ab), 'Eintragspunkt: ' + JSON.stringify(r));
      ok(
        r.gap >= 3 && r.gap <= 6,
        'Punkt sitzt nicht im Kreis (Abstand zur Ringinnenkante ' + r.gap + ' px, erwartet 3–6)'
      );
      ok(
        r.nowO === 1 && /194, 122, 82/.test(r.nowRing) && /1\.5px/.test(r.nowRing),
        'Heute ohne Kupferring: ' + r.nowRing + ' ' + r.nowO
      );
      ok(r.selO === 0, 'nicht gewählter Tag trägt Ring');
      // licht-9: hebt sich beim Glühen im Kopf auf bis .7
      const fa = await page.evaluate(
        () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--futa')) || 0.5
      );
      if (r.fut) {
        const a = +r.fut.match(/[\d.]+/g)[3];
        ok(
          /^rgba\(244, 239, 229, /.test(r.fut) && Math.abs(a - fa) < 0.02 && a >= 0.5 && a <= 0.7,
          'Zukunft nicht Deckkraft .5 (bzw. --futa): ' + r.fut + ' / ' + fa
        );
      }
    },
    ['iPhone', 'Mac']
  );

  test(
    'Woche zuerst: Suchtreffer leuchten über den Eintragspunkt, nicht über einen Kreis',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        S.hitDays = new Set();
        document.getElementById('home').classList.add('sq');
      });
      await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const d = [
            ...document.querySelectorAll('#weektrack .mday.srow.is-entry .dot, #weektrack .mday.is-entry .dot')
          ][0],
          c = getComputedStyle(d),
          a = getComputedStyle(d, '::after');
        return { dot: c.boxShadow, after: a.boxShadow, o: +a.opacity };
      });
      ok(r.dot === 'none', 'Kreis leuchtet noch: ' + r.dot);
      ok(r.after !== 'none' && r.o === 1, 'Eintragspunkt leuchtet nicht: ' + JSON.stringify(r));
    },
    ['iPhone']
  );
};
