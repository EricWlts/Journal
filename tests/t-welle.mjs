// bewegung-1 · Monat wechseln als laufende Welle (iPhone offener Monat, Mac Reiter „Monat“):
// Spalte für Spalte (weiter: Montag zuerst, zurück: Sonntag zuerst, 45 ms Versatz, alt 0,20 s / neu 0,35 s ab 90 ms),
// Monatswort rollt (nie leer), Jahr steht durch (gleich) bzw. nur die geänderte Ziffer rollt, Zählzeile überblendet, sauberes Ende.
export default (test, h) => {
  const { ok, seed } = h;
  const many = () =>
    Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i * 2);
      return { id: 'w' + i, date: d.toLocaleDateString('sv-SE'), title: 'Tag ' + i, text: 'Text ' + i + ' am Deich.' };
    });
  // Bild für Bild mitschreiben: sichtbarste Fassung des Monatsworts, Zahl sichtbarer Tage, Jahr (Text, Deckkraft, Fächer)
  const rec = () => {
    const R = (window.__w = { f: [], on: true });
    const mac = innerWidth >= 960;
    const f = () => {
      if (!R.on) return;
      const t = document.querySelector('#homeTitle .t'),
        y = document.querySelector('#homeTitle .y');
      const ws = t.querySelector('.rn, .ro') ? [...t.querySelectorAll('.rn, .ro')] : [t];
      const tv = Math.max(...ws.map((e) => +getComputedStyle(e).opacity));
      const sel = mac
        ? '#sctrack .calpanel:nth-child(2) .dot, #scview .morphghost .dot'
        : '#weektrack .mpanel:nth-child(2) .mday .dot, .weekwrap .morphghost .mday .dot';
      const dv = [...document.querySelectorAll(sel)].filter(
        (d) => +getComputedStyle(d).opacity > 0.5 && +getComputedStyle(d.closest('.mday, .cell')).opacity > 0.5
      ).length;
      R.f.push({
        tv,
        dv,
        yt: y.dataset.to || y.textContent,
        yo: +getComputedStyle(y).opacity,
        yrg: y.querySelectorAll('.rg.rl').length,
        yanim: y.getAnimations().some((a) => a.effect && a.effect.getKeyframes().some((k) => k.opacity != null))
      });
      requestAnimationFrame(f);
    };
    f();
  };
  const stop = (page) =>
    page.evaluate(() => {
      window.__w.on = false;
      return window.__w.f;
    });
  const go = (page, device, dir) =>
    device === 'Mac'
      ? page.locator('[data-act=sideshift][data-dir="' + dir + '"]').click()
      : page.evaluate((d) => weekMove(d), dir);
  test(
    'Monat wechseln: laufende Welle, Titel rollt, Jahr steht durch',
    async ({ page, device }) => {
      await seed(page, many());
      await page.waitForTimeout(700);
      if (device === 'Mac') {
        await page.locator('#scMonth').click();
        await page.waitForFunction(() => S.side.mode === 'month', null, { timeout: 3000 });
        await page.waitForTimeout(1500);
      } else {
        await page.evaluate(() => S.monthToggle());
        await page.waitForFunction(() => S.mOpen && S.hp === 0, null, { timeout: 3000 });
        await page.waitForTimeout(300);
      }
      const ym = () => page.evaluate(() => (isDesktop() ? [S.side.y, S.side.m] : [S.hm.y, S.hm.m]));
      // 1) gleiches Jahr: zurück, bis der Monat nicht Januar ist (Wechsel innerhalb des Jahres)
      let [y0, m0] = await ym();
      const dir = m0 === 0 ? 1 : -1;
      await page.evaluate(rec);
      await go(page, device, dir);
      await page.waitForTimeout(140);
      const delays = await page.evaluate((mac) => {
        // Startzeiten der neuen Tage je Spalte (Verzögerung + Startzeit)
        const cells = mac
          ? [...document.querySelectorAll('#sctrack .calpanel:nth-child(2) .mgrid > *')]
          : [...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday')];
        const col = new Map();
        cells.forEach((c, i) => {
          const d = c.querySelector('.dot');
          if (!d) return;
          const a = d.getAnimations()[0];
          if (!a) return;
          const tm = a.effect.getTiming();
          col.set(i % 7, [Math.round((a.startTime || 0) + tm.delay), tm.duration, tm.easing]);
        });
        return [...col.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      }, device === 'Mac');
      await page.waitForTimeout(1100);
      let F = await stop(page);
      ok(delays.length === 7, 'nicht alle 7 Spalten animiert: ' + delays.length);
      const st = delays.map((x) => x[0]),
        order = dir > 0 ? st : [...st].reverse();
      ok(
        order.every((v, i) => !i || Math.abs(v - order[i - 1] - 45) <= 2),
        'Spaltenversatz nicht 45 ms in Laufrichtung (' + (dir > 0 ? 'Montag' : 'Sonntag') + ' zuerst): ' + st.join(',')
      );
      ok(
        delays.every((x) => x[1] === 350 && /0\.32, 0\.72, 0, 1/.test(x[2])),
        'neue Tage nicht 0,35 s --sheet: ' + JSON.stringify(delays[0])
      );
      ok(F.length > 20, 'zu wenige Bilder: ' + F.length);
      ok(
        F.every((x) => x.tv > 0.3),
        'Monatswort fast unsichtbar in einem Bild: min ' + Math.min(...F.map((x) => x.tv)).toFixed(2)
      );
      ok(
        F.every((x) => x.dv >= 10),
        'zu wenige sichtbare Tage in einem Bild: min ' + Math.min(...F.map((x) => x.dv))
      );
      ok(
        F.every((x) => x.yt === String(y0) && x.yo > 0.99 && !x.yrg && !x.yanim),
        'Jahr flackert/rollt, obwohl es gleich bleibt'
      );
      let s = await page.evaluate(() => ({
        rest: document.querySelectorAll('#homeTitle .rl, #homeTitle .rn, #homeTitle .ro, #homeTitle .rg, .mxf').length,
        t: document.getElementById('homeTitle').textContent
      }));
      ok(!s.rest, 'Reste nach dem Wechsel: ' + s.rest);
      ok(
        /^\S+\d{4}$/.test(s.t.replace(/\s/g, '')) &&
          !/(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember).*(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)/.test(
            s.t
          ),
        'Titeltext: ' + s.t
      );
      // 2) über die Jahresgrenze: nur die geänderte Ziffer rollt (2026 → 2027: eine Ziffer)
      [y0, m0] = await ym();
      for (
        let i = 0;
        i < 11 - m0;
        i++ // vorwärts bis Dezember
      ) {
        await go(page, device, 1);
        await page.waitForTimeout(800);
      }
      [y0, m0] = await ym();
      ok(m0 === 11, 'nicht im Dezember: ' + m0);
      await page.evaluate(rec);
      await go(page, device, 1);
      await page.waitForTimeout(1100);
      F = await stop(page);
      const rg = Math.max(...F.map((x) => x.yrg)),
        diff = [...String(y0)].filter((c, i) => c !== String(y0 + 1)[i]).length;
      ok(rg === diff, 'Ziffern, die rollen: ' + rg + ' statt ' + diff);
      ok(
        F.every((x) => x.tv > 0.3 && x.dv >= 10),
        'Jahresgrenze: Titel oder Tage in einem Bild fast weg'
      );
      s = await page.evaluate(() => ({
        rest: document.querySelectorAll('#homeTitle .rl, #homeTitle .rn, #homeTitle .ro, #homeTitle .rg, .mxf').length,
        y: document.querySelector('#homeTitle .y').textContent
      }));
      ok(!s.rest && s.y === String(y0 + 1), 'Ende über die Jahresgrenze: ' + JSON.stringify(s));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );
};
