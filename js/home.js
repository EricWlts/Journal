// Startseite: Liste (renderHome), Woche, Monat
'use strict';
/* ---------- rendering: home ---------- */
function titleHTML(t, y) {
  return '<span class="t">' + esc(t) + '</span><span class="y">' + esc(y) + '</span>';
}
const STOP = new Set(
  'aber alle allem allen aller alles also auch dass dann dazu dein deine denn dich dies diese diesem diesen dieser dieses doch dort durch eine einem einen einer eines einmal euch fuer für gegen habe haben hatte hatten hier ihre immer jetzt kann kein keine mehr mein meine mich mir nach nicht noch nur oder ohne schon sein seine sich sind sehr über unter viel vom von vor war waren was weil wenn werden wie wieder wir wird wurde wurden zum zur zwischen heute gestern morgen tag tage mal'.split(
    ' '
  )
);
function chipWords() {
  // die häufigsten Wörter aus den Titeln (je Titel einmal gezählt), ohne Füllwörter und Kurzes
  const cnt = new Map();
  for (const e of S.entries) {
    const seen = new Set();
    for (const w of (e.title || '').match(/[\p{L}][\p{L}-]*/gu) || []) {
      const k = w.toLowerCase();
      if (k.length < 4 || STOP.has(k) || seen.has(k)) continue;
      seen.add(k);
      const c = cnt.get(k) || { n: 0, f: new Map() };
      c.n++;
      c.f.set(w, (c.f.get(w) || 0) + 1);
      cnt.set(k, c);
    }
  }
  return [...cnt.values()]
    .filter((c) => c.n >= 2)
    .sort((a, b) => b.n - a.n || 0)
    .slice(0, 6)
    .map((c) => [...c.f.entries()].sort((a, b) => b[1] - a[1])[0][0]);
}
function chipsHTML() {
  const w = chipWords();
  if (!w.length) return '';
  return (
    '<div class="qchips" aria-label="Vorschläge">' +
    w
      .map(
        (x, i) =>
          '<button class="qchip" data-act="qchip" data-w="' + esc(x) + '" style="--i:' + i + '">' + esc(x) + '</button>'
      )
      .join('') +
    '</div>'
  );
}
function todayCardHTML(t) {
  // wie das Papierblatt am Mac (v128)
  return (
    '<button class="row todaycard" data-act="today" aria-label="Heute schreiben"><span class="tst"><span class="tsg">Schön, dass du da bist.</span>' +
    '<span class="tss">Heute noch nichts geschrieben</span></span></button>'
  );
}
function renderHome() {
  const t = today();
  const q = S.dsearch ? $('dq').value.trim().toLowerCase() : '';
  // leer getippte Einträge erscheinen nie in der Liste (sie verschwinden beim Verlassen ganz)
  const shown = S.entries.filter((e) => hasContent(e));
  const allHits = q
    ? shown.filter((e) =>
        ((e.title || '') + '\n' + (e.text || '') + '\n' + ((e.prompt && e.prompt.text) || '')).toLowerCase().includes(q)
      )
    : null;
  const prevDays = S.hitDays,
    prevList = S.hitList;
  initLit();
  S.hitList = allHits;
  S.hitDays = allHits ? new Set(allHits.map((e) => e.date)) : null; // Kalender zeigt dann nur die Treffer-Tage
  const sig = allHits ? [...S.hitDays].sort().join(',') : '';
  S.hitSig = sig ? sig.length + ':' + [...sig].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) : '';
  $('home').classList.toggle('sq', !!q);
  const keep = S.qKeep && S.hitSigLast === S.hitSig && !!q === !!prevList && !S.homeDirty;
  S.qKeep = false;
  S.hitSigLast = S.hitSig;
  // gleiche Treffer-Tage: Kalender bleibt stehen (kein Flackern), nur das Zählwerk zieht nach
  if (keep) {
    if (isDesktop()) renderSide(true);
    else hmStats();
  } else {
    S.litPrev = prevDays && allHits ? prevDays : null;
    renderWeek();
    renderSide();
    setTimeout(() => {
      S.litPrev = null;
    }, 0);
  }
  // Liste nur neu aufbauen, wenn sich etwas geändert hat (spart Ruckler beim Zurückgehen)
  const L = $('list');
  let listHTML;
  if (q) {
    // Suche am Mac: Treffer erscheinen direkt in der Seitenleiste
    const hits = allHits.slice(0, 300);
    S.deskHits = hits;
    let pv = null,
      html = hits.length
        ? '<div class="hitcount kicker">' + allHits.length + ' Treffer insgesamt</div>'
        : '' + troubleHTML('Dazu steht hier noch nichts.', 'Suche leeren', 'clearq') + '',
      last = '';
    for (const e of hits) {
      const mk = e.date.slice(0, 7);
      if (mk !== last) {
        const d = parseKey(e.date);
        html +=
          (last ? '</div>' : '') +
          '<div class="mgroup"><div class="sep kicker" data-month="' +
          mk +
          '">' +
          MONTHS[d.getMonth()] +
          ' ' +
          d.getFullYear() +
          '</div>';
        last = mk;
        pv = null;
      }
      html += rowHTML(e, pv);
      pv = e;
    }
    if (last) html += '</div>';
    listHTML = html;
  } else if (!shown.length) {
    listHTML =
      '<p class="emptylist">Noch leer – schreib heute den ersten Eintrag oder hol dir deine alten aus Day One.</p>';
  } else {
    let html = '',
      lastMonth = '',
      pv = null;
    const curMonth = t.getFullYear() + '-' + pad(t.getMonth() + 1);
    for (let i = 0; i < shown.length; i++) {
      const e = shown[i],
        mk = e.date.slice(0, 7);
      if (mk !== lastMonth) {
        html += (lastMonth ? '</div>' : '') + '<div class="mgroup">';
        if (mk !== curMonth || lastMonth) {
          const d = parseKey(e.date);
          html +=
            '<div class="sep kicker" data-month="' +
            mk +
            '">' +
            MONTHS[d.getMonth()] +
            ' ' +
            d.getFullYear() +
            '</div>';
        }
        lastMonth = mk;
        pv = null;
      }
      html += rowHTML(e, pv);
      pv = e; // gleicher Tag: weitere Karten zeigen nur die Uhrzeit und rücken näher heran
    }
    listHTML = html + (lastMonth ? '</div>' : '');
  }
  let head = '';
  if (S.dsearch && !q && !isDesktop() && S.entries.length)
    head = chipsHTML() + '<p class="qhint">Titel und Text werden durchsucht.</p>'; // iPhone: Vorschläge über der Liste
  const noToday = !S.dsearch && !S.byDate.has(keyOf(t));
  if (noToday && !isDesktop()) head = todayCardHTML(t) + head; // iPhone: Karte oben in der Liste
  // schreiben-6: Mac ohne Heute-Kasten im Kalender – der Kalender steht „clean“, das neue Blatt rechts ist die
  // Einladung (Live-Zeile, siehe liveRow)
  if (head + listHTML !== S.listHTML) {
    // P · Safari: Suche auf/zu ändert nur den Kopf der Liste (Heute-Karte ⇄ Vorschläge) – dann nur ihn tauschen
    // statt alle Karten neu zu bauen (1. Bild im Tipp)
    if (listHTML === S.listBody && S.listHeadN != null && L.children.length >= S.listHeadN) {
      if (S.openRow) closeRow();
      const g0 = L.querySelector(':scope > .mgroup'),
        y0 = g0 ? g0.getBoundingClientRect().top : null;
      for (let i = 0; i < S.listHeadN; i++) L.firstElementChild.remove();
      if (head) L.insertAdjacentHTML('afterbegin', head);
      if (g0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // die Karten gleiten an den neuen Platz (Vorschläge der Suche, Heute-Karte), statt in einem Bild zu springen – nur transform
        const dy = y0 - g0.getBoundingClientRect().top;
        // neuer Kopf erscheint erst, wenn die Karten Platz gemacht haben (sonst schien er durch die halbdurchsichtige erste Karte)
        if (dy < -0.5)
          for (let i = 0, h = L.firstElementChild; h && h !== g0 && i < 8; i++, h = h.nextElementSibling)
            h.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], {
              duration: 550,
              easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)'
            });
        if (Math.abs(dy) > 0.5)
          for (const e of L.querySelectorAll(':scope > .mgroup')) {
            const r = e.getBoundingClientRect();
            if (r.bottom < -Math.abs(dy) || r.top > innerHeight + Math.abs(dy)) continue;
            e.animate([{ transform: 'translate3d(0,' + dy.toFixed(1) + 'px,0)' }, { transform: 'none' }], {
              duration: 550,
              easing: 'cubic-bezier(0.32, 0.72, 0, 1)'
            });
          }
      }
    } else {
      const fl = isDesktop() && S.liveFlip ? listFlipStart(L) : null;
      S.liveFlip = null;
      L.innerHTML = head + listHTML;
      if (fl) listFlipRun(L, fl);
    }
    const tp = document.createElement('template');
    tp.innerHTML = head;
    S.listHTML = head + listHTML;
    S.listBody = listHTML;
    S.listHeadN = tp.content.children.length;
  }
  markCurrentRow();
  S.homeDirty = false;
  if (S.updateHomeTitle) S.updateHomeTitle();
}
function weekStart(off) {
  const t = today();
  const d = new Date(t);
  d.setDate(t.getDate() - mondayIdx(t) + off * 7);
  return d;
}
function weekPanelHTML(off) {
  const mon = weekStart(off);
  let h = '<div class="weekpanel">';
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const st = dayState(d);
    h +=
      '<button class="wday ' +
      st +
      (keyOf(d) === keyOf(today()) ? ' is-now' + (isDesktop() ? '' : ' is-sel') : '') +
      '" data-act="day" data-key="' +
      keyOf(d) +
      '"' +
      dayAria(d, !isDesktop() && keyOf(d) === keyOf(today())) +
      '><span class="wd">' +
      WD[i] +
      '</span><span class="dot">' +
      d.getDate() +
      '</span></button>';
  }
  return h + '</div>';
}
function renderWeek() {
  if (!isDesktop()) {
    renderHomeMonth();
    return;
  }
  const off = S.weekOff,
    t = today(),
    mon = weekStart(off),
    sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  // Donnerstag bestimmt den Monat
  const ref = off === 0 ? t : new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3);
  S.weekTitle = MONTHS[ref.getMonth()] + '|' + ref.getFullYear();
  if (S.updateHomeTitle) S.updateHomeTitle();
  else $('homeTitle').innerHTML = titleHTML(MONTHS[ref.getMonth()], ref.getFullYear());
  $('weektrack').innerHTML = weekPanelHTML(off - 1) + weekPanelHTML(off) + weekPanelHTML(off + 1);
  resetTrack($('weektrack'));
  const end = sun < t ? sun : t;
  const elapsed = mon > t ? 0 : Math.round((end - mon) / 864e5) + 1;
  setCount($('weekCount'), elapsed ? countRange(mon, end) : 0, elapsed);
  $('weekStat').classList.toggle('is-empty', !elapsed);
  setAway($('weekAway'), awayText('week', off));
  setPill($('wkTodayBtn'), off !== 0 && !S.toTodayWk, off > 0);
}
function setPill(b, on, future) {
  // Heute-Kapsel (iPhone wie Mac): öffnet sich nur außerhalb des aktuellen Zeitraums, der Pfeil Richtung heute leuchtet
  b.classList.toggle('on', on);
  b.tabIndex = on ? 0 : -1;
  if (on) {
    b.classList.toggle('dir-l', future);
    b.classList.toggle('dir-r', !future);
  }
}
/* iPhone: „Heute“ blättert wie am Mac als Daumenkino durch die Zeiträume dazwischen, die letzte Seite landet normal,
   dann läuft ein feiner Ring um den heutigen Tag. steps = Abstand, frame(k) zeigt den Zeitraum k Schritte
   weiter, land() gleitet zur letzten Seite. */
function flipTrack(tr, steps, dir, frame, land) {
  if (trackBusy) return;
  const inner = steps - 1;
  if (inner < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (inner > 0) frame(inner);
    land();
    return;
  }
  trackBusy = true;
  const count = Math.min(inner, 14),
    ks = [];
  let i = 0;
  for (let j = 1; j <= count; j++) {
    const k = Math.round((j * inner) / count);
    if (!ks.includes(k)) ks.push(k);
  }
  (function next() {
    if (i >= ks.length) {
      trackBusy = false;
      land();
      return;
    }
    const gap = [110, 80, 62][i] || 50,
      speed = Math.min(1, (110 - gap) / 60);
    frame(ks[i]);
    const p = tr.children[1],
      targets = [...p.querySelectorAll('.dot')];
    const kf = [
      {
        opacity: 0.25,
        transform: 'translate3d(' + dir * 9 + 'px,0,0)',
        filter: 'blur(' + (0.4 + 1.6 * speed).toFixed(2) + 'px)'
      },
      { opacity: 1, transform: 'none', filter: 'blur(0)' }
    ];
    targets.forEach((el) =>
      el.animate(kf, { duration: Math.round(gap * 1.6), easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' })
    );
    i++;
    setTimeout(next, gap);
  })();
}
function pulseToday(tr) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const panel = tr.children[1];
  if (!panel) return;
  const dot = panel.querySelector('[data-key="' + keyOf(today()) + '"] .dot');
  if (!dot) return;
  Promise.all(dot.getAnimations().map((a) => a.finished.catch(() => {}))).then(() => {
    // erst wenn die Welle den Tag abgesetzt hat
    if (!dot.isConnected) return;
    const ring = document.createElement('span');
    ring.className = 'todaypulse';
    if (dot.matches('.yz i')) {
      ring.style.position = 'absolute';
      dot.style.position = 'relative';
    }
    dot.appendChild(ring);
    ring.animate(
      [
        { transform: 'scale(1)', opacity: 0.6 },
        { transform: 'scale(2)', opacity: 0 }
      ],
      { duration: 820, delay: 120, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'both' }
    ).onfinish = () => ring.remove();
  });
}
function weekToToday() {
  // iPhone: Heute – eingeklappt durch die Wochen, aufgeklappt durch die Monate (Daumenkino), danach läuft der Ring einmal um heute
  if (trackBusy || isDesktop()) return;
  const t = today(),
    tk = keyOf(t),
    col = hmCollapsed(),
    st = S.hm,
    tr = $('weektrack');
  const done = () => {
    S.toTodayWk = false;
    hmPill();
    pulseToday(tr);
  };
  if (col) {
    const cur = st.sel ? parseKey(st.sel) : hmGridStart(st.y, st.m),
      n = Math.round((hmMonday(t) - hmMonday(cur)) / (7 * 864e5)),
      dir = Math.sign(n);
    if (!dir) {
      hmSelect(tk);
      hmPill();
      setTimeout(() => pulseToday(tr), 200);
      return;
    }
    S.toTodayWk = true;
    hmPill();
    flipTrack(
      tr,
      Math.abs(n),
      dir,
      (k) => {
        S.hm = hmStepWeeks(cur, dir * k);
        renderHomeMonth();
      },
      () => {
        S.hm = hmStepWeeks(t, -dir);
        renderHomeMonth();
        hmMove(dir, done, true);
      }
    );
    return;
  }
  const n = t.getFullYear() * 12 + t.getMonth() - (st.y * 12 + st.m),
    dir = Math.sign(n);
  if (!dir) {
    hmSelect(tk);
    setTimeout(() => pulseToday(tr), 250);
    return;
  }
  const at = (k) => {
    const v = st.y * 12 + st.m + k,
      y = Math.floor(v / 12),
      m = ((v % 12) + 12) % 12;
    return { y, m, sel: y === t.getFullYear() && m === t.getMonth() ? tk : null };
  };
  S.toTodayWk = true;
  hmPill();
  flipTrack(
    tr,
    Math.abs(n),
    dir,
    (k) => {
      S.hm = at(dir * k);
      renderHomeMonth();
    },
    () => {
      S.hm = at(n - dir);
      renderHomeMonth();
      hmMove(dir, done, false);
    }
  );
}
function softIn(...els) {
  for (const el of els) {
    if (el.classList.contains('is-empty')) {
      el.style.transition = '';
      el.style.opacity = '';
      continue;
    }
    el.style.transition = '';
    el.style.opacity = '';
    el.classList.remove('soft-in');
    void el.offsetWidth;
    el.classList.add('soft-in');
  }
}
const trackX = (tr, extra) => Math.round(-tr.parentElement.clientWidth + (extra || 0)); // ganze Pixel = scharfe Schrift
function resetTrack(tr) {
  tr.style.transition = 'none';
  tr.style.transform = 'translate3d(' + trackX(tr) + 'px,0,0)';
}
let trackBusy = false;
function slideTrack(tr, dir, done, ms) {
  // dir +1 = weiter (nach links schieben)
  if (trackBusy) return;
  trackBusy = true;
  const d = Math.round(ms || 340);
  tr.style.transition = 'transform ' + d + 'ms cubic-bezier(0.2, 0.8, 0.2, 1)';
  tr.style.transform = 'translate3d(' + (dir > 0 ? 2 * trackX(tr) : 0) + 'px,0,0)';
  setTimeout(() => {
    trackBusy = false;
    done();
  }, d + 10);
}
function shiftWeek(dir, ms) {
  if (!isDesktop()) {
    weekMove(dir);
    return;
  }
  slideTrack(
    $('weektrack'),
    dir,
    () => {
      S.weekOff += dir;
      renderWeek();
    },
    ms
  );
}
/* iPhone-Startseite: Monat (aufgeklappt) oder Woche (eingeklappt) wechselt wie am Mac (sideMove): Wochentage bleiben stehen,
   der alte Inhalt gleitet als Geist 12px weg (0,22s, blur 2px, gestaffelt 14ms), die neuen Tage kommen gleichzeitig als Welle
   (16px, 0,6s --sheet, 80 + Reihenfolge × 28ms) – nie eine Lücke. Hat der Finger die Tage schon verschoben
   (--dx/--do), startet die Welle dort. */
const HM_CH = 240; // Weg beim Einklappen: sechs Zeilen à 48px werden zu einer
const hmMonday = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - mondayIdx(x));
  return x;
};
const hmGridStart = (y, m) => hmMonday(new Date(y, m, 1));
const hmRows = (y, m) => Math.ceil((mondayIdx(new Date(y, m, 1)) + daysIn(y, m)) / 7);
function hmRowOf(y, m, key) {
  if (!key) return 0;
  const r = Math.floor(Math.round((parseKey(key) - hmGridStart(y, m)) / 864e5) / 7);
  return r >= 0 && r < hmRows(y, m) ? r : 0;
}
// Donnerstag bestimmt den Monat
function hmStepWeeks(base, n) {
  const b = new Date(base);
  b.setDate(b.getDate() + 7 * n);
  const th = hmMonday(b);
  th.setDate(th.getDate() + 3);
  return { y: th.getFullYear(), m: th.getMonth(), sel: keyOf(b) };
}
function hmNext(dir, col, st) {
  st = st || S.hm;
  if (col) return hmStepWeeks(st.sel ? parseKey(st.sel) : hmGridStart(st.y, st.m), dir);
  let y = st.y,
    m = st.m + dir;
  if (m < 0) {
    m = 11;
    y--;
  } else if (m > 11) {
    m = 0;
    y++;
  }
  const t = today();
  return { y, m, sel: y === t.getFullYear() && m === t.getMonth() ? keyOf(t) : null };
}
const hmCollapsed = () => (S.hp == null ? 1 : S.hp) > 0.5;
function hmAway(col) {
  // „Heute“-Kapsel: nur wenn man woanders ist
  const st = S.hm,
    t = today();
  if (st.y !== t.getFullYear() || st.m !== t.getMonth()) return true;
  return !!(col && st.sel && hmRowOf(st.y, st.m, st.sel) !== hmRowOf(st.y, st.m, keyOf(t)));
}
function hmPill() {
  const col = hmCollapsed(),
    st = S.hm,
    t = today();
  const fut = col && st.sel ? parseKey(st.sel) > t : st.y * 12 + st.m > t.getFullYear() * 12 + t.getMonth();
  const away = hmAway(col) && !S.toTodayWk;
  setPill($('wkTodayBtn'), away, fut);
  const mi = $('wkMini'),
    on = away && $('weekwrap').classList.contains('pinned');
  mi.classList.toggle('on', on);
  mi.tabIndex = on ? 0 : -1;
  mi.classList.toggle('dir-r', !fut);
}
function monthPanelHTML(st) {
  const g0 = hmGridStart(st.y, st.m),
    rows = hmRows(st.y, st.m),
    sr = hmRowOf(st.y, st.m, st.sel),
    tk = keyOf(today());
  // bewegung-2: Zeile der Auswahl + Weg des Vorhangs (styles.css .mday)
  let h = '<div class="mpanel" style="--sr:' + sr + ';--mvh:' + (rows - 1) * 48 + 'px">';
  for (let i = 0; i < rows * 7; i++) {
    const d = new Date(g0);
    d.setDate(g0.getDate() + i);
    const k = keyOf(d),
      r = Math.floor(i / 7);
    h +=
      '<button class="mday ' +
      dayState(d) +
      (d.getMonth() !== st.m ? ' out' : '') +
      (r === sr ? ' srow' : '') +
      (k === tk ? ' is-now' : '') +
      (k === st.sel ? ' is-sel' : '') +
      '" style="--r:' +
      r +
      '" data-act="day" data-key="' +
      k +
      '"' +
      dayAria(d, k === st.sel) +
      '><span class="dot">' +
      d.getDate() +
      '</span></button>';
  }
  return h + '</div>';
}
/* Jahreslinie: Kupfer „bis heute“ (--yp) und heller Abschnitt für den gezeigten Monat (.ym, nur transform: --mx
   = Beginn, --ms = Länge, je in Monaten à 31 Tagen; --yd = Tage des Jahres) */
const yDays = (y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);
function updateYearLine() {
  const now = new Date(Date.now() - DAY_SHIFT),
    y = now.getFullYear(),
    y0 = new Date(y, 0, 1),
    days = yDays(y); // Tag wechselt um 4 Uhr
  const doy = Math.floor((now - y0) / 864e5) + 1,
    yp = (((now - y0) / 864e5 / days) * 100).toFixed(2) + '%';
  document.querySelectorAll('.yline').forEach((l) => {
    l.style.setProperty('--yp', yp);
    l.title = 'Tag ' + doy + ' von ' + days;
  });
}
const YM = { y: null, m: 0, linked: false, k: '' };
const ymBox = (y, m) => ({
  y,
  s: Math.round((new Date(y, m, 1) - new Date(y, 0, 1)) / 864e5),
  n: daysIn(y, m),
  d: yDays(y)
});
function ymApply(s, n, d, o) {
  // nur schreiben, wenn sich etwas ändert (kein Layout, nur Variablen); o = Deckkraft des Abschnitts
  if (o == null) o = 1;
  const k = s.toFixed(3) + '|' + n.toFixed(3) + '|' + d + '|' + o.toFixed(3);
  if (k === YM.k) return;
  YM.k = k;
  document.querySelectorAll('.yline').forEach((l) => {
    l.style.setProperty('--mx', (s / 31).toFixed(4));
    l.style.setProperty('--ms', (n / 31).toFixed(4));
    l.style.setProperty('--yd', d);
    l.style.setProperty('--mo', o.toFixed(3));
  });
}
// Jahreswechsel ohne Zeit-Übergang: der Abschnitt blendet am alten Platz aus (Kopie mit eingefrorenen Werten), am
// neuen ein – er fährt nicht quer über die Linie
function ymGhost() {
  document.querySelectorAll('.yline').forEach((l) => {
    const m = l.querySelector('.ym');
    if (!m || !m.animate) return;
    const cs = getComputedStyle(l),
      g = m.cloneNode(false);
    g.classList.add('ymx');
    g.setAttribute('aria-hidden', 'true');
    for (const v of ['--mx', '--ms', '--yd'])
      g.style.setProperty(v, l.style.getPropertyValue(v) || cs.getPropertyValue(v));
    g.style.setProperty('--mo', '1');
    l.appendChild(g);
    const t = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t2')) * 1000 || 280;
    g.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: t,
      easing: 'cubic-bezier(0.2,0.7,0.2,1)',
      fill: 'forwards'
    }).finished.then(
      () => g.remove(),
      () => g.remove()
    );
    m.classList.add('ymj');
    m.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], {
      duration: t * 1.6,
      easing: 'cubic-bezier(0.2,0.7,0.2,1)'
    }).finished.then(
      () => m.classList.remove('ymj'),
      () => m.classList.remove('ymj')
    );
  });
}
function yMonthShow(y, m) {
  // gezeigter Monat (iPhone: Kopf, Mac: Seitenleiste) – gleitet per Zeit-Übergang an den neuen Platz, über eine Jahresgrenze per Überblendung
  const was = YM.y;
  YM.y = y;
  YM.m = m;
  if (YM.linked) return;
  const b = ymBox(y, m);
  if (was != null && was !== y && YM.k) ymGhost();
  ymApply(b.s, b.n, b.d, 1);
}
function yMonthLink(cur, next, p) {
  // an die Scrollposition gekoppelt (ohne Zeit-Übergang); cur = null löst die Kopplung
  const on = !!cur,
    ls = document.querySelectorAll('.yline');
  if (!on) {
    if (YM.linked) {
      YM.linked = false;
      ls.forEach((l) => {
        l.classList.remove('ymL');
      });
      if (YM.y != null) {
        YM.k = '';
        yMonthShow(YM.y, YM.m);
      }
    }
    return;
  }
  const pm = (lb) => {
    const [mn, yy] = lb.split('|'),
      m = MONTHS.indexOf(mn);
    return m < 0 ? null : ymBox(+yy, m);
  };
  const a = pm(cur);
  if (!a) return;
  const b = (next && pm(next)) || a,
    q = next ? p : 0;
  if (!YM.linked) {
    YM.linked = true;
    ls.forEach((l) => l.classList.add('ymL'));
  }
  // Jahresgrenze: nicht quer fahren, am alten Platz aus-, am neuen einblenden
  if (a.y !== b.y) {
    if (q < 0.5) ymApply(a.s, a.n, a.d, 1 - 2 * q);
    else ymApply(b.s, b.n, b.d, 2 * q - 1);
    return;
  }
  ymApply(a.s + (b.s - a.s) * q, a.n + (b.n - a.n) * q, a.d, 1);
}
function renderHomeMonth(lazy) {
  // Monat als Startseite: drei Felder (vorher · jetzt · nachher), eingeklappt sind es Wochen
  const hm = S.hm,
    col = hmCollapsed();
  S.hmLate = false; // aufgeschobene Monatsfelder (Jahr blättern) sind hiermit nachgezogen
  hmStats();
  yMonthShow(hm.y, hm.m);
  if (S.updateHomeTitle) S.updateHomeTitle();
  else $('homeTitle').innerHTML = titleHTML(MONTHS[hm.m], hm.y);
  const tr = $('weektrack'),
    side = (o) => monthPanelHTML(hmNext(o, col)),
    mid = monthPanelHTML(hm),
    html = side(-1) + mid + side(1);
  // P · Safari: gleicher Inhalt = nicht neu bauen (z. B. Zurück aus einem Eintrag: renderHome läuft im Tipp, 126
  // Tage neu + erzwungenes Layout kosteten das 1. Bild)
  const mp0 = tr.children[1],
    same =
      html === S.hmHTML &&
      tr.children.length === 3 &&
      !S.yr &&
      !S.yrT &&
      !mp0.classList.contains('zmo') &&
      !mp0.classList.contains('dragging') &&
      mp0.style.visibility !== 'hidden';
  clearTimeout(renderHomeMonth.t);
  if (!same && lazy && !S.yr && !S.yrT) {
    // mitten im Wechsel (hmMove): nur das sichtbare Feld bauen, die Nachbarn (außerhalb des Bildes) kommen nach der Welle
    tr.innerHTML = '<div class="mpanel"></div>' + mid + '<div class="mpanel"></div>';
    S.hmHTML = null;
    resetTrack(tr);
    renderHomeMonth.t = setTimeout(() => {
      if (S.hm !== hm || S.yr || S.yrT || tr.children.length !== 3 || tr.children[0].firstChild) return;
      const a = side(-1),
        b = side(1);
      tr.children[0].outerHTML = a;
      tr.children[2].outerHTML = b;
      S.hmHTML = monthPanelHTML(S.hm) === mid ? a + mid + b : null;
    }, 760); // Mitte inzwischen an Ort und Stelle geändert (hmSelect): Merker verwerfen
  } else if (!same) {
    tr.innerHTML = html;
    S.hmHTML = html;
    resetTrack(tr);
  }
  // nach einem Schieben (reduzierte Bewegung) trotzdem zurück auf die Mitte
  else if (tr.style.transition !== 'none') resetTrack(tr);
  const hch = (hmRows(hm.y, hm.m) - 1) * 48;
  if (S.hch !== hch) {
    const was = S.hch,
      w = $('weekwrap');
    S.hch = hch;
    if (
      was != null &&
      S.mOpen &&
      !S.yr &&
      !$('home').classList.contains('ylock') &&
      !isDesktop() &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      w.animate
    ) {
      // andere Zeilenzahl: Höhe sofort (kein Layout je Bild), die Liste gleitet per transform an den neuen Platz
      w.style.transition = 'none';
      w.style.setProperty('--hch', hch + 'px');
      void w.offsetHeight;
      requestAnimationFrame(() => {
        w.style.transition = '';
      });
      for (const el of [document.querySelector('#home > .herorest'), $('list')])
        if (el)
          el.animate([{ translate: '0 ' + (was - hch) + 'px' }, { translate: '0 0' }], {
            duration: 550,
            easing: 'cubic-bezier(0.32, 0.72, 0, 1)'
          });
    } else w.style.setProperty('--hch', hch + 'px');
    // nur der offene Monat braucht die Höhe (gleitet per --sheet); in der Woche bleibt alles stehen
  }
  // im Jahr: die Woche steht (per CSS ausgeblendet) bereit und kommt beim Schließen mit der Welle zurück (bewegung-5, kein Zoom mehr)
  if (S.yr) yrPhoneLayer();
  else yrIdle();
}
function hmSelect(k) {
  // Auswahl ohne Neuaufbau: der Ring (eigene Ebene) blendet am neuen Tag ein und am alten aus
  S.hm.sel = k;
  S.hmHTML = null; // Felder werden hier an Ort und Stelle geändert: der nächste renderHomeMonth baut sicher neu
  const panel = $('weektrack').children[1];
  if (!panel) return;
  const sr = hmRowOf(S.hm.y, S.hm.m, k);
  panel.style.setProperty('--sr', sr);
  panel.querySelectorAll('.mday').forEach((c) => {
    markSel(c, c.dataset.key === k);
    c.classList.toggle('srow', +c.style.getPropertyValue('--r') === sr);
  });
  const col = hmCollapsed();
  // offener Monat: die Nachbarmonate hängen nicht an der Auswahl – nicht neu bauen (spart Aufbau + Stil von 2 × 42
  // Tagen bei jedem Tipp und nach dem Schließen eines Eintrags)
  if (!col) return;
  for (const [i, o] of [
    [0, -1],
    [2, 1]
  ])
    if ($('weektrack').children[i]) $('weektrack').children[i].outerHTML = monthPanelHTML(hmNext(o, col));
}
function hmPick(k) {
  // Tipp auf einen Tag: auswählen; ist er schon gewählt, öffnet das zweite Tippen den Tag
  if (trackBusy) return;
  // heute: gleich öffnen (Eintrag oder neues Blatt)
  if (k === keyOf(today())) {
    if (S.byDate.has(k)) deskFade(() => openDay(k), S.byDate.get(k)[0].id);
    else newEntry();
    return;
  }
  if (S.hm.sel === k) {
    deskFade(() => openDay(k), (S.byDate.get(k) || [{}])[0].id || 'draft' + k);
    return;
  }
  hmSelect(k);
  hmPill();
  haptic();
}
function weekMove(dir, after) {
  hmMove(dir, after, hmCollapsed());
}
function hmFollow(k) {
  // zurück aus einem Eintrag: die Auswahl geht auf dessen Tag – eingeklappt (andere Woche) mit Daumenkino/Welle, aufgeklappt im Monat
  if (isDesktop() || !k || S.hm.sel === k || trackBusy || S.yr || S.stack[S.stack.length - 1] !== 'home') return;
  const d = parseKey(k),
    st = S.hm,
    tr = $('weektrack');
  if (hmCollapsed()) {
    const cur = st.sel ? parseKey(st.sel) : hmGridStart(st.y, st.m),
      n = Math.round((hmMonday(d) - hmMonday(cur)) / (7 * 864e5)),
      dir = Math.sign(n);
    if (!dir) {
      hmSelect(k);
      hmPill();
      return;
    }
    // Zwischenstand setzt den Titel nicht (sonst wischte „November“ über „Dezember“ zurück zu „November“)
    const keep = st.sel,
      land = () => {
        S.hm = hmStepWeeks(d, -dir);
        S.titleHold = true;
        renderHomeMonth();
        S.titleHold = false;
        // …und auch keinen Ring: der Zwischenstand rechnet mit „Ziel ± 7 Tage“, der Ring stand dann kurz auf dem
        // falschen Tag (z. B. 6. statt 29.)
        const pn = tr.children[1];
        if (pn) pn.querySelectorAll('.mday').forEach((c) => markSel(c, c.dataset.key === keep));
        hmMove(dir, null, true);
      };
    if (Math.abs(n) >= 2)
      flipTrack(
        tr,
        Math.abs(n),
        dir,
        (j) => {
          S.hm = hmStepWeeks(cur, dir * j);
          renderHomeMonth();
        },
        land
      );
    else land();
    return;
  }
  const n = d.getFullYear() * 12 + d.getMonth() - (st.y * 12 + st.m),
    dir = Math.sign(n);
  if (!dir) {
    hmSelect(k);
    hmPill();
    return;
  }
  const at = (j) => {
    const v = st.y * 12 + st.m + j;
    return { y: Math.floor(v / 12), m: ((v % 12) + 12) % 12, sel: null };
  };
  const land = () => {
    S.hm = at(n - dir);
    S.titleHold = true;
    renderHomeMonth();
    S.titleHold = false;
    hmMove(
      dir,
      () => {
        hmSelect(k);
        hmPill();
      },
      false
    );
  };
  if (Math.abs(n) >= 2)
    flipTrack(
      tr,
      Math.abs(n),
      dir,
      (j) => {
        S.hm = at(dir * j);
        renderHomeMonth();
      },
      land
    );
  else land();
}
function hmMove(dir, after, col) {
  const tr = $('weektrack');
  if (trackBusy) return;
  const nx = hmNext(dir, col);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const p = tr.children[1];
    if (p) {
      p.classList.remove('dragging');
      p.style.removeProperty('--dx');
      p.style.removeProperty('--do');
    }
    slideTrack(
      tr,
      dir,
      () => {
        S.hm = nx;
        renderHomeMonth();
        if (after) after();
      },
      400
    );
    return;
  }
  trackBusy = true;
  const vp = tr.parentElement,
    old = tr.children[1];
  const dx = parseFloat(old.style.getPropertyValue('--dx')) || 0,
    dop = old.style.getPropertyValue('--do') ? parseFloat(old.style.getPropertyValue('--do')) : 1;
  const clone = old.cloneNode(true);
  clone.classList.remove('dragging');
  clone.style.removeProperty('--dx');
  clone.style.removeProperty('--do');
  // Geist ist nicht mehr das 2. Feld (--p käme sonst aus --ps = 1: nur die Wochenzeile bliebe, der Rest des Monats
  // verschwand im ersten Bild)
  clone.style.setProperty('--p', getComputedStyle(old).getPropertyValue('--p').trim() || '1');
  const ghost = document.createElement('div');
  ghost.className = 'morphghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.appendChild(clone);
  vp.appendChild(ghost);
  // bewegung-1: offener Monat = laufende Welle Spalte für Spalte, Monatswort rollt, Zählzeile überblendet; die
  // Woche (Daumenkino/Welle) bleibt wie sie ist
  const wave = !col;
  // Titel sofort (hmFollow setzt davor schon den Zwischenstand – der darf kein Bild lang stehen)
  if (!S.listLinked) {
    if (wave) rollTitle(MONTHS[nx.m] + '|' + nx.y, dir);
    else animTitle(MONTHS[nx.m] + '|' + nx.y, dir);
  }
  if (wave) {
    const st = $('weekStat');
    st.classList.add('mxf');
    clearTimeout(st._mxf);
    st._mxf = setTimeout(() => st.classList.remove('mxf'), 720);
  }
  S.hm = nx;
  // P · Safari: Bewegung sofort starten (Geist gleitet auf seiner Ebene weg, Titel wischt), den neuen Monat erst
  // im übernächsten Bild bauen – das erste Bild nach dem Wisch
  // trägt so nur den Geist; die Welle behält ihren Zeitplan (Verzögerung minus der Zeit, die das Bauen gedauert
  // hat, notfalls negativ = schon unterwegs).
  const t0 = performance.now(),
    E = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const cells = (p) =>
    [...p.querySelectorAll('.mday')]
      .map((c, i) => ({
        dot: c.querySelector('.dot'),
        col: i % 7,
        row: Math.floor(i / 7),
        vis: c.classList.contains('srow')
      }))
      .filter((c) => c.dot && (!col || c.vis));
  // Welle: nur die Spalte zählt (weiter: Montag zuerst, zurück: Sonntag zuerst)
  const order = (c) => (dir > 0 ? c.col : 6 - c.col) + (wave ? 0 : c.row * 0.35);
  for (const c of cells(clone)) {
    // alte Tage: Welle 0,20 s je Spalte, Start i · 45 ms, ab dem Versatz des Fingers (kein Sprung zurück)
    const from = 'translate3d(' + dx + 'px,0,0)',
      tx = 'translate3d(' + (dx - dir * (wave ? 10 : 12)) + 'px,0,0)';
    c.dot.animate(
      [
        { opacity: dop, transform: from },
        { opacity: 0, transform: tx }
      ],
      {
        duration: wave ? 200 : 160,
        delay: order(c) * (wave ? 45 : 14),
        easing: 'cubic-bezier(0.4, 0, 1, 1)',
        fill: 'both'
      }
    );
  }
  old.style.visibility = 'hidden'; // der Geist liegt deckungsgleich darüber; das alte Feld verschwindet beim Neubau
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      // zwei Bilder: das erste zeigt den Geist, gebaut wird im zweiten
      if (S.hm !== nx) return; // inzwischen anders gebaut (z. B. reduzierte Bewegung, Neuaufbau von außen)
      renderHomeMonth(true);
      const np = tr.children[1],
        lag = performance.now() - t0;
      for (const c of cells(np)) {
        // neue Tage: Welle 0,35 s je Spalte, Start 90 ms + i · 45 ms (Ende ≈ 0,71 s)
        const tx = 'translate3d(' + dir * (wave ? 14 : 16) + 'px,0,0)';
        c.dot.animate(
          [
            { opacity: 0, transform: tx },
            { opacity: 1, transform: 'none' }
          ],
          wave
            ? { duration: 350, delay: 90 + order(c) * 45 - lag, easing: E, fill: 'backwards' }
            : { duration: 550, delay: 80 + order(c) * 28 - lag, easing: E, fill: 'backwards' }
        );
      }
    })
  );
  if (after) setTimeout(after, 280);
  setTimeout(() => {
    ghost.remove();
    trackBusy = false;
  }, 720);
}
const CAM =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>';
// zugang-12: Datum und Anfang des Textes
const rowLabel = (e, t) => {
  const d = parseKey(e.date);
  return (
    WDLONG[d.getDay()] +
    ', ' +
    d.getDate() +
    '. ' +
    MONTHS[d.getMonth()] +
    (t ? ': ' + (t.length > 90 ? t.slice(0, 90).replace(/\s+\S*$/, '') + ' …' : t) : '')
  );
};
function rowHTML(e, prev) {
  // prev: Eintrag davor – gleicher Tag: nur Uhrzeit
  const d = parseKey(e.date),
    c = new Date(e.created),
    np = (e.photos || []).length;
  const day = prev ? (prev.date === e.date ? ' cont' : ' newday') : '';
  const meta = np ? '<span class="mt"><span class="ph">' + CAM + np + '</span></span>' : ''; // Fotos
  const x = cardExcerpt(e);
  return (
    '<button class="row' +
    day +
    '" data-act="open" data-id="' +
    esc(e.id) +
    '" data-date="' +
    esc(e.date) +
    '" aria-label="' +
    esc(rowLabel(e, x.t)) +
    '"><span class="d"><span class="n">' +
    d.getDate() +
    '</span><span class="wd">' +
    WD[mondayIdx(d)] +
    '</span><span class="tm">' +
    pad(c.getHours()) +
    ':' +
    pad(c.getMinutes()) +
    '</span></span><span class="tx"><span class="ex' +
    (x.sal ? ' sal' : '') +
    '">' +
    esc(x.t) +
    '</span>' +
    meta +
    '</span></button>'
  );
}
/* schreiben-6 · Live-Zeile (Mac): Mit dem ersten Zeichen im neuen Blatt erscheint oben in der Liste die Karte
   für heute, die anderen gleiten
   Platz machen (FLIP, nur transform/opacity – kein height-Übergang, Energiesparmodus-fest); leer getippt geht
   sie wieder, die anderen rücken nach.
   Beim Schreiben spiegelt sie live den Anfang des Eintrags (liveRow, aus onEdit). */
function listFlipStart(L) {
  // Lage der sichtbaren Karten vor dem Neuaufbau
  const lr = L.getBoundingClientRect(),
    m = new Map();
  for (const r of L.querySelectorAll('.row[data-id], .sep')) {
    const b = r.getBoundingClientRect();
    if (b.bottom < lr.top - 40 || b.top > lr.bottom + 40) continue;
    m.set(r.dataset.id || 'm' + r.dataset.month, b.top);
  }
  return { m, id: S.liveFlip };
}
function listFlipRun(L, fl) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lr = L.getBoundingClientRect(),
    EZ = cssVar('--sheet') || 'cubic-bezier(0.32, 0.72, 0, 1)';
  for (const r of L.querySelectorAll('.row[data-id], .sep')) {
    const b = r.getBoundingClientRect();
    if (b.bottom < lr.top - 40 || b.top > lr.bottom + 40) continue;
    const k = r.dataset.id || 'm' + r.dataset.month,
      y0 = fl.m.get(k);
    // neue Karte: wächst aus der Kante darüber
    if (y0 == null) {
      if (k === fl.id)
        r.animate(
          [
            { opacity: 0, transform: 'translateY(-6px)' },
            { opacity: 0, offset: 0.2 },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 550, easing: EZ }
        );
      continue;
    }
    const dy = y0 - b.top;
    if (Math.abs(dy) > 0.5)
      r.animate([{ transform: 'translateY(' + dy.toFixed(1) + 'px)' }, { transform: 'none' }], {
        duration: 550,
        easing: EZ
      });
  }
}
function liveRow(e) {
  // Text der Karte im Schreiben nachführen (nur dieser eine Knoten, keine Messung); true = die Karte ist da und stimmt
  if (!isDesktop() || !e || !e.id) return false;
  const r = document.querySelector('#list .row[data-id="' + CSS.escape(e.id) + '"] .ex');
  if (!r) return false;
  const x = cardExcerpt(e);
  if (r.textContent !== x.t) {
    r.textContent = x.t;
    r.closest('.row').setAttribute('aria-label', rowLabel(e, x.t));
  }
  r.classList.toggle('sal', !!x.sal);
  return true;
}
function markCurrentRow() {
  document.querySelectorAll('.row.is-current').forEach((r) => r.classList.remove('is-current'));
  if (!isDesktop()) return;
  const e = bandSeen();
  if (e && e.id) {
    const r = document.querySelector('#list .row[data-id="' + CSS.escape(e.id) + '"]');
    if (r) r.classList.add('is-current');
  }
}
function monthGridHTML(y, m, compact) {
  const first = new Date(y, m, 1);
  const lead = mondayIdx(first);
  const n = daysIn(y, m);
  const selKey = S.cur ? bandSeen().date : null;
  let h =
    '<div class="wdhead" aria-hidden="true">' +
    WD.map((w) => '<span>' + w + '</span>').join('') +
    '</div><div class="mgrid">';
  for (let i = 0; i < lead; i++) h += '<span class="cell"></span>';
  for (let d = 1; d <= n; d++) {
    const dt = new Date(y, m, d);
    const st = dayState(dt);
    const k = keyOf(dt);
    const sel =
      compact && isDesktop()
        ? k === selKey && S.stack[S.stack.length - 1] === 'entry'
          ? ' is-sel'
          : ''
        : !isDesktop() && k === keyOf(today())
          ? ' is-sel'
          : '';
    h +=
      '<button class="cell ' +
      st +
      sel +
      (k === keyOf(today()) ? ' is-now' : '') +
      '" data-act="day" data-key="' +
      k +
      '"' +
      dayAria(dt, !!sel) +
      '><span class="dot">' +
      d +
      '</span></button>';
  }
  return h + '</div>';
}
