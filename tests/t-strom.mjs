// S · Stromsparmodus: Bewegungen laufen als Web-Animationen auf transform/opacity (Kompositor) statt als rAF-Tween.
// Prüft, dass die vorgerechneten Bilder genau dem entsprechen, was die CSS-Formeln (über --p/--pt) an derselben Stelle zeigen würden.
export default (test, h) => {
  const { ok, seed } = h;
  const many = () =>
    Array.from({ length: 24 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i * 2);
      return {
        id: 's' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Tag ' + i,
        text: 'Text ' + i + ' lang genug für eine Karte am Deich.'
      };
    });
  // in der Seite: Animationen anhalten, bei Anteil k vergleichen: Wert mit Animation vs. Wert der CSS-Formel
  // (Effekt kurz abgehängt, update() schreibt --p/--pt für dieselbe Stelle)
  const compare = (page) =>
    page.evaluate(async () => {
      const as = document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().duration > 300);
      if (!as.length) return { err: 'keine laufende Animation' };
      as.forEach((a) => a.pause());
      const dur = as[0].effect.getComputedTiming().duration,
        wk = document.getElementById('weekwrap');
      const els = () =>
        [
          document.querySelector('#weekwrap > .wkext'),
          document.getElementById('todayLine'),
          document.querySelector('#home .herofoot'),
          document.querySelector('#home > .list'),
          ...[...document.querySelectorAll('#weektrack .mpanel:nth-child(2) .mday')].filter((_, i) => i % 5 === 0)
        ].filter(Boolean);
      const read = () =>
        els()
          .map((e) => {
            const c = getComputedStyle(e);
            return [c.transform, +c.opacity];
          })
          .concat([[getComputedStyle(wk, '::after').transform, 1]]);
      const num = (t) =>
        t === 'none'
          ? [1, 0, 0, 1, 0, 0]
          : t
              .replace(/^matrix(3d)?\(|\)$/g, '')
              .split(',')
              .map(Number);
      let worst = 0,
        where = '';
      for (const k of [0.15, 0.4, 0.7, 0.95]) {
        as.forEach((a) => {
          a.currentTime = k * dur;
        });
        const A = read();
        S.updateHomeTitleSoft(); // schreibt --p/--pt/Deckkraft für S.hp (= Stelle der Animation)
        const fx = as.map((a) => {
          const e = a.effect;
          a.effect = null;
          return e;
        });
        const B = read();
        as.forEach((a, i) => {
          a.effect = fx[i];
          a.currentTime = k * dur;
        });
        // Verschiebung in px (Toleranz 0,6), Maßstab/Deckkraft (0,01)
        A.forEach(([ta, oa], i) => {
          const [tb, ob] = B[i];
          const ma = num(ta),
            mb = num(tb),
            tr = (j) => (ma.length === 6 ? j >= 4 : j >= 12 && j <= 14);
          const d = Math.max(
            Math.abs(oa - ob) / 0.01,
            ...ma.map((x, j) => Math.abs(x - (mb.length === ma.length ? mb[j] : NaN)) / (tr(j) ? 0.6 : 0.01))
          );
          if (!(d <= worst)) {
            worst = isNaN(d) ? 99 : d;
            where = 'k=' + k + ' #' + i + ' ' + ta + '/' + oa + ' vs ' + tb + '/' + ob;
          }
        });
      }
      as.forEach((a) => a.play());
      return { worst, where, n: as.length };
    });
  for (const dir of ['ausfahren', 'einfahren'])
    test(
      'Stromsparmodus: Monat ' + dir + ' auf dem Kompositor = CSS-Formel',
      async ({ page }) => {
        await seed(page, many());
        await page.waitForTimeout(600);
        if (dir === 'einfahren') {
          await page.locator('#homeTitle').tap();
          await page.waitForTimeout(800);
        }
        const js = await page.evaluate(() => {
          let n = 0;
          const o = window.requestAnimationFrame;
          window.__rafN = () => n;
          window.requestAnimationFrame = (cb) =>
            o((t) => {
              const s0 = document.getElementById('weekwrap').style.cssText;
              cb(t);
              if (document.getElementById('weekwrap').style.cssText !== s0) n++;
            });
          return true;
        });
        await page.locator('#homeTitle').tap();
        await page.waitForTimeout(60);
        const r = await compare(page);
        ok(!r.err, r.err);
        ok(r.worst <= 1, 'Abweichung zur CSS-Formel (1 = Toleranz) ' + r.worst.toFixed(2) + ' (' + r.where + ')');
        await page.waitForTimeout(800);
        const n = await page.evaluate(() => window.__rafN());
        ok(n <= 2, 'rAF schreibt während der Bewegung noch ' + n + '× in den Kopf (soll Kompositor sein)');
        const s = await page.evaluate(() => ({
          hp: S.hp,
          open: S.mOpen,
          anims: document
            .getAnimations()
            .filter((a) => a.playState === 'running' && a.effect.getComputedTiming().duration > 300).length
        }));
        ok(s.hp === (dir === 'ausfahren' ? 0 : 1) && s.anims === 0, 'Endzustand falsch: ' + JSON.stringify(s));
      },
      ['iPhone'],
      null,
      { motion: true }
    );
};
