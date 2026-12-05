// Phase 3b · Karten ohne Titel (Tageszahl + Uhrzeit, zwei Zeilen Auszug), Karte → Blatt per Deckkraft, Mac-Wechsel ohne Maske
export default (test, h) => {
  const { ok, seed } = h;
  const E = [
    {
      id: 'k1',
      date: '2026-11-20',
      title: 'Liebe Anna',
      text: 'Heute war ein ruhiger Tag am Deich und ich habe viel nachgedacht.'
    },
    { id: 'k2', date: '2026-11-19', title: 'Heute war ein ruhiger Tag am Deich', text: 'Danach gab es Tee.' },
    { id: 'k3', date: '2026-11-18', title: 'Guten Morgen.', text: '' }
  ];
  const info = (page, id) =>
    page.evaluate((id) => {
      const r = document.querySelector('#list .row[data-id="' + id + '"]'),
        x = r.querySelector('.ex'),
        c = getComputedStyle(x);
      return {
        ti: !!r.querySelector('.ti'),
        fam: c.fontFamily,
        fs: c.fontSize,
        lh: c.lineHeight,
        clamp: c.webkitLineClamp,
        t: x.textContent,
        it: c.fontStyle,
        h: r.offsetHeight,
        n: !!r.querySelector('.n'),
        tm: !!r.querySelector('.tm'),
        tmShown: getComputedStyle(r.querySelector('.tm')).display !== 'none',
        nShown: getComputedStyle(r.querySelector('.n')).display !== 'none',
        wdShown: getComputedStyle(r.querySelector('.wd')).display !== 'none'
      };
    }, id);

  test('Karten: kein Titel, Auszug Newsreader 15,5px / 22,475px, Clamp 2, gleiche Höhe', async ({ page }) => {
    await seed(page, E);
    await page.waitForTimeout(200);
    const a = await info(page, 'k1');
    const b = await info(page, 'k2');
    const c = await info(page, 'k3');
    for (const r of [a, b, c]) {
      ok(!r.ti, 'Titelelement vorhanden');
      ok(r.n && r.tm, 'Zahl/Uhrzeit fehlen');
      ok(r.nShown && r.wdShown && !r.tmShown, 'erste Karte: Zahl + Wochentag, keine Uhrzeit: ' + JSON.stringify(r));
      ok(
        /Newsreader/.test(r.fam) && r.fs === '15.5px' && parseFloat(r.lh) === 22.475 && r.clamp === '2',
        JSON.stringify(r)
      );
    }
    ok(a.h === b.h && b.h === c.h, 'Höhen ungleich: ' + [a.h, b.h, c.h]);
    ok(c.t === 'Guten Morgen.' && c.it === 'italic', 'nur Anrede kursiv: ' + JSON.stringify(c));
  });

  test('Karten: weitere Einträge desselben Tages zeigen die Uhrzeit statt Zahl; Höhe = linke Spalte bzw. zwei Textzeilen, oben/unten gleicher Rand', async ({
    page
  }) => {
    await seed(page, [
      ...E,
      {
        id: 'k4',
        date: '2026-11-20',
        title: 'Zweiter',
        text: 'Noch ein Eintrag am selben Tag mit einem recht langen Text, der über zwei Zeilen läuft und noch weiter geht und weiter.'
      }
    ]);
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const g = (id) => {
        const row = document.querySelector('#list .row[data-id="' + id + '"]'),
          c = getComputedStyle(row),
          q = (s) => getComputedStyle(row.querySelector(s)).display,
          d = row.querySelector('.d').getBoundingClientRect(),
          t = row.querySelector('.ex').getBoundingClientRect(),
          b = row.getBoundingClientRect();
        return {
          cont: row.classList.contains('cont'),
          n: q('.n'),
          wd: q('.wd'),
          tm: q('.tm'),
          pt: c.paddingTop,
          pb: c.paddingBottom,
          h: b.height,
          colH: Math.max(d.height, t.height) + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom),
          fv: getComputedStyle(row.querySelector('.tm')).fontVariantNumeric,
          fn: getComputedStyle(row.querySelector('.n')).fontVariantNumeric
        };
      };
      return { a: g('k1'), b: g('k4'), c: g('k3') };
    });
    const cont = r.a.cont ? r.a : r.b,
      first = r.a.cont ? r.b : r.a;
    ok(
      cont.cont && cont.n === 'none' && cont.wd === 'none' && cont.tm !== 'none',
      'Folgekarte: ' + JSON.stringify(cont)
    );
    ok(!first.cont && first.tm === 'none' && first.n !== 'none', 'erste Karte: ' + JSON.stringify(first));
    for (const x of [r.a, r.b, r.c])
      ok(x.pt === x.pb && Math.abs(x.h - x.colH) < 1.5, 'Höhe/Ränder: ' + JSON.stringify(x));
    ok(/tabular/.test(cont.fv) && !/tabular/.test(first.fn), 'Ziffern: ' + cont.fv + ' / ' + first.fn);
  });

  test('Karten: Auszug nach Anrede bzw. mit der ersten Zeile', async ({ page }) => {
    await seed(page, E);
    await page.waitForTimeout(200);
    const a = await info(page, 'k1'),
      b = await info(page, 'k2');
    ok(a.t.startsWith('Heute war ein ruhiger Tag') && !/Liebe Anna/.test(a.t), 'Anrede: ' + a.t);
    ok(b.t.startsWith('Heute war ein ruhiger Tag am Deich – Danach'), 'ohne Anrede: ' + b.t);
    ok(!/[.,;:–-]…$/.test(a.t) && !/\.…/.test(a.t), 'endet auf „.…“: ' + a.t);
  });

  test('Karten: Auszug füllt bei jeder Breite zwei volle Zeilen (390/820/1280), Kürzung ohne „.…“', async ({
    page
  }) => {
    const long =
      'Heute war ein ruhiger Tag am Deich und ich habe viel nachgedacht, über die Weiterbildung, über den Herbst, über Dinge, die ich schon lange tun wollte, und darüber, wie schön es ist, abends nach Hause zu kommen. '.repeat(
        3
      );
    await seed(page, [{ id: 'kl', date: '2026-11-20', title: 'Liebe Anna', text: long }]);
    await page.waitForTimeout(200);
    for (const w of [390, 820, 1280]) {
      await page.setViewportSize({ width: w, height: 1000 });
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const x = document.querySelector('#list .row[data-id="kl"] .ex'),
          lh = parseFloat(getComputedStyle(x).lineHeight);
        return { t: x.textContent, lines: Math.round(x.scrollHeight / lh), h: Math.round(x.clientHeight / lh) };
      });
      ok(r.t.length <= 241 && /…$/.test(r.t) && !/[.,;:–-]…$/.test(r.t), w + ': Kürzung ' + r.t.slice(-12));
      ok(r.h === 2 && r.lines >= 2, w + ': keine zwei Zeilen ' + JSON.stringify({ lines: r.lines, h: r.h }));
    }
  });

  test('Karten: kein rv, revealDown entfernt', async ({ page }) => {
    await seed(page, E);
    ok(
      await page.evaluate(() => !document.querySelector('.rv, .rvpre') && typeof revealDown === 'undefined'),
      'rv/revealDown noch da'
    );
  });

  test(
    'Mac: Wechsel ohne Maske, Text blendet an Ort und Stelle, das Blatt bleibt stehen',
    async ({ page }) => {
      // bewegung-3: nicht mehr das ganze Blatt, nur der Text überblendet
      await seed(page, E);
      await page.waitForTimeout(200);
      await page.locator('#list .row[data-id="k1"]').click();
      await page.waitForFunction(() => S.cur && S.cur.id === 'k1');
      await page.waitForTimeout(1000);
      await page.locator('#list .row[data-id="k2"]').click();
      const seen = [];
      for (let i = 0; i < 6; i++) {
        await page.waitForTimeout(80);
        seen.push(
          await page.evaluate(() => {
            const g = (el) => {
              const c = getComputedStyle(el);
              return [c.maskImage, c.webkitMaskImage, el.style.maskImage, el.style.webkitMaskImage];
            };
            return {
              m: [...g(document.getElementById('entry')), ...g(document.getElementById('entryInner'))],
              o: +getComputedStyle(document.getElementById('entryInner')).opacity,
              t: Math.min(...[...document.getElementById('eBody').children].map((x) => +getComputedStyle(x).opacity)),
              cur: S.cur.id
            };
          })
        );
      }
      ok(
        seen.every((s) => s.m.every((v) => !v || v === 'none')),
        'Maske: ' + JSON.stringify(seen)
      );
      ok(
        seen.some((s) => s.t < 1),
        'keine Überblendung des Textes: ' + JSON.stringify(seen)
      );
      ok(
        seen.every((s) => s.o === 1),
        'Blatt blendet mit aus (soll stehen bleiben): ' + JSON.stringify(seen)
      );
      await page.waitForTimeout(1000);
      ok(
        await page.evaluate(
          () => S.cur.id === 'k2' && +getComputedStyle(document.getElementById('entryInner')).opacity === 1
        ),
        'Ende'
      );
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'iPhone: Karte → Blatt, Text kommt per Deckkraft',
    async ({ page }) => {
      await seed(page, E);
      await page.waitForTimeout(300);
      await page.locator('#list .row[data-id="k1"]').tap();
      const o = [];
      for (let i = 0; i < 4; i++) {
        o.push(
          await page.evaluate(() => {
            const b = document.getElementById('eBody'),
              c = getComputedStyle(b);
            return [+c.opacity, c.transform];
          })
        );
        await page.waitForTimeout(i ? 150 : 20);
      }
      ok(o[0][0] < 1, 'startet nicht transparent: ' + JSON.stringify(o));
      await page.waitForFunction(() => +getComputedStyle(document.getElementById('eBody')).opacity === 1, null, {
        timeout: 3000
      });
      await page.waitForTimeout(1000);
      ok(
        await page.evaluate(
          () =>
            getComputedStyle(document.getElementById('eBody')).transform === 'none' &&
            !document.getElementById('entry').classList.contains('fx')
        ),
        'Ende nicht ruhig'
      );
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  test(
    'iPhone: Bewegung nur transform/opacity – kein filter, keine inline top/left/width/height, #sf trägt die Fläche',
    async ({ page }) => {
      await seed(page, E);
      await page.waitForTimeout(300);
      const probe = () =>
        page.evaluate(() => {
          const e = document.getElementById('entry'),
            h = document.getElementById('home'),
            sf = document.getElementById('sf'),
            a = document.getElementById('app');
          const bad = [
            'top',
            'left',
            'width',
            'height',
            'right',
            'bottom',
            'border-radius',
            'background-color',
            'box-shadow'
          ].filter((p) => e.style.getPropertyValue(p) !== '');
          const fil = [e, h, sf, ...sf.querySelectorAll('*'), a]
            .map((el) => getComputedStyle(el).filter)
            .filter((f) => f !== 'none');
          return {
            bad,
            fil,
            fx: e.classList.contains('fx'),
            sfShown: getComputedStyle(sf).display !== 'none',
            dim: +getComputedStyle(h, '::after').opacity,
            hf: h.style.filter
          };
        });
      await page.locator('#list .row[data-id="k1"]').tap();
      await page.waitForTimeout(250);
      let r = await probe();
      ok(r.fx && r.sfShown && !r.bad.length && !r.fil.length && !r.hf, 'öffnen: ' + JSON.stringify(r));
      await page.waitForTimeout(1200);
      r = await probe();
      ok(!r.fx && !r.sfShown, 'Ruhe nach dem Öffnen: ' + JSON.stringify(r));
      await page.evaluate(() => document.querySelector('[data-act="entryback"]').click());
      await page.waitForTimeout(250);
      r = await probe();
      ok(r.fx && !r.bad.length && !r.fil.length, 'schließen: ' + JSON.stringify(r));
      await page.waitForTimeout(1200);
      await page.locator('#list .row[data-id="k2"]').tap();
      await page.waitForTimeout(1200);
      // Runterziehen: Blatt und Startseite ohne filter, dunkle Ebene statt brightness
      await page.evaluate(() => {
        const f = (x, y, t) =>
          document
            .getElementById('entry')
            .dispatchEvent(
              new TouchEvent(t, {
                bubbles: true,
                cancelable: true,
                touches:
                  t === 'touchend'
                    ? []
                    : [new Touch({ identifier: 1, target: document.getElementById('entry'), clientX: x, clientY: y })],
                changedTouches: [
                  new Touch({ identifier: 1, target: document.getElementById('entry'), clientX: x, clientY: y })
                ]
              })
            );
        window.__pull = (y, t) => f(200, y, t);
      });
      await page.evaluate(() => {
        __pull(200, 'touchstart');
        __pull(230, 'touchmove');
        __pull(300, 'touchmove');
      });
      await page.waitForTimeout(120);
      r = await probe();
      ok(r.fx && !r.bad.length && !r.fil.length && !r.hf && r.dim > 0.05, 'ziehen: ' + JSON.stringify(r));
      await page.evaluate(() => __pull(300, 'touchend'));
      await page.waitForTimeout(1500);
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  test(
    'iPhone: 20× schnell öffnen/schließen/umkehren in Zufallsabständen – danach ist das Blatt gefüllt',
    async ({ page }) => {
      await seed(page, E);
      await page.waitForTimeout(300);
      let x = +(process.env.SEED || 12345);
      const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      const step = () =>
        page.evaluate(() => {
          const top = S.stack[S.stack.length - 1];
          if (SF.closing) document.getElementById('entry').click();
          else if (top === 'home') document.querySelector('#list .row[data-id="k1"]').click();
          else document.querySelector('[data-act="entryback"]').click();
        });
      for (let i = 0; i < 20; i++) {
        await step();
        await page.waitForTimeout([0, 30, 90, 160, 260, 420][Math.floor(rnd() * 6)]);
      }
      await page.evaluate(() => {
        if (SF.closing) document.getElementById('entry').click();
        else if (S.stack[S.stack.length - 1] === 'home') document.querySelector('#list .row[data-id="k1"]').click();
      });
      await page.waitForTimeout(1800);
      const r = await page.evaluate(() => {
        const b = document.getElementById('eBody'),
          e = document.getElementById('entry');
        return {
          top: S.stack[S.stack.length - 1],
          o: +getComputedStyle(b).opacity,
          t: b.textContent.length,
          cls: e.className,
          sf: document.getElementById('sf').className,
          tr: getComputedStyle(b).transform,
          vis: getComputedStyle(e).visibility,
          row: [...document.querySelectorAll('#list .row')].filter((r) => r.style.visibility).length
        };
      });
      ok(
        r.top === 'entry' &&
          r.o === 1 &&
          r.t > 10 &&
          !/\b(fx|pre|nt|closing|down)\b/.test(r.cls) &&
          r.vis === 'visible' &&
          r.tr === 'none' &&
          !r.row,
        'leer/hängt: ' + JSON.stringify(r)
      );
    },
    ['iPhone'],
    null,
    { motion: true }
  );
};
