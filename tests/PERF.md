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
