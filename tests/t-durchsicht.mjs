// Durchsicht 22.12.2026 (Teil 2): je Fund ein Test, der auf v144 rot war
export default (test, h) => {
  const { ok, newEntryViaUI, seed, dbAll } = h;
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };
  const idle = (page) => page.waitForFunction(() => Sync.meta.last && !Sync.busy, null, { timeout: 9000 });
  const run = async (page) => {
    await idle(page);
    await page.evaluate(() => Sync.run());
    await idle(page);
  };
  test(
    'Durchsicht: Daten-Repository geleert oder neu angelegt – kein Eintrag verschwindet vom Gerät, alles geht wieder hoch',
    async ({ page, mock }) => {
      await seed(
        page,
        Array.from({ length: 12 }, (_, i) => ({ id: 'ev' + i, date: day(i + 1), title: 'Tag ' + i, text: 'x' }))
      );
      await run(page);
      await page.waitForFunction(() => !S.entries.some((e) => e._dirty), null, { timeout: 9000 });
      ok(mock.files().has('entries/ev3.json'), 'Vorbereitung: nicht hochgeladen');
      const { createMock } = await import('./mock-github.mjs');
      const neu = createMock();
      mock.handle = neu.handle; // dasselbe Repository, aber leer
      await run(page);
      await run(page);
      ok((await page.evaluate(() => S.entries.length)) === 12, 'Einträge vom Gerät verschwunden');
      ok((await dbAll(page)).length === 12, 'Einträge aus der Datenbank verschwunden: ' + (await dbAll(page)).length);
      ok(
        [...neu.files().keys()].filter((p) => p.startsWith('entries/')).length === 12,
        'nicht wieder hochgeladen: ' + [...neu.files().keys()].length
      );
      // ein einzelner, anderswo endgültig gelöschter Eintrag geht weiterhin
      await page.evaluate(() => {
        S.entries.find((e) => e.id === 'ev5')._dirty = false;
      });
      neu.remove('entries/ev5.json');
      await run(page);
      ok(await page.evaluate(() => !S.entries.some((e) => e.id === 'ev5')), 'einzelne Löschung kommt nicht mehr an');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );
  test('Durchsicht: Datenbank-Verbindung getrennt (Safari nach dem Hintergrund) – Speichern verbindet sich neu', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.evaluate(() => DB.db.close());
    await page.keyboard.type('Bleibt da');
    await page.waitForTimeout(1200);
    const a = await dbAll(page);
    ok(a.length === 1 && a[0].title === 'Bleibt da', 'nicht gespeichert: ' + JSON.stringify(a));
    await page.evaluate(() => DB.db.close());
    ok((await page.evaluate(() => DB.all('entries').then((x) => x.length))) === 1, 'Lesen verbindet sich nicht neu');
  });
  test(
    'Durchsicht: tippen und sofort eine andere Karte anklicken – die letzten Zeichen sind gespeichert',
    async ({ page }) => {
      await seed(page, [
        { id: 'ew1', date: day(1), title: 'Eins', text: 'a' },
        { id: 'ew2', date: day(2), title: 'Zwei', text: 'b' }
      ]);
      await page.locator('#list .row[data-id="ew1"]').click();
      await page.waitForTimeout(900);
      await page.keyboard.type(' WICHTIG');
      await page.evaluate(() => document.querySelector('#list .row[data-id="ew2"]').click());
      await page.waitForTimeout(900);
      const e = (await dbAll(page)).find((x) => x.id === 'ew1');
      ok(e.text === 'a WICHTIG' && e._dirty, 'nicht gespeichert: ' + JSON.stringify(e));
    },
    ['Mac'],
    null,
    { motion: true }
  );
  test('Durchsicht: Eintrag nach dem Neuladen nur ansehen – gilt nicht als geändert, kein falscher Speicher-Hinweis', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    // einmal voller Speicher, danach klappt es wieder
    await page.evaluate(() => {
      const o = DB.put.bind(DB);
      let n = 0;
      DB.put = (s, v) =>
        s === 'entries' && n++ < 1
          ? Promise.reject(Object.assign(new Error('quota'), { name: 'QuotaExceededError' }))
          : o(s, v);
    });
    await page.keyboard.type('Hallo');
    await page.waitForTimeout(700);
    await page.keyboard.type(' Welt');
    await page.waitForTimeout(900);
    const [a] = await dbAll(page);
    await page.reload();
    await page.waitForFunction(() => typeof S !== 'undefined' && S.entries.length === 1 && S.ready);
    await page.evaluate(() => {
      go('entry');
      openEntry(S.entries[0]);
    });
    ok(await page.evaluate(() => document.getElementById('eTrouble').hidden), 'Hinweis „Speicher voll“ ohne Grund');
    await page.evaluate(() => saveCur(true));
    await page.waitForTimeout(400);
    const [b] = await dbAll(page);
    ok(
      a.title === 'Hallo Welt' && a.modified === b.modified,
      'Ansehen änderte den Eintrag: ' + a.modified + ' → ' + b.modified
    );
  });
  test(
    'Durchsicht: Abgleich – scheitert das Speichern einer fremden Fassung, kommt sie beim nächsten Mal',
    async ({ page, mock }) => {
      await run(page);
      mock.put(
        'entries/efremd.json',
        JSON.stringify({
          id: 'efremd',
          date: day(1),
          created: day(1) + 'T10:00:00.000Z',
          modified: day(1) + 'T10:00:00.000Z',
          title: 'Vom iPhone',
          text: 'x',
          photos: [],
          source: 'app'
        })
      );
      await page.evaluate(() => {
        const o = DB.putMany;
        let n = 0;
        DB.putMany = (...a) => (n++ ? o(...a) : Promise.reject(new Error('Test')));
      });
      await run(page);
      await run(page);
      ok(
        (await dbAll(page)).some((e) => e.id === 'efremd'),
        'Fassung vom anderen Gerät fehlt in der Datenbank'
      );
    },
    ['Mac'],
    null,
    { sync: true }
  );

  test(
    'Durchsicht: Abgleich – antwortet GitHub nie, wird abgebrochen und später neu versucht',
    async ({ page }) => {
      await run(page);
      await page.evaluate(() => {
        window.__f = window.fetch;
        Sync.waitMs = [300, 300];
        window.fetch = (u, o) =>
          new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new DOMException('x', 'AbortError'))));
        Sync.run();
      });
      await page.waitForTimeout(700);
      ok(await page.evaluate(() => !Sync.busy), 'Abgleich hängt fest');
      await page.evaluate(() => {
        window.fetch = window.__f;
        Sync.waitMs = [60000, 180000];
      });
      await run(page);
      ok(await page.evaluate(() => !Sync.meta.err), 'erholt sich nicht');
    },
    ['Mac'],
    null,
    { sync: true }
  );
  test('Durchsicht: Fotos laden noch, schon weitergeklickt – sie landen nicht im nächsten Eintrag, nichts springt nach oben', async ({
    page
  }) => {
    await seed(page, [
      { id: 'ep1', date: day(1), title: 'Mit Foto', text: Array(60).fill('Zeile').join('\n') },
      { id: 'ep2', date: day(2), title: 'Ohne', text: 'x' }
    ]);
    const r = await page.evaluate(async () => {
      const blob = await (await fetch('icons/icon-192.png')).blob(),
        o = DB.get.bind(DB),
        w = (ms) => new Promise((r) => setTimeout(r, ms));
      await DB.put('photos', { id: 'p1', type: 'image/png', blob });
      DB.get = async (...a) => (await w(300), o(...a));
      const a = S.entries.find((e) => e.id === 'ep1'),
        b = S.entries.find((e) => e.id === 'ep2'),
        n = () => document.querySelectorAll('#ePhotos img').length;
      a.photos = ['p1'];
      go('entry');
      openEntry(a);
      openEntry(b);
      await w(500);
      const falsch = n();
      openEntry(a);
      const v = document.getElementById('entry');
      v.dispatchEvent(new WheelEvent('wheel'));
      v.scrollTop = 200;
      await w(500);
      return { falsch, richtig: n(), y: v.scrollTop };
    });
    ok(r.falsch === 0, 'fremdes Foto im Eintrag');
    ok(r.richtig === 1, 'Foto fehlt im eigenen Eintrag');
    ok(r.y === 200, 'Blatt sprang nach oben, als das Foto kam: ' + r.y);
  });
  const file = (page, id, name, data) =>
    page.evaluate(
      ([id, name, data]) => {
        askBackupConfirm = async () => true;
        const dt = new DataTransfer(),
          f = document.getElementById(id);
        dt.items.add(new File([typeof data === 'string' ? data : new Uint8Array(data)], name));
        f.files = dt.files;
        f.dispatchEvent(new Event('change'));
      },
      [id, name, data]
    );
  test('Durchsicht: Sicherung laden bei offenem Eintrag – das Blatt zeigt die neuere Fassung, Weiterschreiben überschreibt sie nicht', async ({
    page
  }) => {
    await seed(page, [{ id: 'es1', date: day(3), title: 'Alt', text: 'alt' }]);
    await page.evaluate(() => {
      go('entry');
      openEntry(S.entries.find((e) => e.id === 'es1'));
    });
    const neu = {
      id: 'es1',
      date: day(3),
      created: day(3) + 'T10:00:00.000Z',
      modified: day(1) + 'T10:00:00.000Z',
      title: 'Neu',
      text: 'neuere Fassung',
      photos: [],
      source: 'app'
    };
    await file(page, 'fileBackup', 's.json', JSON.stringify({ app: 'journal', entries: [neu], photos: [] }));
    await page.waitForFunction(() => /übernommen/.test(document.getElementById('noteBackup').textContent));
    ok(
      await page.evaluate(
        () => S.entries.includes(S.cur) && /neuere Fassung/.test(document.getElementById('eBody').textContent)
      ),
      'Blatt zeigt noch die alte Fassung oder hängt am alten Objekt'
    );
    await page.evaluate(() => {
      focusEnd(document.getElementById('eBody'));
      document.execCommand('insertText', false, '!');
    });
    await page.waitForTimeout(800);
    const e = (await dbAll(page)).find((x) => x.id === 'es1');
    ok(e.text === 'neuere Fassung!', 'geladene Fassung überschrieben: ' + e.text);
  });

  test('Durchsicht: Day One noch einmal importieren – eigene Änderungen und Gelöschtes bleiben', async ({ page }) => {
    const zip = await page.evaluate(async () => {
      const js = JSON.stringify({
        entries: ['U1', 'U2', 'U3'].map((uuid) => ({
          uuid,
          creationDate: '2026-10-01T10:00:00Z',
          text: 'Titel\nOriginal'
        }))
      });
      const z = await makeZip([
        { name: 'Journal.json', data: new TextEncoder().encode(js), date: new Date(), deflate: false }
      ]);
      return [...new Uint8Array(await z.arrayBuffer())];
    });
    const imp = async () => {
      await page.evaluate(() => (document.getElementById('noteDayOne').textContent = ''));
      await file(page, 'fileDayOne', 'd.zip', zip);
      await page.waitForFunction(() => /übernommen/.test(document.getElementById('noteDayOne').textContent));
    };
    await imp();
    await page.evaluate(async () => {
      const e = Sync.find('dayone-U1');
      e.text = 'Von mir ergänzt';
      await saveEntry(e);
      await trashEntry(Sync.find('dayone-U2'));
    });
    await imp();
    const r = await page.evaluate(() => ({
      a: Sync.find('dayone-U1').text,
      b: !!Sync.find('dayone-U2').deleted,
      c: Sync.find('dayone-U3').text,
      n: document.getElementById('noteDayOne').textContent
    }));
    ok(r.a === 'Von mir ergänzt', 'Änderung überschrieben: ' + r.a);
    ok(r.b, 'Gelöschtes kam zurück');
    ok(r.c === 'Original' && /1 Eintrag .*2 Einträge von dir/.test(r.n), 'Meldung: ' + JSON.stringify(r));
  });
  test('Durchsicht: App über Nacht offen – leeres Blatt, Auswahl und Uhrzeit gehen auf den neuen Tag', async ({
    page,
    device
  }) => {
    // Sonntagabend → Montagabend, zugleich Monatswechsel (31.1. → 1.2.2027)
    const at = async (iso) => {
      await page.clock.setFixedTime(new Date(iso));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.waitForTimeout(250);
    };
    await at('2027-01-31T09:00:00+01:00');
    const pick = () =>
      page.evaluate(() => {
        const p = document.querySelectorAll(isDesktop() ? '#sctrack > *' : '#weektrack > *')[1],
          n = p.querySelector('.is-now[data-key]'),
          s = p.querySelector('.is-sel[data-key]');
        return [n && n.dataset.key, s && s.dataset.key];
      });
    ok(String(await pick()) === '2027-01-31,2027-01-31', 'Vorbereitung: ' + (await pick()));
    if (device === 'iPhone') {
      await at('2027-02-01T21:40:00+01:00');
      ok(String(await pick()) === '2027-02-01,2027-02-01', 'Startseite steht noch auf gestern: ' + (await pick()));
      return;
    }
    // Mac: leeres Blatt steht offen, die Uhr läuft mit
    await at('2027-01-31T18:05:00+01:00');
    const sheet = () => page.evaluate(() => S.cur.date + ' ' + document.querySelector('#eDtm .ti').textContent);
    ok((await sheet()) === '2027-01-31 18:05', 'Uhrzeit des leeren Blatts steht: ' + (await sheet()));
    await at('2027-02-01T21:40:00+01:00');
    ok((await sheet()) === '2027-02-01 21:40', 'Blatt gehört noch zu gestern: ' + (await sheet()));
    ok(String(await pick()) === '2027-02-01,2027-02-01', 'Kalender steht noch auf gestern: ' + (await pick()));
    await page.keyboard.type('Montagabend');
    await page.waitForTimeout(700);
    const [e] = await dbAll(page);
    ok(e.date === '2027-02-01' && e.created.startsWith('2027-02-01T20:40'), 'Eintrag: ' + e.date + ' ' + e.created);
    // Geschriebenes bleibt bei seinem Tag und seiner Zeit
    await at('2027-02-02T20:00:00+01:00');
    ok((await sheet()) === '2027-02-01 21:40', 'fertiger Eintrag wanderte: ' + (await sheet()));
  });
  test(
    'Durchsicht: Schreibpause – die Liste wird nicht jedes Mal neu gebaut, die eigene Karte stimmt trotzdem',
    async ({ page }) => {
      await seed(
        page,
        Array.from({ length: 40 }, (_, i) => ({ id: 'el' + i, date: day(i + 1), title: 'Tag ' + i, text: 'x' }))
      );
      await newEntryViaUI(page, 'Mac');
      await page.keyboard.type('Guten Abend');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Eins.');
      await page.waitForTimeout(1300);
      await page.evaluate(() => {
        const o = renderHome;
        window.__n = 0;
        renderHome = (...a) => (window.__n++, o(...a));
        document.querySelector('#list .row[data-id="el3"]').__same = true;
      });
      for (const t of [' Zwei.', ' Drei.']) {
        await page.keyboard.type(t);
        await page.waitForTimeout(1200);
      }
      const r = await page.evaluate(() => ({
        n: window.__n,
        same: !!document.querySelector('#list .row[data-id="el3"]').__same,
        ex: document.querySelector('#list .row .ex').textContent
      }));
      ok(r.n === 0 && r.same, 'Liste neu gebaut: ' + r.n + '×');
      ok(r.ex === 'Eins. Zwei. Drei.', 'Karte veraltet: ' + r.ex);
      ok(
        (await dbAll(page)).some((e) => /Drei/.test(e.text)),
        'nicht gespeichert'
      );
      // danach baut ein echter Neuaufbau dieselbe Karte
      await page.evaluate(() => renderHome());
      ok(
        (await page.evaluate(() => document.querySelector('#list .row .ex').textContent)) === r.ex,
        'Neuaufbau weicht ab'
      );
    },
    ['Mac']
  );
  //#next
};
