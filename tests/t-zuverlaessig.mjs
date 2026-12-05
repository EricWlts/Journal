// Zuverlässigkeit: Speichern-Fehler, Papierkorb, Geister-Eintrag, applyRemote mit offenem Eintrag
export default (test, h) => {
  const { ok, newEntryViaUI, typeEntry, waitSaved, dbAll, seed } = h;
  const tap = (device, l) => (device === 'iPhone' ? l.tap() : l.click());
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };

  test('Speichern-Fehler: erneuter Versuch klappt', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.evaluate(() => {
      const o = DB.put.bind(DB);
      let n = 0;
      window.__fails = 0;
      DB.put = (s, v) => {
        if (s === 'entries' && n++ < 1) {
          window.__fails++;
          return Promise.reject(new Error('Test'));
        }
        return o(s, v);
      };
    });
    await page.keyboard.type('Zuverlaessig');
    const a = await waitSaved(page);
    ok(
      a.length === 1 && a[0].title === 'Zuverlaessig',
      'nach dem Fehler nicht gespeichert: ' + JSON.stringify(a.map((x) => x.title))
    );
    ok(await page.evaluate(() => window.__fails === 1), 'Fehler wurde nicht ausgelöst');
    ok(
      await page.evaluate(() => S.cur._savedSig !== undefined && S.cur._savedSig.startsWith('Zuverlaessig')),
      '_savedSig nicht gesetzt'
    );
  });

  test('Speichern-Fehler: sichtbar nach drei Fehlversuchen', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.evaluate(() => {
      DB.put = () => Promise.reject(new Error('Test'));
    });
    await page.keyboard.type('Weg');
    await page.waitForFunction(
      () =>
        document.getElementById('saveDot').classList.contains('error') &&
        /Nicht gespeichert/.test(document.getElementById('toast').textContent),
      null,
      { timeout: 9000 }
    );
    ok(await page.evaluate(() => S.cur._savedSig !== 'Weg\u0001\u0001'), '_savedSig trotz Fehler gesetzt');
  });

  test(
    'Löschen: Papierkorb zeigt, Wiederherstellen bringt zurück',
    async ({ page, device }) => {
      await seed(page, [{ id: 'etrash1', date: day(1), title: 'Zum Löschen', text: 'x' }]);
      await page.evaluate(() => askDelete('etrash1'));
      const del = page.locator('#confirm [data-act=confirmdel]');
      await del.waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await tap(device, del);
      await page.waitForFunction(() => S.trash.some((e) => e.id === 'etrash1' && e.deleted), null, { timeout: 5000 });
      ok(
        await page.evaluate(
          () => !S.entries.some((e) => e.id === 'etrash1') && !document.querySelector('#list .row[data-id="etrash1"]')
        ),
        'noch in der Liste'
      );
      ok((await dbAll(page)).find((e) => e.id === 'etrash1').deleted, 'Löschmarke nicht in IndexedDB');
      await page.waitForFunction(() => /Gelöscht/.test(document.getElementById('toast').textContent), null, {
        timeout: 3000
      });
      await page.evaluate(() => {
        renderTrash();
      });
      ok(
        await page.evaluate(() => document.getElementById('trashList').textContent.includes('Zum Löschen')),
        'nicht im Papierkorb-Abschnitt'
      );
      await page.evaluate(() => document.querySelector('[data-act=untrash][data-id=etrash1]').click());
      await page.waitForFunction(() => S.entries.some((e) => e.id === 'etrash1' && !e.deleted), null, {
        timeout: 4000
      });
      await page.waitForFunction(() => !!document.querySelector('#list .row[data-id="etrash1"]'), null, {
        timeout: 4000
      });
      ok(
        await page.evaluate(() => /leer/.test(document.getElementById('trashList').textContent)),
        'Papierkorb nicht leer'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test('Text komplett löschen und schließen: Papierkorb statt Verlust', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await typeEntry(page);
    const [e] = await waitSaved(page);
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(600);
    ok(await page.evaluate((id) => S.entries.some((x) => x.id === id), e.id), 'beim Tippen darf nichts wandern');
    await page.evaluate(() => {
      document.activeElement.blur();
    });
    if (device === 'iPhone') await page.evaluate(() => back());
    else await page.evaluate(() => newEntry());
    await page.waitForFunction((id) => S.trash.some((x) => x.id === id && x.deleted), e.id, { timeout: 4000 });
    const r = (await dbAll(page)).find((x) => x.id === e.id);
    ok(r && r.deleted, 'in IndexedDB nicht mit Löschmarke');
    ok(await page.evaluate((id) => !S.entries.some((x) => x.id === id), e.id), 'noch in S.entries');
  });

  test(
    'Papierkorb: 31 Tage alter Eintrag verschwindet beim Start',
    async ({ page }) => {
      const old = new Date(Date.now() - 31 * 864e5).toISOString(),
        young = new Date(Date.now() - 5 * 864e5).toISOString();
      await page.evaluate(
        async ([old, young]) => {
          for (const [id, del] of [
            ['ealt', old],
            ['ejung', young]
          ])
            await DB.put('entries', {
              id,
              date: '2026-10-01',
              created: '2026-10-01T10:00:00.000Z',
              modified: del,
              title: id,
              text: '',
              photos: [],
              source: 'app',
              deleted: del
            });
        },
        [old, young]
      );
      await page.reload();
      await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && document.getElementById('home'));
      await page.waitForFunction(() => S.trash.length === 1, null, { timeout: 4000 });
      const ids = (await dbAll(page)).map((e) => e.id);
      ok(!ids.includes('ealt') && ids.includes('ejung'), 'DB: ' + ids.join(','));
      ok(await page.evaluate(() => Sync.meta.deletes.includes('ealt') || !Sync.on()), 'Löschung nicht vorgemerkt');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Geister-Eintrag: Löschen während des Uploads',
    async ({ page, device, mock }) => {
      await newEntryViaUI(page, device);
      await typeEntry(page);
      const [e] = await waitSaved(page);
      await page.evaluate(() => {
        Sync.soon(0);
      });
      await page.waitForFunction(() => Sync.busy, null, { timeout: 4000 }).catch(() => {});
      await page.evaluate((id) => deleteEntry(id), e.id);
      const t = Date.now();
      let f;
      for (;;) {
        await page.evaluate(() => Sync.run());
        await page.waitForFunction(() => !Sync.busy, null, { timeout: 8000 });
        f = mock.files().get('entries/' + e.id + '.json');
        if ((f && JSON.parse(f).deleted) || (!f && Date.now() - t > 1500) || Date.now() - t > 8000) break;
        await page.waitForTimeout(300);
      }
      ok(!f || JSON.parse(f).deleted, 'Eintrag lebt remote weiter (Geist)');
      ok(await page.evaluate((id) => !S.entries.some((x) => x.id === id), e.id), 'lokal noch sichtbar');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Geister-Eintrag: vorgemerkte Löschung ohne sha bleibt, bis Datei auftaucht',
    async ({ page, mock }) => {
      await page.evaluate(() => {
        Sync.markDeleted('eghost1');
      });
      ok(await page.evaluate(() => Sync.meta.deletes.includes('eghost1')), 'ohne sha nicht vorgemerkt');
      await page.evaluate(() => Sync.run());
      await page.waitForFunction(() => !Sync.busy);
      ok(
        await page.evaluate(() => !Sync.meta.deletes.includes('eghost1')),
        'bleibt vorgemerkt, obwohl remote nichts liegt'
      );
      mock.put(
        'entries/eghost2.json',
        JSON.stringify({
          id: 'eghost2',
          date: '2026-11-01',
          created: '2026-11-01T09:00:00.000Z',
          modified: '2026-11-01T09:00:00.000Z',
          title: 'Geist',
          text: '',
          photos: [],
          source: 'app'
        })
      );
      await page.evaluate(() => {
        Sync.markDeleted('eghost2');
        Sync.meta.head = null;
      });
      await page.evaluate(() => Sync.run());
      await page.waitForFunction(() => !Sync.busy);
      ok(!mock.files().has('entries/eghost2.json'), 'Datei remote nicht gelöscht');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'applyRemote: offener Eintrag behält Identität',
    async ({ page, device }) => {
      await seed(page, [{ id: 'eopen1', date: day(1), title: 'Alt', text: 'vorher' }]);
      await page.evaluate(() => {
        S.stack = isDesktop() ? ['home', 'entry'] : ['home', 'entry'];
        applyStack();
        openEntry(S.entries.find((e) => e.id === 'eopen1'));
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        document.activeElement && document.activeElement.blur && document.activeElement.blur();
        window.__c = S.cur;
      });
      await page.evaluate(() =>
        applyRemote(
          [
            {
              id: 'eopen1',
              date: S.cur.date,
              created: S.cur.created,
              modified: '2099-01-01T00:00:00.000Z',
              title: 'Neu',
              text: 'von woanders',
              photos: [],
              source: 'app'
            }
          ],
          []
        )
      );
      const r = await page.evaluate(() => ({
        same: S.cur === window.__c,
        inList: S.entries.includes(S.cur),
        title: S.cur.title,
        body: document.getElementById('eBody').textContent
      }));
      ok(r.same && r.inList, 'S.cur nicht mehr das Objekt in S.entries');
      ok(r.title === 'Neu' && r.body.includes('Neu'), 'Blatt nicht aktualisiert: ' + JSON.stringify(r));
      // lokal geändert + remote gelöscht: lokale Fassung bleibt
      await page.evaluate(() => {
        S.cur.title = 'Lokal';
        S.cur._dirty = true;
      });
      await page.evaluate(() =>
        applyRemote(
          [
            {
              id: 'eopen1',
              date: S.cur.date,
              created: S.cur.created,
              modified: '2099-02-01T00:00:00.000Z',
              deleted: '2099-02-01T00:00:00.000Z',
              title: 'Neu',
              text: '',
              photos: [],
              source: 'app'
            }
          ],
          []
        )
      );
      ok(
        await page.evaluate(
          () =>
            S.cur &&
            S.cur === window.__c &&
            S.entries.includes(S.cur) &&
            S.cur.title === 'Lokal' &&
            !S.cur.deleted &&
            S.cur._dirty
        ),
        'lokale Fassung ging verloren'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  /* ---------- abgleich-11: Konflikt ohne Textverlust ---------- */
  const syncNow = async (page) => {
    await page.waitForFunction(() => !Sync.busy, null, { timeout: 8000 });
    await page.evaluate(() => Sync.run());
    await page.waitForFunction(() => !Sync.busy, null, { timeout: 8000 });
  };
  const remote = (mock, id) => {
    const f = mock.files().get('entries/' + id + '.json');
    return f ? JSON.parse(f) : null;
  };
  const remoteEntry = (id, date, modified, title, text, extra) =>
    JSON.stringify(
      Object.assign(
        { id, date, created: date + 'T10:00:00.000Z', modified, title, text, photos: [], source: 'app' },
        extra || {}
      )
    );
  // Eintrag anlegen und hochladen: danach gemeinsamer Stand auf beiden Seiten
  const shared = async (page, mock, id, extra) => {
    await seed(page, [{ id, date: day(2), title: 'Gemeinsam', text: 'Stand von beiden' }]);
    if (extra)
      await page.evaluate(
        ([id, x]) => {
          Object.assign(Sync.find(id), x);
        },
        [id, extra]
      );
    await page.evaluate(async (id) => {
      const e = Sync.find(id);
      e._dirty = true;
      e._savedSig = sigOf(e);
      await DB.put('entries', e);
    }, id);
    await syncNow(page);
    ok(remote(mock, id) && remote(mock, id).title === 'Gemeinsam', 'gemeinsamer Stand nicht hochgeladen');
  };
  // lokal ändern, ohne hochzuladen (wie offline am iPhone)
  const localEdit = (page, id, title, text, modified) =>
    page.evaluate(
      async ([id, title, text, modified]) => {
        const e = Sync.find(id);
        e.title = title;
        e.text = text;
        e.modified = modified || new Date().toISOString();
        e._dirty = true;
        e._savedSig = sigOf(e);
        await DB.put('entries', e);
      },
      [id, title, text, modified]
    );
  const copies = (page, id) =>
    page.evaluate(
      (id) =>
        S.trash
          .filter((x) => x.source === 'konflikt' && x.id.startsWith(id + '-k'))
          .map((x) => ({ id: x.id, title: x.title, text: x.text, photos: x.photos, date: x.date, deleted: x.deleted })),
      id
    );

  test(
    'Konflikt A: fremde Fassung neuer – lokale liegt im Papierkorb',
    async ({ page, mock }) => {
      const id = 'ekonfa';
      await shared(page, mock, id);
      await localEdit(page, id, 'Offline am iPhone', 'Hier getippt, noch nicht hochgeladen');
      mock.put(
        'entries/' + id + '.json',
        remoteEntry(id, day(2), '2099-01-01T00:00:00.000Z', 'Am Mac ergänzt', 'Später woanders geschrieben')
      );
      await syncNow(page);
      const live = await page.evaluate((id) => {
        const e = S.entries.find((x) => x.id === id);
        return e && { title: e.title, text: e.text, dirty: e._dirty };
      }, id);
      ok(
        live && live.title === 'Am Mac ergänzt' && live.text === 'Später woanders geschrieben',
        'sichtbar ist nicht die fremde Fassung: ' + JSON.stringify(live)
      );
      const c = await copies(page, id);
      ok(
        c.length === 1 && c[0].title === 'Offline am iPhone' && c[0].text === 'Hier getippt, noch nicht hochgeladen',
        'lokale Fassung nicht vollständig im Papierkorb: ' + JSON.stringify(c)
      );
      ok(c[0].date === day(2), 'Kopie nicht am selben Tag');
      ok(
        (await dbAll(page)).some(
          (x) => x.id === c[0].id && x.deleted && x.text === 'Hier getippt, noch nicht hochgeladen'
        ),
        'Kopie nicht in IndexedDB'
      );
      await page.waitForFunction(
        () => /Zwei Fassungen – die ältere liegt im Papierkorb/.test(document.getElementById('toast').textContent),
        null,
        { timeout: 3000 }
      );
      await page.evaluate(() => renderTrash());
      ok(
        await page.evaluate((cid) => {
          const b = document.querySelector('[data-act=untrash][data-id="' + cid + '"]');
          return !!b && /ältere Fassung/.test(b.closest('.trow').querySelector('.ws').textContent);
        }, c[0].id),
        'Zusatz „ältere Fassung“ fehlt im Papierkorb'
      );
      ok(remote(mock, id).title === 'Am Mac ergänzt', 'Repo trägt nicht mehr die fremde Fassung');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Konflikt B: eigene Fassung neuer – fremde liegt im Papierkorb',
    async ({ page, mock }) => {
      const id = 'ekonfb';
      await shared(page, mock, id);
      mock.put(
        'entries/' + id + '.json',
        remoteEntry(id, day(2), '2026-01-01T00:00:00.000Z', 'Vom Mac', 'Am Mac geschrieben, aber früher')
      );
      await localEdit(page, id, 'Vom iPhone', 'Später offline geschrieben', '2099-06-01T00:00:00.000Z');
      await syncNow(page);
      const r = remote(mock, id);
      ok(
        r && r.title === 'Vom iPhone' && r.text === 'Später offline geschrieben',
        'Repo trägt nicht die lokale Fassung: ' + JSON.stringify(r)
      );
      const c = await copies(page, id);
      ok(
        c.length === 1 && c[0].title === 'Vom Mac' && c[0].text === 'Am Mac geschrieben, aber früher',
        'fremde Fassung nicht im Papierkorb: ' + JSON.stringify(c)
      );
      ok(
        await page.evaluate((id) => S.entries.find((x) => x.id === id).title === 'Vom iPhone', id),
        'sichtbar ist nicht die lokale Fassung'
      );
      const rc = remote(mock, c[0].id);
      ok(
        rc && rc.deleted && rc.source === 'konflikt' && rc.text === 'Am Mac geschrieben, aber früher',
        'Kopie reist nicht per Abgleich mit: ' + JSON.stringify(rc)
      );
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Kein Konflikt: gleicher Inhalt oder nur eine Seite geändert',
    async ({ page, mock }) => {
      // gleicher Inhalt auf beiden Seiten, verschiedene Zeiten
      await shared(page, mock, 'ekgleich');
      await localEdit(page, 'ekgleich', 'Gleich', 'Derselbe Text');
      mock.put(
        'entries/ekgleich.json',
        remoteEntry('ekgleich', day(2), '2099-01-01T00:00:00.000Z', 'Gleich', 'Derselbe Text')
      );
      await syncNow(page);
      // nur fremd geändert
      await shared(page, mock, 'eknurf');
      mock.put('entries/eknurf.json', remoteEntry('eknurf', day(2), '2099-01-01T00:00:00.000Z', 'Nur fremd', 'anders'));
      await syncNow(page);
      ok(
        await page.evaluate(() => S.entries.find((x) => x.id === 'eknurf').title === 'Nur fremd'),
        'fremde Änderung nicht übernommen'
      );
      // nur lokal geändert
      await shared(page, mock, 'eknurl');
      await localEdit(page, 'eknurl', 'Nur lokal', 'hier');
      await syncNow(page);
      ok(remote(mock, 'eknurl').title === 'Nur lokal', 'lokale Änderung nicht hochgeladen');
      ok(
        await page.evaluate(
          () => S.trash.length === 0 && !/Zwei Fassungen/.test(document.getElementById('toast').textContent)
        ),
        'Papierkorb nicht leer: ' + JSON.stringify(await page.evaluate(() => S.trash.map((x) => x.id)))
      );
      ok(![...mock.files().keys()].some((p) => /-k\d/.test(p)), 'Kopie im Repo');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Konflikt: zehn Abgleich-Runden erzeugen genau eine Kopie',
    async ({ page, mock }) => {
      const id = 'ekzehn';
      await shared(page, mock, id);
      mock.put('entries/' + id + '.json', remoteEntry(id, day(2), '2026-01-01T00:00:00.000Z', 'Fremd', 'älter'));
      await localEdit(page, id, 'Lokal', 'neuer', '2099-06-01T00:00:00.000Z');
      // Upload scheitert und wird wiederholt; die fremde Fassung wird jedes Mal neu geholt
      await page.evaluate(() => {
        const o = Sync.api.bind(Sync);
        window.__api = o;
        Sync.api = (p, opts) =>
          opts && opts.method === 'PATCH'
            ? Promise.reject(Object.assign(new Error('GitHub 500'), { status: 500 }))
            : o(p, opts);
      });
      for (let i = 0; i < 10; i++) {
        await page.evaluate((id) => {
          delete Sync.meta.shas['entries/' + id + '.json'];
          Sync.meta.head = null;
        }, id);
        await syncNow(page);
      }
      ok(
        (await copies(page, id)).length === 1,
        'nach zehn gescheiterten Runden: ' + (await copies(page, id)).length + ' Kopien'
      );
      await page.evaluate(() => {
        Sync.api = window.__api;
      });
      for (let i = 0; i < 10; i++) await syncNow(page);
      ok((await copies(page, id)).length === 1, 'nach zehn Runden: ' + (await copies(page, id)).length + ' Kopien');
      ok(
        [...mock.files().keys()].filter((p) => p.startsWith('entries/' + id + '-k')).length === 1,
        'im Repo nicht genau eine Kopie'
      );
      ok(remote(mock, id).title === 'Lokal', 'Repo trägt nicht die lokale Fassung');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Konflikt: offenes Blatt beim Tippen bleibt geschützt',
    async ({ page, device, mock }) => {
      await newEntryViaUI(page, device);
      await typeEntry(page);
      const [e] = await waitSaved(page);
      await syncNow(page);
      ok(remote(mock, e.id), 'nicht hochgeladen');
      await page.keyboard.type(' und weiter');
      mock.put(
        'entries/' + e.id + '.json',
        remoteEntry(e.id, e.date, '2099-01-01T00:00:00.000Z', 'Woanders', 'anderer Text')
      );
      await page.evaluate(() => Sync.run());
      await page.waitForFunction(() => !Sync.busy, null, { timeout: 8000 });
      const r = await page.evaluate(() => ({
        title: S.cur.title,
        body: document.getElementById('eBody').textContent,
        focus: document.activeElement === document.getElementById('eBody')
      }));
      ok(
        r.body.includes('Zweite Zeile Text und weiter') && r.title === 'Titelzeile' && r.focus,
        'offenes Blatt nicht geschützt: ' + JSON.stringify(r)
      );
      const c = await copies(page, e.id);
      ok(c.length <= 1 && (!c.length || c[0].text === 'anderer Text'), 'Papierkorb unerwartet: ' + JSON.stringify(c));
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Konflikt: Kopie wiederherstellen und nach 30 Tagen weg, Fotos bleiben',
    async ({ page, mock }) => {
      const id = 'ekfoto';
      await page.evaluate(async () => {
        const u = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
        await DB.put('photos', { id: 'p-konflikt', type: 'image/jpeg', blob: new Blob([u], { type: 'image/jpeg' }) });
      });
      await shared(page, mock, id, { photos: ['p-konflikt'] });
      ok(mock.files().has('photos/p-konflikt'), 'Foto nicht hochgeladen');
      await localEdit(page, id, 'Lokal mit Foto', 'unterliegt');
      mock.put(
        'entries/' + id + '.json',
        remoteEntry(id, day(2), '2099-01-01T00:00:00.000Z', 'Fremd mit Foto', 'gewinnt', { photos: ['p-konflikt'] })
      );
      await syncNow(page);
      let [c] = await copies(page, id);
      ok(c && c.photos.join() === 'p-konflikt', 'Kopie ohne Foto-Verknüpfung: ' + JSON.stringify(c));
      ok(remote(mock, c.id) && remote(mock, c.id).deleted, 'Kopie reist nicht mit');
      // wiederherstellen: eigener Eintrag desselben Tages
      await page.evaluate(() => {
        renderTrash();
      });
      await page.evaluate((cid) => document.querySelector('[data-act=untrash][data-id="' + cid + '"]').click(), c.id);
      await page.waitForFunction((cid) => S.entries.some((x) => x.id === cid && !x.deleted), c.id, { timeout: 4000 });
      const both = await page.evaluate(
        ([id, cid]) =>
          [id, cid].map((k) => {
            const e = S.entries.find((x) => x.id === k);
            return e && { date: e.date, title: e.title, source: e.source };
          }),
        [id, c.id]
      );
      ok(
        both[0] &&
          both[1] &&
          both[0].date === both[1].date &&
          both[1].title === 'Lokal mit Foto' &&
          both[1].source === 'app',
        'nicht als eigener Eintrag desselben Tages: ' + JSON.stringify(both)
      );
      await syncNow(page);
      ok(remote(mock, c.id) && !remote(mock, c.id).deleted, 'Wiederherstellen reist nicht mit');
      // wieder in den Papierkorb, 31 Tage alt: endgültig weg, Fotos des lebenden Eintrags bleiben
      const old = new Date(Date.now() - 31 * 864e5).toISOString();
      await page.evaluate(
        async ([cid, old]) => {
          const e = S.entries.find((x) => x.id === cid);
          await trashEntry(e);
          e.deleted = old;
          await DB.put('entries', e);
        },
        [c.id, old]
      );
      await syncNow(page);
      await syncNow(page);
      ok(
        !(await dbAll(page)).some((x) => x.id === c.id) && (await copies(page, id)).length === 0,
        'Kopie nach 30 Tagen nicht entfernt'
      );
      ok(!remote(mock, c.id), 'Kopie im Repo nicht gelöscht');
      ok(await page.evaluate(async () => !!(await DB.get('photos', 'p-konflikt'))), 'Foto lokal mitgelöscht');
      ok(mock.files().has('photos/p-konflikt'), 'Foto im Repo mitgelöscht');
      ok(
        await page.evaluate((id) => S.entries.find((x) => x.id === id).photos.join() === 'p-konflikt', id),
        'lebender Eintrag ohne Foto'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );
};
