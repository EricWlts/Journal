# Journal – deine eigene Journal-App

Eine Web-App für iPhone und MacBook. Sie läuft im Browser, lässt sich wie eine App auf den Home-Bildschirm bzw. ins Dock legen und funktioniert auch offline. Kosten: keine.

Online: https://ericwlts.github.io/Journal/

## Was drin ist

- **Übersicht:** aktuelle Woche, Monat (Tipp auf den Monatsnamen), Jahresübersicht (Kalendersymbol), „x/y Tage“, alle Einträge, „Heute schreiben“
- **Schreiben:** ein ruhiges Blatt mit dem Impuls des Tages als Überschrift; speichert von allein, während du tippst
- **Suche** über alle Einträge, Treffer-Tage leuchten im Kalender
- **Licht:** folgt der Sonne (Automatisch) oder fest Tag bzw. Nacht
- **Abgleich** zwischen iPhone und MacBook über dein privates GitHub-Repository `journal-daten`
- **Deine Daten:** Sicherung speichern und laden, alle Einträge als Markdown, Import aus Day One (JSON-Export als ZIP, mit Fotos), Papierkorb (30 Tage)

## Gesten und Tasten

- iPhone, Übersicht: Wochenzeile wischen = Woche wechseln · Karte nach links wischen = löschen · Karte gedrückt halten = Vorschau mit Menü · nach unten ziehen = abgleichen
- iPhone, Eintrag: nach unten ziehen = schließen · nach links/rechts wischen = vorheriger/nächster Eintrag
- MacBook: Zwei-Finger-Wischen auf dem Trackpad (über dem Kalender: Zeitraum, sonst: Eintrag wechseln), Pfeiltasten, ⌘N = neuer Eintrag, ⌘F = suchen, ⌘[ = zurück, Esc = Tippen beenden, Umschalt+Enter = neue Zeile im selben Absatz

## Auf die Geräte holen

- **iPhone:** Adresse in Safari öffnen › Teilen › „Zum Home-Bildschirm“.
- **MacBook:** Adresse in Safari öffnen › Ablage › „Zum Dock hinzufügen“.

Neue Versionen holt sich die App selbst: Sie liegen beim nächsten Öffnen bereit.

## Wichtig zu deinen Daten

- Die Einträge liegen auf dem jeweiligen Gerät (im Speicher des Browsers), nicht in diesem Repository.
- Der Abgleich lädt sie zusätzlich in dein privates Repository `journal-daten`. Dafür trägst du in den Einstellungen unter „Abgleich“ einmal einen Zugangsschlüssel ein (GitHub › Settings › Developer settings › Fine-grained token, nur für `journal-daten`, „Contents: Read and write“). Der Schlüssel bleibt auf dem Gerät.
- Ein kleiner Kupferpunkt am Einstellungs-Symbol heißt: Der Abgleich hat länger nicht geklappt. Ein Tipp darauf zeigt, warum.
- Mach trotzdem ab und zu eine Sicherung (Einstellungen › Deine Daten).

## Für alle, die am Code arbeiten

- Kein Framework, kein Build-Schritt: `index.html`, `styles.css`, Skripte unter `js/`, Service Worker `sw.js`.
- Wo was steht: `CODEMAP.md`. Regeln, die gelten: `CLAUDE.md`. Wie es dazu kam, Runde für Runde: `VERLAUF.md`.
- Tests: `node tests/run.mjs` (alle), `node tests/run.mjs --core` (Kernabläufe in einer halben Minute). Mehr dazu in `tests/README.md`.
- Vor jeder Veröffentlichung die Versionsnummer in `sw.js` (`VERSION`) und in `index.html` (`?v=NN`) gemeinsam hochzählen.
