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
  //#next
};
