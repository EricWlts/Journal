# Animationen – Durchsicht (Stand F, Teil 1)

Zeitgeber (styles.css :root): --t1 .16 s, --t2 .28 s, --t3 .55 s, --t4 .82 s. In styles.css stehen Dauern nur als var(--t1…--t4) (t-anim.mjs lehnt Literale ab). Ausnahmen: Licht 2,4 s (--head/--yc/--hg, background-color), Mac-Schreibmodus (.a4*) 1,1–2,2 s einschließlich zweier Rückwege, Ladekreisel (Dauerschleife):
- `#entry.view` (Mac) `box-shadow 1,2 s`: Rückweg des tiefen Schreibmodus-Schattens (gehört zum .a4, das Blatt wird in 1,9 s hineingeschoben).
- `.app::before` `opacity 1,3 s`: dunkler Verlauf hinter dem Schreibmodus (Ein-/Ausblenden gehört zum .a4).
Budget Ende-zu-Ende (Verzögerungen und Zeitgeber eingerechnet, tests/t-anim.mjs): Eintrag öffnen (iPhone Karte → Blatt) Fläche ≤ 0,82 s, Folge (Strich, Datum, Anrede, Zeilen) ≤ 3,1 s; schließen ≤ 0,62 s (seit B4, vorher 0,55 s); Jahresübersicht auf/zu ≤ 1,4 s (seit B5, vorher 0,82 s: Erics Tempo, Öffnen bis die letzte Monatsspalte steht ≈ 1,36 s, Schließen ≈ 1,11 s – die Zeiten werden bewusst nicht gekürzt).
Bewertung: ok = schon transform/opacity und im System; umgestellt = in dieser Runde geändert; stehen = begründet belassen.
Zeilen gelten für styles.css (css) bzw. js/ (js); gleichartige Zeilen sind zusammengefasst. Automatisch geprüft von tests/t-anim.mjs.

| Datei:Zeile | Selektor / Funktion | Auslöser | Dauer | Eigenschaften | Bewertung |
|---|---|---|---|---|---|
| css:31-42, 238-241 | .view / .view.is-off (iPhone) | Ansicht öffnen/schließen | t3 | transform, visibility | ok (Dauer .44 → t3, visibility-Verzögerung angepasst) |
| css:34-36, 1092-1094 | .view::after (Dunkelebene) | Blatt über Ansicht | t3 | opacity | ok |
| css:768-772 | .view / .is-off / .is-under (Mac) | Ansichtswechsel | t3 / t2 | transform, opacity | umgestellt (.7 → t3, Opacity .42 → t2) |
| css:779-791 | #settings .page > * (Mac, Einstellungen auf/zu), #entry.returning/.retin | Einstellungen öffnen, schließen, Rückkehr | t2 + t3, Staffel ≤ .31 s | opacity, transform | umgestellt: @keyframes rise/sink → Transitions, jederzeit umkehrbar; js/nav.js back() setzt .returning → .retin |
| css:1215-1217, P | #settings(.is-off/.is-top) (iPhone, wächst aus Regler) | Einstellungen | .28 / t3 | transform, opacity | umgestellt (P): border-radius animiert nicht mehr – 40px fest, wächst skaliert mit (wie ein iOS-App-Fenster), wird erst am Ende 0 (bildschirmgroß, von den Displayecken verdeckt); Startseite darunter ebenso (14px sofort, 0 erst am Ende) |
| css:52-53, 802-804 | .setbtn .kn (Regler-Knöpfe) | Einstellungen offen | t3 | transform | umgestellt: waren SVG-circle (SVG-Transformation = Layout je Bild), jetzt HTML-Elemente auf dem Kompositor |
| css:96-98 | .yline .ym | Monatswechsel / Scroll-Kopplung | t4 (vorgegeben), t2 | transform, opacity | ok; will-change nur bei .ymL |
| css:103-104, 180-182 | .weekwrap (Höhe Woche/Monat/Jahr) | Monat/Jahr | t3 | height | stehen: Monat ⇄ Woche läuft schon per --p/transform (Höhe sofort, Liste per --pt). Nur Monat ⇄ Jahr animiert die Höhe (t3): die dunkle Fläche (Verlauf --hg, Korn, Ecken ::after) hängt am Kopfblock selbst; sofortige Höhe + transform der Liste würde die dunkle Fläche aufspringen lassen statt wachsen (Optikverlust), eine eigene .wkext-Ebene fürs Jahr bräuchte Verlauf/Korn/Ecken doppelt |
| css:112 | #home.ylock > .herorest, .list | Jahr betreten/verlassen | .9 → t3 | transform | umgestellt (Dauer); seit B5 Vorhang 0,875 s per WAAPI (wkGrowRun), siehe B5 |
| css:130-131 | .zmo / .zmo.zhide | Jahr: Monat zoomt an seinen Platz | .9 → t3; Opacity t2/t1 mit Verzögerung t2/t3 | transform, opacity | umgestellt (Dauer; Ende ≤ t4); seit B5 nur noch Mac (sideZoom), iPhone ohne Zoom |
| css:144-170, js/calendar.js yearLayout | .ylay .yz i/b (365 Punkte + Ziffern) | Jahr betreten, Monate ⇄ Übersicht | t3 --sheet, Staffel --sdl 22 ms je Monat + 2 ms je Tag (Ende 854 ms wie vorher); Ziffer/Punkt-Deckkraft t3 --ease ab Klick | WAAPI transform/opacity (vorher CSS translate/scale + color/background/box-shadow je Tag) | umgestellt 30.11.2026: nur Kompositor, nur sichtbare Ebene, gleiche Endzeit für alle, Umkehr per reverse |
| css:140-150 | .ylay .yz i (Punkte) | dito | t3 | war width/height/font-size → scale, color transparent; Ringbreite per 1/--k | umgestellt |
| css:152-156 | .ylay .yl (Monatsnamen) | dito | t3 | war left/top → translate | umgestellt |
| css:157-158 | .ylay .yh (Trefferflächen) | dito | – | war left/top/width/height | umgestellt: springt, unsichtbar |
| css:132-134 | .ylay.pre | Sichtbarkeit nach Verlassen | t4 Verzögerung (war 1 s) | visibility | ok |
| css:163-165, 178 | .ymk, .mwd | Jahr, Übersicht: Tageszahlen | t2 + Verzögerung t2 | opacity | ok (Dauer t3 → t2, damit Verzögerung + Dauer ≤ t4) |
| css:186-200 | .yseg (Wörter + Punkt .ydot, seit B5; .ysk entfernt) | Monate/Übersicht-Schalter | Mac: Einblenden t2 + Verzögerung t2; Punkt 0,688 s --sheet; Wortfarbe 0,35 s | opacity, transform; color (Farbe, bewegt nichts) | B5: siehe unten |
| css:120-124 | .wkmini, .yrmini | Heute-Kapsel | t1-t3 | opacity, transform | ok |
| css:186-189 | .wkpill, #home .list/.fadebot | Jahr, Licht | t2/t3, 2,4 s | opacity, background-color | ok |
| css:200-205, 400-412 | .dot, .dot::before (Auswahl-Ring, Heute-Punkt) | Tag wählen | t1-t3 | transform, opacity | ok; statisches will-change entfernt |
| css:219, 229-235 | .calbtn, .floatbtn | Tippen, Tastatur | t1/t2 | transform, opacity, war bottom → translate | umgestellt (Tastaturabstand) |
| css:Ende | .headplus(.on) | Plus im Kopf ein/aus | t2 | opacity, transform | ok |
| css:264-267 | glowin (Suchlicht) | Suche | t4 | box-shadow, klein | stehen: einmalig, nur Punkte (≤ 14 px), @keyframes mit Verzögerung |
| css:278-281 | chipin, .qchip | Suchvorschläge erscheinen | t3 | opacity, transform, filter(3px) | stehen: kleine Chips (≈ 80×28 px, höchstens 6), einmaliges Einblenden; ohne Unschärfe wirken sie hart eingeschoben |
| css:222-223, 574, 626 | softin (.soft-in, #otd.swap, .dsearch stuck) | Inhalt neu | t3/t2 | opacity, transform | stehen: Inhaltswechsel, kein Zustand |
| css:261-262, 617-630, 823-826 | .dsearch (Suchfeld wächst aus Lupe) | Suche auf/zu | t3 | war width → clip-path (paint) + opacity, border-bottom-color | umgestellt; unterbrechbar (Klasse .searching). stehen (clip-path, border-bottom-color): das Feld wächst als Rechteck aus der Lupe, die Kante lässt sich mit transform nur als skaliertes Rechteck zeichnen (Text würde mitgestreckt); border-bottom-color ist eine 1-px-Linie |
| css:626-628 | .stickysearch svg | Lupe ⇄ X | t2/t3 | opacity, transform | ok |
| css:293-311 | .rail, .rail-t, .scrub | Scroll-Leiste | t1-t3 | opacity; .rail-t width/right (4 px) | stehen: winzig |
| css:316-321 | [data-tip]::after (Hinweise) | Hover | t3/t4, Verzögerung .9 s | opacity, transform, filter blur(2px) | stehen: winziges Element, nur Mac-Hover; Dauer angeglichen |
| css:75-77 | .todayline::before/::after | Wortwechsel | t3 | width | stehen: 1 px Haarlinie |
| css:350 | .segi | Reiter | t3 | transform, width | stehen: 1 px Linie |
| css:362-370 | .scp-h (Heute-Kapsel Mac) | Zeitraum wechseln | t3 | max-width 0→90, padding, opacity, blur(3px) auf Text | stehen: 34×90 px, rechtsbündig, nichts daneben verschiebt sich |
| css:379-381, 845 | .scview, .scfoot, .sidecal.snapping (Kalender ein-/ausfahren) | Trackpad, Monat/Woche | t3 | height, margin | stehen: Höhe folgt direkt dem Finger (kein Zeit-Übergang), nur Einrasten animiert; eigene Seitenleiste. js/ui.js listSync |
| css:388-417 | .sidecal .dot, :active | Tippen | t1/t3 | transform, box-shadow(klein) | ok |
| css:451-456, 485 | .row, Zeilen-Hover | Tippen | t2 | background-color | ok |
| css:490-497 | .row.snap > span / ::after | Löschen-Wischen einrasten | t3 | transform | umgestellt (P): ::after war width (Layout je Bild, in Safari nicht im Takt mit der Karte) → 96px-Feld rechts außerhalb + translate(--sx), Fläche dahinter per Schatten; „Löschen“ fährt mit der Kartenkante herein statt mittig im freien Streifen zu stehen; Ruhe 2D (keine Ebene je Karte), will-change nur in .swiping |
| css:497-508 | .confirm (Sheet/Dialog) | Löschen bestätigen | t3/t2 | transform, opacity | ok |
| css:647-652, 697-700 | .savedot, #toast | Speichern, Hinweis | t3/t4, t2 | opacity, transform; inkpop @keyframes | ok; inkpop einmalig, klein |
| css:720-728 | .ptr | Ziehen zum Aktualisieren | t2/t3, Kreisel Dauerschleife | transform, opacity | ok |
| css:703 | .entry.in-l/.in-r (inl/inr) | Eintrag wechseln (iPhone; Mac seit B3 nicht mehr) | t3 | transform, opacity | stehen: neuer Inhalt wird eingesetzt |
| css:792-794 | #entry.switching softrise | Eintrag wechseln | t3 | transform, opacity | stehen: Neuaufbau des Inhalts, Wiederanstoß gewollt |
| css:752-816 | .app.a4, .a4-out (Schreibmodus) | Klick ins Blatt (Mac) | 1,1–2,2 s | transform, opacity | stehen: automatisch, kein Handgriff (vorgegeben) |
| css:1018-1055 | .eimp .ig, .pbox, .irl, .emem | Tippen auf leerem Blatt, Impuls | t3 (Wörter t4) | max-height, margin, height, font-size | stehen: einmalig je Blatt, kleine Kästen; t4 → t3 |
| css:1025-1031 | .wq, .isrc, .irl | Impuls-Text wechselt | t2/t3/t4 | opacity, transform, filter(6px) | stehen: einzelne Wörter, automatisch |
| css:1068-1069 | .fsw (Schalter) | Einstellungen | t3 | transform, background-color | ok |
| css:1088-1152 | #entry.fx, #sf, .rep, #eDn, .enav::after, #eBody, #ePhotos, .dot-Spalte, #entryBtn (Karte → Blatt) | Eintrag öffnen/schließen | Bewegung t3; Inhalt: Verzögerung t1 + Dauer t2 (Ende .44 s); Schließen: Kartenkopie Verzögerung .24 + t2 (.52 s) | transform, opacity | B4 (v133): siehe Abschnitt B4 unten. Vorher: umgestellt (Ende ≤ .55 s; js/nav.js Zeitgeber 880/860/1400 → 560/560/1000-Netz); sfNoTr setzt per .nt0 auch die Kinder ohne Übergang zurück (vorher liefen unsichtbar Übergänge .16 + .28 s nach dem Schließen nach); will-change nur in .fx |
| css:1163-1200 | .lp-pv (Vorschau Gedrückt halten) | Halten, Schließen | t3 | war top/left/width/height → transform (translate+scale, Rundung elliptisch) | umgestellt; js/gestures.js cardState/put |
| css:1163-1165 | .lp-dim | dito | t3 | war backdrop-filter blur 14px → dunkle Ebene, opacity | umgestellt |
| css:1171-1173 | .lp-sh (neu) | dito | t3 | großer Schatten als eigene Ebene, opacity | umgestellt (war box-shadow-Übergang) |
| css:1189-1195, 1160 | .lp-menu, .row.lp-press | dito | t1-t3 | opacity, transform | ok |
| css:1216-1224 | prefers-reduced-motion | – | t1 | Überblendung | bleibt |
| js/core.js:99-102 | Ziffernrollen (WAAPI) | Zahlenwechsel | 550/280 | transform, opacity, filter(1.5px) | stehen (filter): einzelne Ziffern (≈ 20×30 px), 1,5 px Unschärfe nur im Flug, Zählwerk; ohne sie wirkt das Rollen hart |
| js/side.js:39-70, 74-79 | animTitle/wipe (Monatstitel Wischblende) | Woche/Jahr wechseln (Monat wechseln: rollTitle, siehe B1) | aus 160 ms, ein 480 ms (war 240/280 + 680/550) | maskPosition (Paint), transform, filter(1.5px) | stehen: ein Wort in 64 px Serif, Maske per mask-position ist die Wischkante (Laufrichtung wie die Tage-Welle), transform/opacity allein kann sie nicht zeichnen; Dauer gekürzt, damit Titel ≤ t4 endet. Titel-filter vorher fälschlich „ok“ |
| js/home.js:213-240 | yMonthShow/yMonthLink (Jahreslinie) | Monat wechseln, Scrollen | t4 / ohne Übergang | transform, opacity | ok: über eine Jahresgrenze Überblendung am alten/neuen Platz statt Quergleiten (.ymx Kopie, .ymj, --mo) |
| js/gestures.js:79-157, 365-371 | Wisch-Loslassen | Finger loslassen | geschwindigkeitsabhängig 160-420 ms; feste Werte .28 | transform | ok: Dauer folgt dem Finger |
| js/gestures.js:226-299 | Gedrückt halten | Halten | CSS | top/left/width/height nur Ruhelage, transform animiert | umgestellt |
| js/gestures.js:170-173 | Plus-Drehung, Ring | Klick (Mac) | 620/760 → 550/820 | transform, opacity | ok |
| js/save.js:186-393 | deskFade/switchEntry | Eintrag wechseln (Mac) | B3: 740 / 160 / 380 (siehe unten) | transform, opacity (+ Textfarbe der Karte) | umgestellt (B3, v132) |
| js/ui.js:329-358 | Monat ein/aus, Scroll-Tween (rAF) | Titel-Tipp | D = 550, startet am aktuellen --p | --p (transform) | ok, unterbrechbar; P: update() misst erst alles, schreibt dann (kein erzwungener Stil mitten im Bild), .mday nur bei offenem Monat 3D |
| js/ui.js:405-447 | listSync apply/calOpen | Mac Kalender | .55 | height | stehen (siehe css .scview) |
| js/calendar.js:112-146, js/side.js:236-271 | yrEnter/yrLeave/sideZoom, yrMove, sideMove | Jahr, Monat wechseln | Timer 1250 → 1100 → 840; Wellen 600 → 550, 220 → 280 | Klassen + WAAPI transform/opacity/filter(2px) | ok (Timer angepasst) |
| js/calendar.js:203-278, js/side.js:153-170 | yearWave (yrMove, sideYearMove) | Jahr blättern ‹ › / Wischen | aus 160 ms + Staffel 14 ms, ein 80 ms Vorlauf + 550 ms + Staffel 28 ms (wie vorher), alle Gruppen einer Ebene enden gleichzeitig | WAAPI transform/opacity je Gruppe (Monate: 12 `.ymg`, Übersicht: 60 `.ywb`) statt je Tag (730) | umgestellt 30.11.2026 (R): Nachbarjahr liegt fertig bereit (Mac Nachbarfeld, iPhone `.ynb`), alte Ebene ist selbst der Geist (kein Klon), Reihenfolge aus `yearGeo` statt getBoundingClientRect, Aufräumen/Nachbau erst nach der Welle. Vereinfachung: in „Monate“ zieht jeder Monat als Ganzes (Welle in Monatsspalten statt Tagesspalten) |
| js/home.js:100-157, 281-288, js/side.js:53-151, 189 | hmMove/flipTrack/Daumenkino | Monat/Woche wechseln | Daumenkino-Takte (Ausnahme), Wellen t3 | transform, opacity | ok; P: Geist + Titel starten im Tipp, der neue Monat wird erst im übernächsten Bild gebaut (nur das sichtbare Feld, Nachbarn nach 760 ms), Welle mit Verzögerung minus Bauzeit |
| js/home.js:118, js/side.js:202 | todaypulse Ring | Heute | 1100 → 820 | transform, opacity | ok |
| js/nav.js:264-287 | closeRow, closeConfirm, deleteEntry | Löschen | Timer 420/480 → 570; Zeile 280 | height, opacity (WAAPI) | stehen (height): Zeile verschwindet, Nachbarn rücken nach |
| js/nav.js:36-47 | back() Mac Einstellungen | Schließen | 300, Rückkehr .retin 800 | Klassen | umgestellt (s. o.) |

Stehen gelassen, kurz: Kopfblock-Höhe (iPhone), Mac-Seitenleiste-Höhe, Tagesimpuls, Zeilen-Löschen, Haarlinien/Winzlinge (.todayline, .segi, .rail-t), Heute-Kapsel (.scp-h), Inhalts-@keyframes (softin, chipin, inl/inr, softrise, inkpop), Mac-Schreibmodus.

Hinweis Messung: tests/perf.mjs / tests/PERF.md. Bewegungsgrößen --p, --pt, --dm sind per @property nicht vererbt (styles.css), sonst rechnet jeder Knoten darunter bei jedem Wert neu.

## P · Safari-Glätte (30.11.2026)
Gezielt für WebKit (iPhone): Safari legt für jedes `translate3d` eine eigene Ebene an und rechnet `border-radius`-, `width`- und Masken-Übergänge auf dem Hauptfaden.
- Ruhezustand ohne Ebenen-Flut: `.row > span` und `.mday` stehen 2D (`translate()`); 3D nur `.weekwrap.mopen .mpanel:nth-child(2) .mday` (Monat offen, kann sich 1:1 bewegen) bzw. `will-change` in `.row.swiping`.
- Keine Rundungs-Übergänge auf ganzen Ansichten (`.view`, `#settings`, Startseite unter Blatt/Einstellungen, Runterziehen der Einstellungen): sofort beim Zurücktreten, erst am Ende beim Zurückkommen.
- Löschen-Wischen ohne width-Übergang (siehe Tabelle).
- Erstes Bild leicht: Monat wechseln baut erst im übernächsten Bild (Geist läuft schon), gleicher Monat/Liste wird nicht neu gebaut (`S.hmHTML`, Kopf der Liste einzeln: `S.listBody`/`S.listHeadN`), `--hch` registriert ohne Vererbung (vorher ~1400 Knoten Stil je Monat mit anderer Zeilenzahl).
- Scrollen: Leiste (`rail`) einmal je Bild im rAF, Titel/Jahreslinie (`update`) erst messen, dann schreiben; `fitStuck` nur bei Änderung.
- Nach dem Schließen eines Eintrags setzt `hmFollow` den Zwischenstand ohne Titel (`S.titleHold`) – vorher wischte „November“ kurz über „Dezember“ zurück.

## S · Stromsparmodus (01.12.2026)
Safari drosselt im Energiesparmodus rAF und alle Animationen, die der Hauptfaden zeichnet, auf 30 Bilder/s (WebKit r213169, „Throttle CSS animations to 30fps in low power mode“; auf dem Mac ebenso). Flüssig bleibt nur, was Core Animation abspielt: transform, opacity, translate/scale/rotate, filter – als CSS-Übergang, CSS-Animation oder WAAPI. Prüfung: `node tests/strom.mjs`.
| Ablauf | vorher | jetzt |
|---|---|---|
| Monat aus/ein (iPhone, Titel-Tipp) | rAF-Tween von --p (34 JS-Bilder) | WAAPI je Verbraucher, vorgerechnet (ui.js `flyStart`), Bild für Bild = CSS-Formel (t-strom.mjs) |
| Titel wechselt (Woche/Monat/Jahr, iPhone + Mac) | WAAPI auf mask-position | Hülle mit fester Maske + gegenläufiger Inhalt, nur transform (side.js `wipe`), pixelgleich |
| Heute-Kapsel (Mac, iPhone) | clip-path inset(…) | translate der Kapsel + gegenläufig Fläche/Knöpfe bzw. Ring/Inhalt |
| Suchfeld aus der Lupe | clip-path inset(…) | translate des Felds + gegenläufig Eingabe/Linie |
| Jahr auf/zu (iPhone) | height des Kopfblocks | Höhe springt, dunkle Fläche wächst über `.wkgrow` (Klammer + gleitende Fläche), Kopfrest/Liste per FLIP (calendar.js `wkGrowRun`) |
| Mac-Kalenderkarte (Einrasten, Titel, Woche ⇄ Monat, Papierblatt) | height (`.sidecal.snapping`, `.scview`, `.tsheet` grid-rows) | Layout auf die kleinere Höhe, `#sidecal` schneidet und gleitet (Inhalt gegenläufig), Kartenboden `.cmext` gleitet aus einer Klammer, Liste per FLIP, `.lcover` unten (ui.js `morph`, `S.calMorph`) |
Farbwechsel (Karten-Auswahl, Pfeilfarbe, Löschen-Fläche) bewegen nichts und sehen mit 30 Bildern/s gleich aus – gemeldet, nicht gewertet.

## F · Fehlersuche Bild für Bild (01.12.2026, v127)
`node tests/glitch.mjs [Filter]` + `python3 tests/glitch.py`: Bildfolgen jedes Ablaufs (auch unterbrochen) auf Blitzer (A-B-A) und Sprünge prüfen. Regeln daraus:
- Abgehende Ansicht (Mac) blendet erst aus, wenn die neue darüber steht – sonst blinkt das gemeinsame Blatt.
- Was an einer Kante hängt (Zeile „x/y Tage“), fährt mit der Kante; nichts verschwindet im ersten Bild hinter einem schon geschrumpften Rahmen.
- Geister (Kopien) übernehmen die aktuelle Deckkraft/Lage des Originals – eine Kopie trägt keine Animation.
- Schnelle Wiederholungen: Phase merken (Aus-/Einblenden) und weiterlaufen bzw. umkehren, nicht neu von vorn.
- Rückmeldung (gewählte Karte, Ring) sofort im Klick, die schwere Arbeit danach.

## E · Eröffnung (01.12.2026, v128)
| Übergang | Gerät | Dauer | Eigenschaften | Bewertung |
|---|---|---|---|---|
| Sonne steigt, Begrüßung schreibt sich, Kupferlinie zieht | beide | ~3,3–3,5 s | transform, opacity, filter (Blur nur auf Text) | 9/10 – ruhig, ein Höhepunkt |
| Startseite gleitet von der Linie an ihren Platz (Linie = Jahreslinie) | beide | 1,1 s Mac / 1,4 s iPhone | `translate` (WAAPI) | 9/10 |
| Karten klappen gestaffelt auf | beide | 0,16 s Versatz | transform (rotateX), opacity | 9/10 |
| Blatt öffnet wie eine Seite | Mac | ~1 s | transform (rotateY, Scharnier links), opacity | 9/10 |
| Hintergrund dunkel → Bernstein → Papier | beide | 1,8–2,1 s | opacity eigener Ebenen | 9/10; Nacht ohne Bernstein |
Alles Web Animations auf dem Kompositor → im Energiesparmodus (Safari iPhone/Mac) und in Chrome gleich flüssig. Reduzierte Bewegung: ruhige Bühne, nach 1,4 s 0,45 s Überblendung.

## B1 · Monat wechseln als laufende Welle (02.12.2026, v130, Auftrag bewegung-1)
Erics abgenommene Prototyp-Werte (Grundwerte × 1,25) – bewusst außerhalb von --t1…--t4. Gilt für iPhone (offener Monat, `hmMove` mit `col=false`, auch nach dem Wischen und über `hmFollow`) und Mac (Reiter „Monat“, `sideMove` bei Monat → Monat: Pfeile, Heute-Kapsel, letzte Seite des Daumenkinos). Woche, Jahr, Monat ⇄ Jahr, Monat aus/ein unverändert.
| Teil | Ablauf | Dauer / Kurve | Eigenschaften | Bewertung |
|---|---|---|---|---|
| Tage (js/home.js hmMove, js/side.js sideMove) | Spalte für Spalte, i = 0…6 (weiter: Montag zuerst, zurück: Sonntag zuerst); alt: 0 → −d·10px + aus, Start i·45 ms; neu: d·14px → 0 + ein, Start 90 ms + i·45 ms | alt 0,20 s cubic-bezier(.4,0,1,1); neu 0,35 s --sheet; Ende ≈ 0,71 s (Bahn frei nach 720 ms) | WAAPI transform/opacity je `.dot` (Punkt und Ring reisen mit dem Tag) | 9/10: nie ein leeres Bild, 2–3 Spalten gleichzeitig im Übergang |
| Monatswort (js/side.js rollTitle/rollBox) | altes Wort 0 → −d·52 % + aus, neues d·52 % → 0 + ein, beide sofort mit der ersten Spalte | alt 0,35 s cubic-bezier(.4,0,.6,1); neu 0,69 s --sheet | WAAPI transform/opacity; Hülle = das Wort selbst (`.rl`, ruhender clip-path statt overflow, damit die Grundlinie bleibt) | 9/10 |
| Jahr | gleich: steht durch (kein Aus-/Einblenden); anders: nur geänderte Ziffern rollen (Fach `.rg`) wie das Wort; gleitet per translateX hinter das neue Wort (Breiten per offsetWidth vorher) | 0,69 s --sheet | transform/opacity | 9/10 |
| Zählzeile „x/y Tage“ ⇄ „nächsten Monat“ (styles.css `.mxf`) | an Ort und Stelle überblenden, alte Zählung blendet mit ihrem Wert aus (kein Sprung auf „0“) | 0,35 s --ease | opacity | ok (Ausnahme in t-anim begründet) |
Schnelles Blättern: Bahn bleibt per `trackBusy`/`queueShift` nacheinander; ein Rollen, das noch läuft, geht von seiner aktuellen Stelle weiter (hereinkommendes Wort geht ab seiner Lage hinaus, das Jahr gleitet ab seiner Lage weiter); andere Titel-Blenden schließen ein laufendes Rollen an seinem Ziel ab (`rollStop`). Reduzierte Bewegung: wie bisher (`slideTrack`, Titel ohne Weg).
Behoben dabei: der Geist des alten Monats (iPhone) zeigte nur die Wochenzeile – sein `--p` kam aus `--ps` (1), weil er nicht mehr das 2. Feld ist; jetzt übernimmt er das `--p` des Felds.
Prüfung: `tests/t-welle.mjs` (Spaltenversatz, Dauer/Kurve, Titel nie unter 30 % sichtbar, ≥ 10 Tage sichtbar je Bild, Jahr ohne Flackern, Ziffernzahl über die Jahresgrenze, keine Reste), `node tests/glitch.mjs "Monat wechseln"` (Ablauf „Titel mitten im Rollen umkehren“, Reste `.rl/.rn/.ro/.rg/.mxf`).

## B2 · Monat ausfahren als Vorhang (02.12.2026, v131, Auftrag bewegung-2)
iPhone, Titel-Tipp (`monthSnap` → `flyStart`) und genauso 1:1-Einklappen beim Scrollen (CSS über `--p`). Dauer/Kurve unverändert: 0,55 s `--sheet`, anteilig zur Reststrecke, unterbrechbar.
| Teil | Ablauf | Eigenschaften | Bewertung |
|---|---|---|---|
| Tage (`.mday`) | Der Monat ist EIN Block: alle Zeilen `translateY(−sr·48·p)` (sr = Zeile der Auswahl, `--sr` am Feld), Zeilen unter der Auswahl zusätzlich `−6px·p`; keine Skalierung, kein Deckkraft-Verlauf (in Bewegung 1 bzw. .28 für `.out`); genau bei p = 1 alle außer der gewählten Woche `opacity 0` (hartes Umschalten, WAAPI per `step-end` über 1/10000 des Wegs – die Kurve ist am Ende flach) | transform/opacity | 9/10: Reihen sind schon da, zwei Kanten geben sie frei |
| Obere Kante | feste Spur `.weektrack` mit `overflow-y:clip` (Oberkante = Oberkante der Tageszeilen unter der Wochentagszeile) | – | ok |
| Untere Kante | das Feld `.mpanel` ist die Hülle (`overflow-y:clip`, Höhe = eigene Zeilen): gleitet per `translate` um −`--mvh`·p mit der Unterkante der dunklen Fläche (= Oberkante Zählzeile/Liste, die per `--pt` wie bisher fährt), die Tage gleiten gegenläufig zurück (+`--mvh`·p) | translate/transform | ok – Kante wandert mit der Liste, auch wenn der Kopf weiter unten die Karten überlagert (dort ist keine Zählzeile, die decken könnte) |
Hülle nur bei offenem Monat außerhalb des Jahrs (`.weekwrap.mopen:not(.yrt)`), damit der Zoom Monat ⇄ Jahr und im Wochen-Leerlauf der Ring-Puls nicht beschnitten werden. Reduzierte Bewegung: wie bisher (`.mfade`).
Prüfung: `tests/t-vorhang.mjs` (p = 1: übrige Zeilen 0, gewählte Woche exakt auf der Wochenzeile für sr = 0, sr = 2, letzte Zeile eines 6-Zeilen-Monats; p ≈ 0,5 beim Aus- und Einfahren: 1 bzw. .28), `tests/t-strom.mjs` (Kompositor = CSS-Formel). `t-woche` „Tipp mitten in der Bewegung kehrt um“ misst jetzt die Zählzeile (untere Kante) statt des Tags mit dem weitesten Weg – der Block bewegt sich nicht mehr pro Zeile.
Hinweis glitch.py: beim Ablauf „Monat aus, mitten wieder ein“ meldet die Auswertung gelegentlich (≈ 1 von 10 Läufen, je nach Takt des Tipps) einen „Blitzer“ genau am Umkehrpunkt: Bild vor und nach der Umkehr liegen 1 px auseinander, das Umkehrbild 1 px weiter. Bahn gemessen identisch zu v130 (`run`/`stopP` unverändert); vorher verdeckte der Deckkraft-Verlauf der Zeilen dieses A-B-A.

## B3 · Eintrag wechseln am Mac in einem Zug (02.12.2026, v132, Auftrag bewegung-3)
Erics abgenommene Prototyp-Werte (Grundwerte × 1,35) – bewusst außerhalb von --t1…--t4. Gilt für Klick auf eine Karte, Klick auf einen Kalendertag, Pfeiltasten/Trackpad (`switchEntry`), ⌘N und Heute – überall, wo `deskFade` läuft. iPhone, Speichern, Vollbild, Suche, Papierkorb, B1, B2 unverändert. Leitgedanke: alles in einem Zug, was gleich bleibt, bleibt stehen, nichts doppelt gezeichnet. Rückmeldung im selben Bild wie der Klick (erst messen, dann schreiben).
| Teil | Ablauf | Dauer / Kurve | Eigenschaften | Bewertung |
|---|---|---|---|---|
| Dunkle Auswahl (Liste) | eine Fläche `.rplate` in `#list` gleitet von der alten zur neuen Karte; die Karten auf dem Weg geben ihre eigene Ebene auf (`.plv`), damit die Texte über der Fläche liegen; die neue Karte behält ihre Kartenfläche, bis die Fläche ankommt, am Ende übernimmt sie im selben Bild | 0,74 s --sheet | WAAPI transform | 9/10. Nur gleich hohe Karten, beide in der Liste, keine Folgekarte `.cont`, ≤ 40 Karten Abstand – sonst springt die Auswahl wie bisher |
| Kartentext | neue Karte wird hell ab 0,135 s, alte zurück | 0,38 s --ease / 0,16 s | color (Farbe, bewegt nichts) | ok (Ausnahme `.row.plt` in t-anim) |
| Ring (Kalender) | nur in derselben Reihe (Woche fast immer, Monat gleiche Zeile): der Ring der neuen Auswahl startet an der Stelle des alten (WAAPI auf `.dot::before`), der alte verschwindet im selben Bild (`.rgo`); Heute-Ring (Kupfer) nie bewegt; Tag in anderer Reihe/Woche, heute als Start oder Ziel, Jahr: wie bisher | 0,74 s --sheet | translateX | 9/10. Die Ziffer des gewählten Tags hat in der App keinen eigenen Farbwechsel (Tage mit Eintrag sind schon hell) – nichts ergänzt |
| Tageszahl `#eDn` | je Ziffer ein Fach (`.dg`); geänderte Stellen: alte Ziffer 0 → −d·100 %, neue d·100 % → 0, gleichzeitig, ohne Deckkraft; gleiche Stellen von links bleiben stehen; zusätzliche Stelle rollt herein/hinaus, linke Kante bleibt; Hülle mit ruhender Maske (16 %/84 %), reicht .2em über/unter die Zeile (Ziffern liegen ganz im deckenden Teil) | 0,74 s --sheet | WAAPI transform | 9/10 |
| Text des Blatts | alt aus (Fließtext je Zeile, Wochentag, Monat, Jahr, Uhrzeit, Impuls, Fotos), Tausch nach 160 ms, neu ein ab 0,15 s (ab 3. Zeile und Fotos 0,20 s); gleiche Anrede/erste Zeile, gleicher Wochentag/Monat/Jahr/Uhrzeit: weder aus noch ein; Blatt und Randlinie stehen; kein 6-px-Setzen mehr | 0,16 s ease-in / 0,38 s --ease | WAAPI opacity | 9/10 |
Schnell hintereinander: Fläche und Ring laufen von ihrer aktuellen Lage weiter (je ein Bild Stillstand beim Umsteuern); Text, der schon ausblendet, blendet weiter aus, der Tausch kommt mit dem neuesten Ziel; zurück zum noch offenen Eintrag während der Ausblende blendet die Teile von ihrer Deckkraft wieder ein. Zählwerk: die neue Ziffer startet mindestens eine Fachhöhe hinter der Ziffer, die vor ihr hinausrollt (gleicher Weg, gleiche Kurve → konstanter Abstand); kehrt die Richtung um, rollt dieselbe Ziffer an derselben Stelle zurück (A → B → A), andere Kopien auf der Ankunftsseite verschwinden (fast draußen). Pfeiltasten rechnen vom Ziel des laufenden Wechsels weiter. Reduzierte Bewegung: wie bisher (0,16 s Überblenden des Blatts, Auswahl springt, kein Zählwerk).
Stromsparmodus: alles Kompositor (strom.mjs „Eintrag wechseln (Fläche, Ring, Zählwerk)“ ohne JS-Bilder/Hauptfaden-Bewegung). Hinweis: mit Pfeiltaste scrollt die Liste (bestehendes `scrollListTo`, natives Smooth-Scroll) – die eigene Scrollleiste `.rail-t` folgt dabei per JS (wie beim Scrollen mit dem Finger).
Prüfung: `tests/t-wechsel.mjs` (Fläche nur transform, 740 ms --sheet; gleiche Anrede ohne Animation/Deckkraftänderung in jedem Bild; Blatt nie ausgeblendet, Tageszahl in jedem Bild; Ziffern überdecken sich nie, gleiche Zehnerstelle steht; Ring translateX auf ::before, Heute-Ring ohne Animation; schnelles Durchklicken + Pfeiltaste ohne Reste; reduzierte Bewegung), `node tests/glitch.mjs "Mac Eintrag"` + `python3 tests/glitch.py`. Hinweis glitch.py: im Ablauf „Mac Eintrag schnell durchklicken und zurück“ meldet die Auswertung gelegentlich „Blitzer“ – nachgemessen sind es vertauschte Bilder des Screencasts (Bild n+1 zeigt die Fläche dort, wo sie in Bild n−1 war, Bild n dort, wo sie in n+2 ist; in der Seite läuft sie Bild für Bild gleichmäßig).

## B4 · Blatt öffnen, filmisch (iPhone, 02.12.2026, v133, Auftrag bewegung-4)
Erics abgenommene Prototyp-Abfolge: erst das Blatt mit Zahl und Kürzel, dann der Strich mit Tag und Datum, dann die Anrede, dann der Text Zeile für Zeile. Kurven wie die Eröffnung: `--se` cubic-bezier(.4,0,.15,1), `--pen` cubic-bezier(.65,0,.35,1) (styles.css :root). Dauern 0,82 s (= --t4), 0,62 s (Schließen), 0,9 s (Strich, Anrede, Zeilen) – bewusst außerhalb des Systems (Ausnahme in t-anim). Gilt für Karte → Blatt (`sfOpen`), Heute-Karte (neues Blatt) und den Rückfall von unten (Plus, Kalendertag; Hereingleiten unverändert t3 --sheet, Kopf und Inhalt in derselben Folge ohne reisende Zahl/Kürzel). Mac unverändert.
| Teil | Ablauf (ab dem Tipp) | Dauer / Kurve | Eigenschaften | Bewertung |
|---|---|---|---|---|
| Fläche `#sf`, `#entry`, Ansicht darunter, Abdunkeln | 0 → 0,82 s | 0,82 s --se (vorher t3 --sheet) | transform, opacity (CSS unter .fx) | 9/10 – ruhiger Anlauf, langes Ausgleiten |
| Tageszahl `#eDn` + Kürzel des Wochentags („DI“, Kopie `.sqo .k`) | reisen von der Karte an ihren Platz (`--ntf`/`--wtf` aus `sfGeo`), will-change nur unter .fx | 0,82 s --se | transform | 9/10. Ohne Kürzel auf der Karte (Heute-Karte, Folgekarte desselben Tages) blendet es mit dem Strich ein |
| Kartenkopie `.rep` | blendet aus, unskaliert | 0,14 s linear | opacity | ok |
| Strich `.enav::after` | zeichnet sich von links, Start 0,34 s | 0,9 s --pen | WAAPI transform scaleX auf ::after | 9/10 |
| Tag und Datum (Rest des Wochentags, `#eDtm`) | Kopie `.sqo` über dem durchsichtigen Original (Original bleibt für Screenreader ein Stück), je Buchstabe ein Span; Einblenden 0,06 s vor der Strichspitze (Bisektion der --pen-Kurve, `sqTip`); Buchstaben stehen still | 0,3 s --ease | WAAPI opacity | 9/10 – keine Maske, kein Verschieben |
| Anrede (erste Zeile) | als ganze Zeile ab 0,92 s | 0,9 s --pen | WAAPI opacity eines Papierstreifens | 9/10 |
| Text | je sichtbare Zeile ein Papierstreifen (`.sqc > i`, `var(--sheetbg)`), Start 1,15 s + Zeile·0,075 s, ab der 15. gemeinsam; der Rest unter dem Bild ein Streifen; Text selbst unberührt und scharf (kein translateY mehr), bis zur Landung (0,88 s) ganz verborgen | 0,9 s --pen | WAAPI opacity | 9/10 |
| Fotos | nach der letzten Zeile | 0,9 s --pen | opacity | ok |
| Knöpfe (`#entryBtn`, `.eact`) | ab 0,9 s (Zurück-Knopf nicht, wenn die Tastatur schon steht) | 0,28 s --ease (+ scale .86 → 1, 0,55 s --sheet) | opacity, transform | ok |
| Neues leeres Blatt | Schritte 1–2 wie oben, `#eBody` (Begrüßung/Platzhalter) und Tagesimpuls als Ganzes ab 0,92 s | 0,9 s --pen | opacity | ok |
| Schließen | Fläche, Blatt, Zahl, Kürzel zurück zur Karte; Inhalt und Buchstaben aus; Strich zieht sich zurück; Kartenkopie ab 0,24 s | 0,62 s --se / 0,16 s / 0,28 s --ease | transform, opacity | 9/10 |
Zusammenspiel: Die Folge (js/nav.js `sqStart`, Zustand `SQ`) läuft als Web Animations unabhängig von .fx (sfEnd räumt nach 0,82 s ab, die Folge endet nach ≈ 3,1 s und räumt selbst ab, `sqFinish`). Tippen/Wischen/Mausrad/Taste/Eingabe im Blatt (nicht auf Knöpfen) zeigt den Rest in 0,16 s (`sqReveal`, frühestens nach der Landung). Zurück/Runterziehen: jeder Wert wird an seiner Stelle festgehalten (`sqStop`, inline opacity bzw. `--sqs` für den Strich), das Schließen übernimmt per CSS von dort (`sqRelease`); Umkehr mitten im Schließen (`sqReopen`) blendet den Inhalt wieder ein. Zeitgeber: sfSettle 840 ms (Netz 1300 ms, wird jetzt ersetzt statt doppelt zu laufen – vorher beendete das alte Netz ein Runterziehen kurz nach dem Öffnen), sfEnd beim Schließen 640 ms (Netz 1000 ms), Rückfedern nach dem Ziehen 840 ms; `.app.sfc` = Schließen (0,62 s für die Ansicht darunter), sfEnd nimmt `sfx/card` selbst ab, wenn kein Eintrag mehr oben liegt.
Stromsparmodus: alles Kompositor (strom.mjs „Eintrag öffnen / schließen“ iPhone ohne JS-Bilder/Hauptfaden-Bewegung). Reduzierte Bewegung: wie bisher (keine Folge).
Prüfung: `tests/t-blatt.mjs` (Werte und Reihenfolge, Kürzel startet auf der Karte, Text bewegt sich nie, Tippen bei 1,3 s, Zurück bei 1,0 s, neues Blatt, Rückfall, keine Reste), `t-anim` (Budget), `node tests/glitch.mjs "Eintrag öffnen"` (drei neue Abläufe: Zurück bei 1,0 s, Tippen bei 1,3 s, Umkehr im Schließen; Reste `.sqo`, `.sqc`, `sqt`, `sqk`, `sfc`).
Bekannt, nicht aus B4: nach dem Schließen setzt renderHome in manchen Listen einen Monats-Kicker neu, die Karte rückt dann nach der Landung um ~20 px (schon in v132 so).

## B5 · Jahr öffnen und schließen als Welle (02.12.2026, v134, Auftrag bewegung-5, iPhone) + Schalter „Monate | Übersicht“ (iPhone und Mac)
Erics abgenommene Prototyp-Werte (C1 · Welle, Tempo 1,25×, Schalter „A · Strich“) – bewusst außerhalb von --t1…--t4 (Ausnahme in t-anim begründet, Budget Jahr auf/zu ≤ 1,4 s). `gc` = globale Tagesspalte 0 … 20 (Monatsspalte × 7 + Wochentag), `c` = Spalte der Woche 0 … 6. Kein Zoom des Monats mehr (`.zmo` nur noch Mac), keine halb durchsichtige Liste (Liste im Jahr deckend, nur inaktiv).
| Teil | Ablauf | Dauer / Kurve | Eigenschaften | Bewertung |
|---|---|---|---|---|
| Woche (Tage `.mday > .dot` mit Ring/Punkt, Kürzel `#mwd > .wdk`) | Öffnen: geht nach links, Verzögerung c·30 ms; Schließen: kommt von links zurück, Verzögerung 150 ms + (6 − c)·45 ms (entsteht im übernächsten Bild nach dem Tipp, `--yd1` = verstrichene Zeit) | aus 0,2 s cubic-bezier(.4,0,1,1), −10 px; zurück transform 0,688 s --sheet / Deckkraft 0,35 s --ease | CSS-Übergänge transform/opacity (Klassen `#home.ywk`, Rückweg unter `.ylock:not(.ywk)`) | 9/10 |
| Monate (Gruppen je Tagesspalte `.ycol`, 84; Übersicht: Siebenerblöcke `.ywb`, gc aus der Lage; Monatsnamen `.yl` mit der ersten Spalte ihres Monats) | Öffnen: von rechts herein, 175 ms + gc·25 ms (Übergänge entstehen im übernächsten Bild, `--yd0` = verstrichene Zeit, Zeitplan ab dem Tipp gleich); Schließen: von rechts nach links hinaus, (20 − gc)·10 ms | herein translate 12 px → 0 0,688 s --sheet, Deckkraft 0,35 s --ease; hinaus 0,2 s cubic-bezier(.4,0,1,1) | CSS-Übergänge `translate`/opacity über `.ylay.pre` | 9/10: Dezember ist ein Monat wie jeder andere, Heute-Ring/Eintragskreise von Anfang an fertig |
| Vorhang (Zählzeile `.herorest`, „An diesem Tag“ `.otdy`, Liste) | Höhe des Kopfblocks springt einmal, Vorhang gleitet per FLIP von der sichtbaren Lage (wkGrowRun); liegt dabei über dem Kopfblock (`#home.ylock > … {z-index:6}`), die Monate werden von seiner Oberkante freigegeben; die dunkle Fläche (`.wkgrow`) liegt genau unter seiner Oberkante (beim Öffnen verdeckt, beim Schließen ist sie „schon da“); die Liste rückt um die Höhe von „An diesem Tag“ weiter | 0,875 s --sheet | WAAPI transform | 9/10. „An diesem Tag“: Papier bleibt deckend (auch beim Schließen, bis die Liste darüber liegt), nur der Text blendet: ein 0,688 s --ease ab 0,525 s, aus 0,2 s. Außerhalb des Jahrs ist es gebaut, unsichtbar und ohne Platz (absolut unter der Zählzeile) – nur so kann es per Übergang einblenden |
| Titel | „Dezember“ rollt nach oben hinaus, „Das Jahr“ von unten herein, Jahr steht durch und gleitet (`rollTitle` aus B1); zurück umgekehrt | wie B1 (0,35 / 0,69 s) | WAAPI | 9/10 |
| Zahl „x/y“ (`cntRoll`) | rollt als Ganzes wie das Monatswort („2/3“ → „38/336“), „Tage“ rollt nicht, gleitet nur an den Platz hinter der neuen Zahl | hinaus 0,35 s cubic-bezier(.4,0,.6,1) / Deckkraft 0,2 s; herein 0,688 s --sheet / Deckkraft 0,35 s; „Tage“ translateX 0,688 s --sheet | WAAPI; Hülle `#weekCount.rl` mit ruhendem clip-path | 9/10 |
| Schalter (iPhone) | rollt im selben Moment wie die Zahl von unten in seine Zeile (Hülle 44 px = Tippziel, `overflow:clip`), beim Schließen nach unten hinaus | herein translateY(105 %) → 0 0,688 s --sheet / Deckkraft 0,35 s; hinaus 0,35 s cubic-bezier(.4,0,.6,1) / 0,2 s | CSS-Übergänge | 9/10 |
| Jahreslinie `.ym` | heller Monatsabschnitt aus / zurück | 0,2 s / 0,35 s ab 0,375 s | opacity | ok |
Schalter „Monate | Übersicht“ (`.yseg`, iPhone + Mac): zwei Wörter (13 px Newsreader, gewählt `--linen`, sonst `--dim`, Farbe 0,35 s), dazwischen ein Strich 1 × 11 px (rgba(244,239,229,.2), mittig auf Versalhöhe), kupferner Punkt `.ydot` (4 px, `--cu`) 5 px unter der Grundlinie, gleitet per translateX 0,688 s --sheet (Lage aus `offsetLeft/offsetWidth`, einmal gemessen, `ySegSync`). Eine Grundlinie mit Zahl und „Tage“ über eine unsichtbare Serif-Stütze `.yst` in Zahlgröße (iPhone 21 px, Mac 24 px), Kalendersymbol 20,5 px (so hoch wie die Ziffern), Unterkante auf der Grundlinie. iPhone: waagerecht mittig in der Zählzeile; Mac: mittig in `.scnav`, Übergang Monat ⇄ Jahr unverändert. Zählzeile im Jahr 10 px näher am Raster.
Umkehren mitten drin: alle CSS-Übergänge kehren von ihrer Stelle um, Vorhang und Rollen gehen von der sichtbaren Lage weiter. Bewegungs-Klassen `.yrt/.ylock` fallen nach dem Öffnen (1,45 s) weg und kommen beim Schließen wieder – im Jahr selbst reicht `.yr` (vorher meldete glitch.mjs sie als Rest).
Gruppierung (Leistung, `yearGroup`): iPhone-Ebenen sind je nach Lage gruppiert – Monate: `.ymg > .ycol` (84 Spaltengruppen, die Monatsgruppe trägt weiter „Jahr blättern“), Übersicht: `.ymg > .ywb` (59 Siebenerblöcke für „Jahr blättern“ und die Welle beim Öffnen). Nach Monate ⇄ Übersicht wird im Leerlauf umgehängt (`yearGroupSoon`, je Ebene eine eigene Aufgabe ≈ 5 ms; vor einer Welle sofort). Mac unverändert in Siebenerblöcken. Vorher/Nachher (glitch.mjs, Raster-Ausschnitt): Jahr blättern Monate/Übersicht Bild für Bild identisch, Monate ⇄ Übersicht im Rauschen zweier v133-Läufe; strom.mjs alle grün; perf.mjs im Rauschen.
Reduzierte Bewegung: Übergänge 0,01 s, Vorhang ohne Bewegung (wie bisher sofort).
Prüfung: `tests/t-jahrwelle.mjs` ((a) nie Woche und Monatsspalte an derselben x-Stelle über 0,3 Deckkraft, Öffnen und Schließen; (b) Grundlinien ± 0,5 px, Symbol ± 1 px; (c) Punkt mittig ± 1 px, 5 px unter der Grundlinie; (d) Schalter mittig ± 1 px; Werte, Umkehren, anderer Monat, Reste, reduzierte Bewegung), `node tests/glitch.mjs Jahr` (neu: „Jahr auf/zu in der Übersicht“, „Jahr auf aus der Woche, anderen Monat tippen“, „Jahr zu, mitten wieder auf“; Reste `.cro/.crn`), `t-anim` (Budget 1,4 s).
Hinweis Prototyp: Den „kurzen Verlauf über der Zählzeile (::before)“ gibt es in der App nicht (gemessen: kein Verlauf-Pseudoelement über der Zählzeile) – nichts auszuschalten.
