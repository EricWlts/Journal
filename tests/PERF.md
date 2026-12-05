# Messung Animationen (tests/perf.mjs)

CPU 4× gedrosselt, headless Chrome, 45 Einträge, je Ablauf 3 Wiederholungen, Wert = schlechtester von 3.

## VORHER (Commit 069586e)

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | längste Aufgabe ms | 1. Bild ms (Handler / Stil / Layout) |
|---|---|---|---|---|---|---|---|
| Eintrag öffnen / schließen | iPhone | öffnen | 5 / 44 | 33,4 | 2 | 213,2 | 192,7 (160,9 / 150,5 / 11) |
| Eintrag öffnen / schließen | iPhone | schließen | 3 / 47 | 50 | 1 | 50,8 | 243,2 (189,1 / 153,2 / 32,6) |
| Eintrag öffnen / schließen | Mac | Klick in Liste | 43 / 64 | 83,3 | 5 | 61,1 | 23,6 (6 / 1,6 / 1,2) |
| Eintrag öffnen / schließen | Mac | Klick zurück | 47 / 65 | 66,6 | 3 | 78,1 | 16,1 (3,7 / 0,4 / 1,4) |
| Monat ausfahren / einfahren | iPhone | ausfahren | 8 / 9 | 483,3 | 3 | 461,4 | 109 (85,5 / 73 / 8,8) |
| Monat ausfahren / einfahren | iPhone | einfahren | 10 / 10 | 266,6 | 3 | 618 | 210,1 (1,7 / 168,9 / 3) |
| Kalender ein / aus (Titel) | Mac | einfahren | 2 / 34 | 16,8 | 0 | 14,5 | 29,7 (2,2 / 6,2 / 1,2) |
| Kalender ein / aus (Titel) | Mac | ausfahren | 34 / 34 | 16,8 | 0 | 19,1 | 39,3 (22,7 / 11,4 / 7,8) |
| Monat wechseln | iPhone | vor | 30 / 33 | 66,7 | 21 | 63 | 311,3 (71,5 / 193,6 / 28,9) |
| Monat wechseln | iPhone | zurück | 28 / 31 | 66,7 | 19 | 56,5 | 234,5 (87,1 / 96,9 / 33,8) |
| Monat wechseln | Mac | zurück | 47 / 49 | 33,5 | 6 | 30,4 | 136,7 (91,6 / 22,9 / 34,7) |
| Monat wechseln | Mac | vor | 41 / 51 | 33,4 | 4 | 36,5 | 156,9 (88 / 33,9 / 34,9) |
| Jahresübersicht auf / zu | iPhone | auf | 12 / 14 | 133,2 | 11 | 129 | 1017 (720,7 / 733,6 / 56,3) |
| Jahresübersicht auf / zu | iPhone | zu | 11 / 17 | 133,4 | 13 | 130 | 288,8 (23,4 / 144,5 / 9,3) |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 7 / 21 | 133,3 | 18 | 321,3 | 1110,9 (939,4 / 790,1 / 68,2) |
| Jahresübersicht auf / zu | Mac | Tab Monat | 6 / 25 | 166,7 | 13 | 162,8 | 545,5 (397,3 / 261,4 / 74,8) |
| Suche auf / zu | iPhone | auf | 9 / 42 | 33,4 | 7 | 176,2 | 183,8 (107 / 38,4 / 32,9) |
| Suche auf / zu | iPhone | zu | 6 / 36 | 33,3 | 1 | 24,5 | 124,9 (66 / 26,1 / 24,5) |
| Suche auf / zu | Mac | auf | 12 / 38 | 16,8 | 0 | 26 | 27,2 (8,4 / 5,3 / 1,5) |
| Suche auf / zu | Mac | zu | 2 / 34 | 33,3 | 1 | 15,7 | 53,2 (34 / 11,6 / 8) |
| Einstellungen auf / zu | iPhone | auf | 3 / 34 | 283,3 | 2 | 275,2 | 56,7 (24,9 / 15,1 / 4,5) |
| Einstellungen auf / zu | iPhone | zu | 0 / 34 | 16,8 | 0 | 24,4 | 54,8 (12,7 / 5,1 / 2,7) |
| Einstellungen auf / zu | Mac | auf | 40 / 52 | 50 | 4 | 46 | 84,4 (9,8 / 30,5 / 5) |
| Einstellungen auf / zu | Mac | zu | 37 / 62 | 33,3 | 1 | 23,5 | 39,2 (2,5 / 9 / 1,8) |

## NACHHER

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | längste Aufgabe ms | 1. Bild ms (Handler / Stil / Layout) |
|---|---|---|---|---|---|---|---|
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 0 | 16,8 | 0 | 17 | 4,2 (0 / 0 / 0) |
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 0 | 16,8 | 0 | 6,6 | 15,5 (0 / 0 / 0) |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 3,8 | 10,9 (0,1 / 0 / 0) |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 4,7 | 12,7 (0 / 0 / 0) |
| Eintrag öffnen / schließen | iPhone | öffnen | 4 / 44 | 33,3 | 1 | 25 | 73,5 (38 / 19,2 / 9,1) |
| Eintrag öffnen / schließen | iPhone | schließen | 3 / 45 | 66,7 | 6 | 72,4 | 122,9 (66 / 34 / 22,1) |
| Eintrag öffnen / schließen | Mac | Klick in Liste | 43 / 62 | 50 | 2 | 66,1 | 26,6 (6 / 1,3 / 1) |
| Eintrag öffnen / schließen | Mac | Klick zurück | 47 / 64 | 66,6 | 2 | 72,1 | 22,6 (1,7 / 1,2 / 1,5) |
| Monat ausfahren / einfahren | iPhone | ausfahren | 3 / 30 | 66,7 | 12 | 75,5 | 52,4 (29,3 / 10,7 / 6,7) |
| Monat ausfahren / einfahren | iPhone | einfahren | 4 / 29 | 66,7 | 11 | 63,8 | 40,4 (2 / 14,3 / 0) |
| Kalender ein / aus (Titel) | Mac | einfahren | 2 / 34 | 16,8 | 0 | 14,2 | 35,3 (3,7 / 11,3 / 1,9) |
| Kalender ein / aus (Titel) | Mac | ausfahren | 34 / 34 | 33,4 | 1 | 20,7 | 46 (27,4 / 12,6 / 7,2) |
| Monat wechseln | iPhone | vor | 23 / 25 | 83,4 | 19 | 74,3 | 380,9 (93,3 / 231,7 / 34,3) |
| Monat wechseln | iPhone | zurück | 28 / 29 | 66,7 | 19 | 67,9 | 343 (99,2 / 190,6 / 37,8) |
| Monat wechseln | Mac | zurück | 45 / 48 | 50 | 17 | 36,9 | 162,4 (89,8 / 35,7 / 37,4) |
| Monat wechseln | Mac | vor | 35 / 44 | 50 | 10 | 48,1 | 147,5 (80,5 / 32,6 / 29,2) |
| Jahresübersicht auf / zu | iPhone | auf | 10 / 11 | 233,3 | 8 | 209,7 | 651,2 (316,8 / 457,4 / 16,4) |
| Jahresübersicht auf / zu | iPhone | zu | 9 / 14 | 216,6 | 11 | 209,4 | 408,8 (28,6 / 180,3 / 10,1) |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 8 / 16 | 116,7 | 13 | 205,5 | 899,5 (818,7 / 613,5 / 101,7) |
| Jahresübersicht auf / zu | Mac | Tab Monat | 6 / 25 | 150 | 13 | 137,1 | 728,6 (571,9 / 385,2 / 84,6) |
| Suche auf / zu | iPhone | auf | 9 / 44 | 33,3 | 3 | 26,3 | 155,3 (85 / 31,7 / 31,6) |
| Suche auf / zu | iPhone | zu | 6 / 36 | 33,4 | 2 | 26,4 | 146,4 (79,4 / 32,4 / 31,2) |
| Suche auf / zu | Mac | auf | 1 / 36 | 16,8 | 0 | 20,4 | 32,3 (11 / 6,7 / 1,4) |
| Suche auf / zu | Mac | zu | 2 / 34 | 33,4 | 1 | 18,5 | 64,4 (43,9 / 13,2 / 11) |
| Einstellungen auf / zu | iPhone | auf | 1 / 34 | 33,4 | 4 | 31,8 | 60,8 (20,5 / 11,8 / 4,9) |
| Einstellungen auf / zu | iPhone | zu | 0 / 34 | 33,3 | 3 | 26,7 | 52,5 (13,7 / 7,2 / 2,4) |
| Einstellungen auf / zu | Mac | auf | 8 / 53 | 33,4 | 4 | 24,9 | 53,9 (7,1 / 16,9 / 4) |
| Einstellungen auf / zu | Mac | zu | 4 / 61 | 50 | 3 | 38,3 | 46,5 (2,2 / 12,5 / 2,4) |

## Was erreicht ist, was nicht (Stand NACHHER)

Behoben (Ursache im Trace gefunden):
- Vererbte Custom Properties pro Bild: `--p` (Monatsblock, ui.js update() je Bild) und `--pt` (Liste) auf #home/#weekwrap ließen alle Knoten darunter (Jahresebene, Karten; ~1600) den Stil neu rechnen: UpdateLayoutTree ~100 ms je Bild. Jetzt per `@property` nicht vererbt, nur die Verbraucher erben explizit (`--p:inherit`). Monat ausfahren: 1. Bild 312 → ~50 ms, Stil je Bild ~100 → ~7 ms.
- `--dim` (Abdunkeln unter dem Blatt) wurde beim Öffnen eines Eintrags auf der Ansicht darunter gesetzt und vererbt: einmal Stil für ~1600 Knoten im 1. Bild (100-150 ms). Umbenannt in `--dm`, nicht vererbt. Eintrag öffnen iPhone: 1. Bild ~250 → ~75-100 ms.
- Einstellungen: SVG-`circle`-Transformation löste je Bild ein Layout aus (Mac 37-40 Layouts). Knöpfe sind jetzt HTML-Elemente (Kompositor).

Nicht erreichbar / bewusst belassen:
- Heute-Kapsel (`.scp-h`, max-width/padding, ≤ 9 Layoutobjekte je Bild, < 1 ms): Mac-Layouts bei Eintrag/Monat/Kalender kommen von ihr; ohne Änderung der Optik (Kapsel wächst, Rand verschiebt sich) nicht auf den Kompositor zu legen.
- Monat ausfahren/Monat wechseln: Höhenübergang des Kopfes (`.weekwrap` height, JS-Tween bzw. t3) und ~75 Tagespunkte mit `filter: blur` in der Welle (Layerize/Paint 5-19 ms je Bild bei 4×) – Bilder von 17-25 ms statt 60-200 ms.
- Jahresübersicht: 1. Bild 400-900 ms bei 4× (Ebene mit 365 Tagesfeldern und je einer Transition wird gebaut und gestylt, Hunderte Kompositor-Ebenen: Layerize 15-25 ms je Bild).
- Eintrag öffnen/schließen: Layouts am Ende der Bewegung (sfSettle/sfEnd räumen Klassen ab, 8-16 Objekte) und auf dem Mac der Inhaltswechsel in `deskFade` nach 160 ms (neuer Eintrag wird gesetzt); iPhone-Klick-Handler (Karte messen, Blatt aufbauen) ~40-65 ms.
- Suche iPhone: `renderHome()` im Klick-Handler (Liste neu aufgebaut), 1. Bild ~150 ms.
- UpdateLayoutTree je Bild (Stil, 30-60 Ereignisse): laufende CSS-Übergänge/Animationen auf dem Hauptfaden melden jedes Bild einen Stilschritt; zählt hier als „S“, kostet < 1 ms und ist kein Layout.

## NACHHER 2 (Runde 2: Welle ohne Blur, Zeilenzahl-Höhe sofort, Kapsel per clip-path, Jahr je Monatsgruppe)

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) |
|---|---|---|---|---|---|---|---|
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 0 | 16,8 | 0 | 0 / 6,5 | 11,9 (0 / 0 / 0) |
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 0 | 16,8 | 0 | 0 / 7,9 | 8,5 (0,1 / 0 / 0) |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 0 / 4,6 | 7,4 (0 / 0 / 0) |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 0 / 5 | 8,6 (0,5 / 0 / 0) |
| Eintrag öffnen / schließen | iPhone | öffnen | 4 / 44 | 50,1 | 2 | 4 / 31,1 | 109,6 (50,4 / 28,7 / 10,6) |
| Eintrag öffnen / schließen | iPhone | schließen | 3 / 45 | 33,4 | 3 | 5 / 49,8 | 176 (90,2 / 46,6 / 24,9) |
| Eintrag öffnen / schließen | Mac | Klick in Liste | 16 / 65 | 50 | 2 | 3 / 66,2 | 26,6 (6,2 / 1 / 1,1) |
| Eintrag öffnen / schließen | Mac | Klick zurück | 17 / 64 | 83,4 | 3 | 9 / 92,6 | 13,5 (2,6 / 1,1 / 0,6) |
| Monat ausfahren / einfahren | iPhone | ausfahren | 3 / 30 | 66,6 | 13 | 24 / 55 | 41,3 (17,8 / 11,6 / 2,4) |
| Monat ausfahren / einfahren | iPhone | einfahren | 4 / 36 | 50 | 10 | 22 / 53,6 | 25,7 (0,8 / 6,4 / 0) |
| Kalender ein / aus (Titel) | Mac | einfahren | 2 / 34 | 16,8 | 0 | 1 / 16,2 | 36,4 (3,7 / 6,7 / 1,5) |
| Kalender ein / aus (Titel) | Mac | ausfahren | 34 / 34 | 16,8 | 0 | 1 / 20,9 | 39,5 (22,3 / 11,1 / 6,6) |
| Monat wechseln | iPhone | vor | 18 / 50 | 50 | 16 | 30 / 50,2 | 423,6 (334,9 / 279,4 / 36) |
| Monat wechseln | iPhone | zurück | 17 / 43 | 66,8 | 15 | 34 / 54,5 | 389 (287,5 / 239,5 / 36,1) |
| Monat wechseln | Mac | zurück | 17 / 46 | 50,1 | 20 | 26 / 48,4 | 156,8 (80 / 38,1 / 34,5) |
| Monat wechseln | Mac | vor | 16 / 43 | 50 | 15 | 28 / 33,7 | 178,3 (97,5 / 38,5 / 47,4) |
| Jahresübersicht auf / zu | iPhone | auf | 23 / 27 | 66,6 | 21 | 26 / 63,1 | 548,2 (289,3 / 419,3 / 13,6) |
| Jahresübersicht auf / zu | iPhone | zu | 22 / 45 | 66,6 | 23 | 29 / 167,9 | 172,9 (19,1 / 92,6 / 10,3) |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 14 / 62 | 50 | 10 | 31 / 281 | 771,2 (695,2 / 561,5 / 83) |
| Jahresübersicht auf / zu | Mac | Tab Monat | 6 / 58 | 49,9 | 8 | 18 / 148,2 | 394,4 (336,4 / 173,7 / 96,6) |
| Suche auf / zu | iPhone | auf | 9 / 41 | 33,5 | 3 | 15 / 31,9 | 189,2 (119,4 / 56,9 / 31,3) |
| Suche auf / zu | iPhone | zu | 6 / 35 | 33,4 | 2 | 7 / 32,8 | 126,3 (66,3 / 32,8 / 23,8) |
| Suche auf / zu | Mac | auf | 1 / 36 | 16,8 | 0 | 4 / 19,8 | 39,5 (13,2 / 6,7 / 2,5) |
| Suche auf / zu | Mac | zu | 2 / 34 | 33,3 | 1 | 4 / 21,1 | 61,9 (38,8 / 11,2 / 9,4) |
| Einstellungen auf / zu | iPhone | auf | 2 / 35 | 33,4 | 7 | 23 / 34,9 | 63,6 (27,6 / 17 / 4,8) |
| Einstellungen auf / zu | iPhone | zu | 0 / 34 | 33,3 | 1 | 10 / 21,6 | 56 (15,1 / 7,2 / 2,3) |
| Einstellungen auf / zu | Mac | auf | 8 / 53 | 33,4 | 1 | 9 / 26,8 | 59,5 (8,3 / 20,7 / 3,1) |
| Einstellungen auf / zu | Mac | zu | 4 / 62 | 33,4 | 3 | 12 / 26,9 | 39,9 (2,4 / 7,5 / 2,1) |

Runde 2, Befunde (Hauptfaden getrennt von Raster: Spalte „Main-Aufgaben“ = RunTask, headless rastert auf der CPU und fließt hier nicht ein):
- Welle ohne `filter: blur` (home.js, side.js); `.weekwrap`-Höhe bei anderer Zeilenzahl sofort, Liste/Kopf gleiten per `translate`-Animation.
- Heute-Kapsel: Breite fest (`--hw`), Öffnen per `clip-path`, linker Pfeil per transform; iPhone-Kapsel außerhalb des Flusses. Layout je Bild entfällt, Mac Monat wechseln: Bilder > 16,7 ms 16 → 1-4.
- Monat aus-/einfahren: Nachbarfelder (`.mpanel` 1 und 3) folgen `--p` erst 160 ms nach der Bewegung (`--ps` auf #weektrack); Stil im rAF 7-16 → ~3-6 ms bei 4×.
- Jahr: Einflug/Abflug je Monatsgruppe (`.ymg`, 12 Übergänge statt 365); längstes Bild iPhone 233 → ~50-80 ms, Mac 183 → ~35-50 ms; Layerize 15-25 → 8-12 ms.
- Nicht erreicht: 1. Bild Jahr (iPhone ~350 ms, Mac ~600 ms bei 4×): neu erzeugte/gestylte 365 Tage und zwei erzwungene Stil-/Layout-Durchläufe in zInit/zoomVars/yearGeo (Messen der Geometrie vor der Bewegung); Hauptfaden-Aufgaben bleiben bei 16-22 ms (Layerize ~7 ms für ~150 Tagespunkt-Ebenen der Monatswelle bei 4× = ~2 ms real).


## P · Safari-Glätte (30.11.2026) – vorher (Commit 892ef5a) / nachher, iPhone

Gleiche Sitzung, nacheinander gemessen; die Maschine war nebenher stark ausgelastet (andere Arbeiten, Last 3–4 auf 2 Kernen), deshalb schwanken Wanduhr-Werte (1. Bild, längstes Bild) um ±50 %.
Verlässlicher ist die neue Spalte **CPU Hauptfaden** (Thread-Zeit der Aufgaben auf dem Hauptfaden, Median aus 3): sie zählt nur, was die Seite selbst rechnet.
Neu gemessene Abläufe: Liste scrollen (zeitbasiert 1300 px in 0,7 s über Monatsgrenzen), Gedrückt halten, Löschen-Wischen (Touch-Ereignisse).

| Ablauf | Gerät | Richtung | 1. Bild ms (Wanduhr) vorher → nachher | CPU Hauptfaden 1. Bild ms vorher → nachher | CPU ganzer Ablauf ms vorher → nachher | Layout / Stil nach 1. Bild vorher → nachher | Bilder > 16,7 ms vorher → nachher |
|---|---|---|---|---|---|---|---|
| Eintrag öffnen / schließen | iPhone | öffnen | 76,7 → 194,1 | 41,1 → 32,5 | 306,5 → 283 | 4 / 35 → 4 / 35 | 2 → 2 |
| Eintrag öffnen / schließen | iPhone | schließen | 115,1 → 211,2 | 48,4 → 26,6 | 269,3 → 306,4 | 3 / 36 → 3 / 36 | 2 → 4 |
| Monat ausfahren / einfahren | iPhone | ausfahren | 35,2 → 39,8 | 13,4 → 17,6 | 490 → 469,2 | 3 / 36 → 3 / 30 | 6 → 8 |
| Monat ausfahren / einfahren | iPhone | einfahren | 41,9 → 34,8 | 17,4 → 19,4 | 535,6 → 490,9 | 4 / 38 → 4 / 36 | 9 → 6 |
| Monat wechseln | iPhone | vor | 221,7 → 66 | 53,6 → 37,4 | 682,4 → 712 | 17 / 37 → 22 / 46 | 17 → 13 |
| Monat wechseln | iPhone | zurück | 228,4 → 59,7 | 55,3 → 30,3 | 768,3 → 695 | 16 / 48 → 18 / 45 | 12 → 12 |
| Jahresübersicht auf / zu | iPhone | auf | 378,1 → 390,4 | 135,1 → 140,5 | 745,9 → 746,4 | 30 / 32 → 23 / 24 | 19 → 19 |
| Jahresübersicht auf / zu | iPhone | zu | 192,2 → 185,3 | 163,7 → 159,6 | 792,4 → 734,3 | 32 / 34 → 22 / 23 | 12 → 15 |
| Suche auf / zu | iPhone | auf | 112,8 → 56,1 | 45,4 → 13,9 | 487,6 → 413,3 | 10 / 45 → 7 / 45 | 1 → 0 |
| Suche auf / zu | iPhone | zu | 87,8 → 36,7 | 39 → 12 | 315,3 → 273,3 | 6 / 36 → 3 / 36 | 0 → 1 |
| Einstellungen auf / zu | iPhone | auf | 65,4 → 72,7 | 34,8 → 26,7 | 353,9 → 181,6 | 3 / 33 → 3 / 33 | 6 → 1 |
| Einstellungen auf / zu | iPhone | zu | 55,2 → 46,4 | 32,2 → 27,9 | 247,6 → 147,9 | 0 / 34 → 0 / 34 | 1 → 0 |
| Liste scrollen (Titel + Jahreslinie gekoppelt) | iPhone | runter | 18,4 → 12,1 | 3,4 → 3,1 | 591 → 564,8 | 37 / 90 → 36 / 135 | 18 → 8 |
| Liste scrollen (Titel + Jahreslinie gekoppelt) | iPhone | hoch | 27,4 → 4,3 | 2,2 → 0,8 | 559 → 538,4 | 20 / 125 → 21 / 131 | 9 → 9 |
| Gedrückt halten (Vorschau) | iPhone | halten | 9 → 14,6 | 1,1 → 1,5 | 151,7 → 117,3 | 5 / 8 → 5 / 8 | 2 → 0 |
| Gedrückt halten (Vorschau) | iPhone | schließen | 23,8 → 31,6 | 13,2 → 10,4 | 84,5 → 82,6 | 1 / 1 → 1 / 1 | 1 → 1 |
| Löschen-Wischen | iPhone | auf | 11,6 → 11,7 | 2,7 → 1,7 | 512,7 → 236,1 | 48 / 50 → 0 / 51 | 5 → 0 |
| Löschen-Wischen | iPhone | zu | 16,3 → 21 | 11,5 → 7,6 | 361,2 → 100,1 | 33 / 34 → 0 / 34 | 0 → 0 |

Was die Zahlen sagen:
- Monat wechseln: 1. Bild ~225 → ~60 ms (4× gedrosselt), CPU im 1. Bild 54 → 30–37 ms. Ursache war ein Stil-Neuaufbau von ~1400 Knoten (vererbte `--hch` auf `.weekwrap` mit der Jahresebene darunter) plus Aufbau aller drei Felder im Tipp. Die Welle selbst (84 Punkte als eigene Ebenen) kostet je Bild weiter Layerize/Commit – dafür ist sie Kompositor-Animation.
- Eintrag öffnen / schließen: die Wanduhr-Werte im 1. Bild (77/115 → 194/211) sind in diesem Lauf Rauschen (Handler 166/184 ms Wanduhr bei nur 33/27 ms Rechenzeit = die Seite wartete auf die CPU); in den Einzelläufen davor lag Schließen bei 62–104 ms. Schließen: CPU im 1. Bild 48 → 27 ms (renderHome baute den Monat neu, obwohl er gleich war). Sichtbar: der Titel wischt nach dem Schließen nicht mehr kurz über den Nachbarmonat.
- Suche auf / zu: 1. Bild 113/88 → 56/37 ms, CPU 45/39 → 14/12 ms (nur der Listenkopf wird getauscht statt aller Karten).
- Löschen-Wischen: Layouts nach dem 1. Bild 48/33 → 0/0, CPU des Ablaufs 513/361 → 236/100 ms.
- Einstellungen auf / zu: CPU des Ablaufs 354/248 → 182/148 ms (keine Rundungs-Übergänge auf ganzen Ansichten mehr).
- Liste scrollen: kaum Unterschied in Chrome (die Arbeit steckt im Rendern, nicht im Skript); in Safari zählt vor allem, dass Karten und Tage im Ruhezustand keine eigenen Ebenen mehr sind (`translate3d` → `translate`) – das misst Chrome nicht.
- Nicht verbessert: Monat aus-/einfahren (rAF-Tween über `--p`, ~4–5 ms je Bild real), Jahresübersicht (bewusst nicht angefasst).

### NACHHER (P), alle Abläufe

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | CPU Hauptfaden ms, Median (1. Bild / ganzer Ablauf) |
|---|---|---|---|---|---|---|---|---|
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 0 | 33,3 | 1 | 0 / 13,1 | 12,8 (0,2 / 0 / 0) | 1,4 / 51,2 |
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 0 | 16,8 | 0 | 0 / 8,1 | 11 (0,1 / 0 / 0) | 1 / 59,6 |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 33,3 | 2 | 0 / 8,1 | 11,7 (0,1 / 0 / 0) | 1,1 / 59,7 |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 0 / 8,6 | 14,3 (0,1 / 0 / 0) | 0,9 / 51,8 |
| Eintrag öffnen / schließen | iPhone | öffnen | 4 / 35 | 33,4 | 2 | 6 / 32,2 | 194,1 (166,1 / 141,5 / 14,5) | 32,5 / 283 |
| Eintrag öffnen / schließen | iPhone | schließen | 3 / 36 | 49,9 | 4 | 13 / 50,8 | 211,2 (183,7 / 170,5 / 7,3) | 26,6 / 306,4 |
| Eintrag öffnen / schließen | Mac | Klick in Liste | 16 / 67 | 50 | 2 | 2 / 65,8 | 21,7 (4,7 / 1,5 / 1) | 6,9 / 227 |
| Eintrag öffnen / schließen | Mac | Klick zurück | 4 / 62 | 33,4 | 2 | 4 / 37,5 | 19,9 (3,8 / 0,5 / 2,8) | 7,1 / 266 |
| Monat ausfahren / einfahren | iPhone | ausfahren | 3 / 30 | 50,1 | 8 | 19 / 52,3 | 39,8 (18,2 / 16,6 / 2,4) | 17,6 / 469,2 |
| Monat ausfahren / einfahren | iPhone | einfahren | 4 / 36 | 50 | 6 | 22 / 40 | 34,8 (1,7 / 8,2 / 0) | 19,4 / 490,9 |
| Kalender ein / aus (Titel) | Mac | einfahren | 2 / 34 | 16,8 | 0 | 1 / 19,2 | 40,5 (3,7 / 13,5 / 1,9) | 16 / 148 |
| Kalender ein / aus (Titel) | Mac | ausfahren | 35 / 35 | 50,1 | 6 | 5 / 38,6 | 29 (18,5 / 8 / 5,4) | 8,5 / 253,9 |
| Monat wechseln | iPhone | vor | 22 / 46 | 66,6 | 13 | 29 / 79,8 | 66 (11,8 / 14,3 / 6,4) | 37,4 / 712 |
| Monat wechseln | iPhone | zurück | 18 / 45 | 100 | 12 | 29 / 91,3 | 59,7 (10,8 / 16,6 / 5,8) | 30,3 / 695 |
| Monat wechseln | Mac | zurück | 17 / 49 | 50 | 12 | 24 / 44,7 | 190,3 (141,3 / 48,1 / 39,1) | 43,1 / 627,9 |
| Monat wechseln | Mac | vor | 16 / 48 | 83,4 | 11 | 20 / 84,3 | 147,4 (64,1 / 29,7 / 26,6) | 46,2 / 639,1 |
| Jahresübersicht auf / zu | iPhone | auf | 23 / 24 | 83,3 | 19 | 21 / 84,1 | 390,4 (248,5 / 291,1 / 15,2) | 140,5 / 746,4 |
| Jahresübersicht auf / zu | iPhone | zu | 22 / 23 | 100 | 15 | 21 / 100,9 | 185,3 (16,7 / 112,1 / 11,8) | 159,6 / 734,3 |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 14 / 43 | 66,7 | 11 | 23 / 261,2 | 396,7 (340,8 / 271,4 / 52,6) | 51,5 / 869,3 |
| Jahresübersicht auf / zu | Mac | Tab Monat | 7 / 34 | 166,6 | 9 | 16 / 159,2 | 310,8 (239,4 / 161,7 / 46,1) | 59,6 / 612,5 |
| Suche auf / zu | iPhone | auf | 7 / 45 | 16,8 | 0 | 5 / 26 | 56,1 (37,1 / 10,5 / 7,6) | 13,9 / 413,3 |
| Suche auf / zu | iPhone | zu | 3 / 36 | 50 | 1 | 4 / 30,4 | 36,7 (25,5 / 7,3 / 6,1) | 12 / 273,3 |
| Suche auf / zu | Mac | auf | 1 / 36 | 50 | 2 | 1 / 35,2 | 36,7 (20,1 / 6,8 / 2,7) | 7,7 / 227,7 |
| Suche auf / zu | Mac | zu | 2 / 34 | 16,8 | 0 | 3 / 23,8 | 43,9 (27,5 / 9,3 / 7,2) | 11 / 190,4 |
| Einstellungen auf / zu | iPhone | auf | 3 / 33 | 33,3 | 1 | 4 / 44 | 72,7 (42,7 / 21,6 / 6,2) | 26,7 / 181,6 |
| Einstellungen auf / zu | iPhone | zu | 0 / 34 | 16,8 | 0 | 0 / 15,6 | 46,4 (15,8 / 7,1 / 2) | 27,9 / 147,9 |
| Liste scrollen (Titel + Jahreslinie gekoppelt) | iPhone | runter | 36 / 135 | 33,4 | 8 | 24 / 41,6 | 12,1 (1 / 0 / 0) | 3,1 / 564,8 |
| Liste scrollen (Titel + Jahreslinie gekoppelt) | iPhone | hoch | 21 / 131 | 50 | 9 | 23 / 49,2 | 4,3 (0,2 / 0 / 0) | 0,8 / 538,4 |
| Gedrückt halten (Vorschau) | iPhone | halten | 5 / 8 | 16,8 | 0 | 2 / 23,9 | 14,6 (8,5 / 0 / 0) | 1,5 / 117,3 |
| Gedrückt halten (Vorschau) | iPhone | schließen | 1 / 1 | 33,4 | 1 | 0 / 14,1 | 31,6 (5,6 / 2,2 / 2,1) | 10,4 / 82,6 |
| Löschen-Wischen | iPhone | auf | 0 / 51 | 16,8 | 0 | 3 / 23,6 | 11,7 (5 / 0 / 0) | 1,7 / 236,1 |
| Löschen-Wischen | iPhone | zu | 0 / 34 | 16,8 | 0 | 2 / 19,2 | 21 (1,6 / 1,9 / 0) | 7,6 / 100,1 |
| Einstellungen auf / zu | Mac | auf | 9 / 53 | 50 | 2 | 4 / 51 | 61,4 (10,3 / 23 / 11,7) | 22,5 / 296,4 |
| Einstellungen auf / zu | Mac | zu | 3 / 59 | 83,3 | 8 | 16 / 83,4 | 18,9 (3 / 7,9 / 1,4) | 14,3 / 373,9 |

## Jahr: Monate ⇄ Übersicht (30.11.2026, Stromsparmodus)

`node tests/perf.mjs Jahr --comp [--rate=6]`. 6× Drosselung stellt den Stromsparmodus nach. Neue Spalte „Kompositor“ (`--comp`): gezeichnete Bilder
(DrawFrame) zwischen erstem Bild und Ende der Bewegung – zeigt, ob die Bewegung selbst läuft, auch wenn der Hauptfaden hängt (headless rastert
in Software, daher absolut niedrig). Ablauf „(Finger/Zeiger vorher auf dem Knopf)“: `pointerover` 120 ms (iPhone) bzw. 300 ms (Mac) vor dem Klick.

Ursache vorher: der Wechsel lief als CSS-Übergänge auf ~1400 (iPhone) bzw. ~4400 (Mac: alle drei Jahresfelder der Seitenleiste, auch die unsichtbaren
Nachbarjahre) Eigenschaften – je Tag translate + scale, dazu color/background-color/box-shadow (Hauptfaden: jedes Bild Stil + Neuzeichnen
von 365 Kompositor-Ebenen). Das erste Bild brauchte am Mac 1,2–2,1 s, also länger als die ganze Bewegung (Kompositor-Bilder 0 = die Tage springen).
Nachher: nur die sichtbare Ebene, nur transform/opacity per WAAPI, Animationen im Leerlauf vorgebaut (Klick = `play()`), Grundlage wechselt erst
am Ende in einem Schritt, Ring um heute als Überblendung statt box-shadow, Schalter-Schrift per opacity statt color, Monatsnamen per transform.

### VORHER (Commit 892ef5a), 4×

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | Kompositor: Bilder / Lücken > 20 ms / längste ms |
|---|---|---|---|---|---|---|---|---|
| Jahresübersicht auf / zu | iPhone | auf | 27 / 30 | 66,7 | 15 | 25 / 57,6 | 319,5 (191,2 / 222,2 / 11,3) | 40 / 18 / 33,3 |
| Jahresübersicht auf / zu | iPhone | zu | 27 / 30 | 116,7 | 14 | 23 / 113,1 | 180,8 (21 / 102,1 / 9,6) | 38 / 19 / 111,8 |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 13 / 45 | 33,4 | 4 | 19 / 198,5 | 346,9 (304,7 / 232,9 / 47,7) | 39 / 7 / 30,3 |
| Jahresübersicht auf / zu | Mac | Tab Monat | 7 / 36 | 116,7 | 8 | 13 / 117,4 | 314,9 (255,7 / 177,4 / 53,5) | 35 / 11 / 94 |
| Jahr Monate ⇄ Übersicht | iPhone | Übersicht | 1 / 4 | 266,7 | 4 | 7 / 305 | 351,4 (3,8 / 152,7 / 5,5) | 33 / 7 / 29,8 |
| Jahr Monate ⇄ Übersicht | iPhone | Monate | 1 / 6 | 283,2 | 5 | 8 / 259,6 | 365,1 (2,9 / 173,1 / 7,5) | 33 / 10 / 29,7 |
| Jahr Monate ⇄ Übersicht | Mac | Übersicht | 0 / 0 | 0 | 0 | 2 / 263,9 | 1206,1 (2,2 / 680,3 / 9,6) | 0 / 0 / 0 |
| Jahr Monate ⇄ Übersicht | Mac | Monate | 0 / 0 | 0 | 0 | 1 / 81,9 | 1295,8 (2,2 / 493,8 / 9,2) | 0 / 0 / 0 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Übersicht | 1 / 5 | 250 | 5 | 7 / 231,4 | 440,2 (2,7 / 240,4 / 4,6) | 26 / 10 / 31,7 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Monate | 1 / 5 | 266,6 | 5 | 8 / 261,5 | 333 (2,9 / 146,1 / 5,5) | 35 / 11 / 32,2 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Übersicht | 0 / 0 | 0 | 0 | 1 / 55,3 | 1194,3 (2,3 / 658 / 10,2) | 0 / 0 / 0 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Monate | 0 / 0 | 0 | 0 | 3 / 86,8 | 1240,3 (3,6 / 462,8 / 7,6) | 0 / 0 / 0 |

### NACHHER, 4×

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | Kompositor: Bilder / Lücken > 20 ms / längste ms |
|---|---|---|---|---|---|---|---|---|
| Jahresübersicht auf / zu | iPhone | auf | 20 / 21 | 150 | 16 | 20 / 104,2 | 379,2 (212,5 / 283,6 / 12,6) | 36 / 13 / 61 |
| Jahresübersicht auf / zu | iPhone | zu | 23 / 25 | 133,3 | 15 | 22 / 132,6 | 193,2 (22,8 / 80,5 / 15,4) | 38 / 18 / 100,9 |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 12 / 40 | 83,4 | 12 | 29 / 201,7 | 452,2 (382,3 / 287,2 / 67) | 33 / 12 / 37,6 |
| Jahresübersicht auf / zu | Mac | Tab Monat | 7 / 32 | 166,6 | 10 | 23 / 159,2 | 377,6 (296,1 / 186,5 / 57,7) | 35 / 14 / 76,9 |
| Jahr Monate ⇄ Übersicht | iPhone | Übersicht | 1 / 9 | 233,2 | 9 | 11 / 515,8 | 379,9 (29,2 / 45 / 42,2) | 25 / 9 / 36 |
| Jahr Monate ⇄ Übersicht | iPhone | Monate | 1 / 6 | 300,1 | 6 | 9 / 337,9 | 220,5 (17,8 / 28,7 / 6,6) | 35 / 10 / 44,7 |
| Jahr Monate ⇄ Übersicht | Mac | Übersicht | 2 / 10 | 183,3 | 10 | 13 / 181,1 | 259,7 (18,6 / 37,4 / 31,4) | 36 / 5 / 24 |
| Jahr Monate ⇄ Übersicht | Mac | Monate | 1 / 7 | 316,7 | 7 | 11 / 266,7 | 283,7 (23,1 / 30,7 / 6,7) | 31 / 9 / 71,7 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Übersicht | 1 / 12 | 250 | 11 | 18 / 242,2 | 185,8 (19,9 / 41,6 / 2) | 32 / 11 / 71,3 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Monate | 2 / 11 | 200 | 11 | 14 / 231,1 | 174,8 (14 / 35 / 2,4) | 33 / 8 / 69,8 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Übersicht | 1 / 8 | 266,7 | 7 | 15 / 313,4 | 260,1 (16,6 / 91,1 / 3,3) | 25 / 12 / 65,6 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Monate | 1 / 10 | 200 | 10 | 12 / 242,5 | 197,5 (13,1 / 31,9 / 9,6) | 29 / 6 / 82,3 |

### VORHER (Commit 892ef5a), 6×

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | Kompositor: Bilder / Lücken > 20 ms / längste ms |
|---|---|---|---|---|---|---|---|---|
| Jahresübersicht auf / zu | iPhone | auf | 19 / 20 | 100 | 17 | 19 / 78,6 | 447,8 (240,2 / 318,4 / 18,5) | 32 / 16 / 32,7 |
| Jahresübersicht auf / zu | iPhone | zu | 20 / 21 | 183,3 | 15 | 20 / 191,8 | 322,7 (25,7 / 203,9 / 17,8) | 35 / 14 / 114,2 |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 12 / 39 | 50 | 14 | 31 / 271,8 | 685,4 (610 / 518,7 / 89,4) | 19 / 11 / 32,8 |
| Jahresübersicht auf / zu | Mac | Tab Monat | 6 / 36 | 150 | 14 | 20 / 160,5 | 451,4 (377,7 / 237,7 / 92,9) | 33 / 16 / 31,9 |
| Jahr Monate ⇄ Übersicht | iPhone | Übersicht | 0 / 2 | 350 | 2 | 5 / 338,3 | 521,3 (2,8 / 277 / 12,2) | 22 / 10 / 24,4 |
| Jahr Monate ⇄ Übersicht | iPhone | Monate | 0 / 3 | 449,9 | 3 | 6 / 397,4 | 501,6 (4,3 / 184,1 / 8,3) | 25 / 5 / 34,8 |
| Jahr Monate ⇄ Übersicht | Mac | Übersicht | 0 / 0 | 0 | 0 | 1 / 54,8 | 1842,3 (5 / 977,5 / 24) | 0 / 0 / 0 |
| Jahr Monate ⇄ Übersicht | Mac | Monate | 0 / 0 | 0 | 0 | 0 / 1,6 | 1810,5 (4 / 521,7 / 15,4) | 0 / 0 / 0 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Übersicht | 0 / 2 | 233,3 | 2 | 5 / 327,6 | 600,5 (3,9 / 284 / 7,7) | 19 / 4 / 29,5 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Monate | 0 / 3 | 250 | 2 | 5 / 447,8 | 562,6 (6,1 / 254,7 / 8,8) | 21 / 6 / 29,9 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Übersicht | 0 / 0 | 0 | 0 | 1 / 163,2 | 2111,1 (7,5 / 1018,3 / 16,2) | 0 / 0 / 0 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Monate | 0 / 0 | 0 | 0 | 2 / 52,1 | 2090,3 (8,9 / 838,9 / 19,4) | 0 / 0 / 0 |

### NACHHER, 6×

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | Kompositor: Bilder / Lücken > 20 ms / längste ms |
|---|---|---|---|---|---|---|---|---|
| Jahresübersicht auf / zu | iPhone | auf | 16 / 17 | 116,7 | 15 | 15 / 140,2 | 681,7 (394,3 / 472,2 / 24,7) | 17 / 12 / 81,6 |
| Jahresübersicht auf / zu | iPhone | zu | 14 / 15 | 233,3 | 11 | 15 / 310,7 | 337,7 (47,7 / 241 / 18,5) | 32 / 12 / 146,9 |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 11 / 38 | 99,9 | 18 | 27 / 346,8 | 653,2 (541,4 / 410,1 / 83,8) | 19 / 8 / 30,7 |
| Jahresübersicht auf / zu | Mac | Tab Monat | 6 / 24 | 183,4 | 13 | 20 / 181,9 | 507,1 (389,8 / 216,7 / 129,1) | 30 / 12 / 33,6 |
| Jahr Monate ⇄ Übersicht | iPhone | Übersicht | 1 / 6 | 183,3 | 6 | 9 / 188,9 | 457,1 (26,3 / 46,4 / 44) | 24 / 5 / 35,3 |
| Jahr Monate ⇄ Übersicht | iPhone | Monate | 1 / 4 | 266,8 | 3 | 15 / 293,6 | 335,8 (38,6 / 49,3 / 6,5) | 28 / 8 / 40,1 |
| Jahr Monate ⇄ Übersicht | Mac | Übersicht | 1 / 6 | 183,3 | 6 | 8 / 428,8 | 368,1 (29,4 / 45,1 / 47,5) | 30 / 4 / 28,3 |
| Jahr Monate ⇄ Übersicht | Mac | Monate | 0 / 4 | 350 | 3 | 14 / 557,6 | 441,1 (50,9 / 66,6 / 8,3) | 20 / 5 / 45 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Übersicht | 1 / 6 | 416,7 | 6 | 17 / 421,9 | 303 (68,3 / 52,9 / 4,3) | 20 / 9 / 98,7 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Monate | 1 / 6 | 300 | 5 | 8 / 331 | 292,1 (44,8 / 54,9 / 3) | 30 / 12 / 34,2 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Übersicht | 1 / 7 | 166,8 | 7 | 12 / 325,4 | 412,8 (71,1 / 59,4 / 9,4) | 30 / 9 / 45,8 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Monate | 1 / 6 | 233,3 | 5 | 8 / 288,9 | 342,4 (31 / 50,8 / 12,6) | 28 / 9 / 111,8 |

Befund: 1. Bild Mac 1,2–1,3 s → 0,2–0,28 s (4×) bzw. 1,8–2,1 s → 0,34–0,44 s (6×); iPhone 0,33–0,44 s → 0,18–0,38 s (4×) bzw. 0,5–0,6 s → 0,29–0,46 s (6×);
Stil im 1. Bild 150–1000 ms → 30–90 ms; Kompositor zeichnet am Mac jetzt während der Bewegung (0 → 25–36 Bilder). Verbleibend (nur Chrome/headless):
Chrome rechnet bei jedem Hauptbild den Stil aller 747 animierten Elemente (~30 ms bei 4×) – im Ablauf ausgelöst vor allem durch die rAF-Messschleife selbst;
ohne Messschleife nur noch 3–5 Hauptbilder je Wechsel. Am Ende eine Aufräum-Aufgabe (Klassenwechsel + 747 Ebenen weg), wenn nichts mehr läuft.
Nicht gemessen: Safari/WebKit (kein WebKit im Container; perf.mjs braucht Chrome). Am Mac: Safari im Stromsparmodus von Hand ansehen, Funktion mit `BROWSER=webkit node tests/run.mjs Jahr`.

## R · Jahr blättern (30.11.2026, Stromsparmodus) – vorher (Commit 0a0a30c) / nachher

`node tests/perf.mjs "jahr blättern" --comp --rate=4|6`, je 3 Wiederholungen, schlechtester Wert (CPU-Spalte Median). Die Maschine war unruhig (Leerlauf-Vergleich schwankte), Einzelwerte ±30 %.

Ursache vorher: im Klick `cloneNode` der ganzen Jahresebene als Geist, `renderSide()` bzw. `renderHomeMonth()` baute drei Jahres- bzw. drei Monatsfelder (+ Jahresebene) neu, 730 × `getBoundingClientRect` (erzwungenes Layout) für die Wellen-Reihenfolge, dann 730 einzelne Animationen. Erstes Bild bei 6× nach 1,1–1,8 s, der Kompositor zeichnete im Messfenster kein einziges Bild – die Welle war praktisch unsichtbar, es sprang.

| Ablauf | Gerät | Richtung | 1. Bild ms vorher 4× / 6× | 1. Bild ms nachher 4× / 6× | längstes Bild ms vorher 6× | nachher 6× | Kompositor vorher 6× (Bilder / Lücken > 20 ms / längste) | nachher 6× |
|---|---|---|---|---|---|---|---|---|
| Jahr blättern (Monate) | iPhone | zurück | 1198 / 1796 | 149 / 270 | 250 | 100 | 0 / 0 / 0 | 37 / 15 / 33,6 |
| Jahr blättern (Monate) | iPhone | vor | 990 / 1658 | 122 / 178 | 317 | 100 | 0 / 0 / 0 | 44 / 15 / 31,6 |
| Jahr blättern (Übersicht) | iPhone | zurück | 1427 / 1668 | 192 / 254 | 350 | 183 | 0 / 0 / 0 | 38 / 9 / 33,1 |
| Jahr blättern (Übersicht) | iPhone | vor | 1579 / 1603 | 171 / 226 | 300 | 133 | 0 / 0 / 0 | 40 / 12 / 31 |
| Jahr blättern (Monate) | Mac | zurück | 960 / 1183 | 144 / 226 | 167 | 83 | 0 / 0 / 0 | 40 / 17 / 33,6 |
| Jahr blättern (Monate) | Mac | vor | 805 / 1281 | 136 / 226 | 267 | 100 | 0 / 0 / 0 | 40 / 15 / 31,4 |
| Jahr blättern (Übersicht) | Mac | zurück | 883 / 1372 | 200 / 324 | 250 | 133 | 0 / 0 / 0 | 32 / 8 / 31,7 |
| Jahr blättern (Übersicht) | Mac | vor | 861 / 1126 | 248 / 338 | 233 | 183 | 0 / 0 / 0 | 34 / 5 / 31,8 |

Nachher: Nachbarjahr liegt fertig bereit (Mac: Nachbarfeld der Spur, iPhone: `.ynb` neben `#yearlay`), die alte Ebene ist selbst der Geist, Welle je Gruppe (Monate 12 `.ymg`, Übersicht 60 `.ywb`) mit gleicher Endzeit, Reihenfolge aus `yearGeo`. Was bleibt: die Hauptfaden-Bilder während der Welle kosten bei 6× ~50–100 ms (Titel-Wischblende per mask-position + Layerize der Jahresansicht, auch ohne Blättern ~2/3 davon) – die Welle selbst läuft im Kompositor (~33 ms längste Lücke). Nach der Welle baut ein Schritt das nächste Nachbarjahr (bei 6× ~200–450 ms, außerhalb der Bewegung).

## prüflauf-13 (05.12.2026, v143) – nach dem Aufräumen (v139/v140), abgleich-11 und zugang-12

`node tests/perf.mjs`, 4× gedrosselt, je 3 Wiederholungen, schlechtester Wert. Verglichen wurde nicht nur mit den Tabellen oben (andere Stände, viele Abläufe seit B1–B5 neu), sondern Ablauf für Ablauf mit v140 auf derselben Maschine (`git worktree`, `node tests/perf.mjs "<Ablauf>"` in beiden Ordnern).
- Gefunden und behoben: zugang-12 setzte `inert` auf die verdeckte Startseite – Chrome stylt dann die ganze Ansicht neu. iPhone Einstellungen auf 68 → 165 ms, zu 45 → 187 ms im ersten Bild. Jetzt erst ab der ersten Tab-Taste (`viewInert`, nav.js): wieder 64 / 45 ms (v140: 68–108 / 45–65 ms). Test: `t-zugang.mjs` „ohne Tastatur kein inert“.
- Sonst gegen v140 im Rauschen (±30 %, Wiederholung): Eintrag öffnen/schließen iPhone 228 / 183 ms (v140 227 / 186), Jahresübersicht Mac Tab Jahr 371–378 ms (v140 369–412), iPhone Jahr zu 418 ms (v140 441).
- Gegenüber „NACHHER (P)“ vom 30.11. deutlich langsamer: iPhone Jahr zu (1. Bild ≈ 0,4–0,8 s statt 0,19 s) und Eintrag öffnen (Stil nach dem ersten Bild). Beides ist schon in v140 so – Ursache sind die abgenommenen Abläufe B5 (Welle) und B4 (Folge), nicht die Änderungen von heute; die Bewegung selbst läuft im Kompositor (strom.mjs 59/59).

| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | CPU Hauptfaden ms, Median (1. Bild / ganzer Ablauf) |
|---|---|---|---|---|---|---|---|---|
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 48 | 16,8 | 0 | 0 / 4,1 | 8,4 (0 / 0,1 / 0) | 3,5 / 65,5 |
| Leerlauf (Vergleich, nichts passiert) | Mac | ruhig | 0 / 48 | 16,8 | 0 | 0 / 2,8 | 3,3 (0 / 0,6 / 0) | 2 / 55 |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 0 / 8 | 12,2 (0,1 / 0 / 0) | 1 / 36,2 |
| Leerlauf (Vergleich, nichts passiert) | iPhone | ruhig | 0 / 0 | 16,8 | 0 | 0 / 5 | 15,1 (0 / 0 / 0) | 0,2 / 30,9 |
| Eintrag öffnen / schließen | iPhone | öffnen | 4 / 134 | 16,8 | 0 | 2 / 35,2 | 207,4 (171,2 / 58,7 / 62,2) | 33,6 / 718,1 |
| Eintrag öffnen / schließen | iPhone | schließen | 3 / 40 | 16,8 | 0 | 2 / 21,3 | 77,7 (51,1 / 24,9 / 9,9) | 23 / 338,4 |
| Eintrag öffnen / schließen | Mac | Klick in Liste | 22 / 75 | 33,4 | 3 | 3 / 35,3 | 50,2 (27,9 / 8,1 / 4,3) | 14,5 / 402,6 |
| Eintrag öffnen / schließen | Mac | Klick zurück | 22 / 75 | 50 | 2 | 3 / 47,6 | 32,5 (16,1 / 7,3 / 4,1) | 12,4 / 475,6 |
| Eintrag wechseln (Fläche, Ring, Zählwerk) | Mac | älter (Karte) | 4 / 66 | 16,8 | 0 | 2 / 17,9 | 30,6 (16 / 6,5 / 3,1) | 11,5 / 262,9 |
| Eintrag wechseln (Fläche, Ring, Zählwerk) | Mac | neuer (Karte) | 4 / 67 | 16,8 | 0 | 0 / 13,1 | 27,8 (15,8 / 5,9 / 3,3) | 10,6 / 226,3 |
| Monat ausfahren / einfahren | iPhone | ausfahren | 3 / 35 | 49,9 | 2 | 4 / 54,2 | 68 (43 / 24,6 / 5,3) | 21,9 / 433,5 |
| Monat ausfahren / einfahren | iPhone | einfahren | 4 / 37 | 66,6 | 2 | 3 / 72,8 | 38,4 (8,6 / 8,3 / 2,3) | 21,3 / 444,9 |
| Kalender ein / aus (Titel) | Mac | einfahren | 3 / 45 | 16,8 | 0 | 0 / 15,7 | 46,8 (25,6 / 15,3 / 3,1) | 17,5 / 198,6 |
| Kalender ein / aus (Titel) | Mac | ausfahren | 3 / 45 | 16,8 | 0 | 2 / 24,3 | 40,5 (27,1 / 8,6 / 7,1) | 11 / 222,5 |
| Monat wechseln | iPhone | vor | 16 / 51 | 133,4 | 5 | 13 / 114,4 | 72,4 (29,1 / 26,2 / 10,8) | 38,1 / 671 |
| Monat wechseln | iPhone | zurück | 16 / 59 | 83,4 | 3 | 10 / 83,1 | 64,3 (23,9 / 19,1 / 12,8) | 32,5 / 722,7 |
| Monat wechseln | Mac | zurück | 13 / 56 | 33,3 | 1 | 5 / 21,3 | 87,9 (51,5 / 20 / 17,2) | 33,6 / 461,8 |
| Monat wechseln | Mac | vor | 12 / 57 | 16,8 | 0 | 2 / 25,1 | 79,2 (46,7 / 18,6 / 16,4) | 31,3 / 461,7 |
| Jahresübersicht auf / zu | iPhone | auf | 28 / 55 | 116,8 | 22 | 40 / 113,6 | 259,9 (213,5 / 155,5 / 25,1) | 44,1 / 1286,1 |
| Jahresübersicht auf / zu | iPhone | zu | 11 / 31 | 250 | 16 | 24 / 251,4 | 402,5 (361,1 / 324,3 / 22,5) | 51,2 / 1228,7 |
| Jahresübersicht auf / zu | Mac | Tab Jahr | 14 / 66 | 33,4 | 3 | 12 / 149,2 | 377,5 (324,5 / 247,3 / 57) | 51,4 / 763,4 |
| Jahresübersicht auf / zu | Mac | Tab Monat | 6 / 64 | 66,6 | 3 | 7 / 72,7 | 283,4 (217,1 / 130,4 / 51,5) | 55 / 487,4 |
| Jahr Monate ⇄ Übersicht | iPhone | Übersicht | 1 / 12 | 133,4 | 12 | 14 / 142 | 276,7 (28,7 / 51,1 / 30,4) | 205,2 / 900,8 |
| Jahr Monate ⇄ Übersicht | iPhone | Monate | 1 / 8 | 183,3 | 8 | 11 / 150,1 | 373,1 (18,9 / 91,5 / 44,8) | 264,8 / 969,6 |
| Jahr Monate ⇄ Übersicht | Mac | Übersicht | 1 / 11 | 166,6 | 9 | 12 / 163,7 | 241,9 (21,3 / 42,4 / 27,7) | 215,2 / 951,9 |
| Jahr Monate ⇄ Übersicht | Mac | Monate | 0 / 12 | 233,3 | 11 | 12 / 204,3 | 215,8 (15,9 / 40,1 / 5,6) | 172,3 / 923,5 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Übersicht | 2 / 13 | 133,4 | 13 | 14 / 229,8 | 175,6 (21 / 42,1 / 0) | 138,3 / 970,8 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | iPhone | Monate | 1 / 10 | 133,4 | 10 | 12 / 245,8 | 156,5 (16,2 / 29,8 / 3,4) | 124,3 / 978,9 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Übersicht | 1 / 10 | 133,3 | 8 | 10 / 130,9 | 221,8 (22,8 / 56,4 / 0) | 150,2 / 848,6 |
| Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf) | Mac | Monate | 0 / 13 | 200 | 11 | 13 / 196,6 | 205,4 (24,9 / 43,5 / 7) | 170 / 855,2 |
| Jahr blättern (Monate) | iPhone | zurück | 9 / 43 | 116,6 | 9 | 28 / 151,6 | 124,2 (31,1 / 11 / 13,8) | 84,9 / 939,6 |
| Jahr blättern (Monate) | iPhone | vor | 10 / 40 | 116,7 | 10 | 28 / 145,9 | 118,2 (31,6 / 14,5 / 13,8) | 86,1 / 931,8 |
| Jahr blättern (Übersicht) | iPhone | zurück | 8 / 23 | 133,4 | 19 | 21 / 197,7 | 171,9 (40 / 19,4 / 22,7) | 116,5 / 980 |
| Jahr blättern (Übersicht) | iPhone | vor | 8 / 25 | 116,6 | 17 | 22 / 139,3 | 164,1 (37,7 / 17,8 / 22,9) | 110,4 / 944,2 |
| Jahr blättern (Monate) | Mac | zurück | 11 / 52 | 133,3 | 7 | 18 / 124,2 | 138,9 (55,6 / 16,4 / 16,6) | 80,4 / 951,4 |
| Jahr blättern (Monate) | Mac | vor | 11 / 47 | 133,2 | 7 | 22 / 147,4 | 142,8 (44,5 / 12,2 / 16,7) | 82,7 / 911 |
| Jahr blättern (Übersicht) | Mac | zurück | 11 / 30 | 133,4 | 17 | 23 / 223,5 | 175,2 (72,5 / 17 / 33,1) | 109,3 / 1005,4 |
| Jahr blättern (Übersicht) | Mac | vor | 10 / 31 | 116,8 | 15 | 24 / 156,2 | 199,9 (77,4 / 34,3 / 31) | 117,5 / 980,6 |
| Suche auf / zu | iPhone | auf | 7 / 45 | 16,8 | 0 | 6 / 22 | 56,9 (40,1 / 18,5 / 12,6) | 12,6 / 399,6 |
| Suche auf / zu | iPhone | zu | 3 / 36 | 16,8 | 0 | 5 / 26,4 | 43,2 (31,2 / 10,1 / 7,4) | 11,3 / 300,2 |
| Suche auf / zu | Mac | auf | 1 / 37 | 16,8 | 0 | 0 / 10,4 | 23,6 (13,6 / 7,2 / 1,4) | 7,2 / 221,1 |
| Suche auf / zu | Mac | zu | 2 / 34 | 16,8 | 0 | 0 / 10,8 | 31,8 (22,5 / 7,2 / 5,2) | 8,4 / 188,4 |
| Einstellungen auf / zu | iPhone | auf | 3 / 35 | 33,4 | 1 | 1 / 19,7 | 53,3 (25,5 / 9,6 / 8,4) | 24 / 158 |
| Einstellungen auf / zu | iPhone | zu | 0 / 34 | 16,8 | 0 | 0 / 12 | 71,7 (18,5 / 11,7 / 2,5) | 30,3 / 146,7 |
| Liste scrollen (Titel + Jahreslinie gekoppelt) | iPhone | runter | 35 / 77 | 50,1 | 6 | 17 / 40,3 | 18,1 (1,2 / 0 / 0) | 2,6 / 510,4 |
| Liste scrollen (Titel + Jahreslinie gekoppelt) | iPhone | hoch | 19 / 99 | 16,8 | 0 | 8 / 24,2 | 17,4 (1,4 / 0 / 0) | 2,2 / 483,8 |
| Gedrückt halten (Vorschau) | iPhone | halten | 5 / 9 | 66,7 | 2 | 2 / 55,5 | 14,5 (3,3 / 0 / 0) | 0,9 / 111,3 |
| Gedrückt halten (Vorschau) | iPhone | schließen | 1 / 3 | 16,8 | 0 | 0 / 8,8 | 23,6 (7,4 / 1,9 / 1,4) | 9,4 / 64 |
| Löschen-Wischen | iPhone | auf | 0 / 51 | 16,8 | 0 | 1 / 17,3 | 12,9 (4,9 / 0 / 0) | 2,4 / 258,4 |
| Löschen-Wischen | iPhone | zu | 0 / 34 | 16,8 | 0 | 0 / 13,6 | 22,7 (1,8 / 5,2 / 0) | 11,1 / 118,3 |
| Einstellungen auf / zu | Mac | auf | 8 / 63 | 33,4 | 5 | 6 / 21,4 | 43 (9 / 11,5 / 8,4) | 23,5 / 310 |
| Einstellungen auf / zu | Mac | zu | 3 / 89 | 16,8 | 0 | 1 / 17,2 | 35 (2,2 / 11,9 / 2,5) | 22,2 / 320 |
