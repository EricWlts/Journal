// Feinschliff: Fokus bei reduzierter Bewegung, heute im dunklen Kopf, Auszug, Impuls-Lücke, Tastatur-Fokusrahmen
export default (test, h) => {
  const { ok, newEntryViaUI } = h;

  test('Feinschliff: visibility geht bei reduzierter Bewegung nie verzögert über', async ({ page, device }) => {
    await newEntryViaUI(page, device); await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const bad = []; for (const id of ['entry', 'eBody']) { const cs = getComputedStyle(document.getElementById(id)); const p = cs.transitionProperty.split(',').map((x) => x.trim()); if (p.includes('all') || p.includes('visibility')) bad.push(id + ':' + cs.transitionProperty + ' ' + cs.transitionDuration); }
      return { bad, tr: getComputedStyle(document.getElementById('eBody')).transitionProperty.includes('opacity') };
    });
    ok(!r.bad.length || r.bad.every((b) => /^entry:/.test(b)), 'visibility/all im Übergang: ' + r.bad.join(' | '));
    ok(r.tr, 'opacity-Übergang fehlt auf #eBody');
  });

  test('Feinschliff: heute ohne Eintrag im dunklen Kopf ist hell', async ({ page }) => {
    const r = await page.evaluate(() => {
      const out = []; document.querySelectorAll('.dark .is-today .dot, .dark .is-missed .dot').forEach((d) => { out.push([d.parentElement.className, getComputedStyle(d).color]); });
      return out;
    });
    const t = r.filter((x) => /is-today/.test(x[0])); ok(t.length, 'kein heutiger Tag ohne Eintrag gefunden');
    ok(t.every((x) => x[1] === 'rgb(244, 239, 229)'), 'Farbe heute: ' + JSON.stringify(t));
  });

  test('Feinschliff: Auszug endet nie auf „.…“', async ({ page }) => {
    const r = await page.evaluate(() => {
      const mk = (t) => excerptOf({ title: 'T', text: t });
      const long = 'Das ist ein ganz normaler Satz über den Tag. '.repeat(10);
      const edge = 'a'.repeat(100) + ' ' + 'b'.repeat(38) + '. Danach kommt noch viel mehr Text, der weit über die Grenze hinausgeht und lang ist.';
      return [mk(long), mk(edge), mk('Kurz und gut.')];
    });
    for (const s of r.slice(0, 2)) ok(s.endsWith('…') && !/[.,;:–-]…$/.test(s) && s.length <= 141, 'Auszug: ' + s);
    ok(r[2] === 'Kurz und gut.', 'kurzer Text verändert: ' + r[2]);
  });

  test('Feinschliff: Impuls bleibt beim Losschreiben stehen – nichts rückt, keine Lücke', async ({ page, device }) => {
    await newEntryViaUI(page, device); await page.waitForFunction(() => !document.getElementById('eImp').hidden && document.getElementById('eImpT').textContent.length > 3, null, { timeout: 4000 });
    await page.waitForTimeout(900);
    const pos = () => page.evaluate(() => ({ b: document.getElementById('eBody').getBoundingClientRect().top + document.getElementById('entry').scrollTop, i: document.getElementById('eImp').getBoundingClientRect().height,
      gap: document.getElementById('eBody').getBoundingClientRect().top - document.getElementById('eImp').getBoundingClientRect().bottom, wr: document.getElementById('eImp').classList.contains('wr') }));
    const a = await pos(); await page.keyboard.type('Hallo'); await page.waitForTimeout(1200); const z = await pos();
    ok(z.wr, 'Impuls tritt beim Schreiben nicht zurück');
    ok(Math.abs(z.b - a.b) < 0.6 && Math.abs(z.i - a.i) < 0.6, 'Text/Impuls rückt beim Losschreiben: ' + JSON.stringify({ a, z }));
    ok(a.gap > 20 && a.gap < 48, 'Abstand Impuls → Text ungewöhnlich: ' + a.gap);
  });

  test('Feinschliff: Tastatur-Fokusrahmen sichtbar (warm, nicht kupfer – Kupfer nur an drei Stellen), Maus ohne', async ({ page, device }) => {
    await page.keyboard.press('Tab'); await page.waitForTimeout(100);
    const r = await page.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { tag: a.tagName, w: cs.outlineWidth, st: cs.outlineStyle, c: cs.outlineColor, o: cs.outlineOffset, fv: a.matches(':focus-visible') }; });
    ok(r.fv && r.st === 'solid' && /^1(\.5)?px$/.test(r.w) && r.o === '2px', 'Rahmen: ' + JSON.stringify(r));
    ok(!/163, 95, 58|194, 122, 82/.test(r.c) && /^rgba?\(/.test(r.c) && !/, 0\)$/.test(r.c), 'Rahmenfarbe: ' + r.c);
  }, ['Mac']);
};
