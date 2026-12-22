// Phase 3a · Das Blatt „Brief“: Anrede, Schlusszeile, Vorschlag
export default (test, h) => {
  const { ok, newEntryViaUI } = h;
  const rect = (page) =>
    page.evaluate(() => {
      const k = [...document.getElementById('eBody').children].slice(0, 2).map((d) => {
        const r = d.getBoundingClientRect();
        return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.height * 10) / 10];
      });
      return k;
    });

  test('Brief: keine Initiale, erste Zeile in der Textschrift (schreiben-6: Überschrift ist der Impuls)', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.keyboard.type('Liebes Tagebuch');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Heute war ein ruhiger Tag.');
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const b = document.getElementById('eBody'),
        f = b.children[0],
        s = b.children[1],
        cf = getComputedStyle(f),
        cl = getComputedStyle(f, '::first-letter'),
        cs = getComputedStyle(s);
      return {
        fl: cl.fontSize,
        fs: cf.fontSize,
        fam: cf.fontFamily,
        st: cf.fontStyle,
        sfs: cs.fontSize,
        sfam: cs.fontFamily,
        sfl: getComputedStyle(s, '::first-letter').fontSize,
        fl2: cl.float,
        mt: cs.marginTop,
        ffs: parseFloat(cf.fontSize)
      };
    });
    ok(r.fl === r.fs && r.sfl === r.sfs && r.fl2 === 'none', 'Initiale: ' + JSON.stringify(r));
    ok(
      r.fs === r.sfs && r.fam === r.sfam && /Newsreader/.test(r.fam) && r.st === 'normal',
      'erste Zeile nicht in der Textschrift: ' + JSON.stringify(r)
    );
    ok(Math.abs(parseFloat(r.mt) - r.ffs * 0.6) < 0.6, 'Absatzabstand ' + r.mt);
    // Position mit und ohne Fokus gleich
    const a = await rect(page);
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(300);
    const b = await rect(page);
    await page.evaluate(() => document.getElementById('eBody').focus());
    await page.waitForTimeout(300);
    const c = await rect(page);
    ok(
      JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(b) === JSON.stringify(c),
      'Position springt: ' + JSON.stringify([a, b, c])
    );
  });

  test('Brief: keine Schlusszeile, Kopf „November 2026 · 21:40“, Blatt ohne Ort/Wetter', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.keyboard.type('Hallo');
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({
      close: !!document.querySelector('.eclose, [id^=eClo]'),
      head: document.getElementById('eDtm').textContent + '|' + document.getElementById('eDt').textContent,
      meta: !!document.getElementById('eMeta') || !!document.getElementById('eMetaP')
    }));
    ok(!r.close, 'Schlusszeile noch da');
    ok(/^\S+\s\d{4} · \d\d:\d\d\|/.test(r.head), 'Kopf ohne Uhrzeit: ' + r.head);
    ok(!r.meta, 'eMeta noch da');
  });

  const at = async (page, hour) => {
    await page.evaluate((h) => {
      const D = Date,
        off = new D().setHours(h, 5, 0, 0) - D.now();
      window.Date = class extends D {
        constructor(...a) {
          if (a.length) super(...a);
          else super(D.now() + off);
        }
        static now() {
          return D.now() + off;
        }
      };
    }, hour);
  };

  test('Brief: kein Gruß auf dem Blatt – Platzhalter in der Textschrift, Impuls als große Überschrift', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.waitForTimeout(600);
    const g = await page.evaluate(() => {
      const b = document.getElementById('eBody'),
        q = document.getElementById('eImpT'),
        cq = getComputedStyle(q);
      return {
        g: b.dataset.g || null,
        mt: b.classList.contains('mt'),
        c: getComputedStyle(b, '::before').content,
        fs: getComputedStyle(b, '::before').fontSize,
        bfs: getComputedStyle(b).fontSize,
        after: getComputedStyle(b, '::after').content,
        imp: !document.getElementById('eImp').hidden,
        qfs: cq.fontSize,
        qfam: cq.fontFamily,
        qst: cq.fontStyle
      };
    });
    ok(
      !g.g &&
        g.mt &&
        /Was möchtest du festhalten/.test(g.c) &&
        g.fs === g.bfs &&
        (g.after === 'none' || g.after === 'normal'),
      'Platzhalter: ' + JSON.stringify(g)
    );
    ok(
      g.imp && g.qfs === (device === 'Mac' ? '29px' : '24px') && /Instrument Serif/.test(g.qfam) && g.qst === 'italic',
      'Impuls: ' + JSON.stringify(g)
    );
    if (device === 'Mac') await page.keyboard.press('Tab');
    else await page.locator('#eBody').tap({ position: { x: 40, y: 12 } });
    await page.waitForTimeout(300);
    ok(
      await page.evaluate(() => !S.cur.title && !S.cur.id),
      'ohne Schreiben entstand ein Titel: ' + (await page.evaluate(() => S.cur.title))
    );
  });

  test('Brief: Losschreiben ersetzt den Platzhalter, Impuls bleibt stehen', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.waitForTimeout(600);
    const q0 = await page.evaluate(() => {
      const r = document.getElementById('eImp').getBoundingClientRect();
      return [r.top, r.height];
    });
    await page.keyboard.type('Mein Anfang');
    await page.waitForTimeout(1000);
    const r = await page.evaluate(() => ({
      t: S.cur.title,
      mt: document.getElementById('eBody').classList.contains('mt'),
      n: document.getElementById('eBody').children.length,
      fs: getComputedStyle(document.getElementById('eBody').firstChild).fontSize,
      bfs: getComputedStyle(document.getElementById('eBody')).fontSize,
      q: (() => {
        const x = document.getElementById('eImp').getBoundingClientRect();
        return [x.top, x.height];
      })(),
      o: getComputedStyle(document.getElementById('eImpT')).opacity
    }));
    ok(r.t === 'Mein Anfang' && !r.mt && r.n === 1 && r.fs === r.bfs, JSON.stringify(r));
    ok(
      Math.abs(r.q[0] - q0[0]) < 0.5 && Math.abs(r.q[1] - q0[1]) < 0.5 && +r.o > 0.6 && +r.o < 0.9, // frage-15: eine Spur leiser, aber gut lesbar (vorher .42; Kontrast prüft t-frage)
      'Impuls rückt oder wird nicht eine Spur leiser: ' + JSON.stringify([q0, r.q, r.o])
    );
  });
};
