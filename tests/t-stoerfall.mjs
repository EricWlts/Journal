// H · Störfälle: je ein ruhiger Satz + Knopf; nichts geht verloren
export default (test, h) => {
  const { ok, seed, dbAll, newEntryViaUI, waitSaved } = h;
  const tap = (device, l) => (device === 'iPhone' ? l.tap() : l.click());
  const openSettings = async (page, device) => {
    await tap(device, page.locator('#home .setbtn'));
    await page.waitForSelector('#settings.is-top, #settings:not(.is-off)');
    await page.waitForTimeout(700);
  };

  test(
    'Störfall: kein Netz – Satz und „Erneut versuchen“',
    async ({ page, device, ctx }) => {
      await page.waitForFunction(() => Sync.meta.last, null, { timeout: 8000 });
      await seed(page, [{ id: 'v1', date: '2026-03-01', title: 'Vorhanden' }]);
      await ctx.setOffline(true);
      await page.evaluate(() => {
        window.dispatchEvent(new Event('offline'));
      });
      await page.evaluate(() => Sync.run(true)).catch(() => {});
      await openSettings(page, device);
      const w = page.locator('#syncWarn');
      await w.waitFor({ state: 'visible' });
      ok(/Gerade kein Netz\. Deine Einträge sind sicher auf diesem Gerät\./.test(await w.textContent()), 'Satz fehlt');
      const btn = w.locator('[data-act=syncretry]');
      ok(await btn.isVisible(), 'Knopf fehlt');
      await page.evaluate(() => {
        window.__runs = 0;
        const o = Sync.run.bind(Sync);
        Sync.run = (v) => {
          window.__runs += v ? 1 : 0;
          return o(v);
        };
      });
      await tap(device, btn);
      await page.waitForFunction(() => window.__runs >= 1, null, { timeout: 3000 });
      ok(await w.isVisible(), 'Satz verschwindet, obwohl noch kein Netz');
      await ctx.setOffline(false);
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await page.evaluate(() => Sync.run(true));
      await page.waitForFunction(() => document.getElementById('syncWarn').hidden, null, { timeout: 6000 });
      ok(
        (await dbAll(page)).some((e) => e.id === 'v1' && e.title === 'Vorhanden'),
        'Eintrag verändert'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Störfall: fetch-Fehler (TypeError) zeigt denselben Satz',
    async ({ page, device }) => {
      await page.waitForFunction(() => Sync.meta.last, null, { timeout: 8000 });
      await page.evaluate(() => {
        Sync.api = () => Promise.reject(new TypeError('Failed to fetch'));
        Sync.meta.head = null;
      });
      await page.evaluate(() => Sync.run(true));
      await openSettings(page, device);
      ok(/Gerade kein Netz/.test(await page.locator('#syncWarn').textContent()), 'Satz fehlt');
      ok(await page.locator('#syncWarn [data-act=syncretry]').isVisible(), 'Knopf fehlt');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Störfall: abgelaufener Schlüssel (401) – „Schlüssel ersetzen“ fokussiert das Feld, leert nichts',
    async ({ page, device }) => {
      await page.waitForFunction(() => Sync.meta.last, null, { timeout: 8000 });
      await page.evaluate(() => {
        Sync.api = () => Promise.reject(Object.assign(new Error('GitHub 401'), { status: 401 }));
        Sync.meta.head = null;
      });
      await page.evaluate(() => Sync.run(true));
      await openSettings(page, device);
      const w = page.locator('#syncWarn');
      ok(
        /Der Zugangsschlüssel ist abgelaufen\. Erstelle auf GitHub einen neuen und füge ihn hier ein\./.test(
          await w.textContent()
        ),
        'Satz fehlt'
      );
      await page.evaluate(() => {
        document.getElementById('syncToken').value = 'halb-getippt';
      });
      await tap(device, w.locator('[data-act=keyreplace]'));
      await page.waitForFunction(() => document.activeElement === document.getElementById('syncToken'), null, {
        timeout: 2000
      });
      ok(
        await page.evaluate(() => document.getElementById('syncToken').value === 'halb-getippt'),
        'Feld wurde geleert'
      );
      ok(await page.evaluate(() => Sync.cfg.token === 'test-dummy'), 'Schlüssel verändert');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test('Störfall: voller Speicher – Satz im Blatt, Text bleibt, Kopieren, Entwurf', async ({ page, device, ctx }) => {
    await seed(page, [{ id: 'v1', date: '2026-03-01', title: 'Vorhanden', text: 'bleibt' }]);
    await newEntryViaUI(page, device);
    await page.evaluate(() => {
      const o = DB.put.bind(DB);
      window.__full = true;
      DB.put = (s, v) =>
        window.__full && s === 'entries' ? Promise.reject(new DOMException('voll', 'QuotaExceededError')) : o(s, v);
    });
    await page.keyboard.type('Wichtiger Gedanke');
    const box = page.locator('#eTrouble');
    await box.waitFor({ state: 'visible', timeout: 5000 });
    ok(/Der Speicher dieses Geräts ist voll\. Dein Text ist noch hier/.test(await box.textContent()), 'Satz fehlt');
    ok(
      (await box.locator('[data-act=copytext]').isVisible()) && (await box.locator('[data-act=backup]').isVisible()),
      'Knöpfe fehlen'
    );
    ok(
      await page.evaluate(
        () =>
          S.cur.title === 'Wichtiger Gedanke' && /Wichtiger Gedanke/.test(document.getElementById('eBody').textContent)
      ),
      'Text weg'
    );
    const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('journal.draft') || 'null'));
    ok(draft && draft.title === 'Wichtiger Gedanke', 'Entwurf fehlt');
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.evaluate(() => {
      window.__copied = null;
      try {
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: (t) => {
              window.__copied = t;
              return Promise.resolve();
            }
          },
          configurable: true
        });
      } catch (e) {}
    });
    await page.evaluate(() => document.querySelector('#eTrouble [data-act=copytext]').click());
    await page.waitForFunction(() => window.__copied === 'Wichtiger Gedanke', null, { timeout: 2000 });
    // Blatt schließen: nichts wird verworfen
    await page.evaluate(() => {
      saveCur(true);
      if (!isDesktop()) back();
    });
    await page.waitForTimeout(1200);
    ok(
      await page.evaluate(() => S.entries.some((e) => e.title === 'Wichtiger Gedanke' && !e.deleted)),
      'Eintrag nach Schließen weg'
    );
    ok(await page.evaluate(() => !!localStorage.getItem('journal.draft')), 'Entwurf nach Schließen weg');
    ok(!(await dbAll(page)).some((e) => e.title === 'Wichtiger Gedanke'), 'unerwartet in DB');
    const v = (await dbAll(page)).find((e) => e.id === 'v1');
    ok(v && v.text === 'bleibt', 'vorhandener Eintrag verändert');
    // Speicher wieder frei: nächster Speicherversuch klappt, Entwurf und Satz verschwinden
    await page.evaluate(() => {
      window.__full = false;
      const e = S.entries.find((x) => x.title === 'Wichtiger Gedanke');
      openEntry(e);
      return saveCur();
    });
    const t = Date.now();
    let saved = false;
    while (Date.now() - t < 4000 && !saved) {
      saved = (await dbAll(page)).some((e) => e.title === 'Wichtiger Gedanke');
      await page.waitForTimeout(150);
    }
    ok(saved, 'nach Freigabe nicht gespeichert');
    ok(
      await page.evaluate(() => !localStorage.getItem('journal.draft') && document.getElementById('eTrouble').hidden),
      'Entwurf/Satz bleibt'
    );
  });

  test('Störfall: leere Suche – „Suche leeren“ leert erst auf Knopfdruck', async ({ page, device }) => {
    await seed(page, [{ id: 's1', date: '2026-03-01', title: 'Spaziergang' }]);
    if (device === 'iPhone') await page.locator('#home .searchbtn').tap();
    else await page.keyboard.press('Control+f');
    await page.waitForFunction(() => document.activeElement === document.getElementById('dq'), null, { timeout: 4000 });
    await page.keyboard.type('Zzzxq');
    const b = page.locator('#list [data-act=clearq]');
    await b.waitFor({ state: 'visible', timeout: 4000 });
    ok(/Dazu steht hier noch nichts\./.test(await page.locator('#list .trouble').textContent()), 'Satz fehlt');
    ok(await page.evaluate(() => document.getElementById('dq').value === 'Zzzxq'), 'Suchtext zu früh weg');
    await tap(device, b);
    await page.waitForFunction(() => document.getElementById('dq').value === '' && S.dsearch, null, { timeout: 3000 });
    ok(await page.evaluate(() => !document.querySelector('#list [data-act=clearq]')), 'Satz bleibt');
    ok((await dbAll(page)).length === 1, 'Eintrag verändert');
  });

  const wrong = (name, input, note, file, sentence) =>
    test('Störfall: falsche Datei – ' + name, async ({ page, device }) => {
      await seed(page, [{ id: 'a1', date: '2026-03-01', title: 'Alt' }]);
      await openSettings(page, device);
      await page.setInputFiles(input, file);
      const n = page.locator(note);
      await n.locator('.trouble').waitFor({ state: 'visible', timeout: 4000 });
      ok(sentence.test(await n.textContent()), 'Satz falsch: ' + (await n.textContent()));
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser', { timeout: 3000 }),
        n.locator('[data-act=pickfile]').evaluate((b) => b.click())
      ]);
      ok(!!chooser, 'Dateidialog öffnet nicht');
      const a = await dbAll(page);
      ok(a.length === 1 && a[0].title === 'Alt', 'Einträge verändert');
    });
  wrong(
    'Import (.txt)',
    '#fileDayOne',
    '#noteDayOne',
    {
      name: 'x.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Hallo, das ist kein ZIP-Archiv, nur ein bisschen Text zum Testen.')
    },
    /keine Day-One-Sicherung \(ZIP mit JSON\)/
  );
  wrong(
    'Sicherung (kaputtes JSON)',
    '#fileBackup',
    '#noteBackup',
    { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{ kaputt') },
    /keine Journal-Sicherung/
  );
  wrong(
    'Sicherung (fremdes JSON)',
    '#fileBackup',
    '#noteBackup',
    { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{"foo":1}') },
    /keine Journal-Sicherung/
  );
};
