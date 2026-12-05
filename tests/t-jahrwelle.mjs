// bewegung-5 · Jahr öffnen/schließen als Welle (iPhone) und Schalter „Monate | Übersicht“ (iPhone + Mac):
// (a) Woche und Monate überdecken sich nie: in keinem Bild steht eine Wochenzelle (Deckkraft > 0,3) an derselben
// x-Stelle wie eine sichtbare Monatsspalte (> 0,3) – beim Öffnen und beim Schließen
// (b) Zählzeile auf einer Grundlinie: Zahl, „Tage“, beide Schalterwörter (± 0,5 px), Unterkante des Kalendersymbols (± 1 px)
// (c) kupferner Punkt nach dem Umschalten mittig unter dem gewählten Wort (± 1 px), 5 px unter der Grundlinie
// (d) Schalter waagerecht mittig (iPhone: Bildschirmmitte, Mac: Mitte der Kalenderkarte, ± 1 px)
// dazu: Werte der Welle (Dauer, Kurve, Staffel), Vorhang 0,875 s, Umkehren mitten drin, anderer Monat aus dem Jahr, keine Reste
export default (test, h) => {
  const { ok, seed } = h;
  const many = () =>
    Array.from({ length: 40 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i * 2);
      return { id: 'jw' + i, date: d.toLocaleDateString('sv-SE'), title: 'Tag ' + i, text: 'Text ' + i + ' am Deich.' };
    });
  // je Bild: sichtbare Wochenzellen und Monatsspalten (x-Bereich, wirksame Deckkraft)
  const rec = () => {
    const R = (window.__jw = { f: [], on: true, t0: performance.now() });
    const op = (el) => {
      let o = 1;
      for (let e = el; e && e.id !== 'home'; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      return o;
    };
    const f = () => {
      if (!R.on) return;
      const wk = [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday > .dot')]
        .map((d) => {
          const r = d.getBoundingClientRect();
          return { x: (r.left + r.right) / 2, o: op(d), y: r.top };
        })
        .filter((w) => w.o > 0.3 && w.x > 0 && w.x < innerWidth);
      const lay = document.getElementById('yearlay'),
        hid = !lay || getComputedStyle(lay).visibility === 'hidden';
      const ms = hid
        ? []
        : [...lay.querySelectorAll(':scope > .ymg > .ycol')]
            .map((g) => {
              const z = [...g.children].map((c) => c.getBoundingClientRect());
              if (!z.length) return null;
              return {
                l: Math.min(...z.map((r) => r.left)),
                r: Math.max(...z.map((r) => r.right)),
                o: +getComputedStyle(g).opacity,
                gc: +g.style.getPropertyValue('--gc')
              };
            })
            .filter((m) => m && m.o > 0.3);
      const bad = [];
      for (const w of wk)
        for (const m of ms)
          if (w.x >= m.l && w.x <= m.r)
            bad.push('x ' + w.x.toFixed(0) + ' Woche ' + w.o.toFixed(2) + ' / Spalte ' + m.gc + ' ' + m.o.toFixed(2));
      R.f.push({ t: Math.round(performance.now() - R.t0), wk: wk.length, ms: ms.length, bad });
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
  const stop = (page) =>
    page.evaluate(() => {
      window.__jw.on = false;
      return window.__jw.f;
    });
  const settle = (page) =>
    page.evaluate(
      () =>
        new Promise((r) => {
          const c = () =>
            !S.yrT &&
            !document
              .getAnimations()
              .some(
                (a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity
              )
              ? r()
              : setTimeout(c, 50);
          setTimeout(c, 50);
        })
    );

  test(
    'Jahr öffnen/schließen als Welle: Woche und Monate überdecken sich nie, Werte, Vorhang, sauberes Ende',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(1500);
      // Öffnen
      await page.evaluate(rec);
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(60);
      const v = await page.evaluate(() => {
        // Werte der laufenden Übergänge (CSS-Übergänge bzw. WAAPI)
        const tr = (el, prop) =>
          el
            .getAnimations()
            .find(
              (a) => a.transitionProperty === prop || (a.effect && a.effect.getKeyframes().some((k) => k[prop] != null))
            );
        const tm = (a) => a && a.effect.getTiming(),
          dots = [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow > .dot')];
        const wd = dots.map((d) => tm(tr(d, 'transform'))).map((t) => t && [t.delay, t.duration, t.easing]);
        const list = tm(document.getElementById('list').getAnimations()[0]);
        return { wd, list: list && [list.duration, list.easing], yr: S.yr };
      });
      await page.waitForTimeout(200); // Monate sind unterwegs (Übergänge entstehen im übernächsten Bild nach dem Tipp)
      const m = await page.evaluate(() => {
        const tm = (g, p) => {
          const a = g.getAnimations().find((x) => x.transitionProperty === p);
          return a && a.effect.getTiming();
        };
        const gs = [...document.querySelectorAll('#yearlay > .ymg > .ycol')],
          d0 = parseFloat(document.getElementById('yearlay').style.getPropertyValue('--yd0')) || 0;
        return gs.map((g) => {
          const a = tm(g, 'translate'),
            b = tm(g, 'opacity');
          return a && b
            ? [+g.style.getPropertyValue('--gc'), Math.round(a.delay + d0), a.duration, a.easing, b.duration]
            : null;
        });
      });
      ok(v.yr, 'Jahr nicht offen');
      ok(
        v.wd.length === 7 &&
          v.wd.every((x, c) => x && Math.abs(x[0] - c * 30) < 1 && x[1] === 200 && /0\.4, 0, 1, 1/.test(x[2])),
        'Woche geht nicht als Welle (c·30 ms, 0,2 s ease-in): ' + JSON.stringify(v.wd)
      );
      ok(
        v.list && v.list[0] === 875 && /0\.32, 0\.72, 0, 1/.test(v.list[1]),
        'Vorhang nicht 0,875 s --sheet: ' + JSON.stringify(v.list)
      );
      const mm = m.filter(Boolean);
      ok(mm.length === 84, 'Monatsspalten mit Übergang: ' + mm.length + ' von 84');
      ok(
        mm.every(
          ([gc, dl, du, ea, od]) =>
            Math.abs(dl - (175 + gc * 25)) <= 1 && du === 688 && /0\.32, 0\.72, 0, 1/.test(ea) && od === 350
        ),
        'Monatswelle (175 ms + gc·25 ms, 0,688 s --sheet, Deckkraft 0,35 s): ' + JSON.stringify(mm.slice(0, 4))
      );
      await settle(page);
      let fr = await stop(page);
      const badO = fr.filter((x) => x.bad.length);
      ok(!badO.length, 'Öffnen: Woche und Monat an derselben Stelle sichtbar: ' + JSON.stringify(badO.slice(0, 3)));
      ok(
        fr.some((x) => x.wk === 7 && !x.ms) && fr.some((x) => !x.wk && x.ms === 84),
        'Öffnen: Aufnahme unvollständig ' + JSON.stringify(fr.map((x) => x.wk + '/' + x.ms))
      );
      const end = await page.evaluate(() => ({
        o: getComputedStyle(document.getElementById('otdY')).position,
        list: getComputedStyle(document.getElementById('list')).opacity,
        seg: getComputedStyle(document.querySelector('#home .herofoot .yseg')).visibility,
        t: document.getElementById('homeTitle').textContent
      }));
      ok(
        end.o === 'relative' && end.list === '1' && end.seg === 'visible' && /Das Jahr/.test(end.t),
        'Ende Öffnen: ' + JSON.stringify(end)
      );
      // Schließen
      await page.evaluate(rec);
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(260);
      const c = await page.evaluate(() => {
        const tm = (g, p) => {
          const a = g.getAnimations().find((x) => x.transitionProperty === p);
          return a && a.effect.getTiming();
        };
        const d1 = parseFloat(document.getElementById('weekwrap').style.getPropertyValue('--yd1')) || 0;
        const wk = [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow > .dot')].map((d) => {
          const a = tm(d, 'transform'),
            b = tm(d, 'opacity');
          return a && b ? [Math.round(a.delay + d1), a.duration, b.duration] : null;
        });
        return { wk };
      });
      ok(
        c.wk.every((x, i) => x && Math.abs(x[0] - (150 + (6 - i) * 45)) <= 1 && x[1] === 688 && x[2] === 350),
        'Woche kommt nicht von links zurück (150 ms + (6 − c)·45 ms, 0,688 s / 0,35 s): ' + JSON.stringify(c.wk)
      );
      await settle(page);
      fr = await stop(page);
      const badC = fr.filter((x) => x.bad.length);
      ok(!badC.length, 'Schließen: Woche und Monat an derselben Stelle sichtbar: ' + JSON.stringify(badC.slice(0, 3)));
      const left = await page.evaluate(() => ({
        yr: S.yr,
        yrT: S.yrT,
        cls: ['yr', 'ylock', 'ywk', 'ygnt']
          .filter((k) => document.getElementById('home').classList.contains(k))
          .concat(['yr', 'yrt', 'wkg'].filter((k) => document.getElementById('weekwrap').classList.contains(k))),
        pre: document.getElementById('yearlay').classList.contains('pre'),
        cro: document.querySelectorAll('#weekCount .cro, #weekCount .crn').length,
        lbl: document.getElementById('weekLbl').getAnimations().length,
        t: document.getElementById('homeTitle').textContent,
        wkc: [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow > .dot')]
          .map((d) => getComputedStyle(d).opacity + getComputedStyle(d).transform)
          .join()
      }));
      ok(
        !left.yr &&
          !left.yrT &&
          !left.cls.length &&
          left.pre &&
          !left.cro &&
          !left.lbl &&
          !/Das Jahr/.test(left.t) &&
          /^(1none,){6}1none$/.test(left.wkc),
        'Reste nach dem Schließen: ' + JSON.stringify(left)
      );
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  test(
    'Jahr: mitten drin erneut tippen kehrt an der sichtbaren Stelle um; anderer Monat aus dem Jahr bringt dessen Woche zurück',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(330);
      const a = await page.evaluate(() => {
        const l = document.getElementById('list').getBoundingClientRect().top,
          g =
            document.querySelector('#yearlay .ycol[style*="--gc:3;"]') ||
            document.querySelectorAll('#yearlay .ycol')[3];
        document.querySelector('#home .calbtn').click();
        const l2 = document.getElementById('list').getBoundingClientRect().top;
        return { l, l2, go: +getComputedStyle(g).opacity };
      });
      ok(Math.abs(a.l - a.l2) < 1.5, 'Vorhang springt beim Umkehren: ' + a.l + ' → ' + a.l2);
      await page.waitForTimeout(1400);
      let s = await page.evaluate(() => ({
        yr: S.yr,
        yrT: !!S.yrT,
        w: [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow > .dot')].every(
          (d) => getComputedStyle(d).opacity === '1'
        )
      }));
      ok(!s.yr && !s.yrT && s.w, 'nach dem Umkehren nicht wieder in der Woche: ' + JSON.stringify(s));
      // anderer Monat: Tipp auf den Januar
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(1600);
      await page.evaluate(() => document.querySelector('#yearlay .yh[data-m="0"]').click());
      await page.waitForTimeout(120);
      const z = await page.evaluate(() => ({
        zmo: document.querySelectorAll('.zmo, .zhide').length,
        m: S.hm.m,
        ws: [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow')].map((d) =>
          d.dataset.key.slice(5, 7)
        )
      }));
      ok(!z.zmo && z.m === 0 && z.ws.some((k) => k === '01'), 'kein Zoom, Woche des Januars: ' + JSON.stringify(z));
      await page.waitForTimeout(1400);
      s = await page.evaluate(() => ({
        yr: S.yr,
        t: document.getElementById('homeTitle').textContent,
        w: [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow > .dot')]
          .map((d) => getComputedStyle(d).opacity)
          .join()
      }));
      ok(!s.yr && /^Januar/.test(s.t) && /^(1,){6}1$/.test(s.w), 'Januar-Woche nicht zurück: ' + JSON.stringify(s));
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  // (b)–(d): Zählzeile und Schalter
  const geo = () => {
    const mac = innerWidth >= 960,
      bl = (el) => {
        const p = document.createElement('span');
        p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
        el.appendChild(p);
        const y = p.getBoundingClientRect().top;
        p.remove();
        return y;
      };
    const seg = [...document.querySelectorAll('.yseg')].find((x) => x.getBoundingClientRect().width > 0),
      bs = seg.querySelectorAll('button'),
      on = seg.querySelector('button[aria-pressed="true"]');
    const cnt = mac ? document.getElementById('scCount') : document.getElementById('weekCount'),
      lbl = mac ? document.querySelector('#scStat .lbl') : document.getElementById('weekLbl');
    const r = seg.getBoundingClientRect(),
      dot = seg.querySelector('.ydot').getBoundingClientRect(),
      ow = on.getBoundingClientRect(),
      box = mac ? document.getElementById('sidecal').getBoundingClientRect() : { left: 0, right: innerWidth };
    const out = {
      cnt: bl(cnt),
      lbl: bl(lbl),
      w1: bl(bs[0]),
      w2: bl(bs[1]),
      segC: (r.left + r.right) / 2,
      mid: (box.left + box.right) / 2,
      dotC: (dot.left + dot.right) / 2,
      onC: (ow.left + ow.right) / 2,
      dotTop: dot.top,
      dotW: dot.width,
      pressed: [...bs].map((b) => b.getAttribute('aria-pressed')).join(),
      hit: Math.min(
        ...[...bs].map((b) => {
          const a = getComputedStyle(b, '::after');
          return b.getBoundingClientRect().height - parseFloat(a.top) - parseFloat(a.bottom);
        })
      ),
      col: [...bs].map((b) => getComputedStyle(b).color).join('|'),
      dotBg: getComputedStyle(seg.querySelector('.ydot')).backgroundColor
    };
    if (!mac) {
      const rect = document.querySelector('#home .calbtn rect'),
        sw = parseFloat(getComputedStyle(rect).strokeWidth) || 1.5,
        k = rect.getBoundingClientRect().height / rect.height.baseVal.value;
      out.icon = rect.getBoundingClientRect().bottom + (sw / 2) * k;
    }
    return out;
  };
  test(
    'Zählzeile und Schalter: eine Grundlinie, Punkt unter dem gewählten Wort, Schalter mittig',
    async ({ page, device }) => {
      await seed(page, many());
      await page.waitForTimeout(1200);
      if (device === 'Mac') await page.evaluate(() => setSideMode('year'));
      else await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(1700);
      let g = await page.evaluate(geo);
      const near = (a, b, t) => Math.abs(a - b) <= t;
      ok(
        near(g.cnt, g.lbl, 0.5) && near(g.cnt, g.w1, 0.5) && near(g.cnt, g.w2, 0.5),
        '(b) Grundlinien Zahl/Tage/Monate/Übersicht: ' + [g.cnt, g.lbl, g.w1, g.w2].map((x) => x.toFixed(2)).join(' / ')
      );
      if (device === 'iPhone')
        ok(
          near(g.icon, g.cnt, 1),
          '(b) Unterkante Kalendersymbol ' + g.icon.toFixed(2) + ' / Grundlinie ' + g.cnt.toFixed(2)
        );
      ok(near(g.segC, g.mid, 1), '(d) Schalter nicht mittig: ' + g.segC.toFixed(1) + ' / ' + g.mid.toFixed(1));
      ok(
        near(g.dotC, g.onC, 1) && near(g.dotTop, g.cnt + 5, 0.75) && g.dotW === 4 && g.dotBg === 'rgb(194, 122, 82)',
        '(c) Punkt unter „Monate“: ' + JSON.stringify([g.dotC, g.onC, g.dotTop, g.cnt, g.dotW, g.dotBg])
      );
      ok(g.hit >= 44 - 0.01, 'Tippziel ' + g.hit + ' px');
      ok(g.col === 'rgb(244, 239, 229)|rgb(151, 139, 124)', 'Farben gewählt/nicht gewählt: ' + g.col);
      await page.evaluate(() =>
        [...document.querySelectorAll('.yseg [data-l="overview"]')]
          .find((b) => b.getBoundingClientRect().width > 0)
          .click()
      );
      await page.waitForTimeout(150);
      const mv = await page.evaluate(() => {
        const d = [...document.querySelectorAll('.yseg .ydot')].find((x) => x.getBoundingClientRect().width > 0),
          a = d.getAnimations()[0];
        return a ? [a.transitionProperty, a.effect.getTiming().duration, a.effect.getTiming().easing] : null;
      });
      ok(
        mv && mv[0] === 'transform' && mv[1] === 688 && /0\.32, 0\.72, 0, 1/.test(mv[2]),
        'Punkt gleitet nicht (translateX 0,688 s --sheet): ' + JSON.stringify(mv)
      );
      await page.waitForTimeout(1300);
      g = await page.evaluate(geo);
      ok(
        g.pressed === 'false,true' && near(g.dotC, g.onC, 1),
        '(c) Punkt nach dem Umschalten nicht unter „Übersicht“: ' + JSON.stringify([g.pressed, g.dotC, g.onC])
      );
      ok(
        near(g.segC, g.mid, 1) && near(g.cnt, g.w2, 0.5),
        '(b/d) nach dem Umschalten: ' + JSON.stringify([g.segC, g.mid, g.cnt, g.w2])
      );
      await page.evaluate(() =>
        [...document.querySelectorAll('.yseg [data-l="months"]')]
          .find((b) => b.getBoundingClientRect().width > 0)
          .click()
      );
      await page.waitForTimeout(1400);
      // feste Tagfarben – mit „Automatisch“ war der Test nach Einbruch der Dunkelheit rot
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true, light: 'tag' }
  );

  test(
    'Jahr öffnen bei reduzierter Bewegung: sofort, ohne Reste',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(1000);
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(400);
      let s = await page.evaluate(() => ({
        yr: S.yr,
        ycol: [...document.querySelectorAll('#yearlay .ycol')].every((g) => getComputedStyle(g).opacity === '1'),
        seg: getComputedStyle(document.querySelector('#home .herofoot .ysi')).opacity,
        a: document.getElementById('list').getAnimations().length
      }));
      ok(s.yr && s.ycol && s.seg === '1' && !s.a, 'reduziert: ' + JSON.stringify(s));
      await page.evaluate(() => document.querySelector('#home .calbtn').click());
      await page.waitForTimeout(1400);
      s = await page.evaluate(() => ({
        yr: S.yr,
        w: [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday.srow > .dot')].every(
          (d) => getComputedStyle(d).opacity === '1'
        )
      }));
      ok(!s.yr && s.w, 'reduziert zu: ' + JSON.stringify(s));
    },
    ['iPhone']
  );
};
