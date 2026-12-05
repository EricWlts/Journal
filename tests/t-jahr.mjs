// C · Jahresstreifen: --yp (Kupfer bis heute), heller Abschnitt .ym für den gezeigten Monat (nur transform),
// Gleiten beim Monatswechsel, Kopplung ans Scrollen, im Jahr ausgeblendet
export default (test, h) => {
  const { ok, seed } = h;
  const M = { motion: true };
  const many = () =>
    Array.from({ length: 50 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i * 3);
      return {
        id: 'j' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Tag ' + i,
        text: 'Text ' + i + ' lang genug für eine Karte am Deich.'
      };
    });
  // Abschnitt relativ zur sichtbaren Linie: Lage/Breite in px, dazu die Linienbreite
  const meas = (page) =>
    page.evaluate(() => {
      const l = [...document.querySelectorAll('.yline')].find((x) => x.offsetParent),
        r = l.getBoundingClientRect(),
        b = l.querySelector('.ym').getBoundingClientRect(),
        cs = getComputedStyle(l.querySelector('.ym'));
      return {
        w: r.width,
        x: b.left - r.left,
        bw: b.width,
        h: cs.height,
        rad: cs.borderTopLeftRadius,
        bg: cs.backgroundColor,
        op: cs.opacity,
        yp: l.style.getPropertyValue('--yp'),
        mx: l.style.getPropertyValue('--mx'),
        title: l.title,
        cls: l.className
      };
    });
  const expect = (y, m, w) => {
    const s = Math.round((new Date(y, m, 1) - new Date(y, 0, 1)) / 864e5),
      n = new Date(y, m + 1, 0).getDate(),
      d = (y % 4 === 0 && y % 100) || y % 400 === 0 ? 366 : 365;
    return { x: (s / d) * w, bw: (n / d) * w };
  };
  const shownMonth = (page, device) =>
    page.evaluate((dev) => {
      if (dev === 'iPhone') return [S.hm.y, S.hm.m];
      const r = S.side.mode === 'week' ? weekRef(S.side.w) : null;
      return r ? [r.getFullYear(), r.getMonth()] : [S.side.y, S.side.m];
    }, device);

  test(
    'Jahreslinie: --yp ≈ Tag/Jahr, Abschnitt Maße und Lage zum gezeigten Monat',
    async ({ page, device, errors }) => {
      await seed(page, many());
      await page.waitForTimeout(500);
      const r = await meas(page),
        n = new Date(),
        y0 = new Date(n.getFullYear(), 0, 1),
        days = (new Date(n.getFullYear() + 1, 0, 1) - y0) / 864e5;
      const want = ((n - y0) / 864e5 / days) * 100;
      ok(Math.abs(parseFloat(r.yp) - want) < 0.5, '--yp ' + r.yp + ' erwartet ' + want.toFixed(2));
      ok(/^Tag \d+ von 36[56]$/.test(r.title), 'Titel ' + r.title);
      ok(
        r.h === '3px' && r.rad === '2px' && r.bg === 'rgba(244, 239, 229, 0.55)',
        'Maße/Farbe ' + r.h + ' ' + r.rad + ' ' + r.bg
      );
      const [y, m] = await shownMonth(page, device),
        e = expect(y, m, r.w);
      ok(
        Math.abs(r.x - e.x) <= 1 && Math.abs(r.bw - e.bw) <= 1,
        'Lage ' + r.x.toFixed(1) + '/' + r.bw.toFixed(1) + ' erwartet ' + e.x.toFixed(1) + '/' + e.bw.toFixed(1)
      );
      await page.evaluate(() => document.documentElement.classList.add('night'));
      await page.waitForTimeout(500);
      const nb = (await meas(page)).bg;
      ok(/rgba\(244, 239, 229, 0\.\d+\)/.test(nb) && nb !== 'rgba(244, 239, 229, 0.55)', 'Nachtton ' + nb);
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
      // feste Tagfarben – mit „Automatisch“ war der Test nach Einbruch der Dunkelheit rot
    },
    ['iPhone', 'Mac'],
    null,
    { light: 'tag' }
  );

  test(
    'Jahreslinie: Monatswechsel gleitet an die neue Stelle',
    async ({ page, device }) => {
      await seed(page, many());
      await page.waitForTimeout(500);
      const a = await meas(page);
      // im Dezember rückwärts: über die Jahresgrenze blendet der Abschnitt (gewollt), statt zu gleiten
      const dir = new Date().getMonth() === 11 ? -1 : 1;
      if (device === 'iPhone') {
        await page.evaluate(() => {
          S.monthToggle();
        });
        await page.waitForTimeout(900);
        await page.evaluate((d) => hmMove(d, null, false), dir);
      } else {
        await page.evaluate(() => setSideMode('month'));
        await page.waitForTimeout(900);
        await page.locator('#sidecal .scp-a[data-dir="' + dir + '"]').click();
      }
      await page.waitForTimeout(150);
      const mid = await meas(page);
      await page.waitForTimeout(1000);
      const b = await meas(page);
      const [y, m] = await shownMonth(page, device),
        e = expect(y, m, b.w);
      ok(
        Math.abs(b.x - e.x) <= 1 && Math.abs(b.bw - e.bw) <= 1,
        'neue Lage ' + b.x.toFixed(1) + '/' + b.bw.toFixed(1) + ' erwartet ' + e.x.toFixed(1) + '/' + e.bw.toFixed(1)
      );
      ok(Math.abs(a.x - b.x) > 5, 'Abschnitt hat sich nicht bewegt ' + a.x + ' → ' + b.x);
      const lo = Math.min(a.x, b.x) - 1,
        hi = Math.max(a.x, b.x) + 1;
      ok(
        mid.x > lo && mid.x < hi && Math.abs(mid.x - b.x) > 0.5,
        'mitten im Gleiten ' + mid.x.toFixed(1) + ' (' + a.x.toFixed(1) + ' → ' + b.x.toFixed(1) + ')'
      );
    },
    ['iPhone', 'Mac'],
    null,
    M
  );

  test(
    'Jahreslinie: im Jahr ausgeblendet',
    async ({ page, device }) => {
      await seed(page, many());
      await page.waitForTimeout(500);
      ok((await meas(page)).op === '1', 'Abschnitt nicht sichtbar');
      if (device === 'iPhone')
        (await page.evaluate(() => {
          S.monthToggle();
        }),
          await page.waitForTimeout(900),
          await page.evaluate(() => {
            yrEnter();
          }));
      else await page.evaluate(() => setSideMode('year'));
      await page.waitForTimeout(1500);
      const o = await meas(page);
      ok(o.op === '0', 'im Jahr sichtbar: ' + o.op);
    },
    ['iPhone', 'Mac'],
    null,
    M
  );

  test(
    'Jahreslinie: Scrollen koppelt den Abschnitt stufenlos an die Liste',
    async ({ page, device }) => {
      await seed(page, many());
      await page.waitForTimeout(500);
      const sc = device === 'iPhone' ? '#home' : '#list',
        seen = new Set();
      let linked = false;
      if (device === 'Mac')
        await page.evaluate(() => {
          const L = document.getElementById('list');
          L.dispatchEvent(new WheelEvent('wheel', { deltaY: 2000, cancelable: true, bubbles: true }));
        });
      await page.waitForTimeout(700);
      const end = await page.evaluate((s) => document.querySelector(s).scrollHeight, sc);
      for (let y = 0; y < Math.min(end, 6000); y += 40) {
        await page.evaluate(
          ([s, v]) => {
            document.querySelector(s).scrollTop = v;
          },
          [sc, y]
        );
        await page.waitForTimeout(40);
        const r = await meas(page);
        const mx = parseFloat(r.mx);
        linked = linked || /ymL/.test(r.cls);
        if (/ymL/.test(r.cls)) seen.add(mx.toFixed(3));
      }
      const vals = [...seen].map(Number).sort((p, q) => p - q);
      ok(linked, 'Kopplung (Klasse ymL) nie aktiv');
      // gekoppelt: mehr verschiedene Werte als Monate (Zwischenwerte), kein Zeit-Übergang
      ok(vals.length >= 4, 'zu wenige Zwischenwerte: ' + vals.join(','));
      const tr = await page.evaluate(
        () =>
          getComputedStyle([...document.querySelectorAll('.yline')].find((x) => x.offsetParent).querySelector('.ym'))
            .transitionProperty
      );
      ok(!/transform/.test(tr) || !(await meas(page)).cls.includes('ymL'), 'Übergang noch aktiv: ' + tr);
      await page.evaluate((s) => {
        document.querySelector(s).scrollTop = 0;
      }, sc);
      await page.waitForTimeout(600);
      ok(!/ymL/.test((await meas(page)).cls), 'Kopplung am Listenanfang nicht gelöst');
    },
    ['iPhone', 'Mac'],
    null,
    M
  );

  test(
    'Jahreslinie: über die Jahresgrenze nicht quer fahren, sondern aus- und einblenden (gekoppelt + Zeit-Übergang)',
    async ({ page }) => {
      await seed(page, many());
      await page.waitForTimeout(600);
      const r = await page.evaluate(async () => {
        const out = { link: [], seq: null };
        const D = MONTHS[11] + '|2025',
          J = MONTHS[0] + '|2026',
          Ap = MONTHS[3] + '|2026',
          Mr = MONTHS[2] + '|2026';
        const l = [...document.querySelectorAll('.yline')].find((x) => x.offsetParent),
          g = (n) => parseFloat(l.style.getPropertyValue(n));
        for (const p of [0, 0.25, 0.49, 0.51, 0.75, 1]) {
          yMonthLink(D, J, p);
          out.link.push({ p, mx: g('--mx'), mo: g('--mo') });
        }
        yMonthLink(Mr, Ap, 0.5);
        out.same = { mo: g('--mo') }; // gleiches Jahr: kein Ausblenden, Mitte zwischen den Monaten
        yMonthLink(null);
        YM.k = '';
        yMonthShow(2025, 11);
        await new Promise((r) => setTimeout(r, 900));
        const mx0 = g('--mx');
        yMonthShow(2026, 0);
        const gh = l.querySelector('.ymx'),
          m = l.querySelector('.ym');
        out.seq = {
          ghost: !!gh,
          ghMx: gh && parseFloat(gh.style.getPropertyValue('--mx')),
          mx0,
          mx1: g('--mx'),
          jump: m.classList.contains('ymj'),
          tr: getComputedStyle(m).transitionProperty,
          op: +getComputedStyle(m).opacity
        };
        await new Promise((r) => setTimeout(r, 800));
        out.gone = !l.querySelector('.ymx');
        out.end = +getComputedStyle(m).opacity;
        return out;
      });
      const L = r.link;
      ok(
        Math.abs(L[0].mo - 1) < 0.01 && L[0].mx === L[1].mx && L[1].mx === L[2].mx && L[1].mo > 0.45 && L[1].mo < 0.55,
        'alt: ' + JSON.stringify(L)
      );
      ok(
        L[2].mo < 0.05 &&
          L[3].mo < 0.05 &&
          L[3].mx === L[4].mx &&
          L[4].mx === L[5].mx &&
          L[4].mo > 0.45 &&
          L[5].mo > 0.99 &&
          L[3].mx < L[0].mx,
        'neu: ' + JSON.stringify(L)
      );
      ok(r.same.mo === 1, 'gleiches Jahr blendet: ' + JSON.stringify(r.same));
      ok(
        r.seq.ghost &&
          r.seq.ghMx === r.seq.mx0 &&
          r.seq.mx1 < r.seq.mx0 &&
          r.seq.jump &&
          r.seq.op < 0.5 &&
          r.gone &&
          r.end > 0.99,
        'Zeit-Übergang: ' + JSON.stringify(r.seq)
      );
    },
    ['iPhone', 'Mac'],
    null,
    M
  );

  // D · Monate ⇄ Übersicht (30.11.2026): nur die sichtbare Ebene wandert, nur transform/opacity (WAAPI), Endlage =
  // Lage aus den Variablen, unterbrechbar
  const enterYear = async (page, device) => {
    await seed(page, many());
    await page.waitForTimeout(500);
    if (device === 'iPhone') await page.evaluate(() => document.querySelector('#home .calbtn').click());
    else await page.evaluate(() => document.getElementById('scYear').click());
    await page.waitForTimeout(1600);
  };
  const seg = (page, l) =>
    page.evaluate(
      (l) =>
        [...document.querySelectorAll('[data-act="ylayout"][data-l="' + l + '"]')]
          .find((b) => b.getBoundingClientRect().width > 0)
          .click(),
      l
    );
  // Wechsel fertig (auch bei voller Maschine)
  const still = (page) =>
    page.waitForFunction(() => !S.yfly, null, { timeout: 5000 }).then(() => page.waitForTimeout(60));
  // Abweichung jedes Punkts (i) von seiner Soll-Lage (Mitte) in der gewünschten Lage, dazu Größe des Punkts
  const lage = (page) =>
    page.evaluate(() => {
      const lay = yearLayOn(),
        lr = lay.getBoundingClientRect(),
        v = (el, n) => parseFloat(el.style.getPropertyValue(n)) || 0,
        ov = S.yl === 'overview';
      const mw = v(lay, '--mw'),
        mh = v(lay, '--mh'),
        ow = v(lay, '--ow'),
        oh = v(lay, '--oh'),
        ms = parseFloat(getComputedStyle(lay).getPropertyValue('--ms')),
        msn = lay.classList.contains('mac') ? 10 : 11;
      let dmax = 0,
        smax = 0,
        n = 0;
      for (const z of lay.querySelectorAll('.yz')) {
        const r = z.firstElementChild.getBoundingClientRect(),
          cx = r.left + r.width / 2 - lr.left,
          cy = r.top + r.height / 2 - lr.top;
        const ex = ov ? v(z, '--ox') + ow / 2 : v(z, '--mx') + mw / 2,
          ey = ov ? v(z, '--oy') + oh / 2 : v(z, '--my') + mh / 2,
          k = ov ? (z.classList.contains('f') ? 2 : z.classList.contains('t') ? 8 : 6) / msn : 1;
        dmax = Math.max(dmax, Math.hypot(cx - ex, cy - ey));
        smax = Math.max(smax, Math.abs(r.width - ms * k));
        n++;
      }
      // .ymk (Mac-Tageszahlen) folgt dem Schalter per CSS
      return {
        dmax,
        smax,
        n,
        o: lay.classList.contains('o'),
        anims: document
          .getAnimations()
          .filter(
            (a) =>
              a.effect &&
              a.effect.target &&
              a.effect.target.closest &&
              a.effect.target.closest('.ylay') &&
              !a.effect.target.matches('.ymk')
          ).length
      };
    });
  test(
    'Jahr: Monate ⇄ Übersicht wandert per WAAPI (nur transform/opacity, nur sichtbare Ebene), Endlage stimmt',
    async ({ page, device, errors }) => {
      await enterYear(page, device);
      let r = await lage(page);
      ok(!r.o && r.dmax < 0.75 && r.smax < 0.75 && r.n >= 365, 'Ausgangslage Monate: ' + JSON.stringify(r));
      await seg(page, 'overview');
      const a = await page.evaluate(() => {
        const lay = yearLayOn(),
          A = document.getAnimations(),
          props = new Set(),
          tr = [];
        // Tageszahlen-Leiste (Mac) folgt dem Schalter per CSS if (x instanceof CSSTransition) tr.push(x.transitionProperty);
        for (const x of A) {
          const t = x.effect && x.effect.target;
          if (!t || !t.closest || !t.closest('.ylay') || t.matches('.ymk')) continue;
          if (t.closest('.ylay') !== lay) props.add('FREMDE EBENE');
          for (const k of x.effect.getKeyframes())
            for (const p of Object.keys(k))
              if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
        }
        // nur die Jahresebene (die Schreibmarke im Blatt blinkt endlos)
        return {
          n: A.length,
          props: [...props],
          tr,
          base: lay.classList.contains('o'),
          end: Math.max(
            ...A.filter(
              (x) => x.effect && x.effect.target && x.effect.target.closest && x.effect.target.closest('.ylay')
            ).map((x) => x.effect.getComputedTiming().endTime)
          )
        };
      });
      ok(
        a.props.every((p) => p === 'transform' || p === 'opacity'),
        'animierte Eigenschaften: ' + a.props.join(',')
      );
      ok(!a.tr.length, 'CSS-Übergänge in der Jahresebene: ' + a.tr.join(','));
      ok(!a.base, 'Grundlage hat während der Bewegung schon gewechselt');
      ok(a.end <= 860, 'Ende ' + a.end + ' ms');
      await still(page);
      r = await lage(page);
      ok(r.o && r.dmax < 0.75 && r.smax < 0.75 && !r.anims, 'Endlage Übersicht: ' + JSON.stringify(r));
      if (device === 'Mac') {
        await page.waitForTimeout(300);
        const nb = await page.evaluate(() =>
          [...document.querySelectorAll('#sctrack .ylay')].map((x) => x.classList.contains('o'))
        );
        ok(nb.every(Boolean), 'Nachbarjahre nicht nachgezogen: ' + nb);
      }
      await seg(page, 'months');
      await still(page);
      r = await lage(page);
      ok(!r.o && r.dmax < 0.75 && r.smax < 0.75 && !r.anims, 'zurück in Monate: ' + JSON.stringify(r));
      ok(await page.evaluate(() => localStorage.getItem('journal.yl') === 'months' && !S.yfly), 'Zustand');
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test(
    'Jahr: Monate ⇄ Übersicht unterbrechbar (Klick mitten drin kehrt von der Stelle um)',
    async ({ page, device }) => {
      await enterYear(page, device);
      await seg(page, 'overview');
      // Tag im Februar
      const [p1, p2] = await page.evaluate(
        () =>
          new Promise((res) => {
            const z = yearLayOn().querySelectorAll('.yz')[40],
              q = () => {
                const r = z.firstElementChild.getBoundingClientRect();
                return [r.left, r.top];
              };
            // unterwegs (Februar läuft schon), dann im selben Schritt umkehren
            (function w() {
              if (!S.yfly || S.yfly.anims[0].currentTime <= 140) {
                requestAnimationFrame(w);
                return;
              }
              const a = q();
              [...document.querySelectorAll('[data-act="ylayout"][data-l="months"]')]
                .find((b) => b.getBoundingClientRect().width > 0)
                .click();
              res([a, q()]);
            })();
          })
      );
      ok(Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) < 0.5, 'Sprung beim Umkehren: ' + p1 + ' → ' + p2);
      const rv = await page.evaluate(() =>
        S.yfly
          ? S.yfly.anims
              .filter((a) => a.playbackRate > 0)
              .map((a) => a.effect.target.tagName + '/' + a.playState)
              .slice(0, 5)
              .join(',')
          : 'kein Wechsel aktiv'
      );
      ok(!rv, 'nicht umgekehrt: ' + rv);
      await still(page);
      let r = await lage(page);
      ok(!r.o && r.dmax < 0.75 && !r.anims, 'nach Umkehr nicht in Monate: ' + JSON.stringify(r));
      await seg(page, 'overview');
      await page.waitForTimeout(120);
      await seg(page, 'months');
      await page.waitForTimeout(80);
      await seg(page, 'overview');
      await still(page);
      r = await lage(page);
      ok(r.o && r.dmax < 0.75 && r.smax < 0.75 && !r.anims, 'dreifach geklickt: ' + JSON.stringify(r));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test('Jahr: Monate ⇄ Übersicht bei reduzierter Bewegung = kurze Überblendung', async ({ page, device }) => {
    await enterYear(page, device);
    await seg(page, 'overview');
    const g = await page.evaluate(() => ({
      ghosts: document.querySelectorAll('.ylay[aria-hidden="true"]:not(.ynb)').length,
      o: yearLayOn().classList.contains('o'),
      long: document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime > 200).length
    }));
    ok(g.ghosts === 1 && g.o, 'Überblendung fehlt: ' + JSON.stringify(g));
    await page.waitForTimeout(400);
    const r = await lage(page);
    ok(
      r.o &&
        r.dmax < 0.75 &&
        !r.anims &&
        (await page.evaluate(() => !document.querySelector('.ylay[aria-hidden="true"]:not(.ynb)'))),
      'nach Überblendung: ' + JSON.stringify(r)
    );
  });

  test(
    'Jahr: nach Monate ⇄ Übersicht ein anderes Jahr – neue Ebene in der gewählten Lage',
    async ({ page, device }) => {
      await enterYear(page, device);
      await seg(page, 'overview');
      await still(page);
      if (device === 'iPhone') await page.evaluate(() => yrMove(-1));
      else await page.evaluate(() => document.querySelector('#sidecal [data-act="sideshift"][data-dir="-1"]').click());
      await page.waitForTimeout(1200);
      const r = await lage(page);
      ok(r.o && r.dmax < 0.75 && r.smax < 0.75, 'Vorjahr: ' + JSON.stringify(r));
      await seg(page, 'months');
      await still(page);
      const q = await lage(page);
      ok(!q.o && q.dmax < 0.75 && !q.anims, 'Vorjahr zurück in Monate: ' + JSON.stringify(q));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  // R · Jahr blättern (30.11.2026): Nachbarjahr liegt fertig bereit und wird übernommen (kein Klon, kein
  // Neuaufbau), Welle je Gruppe, nur transform/opacity, Endzustand sauber
  test(
    'Jahr blättern: Nachbarjahr wird übernommen, Welle nur transform/opacity, danach sauber (Monate und Übersicht)',
    async ({ page, device, errors }) => {
      await enterYear(page, device);
      await page.waitForTimeout(1800); // Nachbarn im Leerlauf
      for (const l of ['months', 'overview']) {
        if (l === 'overview') {
          await seg(page, 'overview');
          await still(page);
          await page.waitForTimeout(600);
        }
        const y0 = await page.evaluate(() => (isDesktop() ? S.side.y : S.hm.y));
        const ready = await page.evaluate((y) => {
          const nb = isDesktop()
            ? $('sctrack').children[0].firstElementChild
            : document.querySelector('.ylay.ynb[data-y="' + y + '"]');
          window.__nb = nb;
          return !!nb && +nb.dataset.y === y;
        }, y0 - 1);
        ok(ready, l + ': Vorjahr nicht vorgebaut');
        const a = await page.evaluate(() => {
          if (isDesktop()) document.querySelector('#sidecal [data-act="sideshift"][data-dir="-1"]').click();
          else yrMove(-1);
          const lay = yearLayOn(),
            props = new Set(),
            A = document
              .getAnimations()
              .filter(
                (x) => x.effect && x.effect.target && x.effect.target.closest && x.effect.target.closest('.ylay')
              );
          for (const x of A)
            for (const k of x.effect.getKeyframes())
              for (const p of Object.keys(k))
                if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
          // nur die Jahresebene (die Schreibmarke im Blatt blinkt endlos)
          return {
            same: lay === window.__nb,
            clone: !!document.querySelector('.morphghost'),
            n: A.length,
            props: [...props],
            ghost: document.querySelectorAll('.ylay.ygh').length,
            end: Math.max(
              ...A.filter(
                (x) => x.effect && x.effect.target && x.effect.target.closest && x.effect.target.closest('.ylay')
              ).map((x) => x.effect.getComputedTiming().endTime)
            )
          };
        });
        ok(a.same && !a.clone, l + ': Ebene nicht übernommen: ' + JSON.stringify(a));
        ok(
          a.props.every((p) => p === 'transform' || p === 'opacity') && a.n <= 130 && a.ghost === 1 && a.end <= 860,
          l + ': Welle ' + JSON.stringify(a)
        );
        await page.waitForTimeout(1500);
        const r = await lage(page),
          z = await page.evaluate(() => ({
            y: isDesktop() ? S.side.y : S.hm.y,
            ly: +yearLayOn().dataset.y,
            ygh: document.querySelectorAll('.ylay.ygh').length,
            busy: trackBusy,
            nb: isDesktop()
              ? [...$('sctrack').children].map((p) => (p.firstElementChild ? +p.firstElementChild.dataset.y : 0))
              : [...document.querySelectorAll('.ylay.ynb')].map((x) => +x.dataset.y).sort(),
            tf: isDesktop() ? [...$('sctrack').children].map((p) => p.style.transform).join('') : ''
          }));
        ok(z.y === y0 - 1 && z.ly === y0 - 1 && !z.ygh && !z.busy && !z.tf, l + ': Zustand ' + JSON.stringify(z));
        ok(r.dmax < 0.75 && r.smax < 0.75 && !r.anims && r.o === (l === 'overview'), l + ': Lage ' + JSON.stringify(r));
        ok(
          JSON.stringify(z.nb) === JSON.stringify(device === 'Mac' ? [y0 - 2, y0 - 1, y0] : [y0 - 2, y0]),
          l + ': Nachbarn ' + JSON.stringify(z.nb)
        );
      }
      if (device === 'iPhone') {
        // zurück in den Monat: das Monatsfeld gehört zum neuen Jahr (wurde beim Blättern aufgeschoben)
        await page.evaluate(() => yrLeave(S.hm.m));
        await page.waitForTimeout(1350); // bewegung-5: Schließen endet nach ≈ 1,15 s (Woche kommt als Welle zurück)
        const m = await page.evaluate(() => {
          const p = $('weektrack').children[1],
            k = keyOf(new Date(S.hm.y, S.hm.m, 15));
          return {
            has: !!p.querySelector('[data-key="' + k + '"]'),
            nb: document.querySelectorAll('.ylay.ynb').length,
            late: !!S.hmLate
          };
        });
        ok(m.has && !m.nb && !m.late, 'Monatsfeld nach dem Jahr: ' + JSON.stringify(m));
      }
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );
};
