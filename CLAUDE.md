# Journal-App – Übergabe für neue Sitzungen

Persönliche Journal-App von Eric (Ersatz für Day One), Web-App (PWA) auf iPhone und MacBook.
Online: https://ericwlts.github.io/Journal/ (GitHub Pages, Branch `main`, Ordner `/`).
Antworten und Texte in der App immer auf Deutsch.

Diese Datei enthält nur, was heute gilt. Alles Weitere bei Bedarf nachschlagen, nicht vorab lesen:
- `CODEMAP.md` – wo was im Code steht (vor Änderungen den betroffenen Teil lesen, danach aktuell halten)
- `VERLAUF.md` – jede Runde mit Maßen, Namen und Begründungen (`grep -n "Stichwort" VERLAUF.md`)
- `tests/ANIMATIONEN.md` – jeder Übergang mit Dauer, Kurve und Bewertung; `tests/PERF.md` – Messwerte

## Arbeitsweise
- Änderungen in `index.html`, `styles.css` bzw. `js/` machen, committen, auf `main` pushen. Pages veröffentlicht nach 1–2 Minuten. Eric hat das direkte Pushen freigegeben.
- Bei jeder Veröffentlichung `VERSION` in `sw.js` hochzählen (`journal-vNN`) UND dieselbe Nummer in `index.html` an `styles.css?v=NN` und allen `js/*.js?v=NN` (`tests/t-version.mjs` prüft beides und meldet einen echten Service Worker an).
- In `sw.js` Kommentare immer auf eine eigene Zeile: Ein Kommentar mitten in einer Anweisung hat den Service Worker von v121 bis v138 unbemerkt lahmgelegt.
- Vor dem Push grün: `node tests/run.mjs` (rund 12 Minuten; schneller in zwei Fenstern mit `SHARD=1/2` und `SHARD=2/2`), dazu `node tests/shots.mjs` (Bildvergleiche) und bei Bewegungen `node tests/strom.mjs`. Schnellprobe: `node tests/run.mjs --core`. Mehr in `tests/README.md`.
- Kein Framework, kein Build-Schritt: klassische Skripte mit geteilten Globalen, Reihenfolge wie im `<script src>`-Block. Umstieg auf React (Vaul, NumberFlow, cmdk, Sonner) ist besprochen, aber vertagt.
- Eric möchte Premium-Feinschliff: kleine Abstände und Ausrichtungen sind ihm wichtig. Erst Prototypen, dann umsetzen. Nach jeder Änderung kurz zusammenfassen, was sich ändert.
- JavaScript vor dem Commit setzen: `npx --yes prettier@3.8.1 --write "js/*.js" sw.js "tests/*.mjs"` (`t-version.mjs` prüft es; Tabellen mit `// prettier-ignore`, Kommentare über die Anweisung).
- Neue Runde: einen Punkt in `VERLAUF.md` anhängen. Hierher nur, was als Regel für alle künftigen Änderungen gilt.

## Dateien
- `index.html` – Gerüst der Ansichten `#home`, `#entry`, `#settings`; Kopf-Skript fürs Licht (läuft vor dem ersten Bild)
- `styles.css` – alle Stile; `fonts/` – Instrument Serif und Newsreader lokal (keine Anfrage an Google)
- `js/` – core (Helfer, DB, Zustand `S`), home, calendar (Jahresansicht), side (Mac-Seitenleiste), entry, save, nav, ui, gestures, band (ältere Tage unter dem Eintrag, Schluss), io (Import/Sicherung), sync, start, intro (Eröffnung)
- `sw.js` – Service Worker (offline, Updates); `manifest.webmanifest`, `icons/`
- `tests/` – Playwright mit Chrome: iPhone 390×844 mit Touch und Mac 1280×800, nachgebauter GitHub-Dienst, keine echten Schlüssel
- `LIESMICH.md` – Anleitung für Eric

## Gestaltung, die gilt
- Ruhig, warm, ein Hauch filmisch, sehr aufgeräumt. iPhone und Mac wie aus einem Guss.
- Schriften: nur Instrument Serif (Titel, Tageszahlen, Impuls, leere Zustände) und Newsreader (alles Übrige).
- Farben über Variablen: Blatt `--sheetbg`, Fläche `--ground`/`--paper`, Tinte `--ink`, Nebentext `--dimtext`, Linien `--line`, dunkler Kopf `--head`, heller Kopftext `--linen`. Kupfer nur für Schreibmarke, Ring um heute und die Jahreslinie. Kontrast: Haupttext ≥ 9:1, Nebentext ≥ 4,5:1 (`tests/t-licht.mjs`, `t-kontrast.mjs`).
- Licht: Automatisch (stufenlos nach der Sonne, Nacht „Warme Kohle“) · Tag · Nacht. Einbruch der Nacht als Überblendung, auch beim Schreiben.
- Frage über dem Text: Die Quellenzeile (mit dem Knopf „Andere Frage laden“ bzw. dem Strich) steht immer an derselben Stelle, die Frage wächst nach oben – beim Neuladen bewegt sich sonst nichts (`tests/t-frage.mjs`).
- Ein Band: Unter dem offenen Eintrag laufen die älteren Tage zum Lesen weiter (js/band.js); das einzige Schreibfeld bleibt `#eBody`. Beim Schreiben und auf neuen Blättern ist kein Band da. Wer „den gerade gelesenen Tag“ braucht, nimmt `bandSeen()`, nicht `S.cur`.
- Schluss: Haken oben rechts (iPhone schließt das Blatt, Mac nach dem Schreiben); im Kalender wird aus dem Haken an Ort und Stelle der Punkt. Nichts wandert, kein Hinweistext.
- Kalender-Zeichen: Eintrag = kleiner Punkt im Tageskreis, heute = Kupferring, gewählter anderer Tag = heller Ring. Keine Serien, kein Druck („x/y Tage“).
- Einstellungen bleiben kurz: Licht, Beim Schreiben, Abgleich, Deine Daten, unten Version und Fehlerprotokoll. Was fest entschieden ist, bekommt keinen Schalter.
- Speichern bekommt man nicht mit (Zeichen nur bei Fehlern). Leere Einträge erscheinen nirgends.

## Bewegung und Flüssigkeit – Regeln
Maßstab: flüssig auch im Energiesparmodus von Safari (dort laufen rAF und alle Hauptfaden-Animationen nur mit 30 Bildern/s).
- Bewegung nur über `transform`, `opacity`, `translate`, `scale`, `filter` – per CSS-Übergang oder Web Animations. Keine Übergänge auf `height`, `width`, `clip-path`, `mask-position`, `border-radius` ganzer Flächen; keine rAF-Tweens; keine `linear()`-Kurven (WebKit-Fehler 281429).
- Dauern `--t1…--t4` (0,16 / 0,28 / 0,55 / 0,82 s), Kurven `--ease` und `--sheet`. Abweichungen nur, wo Eric einen Prototyp abgenommen hat; sie stehen begründet in `tests/ANIMATIONEN.md`.
- Jede Bewegung ist unterbrechbar und geht an der sichtbaren Stelle weiter. Was aufgeht, kommt aus dem Angetippten und geht dorthin zurück.
- Im Tipp nur die Bewegung starten; Neuaufbau erst im nächsten Bild. Unveränderten Inhalt nicht neu bauen (`S.listHTML`, `S.hmHTML`).
- Im Ruhezustand kein `translate3d` und kein `will-change` auf vielen Elementen; beides nur während der Bewegung.
- Scroll-Arbeit einmal je Bild und erst messen, dann schreiben.
- Wird eine Fläche verkleinert, gilt ihr Bezugspunkt (`transform-origin`) auch im Zustand, in den sie zurückkehrt – sonst springt sie im ersten Bild (iPhone: `#home` immer von der Oberkante).
- Schreibfeld `.ebody` immer `text-wrap:wrap` und `hyphens:manual`; beim Tippen darf nichts springen (`tests/t-umbruch.mjs`, `t-schreiben.mjs`).
- Die Schreibmarke bewegt sich nur, wenn Eric sie bewegt oder tippt. Ihre Lage immer über `caretPoint` (gestures.js) messen, nie über `range.getClientRects()` allein; bei `isComposing` das Feld nicht umbauen (`tests/t-cursor.mjs`).
- `prefers-reduced-motion`: kurze Überblendungen statt Bewegung.

## Zugang (Tastatur, VoiceOver)
- Jeder neue Knopf hat einen deutschen Namen; reine Zeichen und Geister-Ebenen bekommen `aria-hidden` (Ebenen mit Knöpfen zusätzlich `inert`). Gewählter Kalendertag nur über `markSel`, nicht über `classList.toggle('is-sel')`.
- Fokusrahmen nur über `:focus-visible`; wer `outline:none` setzt, braucht einen sichtbaren Ersatz. Neue Dialoge und Menüs: Fokus hinein, `trapTab`, Esc, `focusBack`. `tests/t-zugang.mjs` prüft das.

## Entfernt – nicht wieder einbauen
Mond, Mondzeile, Sonnenzeiten, Ort und Wetter (kein Standort-Dienst, keine Anfragen nach außen) · Stille Linie · Lampenlicht und Schlusszeile im Blatt · Initiale · römische Monatszahlen · „Heute vor einem Jahr“ · Gruß bzw. Anrede-Vorschlag auf dem Blatt (`greetWord`) · „Gesichert“-Hinweis · Umblättern im Vollbild · Papierblatt und Heute-Kasten im Mac-Kalender · runder Plus-Knopf und Hoch-Pfeil der Startseite · Filmkorn im Kalenderkopf · Übergangsarten „Gleiten“/„Rollen“ · Licht „Hell“/„Tageszeit“ und feste Lichtstufen · Schrift Manrope · aufklappbarer Stapel für mehrere Einträge am Tag · Fußzeile mit Wortzahl · Einrasten der Liste · eigene Kalender-Ansicht `#calendar` mit Tabs · Ordner `entwurf/` und `PLAN.md` (Git-Geschichte, Stand `4ee3b37`).

## Daten und Abgleich
- Lokal in IndexedDB (`entries`, `photos`). Eintrag: `{id, date, created, modified, title, text, photos, source}`, optional `deleted` (Papierkorb) und `prompt: { text, source }` (die Frage über dem Text, im Wortlaut gespeichert mit dem ersten Zeichen; Einträge vom 27.11. bis 22.12.2026 haben die Frage ihres Tages nachgetragen: `day: true`, entfernt: `{ off: true }`; ältere und Day One haben keine), intern `_dirty` (`true` oder `'frage'` = nur die Frage nachgetragen, kein Konflikt; `ownChange`), `_savedSig`. Tagesgrenze 4 Uhr (`today`, `dayKeyOf`); `created` bleibt die echte Zeit.
- Speichern (`saveEntry`): Signatur erst nach erfolgreichem Schreiben, drei Wiederholungen, danach sichtbarer Fehler. Entwurf-Rettung über `journal.draft`.
- Neues Feld am Eintrag? Es muss durch `cleanEntry` (sync.js), `keepDraft`/`restoreDraft` (save.js) und den Markdown-Export, sonst geht es beim nächsten Abgleich verloren (`tests/t-frage.mjs` prüft alle Wege). Nicht in `sigOf` aufnehmen, wenn alte Einträge dadurch als geändert gälten.
- Papierkorb: Löschen setzt `deleted` und reist per Abgleich mit; endgültig nach 30 Tagen. Löschen zeigt 5 s „Rückgängig“.
- Abgleich über das private Repo **EricWlts/journal-daten** (GitHub-REST, Git-Data-API): `entries/<id>.json`, `photos/<id>`. Hochladen etwa 2 s nach dem Speichern, Abholen beim Öffnen und alle 30 s. Bei einem Konflikt gewinnt die zuletzt geänderte Fassung; die unterlegene bleibt als eigene Kopie (`source: 'konflikt'`, „ältere Fassung“) 30 Tage im Papierkorb (`keepLoser` in sync.js).
- Offenes Blatt beim Abgleich: Nur wer wirklich schreibt (`isWriting`: ungespeichert, im Speichern oder in den letzten 5 s getippt) gewinnt gegen eine neuere fremde Fassung – die Schreibmarke allein zählt nicht. `applyRemote` ändert Zustand und Blatt in einem Zug ohne `await`; neuer Inhalt kommt über `refreshSheet` (Scrollstand und Schreibmarke bleiben).
- Zugangsschlüssel (fine-grained, nur `journal-daten`, Contents read/write) gibt Eric selbst in der App ein; er liegt nur in localStorage. Niemals einen Schlüssel im Chat annehmen oder verwenden – falls Eric einen schickt, zum Löschen und Neuerstellen raten.
- Neue Version: Der Service Worker richtet sie im Hintergrund ein; neu geladen wird erst, wenn die App im Hintergrund ist, nie unter den Augen.

## Offen
- band-18: Zahl „läuft mit“, eine Woche im Kalender und Schluss „Abgehakt“ sind nach Empfehlung eingebaut; Erics endgültige Entscheidung steht aus.
- Eröffnung: Erics Rückmeldung zur Fassung „Jetzt, optimiert“ steht aus (Prototyp siehe Projekt-Dokumente).
- Daten und Verlässlichkeit (mit Eric besprochen): Verschlüsselung vor dem Hochladen, automatische Sicherung, App-Sperre.
- ⌘K-Befehlsmenü. (Fokusrahmen und VoiceOver-Beschriftungen seit zugang-12 geprüft, `tests/t-zugang.mjs`.)
- `styles.css` setzen: geht erst, wenn die überzählige `}` vor „iPhone: Gedrückt halten“ entschieden ist (Block gilt heute in keinem Browser, siehe VERLAUF prüflauf-13).
- Echtes Safari lässt sich in der Cloud-Umgebung nicht prüfen (WebKit lädt dort nicht); Eric testet auf iPhone und Mac.
