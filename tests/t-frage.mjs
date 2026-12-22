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
    await seed(page, [{ id: 'ealt', date: day(4), title: 'Alt', text: 'Ohne Frage geschrieben' }]);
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
      e.prompt && e.prompt.text === a.text && '– ' + e.prompt.source === a.src,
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
      await seed(page, [{ id: 'eruhe', date: day(3), title: 'Ruhe', text: 'Alter Eintrag' }]);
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

  test('Knopf „Andere Frage laden“: zehnmal klicken, ohne die Maus zu bewegen – ein bis vier Zeilen, mit und ohne Quelle', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await imp(page);
    await page.waitForTimeout(700);
    const L = [
      ['Wie war es?', ''],
      [
        'Welche Entscheidung schiebst du vor dir her? Was wäre der ehrliche erste Gedanke dazu, wenn niemand zuhört?',
        'Impuls'
      ],
      ['Was bleibt von heute?', 'nach Rilke · Briefe an einen jungen Dichter und noch etwas mehr, damit es umbricht']
    ];
    const at = () =>
      page.evaluate(() => {
        const r = document.querySelector('.inext').getBoundingClientRect(),
          i = document.querySelector('.inext svg').getBoundingClientRect(),
          t = document.getElementById('eBody').getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height, ix: i.left, tx: t.left };
      });
    const p0 = await at();
    ok(p0.w >= 44 && p0.h >= 44, 'Tippfläche zu klein: ' + p0.w + ' × ' + p0.h);
    ok(Math.abs(p0.ix - p0.tx) <= 3, 'Zeichen steht nicht ganz links: ' + p0.ix + ' statt ' + p0.tx);
    const cx = p0.x + p0.w / 2,
      cy = p0.y + p0.h / 2,
      lines = new Set();
    for (let i = 0; i < 10; i++) {
      // die nächste Frage bestimmt der Test (ein bis vier Zeilen)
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
        ok(p.x === p0.x && p.y === p0.y, 'Knopf bewegt sich beim ' + (i + 1) + '. Klick: ' + JSON.stringify([p0, p]));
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
    ok(lines.size >= 2 && Math.max(...lines) >= 3, 'Zeilenzahl variierte nicht: ' + [...lines]);
    ok(
      await page.evaluate(() => document.activeElement === document.getElementById('eBody')),
      'Schreibmarke beim Neuladen verloren'
    );
  });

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
