// bewegung-3 · Mac: Eintrag wechseln in einem Zug (js/save.js deskFade/deskPick, styles.css „B3“):
// dunkle Fläche gleitet (nur transform, 0,74 s --sheet), gleiche Anrede wird nicht angefasst, Ziffern der
// Tageszahl liegen nie übereinander,
// kein Bild mit leerem Blatt, Ring gleitet in derselben Reihe, schnelles Durchklicken hinterlässt keine Reste,
// reduzierte Bewegung wie bisher.
export default (test, h) => {
  const { ok, seed } = h;
  const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toLocaleDateString('sv-SE');
  };
  // gleich hohe Karten (Auszug zweizeilig), Anrede bei w1–w3 gleich
  const L =
    'Lange Zeile über das Wetter, den Wind, die Boote im Hafen und was sonst noch so war an diesem Tag, damit die Karte zwei Zeilen braucht.';
  const E = () => [
    { id: 'w0', date: day(1), title: 'Liebe Anna', text: L + '\nZweiter Absatz.\nDritter Absatz.' },
    { id: 'w1', date: day(2), title: 'Guten Abend.', text: L + '\nNoch etwas.' },
    { id: 'w2', date: day(3), title: 'Guten Abend.', text: L + ' Anders.' },
    { id: 'w3', date: day(12), title: 'Guten Abend.', text: L + ' Und mehr.' },
    { id: 'w4', date: day(13), title: 'Am Deich', text: L },
    { id: 'w5', date: day(20), title: 'Notizen', text: L }
  ];
  const row = (id) => `document.querySelector('#list .row[data-id="${id}"]').click();`;
  // Bild für Bild mitschreiben
  const rec = () => {
    const R = (window.__x = { f: [], on: true });
    const f = () => {
      if (!R.on) return;
      const p = document.querySelector('#list .rplate'),
        b = document.getElementById('eBody'),
        first = b.children[0],
        dn = document.getElementById('eDn');
      const digs = [...dn.querySelectorAll('b')]
        .filter((x) => !x.closest('.hid') && x.textContent.trim())
        .map((x) => {
          const rg = document.createRange();
          rg.selectNodeContents(x);
          const q0 = rg.getBoundingClientRect(),
            q1 = x.getBoundingClientRect(),
            q = { left: q0.left, right: q0.right, top: q1.top, bottom: q1.bottom };
          return {
            l: q.left,
            r: q.right,
            t: q.top,
            bt: q.bottom,
            o: x.classList.contains('o'),
            s: !!x.closest('.dcol')
          };
        });
      const st = dn.querySelector('.dcol');
      const box = dn.getBoundingClientRect();
      R.f.push({
        t: performance.now(),
        plate: p
          ? {
              tf: getComputedStyle(p).transform,
              geo: [p.style.top, p.style.left, p.style.width, p.style.height].join(),
              props: p
                .getAnimations()
                .flatMap((a) =>
                  a.effect
                    .getKeyframes()
                    .flatMap((k) => Object.keys(k).filter((x) => !/^(offset|easing|composite|computedOffset)$/.test(x)))
                ),
              dur: p.getAnimations().map((a) => a.effect.getTiming().duration + ' ' + a.effect.getTiming().easing)
            }
          : null,
        first: first
          ? {
              txt: first.textContent,
              o: +getComputedStyle(first).opacity,
              anim: first.getAnimations().length,
              node: first === window.__first
            }
          : null,
        inner: +getComputedStyle(document.getElementById('entryInner')).opacity,
        entry: +getComputedStyle(document.getElementById('entry')).opacity,
        digs,
        box: { t: box.top, b: box.bottom },
        cols: st ? dn.querySelectorAll('.dcol').length : 0,
        ctf: [...dn.querySelectorAll('.dcol')].map((c) => getComputedStyle(c).transform).join(' | '),
        dl: box.left,
        textO: Math.max(0, ...[...b.children].map((x) => +getComputedStyle(x).opacity)),
        wdO: +getComputedStyle(document.getElementById('eWd')).opacity
      });
      requestAnimationFrame(f);
    };
    window.__first = document.getElementById('eBody').children[0];
    f();
  };
  const stop = (page) =>
    page.evaluate(() => {
      window.__x.on = false;
      return window.__x.f;
    });
  // mehrere Tage: Zählwerk läuft bis 1,875 s
  const openFirst = async (page, id) => {
    await page.evaluate(row(id));
    await page.waitForFunction((id) => S.cur && S.cur.id === id, id);
    await page.waitForTimeout(2100);
  };

  test(
    'Wechsel: Fläche gleitet (nur transform, 0,74 s --sheet), gleiche Anrede bleibt unberührt, nie leeres Blatt',
    async ({ page }) => {
      await seed(page, E());
      await page.waitForTimeout(500);
      await openFirst(page, 'w1');
      const h = await page.evaluate(() =>
        ['w1', 'w2'].map((id) => document.querySelector('#list .row[data-id="' + id + '"]').offsetHeight)
      );
      ok(h[0] === h[1], 'Karten ungleich hoch (Testaufbau): ' + h);
      await page.evaluate(rec);
      await page.evaluate(row('w2'));
      await page.waitForTimeout(950);
      const F = await stop(page);
      const P = F.filter((x) => x.plate);
      ok(P.length >= 10, 'Fläche gleitet nicht (Bilder mit Fläche: ' + P.length + ')');
      ok(
        P.every((x) => x.plate.props.every((k) => k === 'transform')),
        'Fläche animiert nicht nur transform: ' +
          JSON.stringify(P.find((x) => x.plate.props.some((k) => k !== 'transform')))
      );
      ok(new Set(P.map((x) => x.plate.geo)).size === 1, 'Lage/Größe der Fläche ändert sich (nur transform erlaubt)');
      const d = P.find((x) => x.plate.dur.length);
      ok(
        d && /^740 cubic-bezier\(0\.32, 0\.72, 0, 1\)$/.test(d.plate.dur[0]),
        'Dauer/Kurve der Fläche: ' + (d && d.plate.dur)
      );
      ok(new Set(P.map((x) => x.plate.tf)).size >= 6, 'Fläche bewegt sich nicht sichtbar');
      // gleiche Anrede: in keinem Bild ausgeblendet, keine Animation, Text gleich
      ok(
        F.every((x) => x.first && x.first.txt === 'Guten Abend.' && x.first.o === 1 && !x.first.anim),
        'Anrede wird angefasst: ' +
          JSON.stringify(
            F.find((x) => !(x.first && x.first.txt === 'Guten Abend.' && x.first.o === 1 && !x.first.anim))
          )
      );
      // kein leeres Blatt: das Blatt bleibt ganz sichtbar, die Tageszahl hat in jedem Bild eine Ziffer im Fach
      ok(
        F.every((x) => x.inner === 1 && x.entry === 1),
        'Blatt blendet aus'
      );
      ok(
        F.every(
          (x) =>
            x.digs.some((g) => g.t > x.box.t - 2 && g.bt < x.box.b + 2 && !g.o) ||
            x.digs.some((g) => g.bt > x.box.t + 20 && g.t < x.box.b - 20)
        ),
        'Bild ohne Tageszahl'
      );
      // nach dem Ende: Karte trägt die Fläche selbst
      const end = await page.evaluate(() => {
        const r = document.querySelector('#list .row[data-id="w2"]');
        return {
          cur: r.classList.contains('is-current'),
          bg: getComputedStyle(r).backgroundColor,
          card: getComputedStyle(document.querySelector('#list .row:not(.is-current)')).backgroundColor,
          plate: !!document.querySelector('.rplate'),
          cls: document.querySelectorAll('.plt,.plo,.plv').length
        };
      });
      ok(end.cur && end.bg !== end.card && !end.plate && !end.cls, 'Ende: ' + JSON.stringify(end));
    },
    ['Mac'],
    null,
    { motion: true }
  );

  // zahl-8: ein Tag rollt je Ziffer wie bisher; mehrere Tage = Zählwerk je Ziffer (.dcol); nie übereinander
  test(
    'Wechsel: Tageszahl – ein Tag rollt je Ziffer (gleiche Stelle bleibt stehen), mehrere Tage als Zählwerk je Ziffer; bei einem Tag nie übereinander',
    async ({ page }) => {
      const t = new Date();
      const y = t.getMonth() ? t.getFullYear() : t.getFullYear() - 1,
        m = t.getMonth() ? t.getMonth() - 1 : 11; // Vormonat: alle Tage liegen in der Vergangenheit
      const k = (d) => y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      await seed(page, [
        { id: 'z1', date: k(27), title: 'A', text: 'eins' },
        { id: 'z2', date: k(26), title: 'B', text: 'zwei' },
        { id: 'z3', date: k(23), title: 'C', text: 'drei' },
        { id: 'z4', date: k(10), title: 'D', text: 'vier' },
        { id: 'z5', date: k(9), title: 'E', text: 'fünf' }
      ]);
      await page.waitForTimeout(500);
      await openFirst(page, 'z1');
      for (const [to, keep] of [
        ['z2', 1],
        ['z3', 0],
        ['z4', 0],
        ['z5', 0],
        ['z1', 0]
      ]) {
        await page.evaluate(rec);
        await page.evaluate(row(to));
        await page.waitForTimeout(2100);
        const F = await stop(page);
        const bad = F.find((x) => {
          const D = x.digs.filter((g) => g.bt > x.box.t + 4 && g.t < x.box.b - 4);
          for (let i = 0; i < D.length; i++)
            for (let j = i + 1; j < D.length; j++) {
              const a = D[i],
                b = D[j];
              const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l),
                oy = Math.min(a.bt, b.bt) - Math.max(a.t, b.t);
              if (ox > 3 && oy > 1.5) return true;
            }
          return false;
        });
        if (to === 'z2' || to === 'z5')
          ok(
            !bad,
            'Ziffern liegen übereinander (' +
              to +
              '): ' +
              JSON.stringify(bad && [bad.ctf, bad.dl, bad.t - F[0].t, bad.digs])
          );
        const C = F.find((x) => x.cols);
        if (to === 'z2' || to === 'z5') {
          // ein Tag: Rolle je Ziffer wie bisher
          ok(!C, 'ein Tag soll je Ziffer rollen (' + to + ')');
          ok(
            F.some((x) => x.digs.some((g) => g.o)),
            'keine hinausrollende Ziffer (' + to + ')'
          );
          ok(
            F.every((x) => x.digs.filter((g) => g.o).length <= 2),
            'zu viele Kopien'
          );
          if (keep) {
            const L0 = F.map((x) => x.digs.filter((g) => !g.o)[0]);
            ok(
              L0.every((g) => g && Math.abs(g.t - L0[0].t) < 0.5),
              'gleiche Zehnerstelle bewegt sich'
            );
          }
        } else ok(C, 'kein Zählwerk je Ziffer (' + to + ')');
        const fin = await page.evaluate(() => {
          const dn = document.getElementById('eDn');
          return {
            txt: dn.textContent,
            n: dn.dataset.n,
            o: dn.querySelectorAll('b.o').length,
            roll: dn.classList.contains('roll'),
            date: S.cur.date,
            anims: dn.getAnimations({ subtree: true }).length,
            rest: !!dn.querySelector('.dcol, .hid'),
            run: !!dn._run
          };
        });
        ok(
          fin.txt === String(+fin.date.slice(8)) &&
            fin.n === fin.txt &&
            !fin.o &&
            !fin.roll &&
            !fin.anims &&
            !fin.rest &&
            !fin.run,
          'Ende Zählwerk: ' + JSON.stringify(fin)
        );
      }
    },
    ['Mac'],
    null,
    { motion: true }
  );

  // zahl-8 · Abnahme (a)–(e) für 3 → 1, 1 → 3, 26 → 22, 22 → 29, 3 → 14, 14 → 3 und einen Sprung über 30 Tage
  test(
    'Wechsel: Zählwerk je Ziffer – kein Abbruch, Zwischenzahl, Ende ≤ 0,3 px am Ziel, stehende Stellen ruhen, nur transform, Umschwenken ohne Sprung',
    async ({ page }) => {
      const t = new Date(),
        base = new Date(t.getFullYear(), t.getMonth() - 2, 1); // vorvoriger Monat: alles Vergangenheit
      const k = (mo, d) => {
        const x = new Date(base.getFullYear(), base.getMonth() + mo, d);
        return x.toLocaleDateString('sv-SE');
      };
      const D = { a1: k(0, 1), a3: k(0, 3), a14: k(0, 14), a22: k(0, 22), a26: k(0, 26), a29: k(0, 29), b5: k(-2, 5) };
      await seed(
        page,
        Object.entries(D).map(([id, date]) => ({ id, date, title: 'T ' + id, text: 'Text ' + id }))
      );
      await page.waitForTimeout(500);
      const probe = () => {
        // Lage der sichtbaren Ziffern je Stelle (Zählwerk) bzw. der Fächer
        const dn = document.getElementById('eDn'),
          box = dn.getBoundingClientRect(),
          mid = box.top + box.height / 2,
          R = dn._run;
        const out = [];
        const tsl = [...dn.querySelectorAll(':scope > .dg')];
        tsl.forEach((sl, i) => {
          if (!sl.classList.contains('hid')) {
            const r = sl.querySelector('b').getBoundingClientRect();
            out[i] = { c: sl.textContent, x: r.left, y: r.top };
          }
        });
        if (R)
          R.cols.forEach((c) => {
            let best = null,
              bd = 1e9;
            for (const b of c.col.children) {
              const r = b.getBoundingClientRect(),
                dd = Math.abs(r.top + r.height / 2 - mid);
              if (dd < bd) {
                bd = dd;
                best = { c: b.textContent.trim(), x: r.left, y: r.top };
              }
            }
            out[c.i] = best;
          });
        return out;
      };
      const run = (args) =>
        page.evaluate(
          async ({ id, probeSrc, mid }) => {
            const probe = eval('(' + probeSrc + ')'),
              dn = document.getElementById('eDn'),
              F = [];
            const from = dn.textContent,
              t0 = performance.now();
            document.querySelector('#list .row[data-id="' + id + '"]').click();
            const R = dn._run,
              info = R
                ? {
                    n: R.n,
                    seq: R.seq.slice(),
                    cols: R.cols.map((c) => c.i),
                    props: R.cols.flatMap((c) =>
                      c.a.effect
                        .getKeyframes()
                        .flatMap((f) =>
                          Object.keys(f).filter((x) => !/^(offset|easing|composite|computedOffset)$/.test(x))
                        )
                    ),
                    dur: R.cols.length ? R.cols[0].a.effect.getTiming().duration : 0,
                    ky: R.cols.map((c) => [c.ky[0], c.ky[c.ky.length - 1]]),
                    H: dn.querySelector('.dg').getBoundingClientRect().height,
                    ease: R.cols.length ? R.cols[0].a.effect.getTiming().easing : ''
                  }
                : null;
            let midSwitch = null;
            await new Promise((res) => {
              const f = () => {
                const tt = performance.now() - t0,
                  r = dn._run;
                const fr = {
                  t: tt,
                  run: !!r,
                  p: probe(),
                  cy: r
                    ? r.cols.map((c) => {
                        const m = getComputedStyle(c.col).transform.match(/-?[\d.e]+/g);
                        return m ? +m[5] : 0;
                      })
                    : null
                };
                if (r) {
                  const tsl = [...dn.querySelectorAll(':scope > .dg')];
                  fr.err = r.cols.map((c) => {
                    if (!tsl[c.i]) return 'leer';
                    const tgt = tsl[c.i] && tsl[c.i].querySelector('b').getBoundingClientRect(),
                      ch = tsl[c.i] ? tsl[c.i].textContent : '';
                    const b = [...c.col.children].find((x) => x.textContent === ch);
                    if (!b || !tgt) return null;
                    const q = b.getBoundingClientRect();
                    return [q.left - tgt.left, q.top - tgt.top];
                  });
                }
                F.push(fr);
                if (mid && !midSwitch && info && tt > info.dur * mid.at) {
                  const before = probe();
                  document.querySelector('#list .row[data-id="' + mid.id + '"]').click();
                  getComputedStyle(dn).transform;
                  midSwitch = { before, after: probe(), t: tt };
                }
                if (tt > (info ? info.dur : 900) * (mid ? 2.2 : 1) + 250) return res();
                requestAnimationFrame(f);
              };
              requestAnimationFrame(f);
            });
            return {
              from,
              info,
              F,
              midSwitch,
              end: { txt: dn.textContent, rest: dn.querySelectorAll('.dcol,.hid,b.o').length, run: !!dn._run }
            };
          },
          { ...args, probeSrc: probe.toString() }
        );
      const cases = [
        ['a3', 'a1'],
        ['a1', 'a3'],
        ['a26', 'a22'],
        ['a22', 'a29'],
        ['a3', 'a14'],
        ['a14', 'a3'],
        ['a29', 'b5']
      ];
      for (const [a, b] of cases) {
        await openFirst(page, a);
        await page.waitForTimeout(300);
        const r = await run({ id: b });
        const tag = a + '→' + b;
        ok(r.info && r.info.n >= 2, tag + ': kein Zählwerk ' + JSON.stringify(r.info));
        if (!r.info) continue;
        const seq = r.info.seq,
          n = seq.length - 1,
          num = (p) =>
            p
              .filter(Boolean)
              .map((x) => x.c)
              .join('');
        // (a) kein Abbruch: 400 ms nach dem Klick läuft es noch; bei 50 % eine Zahl zwischen Start und Ziel
        const f400 = r.F.find((x) => x.t >= 400);
        ok(f400 && f400.run, tag + ': nach 400 ms kein Lauf mehr');
        // bei 50 % steht die Rolle zwischen Start und Ziel: die rechte Stelle liegt mindestens ¼ Fach von Start- und
        // Endlage entfernt (eine Zwischenzahl ist sichtbar)
        const fh = r.F.find((x) => x.t >= r.info.dur * 0.5),
          H = r.info.H;
        ok(
          (fh &&
            fh.run &&
            fh.cy.some((y, c) => Math.abs(y - r.info.ky[c][0]) >= H / 4 && Math.abs(y - r.info.ky[c][1]) >= H / 4)) ||
            (fh && seq.indexOf(num(fh.p)) > 0 && seq.indexOf(num(fh.p)) < n),
          tag +
            ': bei 50 % keine Zwischenzahl: ' +
            JSON.stringify({ cy: fh && fh.cy, ky: r.info.ky, H, shown: fh && num(fh.p), seq })
        );
        // (b) unmittelbar vor dem Aufräumen ≤ 0,3 px am Ziel
        const last = r.F.filter((x) => x.run).pop();
        ok(
          last && last.t >= r.info.dur - 40,
          tag + ': Lauf endet zu früh (' + (last && last.t) + ' / ' + r.info.dur + ')'
        );
        ok(
          last && last.err.every((e) => e === 'leer' || (e && Math.abs(e[0]) <= 0.3 && Math.abs(e[1]) <= 0.3)),
          tag + ': Ende neben dem Ziel ' + JSON.stringify(last && last.err)
        );
        // nach dem Aufräumen dieselbe Lage (0 px)
        const after = r.F.find((x) => !x.run && x.t > r.info.dur);
        ok(
          after &&
            last.p.every(
              (q, i) =>
                !q || !q.c || (after.p[i] && Math.abs(q.x - after.p[i].x) <= 0.3 && Math.abs(q.y - after.p[i].y) <= 0.3)
            ),
          tag + ': Aufräumen verschiebt ' + JSON.stringify([last && last.p, after && after.p])
        );
        // (c) Stellen, die sich nicht ändern, haben keine Animation
        const L = Math.max(...seq.map((x) => x.length));
        let first = L;
        for (let i = 0; i < L; i++)
          if (!seq.every((x) => (x[i] || '') === (seq[0][i] || ''))) {
            first = i;
            break;
          }
        ok(
          r.info.cols.every((i) => i >= first) && r.info.cols.length === L - first,
          tag + ': stehende Stelle animiert ' + JSON.stringify(r.info.cols)
        );
        // (d) nur transform; Dauer/Kurve
        ok(
          r.info.props.every((p) => p === 'transform'),
          tag + ': nicht nur transform'
        );
        const want = Math.min(1000, 750 + (250 / 6) * (n - 2)); // frage-15: 0,75 s bei zwei Tagen, höchstens 1,0 s
        ok(
          Math.abs(r.info.dur - want) < 1 && /0\.42, 0, 0\.12, 1/.test(r.info.ease),
          tag + ': Dauer/Kurve ' + r.info.dur + ' ' + r.info.ease
        );
        ok(
          r.end.txt === b.slice(1).replace(/^0/, '') || r.end.txt === String(+D[b].slice(8)),
          tag + ': Ende ' + JSON.stringify(r.end)
        );
        ok(!r.end.rest && !r.end.run, tag + ': Reste ' + JSON.stringify(r.end));
        if (a === 'a26') ok(r.info.cols.join() === '1', '26→22: vordere 2 soll stehen: ' + r.info.cols);
      }
      // (e) Wechsel mitten im Lauf: kein Sprung > 2 px; A → B → A kehrt um
      for (const [a, b, c, at] of [
        ['a22', 'a29', 'a3', 0.4],
        ['a3', 'a14', 'a3', 0.3],
        ['a26', 'a22', 'a26', 0.55],
        ['a1', 'a3', 'a14', 0.5]
      ]) {
        await openFirst(page, a);
        await page.waitForTimeout(300);
        const r = await run({ id: b, mid: { id: c, at } });
        const tag = a + '→' + b + '→' + c;
        ok(r.midSwitch, tag + ': kein Umschwenken');
        if (!r.midSwitch) continue;
        const { before, after } = r.midSwitch;
        const jumps = before.map((q, i) =>
          q && after[i] && q.c === after[i].c
            ? Math.max(Math.abs(q.x - after[i].x), Math.abs(q.y - after[i].y))
            : q && after[i]
              ? 99
              : 0
        );
        ok(
          jumps.every((j) => j <= 2),
          tag + ': Sprung beim Umschwenken ' + JSON.stringify({ before, after })
        );
        const i0 = r.F.findIndex((x) => x.t >= r.midSwitch.t);
        const nxt = r.F[i0 + 1] || r.F[i0];
        ok(
          nxt &&
            before.every(
              (q, i) =>
                !q ||
                !nxt.p[i] ||
                (Math.abs(q.x - nxt.p[i].x) <= 2.5 && Math.abs(q.y - nxt.p[i].y) <= 2.5) ||
                q.c !== nxt.p[i].c
            ),
          tag + ': Sprung im nächsten Bild ' + JSON.stringify({ before, next: nxt && nxt.p })
        );
        await page.waitForTimeout(400);
        const e = await page.evaluate(() => ({
          txt: document.getElementById('eDn').textContent,
          date: S.cur.date,
          rest: document.querySelectorAll('#eDn .dcol, #eDn .hid, #eDn b.o').length,
          run: !!document.getElementById('eDn')._run
        }));
        ok(
          e.txt === String(+e.date.slice(8)) && e.date === D[c] && !e.rest && !e.run,
          tag + ': Ende ' + JSON.stringify(e)
        );
      }
    },
    ['Mac'],
    null,
    { motion: true }
  );

  // zahl-8 (f): Ring, Auswahl und Zahl kommen gemeinsam an (gleiche Dauer und Kurve)
  test(
    'Wechsel: über mehrere Tage enden Ring, Auswahl und Zahl gemeinsam (± 60 ms)',
    async ({ page }) => {
      const t = new Date(),
        mo = new Date(t);
      mo.setDate(t.getDate() - ((t.getDay() + 6) % 7) - 14); // Montag vor zwei Wochen
      const k = (n) => {
        const d = new Date(mo);
        d.setDate(mo.getDate() + n);
        return d.toLocaleDateString('sv-SE');
      };
      const L =
        'Lange Zeile über das Wetter, den Wind, die Boote im Hafen und was sonst noch so war an diesem Tag, damit die Karte zwei Zeilen braucht.';
      await seed(page, [
        { id: 'f1', date: k(0), title: 'A', text: L },
        { id: 'f2', date: k(4), title: 'B', text: L }
      ]);
      await page.waitForTimeout(500);
      await openFirst(page, 'f2');
      await page.waitForTimeout(300);
      const r = await page.evaluate(async () => {
        document.querySelector('#list .row[data-id="f1"]').click();
        const A = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target);
        const pick = (f) =>
          A.filter(f).map((a) => ({
            end: a.startTime + a.effect.getTiming().duration + (a.effect.getTiming().delay || 0),
            dur: a.effect.getTiming().duration,
            ease: a.effect.getTiming().easing
          }));
        await new Promise((r) => requestAnimationFrame(r));
        const B = document.getAnimations().filter((a) => a.effect && a.effect.target);
        const end = (f) =>
          B.filter(f).map((a) => ({
            end: a.startTime + a.effect.getTiming().duration,
            dur: a.effect.getTiming().duration,
            ease: a.effect.getTiming().easing
          }));
        return {
          plate: end((a) => a.effect.target.classList && a.effect.target.classList.contains('rplate')),
          ring: end(
            (a) =>
              a.effect.pseudoElement === '::before' && a.effect.target.closest && a.effect.target.closest('#sctrack')
          ),
          num: end((a) => a.effect.target.classList && a.effect.target.classList.contains('dcol'))
        };
      });
      ok(r.plate.length && r.ring.length && r.num.length, 'nicht alle drei bewegt: ' + JSON.stringify(r));
      const ends = [...r.plate, ...r.ring, ...r.num].map((x) => x.end),
        eases = new Set([...r.plate, ...r.ring, ...r.num].map((x) => x.ease));
      ok(Math.max(...ends) - Math.min(...ends) <= 60, 'enden nicht gemeinsam: ' + JSON.stringify(r));
      ok(
        eases.size === 1 &&
          /0\.42, 0, 0\.12, 1/.test([...eases][0]) &&
          Math.abs(r.num[0].dur - (750 + (250 / 6) * 2)) < 1,
        'Dauer/Kurve: ' + JSON.stringify(r)
      );
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'Wechsel: Ring gleitet in derselben Wochenreihe (translateX auf ::before), Heute-Ring bleibt',
    async ({ page }) => {
      // Woche mit mindestens zwei vergangenen Tagen außer heute: Montag/Dienstag der laufenden oder letzten Woche
      const t = new Date(),
        mo = new Date(t);
      mo.setDate(t.getDate() - ((t.getDay() + 6) % 7) - ((t.getDay() + 6) % 7 < 2 ? 7 : 0));
      const k = (d) => d.toLocaleDateString('sv-SE'),
        a = new Date(mo),
        b = new Date(mo);
      b.setDate(mo.getDate() + 1);
      await seed(page, [
        { id: 'r1', date: k(a), title: 'A', text: 'eins' },
        { id: 'r2', date: k(b), title: 'B', text: 'zwei' }
      ]);
      await page.waitForTimeout(500);
      await openFirst(page, 'r2');
      await page.waitForFunction(() => S.side.mode === 'week');
      await page.waitForTimeout(300);
      const r = await page.evaluate(async (ka) => {
        const c = document.querySelector('#sctrack > :nth-child(2) [data-key="' + ka + '"]');
        c.click();
        await new Promise((r) => requestAnimationFrame(r));
        const d = c.querySelector('.dot'),
          an = d.getAnimations({ subtree: true }).filter((x) => x.effect.pseudoElement === '::before');
        const kf = an[0] && an[0].effect.getKeyframes();
        const now = document.querySelector('#sctrack .is-now .dot');
        const out = {
          n: an.length,
          from: kf && kf[0].transform,
          to: kf && kf[1].transform,
          dur: an[0] && an[0].effect.getTiming().duration,
          sel: document.querySelectorAll('#sctrack > :nth-child(2) .is-sel').length,
          nowAnim: now ? now.getAnimations({ subtree: true }).length : 0
        };
        await new Promise((r) => setTimeout(r, 900));
        out.after = document.querySelectorAll('#sctrack .rgl, #sctrack .rgo').length;
        out.end =
          c.classList.contains('is-sel') && +getComputedStyle(c.querySelector('.dot'), '::before').opacity === 1;
        return out;
      }, k(a));
      ok(
        r.n === 1 && /^translateX\(-?\d/.test(r.from) && r.to === 'none' && r.dur === 740,
        'Ring gleitet nicht: ' + JSON.stringify(r)
      );
      ok(r.sel === 1 && !r.nowAnim && !r.after && r.end, 'Ring/Heute: ' + JSON.stringify(r));
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'Wechsel: schnelles Durchklicken (Karten, Pfeiltaste) hinterlässt keine Reste',
    async ({ page }) => {
      await seed(page, E());
      await page.waitForTimeout(500);
      await openFirst(page, 'w0');
      for (const id of ['w1', 'w3', 'w2', 'w4']) {
        await page.evaluate(row(id));
        await page.waitForTimeout(70);
      }
      await page.evaluate(() => switchEntry(-1));
      await page.waitForTimeout(60);
      await page.evaluate(() => switchEntry(-1));
      await page.waitForTimeout(2100);
      const r = await page.evaluate(() => ({
        cur: S.cur.id,
        rows: [...document.querySelectorAll('#list .row.is-current')].map((x) => x.dataset.id),
        left: document.querySelectorAll('.rplate, .plt, .plo, .plv, .rgl, .rgo, #eDn b.o, #eDn.roll').length,
        anims: document
          .getAnimations()
          .filter(
            (a) =>
              a.playState !== 'idle' &&
              a.effect &&
              a.effect.getComputedTiming().iterations !== Infinity &&
              !(a.effect.target && a.effect.target.closest && a.effect.target.closest('.ecaret, .rail'))
          )
          .map((a) => (a.effect.target.id || a.effect.target.className) + ':' + a.playState),
        op: [...document.querySelectorAll('#eBody > *, #eWd, #eDtm span, #ePhotos')].filter(
          (x) => +getComputedStyle(x).opacity !== 1
        ).length,
        dn: document.getElementById('eDn').textContent,
        date: S.cur.date
      }));
      ok(r.cur === 'w5' && r.rows.join() === 'w5', 'Ziel/Auswahl: ' + JSON.stringify(r));
      ok(!r.left && !r.anims.length && !r.op && r.dn === String(+r.date.slice(8)), 'Reste: ' + JSON.stringify(r));
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'Wechsel mit reduzierter Bewegung: keine Wege, kein Zählwerk',
    async ({ page }) => {
      await seed(page, E());
      await page.waitForTimeout(500);
      await openFirst(page, 'w1');
      await page.evaluate(row('w2'));
      await page.waitForTimeout(30);
      const r = await page.evaluate(() => ({
        plate: !!document.querySelector('.rplate'),
        roll: !!document.querySelector('#eDn.roll, #eDn b.o'),
        rg: document.querySelectorAll('.rgl').length,
        cur: document.querySelector('#list .row.is-current').dataset.id
      }));
      ok(!r.plate && !r.roll && !r.rg && r.cur === 'w2', 'reduzierte Bewegung: ' + JSON.stringify(r));
    },
    ['Mac']
  );
};
