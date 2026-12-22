// G · Verlässlichkeit im Alltag: Abgleich-Zeichen, Speichern unsichtbar, Offline-Hinweis, 4-Uhr-Grenze,
// Rückgängig, Schreibmarke am Ende, Drücken gibt nach
export default (test, h) => {
  const { ok, newEntryViaUI, typeEntry, waitSaved, dbAll, seed, openNew } = h;
  const tap = (device, l) => (device === 'iPhone' ? l.tap() : l.click());
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };
  const dotOn = (page) =>
    page.evaluate(
      () =>
        document.getElementById('syncDot').classList.contains('on') &&
        +getComputedStyle(document.getElementById('syncDot')).opacity > 0.5
    );
  const openSettings = async (page) => {
    await page.locator('#home .setbtn').dispatchEvent('click');
    await page.waitForFunction(() => S.stack[S.stack.length - 1] === 'settings', null, { timeout: 3000 });
    await page.waitForTimeout(900);
  };

  test('Alltag: Abgleich ohne Fehler zeigt kein Zeichen, ohne Einrichtung nie', async ({ page }) => {
    await page.evaluate(() => {
      Sync.meta.err = { kind: '401' };
      Sync.meta.last = new Date(Date.now() - 3 * 864e5).toISOString();
      syncHint();
    });
    ok(!(await dotOn(page)), 'Zeichen ohne eingerichteten Abgleich');
    ok(await page.evaluate(() => document.getElementById('syncWarn').hidden), 'Hinweis ohne Abgleich sichtbar');
  });

  for (const [kind, expect] of [
    ['401', /abgelaufen/],
    ['403', /Contents/],
    ['404', /nicht gefunden/],
    ['offline', /kein Netz/i],
    ['old', /nicht abgeglichen/]
  ]) {
    test(
      'Alltag: Abgleich-Zeichen und Satz bei ' + kind,
      async ({ page, device }) => {
        await page.waitForFunction(() => Sync.meta.last, null, { timeout: 8000 });
        ok(!(await dotOn(page)), 'Zeichen trotz erfolgreichem Abgleich');
        await page.evaluate(
          ([kind]) => {
            Sync.meta.err = kind === 'old' ? null : { kind, at: new Date().toISOString() };
            Sync.meta.last = new Date(Date.now() - (kind === 'old' ? 30 : 5) * 36e5).toISOString(); // „old“: 30 h her
            Sync.saveMeta();
            syncHint();
          },
          [kind]
        );
        await page.waitForTimeout(400);
        ok(await dotOn(page), 'Zeichen fehlt');
        await openSettings(page);
        const r = await page.evaluate(() => {
          const w = document.getElementById('syncWarn'),
            b = w.getBoundingClientRect();
          return { hidden: w.hidden, text: w.textContent, top: b.top, bottom: b.bottom, vh: innerHeight };
        });
        ok(!r.hidden && expect.test(r.text), 'Satz falsch: ' + r.text);
        ok(r.top >= 0 && r.bottom <= r.vh, 'Satz nicht im Bild: ' + JSON.stringify(r));
      },
      ['iPhone', 'Mac'],
      null,
      { sync: true }
    );
  }

  test(
    'Alltag: echter Fehler 401 setzt Zeichen, Erfolg nimmt es zurück',
    async ({ page }) => {
      await page.waitForFunction(() => Sync.meta.last, null, { timeout: 8000 });
      await page.evaluate(() => {
        window.__api = Sync.api;
        Sync.api = () => Promise.reject(Object.assign(new Error('GitHub 401'), { status: 401 }));
        Sync.meta.head = null;
      });
      await page.evaluate(() => Sync.run());
      ok(await page.evaluate(() => Sync.meta.err && Sync.meta.err.kind === '401'), 'Fehlerart nicht gemerkt');
      await page.waitForTimeout(700);
      ok(await dotOn(page), 'Zeichen nach 401 fehlt');
      await page.evaluate(() => {
        Sync.api = () => Promise.reject(new TypeError('Failed to fetch'));
      });
      await page.evaluate(() => Sync.run());
      ok(
        await page.evaluate(() => Sync.meta.err.kind === 'offline' && /kein Netz/i.test(Sync.health().text)),
        'Offline nicht erkannt'
      );
      ok(await dotOn(page), 'Zeichen nach Netzfehler fehlt');
      await page.evaluate(() => {
        Sync.api = window.__api;
      });
      await page.evaluate(() => Sync.run());
      ok(await page.evaluate(() => !Sync.meta.err), 'Fehler nach Erfolg nicht gelöscht');
      await page.waitForTimeout(400);
      ok(!(await dotOn(page)), 'Zeichen nach Erfolg noch da');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Alltag: Speichern und Abgleich bleiben unsichtbar (kein Punkt, kein „Gesichert“)',
    async ({ page, device, mock }) => {
      await newEntryViaUI(page, device);
      await typeEntry(page);
      const [e] = await waitSaved(page);
      const seen = await page.evaluate(
        () =>
          new Promise((res) => {
            let max = 0;
            const t0 = performance.now();
            (function f() {
              max = Math.max(max, +getComputedStyle(document.getElementById('saveDot')).opacity);
              if (performance.now() - t0 < 4000) requestAnimationFrame(f);
              else res(max);
            })();
          })
      );
      ok(seen === 0, 'Speicherpunkt war sichtbar (Deckkraft ' + seen + ')');
      ok(mock.files().get('entries/' + e.id + '.json'), 'nicht hochgeladen');
      ok(await page.evaluate(() => !document.getElementById('savedTxt')), '„Gesichert“-Feld gibt es noch');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );
  test(
    'Alltag: offline – ruhiger Hinweis, dass später abgeglichen wird',
    async ({ page }) => {
      await page.waitForTimeout(300);
      await page.context().setOffline(true);
      await page.waitForTimeout(400);
      ok(
        /sobald wieder eine Verbindung besteht/.test(
          await page.evaluate(() => document.getElementById('toast').textContent)
        ),
        'kein Offline-Hinweis'
      );
      await page.context().setOffline(false);
      await page.waitForTimeout(400);
      ok(
        /Wieder online/.test(await page.evaluate(() => document.getElementById('toast').textContent)),
        'kein Hinweis beim Zurückkommen'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test('Alltag: Tagesgrenze 4 Uhr', async ({ page, device }) => {
    await page.clock.setFixedTime(new Date('2026-11-29T02:30:00+01:00'));
    ok(await page.evaluate(() => keyOf(today()) === '2026-11-28'), 'today() um 2:30 nicht der Vortag');
    await page.evaluate(() => {
      // der Test springt mit der Uhr: gezeigten Monat mitnehmen (sonst nur im November grün)
      S.hm = { y: 2026, m: 10, sel: '2026-11-28' };
      S.homeDirty = true;
      renderHome();
      renderWeek();
      if (isDesktop()) renderSide();
    });
    ok(
      await page.evaluate(() => {
        const n = [...document.querySelectorAll('.is-now[data-key]')].map((x) => x.dataset.key);
        return n.length > 0 && n.every((k) => k === '2026-11-28');
      }),
      'Kalender-Heute nicht am 28.'
    );
    // das beim Start geöffnete Blatt trägt noch die echte Zeit
    if (device === 'Mac')
      await page.evaluate(() => {
        openEntry(draftFor(keyOf(today())));
        focusEnd(document.getElementById('eBody'));
      });
    else await openNew(page, device);
    await page.waitForTimeout(300);
    if (!(await page.evaluate(() => document.activeElement === document.getElementById('eBody'))))
      await page.locator('#eBody').tap();
    await typeEntry(page);
    const [e] = await waitSaved(page);
    ok(e.date === '2026-11-28', 'date ' + e.date);
    ok(new Date(e.created).getHours() === 2 && e.created.startsWith('2026-11-29'), 'created nicht echt: ' + e.created);
    ok(
      await page.evaluate(
        () =>
          document.getElementById('eDn').textContent === '28' &&
          /02:30/.test(document.getElementById('eDtm').textContent)
      ),
      'Blatt zeigt Tag/Uhrzeit falsch'
    );
    await page.clock.setFixedTime(new Date('2026-11-29T04:01:00+01:00'));
    ok(await page.evaluate(() => keyOf(today()) === '2026-11-29'), 'today() um 4:01 nicht der 29.');
    await page.evaluate(() => {
      S.homeDirty = true;
      renderHome();
      renderWeek();
      if (isDesktop()) renderSide();
    });
    ok(
      await page.evaluate(() =>
        [...document.querySelectorAll('.is-now[data-key]')].every((k) => k.dataset.key === '2026-11-29')
      ),
      'Kalender-Heute nach 4 Uhr nicht am 29.'
    );
    ok(
      await page.evaluate(() => {
        const d = draftFor(keyOf(today()));
        return d.date === '2026-11-29';
      }),
      'neuer Eintrag nach 4 Uhr nicht am 29.'
    );
  });

  test(
    'Alltag: Löschen · Rückgängig stellt wieder her, Abgleich lädt hoch',
    async ({ page, device, mock }) => {
      await seed(page, [{ id: 'eundo1', date: day(1), title: 'Bleibt', text: 'x' }]);
      await page.evaluate(() => {
        const e = S.entries.find((x) => x.id === 'eundo1');
        e._dirty = true;
        return Sync.run();
      });
      await page.waitForFunction(() => !S.entries.find((x) => x.id === 'eundo1')._dirty, null, { timeout: 8000 });
      await page.evaluate(() => askDelete('eundo1'));
      const del = page.locator('#confirm [data-act=confirmdel]');
      await del.waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await tap(device, del);
      await page.waitForFunction(
        () =>
          S.trash.some((e) => e.id === 'eundo1') &&
          /Gelöscht · Rückgängig/.test(document.getElementById('toast').textContent),
        null,
        { timeout: 6000 }
      );
      ok(
        await page.evaluate(() => document.getElementById('toast').classList.contains('show')),
        'Hinweis nicht sichtbar'
      );
      await tap(device, page.locator('#toast .toastbtn'));
      await page.waitForFunction(
        () =>
          S.entries.some((e) => e.id === 'eundo1' && !e.deleted) &&
          !!document.querySelector('#list .row[data-id="eundo1"]'),
        null,
        { timeout: 4000 }
      );
      ok(!(await dbAll(page)).find((e) => e.id === 'eundo1').deleted, 'Löschmarke noch in IndexedDB');
      ok(await page.evaluate(() => !Sync.meta.deletes.includes('eundo1')), 'Löschung noch vorgemerkt');
      const t = Date.now();
      let f;
      while (Date.now() - t < 9000) {
        await page.evaluate(() => Sync.run());
        f = mock.files().get('entries/eundo1.json');
        if (f && !JSON.parse(f).deleted) break;
        await page.waitForTimeout(300);
      }
      ok(f && !JSON.parse(f).deleted, 'remote gelöscht oder noch mit Löschmarke');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true, core: true }
  );

  test('Alltag: Hinweis „Gelöscht“ verschwindet nach 5 s', async ({ page }) => {
    await seed(page, [{ id: 'eundo2', date: day(1), title: 'Weg', text: 'x' }]);
    await page.evaluate(() => deleteEntry('eundo2'));
    await page.waitForFunction(
      () =>
        /Gelöscht/.test(document.getElementById('toast').textContent) &&
        document.getElementById('toast').classList.contains('show'),
      null,
      { timeout: 4000 }
    );
    await page.waitForTimeout(4400);
    ok(await page.evaluate(() => document.getElementById('toast').classList.contains('show')), 'nach 4,4 s schon weg');
    await page.waitForTimeout(1200);
    ok(await page.evaluate(() => !document.getElementById('toast').classList.contains('show')), 'nach 5,6 s noch da');
  });

  test('Alltag: Wiederöffnen setzt die Schreibmarke ans Textende', async ({ page, device }) => {
    await seed(page, [
      { id: 'ecar1', date: day(1), title: 'Titelzeile', text: 'Erste Zeile\nZweite Zeile\nDritte Zeile am Ende' }
    ]);
    await page.waitForSelector('#list .row[data-id="ecar1"]');
    const atEnd = () =>
      page.evaluate(() => {
        const b = document.getElementById('eBody'),
          s = getSelection();
        if (document.activeElement !== b || !s.rangeCount || !s.isCollapsed) return 'kein Fokus/Auswahl';
        const r = document.createRange();
        r.selectNodeContents(b);
        r.setStart(s.anchorNode, s.anchorOffset);
        return r.toString() === '' ? 'ende' : 'mitten: ' + JSON.stringify(r.toString());
      });
    if (device === 'Mac') {
      await page.locator('#list .row[data-id="ecar1"]').click();
      await page.waitForFunction(() => S.cur && S.cur.id === 'ecar1', null, { timeout: 4000 });
      await page.waitForTimeout(900);
      ok((await atEnd()) === 'ende', 'Mac: ' + (await atEnd()));
    } else {
      await page.locator('#list .row[data-id="ecar1"]').tap();
      await page.waitForFunction(
        () => S.cur && S.cur.id === 'ecar1' && S.stack[S.stack.length - 1] === 'entry' && !SF.running,
        null,
        { timeout: 4000 }
      );
      await page.waitForTimeout(900);
      ok(
        await page.evaluate(() => document.activeElement !== document.getElementById('eBody')),
        'iPhone: Fokus ohne Antippen'
      );
    }
    // Fokus ohne Zeigen, Auswahl am Anfang: Marke geht ans Ende, die Bildlaufstelle bleibt
    const st0 = await page.evaluate(() => document.getElementById('entry').scrollTop);
    await page.evaluate(() => {
      const b = document.getElementById('eBody');
      b.blur();
      const r = document.createRange();
      r.setStart(b.firstChild, 0);
      r.collapse(true);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      b.focus({ preventScroll: true });
    });
    await page.waitForTimeout(100);
    ok((await atEnd()) === 'ende', 'Fokus: ' + (await atEnd()));
    ok((await page.evaluate(() => document.getElementById('entry').scrollTop)) === st0, 'Bildlaufstelle gesprungen');
    // iPhone: unter den Text tippen
    if (device === 'iPhone') {
      await page.evaluate(() => {
        document.activeElement.blur();
      });
      const y = await page.evaluate(() => {
        const b = document.getElementById('eBody').getBoundingClientRect();
        return b.bottom + 30;
      });
      await page.touchscreen.tap(200, Math.min(y, 800));
      await page.waitForTimeout(300);
      ok((await atEnd()) === 'ende', 'iPhone unter den Text getippt: ' + (await atEnd()));
    }
  });

  test(
    'Alltag: Drücken gibt nach (Karte .98, Tag .92 nur iPhone, Symbol .92, Knopf .96)',
    async ({ page, device }) => {
      await seed(page, [{ id: 'epress1', date: day(1), title: 'Drücken', text: 'x' }]);
      await page.waitForSelector('#list .row[data-id="epress1"]');
      await page.waitForTimeout(500);
      const cdp = device === 'iPhone' ? await page.context().newCDPSession(page) : null;
      const down = async (x, y) => {
        if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        else {
          await page.mouse.move(x, y);
          await page.mouse.down();
        }
      };
      const up = async () => {
        if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
        else {
          await page.mouse.move(2, 2);
          await page.mouse.up();
        }
      };
      const probe = async (sel, want, pick, wait = 300) => {
        const c = await page.evaluate(
          ([sel, pick]) => {
            const L = [...document.querySelectorAll(sel)].filter((e) => {
              const r = e.getBoundingClientRect();
              return (
                r.width > 4 &&
                r.x >= 0 &&
                r.right <= innerWidth &&
                r.y >= 0 &&
                r.bottom <= innerHeight &&
                getComputedStyle(e).visibility !== 'hidden'
              );
            });
            for (const c of L) {
              const r = c.getBoundingClientRect(),
                x = r.x + r.width / 2,
                y = r.y + r.height / 2,
                t = document.elementFromPoint(x, y),
                e = t && (t.matches(sel) ? t : t.closest(sel));
              if (e) {
                e.dataset.pt = '1';
                return { x, y };
              }
            }
            return null;
          },
          [sel, pick]
        );
        ok(c, 'nichts gefunden: ' + sel);
        await down(c.x, c.y);
        await page.waitForTimeout(wait);
        const s = await page.evaluate(() => +getComputedStyle(document.querySelector('[data-pt]')).scale);
        await up();
        await page.waitForTimeout(300);
        const s2 = await page.evaluate(() => {
          const e = document.querySelector('[data-pt]');
          const v = getComputedStyle(e).scale;
          e.removeAttribute('data-pt');
          return v === 'none' ? 1 : +v;
        });
        ok(Math.abs(s - want) < 0.005, sel + ': gedrückt ' + s + ' statt ' + want);
        ok(s2 === 1, sel + ': kehrt nicht zurück (' + s2 + ')');
      };
      // iPhone: gedrückt halten gibt bis .96 nach
      await probe(
        '#list .row[data-id="epress1"]',
        device === 'iPhone' ? 0.96 : 0.98,
        null,
        device === 'iPhone' ? 380 : 300
      );
      // Mac: Tage geben bewusst nicht nach (Safari zeichnete sonst den Ring erst beim zweiten Klick)
      if (device === 'iPhone') await probe('#home .mday .dot, #home .wday .dot', 0.92);
      await probe('#home .setbtn', 0.92);
      await probe(device === 'iPhone' ? '#home .searchbtn' : '#home .sctabs .tab', device === 'iPhone' ? 0.92 : 0.96);
    },
    ['iPhone', 'Mac'],
    null,
    { cdp: ['iPhone'], core: false }
  );
};
