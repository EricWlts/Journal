// bewegung-4 · Blatt öffnen, filmisch (iPhone): erst Blatt mit Zahl und Kürzel (0,82 s --se), dann Strich mit Tag
// und Datum (0,9 s --pen ab 0,34 s,
// Buchstaben 0,06 s vor der Strichspitze), Anrede (ab 0,92 s), Text Zeile für Zeile (ab 1,15 s, je 0,075 s, ab der
// 15. gemeinsam), Fotos danach, Knöpfe ab 0,9 s.
// Schließen 0,62 s --se, Kürzel reist zurück; Tippen zeigt den Rest sofort; Zurück mitten in der Folge schließt
// sauber; neues Blatt und Rückfall laufen durch.
export default (test, h) => {
  const { ok, seed } = h;
  const LONG =
    'Wir waren am Deich und haben lange gesprochen, über den Winter, die Boote im Hafen und darüber, was in diesem Jahr alles passiert ist.';
  const many = () =>
    Array.from({ length: 8 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i - 1);
      return {
        id: 'b' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Lieber Abend,',
        text: Array.from({ length: 6 }, () => LONG).join('\n')
      };
    });
  const SE = 'cubic-bezier(0.4, 0, 0.15, 1)',
    PEN = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const card = (page, id) => page.locator('#list .row[data-id="' + id + '"]');
  const rest = () => ({
    sqo: document.querySelectorAll('.sqo, .sqo span').length,
    sqc: document.querySelectorAll('.sqc, .sqc i').length,
    sqt: !!document.querySelector('.edate.sqt'),
    wdc: getComputedStyle(document.getElementById('eWd')).color,
    inl: ['eBody', 'ePhotos', 'eImp', 'entryBtn']
      .filter((i) => document.getElementById(i).style.opacity !== '')
      .concat([...document.querySelectorAll('#entry .eact')].filter((e) => e.style.opacity !== '').map(() => 'eact')),
    anims: document.getAnimations().filter(
      (a) =>
        a.effect &&
        a.effect.getComputedTiming().iterations !== Infinity &&
        a.playState !== 'idle' &&
        a.effect.target &&
        a.effect.target.closest &&
        !a.effect.target.closest('#band') && // band-18: kommt erst nach der Folge dazu
        a.effect.target.closest('#entry, #sf')
    ).length,
    sqk: !!document.querySelector('.enav.sqk'),
    on: SQ.on,
    wd: document.getElementById('eWd').textContent
  });

  test(
    'Blatt öffnen: Reihenfolge Kopf → Strich mit Datum → Anrede → Zeilen, Werte wie abgenommen',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(700);
      const c0 = await card(page, 'b0').evaluate((r) => {
        const w = r.querySelector('.wd').getBoundingClientRect();
        return { x: w.left, y: w.top, t: r.querySelector('.wd').textContent };
      });
      await card(page, 'b0').tap();
      const r = await page.evaluate(() => {
        const ent = document.getElementById('entry'),
          k = ent.querySelector('.sqo .k'),
          kr = k && k.getBoundingClientRect();
        const anim = (el, pe) =>
          el
            .getAnimations({ subtree: false })
            .filter((a) => !pe || a.effect.pseudoElement === pe)
            .map((a) => {
              const t = a.effect.getTiming();
              return {
                d: t.duration,
                dl: t.delay,
                e: t.easing,
                kf: a.effect.getKeyframes().map((f) => (f.opacity != null ? +f.opacity : f.transform))
              };
            });
        const stroke = document
          .getAnimations()
          .filter((a) => a.effect && a.effect.pseudoElement === '::after' && a.effect.target.classList.contains('enav'))
          .map((a) => {
            const t = a.effect.getTiming();
            return { d: t.duration, dl: t.delay, e: t.easing };
          });
        const letters = [...ent.querySelectorAll('.sqo .r > span')].map((s) => ({
          x: s.getBoundingClientRect().left,
          dl: s.getAnimations()[0] ? s.getAnimations()[0].effect.getTiming().delay : -1,
          o: +getComputedStyle(s).opacity
        }));
        const strips = [...ent.querySelectorAll('.sqc > i')].map((i) => {
          const a = i.getAnimations()[0],
            t = a.effect.getTiming();
          return {
            y: parseFloat(i.style.top),
            dl: t.delay,
            d: t.duration,
            e: t.easing,
            o: +getComputedStyle(i).opacity
          };
        });
        const sf = getComputedStyle(document.querySelector('#sf .m')),
          ec = getComputedStyle(document.getElementById('eDn'));
        return {
          k: k && k.textContent,
          kx: kr && kr.left,
          ky: kr && kr.top,
          kT: k && getComputedStyle(k).transitionDuration + '|' + getComputedStyle(k).transitionTimingFunction,
          kWill: k && getComputedStyle(k).willChange,
          dnT: ec.transitionDuration + '|' + ec.transitionTimingFunction,
          dnWill: ec.willChange,
          sfT: sf.transitionDuration + '|' + sf.transitionTimingFunction,
          stroke,
          letters,
          strips,
          body: {
            o: +getComputedStyle(document.getElementById('eBody')).opacity,
            tf: getComputedStyle(document.getElementById('eBody')).transform
          },
          wdLabel: document.getElementById('eWd').textContent,
          wdCol: getComputedStyle(document.getElementById('eWd')).color
        };
      });
      ok(r.k && r.k.toUpperCase() === c0.t.toUpperCase(), 'Kürzel fehlt: ' + r.k + ' / ' + c0.t);
      ok(
        r.kT && /^0\.82s/.test(r.kT) && r.kT.includes(SE) && r.kWill === 'transform',
        'Kürzel reist nicht mit 0,82 s --se / will-change: ' + r.kT + ' ' + r.kWill
      );
      ok(
        /^0\.82s/.test(r.dnT) && r.dnT.includes(SE) && r.dnWill === 'transform',
        'Tageszahl: ' + r.dnT + ' ' + r.dnWill
      );
      ok(r.sfT.startsWith('0.82s') && r.sfT.includes(SE), 'Fläche: ' + r.sfT);
      ok(
        Math.abs(r.kx - c0.x) < 3 && Math.abs(r.ky - c0.y) < 4,
        'Kürzel startet nicht auf der Karte: ' + JSON.stringify([r.kx, r.ky, c0])
      );
      ok(
        r.stroke.length === 1 &&
          r.stroke[0].d === 900 &&
          r.stroke[0].dl === 340 &&
          r.stroke[0].e.replace(/ /g, '') === PEN.replace(/ /g, ''),
        'Strich: ' + JSON.stringify(r.stroke)
      );
      ok(
        r.letters.length >= 15 && r.letters.every((l) => l.o === 0 && l.dl >= 280 && l.dl <= 1240),
        'Buchstaben: ' + JSON.stringify(r.letters.slice(0, 4))
      );
      const byX = r.letters.slice().sort((a, b) => a.x - b.x);
      ok(
        byX.every((l, i) => !i || l.dl >= byX[i - 1].dl - 0.5),
        'Buchstaben nicht im Gleichlauf mit der Strichspitze'
      );
      ok(
        r.wdLabel.length > 4 && r.wdCol === 'rgba(0, 0, 0, 0)',
        'Original-Wochentag bleibt Text (Screenreader) und ist nur durchsichtig: ' + r.wdLabel + ' ' + r.wdCol
      );
      ok(
        r.strips.length >= 16 &&
          r.strips[0].dl === 920 &&
          r.strips.every((s) => s.d === 900 && s.e.replace(/ /g, '') === PEN.replace(/ /g, '') && s.o === 1),
        'Streifen: ' + JSON.stringify(r.strips.slice(0, 3))
      );
      const tx = r.strips.slice(1);
      ok(
        tx.every((s, i) => s.dl === 1150 + Math.min(i, 14) * 75),
        'Zeilen-Takt: ' + tx.map((s) => s.dl).join(',')
      );
      ok(
        tx.every((s, i) => !i || s.y > tx[i - 1].y),
        'Zeilen nicht von oben nach unten'
      );
      ok(
        r.body.o === 0 && r.body.tf === 'none',
        'Text vor der Landung sichtbar oder verschoben: ' + JSON.stringify(r.body)
      );
      // Bild für Bild: Text bewegt sich nie, Inhalt nie vor der Fläche
      await page.evaluate(() => {
        const R = (window.__b = { f: [], t0: performance.now(), on: true });
        const f = () => {
          if (!R.on) return;
          const b = document.getElementById('eBody');
          R.f.push({
            t: performance.now() - R.t0,
            tf: getComputedStyle(b).transform,
            bt: b.getBoundingClientRect().top,
            o: +getComputedStyle(b).opacity
          });
          requestAnimationFrame(f);
        };
        f();
      });
      await page.waitForTimeout(1000);
      const btn = await page.evaluate(() => ({
        eb: document
          .getElementById('entryBtn')
          .getAnimations()
          .map((a) => a.effect.getTiming().duration),
        ea: document.querySelector('#entry .eact').getAnimations().length,
        fx: document.getElementById('entry').classList.contains('fx')
      }));
      ok(!btn.fx, 'Fläche nach 1 s nicht gelandet');
      await page.waitForTimeout(2600);
      const fr = await page.evaluate(() => {
        window.__b.on = false;
        return window.__b.f;
      });
      ok(
        fr.every((x) => x.tf === 'none') && new Set(fr.map((x) => Math.round(x.bt))).size === 1,
        'Text bewegt sich: ' + JSON.stringify(fr.slice(0, 3))
      );
      const end = await page.evaluate(rest);
      ok(
        !end.sqo && !end.sqc && !end.sqt && !end.anims && !end.inl.length && !end.on && end.wdc !== 'rgba(0, 0, 0, 0)',
        'Reste nach der Folge: ' + JSON.stringify(end)
      );
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  test(
    'Blatt öffnen: Tippen bei 1,3 s zeigt alle Zeilen sofort',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(700);
      await card(page, 'b1').tap();
      await page.waitForTimeout(1300);
      const before = await page.evaluate(
        () => [...document.querySelectorAll('.sqc > i')].filter((i) => +getComputedStyle(i).opacity > 0.5).length
      );
      await page.locator('#eBody > div:nth-child(4)').tap();
      await page.waitForTimeout(220);
      const r = await page.evaluate(() => ({
        s: [...document.querySelectorAll('.sqc > i')].map((i) => +getComputedStyle(i).opacity),
        l: [...document.querySelectorAll('.sqo .r > span')].map((s) => +getComputedStyle(s).opacity)
      }));
      ok(before > 5, 'bei 1,3 s sollten noch Zeilen verdeckt sein: ' + before);
      ok(
        r.s.every((o) => o < 0.02) && r.l.every((o) => o > 0.98),
        'nicht alles sichtbar nach dem Tippen: ' + JSON.stringify(r)
      );
      await page.waitForTimeout(300);
      const end = await page.evaluate(rest);
      ok(!end.sqo && !end.sqc && !end.on, 'Reste nach dem Tippen: ' + JSON.stringify(end));
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  test(
    'Blatt: Zurück bei 1,0 s schließt sauber, Kürzel reist zurück, Karte kommt nicht leer an',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(700);
      await card(page, 'b0').tap();
      await page.waitForTimeout(1000);
      await page.evaluate(() => {
        const R = (window.__c = { f: [], t0: performance.now(), on: true });
        const f = () => {
          if (!R.on) return;
          const k = document.querySelector('.sqo .k'),
            rep = document.querySelector('#entry .rep');
          R.f.push({
            t: performance.now() - R.t0,
            k: !!k,
            rep: rep ? +getComputedStyle(rep).opacity : -1,
            sqc: document.querySelectorAll('.sqc > i').length
          });
          requestAnimationFrame(f);
        };
        f();
      });
      await page.evaluate(() => document.getElementById('entryBtn').click());
      const mid = await page.evaluate(() => {
        const sf = getComputedStyle(document.querySelector('#sf .m')),
          k = document.querySelector('.sqo .k');
        return {
          sfT: sf.transitionDuration + '|' + sf.transitionTimingFunction,
          kT: k && getComputedStyle(k).transform,
          ktd: k && getComputedStyle(k).transitionDuration,
          sq: SQ.on,
          an: document.querySelectorAll('.sqc > i').length
        };
      });
      ok(mid.sfT.startsWith('0.62s') && mid.sfT.includes(SE), 'Schließen nicht 0,62 s --se: ' + mid.sfT);
      ok(!mid.sq && /^0\.62s/.test(mid.ktd || ''), 'Kürzel reist nicht zurück: ' + JSON.stringify(mid));
      await page.waitForTimeout(1100);
      const fr = await page.evaluate(() => {
        window.__c.on = false;
        return window.__c.f;
      });
      const last = fr.filter((x) => x.rep >= 0).pop();
      ok(last && last.rep > 0.9, 'Karte kommt leer an: ' + JSON.stringify(last));
      const end = await page.evaluate(() => ({
        top: S.stack[S.stack.length - 1],
        hid: [...document.querySelectorAll('#list .row')].filter((r) => r.style.visibility).length,
        cls: document.getElementById('entry').className,
        app: document.getElementById('app').className
      }));
      const rs = await page.evaluate(rest);
      ok(
        end.top === 'home' && !end.hid && !/\b(fx|closing|pre)\b/.test(end.cls) && !/\bsfc\b/.test(end.app),
        'Schließen hängt: ' + JSON.stringify(end)
      );
      ok(
        !rs.sqo && !rs.sqc && !rs.sqt && !rs.inl.length && !rs.sqk && !rs.anims,
        'Reste nach dem Schließen: ' + JSON.stringify(rs)
      );
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  test(
    'Blatt: neues leeres Blatt (Heute-Karte) und Rückfall ohne Karte laufen durch',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(700);
      await page.locator('#list .todaycard').tap();
      await page.waitForTimeout(120);
      const d = await page.evaluate(() => ({
        b: document
          .getElementById('eBody')
          .getAnimations()
          .map((a) => a.effect.getTiming().delay + '/' + a.effect.getTiming().duration),
        strips: document.querySelectorAll('.sqc i').length,
        stroke: document
          .getAnimations()
          .some((a) => a.effect && a.effect.pseudoElement === '::after' && a.effect.target.classList.contains('enav')),
        focus: document.activeElement && document.activeElement.id
      }));
      ok(d.b.includes('920/900') && !d.strips && d.stroke && d.focus === 'eBody', 'neues Blatt: ' + JSON.stringify(d));
      await page.waitForTimeout(2300);
      let rs = await page.evaluate(rest);
      ok(!rs.sqo && !rs.sqc && !rs.on && !rs.inl.length, 'Reste (neues Blatt): ' + JSON.stringify(rs));
      await page.evaluate(() => {
        document.activeElement.blur();
        document.querySelector('[data-act="entryback"]').click();
      });
      await page.waitForTimeout(1200);
      // Rückfall: Tag öffnen ohne Karte (Blatt von unten)
      await page.evaluate(() => {
        const k = S.entries[2].date;
        S.navList = null;
        openDay(k);
      });
      await page.waitForTimeout(60);
      const f = await page.evaluate(() => ({
        fx: document.getElementById('entry').classList.contains('fx'),
        stroke: document
          .getAnimations()
          .filter((a) => a.effect && a.effect.pseudoElement === '::after' && a.effect.target.classList.contains('enav'))
          .map((a) => a.effect.getTiming().delay),
        strips: document.querySelectorAll('.sqc i').length,
        k: !!document.querySelector('.sqo .k'),
        letters: document.querySelectorAll('.sqo .r > span').length
      }));
      ok(
        !f.fx && f.stroke[0] === 340 && f.strips > 5 && !f.k && f.letters > 15,
        'Rückfall ohne Karte: ' + JSON.stringify(f)
      );
      await page.waitForTimeout(3400);
      rs = await page.evaluate(rest);
      ok(!rs.sqo && !rs.sqc && !rs.on && !rs.anims && !rs.inl.length, 'Reste (Rückfall): ' + JSON.stringify(rs));
    },
    ['iPhone'],
    null,
    { motion: true }
  );

  // v140: Die Startseite wächst beim Schließen von der Oberkante zurück. Mit der Mitte als Bezugspunkt sprang sie im ersten Bild um ~25 px.
  test(
    'Blatt schließen: Startseite hat die Oberkante als Bezugspunkt (kein Sprung im ersten Bild)',
    async ({ page }) => {
      const o = await page.evaluate(() => getComputedStyle(document.getElementById('home')).transformOrigin);
      h.ok(/^195px 0px/.test(o), 'transform-origin von #home: ' + o);
    },
    ['iPhone']
  );
};
