Automatische Tests der Kernabläufe (Playwright + Chrome, ohne Netz, ohne App-Änderung).
Alle: `node tests/run.mjs` – einzelne: `node tests/run.mjs suche` (Filter auf den Testnamen). Exit 0 = alle grün.
Jeder Test läuft auf iPhone (390×844, Touch) und Mac (1280×800) in frischem Kontext (leere IndexedDB).
Fremdanfragen sind abgefangen; GitHub-Abgleich läuft gegen `mock-github.mjs` (Git-Data-API im Speicher).
Bekannt rote Tests: in run.mjs als viertes Argument von `test(...)` einen Grund eintragen.
Schneller auf zwei Kernen: in zwei Fenstern `SHARD=1/2 node tests/run.mjs` und `SHARD=2/2 node tests/run.mjs` (jeder zweite Lauf; der ganze Satz braucht sonst rund 12 Minuten).
Feste Farben prüfen: fünftes Argument `{ light: 'tag' }` (oder `'nacht'`) – ohne das gilt „Automatisch“, also die echte Uhrzeit, und ein Farbtest wird nach Einbruch der Dunkelheit rot.
`t-version.mjs` meldet als einziger Test wirklich einen Service Worker an (`open(..., { sw: true })`); alle anderen laufen ohne.

## Safari-nähere Läufe (WebKit)
- `BROWSER=webkit node tests/run.mjs` startet Playwright-WebKit statt Chrome (Standard bleibt Chrome). Ohne installiertes WebKit: Meldung „WebKit ist nicht installiert“, Exit-Code 2.
- Einrichtung auf dem Mac: `npx playwright install webkit`, dann `BROWSER=webkit node tests/run.mjs --core`. Hinweis: `helpers.mjs` lädt zuerst das normal installierte `playwright` (`npm i playwright`, lokal oder global), sonst `/opt/npm-tools/node_modules/playwright`; `/usr/bin/google-chrome` wird nur genutzt, wenn es existiert, sonst Playwright-Chromium (`npx playwright install chromium`).
- Tests, die Chrome-DevTools-Protokoll brauchen (Touch-Wischen per `Input.dispatchTouchEvent`, Drosselung, Tracing), tragen `cdp: true` (oder `cdp: ['iPhone']`) in den Optionen und werden unter WebKit als „übersprungen (CDP)“ gezählt, nicht rot. `perf.mjs` ist nur für Chrome.
- `node tests/run.mjs --core` führt nur Tests mit `core: true` aus (öffnen, neuer Eintrag, tippen + speichern, schließen, löschen, Suche, Nachtmodus/Einstellungen, Löschen + Rückgängig, alle Umbruch-Tests). Kombinierbar mit Namensfilter und `BROWSER=webkit`.

- Stand 05.12.2026 (prüflauf-13): In der Cloud-Umgebung lässt sich WebKit nicht laden (`npx playwright install webkit` → „Failed to download WebKit“). Dort ist nichts in Safari geprüft; echte Safari-Läufe nur auf dem Mac.

## Update-Weg des Service Workers (`tests/t-update.mjs`)
- Eigener kleiner Server mit umschaltbarem Ordner: erst Fassung N, dann N+1 (andere `VERSION`, andere `?v=`). Geprüft: neuer Service Worker übernimmt, alter Zwischenspeicher weg, kein Neuladen solange sichtbar, Neuladen beim Wechsel in den Hintergrund (`document.hidden` wird vorgegeben), ungesicherter Entwurf bleibt, ohne Netz Start aus dem Zwischenspeicher.
- Zweiter Test: von v120 (Stand aus der Git-Geschichte, `git archive`) auf die heutige Fassung – so wie Erics Geräte (v121–v138 war sw.js nicht lesbar). Fehlt der Stand im flachen Klon, wird er übersprungen (`git fetch --depth=80 origin main`).
- Die App meldet ihren Service Worker sonst nur unter https an; `localStorage['journal.swtest'] = '1'` schaltet das für 127.0.0.1 frei (js/start.js).

## Bildvergleiche (`tests/shots.mjs`)
- Eigenständig: 6 Ansichten (Woche, Monat, Blatt, Jahr, Einstellungen am iPhone; Mac-Hauptansicht) × hell/Nacht = 12 Bilder, feste Uhr (28.11.2026 15:00 Berlin), feste Testdaten, reduzierte Bewegung, Faktor 2, Schreibmarke/Rail/Hinweis ausgeblendet.
- `node tests/shots.mjs --update` schreibt die Referenzen nach `tests/shots/<name>.png` neu; ohne `--update` wird pixelweise verglichen (Toleranz 8 je Kanal, Schwelle 0,2 % abweichende Pixel). Bei Abweichung entsteht `tests/shots/diff-<name>.png` (rot = anders), Exit 1.
- WebKit hat eigene Referenzen unter `tests/shots/webkit/` – auf dem Mac erzeugen: `BROWSER=webkit node tests/shots.mjs --update`. Referenzen aus Chrome und WebKit nie mischen.

## Setzen (lesbar-14)
- JavaScript einheitlich setzen: `npx --yes prettier@3.8.1 --write "js/*.js" sw.js "tests/*.mjs"` (Einstellungen in `.prettierrc.json`, ausgenommen: `.prettierignore`). Kein `package.json`, kein Build-Schritt – die App bleibt ohne Abhängigkeiten.
- Prüfen: `npx --yes prettier@3.8.1 --check "js/*.js" sw.js`; `tests/t-version.mjs` macht das mit (ohne Netz mit einem installierten Prettier 3.8.1, sonst übersprungen).
- Tabellen, Kurven und Keyframe-Listen, die als Block besser lesbar sind: `// prettier-ignore` davor. Zeilenkommentare über die Anweisung, nicht dahinter (in `sw.js` nie hinter Code).
- `styles.css` ist noch nicht gesetzt: eine überzählige `}` vor „iPhone: Gedrückt halten“ lässt Prettier abbrechen (und die Browser den Block danach verwerfen) – erst nach Erics Entscheidung (siehe VERLAUF, prüflauf-13).
- `git blame` ohne die Formatierungs-Commits: `git config blame.ignoreRevsFile .git-blame-ignore-revs`.

