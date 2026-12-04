# CODEMAP

Stand: 2026-11-28 (premium-5: Zeilennummern unten verschieben sich um einige Zeilen – vor Änderungen per grep -n prüfen). Zeilen per grep -n ermittelt, Stichproben mit sed geprüft. Skript-Reihenfolge: `<script src>` in index.html (Zeilen 194–205): core, home, calendar, side, entry, save, nav, ui, gestures, io, sync, start.

## Dateien
- `index.html` (207): HTML-Gerüst, Ansichten (Start, Kalender, Eintrag, Einstellungen), Kopf-Skript `lightStage` (Zeilen 8–19), Skript-Einbindung
- `styles.css` (1298): alle Stile, Nacht-Palette, iPhone- und Mac-Layout, Animationen, Verlässlichkeit (Abschnitt G), Störfälle (H)
- `fonts/fonts.css` (plus `fonts/*.woff2`): Schriften (Instrument Serif, Newsreader), lokal eingebunden
- `icons/`: App-Symbole (Filmkorn `grain.png` seit feinschliff-7 entfernt)
- `js/core.js` (183): Helfer, Fehlerbehandlung (`errClean`, `logErr`), Tagesgrenze, `toast`, IndexedDB (DB), Zustand S, Suche-Leuchten, Zählwerk, Titel und Auszug (`cardExcerpt`)
- `js/home.js` (380): Startseite: Liste, Woche, Monat, Jahreslinie (`updateYearLine`, `yMonthShow`, `yMonthLink`)
- `js/calendar.js` (279): Kalender und Jahresansicht
- `js/side.js` (277): Mac-Seitenleiste (Woche, Monat, Jahr)
- `js/entry.js` (110): Blatt, Anrede, Tagesimpuls, Haptik
- `js/save.js` (393): Blatt-Hilfen, Speichern, Papierkorb, Entwurf-Rettung (`restoreDraft`), Eintrag öffnen und wechseln
- `js/nav.js` (350): Navigation (Stack), Karte wird Blatt, Aktionen, Löschen mit Rückgängig, Licht
- `js/ui.js` (513): Mac-Scrollleiste, Fokus und Schreibmarke (`caretEnd`), Tastatur, Pull-to-refresh, Sticky-Titel, Monat/Woche-Umklappen (`monthSnap`), Drücken-Effekt (`press`)
- `js/gestures.js` (420): Touch-Physik, Gedrückt halten, Seitenmodus, Trackpad und Tastatur
- `js/io.js` (260): ZIP lesen und schreiben (`crc32`, `makeZip`), Day-One-Import, Sicherung, Markdown-Export, Fehlerprotokoll, Info
- `js/sync.js` (236): Abgleich mit GitHub (Sync, Zustandsanzeige `syncHint`, `applyRemote`)
- `js/start.js` (33): Start (läuft zuletzt)
- `js/intro.js`: Eröffnung „Schön, dass du da bist.“ (einmal am Tag, läuft nach start.js)
- `sw.js` (42): Service Worker, Cache-Version `journal-v124` (Zeile 2), Dateiliste `SHELL` (Zeile 3)
- `impulse.json`: Tagesimpulse (im SW-Cache)
- `tests/`: Playwright-Tests `run.mjs`, `t-*.mjs` (u. a. t-alltag, t-stoerfall, t-export, t-umbruch, t-woche, t-jahr, t-kopf, t-kontrast, t-anim), `shots.mjs` mit Bildern in `tests/shots/`, `perf.mjs` mit `PERF.md`, `ANIMATIONEN.md`, Hilfen `helpers.mjs`, `mock-github.mjs`, `server.mjs`

## index.html
- Kopf-Skript 8–19: `lightStage` 9–18 (Licht vor dem ersten Bild, Stufen nach Uhrzeit), `window.lightStage` 10
- `hapL` 32 (haptischer Schalter), `app` 34 (Rahmen)
- Startseite `#home` 37–73: Einstellungs-Knopf mit `#syncDot` 42, `dq` 43 (Suchfeld), `stickyTitle`/`homeTitle`/`homeTitleNext` 48, `yLineW`/`yrMini` 49, `weekwrap` 51 (mit `.wkext`), `weektrack` 51, `yearlay` 51, `wkMini` 51, `todayLine`/`thisWeekBtn` 53, `sidecal` 54 (Mac-Seitenleiste), `scview`/`sctrack` 55, `scpill` 58 (Zeitraum-Kapsel), `yseg` 63, `otdY` 67 (An diesem Tag), `list` 68, `fabwrap` 70, `homePlus` 72
- Kalender `#calendar` 76–95: `calpill` 87 (Heute-Kapsel), `calarea`/`caltrack`/`calLegend` 90, `otd` 91
- Eintrag `#sf` 98 (Fläche der Karte→Blatt-Bewegung), `#entry` 99, `entryInner` 100, `eWd`/`eDn`/`eDt`/`eDtm` 102, `savedTxt` 102 (Gesichert-Hinweis), `saveDot` 102 (Speicherpunkt), `trashBtn` 103, `doneBtn` 104, `eImp` 106 (Tagesimpuls), `eBody` 111, `ePhotos` 112, `eTrouble` 113 (Speicher-voll-Hinweis), `eMem`/`eMemT`/`eMemX`/`eMemW` 115 (Heute vor einem Jahr), `entryBtn` 116
- Einstellungen `#settings` 121–178: `fileDayOne` 127, `syncWarn` 144 (Abgleich-Warnung), `syncRepo` 145, `trashList` 171 (Papierkorb), `about` 176, Fehlerprotokoll 179–181 (`errCount` 180, Knöpfe `errcopy` und `errclear`)
- Global 188–193: `toast` 188, `ctxmenu` 189, `confirm` 190, `cTitle` 191, `cText` 192
- Skripte 194–205

## styles.css
- 1–45 Grundlagen: `:root` 2 (Farben, Schriften, Kurven, Bewegungszeiten), Typografie 46
- 51 Regler-Symbol · 58–91 Startseite (`#home`, Kopf, Titel) · 92–131 iPhone-Startseite (Monat im dunklen Kopf, `.wkext`, `.weekwrap::after`, `.mfade` 117)
- 134–236 Jahr (`.ylay`, `.yz` mit Punkt `i` + Ziffer `b` (+ Ring `s` um heute), `.yl`, `.yseg`); `@keyframes softin` 237
- 269–278 Suche leuchtet (`glowin` 271); 279–287 Vorschläge (`chipin` 288)
- 298–314 Mac-Scrollleiste; 315–321 Monat-Pille beim Ziehen; 322–337 Hinweise beim Darüberfahren
- 338–359 Seitenleiste (Mac); 360–403 Zeitraum-Kapsel (`.scpill`); 404–416 Auswahl-Ring; 417–428 Ring auf iPhone und Mac; 429–443 Trackpad-Wischen
- 444–465 Zukunft („in 2 Wochen“); 466–531 Karten (Einträge; 484 mehrere Einträge am Tag; 501 Löschen wischen)
- 532–589 Seiten (Kalender, Einstellungen); `@keyframes inl`/`inr` 559–560
- 590–652 Blatt (`#entry`, `.entry`); 653–657 Zählwerk; 658–665 Speicherpunkt (`inkpop` 666)
- 668–672 Licht; 673–675 Nacht; 676–692 Licht Phase 4 (Kopf-Variablen, Bewegungsgrößen 678); 693–702 Kopf-Verlauf; 703–705 Filmkorn; 706–722 Verlauf Mac und Kalenderseite
- 723–748 Einstellungen (`ptrspin` 747); 749–757 Mac-Hintergrund; 758–780 Nacht verfeinert
- 781–926 Mac ab 960 px (`softrise` 809); 927–935 großer Bildschirm; 936–946 sehr breite Bildschirme
- 947–1007 iPhone-Feinschliff (Teil 2)
- 1008–1016 Grundlagen: Typografie, Schreibmarke, Textmarkierung; 1017–1019 Schreibfeld
- 1020–1039 Blatt „Schlicht“ (Anrede 1026, leeres Blatt 1030)
- 1040–1074 Tagesimpuls; 1075–1087 Karte „Heute vor einem Jahr”
- 1088–1098 Federschalter „Beim Schreiben”
- 1099–1183 Karte wird Blatt (iPhone)
- 1184–1235 iPhone Gedrückt halten (Vorschau und Menü)
- 1236–1242 Einstellungen als Regler-Animation; 1243–1251 prefers-reduced-motion
- 1252–1261 Speichern-Fehler und Papierkorb; 1262–1266 Mindesthöhe leeres Blatt
- 1267–1270 Abnahme (Mac, iPhone auf breiten Fenstern)
- 1271–1282 G · Verlässlichkeit (Abgleich-Zeichen, „Gesichert“, Hinweis mit Knopf); 1283–1285 Drücken gibt nach
- 1286–1298 H · Störfälle (ruhiger Satz, Textknopf)

## js/<datei>.js
- `core.js` (183): Helfer 4–14 (`$` 4, `keyOf` 6, `esc` 14) · `errClean` 16, `logErr` 25 · Tagesgrenze 4 Uhr: `DAY_SHIFT` 39, `dayKeyOf` 40, `today` 41 · `isDesktop` 42, `typing` 43 · `troubleHTML` 45 · `toast(msg, {act, fn, ms})` 49 · DB 56–81 (`open` 58, `tx` 70, `all` 77, `put` 79, `putMany` 80, `del` 81) · Zustand `S` 85, `reindex` 98, `hasEntry` 103, `setStat` 104 · Suche leuchten `LIT_SEL` 111, `litStagger` 113, `initLit` 121 · Zählwerk `setCount` 126, `countRange` 144 · `dayState` 149, `titleOf` 155, `excerptOf` 160, `cardExcerpt` 171
- `home.js` (380): Titel/Chips 4–20 (`titleHTML` 4, `chipWords` 6, `chipsHTML` 17) · Liste `renderHome` 21–64 · Woche 65–162 (`weekStart` 65, `weekPanelHTML` 66, `renderWeek` 75, `setPill` 88, `flipTrack` 94, `pulseToday` 110, `weekToToday` 121, `calToday` 140, `softIn` 147, `slideTrack` 152, `shiftWeek` 159) · Monat 163–282 (`hmNext` 169, `hmPill` 180, `monthPanelHTML` 186, `updateYearLine` 199 (rechnet mit `DAY_SHIFT`), `YM` 204, `ymApply` 206, `ymGhost` 211, `yMonthShow` 222, `yMonthLink` 227, `renderHomeMonth` 236, `hmSelect` 253, `hmPick` 261, `weekMove` 266, `hmFollow` 267, `hmMove` 283) · `rowHTML` 312, `markCurrentRow` 320, `monthGridHTML` 325
- `calendar.js` (338): `periodOf` 4 · Jahr 5–302 (`yearGeo` 7, `yearCache` 17, `yearLayerHTML` 18, `yearLayerBuild` 22 (Tage in Siebenerblöcken `.ywb` je Monatsgruppe `.ymg`), `yearSig` 45, `yearIdle` 49, `yearPrep` 53 · Monate ⇄ Übersicht: `yearLayOn` 79, `yearFlyPlan` 83, `yearFlyAnims` 105, `yearSet` 110, `yearLayout` 111, `yearFlyWatch` 127, `yearFlyEnd` 128, `yearWarm` 135, `yearRest` 146, `ySegSync` 147 · `yrPhoneLayer` 149, `zInit` 156, `yrEnter` 159, `yrLeave` 173, `yrIdle` 186, `yrToggle` 187, `yrPill` 194 · Jahr blättern (R): `yearWaveUnits` 203, `yearBlockOrder` 204, `yearWave` 210, `yearWaveStop` 227, `yearGhostDone` 228, iPhone-Nachbarjahre `yrNbFind` 233, `yrNbBuild` 234, `yrNbIdle` 239, `yrNbDrop` 248, `yrMonthFlush` 249, `yrMove` 250, `yrToday` 267 · `hmStats` 279, `yearHTML` 288) · `zoomVars` 63 · `renderCalendar` 303 · `dayLabel` 321, `renderOnThisDay` 323
- `side.js` (386): `renderSide` 16 · `animTitle` 39, `wipe` 75 (S: Hülle `.wm` mit fester Maske + gegenläufiger Inhalt `.wc`, nur transform), `unmask` 94, `placeStat` 98 · `updateSideSel` 92, `shiftSide` 97 · `sideMove` 104, `sideYearMove` 153 (Jahr blättern: Nachbarfeld übernehmen, altes Feld = Geist) · `sideToday` 171, `stepPeriod` 187, `flipTo` 192, `markToday` 211 · `setSideMode` 223 · Monat ⇄ Jahr: `sideZoomApply` 248, `yearFillNb` 249 (Nachbarjahre einzeln im Leerlauf), `sideZoomEnd` 255, `sideZoom` 261, `morphSwap` 281 · `selectCalDay` 293, `shiftCal` 298
- `entry.js` (110): `renderEntry` 5 · Blatt (`fullOf` 28, `setBody` 29, `markMt` 35, `bodyText` 36, `tidyBody` 47) · Beim Schreiben (`WS` 57, `toggleW` 59, `loadImp` 61, `AID` 62, `paintImp` 73, `fitImp` 86, `fitImpSmall` 91, `impNext` 99) · Anrede `greetWord` 65, `acceptGreet` 66 · `yearAgo` 107 · `haptic` 109
- `save.js` (225): `writeAids` 3, `draftFor` 23, `saveMark` 56, `onEdit` 64, `syncTrash` 80, `saveCur` 85, `saveEntry` 88 · Entwurf-Rettung: `keepDraft` 32, `dropDraft` 33, `restoreDraft` 34, `showFull` 45 · Papierkorb: `splitEntries` 124, `trashEntry` 125, `trashEmpty` 134, `restoreEntry` 142, `purgeTrash` 150, `renderTrash` 156 · `renderHomeSoon` 163, `openEntry` 164, `openEntryById` 165, `openDay` 166, `newEntry` 172, `navNeighbour` 179, `adjacentOf` 174, `adjacent` 181 · Eintrag wechseln am Mac (B3, ab 186): `deskNext` 196, `dirOf`, `partsOf` 205, Zählwerk `dnSet` 210 / `dnTidy` 216 / `dnPrep` 217, `dtmSet` 251, Fläche `PL` 256 / `plateEnd` 257 / `rowPrep` 265, Ring `dayPrep` 290, `deskPick` 311, Text `swParts` 317 / `swOut` 324 / `swIn` 329 / `swSwap` 335 / `swDrop` 347, `deskFade` 348, `switchEntry` 378
- `nav.js` (350): Stack `VIEWS` 4, `applyStack` 6, `go` 28, `back` 35 · Aktionen (Schalter) ab 195 (`settings` 195, `confirmdel` 225, `exportmd` 246, `errcopy` 247) · Karte→Blatt `SF` 62, `sfCl` 65, `sfRep` 73, `sfGeo` 80, `sfEnd` 97, `sfReset` 103, `sfSettle` 110, `sfOpen` 111, `sfClose` 130, `sfReopen` 159, `sfDragStart` 169, `sfDragEnd` 181 · `deskSearch` 255, `dqRun` 264 · Löschen `ROW_OPEN` 268, `setRow` 269, `closeRow` 274, `askDelete` 275, `closeConfirm` 282, `deleteEntry` 283, `undoDelete` 307 (Hinweis „Rückgängig“, 5 s) · Licht `applyLight` 317, `setTheme` 326, `markFx` 337, `hideCtx` 341
- `ui.js` (513): Mac-Scrollleiste `rail` 5–91 (`place` 27, `years` 32, `show` 45, `onScroll` 56, `move` 83) · `focusEnd` 93, `caretEnd` 94 · `toTop` 144–157 · `yearSwipe` 158–175 · `searchSwipeClose` 176–182 · `pullToRefresh` 184–207 · `fitStuck` 209, `listMonthAt` 220, `setTitleNow` 230, `linkTitle` 235 · Sticky-Titel `stickyTitle` 243–299 (`S.ptLive` während der Kompositor-Bewegung) · `monthSnap` 329 (S: `flyStart` 367 = Monat aus/ein als vorgerechnete WAAPI je Verbraucher von --p, `S.hp` Getter, `S.ptLive`; `closeLayout` 360, `run` 399, `takeover` 420, `scrollTween` 429) · `topRowOfList` 376, `sideJump` 382, `scrollListTo` 388 · `listSync` 403–477 · `pressClear` 478, `press` 479–512 (`pressDeeper` 509 für Gedrückt halten)
- `gestures.js` (420): Touch-IIFE `touch` 6–162 (`frame` 18, `end` 91, `set` 181, `input` 189) · Plus-Feder 164 · `pageMode` 177–201 · `holdPeek` 205–311 (`build` 238, `show` 251, `peek` 258, `close` 275, `pick` 285) · `caret` 312–323 · `typewriter` 326–357 (`caretBottom` 328, `glide` 341) · `desk` (Trackpad/Tastatur) 360–420
- `io.js` (260): `readZip` 4, `localParts` 45, `convertDayOne` 53, `blobToB64` 115, `exportBackup` 116 · `crc32` 132 (Tabelle `CRC_T` 131), `deflateRaw` 133, `makeZip` 135 · `exportMarkdown` 152 · Fehlerprotokoll `readErrLog` 188, `renderErrLog` 189, `copyErrLog` 194 · `askBackupConfirm` 202, `renderAbout` 254
- `sync.js` (236): `pool` 4, `b64ToBytes` 5, `cleanEntry` 6, `deviceName` 7, `sniffType` 8 · `sinceText` 14, `syncHint` 19 (setzt `#syncDot` und `#syncWarn`), `flashSecured` 32 (`#savedTxt` „Gesichert“) · `Sync` 36–201 (`load` 38, `saveMeta` 42, `on` 43, `status` 44, `branch` 45, `markDeleted` 46, `all` 47, `find` 48, `prune` 49, `soon` 53, `api` 54, `kindOf` 63, `health` 65, `errorText` 81, `connect` 88, `head` 100, `ensureRepo` 104, `run` 109, `cycle` 121, `pull` 135, `push` 158, `fetchPhoto` 192) · `applyRemote` 202
- `start.js` (33): IIFE `start` 4–31 (Sync, Tagesgrenze-Prüfung alle 60 s, Service Worker)
- `sw.js` (42): `VERSION` 2, `SHELL` 3, `install` 5, `activate` 9, `fetch` 13

## Schlüsselfunktionen
- `saveCur` – save.js:85 – speichert geänderten Eintrag in IndexedDB, löscht leere Blätter und stößt den Sync an
- `saveEntry` – save.js:88 – schreibt einen Eintrag mit Signatur-Abgleich, gemeinsam für Speichern und Verlassen
- `openEntry` – save.js:164 – setzt S.cur, merkt die Signatur und rendert das Blatt
- `newEntry` – save.js:172 – öffnet ein neues leeres Blatt für heute (mehrere pro Tag erlaubt)
- `trashEntry` / `restoreEntry` / `purgeTrash` – save.js:125 / 142 / 150 – Papierkorb: in den Papierkorb, zurückholen, nach 30 Tagen endgültig entfernen
- `deleteEntry` – nav.js:283 – Löschanimation, DB.del, Sync.markDeleted, auf dem iPhone zurück zur Liste; `undoDelete` nav.js:307 nimmt die Löschung zurück
- `askDelete` – nav.js:275 – öffnet die Löschbestätigung für eine ID
- `setBody` – entry.js:29 – schreibt den Text ins Feld, jede Zeile als eigener div
- `bodyText` – entry.js:36 – liest den Text aus dem Feld, unabhängig von div, br oder \n
- `cardExcerpt` – core.js:171 – Textauszug für die Karte in der Liste
- `rowHTML` – home.js:312 – baut die HTML-Karte eines Eintrags (gleicher Tag: nur Uhrzeit)
- `applyRemote` – sync.js:202 – übernimmt Einträge aus dem Abgleich und entfernt gelöschte
- `Sync` (Objekt) – sync.js:36 – Konfiguration, Status und Meta im localStorage, Abgleich mit GitHub
- `Sync.markDeleted` – sync.js:46 – merkt Löschungen für den nächsten Abgleich vor
- `Sync.prune` – sync.js:49 – vergisst vorgemerkte Löschungen, deren Datei remote fehlt
- `Sync.health` – sync.js:65 – liefert den Abgleich-Zustand für Anzeige und Hinweise; `syncHint` sync.js:19 schreibt ihn in die Oberfläche
- `Sync.push` – sync.js:158 – lädt lokale Änderungen per GitHub-API hoch
- `Sync.pull` – sync.js:135 – holt Remote-Stand (Tree, rekursiv) und ruft applyRemote auf
- `DB.put` – core.js:79 – schreibt Datensatz in Store (readwrite-Transaktion)
- `toast` – core.js:49 – Hinweis, optional mit Knopf (`act`, `fn`, `ms`)
- `troubleHTML` – core.js:45 – Störfall-Text mit Knöpfen (wie die leeren Zustände)
- `errClean` / `logErr` – core.js:16 / 25 – Fehler säubern (Schlüssel schwärzen) und ins Fehlerprotokoll schreiben
- `dayKeyOf` / `today` – core.js:40 / 41 – Tageszuordnung mit Grenze 4 Uhr (`DAY_SHIFT`)
- `restoreDraft` – save.js:34 – holt beim Start einen geretteten Entwurf zurück in einen Eintrag
- `caretEnd` – ui.js:94 – setzt die Schreibmarke ans Textende (Mac)
- `makeZip` / `crc32` – io.js:135 / 132 – ZIP-Datei ohne Bibliothek (für Export)
- `exportMarkdown` – io.js:152 – Export aller Einträge als Markdown im ZIP
- `copyErrLog` – io.js:194 – kopiert das Fehlerprotokoll
- `applyLight` – nav.js:317 – setzt Tag, Nacht oder Automatik nach Tageszeit auf das Papier
- `lightStage` – index.html:9 – wählt die Lichtstufe schon vor dem ersten Bild
- `writeAids` – save.js:3 – setzt Tagesimpuls und Erinnerung „Heute vor einem Jahr“ auf das neue Blatt
- `deskSearch` – nav.js:255 – Suchfeld wächst aus der Lupe, Kopf bleibt sichtbar (aktive Suche)
- `renderSide` – side.js:16 – baut die Mac-Seitenleiste (Woche, Monat oder Jahr)
- `yearLayout` – calendar.js:110 – Monate ⇄ Übersicht: spielt die vorgebauten WAAPI-Animationen (`yearFlyPlan`/`yearFlyAnims`) der sichtbaren Ebene ab, Umkehr per `reverse`, Ende in `yearFlyEnd`
- `renderHomeMonth` – home.js:236 – Monat als Startseite (drei Felder vorher, jetzt, nachher)
- `updateYearLine` – home.js:199 – setzt den kupfernen Jahresstand (`--yp`)
- `yMonthShow` / `yMonthLink` – home.js:222 / 227 – Monatsabschnitt der Jahreslinie: Wechsel per Gleiten, Kopplung an die Scrollposition
- `monthSnap` – ui.js:301 – klappt den Monat beim Scrollen 1:1 zur Woche ein
- `sfOpen` – nav.js:111 – lässt die angetippte Karte zum Blatt wachsen (iPhone)
- `sfClose` – nav.js:130 – bringt das Blatt zurück zur Karte oder schiebt es nach unten
- `haptic` – entry.js:109 – kurzer Tipp-Impuls über das versteckte Switch-Element (iPhone)
- `go` / `back` – nav.js:28 / nav.js:35 – Stack-Navigation zwischen Ansichten

## G · Verlässlichkeit im Alltag (28.11.2026)
- Abgleich sichtbar: `Sync.meta.err {kind,at}` + `meta.last`; `Sync.health()`/`kindOf` (sync.js), `syncHint()` setzt `#syncDot` (am Regler-Symbol, index.html:42) und `#syncWarn` (Einstellungen › Abgleich, index.html:144); Tipp auf den Regler scrollt dorthin (nav.js, Aktion `settings`). `flashSecured()` zeigt 2 s `#savedTxt` (index.html:102) „Gesichert“ nach erstem Upload des offenen Eintrags.
- Tagesgrenze 4 Uhr: `DAY_SHIFT`, `dayKeyOf`, `today()` (core.js); `draftFor` (save.js) = echte `created`, `date` nach Grenze; `renderEntry` zeigt Tag nach `date`, Uhrzeit nach `created`; `updateYearLine` (home.js) rechnet mit Verschiebung; `start.js` prüft alle 60 s den Tageswechsel.
- Rückgängig: `toast(msg, {act, fn, ms})` (core.js), `undoDelete` (nav.js), `restoreEntry` nimmt vorgemerkte Löschung zurück.
- Entwurf und Speicher-voll: `keepDraft`/`dropDraft`/`restoreDraft` (save.js), Hinweis `#eTrouble` (index.html:113) mit `troubleHTML`.
- Schreibmarke: `caretEnd` + Fokus-Listener auf `#eBody` (ui.js).
- Drücken: Block `press` am Ende von ui.js (479–512, Web Animations auf `scale`), `pressClear(el)` (478) vor jedem Messen von Karten (sfOpen, holdPeek), `pressDeeper` (509) für Gedrückt halten (.96).
- Fehlerprotokoll in den Einstellungen: index.html 179–181, `renderErrLog`/`copyErrLog` (io.js).
- Export: `exportMarkdown`, `makeZip`, `crc32` (io.js), Aktion `exportmd` (nav.js:246).
- Tests: `tests/t-alltag.mjs`, `t-stoerfall.mjs`, `t-export.mjs`, `t-umbruch.mjs`; Bilder für Sichtprüfung über `tests/shots.mjs` nach `tests/shots/`.

## premium-5 (28.11.2026)
- index.html Kopf-Skript: `sunPlace` (Ort aus `journal.loc` oder Zeitzone), `sunTimes` (Auf-/Untergang, eigene Rechnung), `lightStage` (Tag/Dämmerung/Abend/Spät)
- nav.js: `applyLight` (jede Minute), `toggleLocation` (Aktion `setloc`), `LIGHTS`; Aktion `syncnow` verbindet bei neuem Schlüssel
- styles.css: `:root` + `html[data-light=…]` Stufenvariablen (Abschnitt „L · Licht nach der Sonne“), registrierte Farbvariablen (`@property --paper/--sheetbg/--ink/--dimtext/--line`), Block „N · Einstellungen“ und „O · Heute-Karte und Plus im Kopf“ am Dateiende, Ziffern-Regeln „O · zwei Schriften“
- home.js: `todayCardHTML`; Kalender-Zeichen rein per CSS (`.dot::before` Ring, `.dot::after` Eintragspunkt, `--mk`)
- start.js: Aufräumen verwaister Schlüssel (`journal.fx`, `journal.sunday`, `journal.write.mem`, „hell“)
- io.js: `renderAbout` liest die Version aus sw.js
- Tests: t-licht (Sonne Leer, Papierkontrast), t-kopf (Heute-Karte, Kopf-Plus, Titel-Tipp), t-woche (Kalender-Zeichen)

## premium-6 (30.11.2026)
- index.html: `#eImp` nur noch `#eImpT` (Frage, `.iq`) + `.isrc` mit `#eImpS` und Knopf `.inext` (`impnext`); `#eMem` entfernt
- entry.js: `paintImp`, `impNext` (Höhe gleitet über `.hgt`), `WS` ohne `mem`; `yearAgo`, `fitImp`, `fitImpSmall` entfernt
- save.js: `writeAids` ohne Erinnerung; `syncTrash` (nur `e.id`); `openEntry` räumt leer verlassenen Eintrag auf
- gestures.js: `pageMode` 60 s; `caret` nur iPhone; `typewriter` mit `glide(to)` (zeitbasiert, 70 % → 42 %); neu `softCaret` (`.ecaret`, `probe`, Map `K`, `S.caretPlace`)
- ui.js: `focusEnd` hält `#entry.scrollTop`; `listSync` mit `toNow`/`userTop`; `topRowOfList` überspringt `.todaycard`
- styles.css: Abschnitt „Tagesimpuls (premium-6)“ (ersetzt Schritt 5 + `.emem`), `.dot::after` im Kreis, am Ende „Q · Schreiben am Mac“ (Scrollbalken, `.ecaret`, `@keyframes cblink`) und sticky `.todaycard` (Mac)
- Tests: t-feinschliff (Impuls rückt nicht), t-woche (Punkt im Kreis), t-kopf (Mac-Heute-Karte sticky), t-anim (Ausnahme `.ecaret`)
## P · Safari-Glätte (30.11.2026)
- styles.css: Abschnitt „P · Safari-Glätte“ am Dateiende (Rundungen von `.view`/`#settings`/Startseite unter dem Blatt springen verdeckt statt zu animieren); lokal geändert: `.mday` 2D + 3D nur `.weekwrap.mopen .mpanel:nth-child(2) .mday`, `.row > span`/`.row::after` (Löschen per transform, 96px-Feld + Schatten), `@property --hch` (nicht vererbt, `.wkext`/`.weekwrap::after` erben)
- home.js: `renderHome` tauscht nur den Kopf der Liste (Heute-Karte ⇄ Vorschläge), wenn die Karten gleich bleiben (`S.listBody`, `S.listHeadN`); `renderHomeMonth(lazy)` baut nicht neu bei gleichem Inhalt (`S.hmHTML`), `lazy` = nur das sichtbare Feld, Nachbarn nach 760 ms (`renderHomeMonth.t`); `hmSelect` verwirft den Merker und baut bei offenem Monat keine Nachbarn; `hmMove` startet Geist + Titel sofort, baut im übernächsten Bild (doppeltes rAF); `hmFollow` setzt den Zwischenstand ohne Titel (`S.titleHold`)
- ui.js: `rail` → `onScroll` sammelt, `railScroll` einmal je Bild, Stil nur bei Änderung (`W`); `stickyTitle.update` misst erst (Versatz `dpt` für alles unter --pt), schreibt dann; `fitStuck` nur bei geändertem Zustand/Text (`fitKey`)
- gestures.js: Runterziehen der Einstellungen – Rundung der Startseite springt am Ende statt zu animieren
- tests/perf.mjs: neue Abläufe „Liste scrollen“, „Gedrückt halten“, „Löschen-Wischen“; Spalte Rechenzeit Hauptfaden (Thread-Zeit, Median)

## premium-7 (30.11.2026 abends)
- index.html: `styles.css?v=NN`, `js/*.js?v=NN` (= Nummer aus sw.js `VERSION`); `#savedTxt` entfernt
- sw.js: `V`/`VQ` (Versionsanhang für SHELL), Installieren mit `cache:'reload'`, Seite mit `cache:'no-cache'`
- entry.js: `setBody` (U+2028 → `<br>`), `bodyText` (`walk(n, inBlock)`, `lastIn`)
- ui.js: Umschalt+Enter im keydown von `#eBody` (`insertLineBreak`); `holdTop` (`S.holdTop`); `press.pick` überspringt Mac-Tage
- save.js: `saveMark` nur Fehler sichtbar; `onEdit` → reindex/Liste bei leer ⇄ nicht leer; core.js `reindex` ohne leere Einträge; home.js `renderHome` (`shown`)
- start.js: Aufräumen leerer Einträge (4 s nach Start), Offline-/Online-Hinweis
- sync.js: `flashSecured` entfernt
- styles.css: `.dot` padding-top (Ziffern mittig im Ring), `.dot::after` bottom 17 %, `.scnav .yseg` 72px-Knöpfe + `translate` bei Heute
- Tests: t-version (Versionen), t-feinschliff (Umschalt+Enter, leer getippt), t-alltag (Speichern unsichtbar, Offline-Hinweis; Mac-Tage ohne Drücken)

## premium-8 (30.11.2026 abends)
- index.html: `#todaySheet` (`.tsheet`/`.tsin`/`.tsbtn`) in `.scinner` unter `.scnav`; Einstellung „Begrüßung“
- home.js: `renderHome` – `noToday`, Heute-Karte nur iPhone, `#todaySheet` am Mac
- entry.js: `greetWord` = „Schön, dass du da bist.“, `acceptGreet` leer
- save.js: `writeAids` Platzhalter immer „Was möchtest du festhalten?“
- gestures.js: `typewriter` → im Vollbild `turn(b)` (Umblättern, `.pageturn`)
- styles.css: Impuls `.iq`/`.isrc` (Kapitel-Motto), am Ende „S · premium-8“ (`.tsheet`, `.pageturn`, `#entry::before`, `.app.a4 .entry` 100vh); alte sticky `.todaycard` (Mac) entfernt
- Tests: t-brief (Begrüßung nie Titel), t-kopf (Mac-Papierblatt), t-feinschliff (Seiten im Vollbild)
- Tests S (01.12.2026): `tests/strom.mjs` (Stromsparmodus-Prüfung je Ablauf), `tests/ablaeufe.mjs` (gemeinsame Abläufe für perf.mjs und strom.mjs), `tests/t-strom.mjs` (Monat aus/ein: Kompositor = CSS-Formel)
- Tests F (01.12.2026, v127): `tests/glitch.mjs` (Bildfolgen aller Abläufe + Unterbrechungen, Reste-Prüfung) und `tests/glitch.py` (Blitzer/Sprünge). Code dazu: `queueShift`/`whenFree`/`drainShift` (nav.js, schnelle Pfeil-Klicks), `S.ready` (start.js, erst danach bewegt sich die Mac-Karte), `wkgMovers` inkl. `.otdy` (calendar.js), `animTitle`-Phasen `el._ph` (side.js), `morph` animiert auch `.scnav` (ui.js), `morphSwap` Geist mit aktueller Deckkraft
- S (01.12.2026 nachmittags): calendar.js `wkGrowStart` 168 / `wkGrowRun` 175 (Jahr auf/zu iPhone: Höhe springt, `.wkgrow` + FLIP), ui.js `morph` 495 / `mEnd` 490 in `listSync` (Mac-Kalenderkarte: `S.calMorph`, genutzt von `apply`, `S.calOpen`, `renderSide` (is-week), `renderHome` (Papierblatt))

## E · Eröffnung (01.12.2026, v128)
- `index.html`: Kopf-Skript setzt `intro-on` + `intro-hg` vor dem ersten Bild, wenn `sessionStorage` `journal.introS` fehlt (= neu geöffnet, nicht neu geladen; unter `navigator.webdriver` nur mit `journal.introTest`); Bühne `#intro` (`.i-dark`, Sonne `.i-sun > .i-drift > .i-wide/.i-swell`, `.i-cam` mit Kicker `.i-kick`, Begrüßung `.i-greet > .wm > .i-gt`, Linie `.i-line` mit `.i-tr/.i-cu/.i-tk`) nach `.statusfill`.
- `js/intro.js` (`Intro`): `begin` (Maße aus der echten Jahreslinie, Zeitplan Mac T=3,45 s / iPhone T=3,3 s), `phaseB` (wartet auf `S.ready`; `--icard`, Startseite per `translate` von der Linie an ihren Platz, Kopf blendet ein, Karten klappen gestaffelt auf, Mac-Blatt öffnet wie eine Seite `rotateY`, Hintergrund dunkel → Bernstein → Papier über `#introBg` (Mac) bzw. `#list::before/::after` (iPhone)), `finish(quick)` räumt alles ab (Animationen, Inline-Stile, Klassen, Bühne). Überspringen: pointerdown/keydown; `visibilitychange` beendet; Netze 16 s (JS) und 18 s (CSS `introSafe`).
- styles.css: Abschnitt „E · Eröffnung“ am Ende (`intro-run`, `intro-hair`, `intro-end`, Nacht ohne Bernstein-Zwischenton).
- Karten-Ton einheitlich (iPhone = Mac): `--card` rgba(255,252,245,.6), Nacht Leinen 5,5 %. iPhone-Heute-Karte = Papierblatt „Schön, dass du da bist.“ (`.tst/.tsg/.tss`, `todayCardHTML`; `sfGeo` nimmt `.tsg` als Anker).
- Test: `tests/t-intro.mjs` (einmal am Tag, nur Kompositor-Eigenschaften, sauberes Ende, Tippen überspringt, reduzierte Bewegung).

## B1 · Monat wechseln als laufende Welle (02.12.2026, v130)
- side.js: `ROLL` 123 (Werte), `rollBox` 125 (Fach mit neuem `.rn` im Fluss + altem `.ro` darüber), `rollTidy` 135 (zurück zu schlichtem Text), `rollStop` 139 (sofort an das Ziel, aufgerufen in `animTitle`), `rollTitle` 144 (Monatswort rollt, Jahr steht bzw. Ziffern rollen, Jahr gleitet per translateX); `sideMove` 190: `wave` (Monat → Monat) = Spaltenwelle + `rollTitle` + `#scStat.mxf`
- home.js: `hmMove` 315: `wave = !col` (offener Monat) = Spaltenwelle + `rollTitle` + `#weekStat.mxf`; Geist übernimmt `--p` des Felds
- core.js: `setStat` 104 lässt die Zählung während `.mxf` beim Wechsel auf „leer“ stehen (blendet mit altem Wert aus)
- styles.css: Abschnitt „B1 · Monat wechseln“ am Ende (`.title .rl/.rn/.ro/.rg`, `.mxf`)
- Tests: `tests/t-welle.mjs`; `tests/glitch.mjs` (neuer Ablauf, Reste `rl`/`mxf`/`.rn/.ro/.rg`); `tests/t-anim.mjs` Ausnahme `.mxf`

## B2 · Monat ausfahren als Vorhang (02.12.2026, v131)
- home.js: `monthPanelHTML` 207 schreibt `--sr` (Zeile der Auswahl) und `--mvh` ((Zeilen − 1)·48px) ans Feld; `hmSelect` 281 setzt `--sr` nach
- ui.js: `flyStart` 368 – Tage als Block (−sr·48·p, darunter −6px·p), Feld `.mpanel` als untere Hülle per `translate` (−mvh·p), Tage gegenläufig; Deckkraft 0 nur bei p = 1 (step-end)
- styles.css: `.mpanel{align-self:start}`, `.mday`-Formeln ohne scale/Deckkraft-Verlauf, `.weekwrap.mopen:not(.yrt)` Hülle (`.weektrack`/`.morphghost`/`.mpanel` `overflow-y:clip`)
- Tests: `tests/t-vorhang.mjs`; `tests/t-woche.mjs` (Umkehren misst die Zählzeile)

## B3 · Eintrag wechseln am Mac in einem Zug (02.12.2026, v132)
- save.js: `deskFade(open, id, next)` – misst erst (`deskPick` → `rowPrep`/`dayPrep`/`dnPrep` liefern je eine Schreib-Funktion), schreibt dann im selben Bild: Fläche `.rplate` in `#list` gleitet (`PL`, Ende `plateEnd`), Ring gleitet in derselben Reihe (WAAPI auf `.dot::before`, `.rgl`/`.rgo`), Tageszahl rollt je Ziffer (`dnPrep`; Kopien `b.o` mit `data-i`, schnell hintereinander: Startlage hinter der hinausrollenden Ziffer, gleiche Ziffer kehrt um). Text: `swOut` (0,16 s ease-in) → nach 160 ms `swSwap` (ruft `open`, d. h. renderEntry) → `swIn` (0,38 s ab 0,15 s, ab der 3. Zeile + Fotos 0,20 s); Gleiches (Anrede/erste Zeile, Wochentag, Monat, Jahr, Uhrzeit) wird nicht angefasst. Während der Ausblende zurück zum offenen Eintrag holt die Teile zurück. `switchEntry` (Mac) rechnet vom Ziel eines laufenden Wechsels weiter; das mitgezogene Trackpad-Blatt gleitet zurück.
- entry.js: `renderEntry` am Mac über `dnSet` (Fächer `.dg > b`, `data-n`) und `dtmSet` (`.mo`, `.yr`, `.ti`); `.in-l/.in-r` nur noch iPhone.
- nav.js: Klick auf Karte bzw. Kalendertag setzt Auswahl/Ring nicht mehr selbst (macht `deskFade`).
- styles.css: Abschnitt „B3 · Eintrag wechseln“ am Ende (`.dn` Fächer + Maske `.roll`, `#home > #list{isolation}`, `.row > span{z-index:1}`, `.plv` (content-visibility sichtbar, damit die Texte über der Fläche liegen), `.plt`/`.plo` Farbübergänge, `.rgl/.rgo`).
- Tests: `tests/t-wechsel.mjs`; `t-karten` (Mac-Wechsel: Text blendet, Blatt bleibt); `t-anim` Ausnahme `.row.plt`; `ablaeufe.mjs` Ablauf „Eintrag wechseln (Fläche, Ring, Zählwerk)“ (perf/strom/glitch); `glitch.mjs` drei Abläufe „Mac Eintrag …“ (Filter „Mac Eintrag“), Reste `.rplate`, `#eDn b.o`, `plt/plo/plv/rgl/rgo/roll`.

## B4 · Blatt öffnen, filmisch (iPhone, 02.12.2026, v133)
- nav.js: Folge nach `sfDragEnd` – `SQ`, `SQ_LAND` (880 ms), `sqPen`/`sqTip` (Strichspitze), `sqOv` (Kopie `.sqo` von Tag/Datum, Kürzel `.k`, Buchstaben in `.r`), `sqStrips` (Papierstreifen `#entry > .sqc > i`), `sqA`, `sqStart(kd)`, `sqClear`, `sqFinish`, `sqKill`, `sqReveal`, `sqStop`, `sqRelease`, `sqReopen`; Zuhörer pointerdown/touchstart/wheel/keydown/input auf `#entry`. Eingehängt in `sfOpen` (vor `sfGeo`), `sfClose` (`sqStop`, `sqOv` für das Kürzel, `sqRelease`), `sfEnd`/`sfReset`/`sfReopen`; `sfGeo` setzt `--wtf`; `applyStack` startet die Folge beim Rückfall ohne Karte (`applyStack.top`). `.app.sfc` = Schließen.
- entry.js: `renderEntry` beendet eine laufende Folge (iPhone).
- styles.css: `--se`/`--pen` in :root; Abschnitt „Karte wird Blatt“ mit 0,82 s --se / 0,62 s; am Ende „B4 · Blatt öffnen, filmisch“ (`.sqt`, `.sqo`, `.sqc`).
- Tests: `tests/t-blatt.mjs`; `t-anim` (Budget 0,82/3,1/0,62 s, Ausnahme); `ablaeufe.mjs` iPhone „Eintrag öffnen / schließen“ 3300/800 ms; `glitch.mjs` drei Abläufe „Eintrag öffnen, …“, Reste `.sqo/.sqc`.

## B5 · Jahr öffnen/schließen als Welle (iPhone, 02.12.2026, v134)
- calendar.js: `yearLayerBuild` 22 (iPhone, Monate: Spaltengruppen `.ycol` mit `--gc`; sonst Siebenerblöcke `.ywb`, iPhone mit `--gc` aus der Lage; `data-g`, `data-lw`), `yearGroupOpen` 47, `yearGroup` 51 (Umhängen passend zur Lage), `yearSet` → `yearGroupSoon` 129 (im Leerlauf, je Ebene eine Aufgabe), `yearWaveUnits` gruppiert vorher sofort; `ySegSync(snap)` 169 (aria-pressed, Punkt `--dx`, Wörter einmal gemessen `el._x`); `yrPhoneLayer` 181 zieht eine falsche Lage ohne Neubau nach; `WKG.D` 875 (Vorhang); `cntRoll` 226 (Zahl rollt als Ganzes, „Tage“ gleitet); `yrEnter` 248 (Klassen `.yr/.ylock/.ywk`, Monate per `.pre`-Wechsel im übernächsten Bild mit `--yd0`, `rollTitle`, `wkGrowRun`, `S.yrO` nimmt `.yrt/.ylock` nach 1,45 s ab); `yrLeave` 265 (`.yrt/.ylock` wieder an, `rollTitle` vor `renderHomeMonth`, `.ywk` fällt im übernächsten Bild mit `--yd1`, Ende nach 1150 ms). `yearPrep`/`zoomVars`/`zInit` nur noch Mac (sideZoom).
- home.js: `renderHomeMonth` im Jahr nur `yrPhoneLayer()` (kein `.zmo` mehr); Zeilenzahl-Gleiten nicht während `#home.ylock`.
- index.html: `.yseg` (iPhone direkt in `.herofoot`, Mac in `.scnav`) = `.ysi` > 2 × `button` (mit Stütze `i.yst`) + `i.ydot`; Wochentagskürzel `#mwd > .wdk`.
- styles.css: `.yseg`-Block (Wörter, Strich, Punkt, Tippziel) bei „Jahr (PLAN 4b)“; `.weekwrap.yr` Höhe −10 px; am Ende Abschnitt „B5“ (Welle, Vorhang-z-index, `.otdy` immer gebaut/unsichtbar, Schalter rollt, `#weekCount.rl`, Kalendersymbol 20,5 px, reduzierte Bewegung).
- Tests: `tests/t-jahrwelle.mjs`; `t-anim` (Budget 1,4 s, Ausnahme B5); `t-jahr`/`t-woche` angepasst (Schließen dauert 1,15 s; „An diesem Tag“ außerhalb des Jahrs unsichtbar statt display:none); `ablaeufe.mjs` iPhone „Jahresübersicht auf / zu“ 1450/1200 ms; `glitch.mjs` drei neue Jahr-Abläufe, Reste `.cro/.crn`.

### schreiben-6 (02.12.2026, v135)
- gestures.js `typewriter`: neu `glide(to)` (240 ms, Ziel wird übernommen), `lineOf()` (Zeilenmitte ± ½ Zeilenhöhe), `keep()` hält die Schreibzeile ab 50 % auf halber Höhe – auch im Vollbild; `turn`/`.pageturn`/`caretBottom` ENTFERNT.
- entry.js: `setBody('')` = `<div><br></div>` (ohne `.bl`), `tidyBody` setzt `.bl` nie mehr beim Tippen (nur Entfernen); save.js `writeAids` ohne `data-g` (kein Gruß auf dem Blatt; `greetWord`/`WS.greet` bleiben ungenutzt), `onEdit` → `liveRow(e)` bzw. `S.liveFlip`.
- home.js: `listFlipStart`/`listFlipRun` (Live-Zeile: Karten gleiten per FLIP, neue Karte blendet ein), `liveRow` (Kartentext schreibt mit); `#todaySheet` (Mac) ENTFERNT (HTML, home.js, intro.js).
- ui.js: `canTypeHere`/`typeHere` + document-`keydown` (Buchstabe ohne Fokus → Blatt von heute); start.js fokussiert nach dem Start bzw. nach `introdone` (Ereignis aus intro.js `finish`).
- save.js: Zählwerk über mehrere Tage `dnSeq`/`dnStrip`/`dnStripEnd`/`dnStripShown`, `DN_EZ`, `dnDur`; `deskPick` setzt `SW.rd`/`SW.re` (Ring gleitet im selben Takt).
- styles.css: `.ebody > div + div{margin-top:.6em}` fest, erste Zeile in der Textschrift, Platzhalter in der Textschrift; `.iq` Instrument Serif kursiv 28/36px; Mac `.entry .edate` sticky (top 104/120px, `grid-row:1 / span 4`); `#entry::before` = haftender Papierverlauf oben (64px); `.dstrip`, `.dg.hid`.
- Tests: neu `t-schreiben.mjs`; angepasst `t-brief`, `t-feinschliff` (Vollbild = Schreibmaschine), `t-kopf` (kein Heute-Kasten), `t-licht` (Verlauf im Papierton erlaubt), `t-wechsel` (Streifen), `t-jahr` (Ende nur der Jahresebene).

## feinschliff-7 (04.12.2026, v136)
- gestures.js `typewriter`: `keep()` hält die Unterkante der Schreibzeile bei 70 % (`vr.height * 0.7`), `glide()` 380 ms `out3`.
- styles.css „Kopf-Verlauf“: neben `--grad` die Tiefe `--dep` (radial, oben links, `--dpY` = Höhe der iPhone-Kopfzeile, `--dpH` feste Höhe) – jedes Stück (`#home > .hero:first-of-type`, `.stickytitle`, `.ylinew`, `.mwd`, `.weekwrap`, `.wkext`, `.herorest`) zeichnet denselben Verlauf um seinen Abstand verschoben; Mac: `--depM` auf `.hero.herorest::after` (eine Fläche über die ganze Karte) + Innenkante je Stück (`.cmorph` ohne Unterkante, `.cmext > i` trägt sie); `.calhero::after` mit Tiefe. Filmkorn (`icons/grain.png`, `::before`-Regeln, SW-Eintrag) entfernt.
- styles.css am Ende „feinschliff-7 · Pfeile frei“: `.scpill:not(.wkpill)` ohne Kasten, `.scp-h` absolut links daneben (`right:100%`, Punkt `::after`); iPhone `.wkpill` Punkt statt Ring/Pfeil. Alte Mechanik (Abschnitt „S · Heute-Kapsel ohne clip-path“, `clip-path`/`--hw` am Mac) entfernt. JS unverändert (`side.js` setzt weiter `.on`, `dir-l/dir-r`).
- styles.css: Blattkante `.view:not(#home)` (Mac) fein, Nacht neu, 1×-Bildschirme 1px (`@media (resolution < 2dppx)` am Ende).
- Tests: `t-schreiben` (70 %, 600 px), `t-feinschliff` (Vollbild 70 %), `t-kopf` (kein Korn, Tiefe stetig, Pfeile fest, „Heute“ bei 960 px), `t-licht` (Korn-Test entfernt).

## zahl-8 (04.12.2026, v137)
- save.js: `DN_EZ`, `DN_SLOW` (1,5), `dnSeq` (mit `.keys` = Datumsschlüssel), `dnDur`, `DNW`/`dnWidths` (Ziffernbreiten je Schriftgröße, neu nach `document.fonts.ready`), `dnColumns(seq, d, txt, dur, ease, off)` (Zählwerk je Ziffer, `el._run` = `{txt, seq, n, cols:[{col, a, i, kx, ky}], t}`), `dnRunNow` (Schritt/Zahl/Abweichung je Stelle mitten im Lauf), `dnRunEnd` (Aufräumen); `dnSet` kehrt bei laufendem Lauf auf dieselbe Zahl früh zurück; `dnPrep(txt, d, seq, key)` startet von der sichtbaren Zahl; `dnTidy` lässt einen Lauf in Ruhe; `rowPrep` nutzt `SW.rd`/`SW.re` (Fläche = Dauer/Kurve der Zahl). `dnStrip`/`dnStripEnd`/`dnStripShown`/`.dstrip` entfernt.
- styles.css „B3“: `.dn .dcol` (+ `b`) statt `.dstrip`.
- Tests: `t-wechsel` (Zählwerk je Ziffer, Abnahme a–f).

## licht-9 (04.12.2026, v138)
- index.html Kopf-Skript: `sunPlace`, `sunTimes` (unverändert), `lightState(m, r, s)` (reine Funktion), `lightNow(d)` (Ort, Polartag 8:00/17:00, zu kurze Nacht = keine), `lightVars(o)` (Tabellen `P` Sand / `N` Warme Kohle, `--ground`, `--gink`/`--groundink` per Kontrast, `--card/--cardh/--cardp`, `--cur`, `--a4bg`, `--ghair`, `--mist`/`--futa` beim Glühen, `--hg`), `lightPaint(Lv, smooth)` (inline auf html, entfernt alte Schlüssel, Minutenschritt beendet angestoßene Farb-Übergänge sofort), `lightFor(mode)`; erster Anstrich vor dem ersten Bild. `lightStage`/`data-light` ENTFERNT.
- nav.js: `LIGHTS` = auto/tag/nacht (alte Werte → auto), `LS`, `applyLight(how)` ('hand' 2,4 s über `html.lt`, 'tick' jede Minute, sonst ohne Effekt), `lightCommit`, `lightBusy`, `nightFall` (View Transitions 3,6 s, wartet auf laufende Übergänge, Rückfall `html.ltn`, theme-color zur Mitte), `setTheme` aus den Inline-Werten (iPhone Kopf, Mac `--ground`, Vollbild `--a4bg`).
- styles.css: Stufen-Blöcke entfernt; `@property` für `--ground/--card/--cardh/--cur/--inkL/--dimL/--gink/--groundink`; `html.lt`/`html.ltn` (Übergänge nur dann; `--lt` steuert alle Hintergrund-Übergänge); Fläche `--ground` an `.list`, `#home`, `.otdy`, Mac `.app`/`#home`/`.listfade`/`.lcover`, `.fadebot`, `.totop`, `.ry`, `#introBg .p`; am Ende „licht-9“ (Text auf der Fläche, Karten zurück auf `--inkL/--dimL`, Leiste, Chips, View-Transition-Regeln `vtOut`/`vtIn`); Mac-Kartenkante `--ghair`; Glühen Mac/Kalender bis 74 %; Nacht-Grundtöne neutraler (`--night`, `--mist`, `--dim`, `--nline`, Vollbild-Verlauf, `.yd.f`); `html.ldark` wie Nacht für die Eröffnung.
- intro.js: Kartenfarbe über `--ground`. Tests: `t-licht` neu (Zeiten, Stetigkeit, Kontrast je Viertelstunde, Überblenden, Einstellungen), `t-kontrast`/`t-kopf` mit Ortszeiten statt Stufen.
