// Feinschliff: Fokus bei reduzierter Bewegung, heute im dunklen Kopf, Auszug, Impuls-Lücke, Tastatur-Fokusrahmen
export default (test, h) => {
  const { ok, newEntryViaUI } = h;

  test('Feinschliff: visibility geht bei reduzierter Bewegung nie verzögert über', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const bad = [];
      for (const id of ['entry', 'eBody']) {
        const cs = getComputedStyle(document.getElementById(id));
        const p = cs.transitionProperty.split(',').map((x) => x.trim());
        if (p.includes('all') || p.includes('visibility'))
          bad.push(id + ':' + cs.transitionProperty + ' ' + cs.transitionDuration);
      }
      return { bad, tr: getComputedStyle(document.getElementById('eBody')).transitionProperty.includes('opacity') };
    });
    ok(!r.bad.length || r.bad.every((b) => /^entry:/.test(b)), 'visibility/all im Übergang: ' + r.bad.join(' | '));
    ok(r.tr, 'opacity-Übergang fehlt auf #eBody');
  });

  test('Feinschliff: heute ohne Eintrag im dunklen Kopf ist hell', async ({ page }) => {
    const r = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.dark .is-today .dot, .dark .is-missed .dot').forEach((d) => {
        out.push([d.parentElement.className, getComputedStyle(d).color]);
      });
      return out;
    });
    const t = r.filter((x) => /is-today/.test(x[0]));
    ok(t.length, 'kein heutiger Tag ohne Eintrag gefunden');
    ok(
      t.every((x) => x[1] === 'rgb(244, 239, 229)'),
      'Farbe heute: ' + JSON.stringify(t)
    );
  });

  test('Feinschliff: Auszug endet nie auf „.…“', async ({ page }) => {
    const r = await page.evaluate(() => {
      const mk = (t) => excerptOf({ title: 'T', text: t });
      const long = 'Das ist ein ganz normaler Satz über den Tag. '.repeat(10);
      const edge =
        'a'.repeat(100) +
        ' ' +
        'b'.repeat(38) +
        '. Danach kommt noch viel mehr Text, der weit über die Grenze hinausgeht und lang ist.';
      return [mk(long), mk(edge), mk('Kurz und gut.')];
    });
    for (const s of r.slice(0, 2)) ok(s.endsWith('…') && !/[.,;:–-]…$/.test(s) && s.length <= 141, 'Auszug: ' + s);
    ok(r[2] === 'Kurz und gut.', 'kurzer Text verändert: ' + r[2]);
  });

  test('Feinschliff: Impuls bleibt beim Losschreiben stehen – nichts rückt, keine Lücke', async ({ page, device }) => {
    await newEntryViaUI(page, device);
    await page.waitForFunction(
      () => !document.getElementById('eImp').hidden && document.getElementById('eImpT').textContent.length > 3,
      null,
      { timeout: 4000 }
    );
    await page.waitForTimeout(900);
    const pos = () =>
      page.evaluate(() => ({
        b: document.getElementById('eBody').getBoundingClientRect().top + document.getElementById('entry').scrollTop,
        i: document.getElementById('eImp').getBoundingClientRect().height,
        gap:
          document.getElementById('eBody').getBoundingClientRect().top -
          document.getElementById('eImp').getBoundingClientRect().bottom,
        wr: document.getElementById('eImp').classList.contains('wr')
      }));
    const a = await pos();
    await page.keyboard.type('Hallo');
    await page.waitForTimeout(1200);
    const z = await pos();
    ok(z.wr, 'Impuls tritt beim Schreiben nicht zurück');
    ok(
      Math.abs(z.b - a.b) < 0.6 && Math.abs(z.i - a.i) < 0.6,
      'Text/Impuls rückt beim Losschreiben: ' + JSON.stringify({ a, z })
    );
    ok(a.gap > 20 && a.gap < 48, 'Abstand Impuls → Text ungewöhnlich: ' + a.gap);
  });

  test('Feinschliff: Umschalt+Enter = neue Zeile im selben Absatz (bleibt nach Neuaufbau erhalten)', async ({
    page,
    device
  }) => {
    await newEntryViaUI(page, device);
    await page.waitForTimeout(400);
    await page.keyboard.type('Hallo');
    await page.keyboard.press('Enter');
    await page.keyboard.type('eins');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('zwei');
    await page.keyboard.press('Enter');
    await page.keyboard.type('drei');
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const b = document.getElementById('eBody'),
        t1 = bodyText(b);
      setBody(t1);
      return { t1, t2: bodyText(b), divs: b.children.length };
    });
    ok(r.t1 === 'Hallo\neins\u2028zwei\ndrei', 'Text falsch: ' + JSON.stringify(r.t1));
    ok(r.t2 === r.t1 && r.divs === 3, 'nach Neuaufbau anders: ' + JSON.stringify(r));
  });

  test('Feinschliff: leer getippter Eintrag verschwindet sofort aus Liste und Kalender', async ({ page, device }) => {
    await h.seed(page, [{ id: 'alt1', date: '2026-11-02', title: 'Alt', text: 'Ein älterer Eintrag' }]);
    await page.waitForTimeout(300);
    await newEntryViaUI(page, device);
    await page.waitForTimeout(300);
    await page.keyboard.type('Hallo');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Etwas Text');
    await page.waitForTimeout(1200);
    const id = await page.evaluate(() => S.cur.id);
    ok(id, 'Eintrag hat keine ID');
    ok(
      await page.evaluate((id) => !!document.querySelector('#list .row[data-id="' + id + '"]') || innerWidth < 960, id),
      'Karte fehlt nach dem Schreiben (Mac)'
    );
    await page.keyboard.press(device === 'Mac' ? 'Meta+a' : 'Control+a');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(900);
    const r = await page.evaluate((id) => {
      renderHome();
      return {
        row: !!document.querySelector('#list .row[data-id="' + id + '"]'),
        day: S.byDate.has(S.cur.date),
        today: innerWidth < 960 ? !!document.querySelector('#list .todaycard') : !document.getElementById('todaySheet')
      };
    }, id); // Mac (schreiben-6): kein Heute-Kasten mehr
    ok(!r.row && !r.day, 'leerer Eintrag noch sichtbar: ' + JSON.stringify(r));
    ok(r.today, '„Heute schreiben …“ kommt nicht zurück');
  });

  test(
    'Feinschliff: Schreibmaschine auch im Vollbild – Unterkante der Schreibzeile bleibt bei 70 % (feinschliff-7), kein Umblättern',
    async ({ page }) => {
      await page.keyboard.press('Control+n');
      await page.waitForTimeout(900);
      await page.locator('#eBody').click();
      await page.keyboard.type('Ein stiller Abend', { delay: 20 });
      await page.keyboard.press('Enter');
      const t =
        'Heute war ein ruhiger Tag, und ich habe lange darüber nachgedacht, wie wenig ich eigentlich über das weiß, was mich gerade beschäftigt. ';
      for (let i = 0; i < 10; i++) {
        await page.keyboard.type(t, { delay: 4 });
        if (i % 3 === 2) await page.keyboard.press('Enter');
      }
      await page.waitForTimeout(1200);
      const r = await page.evaluate(() => {
        const v = document.getElementById('entry'),
          vr = v.getBoundingClientRect(),
          c = document.querySelector('.ecaret').getBoundingClientRect(),
          lh = parseFloat(getComputedStyle(document.getElementById('eBody')).lineHeight);
        return {
          a4: document.getElementById('app').classList.contains('a4'),
          left: document.querySelectorAll('.pageturn').length,
          st: v.scrollTop,
          mid: (c.top + c.height / 2 - vr.top) / vr.height,
          lh,
          h: vr.height
        };
      });
      ok(r.a4, 'nicht im Vollbild');
      ok(!r.left, 'Umblätter-Kopie da');
      ok(
        r.st > 0 && Math.abs(r.mid * r.h + r.lh / 2 - 0.7 * r.h) <= 2,
        'Unterkante der Schreibzeile nicht bei 70 %: ' + JSON.stringify(r)
      );
    },
    ['Mac'],
    null,
    { motion: true }
  );

  test(
    'Feinschliff: Tastatur-Fokusrahmen sichtbar (warm, nicht kupfer – Kupfer nur an drei Stellen), Maus ohne',
    async ({ page, device }) => {
      // schreiben-6: nach dem Start steht die Schreibmarke im Blatt – Tab-Reihenfolge wieder von oben
      await page.waitForTimeout(400);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await page.mouse.click(4, 4);
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      const r = await page.evaluate(() => {
        const a = document.activeElement;
        const cs = getComputedStyle(a);
        return {
          tag: a.tagName + '#' + a.id + '.' + a.className,
          w: cs.outlineWidth,
          st: cs.outlineStyle,
          c: cs.outlineColor,
          o: cs.outlineOffset,
          fv: a.matches(':focus-visible')
        };
      });
      ok(r.fv && r.st === 'solid' && /^1(\.5)?px$/.test(r.w) && r.o === '2px', 'Rahmen: ' + JSON.stringify(r));
      ok(!/163, 95, 58|194, 122, 82/.test(r.c) && /^rgba?\(/.test(r.c) && !/, 0\)$/.test(r.c), 'Rahmenfarbe: ' + r.c);
    },
    ['Mac']
  );
};
