// schreiben-6 (02.12.2026): ruhiges Schreiben – nichts springt, Datum steht, direkt lostippen, Live-Zeile
export default (test, h) => {
  const { ok, newEntryViaUI } = h;
  const caretY = (page) => page.evaluate(() => { // Lage der Schreibmarke: Mac eigene Marke, iPhone Zeilenmitte der Auswahl
    const c = document.querySelector('.ecaret.on'); if (c) { const r = c.getBoundingClientRect(); return Math.round((r.top + r.height / 2) * 10) / 10; }
    const s = getSelection(), rg = s.getRangeAt(0), rs = rg.getClientRects(); let n = rg.startContainer; if (n.nodeType === 3) n = n.parentElement;
    const r = rs.length && rs[0].height ? rs[0] : n.getBoundingClientRect(); return Math.round((r.top + r.height / 2) * 10) / 10;
  });

  test('Schreiben: neuer Absatz rutscht beim ersten Buchstaben nicht nach (Lage nach Enter = Lage nach dem Buchstaben)', async ({ page, device }) => {
    await newEntryViaUI(page, device); await page.keyboard.type('Erste Zeile'); await page.waitForTimeout(300);
    const bad = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Enter'); await page.waitForTimeout(device === 'Mac' ? 420 : 150);
      const a = await caretY(page); await page.keyboard.type('W'); await page.waitForTimeout(device === 'Mac' ? 420 : 150);
      const b = await caretY(page); if (Math.abs(a - b) > 0.6) bad.push([i, a, b]);
      await page.keyboard.type('eiter im Text, Absatz ' + i);
    }
    ok(!bad.length, 'Schreibzeile springt beim ersten Buchstaben: ' + JSON.stringify(bad));
  });

  test('Schreiben: Schreibmaschine – ab der Mitte bleibt die Zeile auf halber Höhe, Randspalte steht fest', async ({ page }) => {
    await page.keyboard.press('Control+n'); await page.waitForTimeout(900); await page.locator('#eBody').click();
    const d0 = await page.evaluate(() => document.querySelector('.entry .edate').getBoundingClientRect().top);
    const t = 'Heute war ein ruhiger Tag, und ich habe lange darüber nachgedacht, was mich gerade beschäftigt. ';
    const ys = [];
    for (let i = 0; i < 14; i++) { await page.keyboard.type(t, { delay: 2 }); await page.keyboard.press('Enter'); await page.waitForTimeout(320);
      ys.push(await page.evaluate(() => { const v = document.getElementById('entry').getBoundingClientRect(), c = document.querySelector('.ecaret').getBoundingClientRect(); return { y: (c.top + c.height / 2 - v.top) / v.height, st: document.getElementById('entry').scrollTop }; })); }
    const r = await page.evaluate(() => ({ d: document.querySelector('.entry .edate').getBoundingClientRect().top, lh: parseFloat(getComputedStyle(document.getElementById('eBody')).lineHeight), h: document.getElementById('entry').clientHeight, pt: document.querySelectorAll('.pageturn').length }));
    const after = ys.filter((x) => x.st > 0);
    ok(after.length >= 3, 'Papier hat sich nie gehoben: ' + JSON.stringify(ys));
    ok(after.every((x) => Math.abs(x.y - 0.5) * r.h < r.lh * 0.9), 'Schreibzeile nicht auf halber Höhe: ' + JSON.stringify(after));
    ok(Math.abs(r.d - d0) < 0.5, 'Randspalte bewegt sich: ' + d0 + ' → ' + r.d);
    ok(!r.pt, 'Umblätter-Kopie da');
  }, ['Mac'], null, { motion: true });

  test('Schreiben: direkt lostippen – Schreibmarke steht nach dem Start im Blatt, Taste aus der Liste landet im Blatt', async ({ page }) => {
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => document.activeElement === document.getElementById('eBody') && !S.cur.id), 'nach dem Start nicht im neuen Blatt: ' + await page.evaluate(() => document.activeElement && document.activeElement.id));
    await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#list .row, #sidecal .dot'); if (r && r.focus) r.focus(); });
    await page.keyboard.type('Hallo'); await page.waitForTimeout(500);
    ok(await page.evaluate(() => S.cur.title === 'Hallo' && document.activeElement === document.getElementById('eBody')), 'Text landete nicht im Blatt: ' + await page.evaluate(() => S.cur.title));
    // nicht in der Suche
    await page.keyboard.press('Control+f'); await page.waitForTimeout(400); await page.keyboard.type('xy'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => S.cur.title === 'Hallo' && document.getElementById('dq').value === 'xy'), 'Suche schrieb ins Blatt');
  }, ['Mac']);

  test('Schreiben: kein Heute-Kasten im Kalender; Live-Zeile erscheint mit dem ersten Zeichen, schreibt mit, geht beim Leeren', async ({ page }) => {
    await h.seed(page, [{ id: 'alt1', date: '2026-11-02', title: 'Alt', text: 'Ein älterer Eintrag' }]); await page.waitForTimeout(400);
    await page.keyboard.press('Control+n'); await page.waitForTimeout(800); await page.locator('#eBody').click();
    ok(await page.evaluate(() => !document.getElementById('todaySheet') && !document.querySelector('#list .todaycard')), 'Heute-Kasten noch da');
    await page.keyboard.type('Guten Abend'); await page.keyboard.press('Enter'); await page.keyboard.type('Heute war schön'); await page.waitForTimeout(900);
    const id = await page.evaluate(() => S.cur.id); ok(id, 'keine ID');
    const r = await page.evaluate((id) => { const row = document.querySelector('#list .row[data-id="' + id + '"]'); return { row: !!row, first: row === document.querySelector('#list .row'), ex: row ? row.querySelector('.ex').textContent : '', dot: !!document.querySelector('#sidecal [data-key="' + S.cur.date + '"].has, #sidecal [data-key="' + S.cur.date + '"] .has') || S.byDate.has(S.cur.date) }; }, id);
    ok(r.row && r.first && r.dot, 'Live-Zeile fehlt: ' + JSON.stringify(r));
    await page.keyboard.type(' und ruhig'); await page.waitForTimeout(150);
    ok(await page.evaluate((id) => /und ruhig/.test(document.querySelector('#list .row[data-id="' + id + '"] .ex').textContent), id), 'Kartentext schreibt nicht mit');
    await page.keyboard.press('Meta+a'); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace'); await page.waitForTimeout(900);
    ok(await page.evaluate((id) => !document.querySelector('#list .row[data-id="' + id + '"]'), id), 'Live-Zeile bleibt beim Leeren');
  }, ['Mac']);
};
