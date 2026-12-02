// bewegung-3 · Mac: Eintrag wechseln in einem Zug (js/save.js deskFade/deskPick, styles.css „B3“):
// dunkle Fläche gleitet (nur transform, 0,74 s --sheet), gleiche Anrede wird nicht angefasst, Ziffern der Tageszahl liegen nie übereinander,
// kein Bild mit leerem Blatt, Ring gleitet in derselben Reihe, schnelles Durchklicken hinterlässt keine Reste, reduzierte Bewegung wie bisher.
export default (test, h) => {
  const { ok, seed } = h;
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv-SE'); };
  // gleich hohe Karten (Auszug zweizeilig), Anrede bei w1–w3 gleich
  const L = 'Lange Zeile über das Wetter, den Wind, die Boote im Hafen und was sonst noch so war an diesem Tag, damit die Karte zwei Zeilen braucht.';
  const E = () => [
    { id: 'w0', date: day(1), title: 'Liebe Anna', text: L + '\nZweiter Absatz.\nDritter Absatz.' },
    { id: 'w1', date: day(2), title: 'Guten Abend.', text: L + '\nNoch etwas.' },
    { id: 'w2', date: day(3), title: 'Guten Abend.', text: L + ' Anders.' },
    { id: 'w3', date: day(12), title: 'Guten Abend.', text: L + ' Und mehr.' },
    { id: 'w4', date: day(13), title: 'Am Deich', text: L },
    { id: 'w5', date: day(20), title: 'Notizen', text: L },
  ];
  const row = (id) => `document.querySelector('#list .row[data-id="${id}"]').click();`;
  // Bild für Bild mitschreiben
  const rec = () => { const R = window.__x = { f: [], on: true };
    const f = () => { if (!R.on) return;
      const p = document.querySelector('#list .rplate'), b = document.getElementById('eBody'), first = b.children[0], dn = document.getElementById('eDn');
      const digs = [...dn.querySelectorAll('b')].filter((x) => !x.closest('.hid')).map((x) => { const q = x.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, bt: q.bottom, o: x.classList.contains('o'), s: !!x.closest('.dstrip') }; });
      const st = dn.querySelector('.dstrip');
      const box = dn.getBoundingClientRect();
      R.f.push({ t: performance.now(),
        plate: p ? { tf: getComputedStyle(p).transform, geo: [p.style.top, p.style.left, p.style.width, p.style.height].join(), props: p.getAnimations().flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((x) => !/^(offset|easing|composite|computedOffset)$/.test(x)))), dur: p.getAnimations().map((a) => a.effect.getTiming().duration + ' ' + a.effect.getTiming().easing) } : null,
        first: first ? { txt: first.textContent, o: +getComputedStyle(first).opacity, anim: first.getAnimations().length, node: first === window.__first } : null,
        inner: +getComputedStyle(document.getElementById('entryInner')).opacity, entry: +getComputedStyle(document.getElementById('entry')).opacity,
        digs, box: { t: box.top, b: box.bottom }, strip: st ? [...st.children].map((x) => x.textContent).join(',') : null, sprops: st ? st.getAnimations().flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((x) => !/^(offset|easing|composite|computedOffset)$/.test(x)))) : [],
        textO: Math.max(0, ...[...b.children].map((x) => +getComputedStyle(x).opacity)), wdO: +getComputedStyle(document.getElementById('eWd')).opacity });
      requestAnimationFrame(f); };
    window.__first = document.getElementById('eBody').children[0]; f(); };
  const stop = (page) => page.evaluate(() => { window.__x.on = false; return window.__x.f; });
  const openFirst = async (page, id) => { await page.evaluate(row(id)); await page.waitForFunction((id) => S.cur && S.cur.id === id, id); await page.waitForTimeout(1100); };

  test('Wechsel: Fläche gleitet (nur transform, 0,74 s --sheet), gleiche Anrede bleibt unberührt, nie leeres Blatt', async ({ page }) => {
    await seed(page, E()); await page.waitForTimeout(500); await openFirst(page, 'w1');
    const h = await page.evaluate(() => ['w1', 'w2'].map((id) => document.querySelector('#list .row[data-id="' + id + '"]').offsetHeight));
    ok(h[0] === h[1], 'Karten ungleich hoch (Testaufbau): ' + h);
    await page.evaluate(rec); await page.evaluate(row('w2')); await page.waitForTimeout(950); const F = await stop(page);
    const P = F.filter((x) => x.plate);
    ok(P.length >= 10, 'Fläche gleitet nicht (Bilder mit Fläche: ' + P.length + ')');
    ok(P.every((x) => x.plate.props.every((k) => k === 'transform')), 'Fläche animiert nicht nur transform: ' + JSON.stringify(P.find((x) => x.plate.props.some((k) => k !== 'transform'))));
    ok(new Set(P.map((x) => x.plate.geo)).size === 1, 'Lage/Größe der Fläche ändert sich (nur transform erlaubt)');
    const d = P.find((x) => x.plate.dur.length); ok(d && /^740 cubic-bezier\(0\.32, 0\.72, 0, 1\)$/.test(d.plate.dur[0]), 'Dauer/Kurve der Fläche: ' + (d && d.plate.dur));
    ok(new Set(P.map((x) => x.plate.tf)).size >= 6, 'Fläche bewegt sich nicht sichtbar');
    // gleiche Anrede: in keinem Bild ausgeblendet, keine Animation, Text gleich
    ok(F.every((x) => x.first && x.first.txt === 'Guten Abend.' && x.first.o === 1 && !x.first.anim), 'Anrede wird angefasst: ' + JSON.stringify(F.find((x) => !(x.first && x.first.txt === 'Guten Abend.' && x.first.o === 1 && !x.first.anim))));
    // kein leeres Blatt: das Blatt bleibt ganz sichtbar, die Tageszahl hat in jedem Bild eine Ziffer im Fach
    ok(F.every((x) => x.inner === 1 && x.entry === 1), 'Blatt blendet aus');
    ok(F.every((x) => x.digs.some((g) => g.t > x.box.t - 2 && g.bt < x.box.b + 2 && !g.o) || x.digs.some((g) => g.bt > x.box.t + 20 && g.t < x.box.b - 20)), 'Bild ohne Tageszahl');
    // nach dem Ende: Karte trägt die Fläche selbst
    const end = await page.evaluate(() => { const r = document.querySelector('#list .row[data-id="w2"]'); return { cur: r.classList.contains('is-current'), bg: getComputedStyle(r).backgroundColor, card: getComputedStyle(document.querySelector('#list .row:not(.is-current)')).backgroundColor, plate: !!document.querySelector('.rplate'), cls: document.querySelectorAll('.plt,.plo,.plv').length }; });
    ok(end.cur && end.bg !== end.card && !end.plate && !end.cls, 'Ende: ' + JSON.stringify(end));
  }, ['Mac'], null, { motion: true });

  test('Wechsel: Tageszahl – ein Tag rollt je Ziffer (gleiche Stelle bleibt stehen), mehrere Tage rollen durch alle Zahlen dazwischen; nie übereinander', async ({ page }) => {
    const t = new Date(); const y = t.getMonth() ? t.getFullYear() : t.getFullYear() - 1, m = t.getMonth() ? t.getMonth() - 1 : 11; // Vormonat: alle Tage liegen in der Vergangenheit
    const k = (d) => y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    await seed(page, [{ id: 'z1', date: k(27), title: 'A', text: 'eins' }, { id: 'z2', date: k(26), title: 'B', text: 'zwei' }, { id: 'z3', date: k(23), title: 'C', text: 'drei' }, { id: 'z4', date: k(10), title: 'D', text: 'vier' }, { id: 'z5', date: k(9), title: 'E', text: 'fünf' }]);
    await page.waitForTimeout(500); await openFirst(page, 'z1');
    // [Ziel, erwarteter Streifen (oben → unten; null = Rolle je Ziffer), gleiche Zehnerstelle bleibt stehen]
    for (const [to, strip, keep] of [['z2', null, 1], ['z3', null, 0], ['z4', null, 0], ['z5', null, 0], ['z1', null, 0]]) {
      await page.evaluate(rec); await page.evaluate(row(to)); await page.waitForTimeout(1500); const F = await stop(page);
      const bad = F.find((x) => { const D = x.digs; for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const a = D[i], b = D[j];
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.bt, b.bt) - Math.max(a.t, b.t); if (ox > 3 && oy > 1.5) return true; } return false; });
      ok(!bad, 'Ziffern liegen übereinander (' + to + '): ' + JSON.stringify(bad && bad.digs));
      const S0 = F.find((x) => x.strip);
      if (to === 'z2' || to === 'z5') { // ein Tag: Rolle je Ziffer wie bisher
        ok(!S0, 'ein Tag soll je Ziffer rollen (' + to + ')');
        ok(F.some((x) => x.digs.some((g) => g.o)), 'keine hinausrollende Ziffer (' + to + ')');
        ok(F.every((x) => x.digs.filter((g) => g.o).length <= 2), 'zu viele Kopien');
        if (keep) { const L0 = F.map((x) => x.digs.filter((g) => !g.o)[0]); ok(L0.every((g) => g && Math.abs(g.t - L0[0].t) < 0.5), 'gleiche Zehnerstelle bewegt sich'); }
      } else { // mehrere Tage: Streifen mit allen Zahlen dazwischen (höchstens 9), nur transform
        ok(S0, 'kein Streifen (' + to + ')'); const nums = S0.strip.split(',').map(Number);
        ok(nums.length >= 3 && nums.length <= 9, 'Streifenlänge ' + S0.strip);
        const want = { z3: [23, 26], z4: [10, 23], z1: [9, 27] }[to]; ok(Math.min(...nums) === want[0] && Math.max(...nums) === want[1], 'Streifen ' + to + ': ' + S0.strip);
        if (to === 'z3') ok(S0.strip === '26,25,24,23' || S0.strip === '23,24,25,26', 'Zwischenzahlen fehlen: ' + S0.strip);
        ok(F.filter((x) => x.strip).every((x) => x.sprops.every((p) => p === 'transform')), 'Streifen animiert mehr als transform');
      }
      const fin = await page.evaluate(() => { const dn = document.getElementById('eDn'); return { txt: dn.textContent, n: dn.dataset.n, o: dn.querySelectorAll('b.o').length, roll: dn.classList.contains('roll'), date: S.cur.date, anims: dn.getAnimations({ subtree: true }).length, strip: !!dn.querySelector('.dstrip, .hid') }; });
      ok(fin.txt === String(+fin.date.slice(8)) && fin.n === fin.txt && !fin.o && !fin.roll && !fin.anims && !fin.strip, 'Ende Zählwerk: ' + JSON.stringify(fin));
    }
  }, ['Mac'], null, { motion: true });

  test('Wechsel: Ring gleitet in derselben Wochenreihe (translateX auf ::before), Heute-Ring bleibt', async ({ page }) => {
    // Woche mit mindestens zwei vergangenen Tagen außer heute: Montag/Dienstag der laufenden oder letzten Woche
    const t = new Date(), mo = new Date(t); mo.setDate(t.getDate() - ((t.getDay() + 6) % 7) - (((t.getDay() + 6) % 7) < 2 ? 7 : 0));
    const k = (d) => d.toLocaleDateString('sv-SE'), a = new Date(mo), b = new Date(mo); b.setDate(mo.getDate() + 1);
    await seed(page, [{ id: 'r1', date: k(a), title: 'A', text: 'eins' }, { id: 'r2', date: k(b), title: 'B', text: 'zwei' }]);
    await page.waitForTimeout(500); await openFirst(page, 'r2');
    await page.waitForFunction(() => S.side.mode === 'week'); await page.waitForTimeout(300);
    const r = await page.evaluate(async (ka) => {
      const c = document.querySelector('#sctrack > :nth-child(2) [data-key="' + ka + '"]'); c.click();
      await new Promise((r) => requestAnimationFrame(r));
      const d = c.querySelector('.dot'), an = d.getAnimations({ subtree: true }).filter((x) => x.effect.pseudoElement === '::before');
      const kf = an[0] && an[0].effect.getKeyframes(); const now = document.querySelector('#sctrack .is-now .dot');
      const out = { n: an.length, from: kf && kf[0].transform, to: kf && kf[1].transform, dur: an[0] && an[0].effect.getTiming().duration, sel: document.querySelectorAll('#sctrack > :nth-child(2) .is-sel').length, nowAnim: now ? now.getAnimations({ subtree: true }).length : 0 };
      await new Promise((r) => setTimeout(r, 900));
      out.after = document.querySelectorAll('#sctrack .rgl, #sctrack .rgo').length; out.end = c.classList.contains('is-sel') && +getComputedStyle(c.querySelector('.dot'), '::before').opacity === 1;
      return out; }, k(a));
    ok(r.n === 1 && /^translateX\(-?\d/.test(r.from) && r.to === 'none' && r.dur === 740, 'Ring gleitet nicht: ' + JSON.stringify(r));
    ok(r.sel === 1 && !r.nowAnim && !r.after && r.end, 'Ring/Heute: ' + JSON.stringify(r));
  }, ['Mac'], null, { motion: true });

  test('Wechsel: schnelles Durchklicken (Karten, Pfeiltaste) hinterlässt keine Reste', async ({ page }) => {
    await seed(page, E()); await page.waitForTimeout(500); await openFirst(page, 'w0');
    for (const id of ['w1', 'w3', 'w2', 'w4']) { await page.evaluate(row(id)); await page.waitForTimeout(70); }
    await page.evaluate(() => switchEntry(-1)); await page.waitForTimeout(60); await page.evaluate(() => switchEntry(-1));
    await page.waitForTimeout(1300);
    const r = await page.evaluate(() => ({ cur: S.cur.id, rows: [...document.querySelectorAll('#list .row.is-current')].map((x) => x.dataset.id), left: document.querySelectorAll('.rplate, .plt, .plo, .plv, .rgl, .rgo, #eDn b.o, #eDn.roll').length,
      anims: document.getAnimations().filter((a) => a.playState !== 'idle' && a.effect && a.effect.getComputedTiming().iterations !== Infinity && !(a.effect.target && a.effect.target.closest && a.effect.target.closest('.ecaret, .rail'))).map((a) => (a.effect.target.id || a.effect.target.className) + ':' + a.playState),
      op: [...document.querySelectorAll('#eBody > *, #eWd, #eDtm span, #ePhotos')].filter((x) => +getComputedStyle(x).opacity !== 1).length, dn: document.getElementById('eDn').textContent, date: S.cur.date }));
    ok(r.cur === 'w5' && r.rows.join() === 'w5', 'Ziel/Auswahl: ' + JSON.stringify(r));
    ok(!r.left && !r.anims.length && !r.op && r.dn === String(+r.date.slice(8)), 'Reste: ' + JSON.stringify(r));
  }, ['Mac'], null, { motion: true });

  test('Wechsel mit reduzierter Bewegung: keine Wege, kein Zählwerk', async ({ page }) => {
    await seed(page, E()); await page.waitForTimeout(500); await openFirst(page, 'w1');
    await page.evaluate(row('w2')); await page.waitForTimeout(30);
    const r = await page.evaluate(() => ({ plate: !!document.querySelector('.rplate'), roll: !!document.querySelector('#eDn.roll, #eDn b.o'), rg: document.querySelectorAll('.rgl').length, cur: document.querySelector('#list .row.is-current').dataset.id }));
    ok(!r.plate && !r.roll && !r.rg && r.cur === 'w2', 'reduzierte Bewegung: ' + JSON.stringify(r));
  }, ['Mac']);
};
