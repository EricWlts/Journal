// Start (läuft zuletzt)
'use strict';
/* ---------- start ---------- */
(async function start() {
  try { await DB.open(); splitEntries(await DB.all('entries')); } catch (e) { logErr(e); toast('Speicher nicht verfügbar'); }
  /* N · verwaiste Einstellungen aufräumen: Übergangsart, alte Sonnenzeiten, Schalter „Heute vor einem Jahr“, Wahl „Hell“ */
  try { localStorage.removeItem('journal.fx'); localStorage.removeItem('journal.sunday');
    const w = JSON.parse(localStorage.getItem('journal.write') || 'null'); if (w && 'mem' in w) { delete w.mem; localStorage.setItem('journal.write', JSON.stringify(w)); }
    if (localStorage.getItem('journal.light') === 'hell') localStorage.setItem('journal.light', 'tag'); } catch (e) {}
  reindex(); await restoreDraft().catch(() => {});
  const t = today(); S.cal.y = S.side.y = t.getFullYear(); S.cal.m = S.side.m = t.getMonth();
  renderHome();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderWeek(); renderSide(); });
  Sync.load(); syncHint(); purgeTrash().catch(() => {}); Sync.soon(400);
  setInterval(() => { if (!document.hidden) Sync.run(); }, 30000);
  window.addEventListener('online', () => { Sync.soon(300); syncHint(); }); window.addEventListener('offline', syncHint);
  setInterval(syncHint, 5 * 60 * 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) syncHint(); });
  if (isDesktop()) { S.stack = ['home', 'entry']; openEntry((S.byDate.get(keyOf(t)) || [])[0] || draftFor(keyOf(t))); }
  applyStack();
  matchMedia('(min-width: 960px)').addEventListener('change', () => {
    if (isDesktop() && S.stack[1] !== 'entry') { S.stack.splice(1, 0, 'entry'); if (!S.cur) openEntry(draftFor(keyOf(today()))); }
    applyStack(); renderHome();
  });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { // neue Version verfügbar
      if (!hadController) return;
      if (typing()) { toast('Neue Version – wird beim nächsten Öffnen geladen'); return; }
      saveCur(); location.reload();
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}); });
  }
  let lastDay = keyOf(today()); setInterval(() => { const k = keyOf(today()); if (k !== lastDay) { lastDay = k; S.homeDirty = true; renderHome(); updateYearLine(); } }, 60000); // today() wechselt um 4 Uhr
  updateYearLine(); setInterval(updateYearLine, 5 * 60 * 1000);
})();
