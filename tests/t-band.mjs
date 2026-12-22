// band-18 (22.12.2026): „Ein Band“ (ältere Tage laufen unter dem offenen Eintrag weiter) und der Schluss (Haken → Punkt im Kalender)
export default (test, h) => {
  const { ok, newEntryViaUI, waitSaved, seed } = h;
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };
  const LONG =
    'Ein ganz normaler Tag mit genug Worten, damit mehrere Zeilen entstehen und das Blatt sich füllt. '.repeat(4);
  const list = (n) =>
    Array.from({ length: n }, (_, i) => ({ id: 't' + i, date: day(i + 1), title: 'Tag ' + i, text: LONG }));
  const openRow = async (page, device, id) => {
    const r = page.locator('#list .row[data-id="' + id + '"]');
    await (device === 'iPhone' ? r.tap() : r.click());
    await page.waitForFunction(() => document.getElementById('entry').classList.contains('bandin'), null, {
      timeout: 8000
    });
  };
  const scroll = async (page, y) => {
    await page.evaluate((y) => {
      S.holdTop(-1);
      document.getElementById('entry').scrollTop = y;
    }, y);
    await page.waitForTimeout(700);
  };
  // Lage der Oberkante eines Tages im Blatt
  const at = (page, k) =>
    page.evaluate((k) => {
      const v = document.getElementById('entry');
      return BD.days[k].getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop;
    }, k);

  test('Band: ältere Tage laufen weiter, der gelesene Tag wird erkannt, Kalender und Karte ziehen nach', async ({
    page,
    device,
    errors
  }) => {
    await seed(page, list(12));
    await openRow(page, device, 't0');
    const a = await page.evaluate(() => ({ n: BD.days.length, on: BD.on, cur: S.cur.id }));
    ok(a.n >= 4 && !a.on && a.cur === 't0', 'Anfang: ' + JSON.stringify(a));
    await scroll(page, await at(page, 3));
    const b = await page.evaluate(() => ({
      seen: bandSeen().id,
      cur: S.cur.id,
      row: (document.querySelector('#list .row.is-current') || { dataset: {} }).dataset.id,
      sel: (document.querySelector('#sctrack .is-sel') || { dataset: {} }).dataset.key,
      full: getComputedStyle(BD.days[3].querySelector('.ebody')).opacity
    }));
    ok(b.seen === 't3' && b.cur === 't0' && b.full === '1', 'gelesen: ' + JSON.stringify(b));
    if (device === 'Mac') ok(b.row === 't3' && b.sel === day(4), 'Karte/Kalender: ' + JSON.stringify(b));
    // bis ans Ende: alle Tage da, der letzte kommt oben an
    for (let i = 0; i < 6; i++) await scroll(page, 1e6);
    const z = await page.evaluate(() => ({ n: BD.days.length, seen: bandSeen().id }));
    ok(z.n === 12 && z.seen === 't11', 'Ende: ' + JSON.stringify(z));
    ok(!errors.length, errors.join(' | '));
  });

  test(
    'Band: Tipp auf einen Tag öffnet ihn, ohne dass der Text springt',
    async ({ page, device }) => {
      await seed(page, list(8));
      await openRow(page, device, 't0');
      await scroll(page, (await at(page, 2)) + 60);
      const top = () =>
        page.evaluate(() => {
          const a = S.cur.id === 't2' ? null : BD.days.find((x) => x._e && x._e.id === 't2');
          return (a ? a.querySelector('.ebody') : document.getElementById('eBody')).getBoundingClientRect().top;
        });
      const y0 = await top(),
        p = await page.evaluate(() => {
          const r = BD.days
            .find((x) => x._e && x._e.id === 't2')
            .querySelector('.ebody')
            .getBoundingClientRect();
          return { x: r.left + 50, y: Math.max(r.top + 12, 220) };
        });
      await (device === 'iPhone' ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y));
      await page.waitForFunction(() => S.cur.id === 't2');
      await page.waitForTimeout(800);
      const y1 = await top();
      ok(Math.abs(y0 - y1) <= 1, 'Text gesprungen: ' + y0 + ' → ' + y1);
      const s = await page.evaluate(() => ({
        foc: document.activeElement.id,
        gh: document.querySelectorAll('.bghost').length,
        n: BD.days.length
      }));
      ok(s.gh === 0 && s.n > 2 && (s.foc === 'eBody') === (device === 'Mac'), JSON.stringify(s));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test('Band: beim Schreiben ist es weg, ein neues Blatt hat keins', async ({ page, device }) => {
    await seed(page, list(5));
    await newEntryViaUI(page, device);
    await page.waitForTimeout(1300);
    ok(!(await page.evaluate(() => document.querySelector('.bday'))), 'neues Blatt zeigt ältere Tage');
    await page.keyboard.type('Ich schreibe.');
    await page.waitForTimeout(1300);
    ok(!(await page.evaluate(() => document.querySelector('.bday'))), 'beim Schreiben erscheint das Band');
    await page.evaluate(() => {
      document.activeElement.blur();
      openEntry(S.entries.find((e) => e.id === 't0'));
    });
    await page.waitForFunction(() => BD.days.length > 2);
    await page.evaluate(() => focusEnd($('eBody')));
    await page.keyboard.type(' Nachtrag');
    await page.waitForTimeout(600);
    const s = await page.evaluate(() => ({ n: document.querySelectorAll('.bday').length, t: bodyText($('eBody')) }));
    ok(s.n === 0 && /Nachtrag$/.test(s.t), 'Nachtrag: ' + JSON.stringify([s.n, s.t.slice(-20)]));
  });

  test('Band: Löschen und Abgleich ziehen nach, ohne dass das Gelesene rückt', async ({ page, device }) => {
    await seed(page, list(8));
    await openRow(page, device, 't0');
    await scroll(page, (await at(page, 3)) + 30);
    const y = () =>
        page.evaluate(() =>
          BD.days
            .find((x) => x._e && x._e.id === 't3')
            .getBoundingClientRect()
            .top.toFixed(0)
        ),
      a = await y();
    await page.evaluate(() =>
      applyRemote(
        [
          {
            ...cleanEntry(S.entries.find((e) => e.id === 't1')),
            text: 'Kürzer.',
            modified: new Date().toISOString()
          }
        ],
        ['t2']
      )
    );
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => ({
      ids: BD.days.slice(1, 4).map((x) => x._e.id),
      t: BD.days[1].querySelector('.ebody').textContent
    }));
    ok(s.ids.join() === 't1,t3,t4' && /Kürzer\.$/.test(s.t), JSON.stringify(s));
    ok(Math.abs((await y()) - a) <= 1, 'Gelesenes gerückt: ' + a + ' → ' + (await y()));
  });

  test(
    'Schluss: Haken schließt das Blatt (iPhone), im Kalender wird aus dem Haken der Punkt; nichts bleibt zurück',
    async ({ page, device, errors }) => {
      await seed(page, list(3));
      await newEntryViaUI(page, device);
      await page.keyboard.type('Ein guter Abend.');
      await waitSaved(page, 4);
      if (device === 'Mac') await page.mouse.move(1000, 400);
      await page.waitForTimeout(500);
      const b = page.locator('#doneBtn');
      ok(await b.evaluate((x) => +getComputedStyle(x).opacity === 1), 'Haken nicht zu sehen');
      await (device === 'iPhone' ? b.tap() : b.click());
      await page.waitForFunction(() => document.querySelector('.is-now .tickd'), null, { timeout: 3000 });
      await page.waitForTimeout(500);
      // Kreis sitzt genau im Ring von heute
      const g = await page.evaluate(() => {
        const c = document.querySelector('.is-now .tickd i').getBoundingClientRect(),
          r = document.querySelector('.is-now .tickd').parentElement.getBoundingClientRect();
        return [c.left + c.width / 2 - r.left - r.width / 2, c.top + c.height / 2 - r.top - r.height / 2];
      });
      ok(Math.abs(g[0]) < 0.6 && Math.abs(g[1]) < 0.6, 'Kreis sitzt schief: ' + g);
      await page.waitForFunction(() => !document.querySelector('.tickd, .tk'), null, { timeout: 4000 });
      const s = await page.evaluate(() => ({
        top: S.stack[S.stack.length - 1],
        dot: getComputedStyle(document.querySelector('.is-now .dot'), '::after').opacity,
        n: S.entries.length
      }));
      ok(s.top === (device === 'iPhone' ? 'home' : 'entry') && +s.dot > 0.7 && s.n === 4, JSON.stringify(s));
      ok(!errors.length, errors.join(' | '));
    },
    ['iPhone', 'Mac'],
    null,
    { motion: true }
  );

  test('Suche findet auch die Fragen über den Einträgen', async ({ page }) => {
    await seed(page, list(3));
    const n = await page.evaluate(() => {
      S.entries[1].prompt = { text: 'Was klang heute nach Meer?' };
      deskSearch(true);
      $('dq').value = 'nach meer';
      dqRun();
      return S.deskHits.map((e) => e.id).join();
    });
    ok(n === 't1', 'Treffer: ' + n);
  });
};
