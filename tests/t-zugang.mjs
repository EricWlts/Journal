// zugang-12: Bedienung mit Tastatur und VoiceOver (Namen, aria-hidden, Tab-Weg, wandernder tabindex, Fokus in Dialogen, sichtbarer Rahmen)
export default (test, h) => {
  const { ok, seed } = h;
  const day = (n) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toLocaleDateString('sv-SE');
  };
  const SEED = [
    { id: 'zheute', date: day(0), title: 'Heute geschrieben', text: 'Ein Satz für heute' },
    { id: 'zvor', date: day(2), title: 'Vorgestern', text: 'Etwas anderes' },
    { id: 'zalt', date: day(9), title: 'Älter', text: 'Noch etwas' }
  ];
  // Prüfung im Browser: jedes sichtbare Element mit Klick-Aktion hat einen Namen; nichts Fokussierbares liegt in aria-hidden
  const AUDIT = () => {
    const shown = (el) => {
      if (el.closest('[hidden],[inert]')) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const nm = (el) => {
      const l = el.getAttribute('aria-label');
      if (l && l.trim()) return l.trim();
      const lb = el.getAttribute('aria-labelledby');
      if (lb)
        return lb
          .split(' ')
          .map((i) => (document.getElementById(i) || {}).textContent || '')
          .join(' ')
          .trim();
      if (el.labels && el.labels.length)
        return [...el.labels]
          .map((x) => x.textContent)
          .join(' ')
          .trim();
      const c = el.cloneNode(true);
      c.querySelectorAll('[aria-hidden=true]').forEach((x) => x.remove());
      return (c.textContent || '').trim() || el.title || el.getAttribute('placeholder') || '';
    };
    const desc = (el) =>
      el.tagName.toLowerCase() +
      (el.id ? '#' + el.id : '') +
      (typeof el.className === 'string' && el.className
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '') +
      (el.dataset.act ? '[' + el.dataset.act + ']' : '');
    const out = { noName: [], hiddenFocus: [] };
    for (const el of document.querySelectorAll(
      'button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=radio],[role=switch],[role=tab],[role=menuitem],[data-act],[tabindex],[contenteditable=true]'
    )) {
      if (!shown(el)) continue;
      const ah = el.closest('[aria-hidden=true]');
      if (ah && el.tabIndex >= 0 && !el.disabled) out.hiddenFocus.push(desc(el) + ' in ' + desc(ah));
      if (!ah && !nm(el)) out.noName.push(desc(el));
    }
    return out;
  };
  const audit = async (page, where) => {
    const r = await page.evaluate(AUDIT);
    ok(!r.noName.length, where + ': ohne Namen: ' + r.noName.slice(0, 5).join(', '));
    ok(!r.hiddenFocus.length, where + ': fokussierbar in aria-hidden: ' + r.hiddenFocus.slice(0, 5).join(', '));
  };
  const settle = (page, ms = 700) => page.waitForTimeout(ms);
  const active = (page) =>
    page.evaluate(() => {
      const a = document.activeElement;
      return a
        ? {
            tag: a.tagName,
            id: a.id,
            act: a.dataset.act || '',
            key: a.dataset.key || '',
            rid: a.dataset.id || '',
            cls: typeof a.className === 'string' ? a.className : '',
            label: a.getAttribute('aria-label') || ''
          }
        : null;
    });
  async function tabTo(page, fn, max = 45, arg) {
    for (let i = 0; i < max; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(fn, arg)) return true;
    }
    return false;
  }
  const top = (page) => page.evaluate(() => S.stack[S.stack.length - 1]);
  // Tastatur in Gebrauch (erste Tab-Taste): erst dann werden verdeckte Ansichten inert (viewInert, nav.js)
  async function start(page) {
    await seed(page, SEED);
    await page.keyboard.press('Tab');
    await page.evaluate(() => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    });
    await settle(page, 400);
  }

  test(
    'Zugang: Namen und aria-hidden in allen Ansichten',
    async ({ page, device }) => {
      await start(page);
      ok(await page.evaluate(() => document.documentElement.lang === 'de'), 'lang="de" fehlt');
      await audit(page, 'Start');
      // Kalendertag: Name, heute als aktuelles Datum, gewählter Tag als gedrückt
      const d = await page.evaluate(() => {
        const box = $(isDesktop() ? 'sidecal' : 'weekwrap');
        const now = box.querySelector('[aria-current="date"]');
        return {
          now: now && now.getAttribute('aria-label'),
          n: box.querySelectorAll('[aria-current="date"]').length,
          all: [...box.querySelectorAll('.wday,.mday,.cell[data-key]')].map((x) => x.getAttribute('aria-label'))
        };
      });
      ok(
        d.now &&
          /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), \d{1,2}\. [A-ZÄÖÜ][a-zäöü]+, mit Eintrag$/.test(
            d.now
          ),
        'Name des heutigen Tags: ' + d.now
      );
      ok(
        d.all.length &&
          d.all.every((x) =>
            /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), \d{1,2}\. [A-ZÄÖÜ][a-zäöü]+(, mit Eintrag)?$/.test(
              x
            )
          ),
        'Tagesnamen: ' + d.all.filter((x) => !/, \d/.test(x)).slice(0, 3)
      );
      const card = await page.evaluate(() => {
        const r = document.querySelector('#list .row[data-id="zvor"]');
        return r && r.getAttribute('aria-label');
      });
      ok(card && /^\w+, \d{1,2}\. \w+: Etwas anderes/.test(card), 'Name der Karte: ' + card);
      ok(
        await page.evaluate(
          () =>
            $('toast').getAttribute('role') === 'status' &&
            $('eTrouble').getAttribute('role') === 'status' &&
            $('syncWarn').getAttribute('role') === 'status'
        ),
        'Hinweise nicht als status'
      );
      // Jahr
      if (device === 'iPhone') {
        await page.evaluate(() => yrToggle());
        await settle(page, 1300);
        await audit(page, 'Jahr');
        ok(
          await page.evaluate(() =>
            [...document.querySelectorAll('#weekwrap .ymg')].every((g) => g.getAttribute('aria-hidden') === 'true')
          ),
          'Jahres-Punkte nicht aria-hidden'
        );
        await page.evaluate(() => yrToggle());
        await settle(page, 1300);
      } else {
        await page.evaluate(() => setSideMode('year'));
        await settle(page, 1100);
        await audit(page, 'Jahr (Mac)');
        ok(
          await page.evaluate(
            () =>
              $('scYear').getAttribute('aria-selected') === 'true' &&
              $('scWeek').getAttribute('aria-selected') === 'false'
          ),
          'Reiter ohne Zustand'
        );
        await page.evaluate(() => setSideMode('week'));
        await settle(page, 900);
      }
      ok(
        await page.evaluate(() =>
          [...document.querySelectorAll('.yseg button')].every((b) =>
            /^(true|false)$/.test(b.getAttribute('aria-pressed'))
          )
        ),
        'Monate | Übersicht ohne Zustand'
      );
      // Blatt
      await page.evaluate(() => {
        openEntry(S.entries.find((e) => e.id === 'zvor'));
        if (!isDesktop()) go('entry');
      });
      await settle(page, 1100);
      await audit(page, 'Blatt');
      const eb = await page.evaluate(() => ({
        l: $('eBody').getAttribute('aria-label'),
        h: $('eImpT').getAttribute('role') + $('eImpT').getAttribute('aria-level')
      }));
      ok(/^Eintrag vom \d{1,2}\. [A-ZÄÖÜ][a-zäöü]+$/.test(eb.l), 'Name des Schreibfelds: ' + eb.l);
      ok(eb.h === 'heading2', 'Impuls nicht als Überschrift');
      if (device === 'iPhone') {
        ok(
          await page.evaluate(() => $('home').inert && $('home').getAttribute('aria-hidden') === 'true'),
          'Startseite unter dem Blatt nicht ausgeblendet'
        );
        await page.evaluate(() => back());
        await settle(page, 1100);
      }
      // Einstellungen: Schalter und Auswahl mit Zustand
      await page.evaluate(() => go('settings'));
      await settle(page, 1100);
      await audit(page, 'Einstellungen');
      const st = await page.evaluate(() => ({
        radio: [...document.querySelectorAll('[role=radio]')].map((b) => b.getAttribute('aria-checked')),
        sw: [...document.querySelectorAll('#settings [role=switch]')].map((b) => b.getAttribute('aria-checked'))
      }));
      ok(
        st.radio.length === 3 && st.radio.filter((x) => x === 'true').length === 1,
        'Licht-Auswahl ohne Zustand: ' + st.radio
      );
      ok(st.sw.length && st.sw.every((x) => x === 'true' || x === 'false'), 'Schalter ohne Zustand: ' + st.sw);
      await page.evaluate(() => back());
      await settle(page, 1100);
      // Lösch-Bestätigung
      await page.evaluate(() => askDelete('zalt'));
      await settle(page, 500);
      await audit(page, 'Bestätigung');
      await page.evaluate(() => closeConfirm());
    },
    ['iPhone', 'Mac'],
    null,
    { light: 'tag' }
  );

  test(
    'Zugang: ohne Tastatur kein inert (Finger und Maus zahlen keinen Stil-Neuaufbau)',
    async ({ page }) => {
      await seed(page, SEED);
      await page.evaluate(() => go('settings'));
      await settle(page, 900);
      ok(
        await page.evaluate(
          () => !$('home').inert && !$('entry').inert && $('home').getAttribute('aria-hidden') === 'true'
        ),
        'inert ohne Tastatur gesetzt'
      );
      await page.keyboard.press('Tab');
      ok(await page.evaluate(() => $('home').inert), 'nach der ersten Tab-Taste nicht inert');
      await page.evaluate(() => back());
      await settle(page, 900);
      ok(await page.evaluate(() => !$('home').inert), 'oben liegende Ansicht inert');
    },
    ['iPhone'],
    null,
    { light: 'tag' }
  );

  test(
    'Zugang: mit Tab und Pfeilen einen Eintrag öffnen und schließen',
    async ({ page, device }) => {
      await start(page);
      // Kalendertag: ein Tab-Halt, Pfeile wandern, nichts blättert dahinter
      const grp = device === 'iPhone' ? '#weekwrap' : '#sidecal';
      ok(
        await tabTo(
          page,
          (g) => !!document.activeElement.closest(g) && document.activeElement.matches('.wday,.mday,.cell'),
          45,
          grp
        ),
        'Kalendertag mit Tab nicht erreichbar'
      );
      const first = await active(page);
      const cur0 = await page.evaluate(() => S.cur && (S.cur.id || S.cur.date));
      await page.keyboard.press('ArrowLeft');
      await settle(page, 150);
      const second = await active(page);
      ok(
        second.key && second.key !== first.key && /wday|mday|cell/.test(second.cls),
        'Pfeil wandert nicht: ' + first.key + ' → ' + second.key
      );
      ok(
        await page.evaluate(
          (g) =>
            [...document.querySelector(g).querySelectorAll('.wday,.mday,.cell[data-key],.yh')].filter(
              (x) => x.getAttribute('tabindex') !== '-1'
            ).length === 1,
          grp
        ),
        'mehr als ein Tab-Halt in den Kalendertagen'
      );
      ok(
        (await page.evaluate(() => S.cur && (S.cur.id || S.cur.date))) === cur0,
        'Pfeil hat zusätzlich den Eintrag gewechselt'
      );
      // Karten: ein Halt, Pfeil nach unten zur nächsten Karte
      ok(
        await tabTo(page, () => document.activeElement.matches('#list .row[data-id]'), 20),
        'Karte mit Tab nicht erreichbar'
      );
      ok(
        await page.evaluate(
          () =>
            [...document.querySelectorAll('#list .row')].filter((x) => x.getAttribute('tabindex') !== '-1').length === 1
        ),
        'mehr als ein Tab-Halt in der Liste'
      );
      const r1 = await active(page);
      await page.keyboard.press('ArrowDown');
      await settle(page, 150);
      const r2 = await active(page);
      ok(r2.rid && r2.rid !== r1.rid, 'Pfeil nach unten wandert nicht: ' + r1.rid + ' → ' + r2.rid);
      // öffnen mit Enter
      await page.keyboard.press('Enter');
      await settle(page, 1300);
      ok(await page.evaluate((id) => S.cur && S.cur.id === id, r2.rid), 'Enter öffnet die Karte nicht');
      ok((await top(page)) === 'entry', 'Blatt nicht offen');
      if (device === 'iPhone') {
        ok(await tabTo(page, () => !!document.activeElement.closest('#entry'), 6), 'Blatt mit Tab nicht erreichbar');
        await page.evaluate(() => {
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        });
        await page.keyboard.press('Escape');
        await settle(page, 1300);
        ok((await top(page)) === 'home', 'Esc schließt das Blatt nicht');
      } else {
        ok(await page.evaluate(() => document.activeElement === $('eBody')), 'Mac: Schreibmarke nicht im Blatt');
        await page.keyboard.press('Escape');
        await settle(page, 300);
        ok(await page.evaluate(() => document.activeElement !== $('eBody')), 'Mac: Esc verlässt das Schreibfeld nicht');
      }
      // Einstellungen ohne Maus
      await page.evaluate(() => {
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      });
      ok(
        await tabTo(page, () => document.activeElement.matches('.setbtn'), 45),
        'Einstellungen-Knopf nicht erreichbar'
      );
      await page.keyboard.press('Enter');
      await settle(page, 1200);
      ok((await top(page)) === 'settings', 'Enter öffnet die Einstellungen nicht');
      ok(
        await tabTo(page, () => document.activeElement.matches('#settings [role=radio]'), 30),
        'Licht-Auswahl nicht erreichbar'
      );
      await page.keyboard.press('Escape');
      await settle(page, 1300);
      ok((await top(page)) !== 'settings', 'Esc schließt die Einstellungen nicht');
    },
    ['iPhone', 'Mac'],
    null,
    { light: 'tag' }
  );

  test(
    'Zugang: Fokus bleibt in der Lösch-Bestätigung und kehrt zurück',
    async ({ page, device }) => {
      await start(page);
      await page.evaluate(() => {
        openEntry(S.entries.find((e) => e.id === 'zvor'));
        if (!isDesktop()) go('entry');
      });
      await settle(page, 1100);
      await page.evaluate(() => {
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      });
      ok(await tabTo(page, () => document.activeElement.id === 'trashBtn', 30), 'Papierkorb-Knopf nicht erreichbar');
      await page.keyboard.press('Enter');
      await settle(page, 500);
      ok(
        await page.evaluate(
          () => $('confirm').classList.contains('show') && $('confirm').contains(document.activeElement)
        ),
        'Fokus springt nicht in die Bestätigung'
      );
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        ok(
          await page.evaluate(() => $('confirm').contains(document.activeElement)),
          'Fokus verlässt die Bestätigung (Tab ' + (i + 1) + ')'
        );
      }
      await page.keyboard.press('Shift+Tab');
      ok(
        await page.evaluate(() => $('confirm').contains(document.activeElement)),
        'Fokus verlässt die Bestätigung (Umschalt+Tab)'
      );
      await page.keyboard.press('Escape');
      await settle(page, 400);
      ok(
        await page.evaluate(
          () =>
            !$('confirm').classList.contains('show') &&
            document.activeElement &&
            document.activeElement.id === 'trashBtn'
        ),
        'Fokus nicht zurück auf dem Auslöser: ' + JSON.stringify(await active(page))
      );
      ok((await top(page)) === 'entry', 'Esc in der Bestätigung hat auch das Blatt geschlossen');
      ok(await page.evaluate(() => S.entries.some((e) => e.id === 'zvor')), 'Eintrag trotzdem gelöscht');
    },
    ['iPhone', 'Mac'],
    null,
    { light: 'tag' }
  );

  test(
    'Zugang: Rechtsklick-Menü hält den Fokus, Esc zurück zur Karte',
    async ({ page }) => {
      await start(page);
      ok(await tabTo(page, () => document.activeElement.matches('#list .row[data-id]'), 45), 'Karte nicht erreichbar');
      const id = (await active(page)).rid;
      await page.evaluate(() => {
        const r = document.activeElement,
          b = r.getBoundingClientRect();
        r.dispatchEvent(
          new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: b.left + 20, clientY: b.top + 10 })
        );
      });
      await settle(page, 350);
      ok(await page.evaluate(() => $('ctxmenu').contains(document.activeElement)), 'Fokus nicht im Menü');
      await page.keyboard.press('ArrowDown');
      ok((await active(page)).act === 'ctxdel', 'Pfeil im Menü');
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press('Tab');
        ok(await page.evaluate(() => $('ctxmenu').contains(document.activeElement)), 'Fokus verlässt das Menü');
      }
      await page.keyboard.press('Escape');
      await settle(page, 350);
      ok(
        await page.evaluate((id) => !S.ctxId && document.activeElement.matches('#list .row[data-id="' + id + '"]'), id),
        'Fokus nicht zurück auf der Karte: ' + JSON.stringify(await active(page))
      );
      // Löschen … aus dem Menü: Bestätigung, Abbrechen → wieder auf der Karte
      await page.evaluate(() => {
        const r = document.activeElement,
          b = r.getBoundingClientRect();
        r.dispatchEvent(
          new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: b.left + 20, clientY: b.top + 10 })
        );
      });
      await settle(page, 350);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await settle(page, 500);
      ok(await page.evaluate(() => $('confirm').contains(document.activeElement)), 'Bestätigung ohne Fokus');
      await page.keyboard.press('Escape');
      await settle(page, 400);
      ok(
        await page.evaluate((id) => document.activeElement.matches('#list .row[data-id="' + id + '"]'), id),
        'nach der Bestätigung nicht zurück auf der Karte'
      );
    },
    ['Mac'],
    null,
    { light: 'tag' }
  );

  test(
    'Zugang: Vorschau-Menü (Gedrückt halten) nimmt den Fokus und gibt ihn zurück',
    async ({ page }) => {
      await start(page);
      const cdp = await page.context().newCDPSession(page);
      const p = await page.evaluate(() => {
        const r = document.querySelector('#list .row[data-id="zvor"]').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
      await settle(page, 750);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await settle(page, 300);
      ok(
        await page.evaluate(() => {
          const m = document.querySelector('.lp-menu');
          return !!m && m.contains(document.activeElement);
        }),
        'Fokus nicht im Vorschau-Menü'
      );
      ok(
        await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle === 'none'),
        'Rahmen nach Fingertipp sichtbar'
      );
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Tab');
        ok(
          await page.evaluate(() => document.querySelector('.lp-menu').contains(document.activeElement)),
          'Fokus verlässt das Vorschau-Menü'
        );
      }
      ok(
        await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'),
        'mit Tastatur kein Rahmen im Vorschau-Menü'
      );
      await page.keyboard.press('Escape');
      await settle(page, 900);
      ok(
        await page.evaluate(
          () => !document.querySelector('.lp-menu') && document.activeElement.matches('#list .row[data-id="zvor"]')
        ),
        'Fokus nicht zurück auf der Karte'
      );
    },
    ['iPhone'],
    null,
    { light: 'tag', cdp: ['iPhone'] }
  );

  test(
    'Zugang: jeder Tab-Halt zeigt einen Rahmen, Mausklick nicht',
    async ({ page, device }) => {
      await start(page);
      // dokumentierter Ersatz für outline:none (styles.css): Schreibmarke, Linie unter dem Feld, Fläche im Menü,
      // Rahmen um Monate | Übersicht, Rahmen ums Label
      const RING = () => {
        const a = document.activeElement;
        if (!a || a === document.body) return 'body';
        const cs = getComputedStyle(a);
        if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) return 'outline';
        if (a.id === 'eBody') return 'ersatz:schreibmarke';
        if (a.matches('.yseg button') && getComputedStyle(a, '::after').boxShadow !== 'none') return 'ersatz:yseg';
        if (a.matches('.field input, .dsearch input')) return 'ersatz:linie';
        if (a.matches('input.sr') && a.closest('label') && getComputedStyle(a.closest('label')).outlineStyle !== 'none')
          return 'ersatz:label';
        if (a.matches('.ctxmenu button') && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') return 'ersatz:flaeche';
        return (
          'KEIN RAHMEN ' +
          a.tagName +
          '#' +
          a.id +
          '.' +
          a.className +
          ' «' +
          (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30) +
          '»'
        );
      };
      const bad = [],
        seen = new Set();
      const walk = async (where, n) => {
        for (let i = 0; i < n; i++) {
          await page.keyboard.press('Tab');
          await page.waitForTimeout(40);
          const r = await page.evaluate(RING),
            id = await page.evaluate(() => {
              const a = document.activeElement;
              return a.id + '|' + a.className + '|' + (a.dataset.key || a.dataset.id || a.dataset.act || '');
            });
          if (seen.has(where + id)) break;
          seen.add(where + id);
          if (r.startsWith('KEIN')) bad.push(where + ': ' + r);
        }
      };
      await walk('Start', 40);
      await page.evaluate(() => {
        openEntry(S.entries.find((e) => e.id === 'zvor'));
        if (!isDesktop()) go('entry');
      });
      await settle(page, 1100);
      await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      await walk('Blatt', 25);
      if (device === 'iPhone') {
        await page.evaluate(() => back());
        await settle(page, 1100);
      }
      await page.evaluate(() => go('settings'));
      await settle(page, 1100);
      await walk('Einstellungen', 45);
      ok(!bad.length, bad.slice(0, 5).join(' · '));
      await page.evaluate(() => back());
      await settle(page, 1100);
      // Mausklick: kein Rahmen
      const sel = device === 'iPhone' ? '#home .calbtn' : '#scMonth';
      await page.mouse.click(5, 5);
      await page.click(sel);
      await settle(page, 200);
      ok(
        await page.evaluate((s) => !document.querySelector(s).matches(':focus-visible'), sel),
        'Rahmen nach Mausklick sichtbar'
      );
    },
    ['iPhone', 'Mac'],
    null,
    { light: 'tag' }
  );
};
