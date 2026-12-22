// Start (läuft zuletzt)
'use strict';
/* ---------- start ---------- */
(async function start() {
  try {
    await DB.open();
    splitEntries(await DB.all('entries'));
  } catch (e) {
    logErr(e);
    toast('Speicher nicht verfügbar');
  }
  /* N · verwaiste Einstellungen aufräumen: Übergangsart, alte Sonnenzeiten, Schalter „Heute vor einem Jahr“, Wahl „Hell“ */
  try {
    localStorage.removeItem('journal.fx');
    localStorage.removeItem('journal.sunday');
    const w = JSON.parse(localStorage.getItem('journal.write') || 'null');
    if (w && 'mem' in w) {
      delete w.mem;
      localStorage.setItem('journal.write', JSON.stringify(w));
    }
    if (localStorage.getItem('journal.light') === 'hell') localStorage.setItem('journal.light', 'tag');
  } catch (e) {}
  reindex();
  await restoreDraft().catch(() => {});
  setTimeout(() => {
    for (const e of S.entries.slice())
      if (e.id && !hasContent(e) && e !== S.cur && !isSaving(e)) trashEmpty(e).catch(logErr);
  }, 4000); // alte, leere Einträge (z. B. vom anderen Gerät) still aufräumen
  const t = today();
  S.side.y = t.getFullYear();
  S.side.m = t.getMonth();
  renderHome();
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => {
      renderWeek();
      renderSide();
    });
  Sync.load();
  syncHint();
  purgeTrash().catch(() => {});
  Sync.soon(400);
  if (!Sync.on()) setTimeout(() => promptBackfill().catch(logErr), 2500);
  setInterval(() => {
    if (!document.hidden) Sync.run();
  }, 30000);
  /* Offline: einmal ein ruhiger Satz, dass nichts verloren geht; zurück online wird still abgeglichen (kurzer
     Hinweis nur, wenn vorher einer kam) */
  let offTold = false;
  window.addEventListener('offline', () => {
    syncHint();
    if (Sync.on() && !offTold) {
      offTold = true;
      toast(
        'Offline – deine Einträge bleiben sicher hier und werden abgeglichen, sobald wieder eine Verbindung besteht.',
        { ms: 5200 }
      );
    }
  });
  window.addEventListener('online', () => {
    Sync.soon(300);
    syncHint();
    if (offTold) {
      offTold = false;
      toast('Wieder online – wird abgeglichen', { ms: 2400 });
    }
  });
  // schon beim Öffnen offline
  if (!navigator.onLine && Sync.on()) setTimeout(() => window.dispatchEvent(new Event('offline')), 1200);
  setInterval(syncHint, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncHint();
  });
  if (isDesktop()) {
    S.stack = ['home', 'entry'];
    openEntry((S.byDate.get(keyOf(t)) || [])[0] || draftFor(keyOf(t)));
  }
  applyStack();
  // schreiben-6: nach dem Öffnen steht die Schreibmarke schon im Blatt von heute
  if (isDesktop()) {
    const f = () => setTimeout(typeHere, 60);
    let iw = false;
    try {
      iw = Intro.on && !Intro.done;
    } catch (x) {}
    if (iw) document.addEventListener('introdone', f, { once: true });
    else f();
  }
  const ready = () =>
    setTimeout(() => {
      S.ready = true;
    }, 300);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready, ready);
  else ready(); // ab jetzt dürfen Höhen gleiten (S.calMorph)
  matchMedia('(min-width: 960px)').addEventListener('change', () => {
    if (isDesktop() && S.stack[1] !== 'entry') {
      S.stack.splice(1, 0, 'entry');
      if (!S.cur) openEntry(draftFor(keyOf(today())));
    }
    applyStack();
    renderHome();
  });
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) {}
  let swTest = false;
  try {
    swTest = location.hostname === '127.0.0.1' && localStorage.getItem('journal.swtest') === '1';
  } catch (e) {} // nur für tests/t-update.mjs (lokaler Testserver ohne https)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || swTest)) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Neue Version liegt bereit: nie unter den Augen neu laden (Eröffnung, Lesen, Schreiben) – erst, wenn die App im Hintergrund ist.
    // Beim nächsten Öffnen kommt sie ohnehin; das hier ist für ein Fenster, das tagelang offen bleibt.
    let swapWaits = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swapWaits) return;
      swapWaits = true;
      // erst sichern, dann neu laden
      const swap = () => {
        if (document.hidden) saveCur().finally(() => location.reload());
      };
      document.addEventListener('visibilitychange', swap);
      swap();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden)
        navigator.serviceWorker
          .getRegistration()
          .then((r) => r && r.update())
          .catch(() => {});
    });
  }
  /* Ein neuer Tag (Wechsel um 4 Uhr), während die App offen blieb: Was auf „heute“ stand, geht mit. Das noch leere Blatt gehört dann zum
     neuen Tag (sonst landete der Eintrag von heute Abend unter gestern), und seine Uhrzeit ist die des Schreibens, nicht die des Öffnens.
     Geprüft jede Minute und sofort beim Zurückkommen – im Hintergrund ruht der Zeitgeber. */
  let lastDay = keyOf(today());
  const newDay = () => {
    const k = keyOf(today()),
      was = lastDay,
      e = S.cur,
      blank = !!e && !e.id && !hasContent(e);
    if (k === was) {
      if (blank && e.date === k) {
        e.created = new Date().toISOString();
        paintTime(e);
      }
      return;
    }
    lastDay = k;
    const t = today(),
      w = parseKey(was);
    // Auswahl und Monat nur, wenn sie noch auf dem alten „heute“ stehen (nicht, wenn jemand gerade zurückblättert)
    if (S.hm.sel === was && !S.yr) S.hm = { y: t.getFullYear(), m: t.getMonth(), sel: k };
    if (S.side.mode === 'month' && S.side.y === w.getFullYear() && S.side.m === w.getMonth()) {
      S.side.y = t.getFullYear();
      S.side.m = t.getMonth();
    }
    if (blank && e.date === was && S.stack.includes('entry')) {
      const b = $('eBody'),
        had = document.activeElement === b;
      openEntry(draftFor(k));
      if (had) focusEnd(b);
    }
    S.homeDirty = true;
    renderHome();
    updateYearLine();
  };
  setInterval(newDay, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) newDay();
  });
  updateYearLine();
  setInterval(updateYearLine, 5 * 60 * 1000);
})();
