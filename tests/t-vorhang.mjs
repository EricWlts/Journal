// bewegung-2 · Monat ausfahren als Vorhang (iPhone): der Monat ist ein Block, bei p = 1 lugt nichts hervor, in
// Bewegung sind alle Zeilen voll da (.out .28),
// geschlossen steht die gewählte Woche exakt auf der Wochenzeile – für sr = 0, sr = 2 und die letzte Zeile eines Monats mit 6 Zeilen.
export default (test, h) => {
  const { ok } = h;
  const cases = [
    ['sr=0', 2026, 11, '2026-12-02', 0],
    ['sr=2', 2026, 11, '2026-12-16', 2],
    ['6 Zeilen, letzte', 2026, 2, '2026-03-30', 5]
  ];
  const set = (page, y, m, sel) =>
    page.evaluate(
      ([y, m, sel]) => {
        S.hm = { y, m, sel };
        renderHomeMonth();
        S.updateHomeTitle();
      },
      [y, m, sel]
    );
  // Lage/Deckkraft der Tage im sichtbaren Feld; Wochenzeile = Oberkante der Spur (direkt unter der Wochentagszeile)
  const look = (page) =>
    page.evaluate(() => {
      const w = document.getElementById('weekwrap'),
        tr = document.getElementById('weektrack'),
        p = tr.children[1],
        days = [...p.querySelectorAll('.mday')];
      const sr = days.filter((d) => d.classList.contains('srow')),
        top = tr.getBoundingClientRect().top;
      return {
        hp: S.hp,
        open: !!S.mOpen,
        rows: days.length / 7,
        srN: sr.length,
        srR: sr.length ? +sr[0].style.getPropertyValue('--r') : -1,
        dy: sr.length ? Math.max(...sr.map((d) => Math.abs(d.getBoundingClientRect().top - top))) : 99,
        rest: days
          .filter((d) => !d.classList.contains('srow'))
          .map((d) => [d.classList.contains('out'), +getComputedStyle(d).opacity]),
        srow: sr.map((d) => [d.classList.contains('out'), +getComputedStyle(d).opacity]),
        mwdB: document.querySelector('#home .mwd').getBoundingClientRect().bottom,
        top,
        wh: w.offsetHeight
      };
    });
  // laufende Bewegung genau bei p ≈ 0,5 anhalten (Stelle aus der Uhr der Animation, S.hp)
  const atHalf = (page) =>
    page.evaluate(() => {
      const as = document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().duration > 300);
      if (!as.length) return null;
      as.forEach((a) => a.pause());
      const dur = as[0].effect.getComputedTiming().duration;
      let lo = 0,
        hi = dur;
      const up = S.hp > 0.5 ? 1 : 0; // aus der Woche (p fällt) oder aus dem Monat (p steigt)
      for (let i = 0; i < 30; i++) {
        const m = (lo + hi) / 2;
        as.forEach((a) => {
          a.currentTime = m;
        });
        if (S.hp > 0.5 === !!up) lo = m;
        else hi = m;
      }
      return { hp: S.hp };
    });
  const resume = (page) =>
    page.evaluate(() =>
      document.getAnimations().forEach((a) => {
        if (a.playState === 'paused') a.play();
      })
    );

  for (const [name, y, m, sel, sr] of cases)
    test(
      'Vorhang: ' + name + ' – Woche deckungsgleich, nichts lugt hervor, in Bewegung alle Zeilen da',
      async ({ page, errors }) => {
        await page.waitForTimeout(500);
        await set(page, y, m, sel);
        await page.waitForTimeout(300);
        let s = await look(page);
        ok(
          s.hp === 1 && !s.open && s.wh === 48,
          'Start nicht Woche: ' + JSON.stringify({ hp: s.hp, open: s.open, wh: s.wh })
        );
        ok(
          s.srN === 7 && s.srR === sr,
          'gewählte Woche falsch: ' + s.srN + ' Tage, Zeile ' + s.srR + ' (soll ' + sr + ')'
        );
        if (name.startsWith('6')) ok(s.rows === 6, 'Monat hat nicht 6 Zeilen: ' + s.rows);
        ok(s.dy <= 0.5, 'gewählte Woche steht nicht auf der Wochenzeile (Abstand ' + s.dy.toFixed(2) + ' px)');
        ok(
          Math.abs(s.top - s.mwdB) <= 0.5,
          'Tageszeilen nicht direkt unter der Wochentagszeile: ' + s.top + ' / ' + s.mwdB
        );
        ok(
          s.rest.every(([, o]) => o === 0),
          'bei p = 1 lugen Zeilen hervor: ' + s.rest.filter(([, o]) => o !== 0).length
        );
        ok(
          s.srow.every(([, o]) => o === 1),
          'gewählte Woche nicht voll sichtbar'
        );
        // ausfahren, mitten drin anhalten
        await page.evaluate(() => S.monthToggle());
        await page.waitForTimeout(40);
        let hf = await atHalf(page);
        ok(hf && Math.abs(hf.hp - 0.5) < 0.02, 'keine Bewegung bei p ≈ 0,5: ' + JSON.stringify(hf));
        s = await look(page);
        ok(
          s.rest.every(([out, o]) => Math.abs(o - (out ? 0.28 : 1)) < 0.005),
          'Ausfahren, p ≈ 0,5: Deckkraft nicht 1 bzw. .28: ' +
            JSON.stringify(s.rest.filter(([out, o]) => Math.abs(o - (out ? 0.28 : 1)) >= 0.005).slice(0, 4))
        );
        ok(
          s.srow.every(([out, o]) => out || o === 1),
          'gewählte Woche nicht voll sichtbar (Ausfahren)'
        );
        await resume(page);
        await page.waitForTimeout(800);
        s = await look(page);
        ok(s.hp === 0 && s.open, 'nicht offen: ' + s.hp);
        ok(Math.abs(s.dy - sr * 48) <= 0.5, 'offen: gewählte Woche nicht in ihrer Zeile (' + s.dy + ')');
        ok(
          s.rest.every(([out, o]) => Math.abs(o - (out ? 0.28 : 1)) < 0.005),
          'offen: Zeilen nicht voll da'
        );
        // einfahren, mitten drin anhalten
        await page.evaluate(() => S.monthToggle());
        await page.waitForTimeout(40);
        hf = await atHalf(page);
        ok(hf && Math.abs(hf.hp - 0.5) < 0.02, 'keine Bewegung beim Einfahren: ' + JSON.stringify(hf));
        s = await look(page);
        ok(
          s.rest.every(([out, o]) => Math.abs(o - (out ? 0.28 : 1)) < 0.005),
          'Einfahren, p ≈ 0,5: Deckkraft nicht 1 bzw. .28'
        );
        await resume(page);
        await page.waitForTimeout(800);
        s = await look(page);
        ok(
          s.hp === 1 && !s.open && s.wh === 48,
          'nicht zurück in der Woche: ' + JSON.stringify({ hp: s.hp, open: s.open, wh: s.wh })
        );
        ok(s.dy <= 0.5, 'nach dem Einfahren: gewählte Woche nicht auf der Wochenzeile (' + s.dy.toFixed(2) + ')');
        ok(
          s.rest.every(([, o]) => o === 0),
          'nach dem Einfahren lugen Zeilen hervor'
        );
        ok(!errors.length, 'Konsolenfehler: ' + errors.join(' | '));
      },
      ['iPhone'],
      null,
      { motion: true }
    );
};
