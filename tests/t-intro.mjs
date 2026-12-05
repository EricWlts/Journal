// E · Eröffnung (v129): bei jedem Öffnen der App (nicht beim Neuladen),
// (Bewegungen der Eröffnung = Web Animations; CSS-Übergänge der App wie Farbwechsel zählen nicht) endet sauber,
// bewegt nur auf dem Kompositor (transform/opacity/filter/translate), überspringbar.
// In Testläufen ist sie sonst aus (navigator.webdriver) – hier wird sie mit journal.introTest eingeschaltet.
export default (test, h) => {
  const { ok, seed } = h;
  const entries = () =>
    Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 1 - i * 2);
      return {
        id: 'i' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Tag ' + i,
        text: 'Ein Eintrag mit etwas Text, Nummer ' + i
      };
    });
  const withIntro = async (page) => {
    await seed(page, entries());
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      localStorage.setItem('journal.introTest', '1');
      sessionStorage.removeItem('journal.introS');
    });
    await page.reload();
    await page.waitForFunction(() => typeof S !== 'undefined');
  };
  const clean = (page) =>
    page.evaluate(() => {
      const R = document.documentElement,
        bad = ['intro-on', 'intro-run', 'intro-hg', 'intro-hair'].filter((c) => R.classList.contains(c));
      const home = getComputedStyle(document.getElementById('home'));
      return {
        intro: !!document.getElementById('intro'),
        bad,
        translate: home.translate,
        icard: R.style.getPropertyValue('--icard'),
        bg: !!document.getElementById('introBg'),
        origins: [...document.querySelectorAll('#list .row')].filter((r) => r.style.transformOrigin).length,
        anims: document
          .getAnimations()
          .filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().duration > 400).length
      };
    });

  test(
    'Eröffnung: bei jedem Öffnen, nur Kompositor-Bewegungen, endet sauber',
    async ({ page, errors }) => {
      await withIntro(page);
      ok(
        await page.evaluate(
          () => !!document.getElementById('intro') && document.documentElement.classList.contains('intro-on')
        ),
        'Eröffnung startet nicht'
      );
      const props = new Set();
      let maxT = 0;
      for (let i = 0; i < 14; i++) {
        await page.waitForTimeout(650);
        const r = await page.evaluate(() => ({
          p: [
            ...new Set(
              document
                .getAnimations()
                .filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition))
                .flatMap((a) =>
                  a.effect && a.effect.getKeyframes ? a.effect.getKeyframes().flatMap((k) => Object.keys(k)) : []
                )
            )
          ],
          on: !!document.getElementById('intro')
        }));
        r.p.forEach((p) => props.add(p));
        if (r.on) maxT = (i + 1) * 650;
        else break;
      }
      const allowed = new Set([
        'offset',
        'easing',
        'composite',
        'computedOffset',
        'transform',
        'opacity',
        'filter',
        'translate'
      ]);
      const badP = [...props].filter((p) => !allowed.has(p));
      ok(!badP.length, 'nicht auf dem Kompositor: ' + badP.join(', '));
      ok(maxT > 6000 && maxT < 10500, 'Dauer unerwartet: ' + maxT + ' ms');
      await page.waitForTimeout(400);
      const c = await clean(page);
      ok(!c.intro && !c.bad.length && !c.bg, 'Reste: ' + JSON.stringify(c));
      ok(
        (c.translate === 'none' || c.translate === '0px') && !c.icard && !c.origins,
        'Reste an der Startseite: ' + JSON.stringify(c)
      );
      await page.reload();
      await page.waitForTimeout(300);
      ok(
        await page.evaluate(() => !document.documentElement.classList.contains('intro-on')),
        'kam beim Neuladen (⌘R) noch einmal'
      );
      const p2 = await page.context().newPage();
      await p2.goto(page.url());
      await p2.waitForTimeout(300); // neu geöffnet (wie nach ⌘Q) = neue Sitzung
      ok(
        await p2.evaluate(
          () => document.documentElement.classList.contains('intro-on') && !!document.getElementById('intro')
        ),
        'kam beim erneuten Öffnen nicht'
      );
      await p2.close();
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test(
    'Eröffnung: Tippen überspringt sofort',
    async ({ page, device }) => {
      await withIntro(page);
      await page.waitForTimeout(1500);
      const vp = page.viewportSize();
      if (device === 'iPhone') await page.touchscreen.tap(vp.width / 2, vp.height / 2);
      else await page.mouse.click(vp.width / 2, vp.height / 2);
      await page.waitForTimeout(600);
      const c = await clean(page);
      ok(!c.intro && !c.bad.length && !c.bg && !c.icard, 'nicht beendet: ' + JSON.stringify(c));
      ok(
        await page.evaluate(() => S.stack[S.stack.length - 1] === (innerWidth >= 960 ? 'entry' : 'home')),
        'Tipp hat noch etwas anderes ausgelöst'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test(
    'Eröffnung: reduzierte Bewegung = kurz und ruhig',
    async ({ page }) => {
      await withIntro(page);
      ok(await page.evaluate(() => !!document.getElementById('intro')), 'Eröffnung fehlt');
      await page.waitForTimeout(2600);
      const c = await clean(page);
      ok(!c.intro && !c.bad.length, 'nicht beendet: ' + JSON.stringify(c));
    },
    ['iPhone', 'Mac']
  );
};
