// K · Zeilen springen beim Schreiben: Umbrüche oberhalb der Schreibzeile bleiben beim Tippen stehen; Anrede ändert
// sich nie mit der Textlänge
export default (test0, h) => {
  // alle Umbruch-Tests gehören zu den Kernabläufen
  const test = (n, f, d, k, o = {}) => test0(n, f, d, k, { core: true, ...o });
  const { ok, newEntryViaUI } = h;
  // Zeilenanfänge (Zeichenindex) je Absatz-div, gemessen über Range-Rechtecke
  const breaks = (page) =>
    page.evaluate(() =>
      [...document.getElementById('eBody').children].map((d) => {
        const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT),
          r = document.createRange(),
          out = [];
        let n,
          i = 0,
          top = null;
        while ((n = w.nextNode()))
          for (let k = 0; k < n.data.length; k++, i++) {
            r.setStart(n, k);
            r.setEnd(n, k + 1);
            const q = r.getClientRects()[0];
            if (!q) continue;
            const t = Math.round(q.top);
            if (top === null || t > top + 2) {
              out.push(i);
              top = t;
            }
          }
        return out;
      })
    );
  const TEXT =
    'Heute war ein langer und stiller Tag am Deich, der Wind kam aus Westen und trug den Geruch von Salz und nassem Gras herüber. Ich bin bis zum Leuchtturm gegangen, habe mich auf die Bank gesetzt und lange auf das Wasser geschaut, ohne an irgendetwas Bestimmtes zu denken. Später gab es Tee mit Kandis und ein Stück Butterkuchen, und die Dämmerung kam früher als erwartet.';

  test('Umbruch: Schreibfeld ohne pretty und Silbentrennung (auch ohne Fokus)', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.keyboard.type('Liebes Tagebuch');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Ein Satz.');
    const get = () =>
      page.evaluate(() => {
        const b = document.getElementById('eBody'),
          d = b.children[1],
          c = getComputedStyle(b),
          e = getComputedStyle(d);
        return [c.textWrapMode || c.textWrap, c.hyphens, e.textWrapStyle || e.textWrap, e.hyphens].join('|');
      });
    const a = await get();
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(200);
    const b = await get();
    ok(
      !/pretty|balance/.test(a) && a.split('|')[1] === 'manual' && a.split('|')[3] === 'manual' && a === b,
      'Umbruch-Stil: ' + a + ' / ' + b
    );
  });

  test('Umbruch: Wort für Wort tippen – Zeilen oberhalb ändern sich nie; Anrede bleibt gleich', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.keyboard.type('Liebes Tagebuch');
    await page.keyboard.press('Enter');
    const anrede = () =>
      page.evaluate(() => {
        const f = document.getElementById('eBody').children[0],
          c = getComputedStyle(f),
          r = f.getBoundingClientRect();
        return [c.fontSize, c.fontStyle, c.lineHeight, Math.round(r.height)].join('|');
      });
    const a0 = await anrede();
    let prev = null;
    for (const w of TEXT.split(' ')) {
      await page.keyboard.type(w + ' ');
      const b = (await breaks(page))[1] || [];
      if (prev) {
        const done = prev.slice(0, Math.max(0, prev.length - 1));
        ok(
          JSON.stringify(b.slice(0, done.length)) === JSON.stringify(done),
          'Umbruch oberhalb verändert nach „' + w + '“: ' + JSON.stringify(prev) + ' → ' + JSON.stringify(b)
        );
      }
      prev = b;
    }
    ok(prev.length >= 3, 'zu wenige Zeilen getestet: ' + prev.length);
    ok((await anrede()) === a0, 'Anrede ändert sich mit der Textlänge: ' + a0 + ' → ' + (await anrede()));
  });
};
