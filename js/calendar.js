// Kalender und Jahresansicht
'use strict';
/* ---------- rendering: calendar ---------- */
function periodOf(o) { let { y, m } = S.cal; if (S.cal.mode === 'month') { m += o; while (m < 0) { m += 12; y--; } while (m > 11) { m -= 12; y++; } } else y += o; return { y, m }; }
/* ---------- Jahr (PLAN 4b) ---------- */
S.yl = localStorage.getItem('journal.yl') === 'overview' ? 'overview' : 'months'; // Jahr: Monate | Übersicht
function yearGeo(kind, LW) { // Lage aller Tage in der Jahresebene; Koordinaten wie das Feld der Monatsansicht (Ebene und Monatsfeld sind deckungsgleich)
  if (kind === 'p') { // iPhone: 3 Spalten à 120px (bei 342px Breite), Übersicht 36px je Zeile
    const x0 = 24, W = LW - 2 * x0, mw = W * 102 / 342, DW = (W - 34) / 31;
    return { kind, x0, W, cols: 3, sw: mw + (W - 3 * mw) / 2, sh: 116, top: 0, lab: 18, px: mw / 7, py: 14.31, dh: 14.31, H: 472, ow: DW, oxd: (d) => 34 + (d - 1) * DW, ox: 34, rowP: 36,
      oy: (m) => 10 + m * 36, ly: (m) => 12 + m * 36, hh: 30, hy: (m) => 4 + m * 36 };
  }
  const x0 = 16, W = LW - 2 * x0, sw = W / 4, px = (sw - 12) / 7, cw = (W - 68) / 31; // Mac: 4 Spalten × 3 Zeilen in 312px, Übersicht wie bisher in Siebenerblöcken
  return { kind, x0, W, cols: 4, sw, sh: 104, top: 4, lab: 17, px, py: 13.5, dh: 12, H: 312, ow: cw, oxd: (d) => 40 + Math.floor((d - 1) / 7) * (7 * cw + 7) + ((d - 1) % 7) * cw, ox: 40, rowP: 24,
    oy: (m) => 27.5 + m * 24, ly: (m) => 27 + m * 24, hh: 21, hy: (m) => 23 + m * 24 };
}
const yearCache = new Map();
function yearLayerHTML(y, kind, act, LW, id, pre) { // Ergebnis wird je Signatur gemerkt (Mac baut es im Leerlauf vor, siehe yearIdle)
  const key = [y, kind, act, Math.round(LW), id || '', pre ? 1 : 0, S.yl, yearSig(y, LW), keyOf(today())].join('~'), hit = yearCache.get(key); if (hit) return hit;
  const html = yearLayerBuild(y, kind, act, LW, id, pre); if (yearCache.size > 12) yearCache.delete(yearCache.keys().next().value); yearCache.set(key, html); return html;
}
function yearLayerBuild(y, kind, act, LW, id, pre) {
  const g = yearGeo(kind, LW), t = today(), tk = keyOf(t), r = (v) => v.toFixed(2), ov = S.yl === 'overview', ph = kind === 'p';
  const grp = ph && !ov ? 'ycol' : 'ywb'; // iPhone, Monate: Gruppen je Tagesspalte (bewegung-5, Welle beim Öffnen); sonst Siebenerblöcke (Jahr blättern in der Übersicht)
  let h = '<div class="ylay ' + (ov ? 'o' : 'm') + (kind === 'd' ? ' mac' : '') + (pre ? ' pre' : '') + '"' + (id ? ' id="' + id + '"' : '') + ' data-y="' + y + '" data-g="' + grp + '" data-lw="' + Math.round(LW) + '" data-sig="' + yearSig(y, LW) + '" style="--mw:' + r(g.px) + 'px;--mh:' + r(g.py) + 'px;--ow:' + r(g.ow) + 'px;--oh:' + r(g.dh) + 'px">';
  for (let m = 0; m < 12; m++) {
    const first = mondayIdx(new Date(y, m, 1)), n = daysIn(y, m), cx = g.x0 + (m % g.cols) * g.sw, cy = Math.floor(m / g.cols) * g.sh + g.top;
    h += '<span class="ymg" data-m="' + m + '">'; // Monatsgruppe: Einflug/Abflug läuft pro Monat (12 Übergänge statt 365)
    let mh = 0; // Treffer-Tage in diesem Monat (Suche): nur Monatsnamen mit Treffern bleiben hell
    const day = (d) => {
      const k = first + d - 1, dd = new Date(y, m, d), st = dayState(dd), c = ({ 'is-entry': 'e', 'is-missed': 'm', 'is-today': 't', 'is-future': 'f' })[st] + (st === 'is-entry' && keyOf(dd) === tk ? ' n' : '');
      if (S.hitDays && st === 'is-entry') mh++;
      return '<span class="yz ' + c + '" data-m="' + m + '" style="--mx:' + r(cx + (k % 7) * g.px) + 'px;--my:' + r(cy + g.lab + Math.floor(k / 7) * g.py) + 'px;--ox:' + r(g.x0 + g.oxd(d)) + 'px;--oy:' + r(g.oy(m)) + 'px;--sdl:' + (m * 22 + d * 2) + 'ms"><i>' + (c === 't' || c === 'e n' ? '<s></s>' : '') + '</i><b>' + d + '</b></span>';
    };
    if (grp === 'ycol') for (let c = 0; c < 7; c++) { h += yearGroupOpen('ycol', c, m, g, ph); for (let d = 1 + ((c - first + 7) % 7); d <= n; d += 7) h += day(d); h += '</span>'; }
    else for (let b = 0; b * 7 < n; b++) { h += yearGroupOpen('ywb', b, m, g, ph); for (let d = 7 * b + 1; d <= Math.min(n, 7 * b + 7); d++) h += day(d); h += '</span>'; } // Siebenerblock (1–7, 8–14 …): Einheit der Welle beim Jahr blättern (60 statt 365 Bewegungen)
    h += '</span><span class="yl' + (y === t.getFullYear() && m === t.getMonth() ? ' now' : '') + (mh ? ' lit' : '') + '" data-m="' + m + '" style="--lmx:' + r(cx + 3) + 'px;--lmy:' + r(cy) + 'px;--lox:' + r(g.x0) + 'px;--loy:' + r(g.ly(m)) + 'px' + (ph ? ';--gc:' + (m % g.cols) * 7 : '') + '">' + MSHORT[m] + '</span>';
  }
  for (let m = 0; m < 12; m++) {
    const cx = g.x0 + (m % g.cols) * g.sw, cy = Math.floor(m / g.cols) * g.sh + g.top;
    h += '<button class="yh" data-act="' + act + '" data-m="' + m + '" data-y="' + y + '" aria-label="' + MONTHS[m] + ' ' + y + ' öffnen" style="--hmx:' + r(cx) + 'px;--hmy:' + r(cy) + 'px;--hmw:' + r(g.px * 7) + 'px;--hmh:' + (g.sh - 4) +
      'px;--hox:' + r(g.x0) + 'px;--hoy:' + r(g.hy(m)) + 'px;--how:' + r(g.W) + 'px;--hoh:' + g.hh + 'px"></button>';
  }
  if (kind === 'd') h += '<div class="ymk">' + [1, 8, 15, 22, 29].map((k) => '<span style="left:' + r(g.x0 + g.oxd(k) + g.ow / 2) + 'px">' + k + '</span>').join('') + '</div>';
  return h + '</div>';
}
function yearGroupOpen(cls, i, m, g, ph) { // Gruppe öffnen; iPhone: --gc = globale Tagesspalte 0 … 20 für die Welle beim Öffnen/Schließen (Monate: Monatsspalte × 7 + Wochentag, Übersicht: Lage des Blocks)
  const gc = !ph ? null : cls === 'ycol' ? (m % g.cols) * 7 + i : Math.max(0, Math.min(20, Math.round(g.oxd(Math.min(31, 7 * i + 4)) / g.W * 20)));
  return '<span class="' + cls + '" data-' + (cls === 'ycol' ? 'c' : 'b') + '="' + i + '"' + (gc == null ? '' : ' style="--gc:' + gc + '"') + '>';
}
function yearGroup(lay) { // iPhone: Gruppierung passend zur Lage (Monate → Spalten, Übersicht → Siebenerblöcke) – nach Monate ⇄ Übersicht im Leerlauf (yearGroupSoon), vor einer Welle sofort (yearWaveUnits)
  if (lay.classList.contains('mac') || !lay.dataset.g) return; const want = lay.classList.contains('o') ? 'ywb' : 'ycol'; if (lay.dataset.g === want) return;
  lay.dataset.g = want; const y = +lay.dataset.y, g = yearGeo('p', +lay.dataset.lw || 390);
  for (const mg of [...lay.getElementsByClassName('ymg')]) {
    const m = +mg.dataset.m, first = mondayIdx(new Date(y, m, 1)), zs = [...mg.getElementsByClassName('yz')], by = [], tmp = document.createElement('span');
    for (const z of zs) by[parseInt(z.lastChild.textContent, 10)] = z;
    let html = ''; const slots = [];
    if (want === 'ycol') for (let c = 0; c < 7; c++) { html += yearGroupOpen('ycol', c, m, g, true) + '</span>'; const l = []; for (let d = 1 + ((c - first + 7) % 7); d < by.length; d += 7) l.push(by[d]); slots.push(l); }
    else for (let b = 0; b * 7 < by.length - 1; b++) { html += yearGroupOpen('ywb', b, m, g, true) + '</span>'; slots.push(by.slice(7 * b + 1, 7 * b + 8)); }
    tmp.innerHTML = html; const gs = [...tmp.children]; gs.forEach((x, i) => x.append(...slots[i])); mg.replaceChildren(...gs);
  }
}
function yearSig(y, LW) { // ändert sich, sobald Einträge (auch verschobene), Suche, Breite oder der heutige Tag wechseln
  let h = 0; for (const e of S.entries) { const d = e.date; h = (h * 31 + (+d.slice(0, 4) * 372 + +d.slice(5, 7) * 31 + +d.slice(8, 10))) | 0; }
  return [y, S.byDate.size, S.entries.length, h, Math.round(LW), S.hitSig || '', keyOf(today())].join('|');
}
function yearIdle() { // Mac: Jahresebenen (Vorjahr, dieses, Folgejahr) im Leerlauf vorbauen, damit das erste Zoomen nicht blockiert
  clearTimeout(yearIdle.t); if (!isDesktop()) return;
  yearIdle.t = setTimeout(() => { if (S.sz) return; if (S.side.mode === 'year') { if (trackBusy) { yearIdle(); return; } yearFlyPlan(yearLayOn()); return; } for (const o of [0, -1, 1]) yearLayerHTML(S.side.y + o, 'd', 'sidepick', sideLW()); }, S.side.mode === 'year' ? 1800 : 900); // im Jahr: Plan (nach dem Nachbarjahr, das nach dem Blättern zuerst kommt) für Monate ⇄ Übersicht
}
function yearPrep(lay, sel) { // Einflug aus dem gewählten Monat: er bleibt stehen, die anderen kommen von ihm aus nach außen (gestaffelt nach Abstand)
  const g = yearGeo(lay.classList.contains('mac') ? 'd' : 'p', lay.offsetWidth || (lay.classList.contains('mac') ? 456 : 390)), ov = lay.classList.contains('o'), sc = sel % g.cols, sr = Math.floor(sel / g.cols);
  lay.querySelectorAll('.ymg, .yl').forEach((el) => {
    const m = +el.dataset.m, c = m % g.cols, r = Math.floor(m / g.cols), dist = ov ? Math.abs(m - sel) : Math.abs(c - sc) + Math.abs(r - sr);
    el.style.setProperty('--edl', (m === sel ? 160 : 40 + dist * (ov ? 10 : 16)) + 'ms');
    if (el.classList.contains('ymg')) {
      el.style.setProperty('--ax', ((ov ? 0 : (sc - c) * g.sw) * 0.35).toFixed(1) + 'px'); el.style.setProperty('--ay', ((ov ? (sel - m) * g.rowP : (sr - r) * g.sh) * 0.35).toFixed(1) + 'px');
    }
  });
}
function zoomVars(panel, m, g, ov) { // Monatsfeld (Panel) so verkleinern, dass es genau auf seinem Platz im Jahr liegt – Tage deckungsgleich mit den Jahres-Feldern
  const c0 = panel.querySelector('.mday') || panel.querySelector('.mgrid > *'); if (!c0) return;
  const pr = panel.getBoundingClientRect(), r0 = c0.getBoundingClientRect(), x0 = r0.left - pr.left, y0 = r0.top - pr.top, cw = r0.width, ch = r0.height;
  const rows = Math.max(1, Math.ceil(panel.querySelectorAll('.mday, .mgrid > *').length / 7));
  let sx, sy, tx, ty;
  if (!ov) { sx = g.px / cw; sy = g.py / ch; tx = g.x0 + (m % g.cols) * g.sw - x0 * sx; ty = Math.floor(m / g.cols) * g.sh + g.top + g.lab - y0 * sy; }
  else { sx = (g.W - g.ox) / (7 * cw); sy = g.dh * 2 / (rows * ch); tx = g.x0 + g.ox - x0 * sx; ty = g.oy(m) + g.dh / 2 - rows * ch * sy / 2 - y0 * sy; }
  const st = panel.style; st.setProperty('--zx', tx.toFixed(2) + 'px'); st.setProperty('--zy', ty.toFixed(2) + 'px'); st.setProperty('--zsx', sx.toFixed(4)); st.setProperty('--zsy', sy.toFixed(4));
}
/* Monate | Übersicht (Leistung, 30.11.2026): jeder Punkt (i) und jede Ziffer (b) wandert per Web Animations API an seinen neuen Platz – nur
   transform/opacity, läuft im Kompositor weiter, auch wenn Safari im Stromsparmodus den Hauptfaden auf 30 fps drosselt. Die Grundlage (.o) bleibt
   während der Bewegung stehen (keine Stil-Neuberechnung von 365 Feldern beim Klick); alle Animationen sind gleich lang (Staffel steckt in den
   Schlüsselbildern), enden also im selben Bild, dann wechselt die Grundlage und die Animationen fallen weg – ein Schreibdurchgang am Ende statt
   Aufräumen in jedem Bild. Schlüsselbilder baut yearFlyPlan vorab (im Leerlauf, nur Inline-Stile gelesen, kein Layout). Nur die sichtbare Ebene
   bewegt sich, andere (Mac: Nachbarjahre) ziehen danach still nach. Erneuter Klick mitten drin: jede Bewegung kehrt von ihrer Stelle um (reverse). */
const YF_E = 'cubic-bezier(0.32, 0.72, 0, 1)', YF_EZ = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
function yearLayOn() { // die gerade sichtbare Jahresebene (iPhone: Kopf, Mac: mittleres Feld der Seitenleiste)
  if (isDesktop()) { if (S.side.mode !== 'year' || S.sz) return null; const p = $('sctrack').children[1]; return p ? p.querySelector('.ylay') : null; }
  return S.yr ? $('yearlay') : null;
}
function yearFlyPlan(lay) { // Schlüsselbilder je Richtung (o: Monate → Übersicht, m: zurück): [[Element, Schlüsselbilder], …] und gemeinsame Dauer
  if (!lay || !lay.firstChild) return null; if (lay._fly) return lay._fly;
  const v = (el, n) => parseFloat(el.style.getPropertyValue(n)) || 0, cx = v(lay, '--ow') / 2 - v(lay, '--mw') / 2, cy = v(lay, '--oh') / 2 - v(lay, '--mh') / 2, msn = lay.classList.contains('mac') ? 10 : 11;
  const zs = [...lay.getElementsByClassName('yz')], D = 550, T = D + Math.max(0, ...zs.map((z) => v(z, '--sdl'))), c = D / T;
  const tf = (x, y, k) => 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + k + ')', o = [], m = [];
  const mv = (A, B, a, e, o0) => o0 == null ? [{ offset: 0, transform: A }, { offset: a, transform: A, easing: YF_E }, { offset: e, transform: B }, { offset: 1, transform: B }]
    : [{ offset: 0, transform: A, opacity: o0, easing: YF_EZ }, { offset: a, transform: A, easing: YF_E }, { offset: c, opacity: 1 - o0 }, { offset: e, transform: B }, { offset: 1, transform: B, opacity: 1 - o0 }];
  for (const z of zs) { // Grundlage Monate: Übersicht liegt bei −Δ; Grundlage Übersicht: Monate liegen bei +Δ (Δ = Monate − Übersicht)
    const cl = z.classList, i = z.firstElementChild, b = i.nextElementSibling, k = (cl.contains('f') ? 2 : cl.contains('t') ? 8 : 6) / msn;
    const dx = v(z, '--mx') - v(z, '--ox') - cx, dy = v(z, '--my') - v(z, '--oy') - cy, dl = v(z, '--sdl'), a = dl / T, e = (dl + D) / T, fade = cl.contains('m') || cl.contains('f');
    const M0 = tf(0, 0, 1), Mo = tf(-dx, -dy, k), O0 = tf(0, 0, k), Om = tf(dx, dy, 1);
    o.push([b, mv(M0, Mo, a, e, 1)], [i, mv(M0, Mo, a, e, fade ? 0 : null)]); // Ziffer blendet wie bisher die Farbe (t3 --ease ab Klick), Weg ab der eigenen Staffel
    m.push([b, mv(O0, Om, a, e, 0)], [i, mv(O0, Om, a, e, fade ? 1 : null)]);
    const r = i.firstElementChild; if (r) { o.push([r, [{ opacity: 0, easing: YF_EZ }, { offset: c, opacity: 1 }, { opacity: 1 }]]); m.push([r, [{ opacity: 1, easing: YF_EZ }, { offset: c, opacity: 0 }, { opacity: 0 }]]); } // Ring um heute: dickere Fassung der Übersicht blendet über (statt box-shadow zu animieren)
  }
  for (const l of lay.getElementsByClassName('yl')) { const p = (x, y) => 'translate(' + v(l, x) + 'px,' + v(l, y) + 'px)', M = p('--lmx', '--lmy'), O = p('--lox', '--loy'); // Monatsnamen: absolute Lage (ohne Staffel)
    const f = (A, B) => [{ offset: 0, transform: A, easing: YF_E }, { offset: c, transform: B }, { offset: 1, transform: B }];
    o.push([l, f(M, O)]); m.push([l, f(O, M)]); }
  const P = (lay._fly = { o, m, T, c, A: { o: [], m: [] } });
  (function step(d, n) { if (lay._fly !== P || !lay.isConnected) return; if (trackBusy && !S.yfly) { setTimeout(() => step(d, n), 200); return; } const a = yearFlyAnims(P, d, n + 120); if (a.length < P[d].length) setTimeout(() => step(d, a.length), 16); else if (d === 'o') setTimeout(() => step('m', P.A.m.length), 16); })('o', 0); // Animationen ruhend vorbauen, in kleinen Happen (kein langer Block)
  return P;
}
function yearFlyAnims(P, d, upTo) { // ruhende Animationen je Richtung (bis upTo, sonst alle); beim Klick nur noch play(); nach cancel() wiederverwendbar
  const A = P.A[d], L = P[d], end = Math.min(L.length, upTo == null ? L.length : upTo), t = { duration: P.T, fill: 'both' };
  for (let n = A.length; n < end; n++) A.push(new Animation(new KeyframeEffect(L[n][0], L[n][1], t), document.timeline));
  return A;
}
function yearSet(el, l) { const ov = (l || S.yl) === 'overview'; el.classList.toggle('o', ov); el.classList.toggle('m', !ov); yearGroupSoon(el); }
function yearGroupSoon(el) { // Umgruppieren erst nach dem Lagewechsel (nicht im letzten Bild der Bewegung), je Ebene eine eigene kurze Aufgabe
  if (el.classList.contains('mac')) return; (yearGroupSoon.q || (yearGroupSoon.q = new Set())).add(el); if (yearGroupSoon.t) return;
  yearGroupSoon.t = setTimeout(function step() { const q = yearGroupSoon.q, x = q && q.values().next().value; if (!x) { yearGroupSoon.t = 0; return; } q.delete(x); if (x.isConnected) yearGroup(x); yearGroupSoon.t = setTimeout(step, 40); }, 160);
}
function yearLayout(l) {
  if (l === S.yl) return; S.yl = l; try { localStorage.setItem('journal.yl', l); } catch (e) {}
  ySegSync();
  const f = S.yfly, lay = yearLayOn(), ov = l === 'overview';
  if (f && f.lay === lay && lay.isConnected) { for (const a of f.anims) a.reverse(); yearFlyWatch(f); return; } // Grundlage steht noch: zurück an die Ausgangslage
  yearFlyEnd();
  const rest = [...document.querySelectorAll('.ylay')].filter((x) => x !== lay), P = yearFlyPlan(lay);
  if (!P || !lay.animate || lay.classList.contains('o') === ov) { if (lay) yearSet(lay); yearRest(rest); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { // kurze Überblendung statt Wandern
    const gh = lay.cloneNode(true); gh.removeAttribute('id'); gh.setAttribute('aria-hidden', 'true'); gh.style.pointerEvents = 'none'; lay.after(gh); yearSet(lay);
    gh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: YF_EZ, fill: 'forwards' }).onfinish = () => gh.remove();
    lay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: YF_EZ }); yearRest(rest); return;
  }
  const anims = yearFlyAnims(P, ov ? 'o' : 'm'); for (const a of anims) { if (a.playbackRate !== 1) a.playbackRate = 1; a.play(); } // alle im selben Schritt: gleiche Startzeit
  S.yfly = { lay, anims, rest, gen: 0 }; yearFlyWatch(S.yfly);
}
function yearFlyWatch(f) { const g = ++f.gen; Promise.all(f.anims.map((a) => a.finished)).then(() => { if (S.yfly === f && f.gen === g) yearFlyEnd(); }, () => {}); }
function yearFlyEnd() { // Ende oder Abbruch (Wischen, Zoomen): Grundlage = gewählte Lage, Animationen weg – im selben Schritt, damit nichts zuckt
  const f = S.yfly; if (!f) return; S.yfly = null;
  if (f.lay.isConnected) yearSet(f.lay);
  for (const a of f.anims) a.cancel();
  f.lay.classList.remove('wc'); clearTimeout(yearWarm.t); if (matchMedia('(hover: hover)').matches && document.querySelector('.yseg:hover')) yearWarm(true); // Zeiger noch über dem Schalter (Mac): bereit für den nächsten Klick
  yearRest(f.rest);
}
function yearWarm(on) { // Zeiger über/auf dem Schalter: Ebenen der Punkte vorab anlegen (will-change), damit der Klick nur noch startet; ohne Klick nach kurzer Zeit wieder weg
  clearTimeout(yearWarm.t); const lay = yearLayOn();
  if (on && lay && !S.yfly) { yearFlyPlan(lay); lay.classList.add('wc'); yearWarm.t = setTimeout(() => yearWarm(false), 2500); return; }
  if (!on && !S.yfly) document.querySelectorAll('.ylay.wc').forEach((x) => x.classList.remove('wc'));
}
(function yearWarmHooks() {
  const hit = (e) => e.target.closest && e.target.closest('.yseg');
  document.addEventListener('pointerover', (e) => { if (hit(e)) yearWarm(true); }, { passive: true });
  document.addEventListener('pointerdown', (e) => { if (hit(e)) yearWarm(true); }, { passive: true, capture: true });
  document.addEventListener('pointerout', (e) => { if (hit(e) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.yseg'))) { clearTimeout(yearWarm.t); yearWarm.t = setTimeout(() => yearWarm(false), 600); } }, { passive: true });
})();
function yearRest(rest) { clearTimeout(yearRest.t); yearRest.t = setTimeout(() => { for (const x of rest) if (x.isConnected && !(S.yfly && S.yfly.lay === x)) yearSet(x); }, 120); } // übrige Ebenen ohne Bewegung, nach dem Wechsel
function ySegSync(snap) { // aria-pressed, Klasse .o und der kupferne Punkt unter dem gewählten Wort (Lage aus den vorher gemessenen Wörtern, kein Layout je Bild)
  const ov = S.yl === 'overview';
  document.querySelectorAll('.yseg').forEach((el) => {
    el.classList.toggle('o', ov); const bs = el.querySelectorAll('button'); bs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === S.yl)));
    if (!el._x && bs[0].offsetWidth) el._x = [...bs].map((b) => +(b.offsetLeft + b.offsetWidth / 2).toFixed(1)); // einmal messen (nach den Schriften, siehe unten)
    if (!el._x) return; const x = el._x[ov ? 1 : 0] + 'px'; if (el.style.getPropertyValue('--dx') === x) return;
    const first = snap || !el.style.getPropertyValue('--dx'); if (first) el.classList.add('ysnap'); el.style.setProperty('--dx', x); if (first) { void el.offsetWidth; el.classList.remove('ysnap'); }
  });
  $('home').classList.toggle('yo', ov);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { document.querySelectorAll('.yseg').forEach((el) => { el._x = null; }); ySegSync(true); });
/* iPhone: Tipp auf den großen Monatstitel */
function yrPhoneLayer() { // Jahresebene im Kopf: nur neu aufbauen, wenn Jahr, Einträge oder Breite sich geändert haben
  const wk = $('weekwrap'), lay = $('yearlay'), LW = wk.clientWidth || innerWidth, g = yearGeo('p', LW);
  if (lay.dataset.sig !== yearSig(S.hm.y, LW) || !lay.firstChild) lay.outerHTML = yearLayerHTML(S.hm.y, 'p', 'yrpick', LW, 'yearlay', !S.yr);
  else if ($('yearlay').classList.contains('o') !== (S.yl === 'overview')) { yearSet($('yearlay')); yearGroup($('yearlay')); } // Lage passt nicht (z. B. am Mac umgeschaltet): ohne Neubau nachziehen
  wk.style.setProperty('--yh', g.H + 'px');
  $('yMarks').innerHTML = [1, 8, 15, 22, 29].map((k) => '<span style="left:' + (g.x0 + g.oxd(k) + g.ow / 2).toFixed(1) + 'px">' + k + '</span>').join('');
  ySegSync();
}
function zInit(els, fn) { // Ausgangslage ohne Übergang setzen (Style-Flush davor und danach), damit der Einflug wirklich aus dem Versteck läuft
  els.forEach((e) => e.classList.add('snap')); fn(); void document.body.offsetHeight; els.forEach((e) => e.classList.remove('snap')); void document.body.offsetHeight;
}
/* S · Stromsparmodus: Jahr auf/zu (iPhone) ohne height-Übergang (Layout je Bild, im Energiesparmodus 30 Bilder/s).
   Die Höhe des Kopfblocks springt einmal auf die neue; sichtbar wächst bzw. schrumpft die dunkle Fläche über eine Verlängerung (.wkgrow: Klammer mit
   overflow:hidden, darin eine Fläche, die per transform herein- bzw. hinausgleitet – nichts wird gestaucht), Kopfrest und Liste gleiten per transform
   von ihrem alten Platz (FLIP). Mitten in der Bewegung umkehren: es geht an der sichtbaren Stelle weiter. */
const WKG = { D: 875, E: 'cubic-bezier(0.32, 0.72, 0, 1)', run: null };
const wkgEase = (() => { const x1 = 0.32, y1 = 0.72, x2 = 0, y2 = 1; return (x) => { let a = 0, b = 1, m = 0; for (let i = 0; i < 20; i++) { m = (a + b) / 2; const cx = 3 * (1 - m) * (1 - m) * m * x1 + 3 * (1 - m) * m * m * x2 + m * m * m; if (cx < x) a = m; else b = m; } return 3 * (1 - m) * (1 - m) * m * y1 + 3 * (1 - m) * m * m * y2 + m * m * m; }; })();
function wkgMovers() { const home = $('home'); return [...home.querySelectorAll(':scope > .herorest, :scope > .otdy, :scope > .list')]; } // „An diesem Tag“ (.otdy) erscheint im Jahr zwischen Kopfrest und Liste: es reist mit dem Kopfrest, die Liste gibt es frei
function wkgVis(r) { const k = Math.min(1, Math.max(0, (r.anims[0].currentTime || 0) / WKG.D)); return r.h0 + (r.h1 - r.h0) * wkgEase(k); } // sichtbare Unterkante der dunklen Fläche
function wkgClean(r) { const wk = $('weekwrap'); r.anims.forEach((a) => a.cancel()); wk.classList.remove('wkg'); wk.style.removeProperty('--gh'); $('home').classList.remove('ygnt'); }
function wkGrowStart() { // vor der Änderung: sichtbare Lage merken (auch mitten in einer laufenden Bewegung)
  const wk = $('weekwrap'), r = WKG.run, mv = wkgMovers();
  const st = { h0: r ? wkgVis(r) : wk.offsetHeight, r0: mv.map((e) => e.offsetParent ? e.getBoundingClientRect().top : null), mv }; // null: noch nicht angezeigt
  if (r) { WKG.run = null; wkgClean(r); }
  $('home').classList.add('ygnt'); // Kopfrest/Liste ohne transform-Übergang (ylock): die Endlage ist sofort messbar, bewegt wird per FLIP
  return st;
}
function wkGrowRun(st) { // nach der Änderung: neue Lage messen, von der alten her gleiten
  const wk = $('weekwrap'), home = $('home'), h1 = wk.offsetHeight;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !wk.animate || Math.abs(h1 - st.h0) < 0.5) { home.classList.remove('ygnt'); return; }
  const lo = Math.min(st.h0, h1), d = Math.abs(h1 - st.h0), grow = h1 > st.h0, o = { duration: WKG.D, easing: WKG.E, fill: 'forwards' };
  let ext = wk.querySelector(':scope > .wkgrow'); if (!ext) { ext = document.createElement('div'); ext.className = 'wkgrow'; ext.setAttribute('aria-hidden', 'true'); ext.innerHTML = '<i></i>'; wk.appendChild(ext); }
  wk.style.setProperty('--gh', lo + 'px'); ext.style.top = lo + 'px'; ext.style.height = d + 'px'; wk.classList.add('wkg'); // eigene Fläche nur bis zur kleineren Höhe, darunter die Verlängerung
  const anims = [ext.firstChild.animate([{ transform: 'translate3d(0,' + (grow ? -d : 0) + 'px,0)' }, { transform: 'translate3d(0,' + (grow ? 0 : -d) + 'px,0)' }], o)];
  let prev = 0;
  st.mv.forEach((el, i) => { if (!el.offsetParent) return; const r1 = el.getBoundingClientRect().top, dy = st.r0[i] == null ? prev : st.r0[i] - r1; prev = dy; if (Math.abs(dy) < 0.5) return; const f = getComputedStyle(el).transform, fin = f === 'none' ? '' : ' ' + f;
    anims.push(el.animate([{ transform: 'translate3d(0,' + dy.toFixed(1) + 'px,0)' + fin }, { transform: (fin.trim() || 'none') }], o)); });
  const run = WKG.run = { h0: st.h0, h1, anims };
  anims[0].finished.then(() => { if (WKG.run === run) { WKG.run = null; wkgClean(run); } }).catch(() => {});
}
/* bewegung-5 · Jahr öffnen und schließen als Welle (iPhone, 02.12.2026; Erics Prototyp „C1 · Welle“, Tempo 1,25×). Kein Zoom des Monats mehr:
   · Woche (Tage + Kürzel) geht als Welle nach links, die Monate laufen Tagesspalte für Tagesspalte von rechts herein – CSS-Übergänge je Gruppe (styles.css „B5“),
     gesteuert nur über die Klassen .yr (an/aus) und .pre der Jahresebene; ein erneuter Tipp kehrt jede Zelle an ihrer sichtbaren Stelle um
   · Zählzeile + „An diesem Tag“ + Liste gleiten als deckender Vorhang (wkGrowRun, 0,875 s --sheet; die dunkle Fläche wächst unter ihm, Höhe springt einmal)
   · Titel rollt (rollTitle), die Zahl rollt als Ganzes (cntRoll), der Schalter rollt im selben Moment herein (CSS). */
function cntRoll(d, apply) { // Zahl der Zählzeile rollt wie das Monatswort: alt hinaus (0,35 s, Deckkraft 0,2 s), neu herein (0,688 s --sheet, Deckkraft 0,35 s); „Tage“ gleitet an den neuen Platz
  const el = $('weekCount'), lbl = $('weekLbl');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || !el.animate || !el.offsetParent || S.hitList;
  const cur = el.querySelector(':scope > .crn'), outs = [...el.querySelectorAll(':scope > .cro')];
  let from = null, oldHTML = el.innerHTML;
  if (cur) { const cs = getComputedStyle(cur); from = { transform: cs.transform === 'none' ? 'none' : cs.transform, opacity: +cs.opacity }; oldHTML = cur.innerHTML; cur.getAnimations().forEach((a) => a.cancel()); } // mitten im Hereinrollen: von hier aus hinaus
  const w0 = el.offsetWidth; let x0 = 0; if (lbl._gl) { x0 = new DOMMatrix(getComputedStyle(lbl).transform).m41 || 0; lbl._gl.cancel(); lbl._gl = null; }
  outs.forEach((o) => o.remove()); delete el.dataset.v; el.classList.remove('rl'); // setCount schreibt neu, ohne Ziffern einzeln rollen zu lassen
  apply(); const newHTML = el.innerHTML;
  if (quiet || newHTML === oldHTML) { if (outs.length || cur) el.innerHTML = newHTML; return; }
  el.innerHTML = '<span class="crn">' + newHTML + '</span>'; el.classList.add('rl'); outs.forEach((o) => el.appendChild(o));
  const o = document.createElement('span'); o.className = 'cro'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = oldHTML; el.appendChild(o);
  const n = el.firstChild, Y = (v) => 'translate3d(0,' + v + '%,0)', E = { eo: 'cubic-bezier(0.4, 0, 0.6, 1)', ei: 'cubic-bezier(0.32, 0.72, 0, 1)', ez: 'cubic-bezier(0.2, 0.7, 0.2, 1)' };
  const tidy = () => { if (!el.isConnected || el.querySelector(':scope > .cro') || !el.contains(n) || n.getAnimations().some((a) => a.playState !== 'finished')) return; el.innerHTML = n.innerHTML; el.classList.remove('rl'); };
  const f = from || { transform: 'none', opacity: 1 };
  o.animate([{ transform: f.transform }, { transform: Y(-d * ROLL.k) }], { duration: 350, easing: E.eo, fill: 'forwards' });
  o.animate([{ opacity: f.opacity }, { opacity: 0 }], { duration: 200, easing: E.ez, fill: 'forwards' }).finished.then(() => setTimeout(() => { o.remove(); tidy(); }, 150), () => {});
  n.animate([{ transform: Y(d * ROLL.k) }, { transform: 'none' }], { duration: 688, easing: E.ei, fill: 'backwards' }).finished.then(tidy, () => {});
  n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: E.ez, fill: 'backwards' });
  const dx = x0 + w0 - el.offsetWidth; // „Tage“ bleibt stehen (rollt nicht), gleitet nur an den Platz hinter der neuen Zahl
  if (Math.abs(dx) > 0.5) { const g = lbl._gl = lbl.animate([{ transform: 'translate3d(' + dx.toFixed(1) + 'px,0,0)' }, { transform: 'none' }], { duration: 688, easing: E.ei }); g.finished.then(() => { if (lbl._gl === g) lbl._gl = null; }, () => {}); }
}
function yrEnter() {
  const wk = $('weekwrap'), home = $('home'); clearTimeout(S.yrT); S.yrT = 0;
  const gs = wkGrowStart();
  if (!S.yr) yrPhoneLayer(); // Ebene ist im Leerlauf schon vorbereitet (yrIdle); hier nur nachziehen, wenn sich etwas geändert hat
  const lay = $('yearlay'); yearGroup(lay);
  S.yr = true; cntRoll(1, hmStats);
  renderOnThisDay('otdY', true);
  wk.classList.add('yrt', 'yr'); home.classList.add('yr', 'ylock', 'ywk'); // .ywk: Woche geht als Welle hinaus (styles.css B5)
  /* Die Monate starten erst nach 175 ms: ihre Übergänge entstehen im übernächsten Bild (der Tipp rechnet nur Woche, Vorhang, Titel), die Verzögerung
     verkürzt sich um die verstrichene Zeit (--yd0) – Zeitplan ab dem Tipp bleibt gleich, das erste Bild wird leichter. Frisch gebaute Spalten stehen dann schon im Stil. */
  const t0 = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => { if (!S.yr || $('yearlay') !== lay) return; lay.style.setProperty('--yd0', Math.round(Math.min(170, performance.now() - t0)) + 'ms'); lay.classList.remove('pre'); }));
  rollTitle(S.weekTitle, 1); yrPill();
  wkGrowRun(gs);
  clearTimeout(S.yrO); S.yrO = setTimeout(() => { S.yrO = 0; if (S.yr) { wk.classList.remove('yrt'); home.classList.remove('ylock'); } }, 1450); // Welle steht: Bewegungs-Klassen weg (im Jahr selbst reicht .yr)
  clearTimeout(yrIdle.t); if (!lay._fly) yrIdle.t = setTimeout(() => { if (S.yr) yearFlyPlan($('yearlay')); }, 1500); // Plan für Monate ⇄ Übersicht nach der Welle
  yrNbIdle(1800); // Nachbarjahre fürs Blättern (nach dem Plan)
}
function yrLeave(m) {
  if (!S.yr) return; yrMonthFlush(); const wk = $('weekwrap'), home = $('home'), st = S.hm, t = today(); clearTimeout(S.yrT);
  const gs = wkGrowStart(), lay = $('yearlay');
  S.yr = false; clearTimeout(yrIdle.t); clearTimeout(S.yrO); wk.classList.add('yrt'); home.classList.add('ylock'); // Vorhang liegt wieder über dem Kopfblock
  const same = m === st.m && st.y === (st.y0 == null ? st.y : st.y0);
  rollTitle(MONTHS[m] + '|' + st.y, -1); // vor renderHomeMonth: das Ziel steht dann schon im Titel (setTitleNow lässt es rollen)
  if (same) cntRoll(-1, hmStats);
  else { S.hm = { y: st.y, m, sel: st.y === t.getFullYear() && m === t.getMonth() ? keyOf(t) : null }; S.titleHold = true; cntRoll(-1, () => renderHomeMonth()); S.titleHold = false; } // die neue Woche steht ausgeblendet (.ywk) bereit und kommt mit der Welle zurück
  yrPill();
  wk.classList.remove('yr'); home.classList.remove('yr'); lay.classList.add('pre');
  wkGrowRun(gs);
  const t0 = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => { // Woche kommt zurück (ab 150 ms): Übergänge erst im übernächsten Bild, Verzögerung um die verstrichene Zeit kürzer
    if (S.yr) return; const v = Math.round(Math.min(145, performance.now() - t0)) + 'ms'; wk.style.setProperty('--yd1', v); $('mwd').style.setProperty('--yd1', v); home.classList.remove('ywk'); }));
  S.yrT = setTimeout(() => { S.yrT = 0; wk.classList.remove('yrt'); home.classList.remove('ylock'); yrNbDrop(); yrIdle(); if (S.updateHomeTitle) S.updateHomeTitle(); }, 1150); // Woche ist nach 150 + 6·45 + 688 ms zurück; bis dahin bleibt Scrollen gesperrt
}
function yrIdle() { clearTimeout(yrIdle.t); if (isDesktop()) return; yrIdle.t = setTimeout(() => { if (!S.yr && !S.yrT) yrPhoneLayer(); }, 700); } // Ebene vorab bauen: der erste Frame nach dem Tipp kommt sofort
function yrToggle() { // Kalendersymbol: Woche/Monat → Jahr, im Jahr zurück (iPhone); die Jahresebene braucht den Listenanfang
  if (isDesktop()) return; const home = $('home');
  if (S.yr) { yrLeave(S.hm.m); return; }
  if (trackBusy || S.toTodayWk) return;
  if (home.scrollTop > 2) { home.scrollTo({ top: 0, behavior: 'smooth' }); const t0 = performance.now(); (function w() { if (S.yr) return; if (home.scrollTop <= 1 || performance.now() - t0 > 900) yrEnter(); else requestAnimationFrame(w); })(); return; }
  yrEnter();
}
function yrPill() { // Heute-Kapsel im Jahr (ohne Pfeil-Paar): nur in einem anderen Jahr
  const mi = $('yrMini'), ty = today().getFullYear(), on = !!S.yr && S.hm.y !== ty; mi.classList.toggle('on', on); mi.tabIndex = on ? 0 : -1; mi.classList.toggle('dir-r', S.hm.y < ty);
}
/* Jahr blättern (R, 30.11.2026 – auch im Stromsparmodus flüssig). Vorher: Geist per cloneNode, drei Jahresfelder bzw. drei Monatsfelder neu gebaut,
   730 Lage-Messungen (getBoundingClientRect) und 730 einzelne Animationen – das erste Bild kam bei 6× Drosselung erst nach > 1 s. Jetzt:
   · das Nachbarjahr liegt schon fertig im DOM (Mac: Nachbarfeld der Seitenleiste, iPhone: Ebenen .ynb neben #yearlay, im Leerlauf gebaut)
   · die alte Ebene selbst ist der Geist (kein Klon, kein Umhängen = keine Stil-Neuberechnung), ihre Beschriftung blendet sie aus (.ygh)
   · die Welle läuft je Siebenerblock (.ywb, 60 je Jahr) statt je Tag, Reihenfolge aus der Geometrie (yearGeo) statt aus dem Layout
   · nur transform/opacity → Kompositor; Aufräumen, Monatsfelder (iPhone) und das ferne Nachbarjahr kommen erst nach der Bewegung. */
function yearWaveUnits(lay) { yearGroup(lay); return lay.getElementsByClassName(lay.classList.contains('o') ? 'ywb' : 'ymg'); } // Monate: ein Monat zieht als Ganzes (12 Ebenen); Übersicht: Siebenerblöcke (60), damit die Welle quer über die Tage läuft
function yearBlockOrder(el, g, ov, dir, LW) { // 0 … 6 (+ Zeile × 0,35) wie bisher je Tag: Spalte in Laufrichtung, Zeile leicht versetzt – aus der Geometrie, ohne Layout zu lesen
  const m = +(el.dataset.m || el.parentNode.dataset.m), b = +el.dataset.b || 0;
  const x = ov ? g.x0 + g.oxd(Math.min(31, 7 * b + 4)) : g.x0 + (m % g.cols) * g.sw + 3.5 * g.px, row = ov ? m / 11 * 2 : Math.floor(m / g.cols) / (12 / g.cols - 1) * 2;
  const col = Math.max(0, Math.min(6, x / LW * 6.4));
  return (dir > 0 ? col : 6 - col) + row * 0.35;
}
function yearWave(gl, nl, dir, LW) { // gl: alte Ebene (wird Geist, Tage gleiten 12px weg), nl: neue Ebene (Tage kommen von 16px) – Monatsnamen/Kopf bleiben stehen
  /* Staffel in den Schlüsselbildern statt per delay: alle Gruppen einer Ebene enden im selben Bild. Sonst fällt jede einzeln aus dem
     Kompositor zurück (je Gruppe ein Neuzeichnen der Ebene, über 200 ms verteilt) – das war bei 6× Drosselung das Ruckeln am Ende der Welle. */
  const g = yearGeo(nl.classList.contains('mac') ? 'd' : 'p', LW), E = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const run = (lay, base, step, D, k0, k1, ease, fill) => { // k0/k1: Anfangs-/Endbild (vor der eigenen Verzögerung gilt k0); Dauer = D + größte Verzögerung, für alle gleich
    const ov = lay.classList.contains('o'), us = [...yearWaveUnits(lay)], dl = us.map((u) => base + yearBlockOrder(u, g, ov, dir, LW) * step), T = D + Math.max(0, ...dl);
    lay._wa = us.map((u, i) => { const a = dl[i] / T; return u.animate([Object.assign({ offset: 0 }, k0), Object.assign({ offset: a, easing: ease }, k0), Object.assign({ offset: Math.min(1, a + D / T) }, k1), Object.assign({ offset: 1 }, k1)], { duration: T, fill }); });
    return T; // Animationen merken (lay._wa): Abbrechen ohne getAnimations() – das erzwingt je Aufruf eine Stil-Berechnung
  };
  if (gl) {
    gl.classList.add('ygh');
    const T = run(gl, 0, 14, 160, { opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(' + (-dir * 12) + 'px,0,0)' }, 'cubic-bezier(0.4, 0, 1, 1)', 'forwards');
    clearTimeout(gl._gt); gl._gt = setTimeout(() => { if (!gl.classList.contains('ygh')) return; gl.style.opacity = '0'; yearWaveStop(gl); }, T + 20); // Geist ist leer: unsichtbar schalten und seine Ebenen auf einmal freigeben
  }
  yearSet(nl);
  run(nl, 80, 28, 550, { opacity: 0, transform: 'translate3d(' + (dir * 16) + 'px,0,0)' }, { opacity: 1, transform: 'none' }, E, 'none'); // neu: 80 ms Vorlauf + Staffel 28 ms, 550 ms je Gruppe
}
function yearWaveStop(lay) { if (lay._wa) { for (const a of lay._wa) a.cancel(); lay._wa = null; } }
function yearGhostDone(gl) { // Geist wieder zur ruhenden Ebene machen (Animationen weg, Beschriftung zurück, Ziehzustand weg) – in einem Schritt, damit nichts blitzt
  clearTimeout(gl._gt); yearWaveStop(gl);
  gl.style.opacity = ''; gl.classList.remove('ygh', 'dragging'); gl.style.removeProperty('--dx'); gl.style.removeProperty('--do');
}
/* iPhone: Nachbarjahre als ruhende Ebenen neben #yearlay (.ynb: links aus dem Bild geschoben, vom Kopf abgeschnitten – kein Zeichnen) */
function yrNbFind(y, LW) { for (const l of $('weekwrap').querySelectorAll('.ylay.ynb')) if (+l.dataset.y === y && l.dataset.sig === yearSig(y, LW) && l.classList.contains(S.yl === 'overview' ? 'o' : 'm')) return l; return null; }
function yrNbBuild(y, LW) {
  const old = $('weekwrap').querySelectorAll('.ylay.ynb'); for (const l of old) if (+l.dataset.y === y) l.remove();
  $('yearlay').insertAdjacentHTML('afterend', yearLayerHTML(y, 'p', 'yrpick', LW, '', false));
  const l = $('yearlay').nextElementSibling; l.classList.add('ynb'); l.setAttribute('aria-hidden', 'true'); return l;
}
function yrNbIdle(ms) { // im Leerlauf: je Schritt ein Nachbarjahr (ein Bau ≈ eine kurze Aufgabe), nie während einer Bewegung
  clearTimeout(yrNbIdle.t); if (isDesktop()) return;
  yrNbIdle.t = setTimeout(function step() {
    if (!S.yr) return; if (S.yrT || trackBusy || S.yfly) { yrNbIdle.t = setTimeout(step, 400); return; }
    const LW = $('weekwrap').clientWidth || innerWidth;
    for (const l of $('weekwrap').querySelectorAll('.ylay.ynb')) if (Math.abs(+l.dataset.y - S.hm.y) !== 1) l.remove();
    for (const o of [1, -1]) if (!yrNbFind(S.hm.y + o, LW)) { yrNbBuild(S.hm.y + o, LW); yrNbIdle.t = setTimeout(step, 120); return; }
  }, ms == null ? 1400 : ms);
}
function yrNbDrop() { clearTimeout(yrNbIdle.t); $('weekwrap').querySelectorAll('.ylay.ynb').forEach((l) => l.remove()); } // Jahr verlassen: Nachbarn weg (spart Stil/Layout im Alltag)
function yrMonthFlush() { if (S.hmLate) renderHomeMonth(); } // Monatsfelder hinter dem Jahr (fürs Zurückzoomen) wurden beim Blättern aufgeschoben
function yrMove(dir, toY) { // Jahreswechsel im Kopf: Tage wie beim Monat als Welle (alter Inhalt gleitet 12px weg, neuer kommt von 16px), Titel wischt mit
  if (trackBusy || !S.yr) return; trackBusy = true; yearFlyEnd(); // Lagewechsel abschließen, damit der Geist die richtige Lage zeigt
  const wk = $('weekwrap'), old = $('yearlay'), st = S.hm, t = today(), y = toY != null ? toY : st.y + dir, LW = wk.clientWidth || innerWidth;
  const nl = yrNbFind(y, LW) || yrNbBuild(y, LW); // fertig vorgebaut; sonst (z. B. erster Wisch direkt nach dem Öffnen) jetzt
  old.removeAttribute('id'); nl.id = 'yearlay'; nl.classList.remove('ynb'); nl.removeAttribute('aria-hidden');
  S.hm = { y, m: st.m, sel: y === t.getFullYear() && st.m === t.getMonth() ? keyOf(t) : null }; S.hmLate = true;
  hmStats(); animTitle(S.weekTitle, dir, false); yrPill();
  yearWave(old, nl, dir, LW);
  clearTimeout(yrMove.t);
  setTimeout(() => {
    if (Math.abs(+old.dataset.y - S.hm.y) === 1 && S.yr) { old.classList.add('ynb'); old.setAttribute('aria-hidden', 'true'); } else old.remove(); // altes Jahr bleibt als Nachbar liegen (aus dem Bild geschoben)
    yearGhostDone(old); trackBusy = false;
    yrNbIdle(130); // nach der Welle: zuerst das nächste Jahr in Laufrichtung (wer weiterklickt, braucht es als Erstes) …
    yrMove.t = setTimeout(() => { if (!trackBusy && S.yr) yrMonthFlush(); }, 1500); // … Monatsfelder fürs Zurückzoomen erst, wenn Ruhe ist (yrLeave zieht sie sonst selbst nach)
    clearTimeout(yrIdle.t); yrIdle.t = setTimeout(() => { if (S.yr && !trackBusy) yearFlyPlan($('yearlay')); }, 1800); // Plan für Monate ⇄ Übersicht der neuen Ebene
  }, 720);
}
function yrToday() { // Daumenkino durch die Jahre (ab 3 Schritten), dann landet die Welle
  const ty = today().getFullYear(), n = ty - S.hm.y, dir = Math.sign(n); if (!dir || trackBusy || !S.yr) return;
  if (Math.abs(n) < 3) { yrMove(dir, ty); return; }
  trackBusy = true; S.flipping = true; const y0 = S.hm.y, inner = Math.abs(n) - 1, count = Math.min(inner, 14), ks = []; let i = 0;
  for (let j = 1; j <= count; j++) { const k = Math.round(j * inner / count); if (!ks.includes(k)) ks.push(k); }
  (function frame() {
    if (i >= ks.length) { S.flipping = false; trackBusy = false; yrMove(dir, ty); return; }
    const gap = [110, 80, 62][i] || 50; S.hm = { y: y0 + dir * ks[i], m: S.hm.m, sel: null }; S.hmLate = true; hmStats(); animTitle(S.weekTitle, dir, false); yrPhoneLayer(); yrPill(); // je Bild nur die Jahresebene (Monatsfelder erst am Ende)
    $('yearlay').animate([{ opacity: 0.3, transform: 'translate3d(' + (dir * 9) + 'px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: Math.round(gap * 1.6), easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    i++; setTimeout(frame, gap);
  })();
}
function hmStats() { // Titel-Text und Zählwerk des Kopfes (Monat, im Jahr: das Jahr)
  const hm = S.hm, t = today(), yr = !!S.yr;
  S.weekTitle = yr ? 'Das Jahr|' + hm.y : MONTHS[hm.m] + '|' + hm.y;
  const first = yr ? new Date(hm.y, 0, 1) : new Date(hm.y, hm.m, 1), last = yr ? new Date(hm.y, 11, 31) : new Date(hm.y, hm.m, daysIn(hm.y, hm.m)), end = last < t ? last : t;
  const elapsed = first > t ? 0 : Math.round((end - first) / 864e5) + 1;
  const norm = setStat($('weekCount'), $('weekLbl'), first, last, elapsed);
  $('weekStat').classList.toggle('is-empty', norm && !elapsed); setAway($('weekAway'), awayText(yr ? 'year' : 'month', yr ? hm.y - t.getFullYear() : (hm.y * 12 + hm.m) - (t.getFullYear() * 12 + t.getMonth())));
  hmPill(); yrPill();
}
function yearHTML(y, act) {
  let h = '<div class="ygrid"><div class="yhead"><span class="ylab"></span><span class="ydots"><span style="grid-column:1">1</span><span style="grid-column:9">8</span><span style="grid-column:17">15</span><span style="grid-column:25">22</span><span style="grid-column:33">29</span></span></div>';
  for (let mm = 0; mm < 12; mm++) {
    h += '<button class="yrow" data-act="' + (act || 'pickmonth') + '" data-m="' + mm + '" data-y="' + y + '" aria-label="' + MONTHS[mm] + ' ' + y + '"><span class="ylab">' + MSHORT[mm] + '</span><span class="ydots">';
    const n = daysIn(y, mm);
    for (let d = 1; d <= 31; d++) {
      if (d > 1 && (d - 1) % 7 === 0) h += '<span></span>'; // Lücke zwischen den Wochenblöcken
      if (d > n) { h += '<span></span>'; continue; }
      const dd = new Date(y, mm, d), stt = dayState(dd);
      h += '<span class="yd ' + ({ 'is-entry': 'e', 'is-missed': 'm', 'is-today': 't', 'is-future': 'f' })[stt] + (stt === 'is-entry' && keyOf(dd) === keyOf(today()) ? ' n' : '') + '"></span>';
    }
    h += '</span></button>';
  }
  return h + '</div>';
}
function renderCalendar() {
  const { mode, y, m } = S.cal; const t = today();
  $('tabMonth').setAttribute('aria-selected', mode === 'month'); $('tabYear').setAttribute('aria-selected', mode === 'year');
  const first = mode === 'month' ? new Date(y, m, 1) : new Date(y, 0, 1);
  const last = mode === 'month' ? new Date(y, m, daysIn(y, m)) : new Date(y, 11, 31);
  $('calTitle').innerHTML = mode === 'month' ? titleHTML(MONTHS[m], y) : titleHTML('Das Jahr', y);
  const end = last < t ? last : t; const elapsed = first > t ? 0 : Math.round((end - first) / 864e5) + 1;
  setCount($('calCount'), elapsed ? countRange(first, end) : 0, elapsed);
  $('calStats').classList.toggle('is-empty', !elapsed);
  const calOff = mode === 'month' ? (y * 12 + m) - (t.getFullYear() * 12 + t.getMonth()) : y - t.getFullYear();
  setAway($('calAway'), awayText(mode, calOff)); setPill($('calTodayBtn'), calOff !== 0 && !S.toTodayCal, calOff > 0);
  $('caltrack').innerHTML = [-1, 0, 1].map((o) => { const p = periodOf(o); return '<div class="calpanel">' + (mode === 'month' ? monthGridHTML(p.y, p.m, false) : yearHTML(p.y)) + '</div>'; }).join('');
  resetTrack($('caltrack'));
  if (S.cal.sel) document.querySelectorAll('#caltrack .cell').forEach((c) => c.classList.toggle('is-sel', c.dataset.key === S.cal.sel));
  $('calLegend').innerHTML = '<span><i style="background:var(--ink)"></i>Geschrieben</span><span><i style="width:4px;height:4px;margin:0 3px;background:var(--ink)"></i>Heute</span>' +
    (mode === 'year' ? '<span><i style="background:var(--empty)"></i>Leer</span>' : '');
  renderOnThisDay();
}
function dayLabel(k) { const d = parseKey(k); return WDLONG[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()]; }
const GO = '<span class="go">Öffnen<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
function renderOnThisDay(id, plain) { // id/plain: iPhone-Startseite zeigt es unter der Jahresübersicht (immer „An diesem Tag“, keine Tagesvorschau)
  const k = !plain && S.cal.mode === 'month' ? S.cal.sel : null;
  if (k) { // Vorschau des angetippten Tages: noch einmal tippen öffnet ihn
    const list = S.byDate.get(k) || [], e = list[0], past = parseKey(k) <= today();
    $('otd').innerHTML = '<button class="otd is-prev" data-act="day" data-key="' + k + '"><span class="kicker"><span>' + dayLabel(k) + (list.length > 1 ? ' · ' + list.length + ' Einträge' : '') + '</span>' + GO + '</span>' +
      (e ? '<span class="ti">' + esc(titleOf(e)) + '</span><span class="ex">' + esc(excerptOf(e)) + '</span>'
         : '<span class="ti muted">' + (past ? 'Noch nichts geschrieben' : 'Noch nicht da') + '</span><span class="ex">Tippe noch einmal, um ' + (past ? 'für diesen Tag zu schreiben.' : 'schon etwas vorzumerken.') + '</span>') + '</button>';
    return;
  }
  const t = today(); const md = keyOf(t).slice(5);
  const past = S.entries.filter((e) => e.date.slice(5) === md && e.date < keyOf(t));
  const box = $(id || 'otd');
  if (!past.length) { box.innerHTML = '<div class="otd"><span class="kicker">An diesem Tag</span><span class="none">Hier erscheint, was du an diesem Tag in früheren Jahren geschrieben hast.</span></div>'; return; }
  const e = past[0];
  box.innerHTML = '<button class="otd" data-act="open" data-id="' + esc(e.id) + '"><span class="kicker">An diesem Tag · ' + e.date.slice(0, 4) + '</span><span class="ti">' + esc(titleOf(e)) + '</span><span class="ex">' + esc(excerptOf(e)) + '</span></button>';
}
