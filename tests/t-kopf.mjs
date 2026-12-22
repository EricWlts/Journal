// iPhone-Kopf (Startseite): Ring um den gewählten Tag nie beschnitten, Jahreszahl nie beschnitten, Liste mit
// fester 16px-Rundung unter dem Kopf, keine Lücke zwischen Kopf und Liste
export default (test, h) => {
  const { ok } = h;
  const M = { motion: true };
  const days = (n, step, from) =>
    Array.from({ length: n }, (_, i) => {
      const d = new Date(from[0], from[1], from[2]);
      d.setDate(d.getDate() - i * step);
      return {
        id: 'k' + i,
        date: d.toLocaleDateString('sv-SE'),
        title: 'Tag ' + i,
        text: 'Text ' + i + ' lang genug für eine Karte am Deich und noch etwas mehr Text dahinter.'
      };
    });
  // Finger bleibt liegen: kein Einrasten
  const hold = async (page) => {
    const c = await page.context().newCDPSession(page);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 20, y: 700 }] });
    return c;
  };
  const scrollTo = async (page, y) => {
    await page.evaluate((s) => {
      document.getElementById('home').scrollTop = s;
    }, y);
    await page.waitForTimeout(110);
    // der Kopf folgt einmal je Bild: erst messen, wenn die Lage steht (auf langsamen Rechnern sonst noch die vorige)
    await page.evaluate(async () => {
      const wk = document.getElementById('weekwrap'),
        at = () =>
          wk.getBoundingClientRect().height +
          '|' +
          S.hp +
          '|' +
          document.getElementById('list').getBoundingClientRect().top;
      for (let i = 0, same = 0, a = at(); i < 60 && same < 3; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const b = at();
        same = a === b ? same + 1 : 0;
        a = b;
      }
    });
  };
  const hideRail = (page) => page.addStyleTag({ content: '.rail,.scrub{display:none!important}' });
  // Bildpunkte: Screenshot-Ausschnitt in einer leeren Zweitseite per Canvas dekodieren (keine Zusatzpakete)
  const grab = async (page, clip) => {
    const dp = page.__dp || (page.__dp = await page.context().newPage());
    const png = await page.screenshot({ clip });
    const r = await dp.evaluate(async (b64) => {
      const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
      const cv = new OffscreenCanvas(bm.width, bm.height),
        cx = cv.getContext('2d');
      cx.drawImage(bm, 0, 0);
      return { w: bm.width, h: bm.height, d: Array.from(cx.getImageData(0, 0, bm.width, bm.height).data) };
    }, png.toString('base64'));
    const k = r.w / clip.width;
    return {
      lum: (x, y) => {
        const px = Math.max(0, Math.min(r.w - 1, Math.round((x - clip.x) * k))),
          py = Math.max(0, Math.min(r.h - 1, Math.round((y - clip.y) * k))),
          i = (py * r.w + px) * 4;
        return (r.d[i] + r.d[i + 1] + r.d[i + 2]) / 3;
      },
      max: (x, y) => {
        let m = 0;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            const v = this.lum;
            m = Math.max(m, 0);
          }
        return m;
      }
    };
  };
  // licht-9: stufenlos – „Stufe“ = Ortszeit am 4.12. in Leer (tag 12:00, daemmerung 15:30 goldene Stunde, abend 16:30, spaet 17:30)
  const pin = async (page, stage) => {
    await page.evaluate((st) => {
      const hm = { tag: [12, 0], daemmerung: [15, 30], abend: [16, 30], spaet: [17, 30] }[st],
        t = sunTimes(new Date(2026, 11, 4, 12), 53.2, 7.5);
      lightPaint(lightVars(lightState(hm[0] * 60 + hm[1], t.r, t.s)));
      void document.documentElement.offsetWidth;
    }, stage);
    await page.waitForTimeout(80);
  };
  const headLum = (page) =>
    page.evaluate(() => {
      const e = document.createElement('i');
      e.style.cssText = 'position:fixed;background:var(--head);width:1px;height:1px';
      document.body.appendChild(e);
      const c = getComputedStyle(e).backgroundColor.match(/\d+/g).map(Number);
      e.remove();
      return (c[0] + c[1] + c[2]) / 3;
    });

  const ringGeo = (page) =>
    page.evaluate(() => {
      const wk = document.getElementById('weekwrap'),
        sel = wk.querySelectorAll('.mpanel')[1].querySelector('.is-sel');
      if (!sel) return null;
      const d = sel.querySelector('.dot'),
        r = d.getBoundingClientRect(),
        w = wk.getBoundingClientRect(),
        mw = document.getElementById('mwd').getBoundingClientRect();
      const p = S.hp == null ? 1 : S.hp,
        vis = w.top + 48 + (wk.classList.contains('mopen') ? (S.hch || 240) * (1 - p) : 0);
      return {
        top: r.top,
        bot: r.bottom,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
        head: mw.bottom,
        vis,
        op: +getComputedStyle(sel).opacity * +getComputedStyle(d, '::before').opacity,
        p
      };
    });

  test(
    'Kopf: Ring um den gewählten Tag ist beim Einklappen per Scroll vollständig sichtbar',
    async ({ page, errors }) => {
      await h.seed(page, days(70, 3, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()]));
      await page.waitForTimeout(400);
      await hideRail(page);
      await page.evaluate(() => S.monthToggle());
      await page.waitForFunction(() => S.mOpen && S.hp === 0, null, { timeout: 3000 });
      await page.waitForTimeout(500);
      await hold(page);
      const hl = await headLum(page);
      let checked = 0;
      for (const y of [0, 40, 80, 120, 160, 200, 240, 285, 330]) {
        await scrollTo(page, y);
        const g = await ringGeo(page);
        if (!g || g.op < 0.9) continue;
        // Ring (Box inkl. 1px Linie) liegt zwischen Kopfunterkante und sichtbarem Block
        ok(
          g.top >= g.head - 0.01 && g.bot <= g.vis + 0.01 + 4,
          `Ring außerhalb des Kopfs bei ${y}: ${JSON.stringify(g)}`
        );
        const px = await grab(page, { x: Math.max(0, g.cx - 30), y: Math.max(0, g.cy - 30), width: 60, height: 60 });
        const R = 17.2,
          c = { x: Math.max(0, g.cx - 30) + 30 - (g.cx - Math.max(0, g.cx - 30) - 30), y: 0 };
        const x0 = Math.max(0, g.cx - 30),
          y0 = Math.max(0, g.cy - 30);
        for (const [nm, dx, dy] of [
          ['oben', 0, -R],
          ['unten', 0, R],
          ['links', -R, 0],
          ['rechts', R, 0]
        ]) {
          let m = 0;
          for (let ex = -0.7; ex <= 0.7; ex += 0.35)
            for (let ey = -0.7; ey <= 0.7; ey += 0.35) m = Math.max(m, px.lum(g.cx + dx + ex, g.cy + dy + ey));
          ok(
            m > hl + 60,
            `Ring ${nm} bei ${y} beschnitten (Helligkeit ${m.toFixed(0)}, Kopf ${hl.toFixed(0)}, Geo ${JSON.stringify(g)})`
          );
        }
        checked++;
      }
      ok(checked >= 5, 'zu wenige Positionen geprüft: ' + checked);
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone'],
    null,
    { ...M, cdp: true, light: 'tag' } // feste Farben: nachmittags im Winter ändert „Automatisch“ die Helligkeit des Kopfs
  );

  test(
    'Kopf: Ring bleibt beim Ein- und Ausfahren per Titel-Tipp vollständig sichtbar',
    async ({ page }) => {
      await h.seed(page, days(40, 3, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()]));
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        window.__g = [];
        (function f() {
          const wk = document.getElementById('weekwrap'),
            sel = wk.querySelectorAll('.mpanel')[1].querySelector('.is-sel');
          if (sel) {
            const d = sel.querySelector('.dot'),
              r = d.getBoundingClientRect(),
              w = wk.getBoundingClientRect(),
              mw = document.getElementById('mwd').getBoundingClientRect(),
              p = S.hp == null ? 1 : S.hp;
            window.__g.push({
              top: r.top,
              bot: r.bottom,
              head: mw.bottom,
              vis: w.top + 48 + (wk.classList.contains('mopen') ? (S.hch || 240) * (1 - p) : 0),
              op: +getComputedStyle(sel).opacity * +getComputedStyle(d, '::before').opacity,
              p
            });
          }
          window.__r = requestAnimationFrame(f);
        })();
      });
      await page.evaluate(() => S.monthToggle());
      await page.waitForTimeout(900);
      await scrollTo(page, 60);
      await page.evaluate(() => S.monthToggle());
      await page.waitForTimeout(900);
      await page.evaluate(() => S.monthToggle());
      await page.waitForTimeout(900);
      const g = await page.evaluate(() => {
        cancelAnimationFrame(window.__r);
        return window.__g;
      });
      ok(g.length > 30, 'zu wenige Bilder: ' + g.length);
      const bad = g.filter((x) => x.op > 0.9 && (x.top < x.head - 0.5 || x.bot > x.vis + 4.5));
      ok(!bad.length, 'Ring beschnitten in ' + bad.length + ' Bildern, z. B. ' + JSON.stringify(bad[0]));
    },
    ['iPhone'],
    null,
    M
  );

  test(
    'Kopf: Jahreszahl wird beim Scrollen über Monats- und Jahresgrenzen nie beschnitten',
    async ({ page, errors }) => {
      await h.seed(page, days(110, 3, [2027, 3, 25]));
      await page.waitForTimeout(400);
      await hold(page);
      let seen = 0;
      for (let y = 300; y < 2600; y += 20) {
        await scrollTo(page, y);
        const r = await page.evaluate(() =>
          [...document.querySelectorAll('#homeTitle, #homeTitleNext')]
            .map((el) => {
              const yy = el.querySelector('.y');
              if (!yy || +getComputedStyle(el).opacity < 0.02) return null;
              const b = el.getBoundingClientRect(),
                k = b.width / (el.offsetWidth || 1),
                cp = (getComputedStyle(el).clipPath.match(/-?[\d.]+px/g) || []).map(parseFloat),
                yb = yy.getBoundingClientRect();
              return {
                y: yy.textContent,
                right: yb.right,
                left: yb.left,
                clipR: b.right - (cp[1] || 0) * k,
                clipL: b.left - (cp[3] || 0) * k,
                clipT: b.top - (cp[0] || 0) * k,
                top: yb.top
              };
            })
            .filter(Boolean)
        );
        for (const t of r) {
          seen++;
          ok(
            t.right + 4 <= t.clipR && t.left >= t.clipL,
            'Jahreszahl ' + t.y + ' beschnitten bei ' + y + ': ' + JSON.stringify(t)
          );
        }
      }
      ok(seen > 40, 'zu wenige Titel geprüft: ' + seen);
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone'],
    null,
    { ...M, cdp: true }
  );

  test(
    'Kopf: Liste hat 16px-Rundung oben, Kopf und Liste ohne Lücke und ohne durchscheinenden Text',
    async ({ page, errors }) => {
      // Lichtstufe fest (sonst hängt der Vergleich mit dem Kopfton von der Uhrzeit ab: Morgen/Abend haben den Verlauf --hg)
      await h.seed(page, days(60, 2, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()]));
      await page.waitForTimeout(400);
      await hideRail(page);
      await pin(page, 'tag');
      ok(
        await page.evaluate(() => {
          const c = getComputedStyle(document.getElementById('list'));
          return c.borderTopLeftRadius === '16px' && c.borderTopRightRadius === '16px';
        }),
        'Liste ohne 16px-Rundung'
      );
      const hl = await headLum(page);
      let n = 0;
      for (const y of [0, 100, 250, 290, 330, 400, 560, 800]) {
        await scrollTo(page, y);
        await page.waitForTimeout(150);
        const g = await page.evaluate(() => {
          const w = document.getElementById('weekwrap').getBoundingClientRect(),
            l = document.getElementById('list').getBoundingClientRect(),
            capped = document.getElementById('weekwrap').classList.contains('capped'),
            d = document.querySelectorAll('#weekwrap .mpanel')[1].querySelector('.is-sel .dot').getBoundingClientRect();
          return { bottom: w.top + 48, listTop: l.top, capped, dx: d.left + d.width / 2 };
        });
        if (!g.capped) continue;
        n++;
        const px = await grab(page, { x: 0, y: g.bottom - 8, width: 390, height: 16 });
        for (const dy of [-1])
          for (let x = 2; x < 388; x += 3)
            if (Math.abs(x - g.dx) > 8)
              ok(
                Math.abs(px.lum(x, g.bottom + dy) - hl) < 22,
                `Lücke/Durchscheinen über der Kante bei ${y}: x ${x}, dy ${dy}, Helligkeit ${px.lum(x, g.bottom + dy).toFixed(0)}`
              );
        for (const x of [1.5, 388.5])
          ok(
            Math.abs(px.lum(x, g.bottom + 2) - hl) < 22,
            `Außenecke 2px unter der Kopfkante nicht Kopffarbe bei ${y}: x ${x}, ${px.lum(x, g.bottom + 2).toFixed(0)}`
          );
        // hellste Stelle der Zeile: Textzeilen der Karten dürfen dort liegen
        {
          let m = 0;
          for (let x = 40; x < 350; x += 4) m = Math.max(m, px.lum(x, g.bottom + 6));
          ok(m > hl + 60, `Mitte unter der Kante nicht Papier/Karte bei ${y}`);
        }
      }
      ok(n >= 3, 'zu wenige gekappte Zustände: ' + n);
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone'],
    null,
    M
  );

  const dk = (off) => {
    const d = new Date();
    d.setDate(d.getDate() - off);
    return d.toLocaleDateString('sv-SE');
  };
  const fill = (n, skipToday) =>
    Array.from({ length: n }, (_, i) => ({
      id: 'k' + i,
      date: dk(i + (skipToday ? 1 : 0)),
      title: 'Tag ' + i,
      text: 'Text ' + i + ' lang genug für eine Karte am Deich und noch ein Stück mehr, damit zwei Zeilen entstehen',
      created: new Date(Date.now() - (i + (skipToday ? 1 : 0)) * 864e5).toISOString(),
      modified: new Date().toISOString()
    }));
  const plusOn = (page) => page.evaluate(() => +getComputedStyle(document.getElementById('headPlus')).opacity > 0.99);

  test(
    'Heute-Karte: da ohne heutigen Eintrag, weg mit; kein Plus-Kreis mehr',
    async ({ page, device }) => {
      await h.seed(page, fill(12, true));
      await page.waitForTimeout(400);
      if (device === 'iPhone') {
        ok((await page.locator('#list .todaycard').count()) === 1, 'Heute-Karte fehlt');
        ok(!(await page.locator('#list .todaycard[data-id]').count()), 'Karte hat data-id');
        ok(
          (await page.locator('#list .todaycard .tsg').innerText()).startsWith('Schön, dass du da bist'),
          'Text falsch'
        );
        ok((await page.locator('#list .todaycard .tss').innerText()).startsWith('Heute noch nichts'), 'Zeile 2 falsch');
      } else {
        // Mac (schreiben-6): weder Karte in der Liste noch Papierblatt im Kalender – das neue Blatt rechts ist die Einladung
        ok((await page.locator('#list .todaycard').count()) === 0, 'Mac: Heute-Karte noch in der Liste');
        ok(
          await page.evaluate(
            () =>
              !document.getElementById('todaySheet') &&
              !/Heute noch nichts geschrieben/.test(document.getElementById('home').textContent)
          ),
          'Mac (schreiben-6): Heute-Kasten im Kalender noch da'
        );
      }
      ok(!(await page.locator('#homePlus, .fabwrap, .homeplus').count()), 'alter Plus-Kreis noch da');
      await h.seed(page, fill(12, false));
      await page.waitForTimeout(700);
      ok((await page.locator('#list .todaycard').count()) === 0, 'Heute-Karte trotz heutigem Eintrag');
    },
    ['iPhone', 'Mac'],
    null,
    M
  );

  test(
    'Kopf-Plus: sichtbar nur wenn Karte aus dem Bild oder heute ein Eintrag da ist; öffnet neues Blatt',
    async ({ page }) => {
      await h.seed(page, fill(40, true));
      await page.waitForTimeout(500);
      ok(!(await plusOn(page)), 'Plus sichtbar, obwohl Karte im Bild');
      await scrollTo(page, 500);
      await page.waitForTimeout(450);
      ok(await plusOn(page), 'Plus fehlt, obwohl Karte aus dem Bild');
      await scrollTo(page, 0);
      await page.waitForTimeout(450);
      ok(!(await plusOn(page)), 'Plus bleibt sichtbar, Karte wieder im Bild');
      await scrollTo(page, 500);
      await page.waitForTimeout(450);
      await page.locator('#headPlus').tap();
      await page.waitForTimeout(700);
      ok(await page.evaluate(() => S.stack[S.stack.length - 1] === 'entry' && !S.cur.id), 'kein neues Blatt');
      await h.seed(page, fill(40, false));
      await page.waitForTimeout(500);
      await scrollTo(page, 500);
      await page.waitForTimeout(450);
      ok(await plusOn(page), 'Plus fehlt, obwohl heute ein Eintrag existiert');
      await scrollTo(page, 0);
      await page.waitForTimeout(450);
      ok(
        !(await plusOn(page)) && (await page.locator('#home .topbar .newbtn').isVisible()),
        'oben: Kopf-Plus müsste aus, Plus in der Leiste an sein'
      );
      await scrollTo(page, 500);
      await page.waitForTimeout(450);
      const r = await page.evaluate(() => {
        const p = document.getElementById('headPlus').getBoundingClientRect(),
          s = document.querySelector('.stickysearch').getBoundingClientRect(),
          t = document.querySelector('#homeTitle .y, #homeTitle').getBoundingClientRect();
        return [
          document.getElementById('headPlus').offsetWidth,
          document.getElementById('headPlus').offsetHeight,
          p.left >= s.right - 0.5 ? 'x' : p.right <= s.left + 0.5 ? 'ok' : 'x'
        ];
      });
      ok(r[0] === 44 && r[1] === 44 && r[2] === 'ok', 'Maße/Lage Plus: ' + r);
    },
    ['iPhone'],
    null,
    M
  );

  test(
    'Titel-Tipp bei gescrollter Liste scrollt nach oben; oben fährt er den Monat aus',
    async ({ page }) => {
      await h.seed(page, fill(40, true));
      await page.waitForTimeout(500);
      await scrollTo(page, 700);
      await page.waitForTimeout(300);
      await page.locator('#stickyTitle #homeTitle').tap();
      await page.waitForTimeout(1200);
      ok(
        await page.evaluate(() => document.getElementById('home').scrollTop <= 8),
        'nicht oben: ' + (await page.evaluate(() => document.getElementById('home').scrollTop))
      );
      ok(await page.evaluate(() => !S.mOpen), 'Monat ging beim ersten Tipp auf');
      await page.locator('#stickyTitle #homeTitle').tap();
      await page.waitForTimeout(900);
      ok(await page.evaluate(() => S.mOpen), 'Monat fuhr oben nicht aus');
    },
    ['iPhone'],
    null,
    M
  );

  test(
    'Wochenzeile: Tipp auf heute öffnet gleich (neues Blatt ohne Eintrag)',
    async ({ page }) => {
      await h.seed(page, fill(12, true));
      await page.waitForTimeout(500);
      await page.locator('#weektrack .mday.srow.is-now').first().tap();
      await page.waitForTimeout(800);
      ok(await page.evaluate(() => S.stack[S.stack.length - 1] === 'entry' && !S.cur.id), 'kein neues Blatt');
    },
    ['iPhone'],
    null,
    M
  );

  test(
    'Kopf: Ecken unter dem Kopf tragen denselben Verlauf wie das Stück darüber (Morgen, Abend)',
    async ({ page, errors }) => {
      await h.seed(page, days(60, 2, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()]));
      await page.waitForTimeout(400);
      await hideRail(page);
      let n = 0;
      for (const stage of ['tag', 'daemmerung']) {
        await pin(page, stage);
        for (const y of [250, 400, 800]) {
          await scrollTo(page, y);
          await page.waitForTimeout(150);
          const g = await page.evaluate(() => {
            const w = document.getElementById('weekwrap');
            return { bottom: w.getBoundingClientRect().top + 48, capped: w.classList.contains('capped') };
          });
          if (!g.capped) continue;
          n++;
          const px = await grab(page, { x: 0, y: g.bottom - 8, width: 390, height: 16 });
          for (const x of [1.5, 388.5]) {
            const a = px.lum(x, g.bottom - 2),
              b = px.lum(x, g.bottom + 2);
            ok(
              Math.abs(a - b) < 9,
              `${stage} bei ${y}: flache Kante an der Ecke x ${x}: darüber ${a.toFixed(0)}, Ecke ${b.toFixed(0)}`
            );
          }
        }
      }
      ok(n >= 4, 'zu wenige gekappte Zustände: ' + n);
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone'],
    null,
    M
  );
  // feinschliff-7 (04.12.2026): Kalender ohne Korn, glatt mit Tiefe; Pfeile frei, „Heute“ links daneben
  test('Kopf: kein Filmkorn mehr – keine Regel und keine Anfrage für grain.png', async ({ page }) => {
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      let rules = 0;
      const walk = (L) => {
        for (const x of L) {
          if (/grain\.png/.test(x.cssText)) rules++;
          if (x.cssRules) walk(x.cssRules);
        }
      };
      for (const sh of document.styleSheets) {
        try {
          walk(sh.cssRules);
        } catch (e) {}
      }
      return { rules, req: performance.getEntriesByType('resource').filter((e) => /grain/.test(e.name)).length };
    });
    ok(!r.rules && !r.req, 'grain.png noch da: ' + JSON.stringify(r));
  });

  test(
    'Kopf: Tiefe ist über die Stück-Grenzen stetig – beim Scrollen und beim Monat-Ausfahren (iPhone)',
    async ({ page, errors }) => {
      await h.seed(page, days(60, 2, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()]));
      await page.waitForTimeout(400);
      await hideRail(page);
      // nur die Flächen vergleichen
      await page.addStyleTag({
        content: '#home .title,#home .titlenext,.yline,.mwd .wdk,.mwd span,.topbar{visibility:hidden!important}'
      });
      const seams = async (tag) => {
        const b = await page.evaluate(() =>
          ['#home > .hero', '#stickyTitle', '#yLineW', '#mwd', '#weekwrap']
            .map((s) => document.querySelector(s).getBoundingClientRect())
            .map((r) => [r.top, r.bottom])
        );
        const ys = [];
        for (let i = 0; i < b.length - 1; i++) {
          const y = b[i][1];
          if (Math.abs(y - b[i + 1][0]) < 0.6 && y > 3 && y < 300) ys.push(y);
        }
        let n = 0;
        for (const y of ys) {
          const px = await grab(page, { x: 0, y: Math.floor(y) - 3, width: 390, height: 7 });
          for (const x of [2, 60, 120, 380]) {
            const a = px.lum(x, y - 1.4),
              c = px.lum(x, y + 1.4);
            n++;
            ok(Math.abs(a - c) <= 1.5, `${tag}: Naht bei y ${y.toFixed(1)}, x ${x}: ${a.toFixed(1)} → ${c.toFixed(1)}`);
          }
        }
        return n;
      };
      let n = await seams('Ruhe');
      for (const y of [40, 90, 160]) {
        await scrollTo(page, y);
        n += await seams('Scroll ' + y);
      }
      await scrollTo(page, 0);
      await page.waitForTimeout(200);
      await page.evaluate(() => S.monthToggle());
      for (const t of [120, 260]) {
        await page.waitForTimeout(t === 120 ? 120 : 140);
        n += await seams('Monat ausfahren ' + t);
      }
      await page.waitForTimeout(700);
      n += await seams('Monat offen');
      ok(n >= 40, 'zu wenige Messungen: ' + n);
      ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
    },
    ['iPhone'],
    null,
    M
  );

  const arrows = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('#sidecal .scpill .scp-a')].map((b) => {
        const r = b.getBoundingClientRect();
        return [r.left, r.top, r.width, r.height];
      })
    );
  test(
    'Kalender (Mac): Pfeile frei, ohne Kasten; stehen vor und nach „Heute“ an derselben Stelle; „Heute“ links daneben mit Kupferpunkt',
    async ({ page }) => {
      await page.waitForTimeout(600);
      const st = await page.evaluate(() => {
        const p = document.querySelector('#sidecal .scpill'),
          c = getComputedStyle(p),
          a = getComputedStyle(p.querySelector('.scp-a')),
          b = getComputedStyle(p, '::before');
        return {
          bg: c.backgroundColor,
          sh: c.boxShadow,
          ov: c.overflow,
          cp: c.clipPath,
          abg: a.backgroundColor,
          ash: a.boxShadow,
          before: b.content,
          on: document.getElementById('scTodayBtn').classList.contains('on')
        };
      });
      ok(
        st.bg === 'rgba(0, 0, 0, 0)' &&
          st.sh === 'none' &&
          st.ov === 'visible' &&
          st.cp === 'none' &&
          st.abg === 'rgba(0, 0, 0, 0)' &&
          st.ash === 'none' &&
          (st.before === 'none' || st.before === 'normal') &&
          !st.on,
        'Kasten noch da: ' + JSON.stringify(st)
      );
      const a0 = await arrows(page);
      await page.locator('[data-act=sideshift][data-dir="-1"]').click();
      await page.waitForTimeout(80);
      const a1 = await arrows(page);
      await page.waitForTimeout(900);
      const a2 = await arrows(page);
      const h = await page.evaluate(() => {
        const t = document.getElementById('scTodayBtn'),
          r = t.getBoundingClientRect(),
          s = t.querySelector('span').getBoundingClientRect(),
          d = getComputedStyle(t, '::after'),
          c = getComputedStyle(t),
          l = document.querySelector('#sidecal .scp-a').getBoundingClientRect();
        return {
          on: t.classList.contains('on'),
          op: +c.opacity,
          ff: c.fontFamily,
          fs: c.fontSize,
          it: c.fontStyle,
          gap: Math.round((l.left - s.right) * 10) / 10,
          dot: d.backgroundColor,
          dw: d.width,
          dl: parseFloat(d.left) + parseFloat(d.marginLeft) + r.left + 1.75 - (s.left + s.width / 2),
          aria: t.getAttribute('aria-label'),
          tab: t.tabIndex
        };
      });
      const same = (A, B) => A.every((r, i) => r.every((v, j) => Math.abs(v - B[i][j]) <= 0.5));
      ok(same(a0, a1) && same(a0, a2), 'Pfeile bewegen sich: ' + JSON.stringify([a0, a1, a2]));
      ok(
        h.on &&
          h.op === 1 &&
          /Instrument Serif/.test(h.ff) &&
          h.fs === '17px' &&
          h.it === 'italic' &&
          Math.abs(h.gap - 12) <= 1 &&
          h.dot === 'rgb(194, 122, 82)' &&
          h.dw === '3.5px' &&
          Math.abs(h.dl) <= 1 &&
          h.aria === 'Zurück zu heute' &&
          h.tab === 0,
        'Heute: ' + JSON.stringify(h)
      );
      await page.locator('#scTodayBtn').click();
      await page.waitForTimeout(80);
      ok(same(a0, await arrows(page)), 'Pfeile bewegen sich beim Klick auf Heute');
      await page.waitForTimeout(1500);
      ok(
        same(a0, await arrows(page)) &&
          !(await page.evaluate(() => document.getElementById('scTodayBtn').classList.contains('on'))),
        'nach Heute: Pfeile verschoben oder Heute bleibt'
      );
    },
    ['Mac'],
    null,
    M
  );

  test(
    'Kalender (Mac, 960 px): „Heute“ überdeckt die Zählung nie (vergangen, Zukunft, Monat, Jahr)',
    async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 800 });
      await page.waitForTimeout(500);
      await h.seed(page, days(20, 1, [new Date().getFullYear(), new Date().getMonth(), new Date().getDate()]));
      await page.waitForTimeout(300);
      const check = async (tag) => {
        await page.waitForTimeout(950);
        const r = await page.evaluate(() => {
          const t = document.getElementById('scTodayBtn').querySelector('span').getBoundingClientRect(),
            on = document.getElementById('scTodayBtn').classList.contains('on');
          const parts = [...document.querySelectorAll('#scStat > *')]
            .map((e) => e.getBoundingClientRect())
            .filter((q) => q.width > 0);
          const ys = document.querySelector('#sidecal .yseg'),
            yr = ys && ys.offsetParent ? ys.getBoundingClientRect() : null;
          return {
            on,
            hit: parts.some((q) => q.right > t.left - 2 && q.left < t.right),
            yhit: !!(
              yr &&
              yr.width &&
              yr.right > t.left - 2 &&
              yr.left < t.right &&
              yr.bottom > t.top &&
              yr.top < t.bottom
            ),
            t: [t.left, t.right],
            parts: parts.map((q) => [q.left, q.right])
          };
        });
        ok(r.on, tag + ': Heute nicht sichtbar');
        ok(!r.hit && !r.yhit, tag + ': Heute überdeckt die Zählung: ' + JSON.stringify(r));
      };
      await page.locator('[data-act=sideshift][data-dir="-1"]').click();
      await check('Woche zurück');
      for (let i = 0; i < 3; i++) {
        await page.locator('[data-act=sideshift][data-dir="1"]').click();
        await page.waitForTimeout(700);
      }
      await check('Woche in 2 Wochen');
      await page.locator('#scMonth').click();
      await page.waitForTimeout(900);
      // zwei Wochen weiter kann schon der nächste Monat sein (ab etwa dem 18.) – erst zurück zu heute, dann einen Monat zurück
      await page.evaluate(() => sideToday());
      await page.waitForTimeout(1200);
      await page.locator('[data-act=sideshift][data-dir="-1"]').click();
      await check('Monat zurück');
      await page.locator('#scYear').click();
      await page.waitForTimeout(1200);
      await page.locator('[data-act=sideshift][data-dir="-1"]').click();
      await check('Jahr zurück');
    },
    ['Mac'],
    null,
    M
  );
};
