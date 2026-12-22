// frage-15 (22.12.2026): Die Frage gehört zum Eintrag (Feld `prompt`), der Knopf „Andere Frage laden“ steht fest, die Tageszahl rollt zügiger
export default (test, h) => {
  const { ok, newEntryViaUI, waitSaved, dbAll, seed } = h;
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };
  // was über dem Text steht
  const seen = (page) =>
    page.evaluate(() => {
      const box = document.getElementById('eImp'),
        r = (id) => document.getElementById(id).getBoundingClientRect();
      return {
        on: !box.hidden,
        text: document.getElementById('eImpT').textContent,
        src: document.getElementById('eImpS').textContent,
        y: Math.round(r('eImpT').top * 10) / 10,
        x: Math.round(r('eImpT').left * 10) / 10,
        h: Math.round(r('eImpT').height * 10) / 10,
        body: Math.round(r('eBody').top * 10) / 10
      };
    });
  const imp = (page) =>
    page.waitForFunction(
      () => !document.getElementById('eImp').hidden && document.getElementById('eImpT').textContent.length > 3
    );
  const P = { text: 'Was war heute leicht?', source: 'nach Rilke · Briefe' };

  test('Frage: gehört ab dem ersten Zeichen zum Eintrag und steht beim Wiederöffnen an derselben Stelle', async ({
    page,
    device
  }) => {
    await seed(page, [{ id: 'ealt', date: '2026-10-05', title: 'Alt', text: 'Ohne Frage geschrieben' }]);
    await newEntryViaUI(page, device);
    await imp(page);
    await page.waitForTimeout(400);
    // andere Frage geladen: genau diese zählt
    await page.evaluate(() => impNext());
    await page.waitForTimeout(1300);
    const a = await seen(page);
    await page.keyboard.type('I');
    await page.waitForTimeout(80);
    ok(
      await page.evaluate((t) => S.cur.prompt && S.cur.prompt.text === t, a.text),
      'nach dem ersten Zeichen nicht gemerkt: ' + (await page.evaluate(() => JSON.stringify(S.cur.prompt)))
    );
    await page.keyboard.type('ch habe viel gelacht.');
    const [e] = (await waitSaved(page, 2)).filter((x) => x.id !== 'ealt');
    ok(
      e.prompt && e.prompt.text === a.text && e.prompt.source.split(' · ')[0] === a.src,
      'nicht als Text gespeichert: ' + JSON.stringify(e.prompt)
    );
    await page.waitForTimeout(500);
    const b = await seen(page);
    ok(JSON.stringify(a) === JSON.stringify(b), 'beim Schreiben verrückt: ' + JSON.stringify([a, b]));
    // Tagesimpuls aus: die gespeicherte Frage bleibt; impulse.json ändert sich: der Wortlaut bleibt
    await page.evaluate(() => {
      if (WS.imp) toggleW('imp');
      IMP = [{ t: 'Etwas ganz anderes?', q: 'neu' }];
    });
    const open = (id) =>
      page.evaluate((id) => {
        go('entry');
        openEntry(S.entries.find((x) => x.id === id));
      }, id);
    await open('ealt');
    await page.waitForTimeout(200);
    ok(!(await seen(page)).on, 'alter Eintrag zeigt eine erratene Frage: ' + (await seen(page)).text);
    ok(await page.evaluate(() => !('prompt' in S.cur)), 'alter Eintrag bekam eine Frage');
    await open(e.id);
    await page.waitForTimeout(700);
    const c = await seen(page);
    ok(JSON.stringify(a) === JSON.stringify(c), 'beim Wiederöffnen anders: ' + JSON.stringify([a, c]));
    ok(
      await page.evaluate(() => getComputedStyle(document.querySelector('.inext')).visibility === 'hidden'),
      'Knopf noch da, obwohl die Frage fest ist'
    );
  });

  test('Frage: bleibt beim Schreiben gut lesbar (Kontrast ≥ 4,5:1, Tag und Nacht)', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await imp(page);
    await page.keyboard.type('Text');
    await page.waitForTimeout(1000);
    for (const l of ['tag', 'nacht']) {
      await page.evaluate((l) => {
        S.light = l;
        applyLight();
      }, l);
      await page.waitForTimeout(300);
      const k = await page.evaluate(() => {
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const px = (c) => {
          cv.clearRect(0, 0, 1, 1);
          cv.fillStyle = c;
          cv.fillRect(0, 0, 1, 1);
          return [...cv.getImageData(0, 0, 1, 1).data];
        };
        const lum = (c) => {
          const f = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
        };
        const bg = px(getComputedStyle(document.documentElement).getPropertyValue('--sheetbg')).slice(0, 3);
        return ['eImpT', 'eImpS'].map((id) => {
          const el = document.getElementById(id);
          let o = 1;
          for (let n = el; n && n.id !== 'entry'; n = n.parentElement) o *= +getComputedStyle(n).opacity;
          const c = px(getComputedStyle(el).color).slice(0, 3),
            a = lum(c.map((v, i) => v * o + bg[i] * (1 - o))),
            b = lum(bg);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      });
      ok(
        k.every((x) => x >= 4.5),
        l + ': Kontrast Frage/Quelle ' + k.map((x) => x.toFixed(2)).join(' / ')
      );
    }
  });

  test(
    'Frage: reist mit – Abgleich, Papierkorb, Konfliktkopie, Entwurf, Sicherung, Markdown',
    async ({ page, device, mock }) => {
      const same = (p) => p && p.text === P.text && p.source === P.source;
      const wait = () => page.waitForFunction(() => !Sync.busy, null, { timeout: 9000 });
      const run = async () => {
        await wait();
        await page.evaluate(() => Sync.run());
        await wait();
      };
      // hoch
      await page.evaluate(
        async ([P, d]) => {
          const e = { ...draftFor(d), id: 'efr', title: 'Mit Frage', text: 'Antwort', prompt: P, _dirty: true };
          e.modified = e.created;
          e._savedSig = sigOf(e);
          await DB.put('entries', e);
          S.entries.push(e);
          reindex();
        },
        [P, day(2)]
      );
      await run();
      const file = (id) => JSON.parse(mock.files().get('entries/' + id + '.json'));
      ok(same(file('efr').prompt), 'Abgleich lädt die Frage nicht hoch: ' + JSON.stringify(file('efr')));
      // herunter (anderes Gerät)
      mock.put('entries/efr2.json', JSON.stringify({ ...file('efr'), id: 'efr2', title: 'Vom iPhone' }));
      // ältere App-Fassung schreibt den Eintrag ohne das Feld zurück: die Frage bleibt
      const old = { ...file('efr'), text: 'Antwort, ergänzt', modified: '2099-01-01T00:00:00.000Z' };
      delete old.prompt;
      mock.put('entries/efr.json', JSON.stringify(old));
      await run();
      await run();
      const s = await page.evaluate(() => ['efr', 'efr2'].map((id) => Sync.find(id)));
      ok(same(s[1].prompt), 'kommt auf dem anderen Gerät nicht an');
      ok(
        s[0].text === 'Antwort, ergänzt' && same(s[0].prompt),
        'ältere Fassung löscht die Frage: ' + JSON.stringify(s[0])
      );
      ok(same(file('efr').prompt), 'Frage nicht wieder hochgeladen');
      // Konfliktkopie
      await page.evaluate(() => keepLoser(Sync.find('efr2')));
      ok(
        same(await page.evaluate(() => S.trash.find((x) => x.source === 'konflikt').prompt)),
        'Konfliktkopie ohne Frage'
      );
      // Papierkorb und zurück
      const t = await page.evaluate(async () => {
        const e = Sync.find('efr2');
        await trashEntry(e);
        const a = (await DB.get('entries', 'efr2')).prompt;
        await restoreEntry(e);
        return [a, (await DB.get('entries', 'efr2')).prompt];
      });
      ok(t.every(same), 'Papierkorb verliert die Frage: ' + JSON.stringify(t));
      // Entwurf-Rettung: neu und als neuere Fassung eines vorhandenen Eintrags
      const d = await page.evaluate(async (P) => {
        keepDraft({ ...draftFor('2026-11-03'), id: 'eent', title: 'Gerettet', text: 'x', prompt: P });
        await restoreDraft();
        const a = Sync.find('eent').prompt;
        const e = Sync.find('eent');
        delete e.prompt;
        keepDraft({ ...e, text: 'xy', prompt: P });
        await restoreDraft();
        return [a, (await DB.get('entries', 'eent')).prompt];
      }, P);
      ok(d.every(same), 'Entwurf verliert die Frage: ' + JSON.stringify(d));
      // Sicherung hinaus und wieder herein
      const [dl] = await Promise.all([
        page.waitForEvent('download'),
        page.evaluate(() => {
          navigator.canShare = undefined;
          exportBackup();
        })
      ]);
      const { readFileSync } = await import('node:fs');
      const raw = readFileSync(await dl.path(), 'utf8');
      ok(same(JSON.parse(raw).entries.find((x) => x.id === 'efr2').prompt), 'Sicherung ohne Frage');
      await page.evaluate(async () => {
        S.entries = S.entries.filter((x) => x.id !== 'efr2');
        await DB.del('entries', 'efr2');
      });
      await page.evaluate((raw) => {
        window.__p = askBackupConfirm;
        askBackupConfirm = async () => true;
        const dt = new DataTransfer();
        dt.items.add(new File([raw], 's.json', { type: 'application/json' }));
        const f = document.getElementById('fileBackup');
        f.files = dt.files;
        f.dispatchEvent(new Event('change'));
      }, raw);
      await page.waitForFunction(() => Sync.find('efr2'), null, { timeout: 5000 });
      ok(same(await page.evaluate(() => Sync.find('efr2').prompt)), 'Wiederherstellen verliert die Frage');
      // Markdown
      const md = await page.evaluate(() => promptMd(Sync.find('efr2')) + '|' + promptMd({ text: 'alt' }));
      ok(md === '> *' + P.text + '*  \n> – ' + P.source + '\n\n|', 'Markdown: ' + JSON.stringify(md));
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Frage: bestehende Einträge gelten nicht als geändert und werden nicht neu hochgeladen',
    async ({ page, mock }) => {
      await seed(page, [{ id: 'eruhe', date: '2026-10-06', title: 'Ruhe', text: 'Alter Eintrag' }]);
      await page.waitForFunction(() => Sync.meta.last && !Sync.busy, null, { timeout: 9000 });
      await page.evaluate(() => Sync.run());
      await page.waitForFunction(() => !Sync.busy && !S.entries.some((e) => e._dirty), null, { timeout: 9000 });
      const f0 = mock.files().get('entries/eruhe.json'),
        m0 = (await dbAll(page)).find((e) => e.id === 'eruhe').modified;
      await page.evaluate(() => {
        go('entry');
        openEntry(S.entries.find((x) => x.id === 'eruhe'));
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => saveCur(true));
      await page.waitForTimeout(300);
      const e = (await dbAll(page)).find((e) => e.id === 'eruhe');
      ok(e.modified === m0 && !e._dirty && !('prompt' in e), 'gilt als geändert: ' + JSON.stringify(e));
      await page.evaluate(() => Sync.run());
      await page.waitForFunction(() => !Sync.busy, null, { timeout: 9000 });
      ok(mock.files().get('entries/eruhe.json') === f0 && !/prompt/.test(f0), 'Datei neu hochgeladen');
    },
    ['Mac'],
    null,
    { sync: true }
  );

  test(
    'Frage zurückholen: Einträge vom 27.11. bis v145 bekommen die Frage ihres Tages, „nicht meine Frage“ entfernt sie überall',
    async ({ page, device, mock }) => {
      const E = (id, date, x = {}) => ({
        id,
        date,
        created: date + 'T20:00:00.000Z',
        modified: date + 'T20:05:00.000Z',
        title: 'Guten Abend',
        text: 'Text ' + id,
        photos: [],
        source: 'app',
        ...x
      });
      const put = (e) => mock.put('entries/' + e.id + '.json', JSON.stringify(e)),
        file = (id) => JSON.parse(mock.files().get('entries/' + id + '.json')),
        run = async () => {
          await page.waitForFunction(() => IMP && !Sync.busy, null, { timeout: 9000 });
          await page.evaluate(() => Sync.run());
          await page.waitForFunction(() => !Sync.busy, null, { timeout: 9000 });
        };
      put(E('neu1', '2026-12-05'));
      put(E('neu2', '2026-12-10'));
      put(E('vorher', '2026-11-20'));
      put(E('danach', '2026-12-28'));
      put(E('dayone1', '2026-12-06', { source: 'dayone' }));
      put(E('eigene', '2026-12-07', { prompt: P }));
      await run();
      await run();
      const r = await page.evaluate(() =>
        Object.fromEntries(S.entries.map((e) => [e.id, e.prompt ? [e.prompt.text, !!e.prompt.day, e.modified] : null]))
      );
      // dieselbe Rechnung, mit der die App damals die Frage des Tages zeigte
      const want = await page.evaluate(() =>
        ['2026-12-05', '2026-12-10'].map((k) => typo(IMP[(doyOf(k) - 1) % IMP.length].t))
      );
      ok(r.neu1[0] === want[0] && r.neu1[1] && r.neu2[0] === want[1], 'falsche Frage: ' + JSON.stringify([r, want]));
      ok(r.neu1[2] === '2026-12-05T20:05:00.000Z', '„zuletzt geändert“ verstellt');
      ok(!r.vorher && !r.danach && !r.dayone1, 'Frage, wo keine hingehört: ' + JSON.stringify(r));
      ok(r.eigene[0] === P.text && !r.eigene[1], 'echte Frage überschrieben');
      ok(file('neu1').prompt.text === want[0] && file('neu1').prompt.day, 'nicht hochgeladen');
      ok((await page.evaluate(() => S.trash.length)) === 0, 'Konfliktkopien entstanden');
      // entfernen
      await page.evaluate(() => {
        go('entry');
        openEntry(S.entries.find((e) => e.id === 'neu1'));
      });
      await page.waitForTimeout(400);
      const x = page.locator('#eImpX');
      if (device === 'Mac') await page.locator('#eImp').hover();
      await (device === 'iPhone' ? x.tap() : x.click());
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => document.getElementById('eImp').hidden), 'Frage noch da');
      await run();
      await run();
      ok(
        file('neu1').prompt.off && !file('neu1').prompt.text,
        'Entfernen reist nicht mit: ' + JSON.stringify(file('neu1'))
      );
      ok(await page.evaluate(() => !promptOf(Sync.find('neu1'))), 'Frage kam wieder');
      // Einträge mit echter Frage haben den Knopf nicht
      await page.evaluate(() => openEntry(S.entries.find((e) => e.id === 'eigene')));
      ok(await page.evaluate(() => document.getElementById('eImpX').hidden), '„nicht meine Frage“ bei echter Frage');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Frage zurückholen: ist nur die Frage nachgetragen, entsteht bei fremder Änderung keine „ältere Fassung“; eigener Text bleibt geschützt',
    async ({ page, mock }) => {
      const E = (id, title, modified) =>
          JSON.stringify({
            id,
            date: '2026-12-05',
            created: '2026-12-05T20:00:00.000Z',
            modified,
            title,
            text: 'Text',
            photos: [],
            source: 'app'
          }),
        ids = ['fa', 'fb', 'fc'],
        idle = () => page.waitForFunction(() => IMP && !Sync.busy, null, { timeout: 9000 }),
        run = async () => {
          await idle();
          await page.evaluate(() => Sync.run());
          await idle();
        };
      for (const id of ids) mock.put('entries/' + id + '.json', E(id, 'Alt', '2026-12-05T20:05:00.000Z'));
      await run();
      await run();
      // fa: fremde Änderung neuer · fb: fremde Änderung mit nachgehender Uhr · fc: hier wurde auch am Text geschrieben
      await page.evaluate(() => {
        for (const id of ['fa', 'fb', 'fc']) {
          const e = Sync.find(id);
          delete e.prompt;
          e._dirty = false;
        }
        openEntry(draftFor(keyOf(today())));
        const c = Sync.find('fc');
        c.title = 'Hier geschrieben';
        c._dirty = true;
        c.modified = '2026-12-06T08:00:00.000Z';
        c._savedSig = sigOf(c); // gespeichert, aber noch nicht hochgeladen
        return promptBackfill();
      });
      ok(
        (await page.evaluate(() => ['fa', 'fb', 'fc'].map((i) => Sync.find(i)._dirty).join())) === 'frage,frage,true',
        'Merker falsch'
      );
      mock.put('entries/fa.json', E('fa', 'Fremd', '2026-12-07T08:00:00.000Z'));
      mock.put('entries/fb.json', E('fb', 'Fremd', '2026-12-05T20:00:00.000Z'));
      mock.put('entries/fc.json', E('fc', 'Fremd', '2026-12-07T08:00:00.000Z'));
      await run();
      await run();
      const r = await page.evaluate(() => ({
        t: ['fa', 'fb', 'fc'].map((i) => Sync.find(i).title),
        p: ['fa', 'fb', 'fc'].map((i) => !!Sync.find(i).prompt),
        k: S.trash.map((x) => x.title)
      }));
      ok(
        r.t.join() === 'Fremd,Fremd,Fremd' && r.p.every(Boolean),
        'fremde Fassung oder Frage fehlt: ' + JSON.stringify(r)
      );
      ok(r.k.join() === 'Hier geschrieben', 'Papierkorb: ' + JSON.stringify(r.k));
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test('Frage zurückholen: das offene Blatt bleibt stehen, die Frage kommt erst, wenn es zu ist', async ({
    page,
    device
  }) => {
    const o = { title: 'Offen', text: 'Text' };
    await seed(page, [
      { id: 'offen1', date: '2026-12-05', created: '2026-12-05T20:00:00.000Z', source: 'app', ...o },
      { id: 'offen2', date: '2026-10-05', created: '2026-10-05T20:00:00.000Z', source: 'app', ...o }
    ]);
    await page.waitForFunction(() => IMP);
    // so tun, als wäre noch nichts nachgetragen
    await page.evaluate(() => {
      const e = S.entries.find((x) => x.id === 'offen1');
      delete e.prompt;
      go('entry');
      openEntry(e);
    });
    await page.waitForTimeout(1200);
    const look = () =>
        page.evaluate(() => ({
          y: document.getElementById('eBody').getBoundingClientRect().top,
          f: !!S.entries.find((x) => x.id === 'offen1').prompt
        })),
      a = await look();
    await page.evaluate(() => promptBackfill());
    await page.waitForTimeout(200);
    const b = await look();
    ok(!a.f && !b.f && a.y === b.y, 'offenes Blatt verändert: ' + JSON.stringify([a, b]));
    if (device === 'Mac') await page.evaluate(() => openEntry(S.entries.find((x) => x.id === 'offen2')));
    else await page.evaluate(() => back());
    await page.waitForTimeout(900);
    await page.evaluate(() => promptBackfill());
    ok((await look()).f, 'Frage kommt auch danach nicht');
  });

  test('Knopf „Andere Frage laden“: zehnmal klicken, ohne die Maus zu bewegen – Knopf, Quellenzeile und Text stehen fest, bei ein bis drei Zeilen', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await imp(page);
    await page.waitForTimeout(700);
    const L = [
      ['Wie war es?', ''],
      ['Was ist in deinem Alltag so selbstverständlich geworden, dass du es nicht mehr siehst?', 'Impuls'],
      ['Was bleibt von heute?', 'nach Rilke · Briefe an einen jungen Dichter und noch etwas mehr, damit es umbricht']
    ];
    const at = () =>
      page.evaluate(() => {
        const r = document.querySelector('.inext').getBoundingClientRect(),
          i = document.querySelector('.inext svg').getBoundingClientRect(),
          t = document.getElementById('eBody').getBoundingClientRect();
        const s = document.querySelector('.isrc').getBoundingClientRect(),
          mid = i.top + i.height / 2 - (s.top + s.height / 2);
        return { x: r.left, y: r.top, w: r.width, h: r.height, ix: i.left, tx: t.left, ty: t.top, mid };
      });
    const p0 = await at();
    ok(p0.w >= 44 && p0.h >= 44, 'Tippfläche zu klein: ' + p0.w + ' × ' + p0.h);
    // gespraech-17: auf Höhe der Quelle; iPhone an der Textkante, Mac davor
    ok(Math.abs(p0.mid) <= 2, 'Zeichen nicht auf Höhe der Quelle: ' + p0.mid);
    ok(p0.ix <= p0.tx + 1 && p0.ix >= p0.tx - 26, 'Zeichen steht nicht ganz links: ' + p0.ix + ' statt ' + p0.tx);
    const cx = p0.x + p0.w / 2,
      cy = p0.y + p0.h / 2,
      lines = new Set();
    for (let i = 0; i < 10; i++) {
      // die nächste Frage bestimmt der Test (ein bis drei Zeilen)
      await page.evaluate(
        ([L, i]) => {
          const c = L[(i + 1) % L.length];
          IMP = [
            { t: IMP.length === 2 ? IMP[1].t : 'Start?', q: '' },
            { t: c[0], q: c[1] }
          ];
          AID.i = 0;
        },
        [L, i]
      );
      const t0 = await page.evaluate(() => document.getElementById('eImpT').textContent);
      if (device === 'iPhone') await page.touchscreen.tap(cx, cy);
      else await page.mouse.click(cx, cy);
      for (const ms of [60, 200, 300, 400]) {
        await page.waitForTimeout(ms);
        const p = await at();
        ok(
          p.x === p0.x && p.y === p0.y && p.ty === p0.ty,
          'Knopf oder Text bewegt sich beim ' + (i + 1) + '. Klick: ' + JSON.stringify([p0, p])
        );
      }
      ok(
        (await page.evaluate(() => document.getElementById('eImpT').textContent)) !== t0,
        i + 1 + '. Klick ohne Wirkung'
      );
      lines.add(
        await page.evaluate(() => {
          const q = document.getElementById('eImpT');
          return Math.round(q.getBoundingClientRect().height / parseFloat(getComputedStyle(q).lineHeight));
        })
      );
    }
    ok(
      lines.size >= 2 && Math.max(...lines) >= (device === 'iPhone' ? 3 : 2),
      'Zeilenzahl variierte nicht: ' + [...lines]
    );
    ok(
      await page.evaluate(() => document.activeElement === document.getElementById('eBody')),
      'Schreibmarke beim Neuladen verloren'
    );
  });

  test('Frage: alle Fragen passen in die freien Zeilen (iPhone ab 375 px, Mac ab 1180 px) – die Quellenzeile steht immer gleich', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await imp(page);
    for (const w of device === 'iPhone' ? [375, 390, 430] : [1180, 1280, 1470]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(150);
      const ys = await page.evaluate(() => {
        const o = new Set();
        for (const c of IMP) {
          paintImp({ text: typo(c.t), source: typo(c.q) }, true);
          o.add(Math.round(document.querySelector('.isrc').getBoundingClientRect().top * 10) / 10);
        }
        return [...o];
      });
      ok(ys.length === 1, w + ' px: Quellenzeile steht verschieden hoch: ' + ys);
    }
  });

  test(
    'Neue Frage: Zählwerk – rollt je Zeile, endet deckungsgleich ohne Reste; schnelle Klicks und Losschreiben mitten im Lauf',
    async ({ page, device }) => {
      await newEntryViaUI(page, device);
      await imp(page);
      await page.waitForTimeout(1200);
      const st = () =>
        page.evaluate(() => {
          const r = (e) => e.getBoundingClientRect(),
            g = [...document.querySelectorAll('.ig > span > span')],
            q = document.getElementById('eImpT');
          return {
            n: document.querySelectorAll('.ig').length,
            roll: document.getElementById('eImp').classList.contains('roll'),
            o: +getComputedStyle(q).opacity,
            so: +getComputedStyle(document.getElementById('eImpS')).opacity,
            q: q.textContent,
            want: promptNow().text,
            props: [
              ...new Set(
                g
                  .flatMap((x) => x.getAnimations())
                  .flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k)))
              )
            ].filter((k) => !/^(offset|easing|composite|computedOffset)$/.test(k)),
            top: Math.round(r(q).top)
          };
        });
      await page.evaluate(() => impNext());
      await page.waitForTimeout(60);
      const a = await st();
      ok(a.roll && a.n >= 3 && a.o === 0 && a.q === a.want, 'rollt nicht: ' + JSON.stringify(a));
      ok(a.props.sort().join() === 'opacity,transform', 'bewegt anderes als transform/opacity: ' + a.props);
      // Kopie am Ziel = echter Text (Pixel genau)
      const d = await page.evaluate(() => {
        const q = document.getElementById('eImpT');
        IG.rows.forEach((x) => x.getAnimations().forEach((a) => a.finish()));
        const box = (n) => {
            const rg = document.createRange();
            rg.setStart(n.firstChild, 0);
            rg.setEnd(n.firstChild, 1);
            return rg.getBoundingClientRect();
          },
          w = box(q.firstElementChild),
          g = box(IG.rows[0]);
        return [g.left - w.left, g.top - w.top];
      });
      ok(Math.abs(d[0]) < 0.6 && Math.abs(d[1]) < 0.6, 'Kopie nicht deckungsgleich: ' + d);
      await page.waitForTimeout(1100);
      for (let i = 0; i < 10; i++) {
        await page.evaluate(() => impNext());
        await page.waitForTimeout(70);
      }
      await page.waitForTimeout(1100);
      const z = await st();
      ok(!z.n && !z.roll && z.o === 1 && z.so === 1 && z.q === z.want, 'nach zehn Klicks: ' + JSON.stringify(z));
      // mitten im Lauf losschreiben: Frage steht sofort, die gezeigte wird gespeichert
      await page.evaluate(() => impNext());
      await page.waitForTimeout(120);
      await page.keyboard.type('Los');
      await page.waitForTimeout(60);
      const e = await st();
      ok(!e.n && !e.roll, 'rollt beim Schreiben weiter: ' + JSON.stringify(e));
      ok(await page.evaluate((q) => S.cur.prompt.text === q, e.q), 'andere Frage gespeichert als gezeigt');
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test(
    'Tageszahl: zwei Tage 0,75 s, große Sprünge höchstens 1,0 s; Ring im selben Takt; schnelles Weiterklicken staut nicht',
    async ({ page }) => {
      const t = new Date(),
        y = t.getFullYear(),
        m = t.getMonth(),
        k = (n) => new Date(y, m, n).toLocaleDateString('sv-SE');
      const days = Array.from({ length: 14 }, (_, i) => i + 1);
      await seed(
        page,
        days.map((n) => ({ id: 'd' + n, date: k(n), title: 'Tag ' + n, text: 'Text' }))
      );
      const d = await page.evaluate(
        ([k]) => k.map(([a, b]) => dnDur(dnSeq(a, b))),
        [
          [
            [k(1), k(3)],
            [k(1), k(6)],
            [k(1), k(9)],
            [k(1), k(14)],
            [k(1), new Date(y + 1, m, 1).toLocaleDateString('sv-SE')]
          ]
        ]
      );
      ok(Math.abs(d[0] - 750) < 1, 'zwei Tage: ' + d[0] + ' ms');
      ok(
        d.every((x, i) => x <= 1000 && (!i || x >= d[i - 1])),
        'Dauern: ' + d
      );
      await page.evaluate(() => {
        go('entry');
        openEntry(S.entries.find((x) => x.id === 'd1'));
      });
      await page.waitForTimeout(900);
      const open = (n) => page.evaluate((n) => document.querySelector('#list .row[data-id="d' + n + '"]').click(), n);
      await open(9);
      await page.waitForTimeout(60);
      const run = await page.evaluate(() => {
        const col = document.querySelector('#eDn .dcol'),
          pl = document.querySelector('.rplate');
        const T = (el) => (el ? el.getAnimations()[0].effect.getTiming() : null);
        const a = T(col),
          b = T(pl);
        return { a: a && [a.duration, a.easing], b: b && [b.duration, b.easing] };
      });
      ok(run.a && run.a[0] === 1000, 'Lauf dauert ' + JSON.stringify(run));
      ok(!run.b || String(run.a) === String(run.b), 'Auswahl läuft nicht im selben Takt: ' + JSON.stringify(run));
      // mitten hinein: sechs schnelle Klicks, die letzte Zahl steht spätestens 1,0 s nach dem letzten
      for (const n of [3, 7, 2, 11, 5, 8]) {
        await open(n);
        await page.waitForTimeout(90);
      }
      const t0 = Date.now();
      await page.waitForFunction(
        () => !document.getElementById('eDn')._run && document.getElementById('eDn').textContent === '8',
        null,
        { polling: 20 }
      );
      ok(Date.now() - t0 < 1150, 'nach dem letzten Klick noch ' + (Date.now() - t0) + ' ms gelaufen');
      ok(await page.evaluate(() => S.cur.id === 'd8'), 'falscher Eintrag offen');
    },
    ['Mac'],
    null,
    { motion: true }
  );
};
