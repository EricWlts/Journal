// frage-15 (22.12.2026): Die Schreibmarke bewegt sich nur, wenn Eric sie bewegt oder tippt – und die gezeichnete Marke steht immer dort, wo der
// nächste Buchstabe erscheint
export default (test, h) => {
  const { ok, newEntryViaUI, waitSaved } = h;
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };
  // Mitte und linke Kante der gezeichneten Marke
  const mark = (page) =>
    page.evaluate(() => {
      const c = document.querySelector('.ecaret'),
        r = c.getBoundingClientRect();
      return { on: c.classList.contains('on'), x: r.left, y: r.top + r.height / 2 };
    });
  // Lage des Zeichens vor der Schreibmarke (gerade getippt)
  const typed = (page) =>
    page.evaluate(() => {
      const g = getSelection().getRangeAt(0),
        q = document.createRange();
      q.setStart(g.startContainer, g.startOffset - 1);
      q.setEnd(g.startContainer, g.startOffset);
      const r = [...q.getClientRects()].pop();
      return { x: r.left, y: r.top + r.height / 2 };
    });
  // Text vor der Schreibmarke, wie ihn die App liest
  const before = (page) =>
    page.evaluate(() => {
      const g = getSelection().getRangeAt(0),
        b = document.getElementById('eBody'),
        q = document.createRange();
      q.setStart(b, 0);
      q.setEnd(g.startContainer, g.startOffset);
      return q.toString();
    });
  // Marke merken, Buchstaben tippen, vergleichen: stand sie dort, wo er erschien?
  const check = async (page, what, ch = 'n') => {
    await page.waitForTimeout(160);
    const m = await mark(page);
    await page.keyboard.type(ch);
    await page.waitForTimeout(160);
    const t = await typed(page);
    ok(m.on, what + ': keine Marke');
    ok(
      Math.abs(m.y - t.y) < 4 && Math.abs(m.x - t.x) < 4,
      what + ': Marke ' + JSON.stringify(m) + ', Buchstabe ' + JSON.stringify(t)
    );
  };

  test(
    'Cursor: Umschalt+Enter – die Marke steht sofort in der neuen Zeile',
    async ({ page }) => {
      await newEntryViaUI(page, 'Mac');
      await page.keyboard.type('Erste Zeile im Absatz');
      await page.keyboard.press('Shift+Enter');
      await check(page, 'nach Umschalt+Enter');
      await page.keyboard.press('Shift+Enter');
      await page.keyboard.press('Shift+Enter');
      await check(page, 'nach zweimal Umschalt+Enter');
      // so, wie Safari und ein wieder geöffneter Eintrag es ablegen: <br> statt Zeilenumbruch-Zeichen
      for (const [full, off, name] of [
        ['Oben\u2028', 1, 'neue Zeile am Ende'],
        ['Oben\u2028\u2028unten', 2, 'leere Zeile mittendrin'],
        ['Oben\u2028\u2028unten', 3, 'vor dem Text nach der leeren Zeile']
      ]) {
        await page.evaluate(
          ([full, off]) => {
            setBody(full);
            getSelection().collapse(document.getElementById('eBody').firstChild, off + 1 - (off === 3 ? 1 : 0));
          },
          [full, off]
        );
        await check(page, name);
      }
    },
    ['Mac']
  );

  test(
    'Cursor: weicher Umbruch – vor dem ersten Wort der Zeile steht die Marke in dieser Zeile, nicht am Ende der davor',
    async ({ page }) => {
      await newEntryViaUI(page, 'Mac');
      const o = await page.evaluate(() => {
        setBody(
          'Heute war ein ruhiger Tag, und ich habe lange darüber nachgedacht, was mich gerade beschäftigt und trägt.'
        );
        const t = document.getElementById('eBody').firstChild.firstChild,
          q = document.createRange();
        let y = null;
        for (let i = 0; i < t.length; i++) {
          if (t.data[i] === ' ') continue;
          q.setStart(t, i);
          q.setEnd(t, i + 1);
          const r = q.getClientRects()[0];
          if (y !== null && r.top > y + 8) {
            getSelection().collapse(t, i);
            return { i, x: r.left, y: r.top + r.height / 2 };
          }
          y = r.top;
        }
        return null;
      });
      ok(o, 'kein Umbruch im Beispieltext');
      await page.waitForTimeout(160);
      const m = await mark(page);
      ok(
        Math.abs(m.y - o.y) < 4 && Math.abs(m.x - o.x) < 4,
        'Marke ' + JSON.stringify(m) + ', Wort ' + JSON.stringify(o)
      );
      // Emoji: davor und dahinter
      await page.evaluate(() => {
        setBody('Schön 🌅 heute');
        getSelection().collapse(document.getElementById('eBody').firstChild.firstChild, 8);
      });
      await check(page, 'nach dem Emoji');
    },
    ['Mac']
  );

  /* ---------- Abgleich beim Tippen ---------- */
  const other = (id, title) =>
    JSON.stringify({
      id,
      date: day(3),
      created: day(3) + 'T10:00:00.000Z',
      modified: new Date().toISOString(),
      title,
      text: 'vom anderen Gerät',
      photos: [],
      source: 'app'
    });
  test(
    'Cursor: Abgleich speichert, während ich tippe – Blatt und Marke bleiben (Eintrag vom anderen Gerät kommt dazu)',
    async ({ page, device, mock }) => {
      await newEntryViaUI(page, device);
      await page.keyboard.type('Anfang Ende');
      await waitSaved(page);
      await page.waitForFunction(() => !S.cur._dirty && !Sync.busy, null, { timeout: 9000 });
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
      await page.evaluate(() => {
        // langsames Speichern: genau darin wird getippt
        const o = DB.putMany.bind(DB);
        window.__in = false;
        DB.putMany = async (s, v) => {
          window.__in = true;
          await new Promise((r) => setTimeout(r, 700));
          return o(s, v);
        };
        document.getElementById('eBody').firstChild.__same = true;
      });
      mock.put('entries/eanders1.json', other('eanders1', 'Anders'));
      await page.evaluate(() => {
        Sync.run();
      });
      await page.waitForFunction(() => window.__in, null, { timeout: 8000 });
      await page.keyboard.type('MITTE ', { delay: 20 });
      await page.waitForFunction(() => !Sync.busy, null, { timeout: 9000 });
      await page.keyboard.type('x');
      const r = await page.evaluate(() => ({
        body: document.getElementById('eBody').textContent,
        same: !!document.getElementById('eBody').firstChild.__same,
        neu: S.entries.some((e) => e.id === 'eanders1')
      }));
      ok(r.neu, 'fremder Eintrag kam nicht an');
      ok(r.body === 'Anfang MITTE xEnde', 'Text gerissen: ' + r.body);
      ok(r.same, 'Blatt wurde neu aufgebaut');
      ok((await before(page)) === 'Anfang MITTE x', 'Marke sprang: ' + (await before(page)));
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  test(
    'Cursor: Blatt steht nur offen (Marke darin) – neuere Fassung vom anderen Gerät kommt an, Marke bleibt beim selben Wort',
    async ({ page, device, mock }) => {
      await newEntryViaUI(page, device);
      await page.keyboard.type('Titel');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Zweite Zeile');
      const [e] = await waitSaved(page);
      await page.waitForFunction(() => S.cur.id && !S.cur._dirty && !Sync.busy && S.cur.text === 'Zweite Zeile', null, {
        timeout: 9000
      });
      for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft'); // vor „Zeile“
      await page.waitForTimeout(5200); // nur lesen, nicht tippen
      const f = JSON.parse(mock.files().get('entries/' + e.id + '.json'));
      mock.put(
        'entries/' + e.id + '.json',
        JSON.stringify(
          Object.assign(f, {
            text: 'Am iPhone ergänzt\nZweite Zeile, länger',
            modified: new Date().toISOString()
          })
        )
      );
      await page.evaluate(() => Sync.run());
      await page.waitForFunction(() => !Sync.busy, null, { timeout: 8000 });
      const r = await page.evaluate(() => ({ text: S.cur.text, trash: S.trash.map((x) => x.text) }));
      ok(r.text === 'Am iPhone ergänzt\nZweite Zeile, länger', 'neuere Fassung verworfen: ' + JSON.stringify(r));
      ok(!r.trash.length, 'unnötige Kopie im Papierkorb: ' + JSON.stringify(r.trash));
      ok(/Zweite $/.test(await before(page)), 'Marke nicht beim selben Wort: ' + (await before(page)));
      ok(await page.evaluate(() => document.activeElement === document.getElementById('eBody')), 'Fokus verloren');
    },
    ['iPhone', 'Mac'],
    null,
    { sync: true }
  );

  /* ---------- Fenster wechseln, Klick, Bearbeiten ---------- */
  test('Cursor: Fenster oder App wechseln und zurück – die Marke bleibt, auch ganz am Anfang', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.keyboard.type('Eins zwei');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Drei');
    const away = () =>
      page.evaluate(async () => {
        // so meldet es der Browser: das Feld bleibt activeElement
        const b = document.getElementById('eBody');
        b.dispatchEvent(new FocusEvent('blur'));
        window.dispatchEvent(new Event('blur'));
        await new Promise((r) => setTimeout(r, 700));
        window.dispatchEvent(new Event('focus'));
        b.dispatchEvent(new FocusEvent('focus'));
        await new Promise((r) => setTimeout(r, 60));
      });
    await page.evaluate(() => getSelection().collapse(document.getElementById('eBody').firstChild.firstChild, 0));
    await away();
    ok((await before(page)) === '', 'Marke sprang vom Anfang weg: „' + (await before(page)) + '“');
    await page.evaluate(() => getSelection().collapse(document.getElementById('eBody').firstChild.firstChild, 4));
    await away();
    ok((await before(page)) === 'Eins', 'Marke sprang aus der Mitte: „' + (await before(page)) + '“');
    // erste Zeile ohne eigenen Absatz (legt der Browser manchmal so an)
    await page.evaluate(() => {
      const b = document.getElementById('eBody');
      b.innerHTML = 'Lose Zeile<div>Zwei</div>';
      getSelection().collapse(b.lastChild.firstChild, 2);
    });
    await away();
    ok((await before(page)) === 'Lose ZeileZw', 'Umbau beim Fensterwechsel: „' + (await before(page)) + '“');
  });

  test(
    'Cursor: schneller Klick mitten in den Text direkt nach dem Öffnen gilt',
    async ({ page }) => {
      await h.seed(page, [
        {
          id: 'ek1',
          date: day(1),
          title: 'Guten Abend',
          text: 'Ein paar Worte stehen hier, damit man hineinklicken kann.'
        },
        { id: 'ek2', date: day(2), title: 'Morgens', text: 'Ein anderer Text, auch lang genug für einen Klick.' }
      ]);
      await page.waitForTimeout(300);
      await page.locator('#list .row[data-id="ek1"]').click();
      await page.waitForFunction(() => S.cur && S.cur.id === 'ek1', null, { polling: 5 });
      const p = await page.evaluate(() => {
        const t = document.getElementById('eBody').children[1].firstChild,
          q = document.createRange();
        q.setStart(t, 14);
        q.setEnd(t, 15);
        const r = q.getClientRects()[0];
        return { x: r.left + 1, y: r.top + r.height / 2 };
      });
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(1100);
      const b = await before(page);
      ok(b === 'Guten AbendEin paar Worte', 'Marke steht nicht am Klick: „' + b + '“');
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test('Cursor: Einfügen, Löschen über Absätze, Rückgängig – Marke und Text stimmen', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    const body = () => page.evaluate(() => bodyText(document.getElementById('eBody')));
    const paste = (t) =>
      page.evaluate((t) => {
        const d = new DataTransfer();
        d.setData('text/plain', t);
        document
          .getElementById('eBody')
          .dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
      }, t);
    await page.keyboard.type('Vorher nachher');
    for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowLeft');
    await paste('eins\nzwei\n\ndrei ');
    await page.waitForTimeout(80);
    await page.keyboard.type('X');
    ok((await body()) === 'Vorher eins\nzwei\n\ndrei Xnachher', 'Einfügen: ' + JSON.stringify(await body()));
    // über mehrere Absätze markieren und löschen
    await page.evaluate(() => {
      const b = document.getElementById('eBody'),
        w = document.createTreeWalker(b, 4);
      let n, a, z;
      while ((n = w.nextNode())) {
        if (n.data.includes('eins')) a = [n, n.data.indexOf('eins')];
        if (n.data.includes('drei')) z = [n, n.data.indexOf('drei')];
      }
      const r = document.createRange();
      r.setStart(...a);
      r.setEnd(...z);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    });
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(80);
    await page.keyboard.type('_');
    ok((await body()) === 'Vorher _drei Xnachher', 'Löschen: ' + JSON.stringify(await body()));
    // alles löschen und zurückholen
    const all = await body();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(80);
    ok((await body()).trim() === '', 'nicht leer');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(80);
    ok((await body()) === all, 'Rückgängig nach Alles-Löschen: ' + JSON.stringify(await body()));
    ok(
      await page.evaluate(() => fullOf(S.cur) === bodyText(document.getElementById('eBody'))),
      'Eintrag und Blatt verschieden'
    );
  });

  test('Cursor: Diktat und Autokorrektur – während der Eingabe wird das Feld nicht umgebaut', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    const r = await page.evaluate(() => {
      const b = document.getElementById('eBody');
      b.textContent = '';
      const t = document.createTextNode('');
      b.appendChild(t);
      getSelection().collapse(t, 0);
      const ev = (type, comp) =>
        b.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: comp, inputType: type }));
      ev('insertCompositionText', true); // leerer Zwischenstand
      const kept = b.firstChild === t;
      t.data = 'Diktiert';
      ev('insertCompositionText', true);
      return { kept, still: b.firstChild === t, title: S.cur.title };
    });
    ok(r.kept && r.still, 'Feld mitten in der Eingabe umgebaut: ' + JSON.stringify(r));
    ok(r.title === 'Diktiert', 'Text nicht übernommen: ' + r.title);
  });

  test(
    'Cursor: iPhone – das Blatt rückt nur beim Zeilenwechsel, in einem Schritt, nicht bei jedem Buchstaben',
    async ({ page }) => {
      await newEntryViaUI(page, 'iPhone');
      await page.keyboard.type('Heute war ein ruhiger Tag.');
      for (let i = 0; i < 26; i++) await page.keyboard.press('Enter');
      await page.waitForTimeout(700);
      const n = await page.evaluate(async () => {
        const v = document.getElementById('entry'),
          o = v.scrollBy.bind(v);
        window.__smooth = 0;
        v.scrollBy = (...a) => {
          window.__smooth++;
          return o(...a);
        };
        window.__ys = [v.scrollTop];
        v.addEventListener('scroll', () => window.__ys.push(v.scrollTop));
        return v.scrollTop;
      });
      ok(n > 0, 'Blatt ist nicht gescrollt – Test greift nicht');
      await page.keyboard.type('kurz und gut', { delay: 30 });
      await page.waitForTimeout(400);
      const a = await page.evaluate(() => ({ s: window.__smooth, ys: [...new Set(window.__ys)] }));
      ok(!a.s, 'weiches Scrollen beim Tippen: ' + a.s + '×');
      ok(a.ys.length === 1, 'Blatt bewegt sich innerhalb der Zeile: ' + JSON.stringify(a.ys));
      await page.keyboard.press('Shift+Enter');
      await page.waitForTimeout(300);
      const b = await page.evaluate(() => {
        const v = document.getElementById('entry').getBoundingClientRect(),
          g = getSelection().getRangeAt(0),
          p = caretPoint(g);
        return { end: p && p.top + p.h, bottom: Math.min(v.bottom, visualViewport.height) };
      });
      ok(b.end && b.end <= b.bottom - 20, 'neue Zeile liegt unter dem Rand: ' + JSON.stringify(b));
    },
    ['iPhone']
  );
};
