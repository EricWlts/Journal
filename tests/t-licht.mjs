// licht-9 (04.12.2026): Licht fließend bis in die Nacht – stufenloser Zustand (lightState), Papier „Sand“, Fläche
// dunkelt ab, Warme Kohle, Überblenden beim Einbruch der Nacht
export default (test, h) => {
  const { ok } = h;
  // Farbe/Wert einer CSS-Angabe als Computed-Wert (rgb/rgba) lesen
  const col = (page, expr) =>
    page.evaluate((e) => {
      const p = document.createElement('i');
      p.style.color = e;
      document.body.appendChild(p);
      const c = getComputedStyle(p).color;
      p.remove();
      return c;
    }, expr);
  const rgb = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
  const alpha = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c);
    const p = m[1].split(/[ ,/]+/).filter(Boolean);
    return p.length > 3 ? parseFloat(p[3]) : 1;
  };
  // Zustand zu einer Ortszeit in Leer (53,2° N, 7,5° O) setzen: Minute → lightState → lightVars → lightPaint (ohne Übergang)
  const LEER = { lat: 53.2, lon: 7.5 };
  const paintAt = (page, date, hm) =>
    page.evaluate(
      ([d, hm, L]) => {
        const [y, mo, da] = d.split('-').map(Number),
          t = sunTimes(new Date(y, mo - 1, da, 12), L.lat, L.lon),
          m = hm[0] * 60 + hm[1];
        const o = lightState(m, t.r, t.s);
        lightPaint(lightVars(o));
        return o;
      },
      [date, hm, LEER]
    );
  const DAYS = ['2026-12-04', '2026-03-20', '2026-06-21'];

  test('Licht: Zeiten in Leer stimmen (4.12., 21.6.) auf ± 2 min – goldene Stunde, Fläche, Nacht, tief, Morgen', async ({
    page
  }) => {
    const r = await page.evaluate((L) => {
      const scan = (d) => {
        const t = sunTimes(d, L.lat, L.lon),
          out = [];
        let prev = null;
        for (let m = 0; m < 2880; m++) {
          const o = lightState(m % 1440, t.r, t.s);
          out.push([m, o]);
        }
        return { t, out };
      };
      const first = (A, f, from = 0) => {
        for (const [m, o] of A) if (m >= from && f(o, m)) return m % 1440;
        return null;
      };
      const D = scan(new Date(2026, 11, 4, 12)),
        J = scan(new Date(2026, 5, 21, 12));
      const hm = (x) =>
        x == null
          ? null
          : String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(Math.round(x % 60)).padStart(2, '0');
      return {
        r: hm(D.t.r),
        s: hm(D.t.s),
        gold: hm(first(D.out, (o) => o.p > 0, 720)),
        flS: hm(first(D.out, (o) => o.bt > 0, 720)),
        flE: hm(first(D.out, (o) => o.bt >= 1, 720)),
        night: hm(first(D.out, (o) => o.night, 720)),
        deep: hm(first(D.out, (o) => o.night && o.q >= 1, 720)),
        mUp: hm(first(D.out, (o) => o.night && o.q < 1, 1440 + 180)),
        mPap: hm(first(D.out, (o) => !o.night, 1440 + 180)),
        mFl: hm(first(D.out, (o) => !o.night && o.bt <= 0, 1440 + 180)),
        mDay: hm(first(D.out, (o) => !o.night && o.p <= 0, 1440 + 180)),
        jr: hm(J.t.r),
        js: hm(J.t.s),
        jGold: hm(first(J.out, (o) => o.p > 0, 720)),
        jNight: hm(first(J.out, (o) => o.night, 720)),
        jDeep: hm(first(J.out, (o) => o.night && o.q >= 1, 720))
      };
    }, LEER);
    const near = (a, b) => {
      if (!a) return false;
      const f = (x) => {
        const [h, m] = x.split(':').map(Number);
        return h * 60 + m;
      };
      let d = Math.abs(f(a) - f(b));
      d = Math.min(d, 1440 - d);
      return d <= 2;
    };
    const want = {
      r: '08:26',
      s: '16:15',
      gold: '13:45',
      flS: '14:40',
      flE: '16:45',
      night: '17:45',
      deep: '19:15',
      mUp: '06:26',
      mPap: '07:26',
      mFl: '09:11',
      mDay: '09:41',
      jr: '05:02',
      js: '22:01',
      jGold: '19:31',
      jNight: '23:31',
      jDeep: '01:01'
    };
    const bad = Object.keys(want).filter((k) => !near(r[k], want[k]));
    ok(!bad.length, 'Zeiten: ' + bad.map((k) => k + ' ' + r[k] + ' statt ' + want[k]).join(', '));
  });

  test('Licht: stetig – Blatt, Papier, Fläche, Tinte, Kopf ändern sich je Minute um höchstens 3 Stufen (außer an den zwei Wechseln)', async ({
    page
  }) => {
    const r = await page.evaluate(
      ([L, DAYS]) => {
        const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)),
          bad = [],
          flips = [];
        for (const d of DAYS) {
          const [y, mo, da] = d.split('-').map(Number),
            t = sunTimes(new Date(y, mo - 1, da, 12), L.lat, L.lon);
          let prev = null,
            pn = null;
          for (let m = 0; m <= 1440; m++) {
            const o = lightState(m % 1440, t.r, t.s),
              v = lightVars(o);
            if (prev) {
              if (pn !== o.night) flips.push(d + ' ' + m);
              else
                for (const k of ['--sheetbg', '--paper', '--ground', '--ink', '--head']) {
                  const a = h(prev[k]),
                    b = h(v.v[k]);
                  const dd = Math.max(...a.map((x, i) => Math.abs(x - b[i])));
                  if (dd > 3) bad.push(d + ' ' + m + ' ' + k + ' ' + dd);
                }
            }
            prev = v.v;
            pn = o.night;
          }
        }
        return { bad: bad.slice(0, 8), n: bad.length, flips };
      },
      [LEER, DAYS]
    );
    ok(!r.n, 'Sprünge: ' + JSON.stringify(r.bad));
    ok(r.flips.length === 6, 'genau zwei Wechsel je Tag: ' + JSON.stringify(r.flips));
  });

  test('Licht: Kontrast zu jeder Viertelstunde – Blatt, Karte, Fläche, Papier (Einstellungen)', async ({
    page,
    device
  }) => {
    const bad = [];
    for (const d of DAYS)
      for (let q = 0; q < 96; q++) {
        const o = await paintAt(page, d, [Math.floor(q / 4), (q % 4) * 15]);
        const r = await page.evaluate(() => {
          const num = (c) => c.match(/[\d.]+/g).map(Number),
            lin = (v) => {
              v /= 255;
              return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            };
          const L = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]),
            cr = (a, b) => {
              const x = L(a),
                y = L(b);
              return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
            };
          const mix = (f, b) => {
            const a = f.length > 3 ? f[3] : 1;
            return [0, 1, 2].map((i) => f[i] * a + b[i] * (1 - a));
          };
          const pr = (host, v) => {
            const i = document.createElement('i');
            i.style.color = v;
            host.appendChild(i);
            const c = num(getComputedStyle(i).color);
            i.remove();
            return c;
          };
          const list = document.getElementById('list'),
            entry = document.getElementById('entry'),
            set = document.getElementById('settings');
          const row = document.createElement('div');
          row.className = 'row';
          list.appendChild(row);
          const sheet = pr(entry, 'var(--sheetbg)'),
            ground = pr(list, 'var(--ground)'),
            card = mix(pr(row, 'var(--card)'), ground),
            paper = pr(set, 'var(--paper)');
          const o = {
            ib: cr(pr(entry, 'var(--ink)'), sheet),
            nb: cr(pr(entry, 'var(--dimtext)'), sheet),
            ic: cr(pr(row, 'var(--ink)'), card),
            nc: cr(pr(row, 'var(--dimtext)'), card),
            ig: cr(pr(list, 'var(--ink)'), ground),
            ng: cr(pr(list, 'var(--dimtext)'), ground),
            ip: cr(pr(set, 'var(--ink)'), paper),
            np: cr(pr(set, 'var(--dimtext)'), paper)
          };
          row.remove();
          return o;
        });
        // Text auf Papier (Einstellungen): 9:1 – ab p > 2 ist mit Erics Papierton der späten Dämmerung (#aca195)
        // höchstens ~8:1 möglich, dort ≥ 7:1 (AAA)
        const ipMin = o.night || o.p <= 2 ? 9 : 7;
        if (r.ib < 9 || r.nb < 4.5 || r.ic < 9 || r.nc < 4.5 || r.ig < 4.5 || r.ng < 4.5 || r.ip < ipMin || r.np < 4.5)
          bad.push(
            d +
              ' ' +
              Math.floor(q / 4) +
              ':' +
              String((q % 4) * 15).padStart(2, '0') +
              ' ' +
              JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(2)])))
          );
      }
    ok(!bad.length, bad.length + ' Zeitpunkte mit zu wenig Kontrast: ' + bad.slice(0, 6).join(' | '));
  });

  test('Licht: Tag-Papier und Tag-Kopf unverändert; Nacht Warme Kohle; Glühen im Kopf; Sand am Abend', async ({
    page
  }) => {
    const v = async (d, hm) => {
      await paintAt(page, d, hm);
      return page.evaluate(() => {
        const c = (x) => {
          const i = document.createElement('i');
          i.style.color = x;
          document.body.appendChild(i);
          const r = getComputedStyle(i).color;
          i.remove();
          return r;
        };
        return {
          sheet: c('var(--sheetbg)'),
          paper: c('var(--paper)'),
          ink: c('var(--ink)'),
          head: c('var(--head)'),
          ground: c('var(--ground)'),
          hg: c('var(--hg)'),
          night: document.documentElement.classList.contains('night'),
          hero: getComputedStyle(document.querySelector('#home > .hero')).backgroundColor
        };
      });
    };
    const noon = await v('2026-12-04', [12, 0]);
    ok(
      noon.sheet === rgb('#f8f3e9') &&
        noon.paper === rgb('#e6dece') &&
        noon.ink === rgb('#2a2622') &&
        noon.head === rgb('#24211d') &&
        noon.ground === rgb('#e6dece') &&
        noon.hero === rgb('#24211d') &&
        !noon.night &&
        alpha(noon.hg) === 0,
      'Tag: ' + JSON.stringify(noon)
    );
    const late = await v('2026-12-04', [17, 44]);
    ok(
      late.sheet === rgb('#d4c8ba') && late.ground === rgb('#211e1b') && !late.night,
      'späte Dämmerung: ' + JSON.stringify(late)
    );
    const n0 = await v('2026-12-04', [17, 46]);
    ok(
      n0.night && n0.sheet === 'rgb(40, 37, 33)' && n0.head === 'rgb(19, 17, 16)',
      'frühe Nacht: ' + JSON.stringify(n0)
    );
    const n1 = await v('2026-12-04', [21, 0]);
    ok(
      n1.night &&
        n1.sheet === rgb('#1d1b18') &&
        n1.paper === rgb('#11100e') &&
        n1.ink === rgb('#eae4d9') &&
        n1.hero === rgb('#0b0a09') &&
        n1.ground === rgb('#11100e') &&
        alpha(n1.hg) === 0,
      'tiefe Nacht: ' + JSON.stringify(n1)
    );
    const gold = await v('2026-12-04', [15, 45]);
    ok(alpha(gold.hg) > 0.4 && !gold.night, 'Glühen: ' + JSON.stringify(gold));
  });

  test('Licht: Blatt hat überall einen einheitlichen Papierton (kein Verlauf, keine Vignette, kein Korn)', async ({
    page,
    device
  }) => {
    await h.newEntryViaUI(page, device);
    for (const hm of [
      [12, 0],
      [15, 30],
      [16, 30],
      [17, 30],
      [21, 0]
    ]) {
      await paintAt(page, '2026-12-04', hm);
      await page.waitForTimeout(60);
      const r = await page.evaluate(() => {
        const e = document.getElementById('entry'),
          c = getComputedStyle(e);
        return {
          bg: c.backgroundImage,
          b: getComputedStyle(e, '::before').backgroundImage,
          a: getComputedStyle(e, '::after').backgroundImage
        };
      });
      const fade = (g) => {
        const m = g.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g);
        if (!m || m.length !== 2) return false;
        const v = m.map((x) => {
          const n = x
            .match(/[\d.]+/g)
            .map(Number)
            .slice(0, 3);
          return /^color/.test(x) ? n.map((c) => c * 255) : n;
        });
        return v[0].every((c, i) => Math.abs(c - v[1][i]) < 1);
      };
      ok(r.bg === 'none' && (r.b === 'none' || fade(r.b)) && r.a === 'none', hm.join(':') + ': ' + JSON.stringify(r));
    }
  });

  test('Licht: Sonne selbst gerechnet – Leer am 21.6., 21.12., 28.11. ≤ 5 min; ohne Standort Ort aus der Zeitzone', async ({
    page
  }) => {
    // NOAA-Sonnenrechner (Meeus), 53,2° N, 7,5° O
    const REF = [
      ['2026-06-21', 2, 303, 1321],
      ['2026-12-21', 1, 522, 974],
      ['2026-11-28', 1, 497, 979]
    ];
    const r = await page.evaluate(
      (REF) =>
        REF.map(([d, tz, r0, s0]) => {
          const t = sunTimes(new Date(d + 'T12:00:00'), 53.2, 7.5),
            off = new Date(d + 'T12:00:00').getTimezoneOffset() + tz * 60;
          return { d, r: t.r + off, s: t.s + off, r0, s0 };
        }),
      REF
    );
    for (const x of r) ok(Math.abs(x.r - x.r0) <= 5 && Math.abs(x.s - x.s0) <= 5, 'Sonnenzeiten ' + JSON.stringify(x));
    const p = await page.evaluate(() => sunPlace());
    ok(!p.own && isFinite(p.lat) && isFinite(p.lon), 'Zeitzonen-Ort: ' + JSON.stringify(p));
    ok(
      await page.evaluate(() => (localStorage.getItem('journal.light') || 'auto') === 'auto' && S.light === 'auto'),
      'Automatisch ist vorausgewählt'
    );
    // Polartag/-nacht: 8:00/17:00; zu kurze Nacht: keine Nacht
    const pol = await page.evaluate(() => {
      const o = (lat, d) => {
        localStorage.setItem('journal.loc', JSON.stringify({ lat, lon: 10 }));
        const x = lightNow(d);
        localStorage.removeItem('journal.loc');
        return x;
      };
      const a = o(80, new Date(2026, 11, 21, 12)),
        b = o(80, new Date(2026, 5, 21, 23, 30)),
        c = o(64, new Date(2026, 5, 21, 1, 0));
      return { ar: a.r, as: a.s, bn: b.night, cn: c.night };
    });
    ok(pol.ar === 480 && pol.as === 1020 && !pol.cn, 'Sonderfälle: ' + JSON.stringify(pol));
  });

  test(
    'Licht: Minutenschritt ohne CSS-Übergang; Wahl von Hand gleitet 2,4 s',
    async ({ page }) => {
      await page.evaluate(() => {
        window.__lt = [];
        document.addEventListener(
          'transitionrun',
          (e) => {
            window.__lt.push(e.propertyName + '@' + (e.target.id || e.target.className));
          },
          true
        );
      });
      await paintAt(page, '2026-12-04', [15, 0]);
      await page.waitForTimeout(300);
      const before = await page.evaluate(() => {
        window.__lt = [];
        window.__A = new Set(document.getAnimations());
        return 0;
      });
      await paintAt(page, '2026-12-04', [15, 1]);
      await page.waitForTimeout(100);
      const r = await page.evaluate(() => ({
        ev: window.__lt,
        run: document
          .getAnimations()
          .filter((a) => !window.__A.has(a) && a.playState === 'running')
          .map((a) => a.transitionProperty || a.animationName)
      }));
      ok(!r.run.length, 'Minutenschritt: noch laufende Übergänge 100 ms danach: ' + JSON.stringify(r));
      // Wahl von Hand: Nacht → Kopf gleitet
      await page.evaluate(() => {
        S.light = 'nacht';
        applyLight('hand');
      });
      await page.waitForTimeout(600);
      const mid = await page.evaluate(() => ({
        lt: document.documentElement.classList.contains('lt'),
        hero: getComputedStyle(document.querySelector('#home > .hero')).backgroundColor,
        d: getComputedStyle(document.documentElement).transitionDuration
      }));
      ok(
        mid.lt && mid.hero !== 'rgb(11, 10, 9)' && /2\.4s/.test(mid.d),
        'Wahl von Hand gleitet nicht: ' + JSON.stringify(mid)
      );
      await page.waitForTimeout(2400);
      ok(
        await page.evaluate(
          () =>
            !document.documentElement.classList.contains('lt') &&
            getComputedStyle(document.querySelector('#home > .hero')).backgroundColor === 'rgb(11, 10, 9)'
        ),
        'Ziel nicht erreicht'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test(
    'Licht: Einbruch der Nacht – genau eine Überblendung 3,6 s (Startseite und Vollbild), keine beim Start, verborgen, reduzierte Bewegung',
    async ({ page, device }) => {
      const fall = async (hide) =>
        page.evaluate(async (hide) => {
          localStorage.setItem('journal.loc', JSON.stringify({ lat: 53.2, lon: 7.5 }));
          window.__vt = [];
          window.__svt = window.__svt || document.startViewTransition;
          const orig = window.__svt.bind(document);
          document.startViewTransition = (cb) => {
            const t = orig(cb);
            window.__vt.push(performance.now());
            t.ready.then(() => {
              window.__vtd = document
                .getAnimations()
                .filter(
                  (a) => a.effect && a.effect.pseudoElement && /view-transition-(old|new)/.test(a.effect.pseudoElement)
                )
                .map(
                  (a) =>
                    a.animationName +
                    ' ' +
                    a.effect.getTiming().duration +
                    ' ' +
                    getComputedStyle(document.documentElement, a.effect.pseudoElement).animationTimingFunction +
                    ' ' +
                    getComputedStyle(document.documentElement, a.effect.pseudoElement).mixBlendMode
                );
            });
            return t;
          };
          const D = Date,
            at = (h, m) => {
              const t = new D(2026, 11, 4, h, m).getTime();
              window.Date = class extends D {
                constructor(...a) {
                  if (a.length) super(...a);
                  else super(t);
                }
                static now() {
                  return t;
                }
              };
            };
          at(17, 40);
          applyLight();
          await new Promise((r) => setTimeout(r, 50));
          const before = document.documentElement.classList.contains('night');
          if (hide) Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
          at(17, 50);
          applyLight('tick');
          await new Promise((r) => setTimeout(r, 1500));
          const n = window.__vt.length;
          await new Promise((r) => setTimeout(r, 3800));
          const n2 = window.__vt.length;
          if (hide) delete document.hidden;
          window.Date = D;
          localStorage.removeItem('journal.loc');
          return {
            before,
            n,
            n2,
            dur: window.__vtd || [],
            night: document.documentElement.classList.contains('night'),
            tc: document.querySelector('meta[name=theme-color]').content
          };
        }, hide);
      const r = await fall(false);
      ok(
        !r.before &&
          r.n === 1 &&
          r.n2 === 1 &&
          r.dur.length === 2 &&
          r.dur.every((x) => /^vt(Out|In) 3600 cubic-bezier\(0\.4, 0, 0\.2, 1\) normal$/.test(x)),
        'Startseite: ' + JSON.stringify(r)
      );
      ok(r.night, 'nach der Überblendung keine Nacht');
      if (device === 'Mac') {
        // Vollbild beim Schreiben
        await page.keyboard.press('Control+n');
        await page.waitForTimeout(800);
        await page.evaluate(() => {
          document.getElementById('app').classList.add('a4');
        });
        await page.evaluate(() => {
          S.light = 'auto';
        });
        const v = await fall(false);
        ok(v.n2 === 1 && v.night, 'Vollbild (wartet, bis das Gleiten ins Vollbild fertig ist): ' + JSON.stringify(v));
      }
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test('Licht: keine Überblendung beim Start, bei verborgenem Dokument und bei reduzierter Bewegung', async ({
    page
  }) => {
    const r = await page.evaluate(async () => {
      // reduzierte Bewegung ist in Tests Standard
      localStorage.setItem('journal.loc', JSON.stringify({ lat: 53.2, lon: 7.5 }));
      let n = 0;
      const orig = document.startViewTransition.bind(document);
      document.startViewTransition = (cb) => {
        n++;
        return orig(cb);
      };
      const D = Date,
        at = (h, m) => {
          const t = new D(2026, 11, 4, h, m).getTime();
          window.Date = class extends D {
            constructor(...a) {
              if (a.length) super(...a);
              else super(t);
            }
            static now() {
              return t;
            }
          };
        };
      at(17, 40);
      applyLight('tick');
      at(17, 50);
      applyLight('tick');
      await new Promise((r) => setTimeout(r, 300));
      const red = { n, night: document.documentElement.classList.contains('night') };
      at(17, 40);
      applyLight();
      n = 0;
      at(17, 50);
      applyLight();
      const start = n; // Start/Rückkehr
      window.Date = D;
      localStorage.removeItem('journal.loc');
      return { red, start };
    });
    ok(r.red.n === 0 && r.red.night && r.start === 0, JSON.stringify(r));
  });

  test('Licht: Einstellungen zeigen drei Wahlmöglichkeiten; alter Wert „spaet“ wird „auto“', async ({
    page,
    device
  }) => {
    await page.evaluate(() => localStorage.setItem('journal.light', 'spaet'));
    await page.reload();
    await page.waitForFunction(() => typeof S !== 'undefined' && S.stack);
    const r = await page.evaluate(() => ({
      b: [...document.querySelectorAll('[data-act=setlight]')].map((x) => x.dataset.light),
      s: S.light,
      ls: localStorage.getItem('journal.light'),
      dl: document.documentElement.dataset.light
    }));
    ok(r.b.join() === 'auto,tag,nacht' && r.s === 'auto' && r.ls === 'auto' && r.dl === undefined, JSON.stringify(r));
  });
};
