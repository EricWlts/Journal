// schreiben-6 (02.12.2026): ruhiges Schreiben – nichts springt, Datum steht, direkt lostippen, Live-Zeile
export default (test, h) => {
  const { ok, newEntryViaUI } = h;
  const caretY = (page) =>
    page.evaluate(() => {
      // Lage der Schreibmarke: Mac eigene Marke, iPhone Zeilenmitte der Auswahl
      const c = document.querySelector('.ecaret.on');
      if (c) {
        const r = c.getBoundingClientRect();
        return Math.round((r.top + r.height / 2) * 10) / 10;
      }
      const s = getSelection(),
        rg = s.getRangeAt(0),
        rs = rg.getClientRects();
      let n = rg.startContainer;
      if (n.nodeType === 3) n = n.parentElement;
      const r = rs.length && rs[0].height ? rs[0] : n.getBoundingClientRect();
      return Math.round((r.top + r.height / 2) * 10) / 10;
    });

  test('Schreiben: neuer Absatz rutscht beim ersten Buchstaben nicht nach (Lage nach Enter = Lage nach dem Buchstaben)', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.keyboard.type('Erste Zeile');
    await page.waitForTimeout(300);
    const bad = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(device === 'Mac' ? 420 : 150);
      const a = await caretY(page);
      await page.keyboard.type('W');
      await page.waitForTimeout(device === 'Mac' ? 420 : 150);
      const b = await caretY(page);
      if (Math.abs(a - b) > 0.6) bad.push([i, a, b]);
      await page.keyboard.type('eiter im Text, Absatz ' + i);
    }
    ok(!bad.length, 'Schreibzeile springt beim ersten Buchstaben: ' + JSON.stringify(bad));
  });

  // feinschliff-7: die Unterkante der Schreibzeile bleibt bei 70 % der sichtbaren Blatthöhe (vorher 50 %), Papier gleitet 380 ms
  const lineBottoms = async (page, n) => {
    const t = 'Heute war ein ruhiger Tag, und ich habe lange darüber nachgedacht, was mich gerade beschäftigt. ';
    const ys = [];
    for (let i = 0; i < n; i++) {
      await page.keyboard.type(t, { delay: 2 });
      await page.keyboard.press('Enter');
      await page.waitForTimeout(470);
      ys.push(
        await page.evaluate(() => {
          const e = document.getElementById('entry'),
            v = e.getBoundingClientRect(),
            c = document.querySelector('.ecaret').getBoundingClientRect(),
            lh = parseFloat(getComputedStyle(document.getElementById('eBody')).lineHeight);
          return {
            b: Math.round((c.top + c.height / 2 + lh / 2 - v.top) * 10) / 10,
            h: e.clientHeight,
            vb: v.bottom,
            cb: c.top + c.height / 2 + lh / 2,
            st: e.scrollTop
          };
        })
      );
    }
    return ys;
  };
  test(
    'Schreiben: Schreibmaschine – ab 70 % bleibt die Unterkante der Zeile bei 70 % der Höhe, Randspalte steht fest',
    async ({ page }) => {
      await page.keyboard.press('Control+n');
      await page.waitForTimeout(900);
      await page.locator('#eBody').click();
      const d0 = await page.evaluate(() => document.querySelector('.entry .edate').getBoundingClientRect().top);
      const ys = await lineBottoms(page, 16);
      const r = await page.evaluate(() => ({
        d: document.querySelector('.entry .edate').getBoundingClientRect().top,
        pt: document.querySelectorAll('.pageturn').length
      }));
      const after = ys.filter((x) => x.st > 0),
        before = ys.filter((x) => x.st === 0);
      ok(after.length >= 3, 'Papier hat sich nie gehoben: ' + JSON.stringify(ys));
      ok(
        before.every((x) => x.b <= x.h * 0.7 + 2),
        'Papier ruhte, obwohl die Zeile unter 70 % stand: ' + JSON.stringify(before)
      );
      ok(
        after.every((x) => Math.abs(x.b - x.h * 0.7) <= 2),
        'Unterkante der Schreibzeile nicht bei 70 % ± 2 px: ' + JSON.stringify(after.map((x) => [x.b, x.h * 0.7]))
      );
      ok(Math.abs(r.d - d0) < 0.5, 'Randspalte bewegt sich: ' + d0 + ' → ' + r.d);
      ok(!r.pt, 'Umblätter-Kopie da');
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'Schreiben: bei 600 px Fensterhöhe liegt die Schreibzeile vollständig über der unteren Maske (90 px)',
    async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 600 });
      await page.waitForTimeout(300);
      await page.keyboard.press('Control+n');
      await page.waitForTimeout(900);
      await page.locator('#eBody').click();
      const ys = await lineBottoms(page, 10);
      ok(ys.filter((x) => x.st > 0).length >= 2, 'Papier hat sich bei 600 px nie gehoben');
      ok(
        ys.every((x) => x.cb <= x.vb - 90),
        'Schreibzeile reicht in die untere Maske: ' + JSON.stringify(ys.map((x) => [Math.round(x.cb), x.vb]))
      );
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'Schreiben: direkt lostippen – Schreibmarke steht nach dem Start im Blatt, Taste aus der Liste landet im Blatt',
    async ({ page }) => {
      await page.waitForTimeout(500);
      ok(
        await page.evaluate(() => document.activeElement === document.getElementById('eBody') && !S.cur.id),
        'nach dem Start nicht im neuen Blatt: ' +
          (await page.evaluate(() => document.activeElement && document.activeElement.id))
      );
      await page.evaluate(() => {
        document.activeElement.blur();
        const r = document.querySelector('#list .row, #sidecal .dot');
        if (r && r.focus) r.focus();
      });
      await page.keyboard.type('Hallo');
      await page.waitForTimeout(500);
      ok(
        await page.evaluate(
          () => S.cur.title === 'Hallo' && document.activeElement === document.getElementById('eBody')
        ),
        'Text landete nicht im Blatt: ' + (await page.evaluate(() => S.cur.title))
      );
      // nicht in der Suche
      await page.keyboard.press('Control+f');
      await page.waitForTimeout(400);
      await page.keyboard.type('xy');
      await page.waitForTimeout(300);
      ok(
        await page.evaluate(() => S.cur.title === 'Hallo' && document.getElementById('dq').value === 'xy'),
        'Suche schrieb ins Blatt'
      );
    },
    ['Mac']
  );

  test(
    'Schreiben: kein Heute-Kasten im Kalender; Live-Zeile erscheint mit dem ersten Zeichen, schreibt mit, geht beim Leeren',
    async ({ page }) => {
      await h.seed(page, [{ id: 'alt1', date: '2026-11-02', title: 'Alt', text: 'Ein älterer Eintrag' }]);
      await page.waitForTimeout(400);
      await page.keyboard.press('Control+n');
      await page.waitForTimeout(800);
      await page.locator('#eBody').click();
      ok(
        await page.evaluate(
          () => !document.getElementById('todaySheet') && !document.querySelector('#list .todaycard')
        ),
        'Heute-Kasten noch da'
      );
      await page.keyboard.type('Guten Abend');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Heute war schön');
      await page.waitForTimeout(900);
      const id = await page.evaluate(() => S.cur.id);
      ok(id, 'keine ID');
      const r = await page.evaluate((id) => {
        const row = document.querySelector('#list .row[data-id="' + id + '"]');
        return {
          row: !!row,
          first: row === document.querySelector('#list .row'),
          ex: row ? row.querySelector('.ex').textContent : '',
          dot:
            !!document.querySelector(
              '#sidecal [data-key="' + S.cur.date + '"].has, #sidecal [data-key="' + S.cur.date + '"] .has'
            ) || S.byDate.has(S.cur.date)
        };
      }, id);
      ok(r.row && r.first && r.dot, 'Live-Zeile fehlt: ' + JSON.stringify(r));
      await page.keyboard.type(' und ruhig');
      await page.waitForTimeout(150);
      ok(
        await page.evaluate(
          (id) => /und ruhig/.test(document.querySelector('#list .row[data-id="' + id + '"] .ex').textContent),
          id
        ),
        'Kartentext schreibt nicht mit'
      );
      await page.keyboard.press('Meta+a');
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Backspace');
      await page.waitForTimeout(900);
      ok(
        await page.evaluate((id) => !document.querySelector('#list .row[data-id="' + id + '"]'), id),
        'Live-Zeile bleibt beim Leeren'
      );
    },
    ['Mac']
  );
};
