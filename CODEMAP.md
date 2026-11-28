# CODEMAP

Stand: 2026-11-28. Zeilen per grep -n ermittelt, Stichproben mit sed geprüft. Skript-Reihenfolge: `<script src>` in index.html (Zeilen 185–196): core, home, calendar, side, entry, save, nav, ui, gestures, io, sync, start.

## Dateien
- `index.html` (198): HTML-Gerüst, Ansichten (Start, Kalender, Eintrag, Einstellungen), Kopf-Skript `lightStage`, Skript-Einbindung
- `styles.css` (1268): alle Stile, Nacht-Palette, iPhone- und Mac-Layout, Animationen
- `fonts/fonts.css` (plus `fonts/*.woff2`): Schriften (Instrument Serif, Manrope, Newsreader), lokal eingebunden
- `icons/` (u. a. `grain.png`, Filmkorn-Kachel): App-Symbole, Filmkorn
- `js/core.js` (148): Helfer, IndexedDB (DB), Zustand S, Suche-Leuchten, Zählwerk, Titel und Auszug (`cardExcerpt`)
- `js/home.js` (337): Startseite: Liste, Woche, Monat, Jahreslinie (`updateYearLine`, `yMonthShow`, `yMonthLink`)
- `js/calendar.js` (210): Kalender und Jahresansicht
- `js/side.js` (277): Mac-Seitenleiste (Woche, Monat, Jahr)
- `js/entry.js` (110): Blatt, Anrede, Tagesimpuls, Haptik
- `js/save.js` (192): Blatt-Hilfen, Speichern, Papierkorb, Eintrag öffnen und wechseln
- `js/nav.js` (333): Navigation (Stack), Karte wird Blatt, Aktionen, Löschen, Licht
- `js/ui.js` (466): Mac-Scrollleiste, Fokus und Tastatur, Pull-to-refresh, Sticky-Titel, Monat/Woche-Umklappen (`monthSnap`, `S.mCalc`, `S.monthToggle`, `closeLayout`)
- `js/gestures.js` (419): Touch-Physik, Gedrückt halten, Seitenmodus, Trackpad und Tastatur
- `js/io.js` (185): ZIP lesen, Day-One-Import, Sicherung, Info
- `js/sync.js` (194): Abgleich mit GitHub (Sync, applyRemote)
- `js/start.js` (32): Start (läuft zuletzt)
- `sw.js` (42): Service Worker, Cache-Version `journal-v116` (Zeile 2), Dateiliste `SHELL` (Zeile 3)
- `impulse.json`: Tagesimpulse (im SW-Cache)
- `tests/`: Playwright-Tests `run.mjs`, `t-*.mjs` (u. a. t-woche, t-jahr, t-kopf, t-kontrast, t-anim), `perf.mjs` mit `PERF.md`, `ANIMATIONEN.md`, Hilfen `helpers.mjs`, `mock-github.mjs`, `server.mjs`

## index.html
- Kopf-Skript 8–19: `lightStage` 9 (Licht vor dem ersten Bild, Stufen nach Uhrzeit), `window.lightStage` 10
- `hapL` 32 (haptischer Schalter), `app` 34 (Rahmen)
- Startseite `#home` 37–73: `scWeek`/`scMonth`/`scYear` 40, `dq` 43 (Suchfeld), `searchBtn` 44, `ptr` 47, `stickyTitle`/`homeTitle`/`homeTitleNext` 48, `yLineW`/`yrMini` 49, `mwd`/`yMarks` 50, `weekwrap` 51 (mit `.wkext`), `weektrack` 51, `yearlay` 51, `wkMini` 51, `todayLine`/`thisWeekBtn` 53, `sidecal` 54 (Mac-Seitenleiste), `scview`/`sctrack` 55, `scStat`/`scCount`/`scAway` 56, `scTodayBtn` 58, `weekStat`/`weekCount`/`weekLbl`/`weekAway` 62, `wkTodayBtn` 63, `otdY` 67 (An diesem Tag), `list` 68, `fabLabel` 70, `fabwrap` 70, `homePlus` 72
- Kalender `#calendar` 76–95: `tabMonth`/`tabYear` 81–82, `calTitle` 85, `calStats`/`calCount`/`calLbl`/`calAway` 86, `calTodayBtn` 87, `calarea`/`caltrack`/`calLegend` 90, `otd` 91
- Eintrag `#sf` 98 (Fläche der Karte→Blatt-Bewegung), `#entry` 99, `entryInner` 100, `eWd`/`eDn`/`eDt`/`eDtm`/`saveDot` 102 (Datum, Speicherpunkt), `trashBtn` 103, `doneBtn` 104, `eImp` 106 (Tagesimpuls), `eImpK`/`eImpNo` 107, `eImpPh`/`eImpT`/`eImpS` 108, `eBody` 111, `ePhotos` 112, `eMem`/`eMemT`/`eMemX`/`eMemW` 114 (Heute vor einem Jahr), `entryBtn` 115
- Einstellungen `#settings` 120–178: `fileDayOne` 126, `noteDayOne` 127, `fileBackup` 134, `noteBackup` 136, `syncRepo` 141, `syncToken` 142, `noteSync` 144, `trashList` 167 (Papierkorb), `about` 172
- Global 179–182: `toast` 179, `ctxmenu` 180, `confirm` 181, `cTitle`/`cText` 182

## styles.css
- 1–45 Grundlagen: `:root` 2 (Farben, Schriften, Kurven, Bewegungszeiten), Typografie 46
- 51 Regler-Symbol · 58–91 Startseite (`#home`, Kopf, Titel) · 92–131 iPhone-Startseite (Monat im dunklen Kopf, `.wkext` 110, `.weekwrap::after`)
- 132–229 Jahr (`.ylay`, `.yz`, `.yl`); `@keyframes softin` 230
- 269–278 Suche leuchtet (`glowin` 271); 279–287 Vorschläge (`chipin` 288)
- 298–314 Mac-Scrollleiste; 315–321 Monat-Pille beim Ziehen; 322–337 Hinweise beim Darüberfahren
- 338–359 Seitenleiste (Mac); 360–403 Zeitraum-Kapsel (`.scpill`); 404–416 Auswahl-Ring; 417–428 Ring auf iPhone und Mac; 429–443 Trackpad-Wischen
- 444–465 Zukunft („in 2 Wochen“); 466–531 Karten (Einträge, Löschen wischen ab 501)
- 532–589 Seiten (Kalender, Einstellungen); `@keyframes inl`/`inr` 559–560
- 590–652 Blatt (`#entry`, `.entry`); 653–657 Zählwerk; 658–665 Speicherpunkt (`inkpop` 666)
- 668–672 Licht; 673–675 Nacht; 676–692 Licht Phase 4 (Kopf-Variablen, Bewegungsgrößen 678); 693–702 Kopf-Verlauf; 703–705 Filmkorn; 706–722 Verlauf Mac und Kalenderseite
- 723–748 Einstellungen (`ptrspin` 747); 749–757 Mac-Hintergrund; 758–780 Nacht verfeinert
- 781–945 Mac ab 960 px (`softrise` 809; großer Bildschirm 926; sehr breite Bildschirme 935)
- 946–1006 iPhone-Feinschliff (Teil 2)
- 1007–1016 Grundlagen: Typografie, Schreibmarke, Textmarkierung
- 1017–1036 Blatt „Schlicht“ (Anrede 1023, leeres Blatt 1027)
- 1037–1071 Tagesimpuls; 1072–1084 Karte „Heute vor einem Jahr”
- 1085–1095 Federschalter „Beim Schreiben”
- 1096–1180 Karte wird Blatt (iPhone)
- 1181–1234 iPhone Gedrückt halten (Vorschau und Menü)
- 1235–1241 Einstellungen als Regler-Animation; 1242–1250 prefers-reduced-motion
- 1251–1260 Speichern-Fehler und Papierkorb; 1261–1265 Mindesthöhe leeres Blatt
- 1266–1268 Abnahme (Mac, iPhone auf breiten Fenstern)

## js/<datei>.js
- `core.js` (148): Helfer 4–18 (`$` 4, `keyOf` 6, `esc` 14, `toast` 18) · DB 21–47 (`DB` 21) · Zustand `S` 50–61, `reindex` 63, `hasEntry` 68, `setStat` 69 · Suche leuchten 76–90 (`LIT_SEL` 76, `litStagger` 78, `initLit` 86) · Zählwerk `setCount` 91, `countRange` 109 · `dayState` 114, `titleOf` 120, `excerptOf` 125, `cardExcerpt` 136
- `home.js` (337): Titel/Chips 3–20 (`titleHTML` 4, `chipWords` 6, `chipsHTML` 17) · Liste `renderHome` 21–64 · Woche 65–162 (`weekPanelHTML` 66, `renderWeek` 75, `setPill` 88, `flipTrack` 94, `pulseToday` 110, `weekToToday` 121, `calToday` 140, `slideTrack` 152, `shiftWeek` 159) · Monat 163–282 (`hmNext` 169, `hmPill` 180, `monthPanelHTML` 186, `updateYearLine` 199, `YM` 204, `ymBox` 205, `ymApply` 206, `ymGhost` 211, `yMonthShow` 222, `yMonthLink` 227, `renderHomeMonth` 236, `hmSelect` 253, `hmPick` 261, `weekMove` 266, `hmFollow` 267, `hmMove` 283) · `rowHTML` 312, `markCurrentRow` 320, `monthGridHTML` 325
- `calendar.js` (210): `periodOf` 4 · Jahr 5–174 (`yearGeo` 7, `yearCache` 17, `yearLayerHTML` 18, `yearLayerBuild` 22, `yearSig` 44, `yearIdle` 48, `yearPrep` 52, `yearLayout` 71, `ySegSync` 78, `yrPhoneLayer` 80, `zInit` 87, `yrEnter` 90, `yrLeave` 102, `yrIdle` 115, `yrToggle` 116, `yrPill` 123, `yrMove` 126, `yrToday` 139, `hmStats` 151, `yearHTML` 160) · `zoomVars` 62 · `renderCalendar` 175 · `dayLabel` 193, `renderOnThisDay` 195
- `side.js` (277): `renderSide` 16 · `animTitle` 39, `wipe` 71, `placeStat` 79 · `sideMove` 104 · `sideToday` 152, `stepPeriod` 168, `flipTo` 173, `markToday` 192 · `setSideMode` 204 · Monat ⇄ Jahr: `sideZoom` 240, `sideZoomEnd` 234, `morphSwap` 260 · `selectCalDay` 272, `shiftCal` 277
- `entry.js` (110): `renderEntry` 5 · Blatt (`setBody` 29, `markMt` 35, `bodyText` 36, `tidyBody` 47) · Beim Schreiben (`WS` 57, `toggleW` 59, `loadImp` 61, `paintImp` 73, `fitImp` 86, `impNext` 99) · Anrede `greetWord` 65, `acceptGreet` 66 · `haptic` 109
- `save.js` (192): `writeAids` 3, `draftFor` 23, `saveMark` 29, `onEdit` 37, `syncTrash` 53, `saveCur` 58, `saveEntry` 61 · Papierkorb: `splitEntries` 92, `trashEntry` 93, `trashEmpty` 102, `restoreEntry` 110, `purgeTrash` 117, `renderTrash` 123 · `openEntry` 131, `openEntryById` 132, `openDay` 133, `newEntry` 139, `adjacent` 157, `deskFade` 164, `switchEntry` 180
- `nav.js` (333): Stack `VIEWS` 4, `applyStack` 6, `go` 28, `back` 35 · Karte→Blatt `SF` 62, `sfEnd` 97, `sfOpen` 111, `sfClose` 129, `sfReopen` 158, `sfDragStart` 168, `sfDragEnd` 180 · Aktionen `deskSearch` 246, `dqRun` 255 · Löschen `setRow` 260, `askDelete` 266, `closeConfirm` 273, `deleteEntry` 274 · Licht `applyLight` 300, `setTheme` 309, `markFx` 320, `hideCtx` 324
- `ui.js` (466): Mac-Scrollleiste `rail` 5–90 · `focusEnd` 93 · `toTop` 138–149 · `yearSwipe` 152–169 · `searchSwipeClose` 170–177 · `pullToRefresh` 178–201 · `fitStuck` 203, `listMonthAt` 214, `setTitleNow` 224, `linkTitle` 229 · Sticky-Titel `stickyTitle` 237–288 · `monthSnap` 295–367 (`S.mCalc` 310, `closeLayout` 320, `S.monthToggle` 333) · `topRowOfList` 370, `sideJump` 376, `scrollListTo` 382 · `listSync` 397–459
- `gestures.js` (419): Touch-IIFE `touch` 6–162 (`frame` 18, `end` 91, `set` 181, `input` 189) · Plus-Feder 164 · `pageMode` 177–201 · `holdPeek` 205–310 (`build` 238, `show` 251, `peek` 258, `pick` 284) · `caret` 311–322 · `typewriter` 325–356 (`caretBottom` 327) · `desk` (Trackpad/Tastatur) 359–419
- `io.js` (185): `readZip` 4, `localParts` 45, `convertDayOne` 53, `blobToB64` 114, `exportBackup` 115, `askBackupConfirm` 131, `renderAbout` 180
- `sync.js` (194): `pool` 4, `cleanEntry` 6, `sniffType` 8 · `Sync` 14–159 (`load` 16, `saveMeta` 20, `markDeleted` 24, `prune` 27, `api` 32, `connect` 48, `head` 60, `run` 69, `cycle` 81, `pull` 95, `push` 118, `fetchPhoto` 150) · `applyRemote` 160
- `start.js` (32): IIFE `start` 4–31
- `sw.js` (42): `VERSION` 2, `SHELL` 3, `install` 5, `activate` 9, `fetch` 13

## Schlüsselfunktionen
- `saveCur` – save.js:58 – speichert geänderten Eintrag in IndexedDB, löscht leere Blätter und stößt den Sync an
- `saveEntry` – save.js:61 – schreibt einen Eintrag mit Signatur-Abgleich, gemeinsam für Speichern und Verlassen
- `openEntry` – save.js:131 – setzt S.cur, merkt die Signatur und rendert das Blatt
- `newEntry` – save.js:139 – öffnet ein neues leeres Blatt für heute (mehrere pro Tag erlaubt)
- `trashEntry` / `restoreEntry` / `purgeTrash` – save.js:93 / 110 / 117 – Papierkorb: in den Papierkorb, zurückholen, nach 30 Tagen endgültig entfernen
- `deleteEntry` – nav.js:274 – Löschanimation, DB.del, Sync.markDeleted, auf dem iPhone zurück zur Liste
- `askDelete` – nav.js:266 – öffnet die Löschbestätigung für eine ID
- `setBody` – entry.js:29 – schreibt den Text ins Feld, jede Zeile als eigener div
- `bodyText` – entry.js:36 – liest den Text aus dem Feld, unabhängig von div, br oder \n
- `cardExcerpt` – core.js:136 – Textauszug für die Karte in der Liste
- `rowHTML` – home.js:312 – baut die HTML-Karte eines Eintrags (gleicher Tag: nur Uhrzeit)
- `applyRemote` – sync.js:160 – übernimmt Einträge aus dem Abgleich und entfernt gelöschte
- `Sync` (Objekt) – sync.js:14 – Konfiguration, Status und Meta im localStorage, Abgleich mit GitHub
- `Sync.markDeleted` – sync.js:24 – merkt Löschungen für den nächsten Abgleich vor
- `Sync.prune` – sync.js:27 – vergisst vorgemerkte Löschungen, deren Datei remote fehlt
- `Sync.push` – sync.js:118 – lädt lokale Änderungen per GitHub-API hoch
- `Sync.pull` – sync.js:95 – holt Remote-Stand (Tree, rekursiv) und ruft applyRemote auf
- `DB.put` – core.js:44 – schreibt Datensatz in Store (readwrite-Transaktion)
- `applyLight` – nav.js:300 – setzt Tag, Nacht oder Automatik nach Tageszeit auf das Papier
- `lightStage` – index.html:9 – wählt die Lichtstufe schon vor dem ersten Bild
- `writeAids` – save.js:3 – setzt Tagesimpuls und Erinnerung „Heute vor einem Jahr“ auf das neue Blatt
- `deskSearch` – nav.js:246 – Suchfeld wächst aus der Lupe, Kopf bleibt sichtbar (aktive Suche)
- `renderSide` – side.js:16 – baut die Mac-Seitenleiste (Woche, Monat oder Jahr)
- `renderHomeMonth` – home.js:236 – Monat als Startseite (drei Felder vorher, jetzt, nachher)
- `updateYearLine` – home.js:199 – setzt den kupfernen Jahresstand (`--yp`)
- `yMonthShow` / `yMonthLink` – home.js:222 / 227 – Monatsabschnitt der Jahreslinie: Wechsel per Gleiten, Kopplung an die Scrollposition
- `monthSnap` – ui.js:295 – klappt den Monat beim Scrollen 1:1 zur Woche ein
- `sfOpen` – nav.js:111 – lässt die angetippte Karte zum Blatt wachsen (iPhone)
- `sfClose` – nav.js:129 – bringt das Blatt zurück zur Karte oder schiebt es nach unten
- `haptic` – entry.js:109 – kurzer Tipp-Impuls über das versteckte Switch-Element (iPhone)
- `go` / `back` – nav.js:28 / nav.js:35 – Stack-Navigation zwischen Ansichten

## G · Verlässlichkeit im Alltag (28.11.2026)
- Abgleich sichtbar: `Sync.meta.err {kind,at}` + `meta.last`; `Sync.health()`/`kindOf` (sync.js), `syncHint()` setzt `#syncDot` (am Regler-Symbol) und `#syncWarn` (Einstellungen › Abgleich); Tipp auf den Regler scrollt dorthin (nav.js, Aktion `settings`). `flashSecured()` zeigt 2 s `#savedTxt` „Gesichert“ nach erstem Upload des offenen Eintrags.
- Tagesgrenze 4 Uhr: `DAY_SHIFT`, `dayKeyOf`, `today()` (core.js); `draftFor` (save.js) = echte `created`, `date` nach Grenze; `renderEntry` zeigt Tag nach `date`, Uhrzeit nach `created`; `updateYearLine` (home.js) rechnet mit Verschiebung.
- Rückgängig: `toast(msg, {act, fn, ms})` (core.js), `undoDelete` (nav.js), `restoreEntry` nimmt vorgemerkte Löschung zurück.
- Schreibmarke: `caretEnd` + Fokus-Listener auf `#eBody` (ui.js).
- Drücken: Block `press` am Ende von ui.js (Web Animations auf `scale`), `pressClear(el)` vor jedem Messen von Karten (sfOpen, holdPeek), `pressDeeper` für Gedrückt halten (.96).
- Tests: `tests/t-alltag.mjs`.
