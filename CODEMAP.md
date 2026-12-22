# CODEMAP

Stand: 2026-12-22 (v146). Seit lesbar-14 ist JavaScript mit Prettier gesetzt (eine Anweisung je Zeile) – Funktionsnamen wie bisher per `grep -n`. Bewusst ohne Zeilennummern – sie waren nach jeder Änderung falsch. Stellen mit `grep -n "name" js/*.js styles.css index.html` suchen. Skript-Reihenfolge: `<script src>` in index.html: core, home, calendar, side, entry, save, nav, ui, gestures, io, sync, start, intro.

## Dateien
- `index.html`: HTML-Gerüst, Ansichten (Start, Eintrag, Einstellungen), Kopf-Skript `lightStage`, Skript-Einbindung
- `styles.css`: alle Stile, Nacht-Palette, iPhone- und Mac-Layout, Animationen, Verlässlichkeit (Abschnitt G), Störfälle (H)
- `fonts/fonts.css` (plus `fonts/*.woff2`): Schriften (Instrument Serif, Newsreader), lokal eingebunden
- `icons/`: App-Symbole (Filmkorn `grain.png` seit feinschliff-7 entfernt)
- `js/core.js`: Helfer, Fehlerbehandlung (`errClean`, `logErr`), Tagesgrenze, `toast`, IndexedDB (DB), Zustand S, Suche-Leuchten, Zählwerk, Titel und Auszug (`cardExcerpt`)
- `js/home.js`: Startseite: Liste, Woche, Monat, Jahreslinie (`updateYearLine`, `yMonthShow`, `yMonthLink`)
- `js/calendar.js`: Jahresansicht (iPhone-Kopf und Mac-Seitenleiste), „An diesem Tag“
- `js/side.js`: Mac-Seitenleiste (Woche, Monat, Jahr)
- `js/entry.js`: Blatt, Anrede, Tagesimpuls, Haptik
- `js/save.js`: Blatt-Hilfen, Speichern, Papierkorb, Entwurf-Rettung (`restoreDraft`), Eintrag öffnen und wechseln
- `js/nav.js`: Navigation (Stack), Karte wird Blatt, Aktionen, Löschen mit Rückgängig, Licht
- `js/ui.js`: Mac-Scrollleiste, Fokus und Schreibmarke (`caretEnd`), Tastatur, Pull-to-refresh, Sticky-Titel, Monat/Woche-Umklappen (`monthSnap`), Drücken-Effekt (`press`)
- `js/gestures.js`: Touch-Physik, Gedrückt halten, Seitenmodus, Trackpad und Tastatur
- `js/band.js`: ältere Tage unter dem offenen Eintrag (Band), Schluss (Haken → Punkt im Kalender)
- `js/io.js`: ZIP lesen und schreiben (`crc32`, `makeZip`), Day-One-Import, Sicherung, Markdown-Export, Fehlerprotokoll, Info
- `js/sync.js`: Abgleich mit GitHub (Sync, Zustandsanzeige `syncHint`, `applyRemote`)
- `js/start.js`: Start (läuft zuletzt)
- `js/intro.js`: Eröffnung „Schön, dass du da bist.“ (einmal am Tag, läuft nach start.js)
- `sw.js`: Service Worker, Cache-Version `journal-vNN` (wie `?v=` in index.html), Dateiliste `SHELL`
- `impulse.json`: Tagesimpulse (im SW-Cache)
- `tests/`: Playwright-Tests `run.mjs`, `t-*.mjs` (u. a. t-alltag, t-stoerfall, t-export, t-umbruch, t-woche, t-jahr, t-kopf, t-kontrast, t-anim), `shots.mjs` mit Bildern in `tests/shots/`, `perf.mjs` mit `PERF.md`, `ANIMATIONEN.md`, Hilfen `helpers.mjs`, `mock-github.mjs`, `server.mjs`

## index.html
- Kopf-Skript: `lightStage` (Licht vor dem ersten Bild, Stufen nach Uhrzeit), `window.lightStage`
- `hapL` (haptischer Schalter), `app` (Rahmen)
- Startseite `#home`: Einstellungs-Knopf mit `#syncDot`, `dq` (Suchfeld), `stickyTitle`/`homeTitle`/`homeTitleNext`, `yLineW`/`yrMini`, `weekwrap` (mit `.wkext`), `weektrack`, `yearlay`, `wkMini`, `todayLine`/`thisWeekBtn`, `sidecal` (Mac-Seitenleiste), `scview`/`sctrack`, `scpill` (Zeitraum-Kapsel), `yseg`, `otdY` (An diesem Tag), `list`, `fabwrap`, `homePlus`
- Eintrag `#sf` (Fläche der Karte→Blatt-Bewegung), `#entry`, `entryInner`, `eWd`/`eDn`/`eDt`/`eDtm`, `savedTxt` (Gesichert-Hinweis), `saveDot` (Speicherpunkt), `trashBtn`, `doneBtn`, `eImp` (Tagesimpuls), `eBody`, `ePhotos`, `eTrouble` (Speicher-voll-Hinweis), `eMem`/`eMemT`/`eMemX`/`eMemW` (Heute vor einem Jahr), `entryBtn`
- Einstellungen `#settings`: `fileDayOne`, `syncWarn` (Abgleich-Warnung), `syncRepo`, `trashList` (Papierkorb), `about`, Fehlerprotokoll (`errCount`, Knöpfe `errcopy` und `errclear`)
- Global: `toast`, `ctxmenu`, `confirm`, `cTitle`, `cText`
- Skripte

## styles.css
- Grundlagen: `:root` (Farben, Schriften, Kurven, Bewegungszeiten), Typografie
- Regler-Symbol · Startseite (`#home`, Kopf, Titel) · iPhone-Startseite (Monat im dunklen Kopf, `.wkext`, `.weekwrap::after`, `.mfade`)
- Jahr (`.ylay`, `.yz` mit Punkt `i` + Ziffer `b` (+ Ring `s` um heute), `.yl`, `.yseg`); `@keyframes softin`
- Suche leuchtet (`glowin`); Vorschläge (`chipin`)
- Mac-Scrollleiste; Monat-Pille beim Ziehen; Hinweise beim Darüberfahren
- Seitenleiste (Mac); Zeitraum-Kapsel (`.scpill`); Auswahl-Ring; Ring auf iPhone und Mac; Trackpad-Wischen
- Zukunft („in 2 Wochen“); Karten (Einträge; mehrere Einträge am Tag; Löschen wischen)
- Seiten (Kalender, Einstellungen); `@keyframes inl`/`inr`
- Blatt (`#entry`, `.entry`); Zählwerk; Speicherpunkt (`inkpop`)
- Licht; Nacht; Licht Phase 4 (Kopf-Variablen, Bewegungsgrößen); Kopf-Verlauf; Filmkorn; Verlauf Mac und Kalenderseite
- Einstellungen (`ptrspin`); Mac-Hintergrund; Nacht verfeinert
- Mac ab 960 px (`softrise`); großer Bildschirm; sehr breite Bildschirme
- iPhone-Feinschliff (Teil 2)
- Grundlagen: Typografie, Schreibmarke, Textmarkierung; Schreibfeld
- Blatt „Schlicht“ (Anrede, leeres Blatt)
- Tagesimpuls; Karte „Heute vor einem Jahr”
- Federschalter „Beim Schreiben”
- Karte wird Blatt (iPhone)
- iPhone Gedrückt halten (Vorschau und Menü)
- Einstellungen als Regler-Animation; prefers-reduced-motion
- Speichern-Fehler und Papierkorb; Mindesthöhe leeres Blatt
- Abnahme (Mac, iPhone auf breiten Fenstern)
- G · Verlässlichkeit (Abgleich-Zeichen, „Gesichert“, Hinweis mit Knopf); Drücken gibt nach
- H · Störfälle (ruhiger Satz, Textknopf)

## js/<datei>.js
- `core.js`: Helfer (`$`, `keyOf`, `esc`) · `errClean`, `logErr` · Tagesgrenze 4 Uhr: `DAY_SHIFT`, `dayKeyOf`, `today` · `isDesktop`, `typing` · `troubleHTML` · `toast(msg, {act, fn, ms})` · DB (`open`, `tx`, `all`, `put`, `putMany`, `del`) · Zustand `S`, `reindex`, `hasEntry`, `setStat` · Suche leuchten `LIT_SEL`, `litStagger`, `initLit` · Zählwerk `setCount`, `countRange` · `dayState`, `titleOf`, `excerptOf`, `cardExcerpt`
- `home.js`: Titel/Chips (`titleHTML`, `chipWords`, `chipsHTML`) · Liste `renderHome` · Woche (`weekStart`, `weekPanelHTML`, `renderWeek`, `setPill`, `flipTrack`, `pulseToday`, `weekToToday`, `softIn`, `slideTrack`, `shiftWeek`) · Monat (`hmNext`, `hmPill`, `monthPanelHTML`, `updateYearLine` (rechnet mit `DAY_SHIFT`), `YM`, `ymApply`, `ymGhost`, `yMonthShow`, `yMonthLink`, `renderHomeMonth`, `hmSelect`, `hmPick`, `weekMove`, `hmFollow`, `hmMove`) · `rowHTML`, `markCurrentRow`, `monthGridHTML`
- `calendar.js`: Jahr (`yearGeo`, `yearCache`, `yearLayerHTML`, `yearLayerBuild` (Tage in Siebenerblöcken `.ywb` je Monatsgruppe `.ymg`), `yearSig`, `yearIdle`, `yearPrep` · Monate ⇄ Übersicht: `yearLayOn`, `yearFlyPlan`, `yearFlyAnims`, `yearSet`, `yearLayout`, `yearFlyWatch`, `yearFlyEnd`, `yearWarm`, `yearRest`, `ySegSync` · `yrPhoneLayer`, `zInit`, `yrEnter`, `yrLeave`, `yrIdle`, `yrToggle`, `yrPill` · Jahr blättern (R): `yearWaveUnits`, `yearBlockOrder`, `yearWave`, `yearWaveStop`, `yearGhostDone`, iPhone-Nachbarjahre `yrNbFind`, `yrNbBuild`, `yrNbIdle`, `yrNbDrop`, `yrMonthFlush`, `yrMove`, `yrToday` · `hmStats`) · `zoomVars`, `renderOnThisDay`
- `side.js`: `renderSide` · `animTitle`, `wipe` (S: Hülle `.wm` mit fester Maske + gegenläufiger Inhalt `.wc`, nur transform), `unmask`, `placeStat` · `updateSideSel`, `shiftSide` · `sideMove`, `sideYearMove` (Jahr blättern: Nachbarfeld übernehmen, altes Feld = Geist) · `sideToday`, `stepPeriod`, `flipTo`, `markToday` · `setSideMode` · Monat ⇄ Jahr: `sideZoomApply`, `yearFillNb` (Nachbarjahre einzeln im Leerlauf), `sideZoomEnd`, `sideZoom`, `morphSwap`, `shiftCal`
- `entry.js`: `renderEntry` · Blatt (`fullOf`, `setBody`, `markMt`, `bodyText`, `tidyBody`) · Beim Schreiben (`WS`, `toggleW`, `loadImp`, `AID`, `paintImp`, `fitImp`, `fitImpSmall`, `impNext`) · Anrede `greetWord`, `acceptGreet` · `yearAgo` · `haptic`
- `save.js`: `writeAids`, `draftFor`, `saveMark`, `onEdit`, `syncTrash`, `saveCur`, `saveEntry` · Entwurf-Rettung: `keepDraft`, `dropDraft`, `restoreDraft`, `showFull` · Papierkorb: `splitEntries`, `trashEntry`, `trashEmpty`, `restoreEntry`, `purgeTrash`, `renderTrash` · `renderHomeSoon`, `openEntry`, `openEntryById`, `openDay`, `newEntry`, `navNeighbour`, `adjacentOf`, `adjacent` · Eintrag wechseln am Mac (B3): `deskNext`, `dirOf`, `partsOf`, Zählwerk `dnSet` / `dnTidy` / `dnPrep`, `dtmSet`, Fläche `PL` / `plateEnd` / `rowPrep`, Ring `dayPrep`, `deskPick`, Text `swParts` / `swOut` / `swIn` / `swSwap` / `swDrop`, `deskFade`, `switchEntry`
- `nav.js`: Stack `VIEWS`, `applyStack`, `go`, `back` · Aktionen (Schalter) ab (`settings`, `confirmdel`, `exportmd`, `errcopy`) · Karte→Blatt `SF`, `sfCl`, `sfRep`, `sfGeo`, `sfEnd`, `sfReset`, `sfSettle`, `sfOpen`, `sfClose`, `sfReopen`, `sfDragStart`, `sfDragEnd` · `deskSearch`, `dqRun` · Löschen `ROW_OPEN`, `setRow`, `closeRow`, `askDelete`, `closeConfirm`, `deleteEntry`, `undoDelete` (Hinweis „Rückgängig“, 5 s) · Licht `applyLight`, `setTheme`, `markFx`, `hideCtx`
- `ui.js`: Mac-Scrollleiste `rail` (`place`, `years`, `show`, `onScroll`, `move`) · `focusEnd`, `caretEnd` · `toTop` · `yearSwipe` · `searchSwipeClose` · `pullToRefresh` · `fitStuck`, `listMonthAt`, `setTitleNow`, `linkTitle` · Sticky-Titel `stickyTitle` (`S.ptLive` während der Kompositor-Bewegung) · `monthSnap` (S: `flyStart` = Monat aus/ein als vorgerechnete WAAPI je Verbraucher von --p, `S.hp` Getter, `S.ptLive`; `closeLayout`, `run`, `takeover`, `scrollTween`) · `topRowOfList`, `sideJump`, `scrollListTo` · `listSync` · `pressClear`, `press` (`pressDeeper` für Gedrückt halten)
- `gestures.js`: Touch-IIFE `touch` (`frame`, `end`, `set`, `input`) · Plus-Feder · `pageMode` · `holdPeek` (`build`, `show`, `peek`, `close`, `pick`) · `caret` · `typewriter` (`caretBottom`, `glide`) · `desk` (Trackpad/Tastatur) 360–420
- `io.js`: `readZip`, `localParts`, `convertDayOne`, `blobToB64`, `exportBackup` · `crc32` (Tabelle `CRC_T`), `deflateRaw`, `makeZip` · `exportMarkdown` · Fehlerprotokoll `readErrLog`, `renderErrLog`, `copyErrLog` · `askBackupConfirm`, `renderAbout`
- `sync.js`: `pool`, `b64ToBytes`, `cleanEntry`, `deviceName`, `sniffType` · `sinceText`, `syncHint` (setzt `#syncDot` und `#syncWarn`), `flashSecured` (`#savedTxt` „Gesichert“) · `Sync` (`load`, `saveMeta`, `on`, `status`, `branch`, `markDeleted`, `all`, `find`, `prune`, `soon`, `api`, `kindOf`, `health`, `errorText`, `connect`, `head`, `ensureRepo`, `run`, `cycle`, `pull`, `push`, `fetchPhoto`) · `keepLoser` (Konflikt: unterlegene Fassung in den Papierkorb) · `applyRemote`
- `start.js`: IIFE `start` (Sync, Tagesgrenze-Prüfung alle 60 s, Service Worker)
- `sw.js`: `VERSION`, `SHELL`, `install`, `activate`, `fetch`

## Schlüsselfunktionen
- `saveCur` – save.js – speichert geänderten Eintrag in IndexedDB, löscht leere Blätter und stößt den Sync an
- `saveEntry` – save.js – schreibt einen Eintrag mit Signatur-Abgleich, gemeinsam für Speichern und Verlassen
- `openEntry` – save.js – setzt S.cur, merkt die Signatur und rendert das Blatt
- `newEntry` – save.js – öffnet ein neues leeres Blatt für heute (mehrere pro Tag erlaubt)
- `trashEntry` / `restoreEntry` / `purgeTrash` – save.js – Papierkorb: in den Papierkorb, zurückholen, nach 30 Tagen endgültig entfernen
- `deleteEntry` – nav.js – Löschanimation, DB.del, Sync.markDeleted, auf dem iPhone zurück zur Liste; `undoDelete` nav.js nimmt die Löschung zurück
- `askDelete` – nav.js – öffnet die Löschbestätigung für eine ID
- `setBody` – entry.js – schreibt den Text ins Feld, jede Zeile als eigener div
- `bodyText` – entry.js – liest den Text aus dem Feld, unabhängig von div, br oder \n
- `cardExcerpt` – core.js – Textauszug für die Karte in der Liste
- `rowHTML` – home.js – baut die HTML-Karte eines Eintrags (gleicher Tag: nur Uhrzeit)
- `applyRemote` – sync.js – übernimmt Einträge aus dem Abgleich und entfernt gelöschte
- `keepLoser` – sync.js – Konflikt (abgleich-11): legt die unterlegene Fassung als Kopie `<id>-k<Zeit>` mit `source: 'konflikt'` in den Papierkorb, je `id|modified` nur einmal (`Sync.meta.kept`)
- `Sync` (Objekt) – sync.js – Konfiguration, Status und Meta im localStorage, Abgleich mit GitHub
- `Sync.markDeleted` – sync.js – merkt Löschungen für den nächsten Abgleich vor
- `Sync.prune` – sync.js – vergisst vorgemerkte Löschungen, deren Datei remote fehlt
- `Sync.health` – sync.js – liefert den Abgleich-Zustand für Anzeige und Hinweise; `syncHint` sync.js schreibt ihn in die Oberfläche
- `Sync.push` – sync.js – lädt lokale Änderungen per GitHub-API hoch
- `Sync.pull` – sync.js – holt Remote-Stand (Tree, rekursiv) und ruft applyRemote auf
- `DB.put` – core.js – schreibt Datensatz in Store (readwrite-Transaktion)
- `toast` – core.js – Hinweis, optional mit Knopf (`act`, `fn`, `ms`)
- `troubleHTML` – core.js – Störfall-Text mit Knöpfen (wie die leeren Zustände)
- `errClean` / `logErr` – core.js – Fehler säubern (Schlüssel schwärzen) und ins Fehlerprotokoll schreiben
- `dayKeyOf` / `today` – core.js – Tageszuordnung mit Grenze 4 Uhr (`DAY_SHIFT`)
- `restoreDraft` – save.js – holt beim Start einen geretteten Entwurf zurück in einen Eintrag
- `caretEnd` – ui.js – setzt die Schreibmarke ans Textende (Mac)
- `makeZip` / `crc32` – io.js – ZIP-Datei ohne Bibliothek (für Export)
- `exportMarkdown` – io.js – Export aller Einträge als Markdown im ZIP
- `copyErrLog` – io.js – kopiert das Fehlerprotokoll
- `applyLight` – nav.js – setzt Tag, Nacht oder Automatik nach Tageszeit auf das Papier
- `lightStage` – index.html – wählt die Lichtstufe schon vor dem ersten Bild
- `writeAids` – save.js – setzt Tagesimpuls und Erinnerung „Heute vor einem Jahr“ auf das neue Blatt
- `deskSearch` – nav.js – Suchfeld wächst aus der Lupe, Kopf bleibt sichtbar (aktive Suche)
- `renderSide` – side.js – baut die Mac-Seitenleiste (Woche, Monat oder Jahr)
- `yearLayout` – calendar.js – Monate ⇄ Übersicht: spielt die vorgebauten WAAPI-Animationen (`yearFlyPlan`/`yearFlyAnims`) der sichtbaren Ebene ab, Umkehr per `reverse`, Ende in `yearFlyEnd`
- `renderHomeMonth` – home.js – Monat als Startseite (drei Felder vorher, jetzt, nachher)
- `updateYearLine` – home.js – setzt den kupfernen Jahresstand (`--yp`)
- `yMonthShow` / `yMonthLink` – home.js – Monatsabschnitt der Jahreslinie: Wechsel per Gleiten, Kopplung an die Scrollposition
- `monthSnap` – ui.js – klappt den Monat beim Scrollen:1 zur Woche ein
- `sfOpen` – nav.js – lässt die angetippte Karte zum Blatt wachsen (iPhone)
- `sfClose` – nav.js – bringt das Blatt zurück zur Karte oder schiebt es nach unten
- `haptic` – entry.js – kurzer Tipp-Impuls über das versteckte Switch-Element (iPhone)
- `go` / `back` – nav.js – Stack-Navigation zwischen Ansichten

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
- entry.js: `setBody('')` = `<div><br></div>` (ohne `.bl`), `tidyBody` setzt `.bl` nie mehr beim Tippen (nur Entfernen); save.js `writeAids` ohne `data-g` (kein Gruß auf dem Blatt; `greetWord`/`acceptGreet` seit v139 entfernt, `WS.greet` bleibt nur im gespeicherten Format), `onEdit` → `liveRow(e)` bzw. `S.liveFlip`.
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

## aufräumen-10 (04.12.2026, v139)
- **Service Worker repariert:** in `sw.js` stand seit v121 ein Zeilenkommentar mitten in der Anweisung für eigene Dateien – die Datei ließ sich nicht lesen, neue Fassungen wurden nie eingerichtet (der Stand von v120 blieb aktiv). `tests/t-version.mjs` meldet jetzt wirklich einen Service Worker an und prüft die abgelegte Hülle.
- **Neue Version ohne Neuladen unter den Augen:** `start.js` lädt nach `controllerchange` erst neu, wenn die App im Hintergrund ist (vorher sofort, außer beim Tippen/in der Eröffnung).
- **Entfernt (unerreichbar):** die eigene Ansicht `#calendar` samt `renderCalendar`, `calToday`, `shiftCal`, `selectCalDay`, `periodOf`, `yearHTML`, `dayLabel`, Aktionen `calmode`/`pickmonth`/`calshift`/`caltoday`, `S.cal`; Tagesvorschau in `renderOnThisDay` (jetzt nur noch `renderOnThisDay(id)`); `greetWord`/`acceptGreet`, `fadeWith`, `S.monthOpenNow`, `S.calExpand`, `S.caretPlace`; in gestures.js die Spur-Zweige für `#caltrack` (die Spur ist nur noch die Wochenzeile). `VIEWS` (nav.js) ist die eine Liste der Ansichten: home, entry, settings.
- **styles.css:** rund 100 Regeln ohne Gegenstück in HTML/JS entfernt (alte Kalender-Ansicht, Jahresraster `.ygrid/.yrow/.yd`, Papierblatt `.tsheet` im Mac-Kalender, `.schome`, `.scfoot`, `.savedtxt`, `.qempty`, `.legend`, `#entry.switching`, `.sidecal.snapping` …).
- **Abgleich:** `Sync.head` fragt den Commit nur noch bei neuem Stand ab (`headSeen`) – eine statt zwei Anfragen je Runde.
- **Ordner:** `entwurf/` (Vorlagen des erledigten PLAN vom 27.11.) und `PLAN.md` gelöscht; sie stehen in der Git-Geschichte (letzter Stand `4ee3b37`).
- **Tests:** `SHARD=1/2 node tests/run.mjs` und `SHARD=2/2 …` teilen die Läufe auf zwei Fenster; Option `light: 'tag'` für Tests mit festen Farben (zwei Tests waren nach Einbruch der Dunkelheit rot, weil seit licht-9 „Automatisch“ die echte Uhrzeit nimmt).
- **v140:** `#home{transform-origin:50% 0}` im iPhone-Block von styles.css (Blatt schließen ohne Sprung, `tests/t-blatt.mjs`); `CLAUDE.md` gekürzt auf die geltenden Regeln, der bisherige Text steht in `VERLAUF.md`.

## abgleich-11 (05.12.2026, v141)
- Konflikt ohne Textverlust: `keepLoser` (sync.js); Fall A in `applyRemote` (lokal `_dirty`, fremd neuer, Inhalt verschieden → lokale Fassung als Kopie), Fall B in `Sync.pull` (eigene neuer → fremde als Kopie); `Sync.meta.kept` gegen doppelte Kopien.
- Papierkorb: `renderTrash` (save.js) hängt „· ältere Fassung“ an `.ws`, `restoreEntry` setzt `source` einer Konflikt-Kopie zurück auf `app`.
- Tests: `tests/t-zuverlaessig.mjs` (Abschnitt „abgleich-11“, Hilfen `shared`, `localEdit`, `copies`).

## zugang-12 (05.12.2026, v142)
- Tastatur: Block `keyboard` am Ende von ui.js (Gruppen `GROUPS`: `#weekwrap`, `#sidecal`, `#list`; `sync` vor jedem Tab = wandernder tabindex und `data-kbd`-Knöpfe; `step` für Pfeile; `S.kbdSync`), danach `trapTab(box, e)` und `focusBack(el)`.
- Dialoge: `askDelete` merkt `S.confirmFrom`, `closeConfirm` gibt den Fokus zurück, Tab-Falle im keydown von `#confirm` (ui.js); `hideCtx` und keydown des Rechtsklick-Menüs (nav.js); Vorschau-Menü in `holdPeek` (`show` fokussiert, `LP.kb`, `finish` gibt zurück, `.tp` ohne Rahmen nach Fingertipp).
- VoiceOver: `dayLabel`, `dayAria`, `markSel` (core.js); `rowLabel` (home.js); `inert` für `.is-under` in `applyStack` (nav.js) und für Geister-Ebenen; Name des Schreibfelds in `renderEntry` (entry.js).
- Test: `tests/t-zugang.mjs`.

## prüflauf-13 (05.12.2026, v143)
- `viewInert` (nav.js): verdeckte Ansicht `inert` erst ab der ersten Tab-Taste (`S.kbdUsed`, gesetzt im Block `keyboard`, ui.js); `applyStack` ruft es auf.
- `start.js`: Service Worker auch auf 127.0.0.1, wenn `localStorage['journal.swtest'] === '1'` (nur `tests/t-update.mjs`).
- Tests: `tests/t-update.mjs` (eigener Server mit umschaltbarem Ordner, Fassung N → N+1, v120 → heute); glitch.mjs Ablauf „Heute-Karte öffnen und schließen“ mit zweitem Zurück.
- Bekannt, offen: überzählige `}` in styles.css vor „iPhone: Gedrückt halten (Vorschau + Menü)“ – der Block darunter gilt in keinem Browser.

## lesbar-14 (05.12.2026, v144)
- `.prettierrc.json`, `.prettierignore`, `.git-blame-ignore-revs`; Befehl in `tests/README.md` („Setzen“), Prüfung in `tests/t-version.mjs`.
- `// prettier-ignore`: core.js (`MONTHS`, `MSHORT`, `WD`, `WDLONG`), intro.js (`E`), nav.js (`SQC`), calendar.js (`mv` in den Jahres-Keyframes).

## frage-15 (22.12.2026, v145)
- **Frage gehört zum Eintrag:** Feld `prompt: { text, source }`. entry.js: `promptNow` (Wortlaut der gezeigten Frage), `promptOpen(e)` (noch wählbar: neues, leeres Blatt), `promptOf(e)` (geprüftes Feld), `promptKey`, `paintImp(p, still)`; save.js: `writeAids` zeigt wählbare Frage oder `promptOf(S.cur)`, `onEdit` setzt `e.prompt` mit dem ersten Zeichen, `keepDraft`/`restoreDraft`; sync.js: `cleanEntry`, `applyRemote` (fehlt das Feld in einer fremden Fassung, bleibt es und geht wieder hoch); io.js: `promptMd`; nav.js `sqStart` blendet die Frage beim Öffnen am iPhone mit ein. `sigOf` bewusst unverändert.
- **Knopf:** index.html `#eImp` = `.inext` + `.itx` (`#eImpT`, `#eImpS`); styles.css `.inext` hängt absolut über der Frage (44 × 44, linke Kante = Textkante), Höhe gleitet nur noch an `.itx.hgt`; `impNext`/`impRest` (mehrere Klicks: die zuletzt gewählte kommt, kein Stau). pointerdown/mousedown auf dem Knopf nimmt der Schreibmarke den Fokus nicht (ui.js).
- **Tageszahl:** save.js `DN_MIN` 750, `DN_MAX` 1000, `dnDur`; `DN_SLOW` entfernt. `dnPrep` gibt mitten im Lauf Dauer und Kurve an Fläche und Ring weiter (`SW.rd`/`SW.re`).
- **Schreibmarke:** gestures.js `caretPoint(range)` – wo der nächste Buchstabe erscheint; genutzt von `softCaret` (`rectAt`), `typewriter` (`lineOf`) und `caret` (iPhone, ohne weiches Scrollen). ui.js: Fokus-Zuhörer erkennt Fensterwechsel (`away`), Blur baut das Feld nur beim echten Verlassen um, `compositionend` räumt nach Diktat auf. save.js: `onEdit(ev)` mit `S.typed`, `onEdit.hole` (Rückgängig nach „Alles löschen“).
- **Abgleich beim Schreiben:** sync.js `isWriting`, `WRITE_MS`, `applyRemote` neu (ein Zug ohne Warten, Objekte behalten ihre Identität); entry.js `caretMark`/`caretBack`/`refreshSheet`, `renderEntry(dir, stay)`.
- Tests: `tests/t-cursor.mjs`, `tests/t-frage.mjs`; angepasst `t-brief` (Frage .74 statt .42), `t-wechsel` (neue Dauern).

## durchsicht-16 (22.12.2026, v145)
- core.js `DB.live` (einmal neu verbinden und wiederholen); save.js `splitEntries` setzt `_savedSig` frisch, `openEntry` sichert den vorigen Eintrag immer; `saveEntry` ruft `renderHomeSoon` nur, wenn `liveRow` (jetzt mit Rückgabewert) die Karte nicht schon nachgeführt hat.
- sync.js `takeIn(r, dirty)` (eine Fassung von außen übernehmen, Identität bleibt) – genutzt von `applyRemote` und `takeAll(list)` (Sicherung, Day One in io.js); `Sync.pull`: `wiped`, `seen`; `Sync.api` = Zeitlimit (`waitMs`) um `Sync.ask`.
- entry.js `renderEntry` (Fotos zuletzt, `renderEntry.n`), `renderAround(dir)` (oben, Kalender, Liste), `paintTime(e)`; start.js `newDay` (Tageswechsel bei offener App, jede Minute und beim Zurückkommen).
- Tests: `tests/t-durchsicht.mjs`; `mock-github.mjs` kann `remove(path)`.

## gespraech-17 (22.12.2026, v146) – ersetzt Knopf und Höhe aus frage-15
- index.html `#eImp` = `.ibox` (`#eImpT`) + `.isrc` (`.inext`, `.idash`, `#eImpS`, `#eImpX`). styles.css Abschnitt „Frage über dem Text – Im Gespräch“: `--ql` Zeilenhöhe, `.ibox` drei freie Zeilen, Text unten bündig; `.ig`/`.igs` Kopien fürs Zählwerk.
- entry.js: `impGhost`, `impRoll(p)`, `impRest`, `IG` (Kopien im Lauf); `impNext`. `.itx`, `.hgt`, `.out` entfernt.
- Fragen zurückholen: entry.js `ASK_FROM`/`ASK_TO`, `promptBackfill` (nach `Sync.cycle` bzw. 2,5 s nach dem Start ohne Abgleich), `promptDrop` (Aktion `impdrop`), `promptField` (für Abgleich/Entwurf). `prompt.day` = nachgetragen, `prompt.off` = entfernt. Das offene Blatt bleibt außen vor. `_dirty` ist `true` (eigene Änderung) oder `'frage'` (nur Frage nachgetragen/gerettet: hochladen, aber kein Konflikt) – im Abgleich über `ownChange` (sync.js) fragen.

## band-18 (22.12.2026, v147)
- index.html: `#sheetMove` umschließt `#entryInner` (offener Eintrag, einziges Schreibfeld) und `#band`. Wischen/Trackpad bewegen `#sheetMove`, nicht mehr `#entryInner`.
- js/band.js: `BD` (Zustand: `on` = gelesener Tag oder null, `days`, `rest`), `bandSeen()` (gelesener Tag, sonst `S.cur` – für Auswahl, Nachbarn und Rückweg benutzen), `bandSoon`/`bandBuild`/`bandDrop` (aus `renderEntry`), `bandDay` (ein Tag), `bandMore` (nachladen), `bandSet`/`bandMark` (Kalender und Karte folgen), `bandOpen` (Tipp auf einen Tag), `bandAway` (Mac: Karte angeklickt, während unten gelesen wird), `bandSync` (Abgleich/Löschen), `wroteNow` (Klasse `wrote`: es wird geschrieben).
- Schluss: `entryDone` (Aktion `done`), `tickDay(k, wait)`, `tickEnd`; Klassen `.tickd` (Kreis mit Haken), `.tk` (Punkt wartet).
- entry.js: `fillBody(el, text)`, `askWords`, `askName`, `photoURL`, `photoImg`, `sideFollow` – gemeinsam für Blatt und Band. Tests: `tests/t-band.mjs`.
