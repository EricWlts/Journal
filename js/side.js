// Mac-Seitenleiste (Woche, Monat, Jahr)
'use strict';
/* Seitenleiste (Mac): Monat/Jahr mit eigenem Zustand */
const SIDE_ORDER = { week: 0, month: 1, year: 2 };
const weekOf = (d) => {
  const mon = new Date(d);
  mon.setHours(0, 0, 0, 0);
  mon.setDate(mon.getDate() - mondayIdx(mon));
  return Math.round((mon - weekStart(0)) / (7 * 864e5));
};
// Donnerstag bestimmt den Monat
const weekRef = (w) => {
  if (!w) return today();
  const mon = weekStart(w);
  return new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3);
};
function sidePeriod(o) {
  if (S.side.mode === 'week') return { w: S.side.w + o, y: S.side.y, m: S.side.m };
  let { y, m } = S.side;
  if (S.side.mode === 'month') {
    m += o;
    while (m < 0) {
      m += 12;
      y--;
    }
    while (m > 11) {
      m -= 12;
      y++;
    }
  } else y += o;
  return { y, m };
}
function awayText(mode, n) {
  // wie weit der gezeigte Zeitraum von heute weg ist (nur Zukunft)
  if (n <= 0) return '';
  if (mode === 'week') return n === 1 ? 'nächste Woche' : 'in ' + n + ' Wochen';
  if (mode === 'month') return n === 1 ? 'nächsten Monat' : 'in ' + n + ' Monaten';
  return n === 1 ? 'nächstes Jahr' : 'in ' + n + ' Jahren';
}
// Text bleibt beim Ausblenden stehen, damit nichts springt
function setAway(el, txt) {
  if (txt) el.textContent = txt;
}
const sideLW = () => $('scview').clientWidth || 456;
function renderSide(keepPanels) {
  if (!isDesktop()) return;
  const { mode, y, m, w } = S.side;
  const t = today();
  if (!keepPanels) {
    $('sctrack').innerHTML = [-1, 0, 1]
      .map((o) => {
        const p = sidePeriod(o);
        return mode === 'week'
          ? weekPanelHTML(p.w)
          : '<div class="calpanel">' +
              (mode === 'month'
                ? monthGridHTML(p.y, p.m, true)
                : S.lazyNb && o
                  ? ''
                  : yearLayerHTML(p.y, 'd', 'sidepick', sideLW())) +
              '</div>';
      })
      .join('');
    // Auswahlring auch nach dem Wochenwechsel (z. B. Sonntag) sofort wieder setzen
    resetTrack($('sctrack'));
    updateSideSel();
  }
  // Woche ⇄ Monat: Karte gleitet auf die neue Höhe (S)
  {
    const sc = $('sidecal'),
      wk = mode === 'week';
    if (sc.classList.contains('is-week') !== wk && S.calMorph) S.calMorph(() => sc.classList.toggle('is-week', wk));
    else sc.classList.toggle('is-week', wk);
  }
  $('sidecal').classList.toggle('is-year', mode === 'year');
  ySegSync();
  $('home').classList.toggle('side-week', mode === 'week');
  const ref = weekRef(w);
  if (mode !== 'year') yMonthShow(mode === 'week' ? ref.getFullYear() : y, mode === 'week' ? ref.getMonth() : m);
  S.sideTitle =
    mode === 'week'
      ? MONTHS[ref.getMonth()] + '|' + ref.getFullYear()
      : (mode === 'month' ? MONTHS[m] : 'Das Jahr') + '|' + y;
  const mon = weekStart(w),
    sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const first = mode === 'week' ? mon : mode === 'month' ? new Date(y, m, 1) : new Date(y, 0, 1);
  const last = mode === 'week' ? sun : mode === 'month' ? new Date(y, m, daysIn(y, m)) : new Date(y, 11, 31);
  const end = last < t ? last : t;
  const elapsed = first > t ? 0 : Math.round((end - first) / 864e5) + 1;
  const norm = setStat($('scCount'), $('scStat').querySelector('.lbl'), first, last, elapsed);
  $('scStat').classList.toggle('is-empty', norm && !elapsed);
  setAway(
    $('scAway'),
    awayText(
      mode,
      mode === 'week' ? w : mode === 'month' ? y * 12 + m - (t.getFullYear() * 12 + t.getMonth()) : y - t.getFullYear()
    )
  );
  $('scWeek').setAttribute('aria-selected', mode === 'week');
  $('scMonth').setAttribute('aria-selected', mode === 'month');
  $('scYear').setAttribute('aria-selected', mode === 'year');
  const isNow = mode === 'week' ? !w : y === t.getFullYear() && (mode === 'year' || m === t.getMonth());
  const tl = $('scTodayBtn'),
    showT = !isNow && !S.toToday;
  tl.classList.toggle('on', showT);
  tl.tabIndex = showT ? 0 : -1;
  if (!isNow) {
    const future =
      mode === 'week'
        ? w > 0
        : mode === 'month'
          ? y * 12 + m > t.getFullYear() * 12 + t.getMonth()
          : y > t.getFullYear();
    tl.classList.toggle('dir-l', future);
    tl.classList.toggle('dir-r', !future);
  }
  if (S.updateHomeTitleSoft) S.updateHomeTitleSoft();
  else if (S.updateHomeTitle) S.updateHomeTitle();
  placeStat();
  yearIdle();
}
function animTitle(label, dir, vertical) {
  // Monat gleitet seitlich, Jahr rollt senkrecht; was gleich bleibt, bleibt stehen
  const h = $('homeTitle'),
    [m2, y2] = label.split('|');
  const t = h.querySelector('.t'),
    y = h.querySelector('.y');
  if (!t || !y) {
    h.innerHTML = titleHTML(m2, y2);
    placeStat();
    return;
  }
  h.style.opacity = '';
  h.style.transition = '';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Schnell hintereinander (Einträge durchklicken, Pfeile): eine laufende Blende wird nicht mehr neu ab „ganz
     sichtbar“ gestartet (das Wort blitzte
     dann ein Bild lang voll auf), sondern läuft weiter: beim Hinauswischen zeigt sie am Ende das neueste Ziel,
     beim Hereinwischen kehrt sie an der
     Stelle um (reverse) und wischt dann das neueste Ziel herein. */
  const allA = (el) => [...el.querySelectorAll('*'), el].flatMap((e) => e.getAnimations());
  const showIn = (el, d, vw, inT) => {
    allA(el).forEach((a) => a.cancel());
    unmask(el);
    el.textContent = el.dataset.to;
    placeStat();
    const w = wipe(el, true, d, vw, 480);
    el.animate(
      [
        { transform: inT, filter: 'blur(1.5px)' },
        { transform: 'none', filter: 'blur(0)' }
      ],
      { duration: 480, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' }
    );
    const ph = (el._ph = { kind: 'show', anims: allA(el), d, vw, inT });
    w.onfinish = () => {
      if (el._ph !== ph) return;
      el._ph = null;
      w.cancel();
      unmask(el);
    };
  };
  for (const [el, txt, axis] of [
    [t, m2, 'x'],
    [y, y2, 'y']
  ]) {
    if ((el.dataset.to || el.textContent) === txt) continue;
    rollStop(el); // ein laufendes Rollen (Monat wechseln) an seinem Ziel abschließen, dann wie bisher weiter
    el.dataset.to = txt;
    if (still) {
      allA(el).forEach((a) => a.cancel());
      unmask(el);
      el._ph = null;
      el.textContent = txt;
      continue;
    }
    const vert = vertical;
    const d = dir || 1,
      useX = axis === 'x' && dir && !vert;
    if (S.flipping) {
      allA(el).forEach((a) => a.cancel());
      unmask(el);
      el._ph = null;
      el.textContent = txt;
      el.animate(
        [
          {
            opacity: 0.35,
            transform: useX ? 'translate3d(' + d * 6 + 'px,0,0)' : 'translate3d(0,' + d * 0.12 + 'em,0)'
          },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 160, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
      );
      continue;
    }
    /* wie die Tage: das alte Wort wird in Laufrichtung weggewischt, das neue in derselben Richtung aufgedeckt */
    const vw = !useX,
      outT = useX ? 'translate3d(' + -d * 6 + 'px,0,0)' : 'translate3d(0,' + -d * 0.12 + 'em,0)',
      inT = useX ? 'translate3d(' + d * 10 + 'px,0,0)' : 'translate3d(0,' + d * 0.16 + 'em,0)';
    const ph = el._ph;
    if (ph && ph.kind === 'hide') continue; // wischt gerade hinaus: am Ende kommt das neueste Ziel (dataset.to)
    if (ph && ph.kind === 'show' && ph.anims.length && ph.anims.every((a) => a.playState !== 'idle')) {
      // wischt gerade herein: an der Stelle umkehren
      const back = { kind: 'hide', anims: ph.anims };
      el._ph = back;
      ph.anims.forEach((a) => a.reverse());
      const master =
        ph.anims.find(
          (a) => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains('wm')
        ) || ph.anims[0];
      master.onfinish = () => {
        if (el._ph === back) showIn(el, d, vw, inT);
      };
      continue;
    }
    allA(el).forEach((a) => a.cancel());
    unmask(el);
    wipe(el, false, d, vw, 160);
    const hide = { kind: 'hide' };
    el._ph = hide;
    el.animate([{ transform: 'none' }, { transform: outT }], {
      duration: 160,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards'
    }).onfinish = () => {
      if (el._ph === hide) showIn(el, d, vw, inT);
    };
  }
  placeStat();
}
/* Wischblende mit weicher Kante (S · Stromsparmodus): früher wanderte mask-position über das Wort – das rechnet
   Safari auf dem Hauptfaden (im Energiesparmodus 30 Bilder/s).
   Jetzt steht die Maske fest auf einer Hülle (.wm), die Hülle gleitet per transform, ihr Inhalt (.wc) gleitet
   genau gegenläufig: das Wort bleibt stehen, die weiche Kante
   wandert – Bild für Bild wie vorher, aber nur transform (Kompositor). Die Hülle ist 2,5 Wortlängen lang (wie
   die Maske früher 250 %) und steht über negative Ränder
   nach vorn bzw. hinten über, ohne den Satz zu verschieben. */
function wipe(el, show, dir, vert, dur) {
  unmask(el);
  const m = document.createElement('span'),
    c = document.createElement('span');
  m.className = 'wm';
  c.className = 'wc';
  while (el.firstChild) c.appendChild(el.firstChild);
  m.appendChild(c);
  el.appendChild(m);
  // Maß aus dem Inhalt selbst (Zeilenkasten der Hülle): bei einem inline-Wort (iPhone) ist der Kasten des Worts
  // niedriger als die Zeile – sonst stand die Maske senkrecht daneben und das Wort blieb unsichtbar
  const cs = getComputedStyle(el),
    rc = el.getBoundingClientRect(),
    rw = c.getBoundingClientRect(),
    padE = vert ? 0 : parseFloat(cs.paddingRight) || 0;
  const W = vert ? rw.height : Math.max(rw.width + padE, rc.width),
    ext = 1.5 * W;
  const ang = vert ? (dir > 0 ? 180 : 0) : dir > 0 ? 90 : 270;
  const img =
    'linear-gradient(' + ang + 'deg, ' + (show ? '#000 40%, transparent 60%' : 'transparent 40%, #000 60%') + ')';
  const S_ = m.style;
  S_.webkitMaskImage = img;
  S_.maskImage = img;
  // Hülle = Rahmen des Worts (inkl. Innenabstand, z. B. kursive Jahreszahl) + 1,5 Wortlängen in Laufrichtung
  // (vorwärts: dahinter, rückwärts: davor).
  // Breite/Höhe fest, der Überhang hinten per negativem Rand (ändert den Satz nicht); rückwärts rückt die Hülle
  // per relativer Lage nach vorn, der Inhalt ebenso zurück.
  const [SZ, ME, POS] = vert ? ['height', 'marginBottom', 'top'] : ['width', 'marginRight', 'left'];
  S_[SZ] = 2.5 * W + 'px';
  S_[ME] = -(ext + padE) + 'px';
  // relative Lage ändert den Satz nicht
  if (dir < 0) {
    S_.position = 'relative';
    S_[POS] = -ext + 'px';
    c.style.position = 'relative';
    c.style[POS] = ext + 'px';
  }
  const T = (v) => (vert ? 'translate3d(0,' + v + 'px,0)' : 'translate3d(' + v + 'px,0,0)'),
    s0 = dir > 0 ? -ext : ext;
  const o = { duration: dur, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'both' };
  c.animate([{ transform: T(-s0) }, { transform: 'none' }], o);
  return m.animate([{ transform: T(s0) }, { transform: 'none' }], o);
}
function unmask(el) {
  // Hülle wieder auflösen (Inhalt zurück ins Wort), alte Masken-Stile räumen
  const m = el.querySelector(':scope > .wm');
  if (m) {
    const c = m.firstChild;
    m.remove();
    if (c) while (c.firstChild) el.appendChild(c.firstChild);
  }
  for (const pre of ['webkitMask', 'mask']) {
    el.style[pre + 'Image'] = '';
    el.style[pre + 'Size'] = '';
    el.style[pre + 'Repeat'] = '';
  }
}
/* bewegung-1 · Monat wechseln (iPhone hmMove, Mac sideMove): das Monatswort rollt senkrecht – das alte geht
   hinaus (−d·52 %, 0,35 s), das neue kommt
   gleichzeitig herein (d·52 %, 0,69 s, --sheet), beide überlappen, der Titel ist nie leer. Das Jahr steht
   durch; ändert es sich, rollt nur die geänderte
   Ziffer (eigenes Fach je Ziffer). Das Jahr gleitet per translateX hinter das neue Wort (Breiten per
   offsetWidth vorher gemessen, 0,69 s, --sheet).
   Hülle: das Wort selbst (.rl, feste Zeilenhöhe, ruhender clip-path statt overflow – overflow würde die Grundlinie des Worts verschieben).
   Nur transform/opacity per WAAPI mit festen Keyframes (Kompositor, auch im Energiesparmodus). Schnelles
   Blättern: das hereinkommende Wort geht von
   seiner aktuellen Stelle hinaus, das Jahr gleitet von seiner aktuellen Stelle weiter. Am Ende steht wieder schlichter Text (rollTidy). */
const ROLL = { out: 350, in: 690, eo: 'cubic-bezier(0.4, 0, 0.6, 1)', ei: 'cubic-bezier(0.32, 0.72, 0, 1)', k: 52 };
const rollAnims = (el) => [el, ...el.querySelectorAll('*')].flatMap((e) => e.getAnimations());
function rollBox(box, txt, d, tidy) {
  // box: Monatswort (.t) oder Ziffer-Fach (.rg); im Fach liegen das neue (.rn, im Fluss) und das alte Wort (.ro, darüber)
  let cur = box.querySelector(':scope > .rn'),
    from = { transform: 'none', opacity: 1 };
  // mitten im Hereinrollen: von hier aus hinaus
  if (cur) {
    const cs = getComputedStyle(cur);
    from = { transform: cs.transform, opacity: cs.opacity };
    cur.getAnimations().forEach((a) => a.cancel());
  } else {
    cur = document.createElement('span');
    cur.textContent = box.textContent;
    box.textContent = '';
    box.appendChild(cur);
  }
  cur.className = 'ro';
  cur.setAttribute('aria-hidden', 'true');
  const n = document.createElement('span');
  n.className = 'rn';
  n.textContent = txt;
  box.insertBefore(n, box.firstChild);
  box.classList.add('rl');
  const Y = (v) => 'translate3d(0,' + v + '%,0)';
  cur
    .animate([from, { transform: Y(-d * ROLL.k), opacity: 0 }], {
      duration: ROLL.out,
      easing: ROLL.eo,
      fill: 'forwards'
    })
    .finished.then(
      () => {
        cur.remove();
        tidy();
      },
      () => {}
    );
  n.animate(
    [
      { transform: Y(d * ROLL.k), opacity: 0 },
      { transform: 'none', opacity: 1 }
    ],
    { duration: ROLL.in, easing: ROLL.ei, fill: 'backwards' }
  ).finished.then(tidy, () => {});
}
function rollTidy(el) {
  // alles gelandet: wieder schlichter Text (keine Fächer, keine Klassen)
  if (!el.isConnected || rollAnims(el).some((a) => a.playState === 'running' || a.playState === 'pending')) return;
  if (el.querySelector('.rn, .rg')) el.textContent = el.dataset.to;
  el.classList.remove('rl');
}
function rollStop(el) {
  // sofort abschließen (andere Titel-Blende, reduzierte Bewegung, Neuaufbau)
  if (!el.classList.contains('rl') && !el.querySelector('.rn, .rg') && !el._gl) return;
  if (el._gl) {
    el._gl.cancel();
    el._gl = null;
  }
  rollAnims(el).forEach((a) => a.cancel());
  if (el.querySelector('.rn, .rg')) el.textContent = el.dataset.to;
  el.classList.remove('rl');
}
function rollTitle(label, dir) {
  const h = $('homeTitle'),
    [m2, y2] = label.split('|'),
    t = h.querySelector('.t'),
    y = h.querySelector('.y');
  if (!t || !y || !dir || S.flipping || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    animTitle(label, dir);
    return;
  }
  h.style.opacity = '';
  h.style.transition = '';
  const tm = t.dataset.to || t.textContent,
    ty = y.dataset.to || y.textContent;
  if (tm === m2 && ty === y2) return;
  // Wischblende (animTitle) an ihrem Ziel abschließen
  for (const el of [t, y])
    if (el._ph || el.querySelector(':scope > .wm')) {
      rollAnims(el).forEach((a) => a.cancel());
      unmask(el);
      el._ph = null;
      el.textContent = el.dataset.to || el.textContent;
    }
  const w0 = t.offsetWidth;
  let x0 = 0; // Jahr: jetzige Lage = Layout + laufendes Gleiten
  if (y._gl) {
    x0 = new DOMMatrix(getComputedStyle(y).transform).m41 || 0;
    y._gl.cancel();
    y._gl = null;
  }
  const d = dir > 0 ? 1 : -1;
  if (tm !== m2) {
    t.dataset.to = m2;
    rollBox(t, m2, d, () => rollTidy(t));
  }
  if (ty !== y2) {
    y.dataset.to = y2;
    let cells = [...y.querySelectorAll(':scope > .rg')];
    if (cells.length !== ty.length) {
      y.textContent = '';
      cells = [...ty].map((c) => {
        const s = document.createElement('span');
        s.className = 'rg';
        s.textContent = c;
        s.dataset.to = c;
        y.appendChild(s);
        return s;
      });
    }
    if (cells.length === y2.length)
      cells.forEach((c, i) => {
        if (c.dataset.to !== y2[i]) {
          c.dataset.to = y2[i];
          rollBox(c, y2[i], d, () => rollTidy(y));
        }
      });
    else y.textContent = y2;
  }
  const dx = x0 + w0 - t.offsetWidth;
  if (Math.abs(dx) > 0.5) {
    const g = (y._gl = y.animate([{ transform: 'translate3d(' + dx.toFixed(1) + 'px,0,0)' }, { transform: 'none' }], {
      duration: ROLL.in,
      easing: ROLL.ei
    }));
    g.finished.then(
      () => {
        if (y._gl === g) y._gl = null;
        rollTidy(y);
      },
      () => {}
    );
  }
  placeStat();
}
function placeStat() {
  // „x/y Tage“ steht jetzt fest unter dem Kalender (wie am iPhone)
  return;
  const st = $('scStat'),
    bar = $('stickyTitle'),
    h = $('homeTitle');
  const t = h.querySelector('.t'),
    y = h.querySelector('.y');
  if (!t || !y) return;
  const ar = document.querySelector('.scarrows'),
    br = bar.getBoundingClientRect();
  const btns = ar.querySelectorAll('button'),
    r1 = btns[0].getBoundingClientRect(),
    r2 = btns[btns.length - 1].getBoundingClientRect();
  const center = (r1.left + r2.right) / 2,
    w = st.offsetWidth,
    lw = st.querySelector('.lbl').offsetWidth,
    contentRight = br.right - 24;
  const titleRight = br.left + 24 + t.offsetWidth + 12 + y.offsetWidth;
  if (titleRight + 24 <= center + lw / 2 - w) {
    // passt: „Tage“ mittig über den Pfeilen, die Zahl links davon
    if (st.parentElement !== bar) bar.appendChild(st);
    st.style.marginLeft = 'auto';
    st.style.marginRight = Math.round(contentRight - (center + lw / 2)) + 'px';
  } else if (st.parentElement === bar) {
    st.style.marginLeft = st.style.marginRight = '';
    ar.insertBefore(st, ar.firstChild);
  }
}
function updateSideSel() {
  const k = S.cur && S.stack[S.stack.length - 1] === 'entry' ? bandSeen().date : null;
  document.querySelectorAll('#sctrack .cell, #sctrack .wday').forEach((c) => markSel(c, c.dataset.key === k));
}
function sideTitleOf(st) {
  if (st.mode === 'week') {
    const r = weekRef(st.w);
    return MONTHS[r.getMonth()] + '|' + r.getFullYear();
  }
  return (st.mode === 'month' ? MONTHS[st.m] : 'Das Jahr') + '|' + st.y;
}
function shiftSide(dir, ms) {
  if (trackBusy) return;
  S.listTitle = null;
  const p = sidePeriod(dir);
  sideMove(dir, { y: p.y, m: p.m, w: p.w || 0 }, ms);
}
function sidePanelHTML(st) {
  return st.mode === 'week'
    ? weekPanelHTML(st.w)
    : '<div class="calpanel">' +
        (st.mode === 'month' ? monthGridHTML(st.y, st.m, true) : yearLayerHTML(st.y, 'd', 'sidepick', sideLW())) +
        '</div>';
}
/* Wechsel des Zeitraums in der Seitenleiste – ein fester Übergang:
   fest: Überblenden mit kleinem Versatz */
function sideMove(dir, next, ms, after) {
  if (trackBusy) return;
  const target = Object.assign({}, S.side, next),
    tr = $('sctrack');
  // bewegung-1: Monat wechseln = laufende Welle (Woche/Jahr wie bisher)
  const wave = target.mode === 'month' && S.side.mode === 'month';
  if (!S.dsearch && !S.listTitle) {
    if (wave) rollTitle(sideTitleOf(target), dir);
    else animTitle(sideTitleOf(target), dir);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const nb = tr.children[dir > 0 ? 2 : 0];
    if (nb) nb.outerHTML = sidePanelHTML(target);
    updateSideSel();
    slideTrack(
      tr,
      dir,
      () => {
        Object.assign(S.side, next);
        renderSide();
        if (after) after();
      },
      ms || 440
    );
    return;
  }
  // Jahr: eigener, leichter Weg (siehe unten)
  if (target.mode === 'year' && S.side.mode === 'year') {
    sideYearMove(dir, next, after);
    return;
  }
  trackBusy = true;
  yearFlyEnd(); // Monate ⇄ Übersicht abschließen, damit der Geist die richtige Lage zeigt
  const vp = tr.parentElement,
    old = tr.children[1];
  // falls das Trackpad den Kalender schon verschoben hat
  const off = Math.round(new DOMMatrix(getComputedStyle(tr).transform).m41 - trackX(tr));
  const o0 = parseFloat(getComputedStyle(old).opacity) || 1,
    clone = old.cloneNode(true);
  clone.style.opacity = '';
  clone.style.transition = '';
  const ghost = document.createElement('div');
  ghost.className = 'morphghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.appendChild(clone);
  vp.appendChild(ghost);
  // Zählzeile überblendet an Ort und Stelle
  if (wave && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const st = $('scStat');
    st.classList.add('mxf');
    clearTimeout(st._mxf);
    st._mxf = setTimeout(() => st.classList.remove('mxf'), 720);
  }
  Object.assign(S.side, next);
  renderSide();
  const np = tr.children[1],
    E = 'cubic-bezier(0.32, 0.72, 0, 1)';
  if (!off) {
    // Woche/Monat/Jahr: Kopfzeilen und Monatsnamen bleiben stehen, nur die Tage wechseln – als Welle in Laufrichtung
    const dx = parseFloat(old.style.getPropertyValue('--dx')) || 0,
      dop = old.style.getPropertyValue('--do') ? parseFloat(old.style.getPropertyValue('--do')) : 1;
    clone.classList.remove('dragging');
    clone.style.removeProperty('--dx');
    clone.style.removeProperty('--do');
    clone.querySelectorAll('.wd, .wdhead, .yl, .ymk').forEach((x) => {
      x.style.visibility = 'hidden';
    });
    const year = target.mode === 'year';
    const cells = (p) => {
      if (year) {
        const pr = p.getBoundingClientRect(),
          out = [];
        p.querySelectorAll('.yz').forEach((c) => {
          const r = c.getBoundingClientRect();
          out.push({
            dot: c,
            col: Math.max(0, Math.min(6, ((r.left - pr.left) / pr.width) * 6.4)),
            row: Math.max(0, Math.min(2, ((r.top - pr.top) / pr.height) * 2))
          });
        });
        return out;
      }
      return [...p.querySelectorAll('.wday, .mgrid > *')]
        .map((c, i) => ({ dot: c.querySelector('.dot'), col: i % 7, row: Math.floor(i / 7) }))
        .filter((c) => c.dot);
    };
    const nc = cells(np),
      rows = Math.max(1, ...nc.map((c) => c.row + 1));
    // Monat (bewegung-1): nur die Spalte zählt – weiter Montag zuerst, zurück Sonntag zuerst
    const order = (c) => (dir > 0 ? c.col : 6 - c.col) + (wave ? 0 : c.row * 0.35);
    ghost.style.opacity = String(o0);
    for (const c of cells(clone)) {
      // Monat: alte Tage 0,20 s, Start i · 45 ms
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
    for (const c of nc) {
      // Monat: neue Tage 0,35 s --sheet, Start 90 ms + i · 45 ms (Ende ≈ 0,71 s)
      const tx = 'translate3d(' + dir * (wave ? 14 : 16) + 'px,0,0)';
      c.dot.animate(
        [
          { opacity: 0, transform: tx },
          { opacity: 1, transform: 'none' }
        ],
        wave
          ? { duration: 350, delay: 90 + order(c) * 45, easing: E, fill: 'backwards' }
          : { duration: 550, delay: 80 + order(c) * 28, easing: E, fill: 'backwards' }
      );
    }
  } else {
    ghost.animate(
      [
        { opacity: o0, transform: 'translate3d(' + off + 'px,0,0)' },
        { opacity: 0, transform: 'translate3d(' + (off - dir * 18) + 'px,0,0)' }
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' }
    );
    np.animate(
      [
        { opacity: 0, transform: 'translate3d(' + dir * 22 + 'px,0,0)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 550, delay: 90, easing: E, fill: 'backwards' }
    );
  }
  if (after) setTimeout(after, 280);
  setTimeout(() => {
    ghost.remove();
    trackBusy = false;
  }, 720);
}
/* Jahr blättern (Mac, R): das Zieljahr liegt schon fertig im Nachbarfeld. Statt Klon + Neuaufbau rückt die Spur
   um ein Feld weiter (nur transform),
   das alte Feld wird per transform an seinem Platz gehalten und ist selbst der Geist; das ferne Feld fällt weg,
   auf der anderen Seite kommt ein leeres
   hinzu, das nach der Bewegung gefüllt wird. Altes und neues Jahr werden dabei weder neu gebaut noch umgehängt
   (keine Stil-Neuberechnung im Klick). */
function sideYearMove(dir, next, after) {
  trackBusy = true;
  yearFlyEnd();
  const tr = $('sctrack'),
    old = tr.children[1],
    W = tr.parentElement.clientWidth,
    LW = sideLW();
  // falls die Spur noch verschoben ist
  const off = Math.round(new DOMMatrix(getComputedStyle(tr).transform).m41 - trackX(tr));
  Object.assign(S.side, next);
  const nb = tr.children[dir > 0 ? 2 : 0],
    y = S.side.y;
  let nl = nb.firstElementChild;
  // noch nicht vorgebaut: jetzt
  if (!nl || +nl.dataset.y !== y || nl.dataset.sig !== yearSig(y, LW)) {
    nb.innerHTML = yearLayerHTML(y, 'd', 'sidepick', LW);
    nl = nb.firstElementChild;
  }
  const fresh = document.createElement('div');
  fresh.className = 'calpanel';
  tr.children[dir > 0 ? 0 : 2].remove();
  if (dir > 0) tr.appendChild(fresh);
  else tr.insertBefore(fresh, tr.firstChild);
  // altes Feld bleibt, wo es war (über bzw. unter dem neuen)
  resetTrack(tr);
  old.style.transform = 'translate3d(' + (dir * W + off) + 'px,0,0)';
  renderSide(true);
  const gl = old.firstElementChild;
  yearWave(gl, nl, dir, LW);
  if (after) setTimeout(after, 280);
  setTimeout(() => {
    if (gl) yearGhostDone(gl);
    old.style.transform = '';
    old.classList.remove('dragging');
    old.style.removeProperty('--dx');
    old.style.removeProperty('--do'); // altes Jahr = jetzt Nachbarfeld
    trackBusy = false;
    yearFillNb(true); // fernes Nachbarjahr gleich nach der Welle (wer weiterklickt, braucht es als Erstes)
  }, 720);
}
function sideToday() {
  S.listTitle = null;
  const t = today();
  const { mode, y, m, w } = S.side;
  const diff =
    mode === 'week' ? -w : mode === 'month' ? (t.getFullYear() - y) * 12 + t.getMonth() - m : t.getFullYear() - y;
  if (!diff) return;
  // Heute: der heutige Zeitraum liegt schon im Nachbarfeld, gleitet herein, dann pulsiert der heutige Tag kurz
  // „Heute“ verabschiedet sich sofort beim Klick (gleitet in Richtung heute, verschwimmt, die Kapsel schließt
  // sich) – nicht erst nach dem Blättern
  S.toToday = true;
  clearTimeout(sideToday.t);
  sideToday.t = setTimeout(() => {
    S.toToday = false;
  }, 4000);
  $('scTodayBtn').classList.remove('on');
  $('scTodayBtn').tabIndex = -1;
  flipTo({ y: t.getFullYear(), m: t.getMonth(), w: 0 }, () => {
    S.toToday = false;
    markToday();
    const k = keyOf(t),
      list = S.byDate.get(k); // heute geschrieben: den neuesten Eintrag von heute öffnen – der Ring landet auf heute
    if (list && list.length && !(S.cur && S.cur.date === k && S.stack[S.stack.length - 1] === 'entry'))
      deskFade(() => openDay(k), list[0].id);
  });
}
/* Daumenkino: zu „Heute“ werden die Zeiträume dazwischen kurz angeblättert – erst langsam, dann schnell,
   die letzte Seite landet mit dem normalen Übergang. Höchstens 14 Zwischenbilder. */
function stepPeriod(st, k) {
  if (st.mode === 'week') return { w: st.w + k };
  if (st.mode === 'month') {
    const t = st.y * 12 + st.m + k;
    return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
  }
  return { y: st.y + k };
}
function flipTo(next, after) {
  const cur = S.side,
    n =
      cur.mode === 'week'
        ? next.w - cur.w
        : cur.mode === 'month'
          ? next.y * 12 + next.m - (cur.y * 12 + cur.m)
          : next.y - cur.y;
  const dir = Math.sign(n),
    steps = Math.abs(n);
  if (!dir || trackBusy) return;
  if (steps < 3 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sideJump(next, true, after);
    return;
  }
  S.listTitle = null;
  trackBusy = true;
  S.flipping = true;
  const st0 = Object.assign({}, cur),
    inner = steps - 1,
    count = Math.min(inner, 14),
    ks = [];
  for (let i = 1; i <= count; i++) {
    const k = Math.round((i * inner) / count);
    if (!ks.includes(k)) ks.push(k);
  }
  const tr = $('sctrack');
  let i = 0;
  (function frame() {
    if (i >= ks.length) {
      S.flipping = false;
      trackBusy = false;
      sideMove(dir, next, 460, after);
      return;
    }
    // wie ein Daumenkino: kurz anlaufen, dann gleichmäßig – gebremst wird nur bei der Landung
    const gap = [110, 80, 62][i] || 50,
      speed = Math.min(1, (110 - gap) / 60);
    S.titleDir = dir;
    Object.assign(S.side, stepPeriod(st0, dir * ks[i]));
    S.lazyNb = S.side.mode === 'year';
    renderSide();
    S.lazyNb = false;
    updateSideSel(); // Jahr: je Bild nur das sichtbare Feld bauen
    const p = tr.children[1],
      targets = S.side.mode === 'year' ? [p] : [...p.querySelectorAll('.dot')];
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
    setTimeout(frame, gap);
  })();
}
function markToday() {
  // „Heute“: erst wenn die Welle den heutigen Tag abgesetzt hat, läuft ein feiner Ring einmal sanft nach außen (vorher sprang der Tag)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const panel = $('sctrack').children[1];
  if (!panel) return;
  const dot =
    panel.querySelector('[data-key="' + keyOf(today()) + '"] .dot') || panel.querySelector('.yz.t i, .yz.n i');
  if (!dot) return;
  Promise.all(dot.getAnimations().map((a) => a.finished.catch(() => {}))).then(() => {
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
function setSideMode(mode, y, m) {
  const needOpen = S.calIsOpen && !S.calIsOpen(); // teilweise oder ganz eingefahren: nach dem Wechsel ganz ausfahren
  if (mode === S.side.mode && y == null) {
    if (needOpen) {
      S.listTitle = null;
      S.calOpen();
    }
    return;
  }
  if (mode !== 'week') S.listTitle = null;
  const from = S.side.mode,
    zoomOut = SIDE_ORDER[mode] > SIDE_ORDER[from],
    t = today();
  if ((from === 'month' && mode === 'year') || (from === 'year' && mode === 'month')) {
    // Monat ⇄ Jahr: der Monat zoomt an seinen Platz im Jahr (und zurück)
    sideZoom(mode, y, m);
    if (needOpen) {
      S.listTitle = null;
      S.calOpen();
    }
    softIn($('scStat'));
    return;
  }
  morphSwap($('sctrack'), zoomOut, () => {
    if (from === 'week' && y == null) {
      const r = weekRef(S.side.w);
      S.side.y = r.getFullYear();
      S.side.m = r.getMonth();
    }
    const topRow = mode === 'week' && $('list').scrollTop > 12 ? topRowOfList() : null;
    if (topRow) S.side.w = weekOf(parseKey(topRow.dataset.date));
    else if (mode === 'week') {
      // Woche: die aktuelle, wenn sie im gezeigten Zeitraum liegt, sonst die erste
      const inView =
        from === 'month' ? S.side.y === t.getFullYear() && S.side.m === t.getMonth() : S.side.y === t.getFullYear();
      S.side.w = inView ? 0 : weekOf(new Date(S.side.y, from === 'month' ? S.side.m : 0, 1));
    }
    S.side.mode = mode;
    if (y != null) {
      S.side.y = y;
      S.side.m = m;
    }
    renderSide();
  });
  if (needOpen) {
    S.listTitle = null;
    S.calOpen();
  }
  softIn($('scStat'));
}
/* Mac: Monat ⇄ Jahr (PLAN 4b). Zwei Flächen: das Monatsfeld (.zmo) und die Jahresebene (.ylay). Vorwärts bleibt
   die alte Fläche als Geist stehen, die neue steht darunter bzw.
   darüber bereit; ein Umschalten von Klassen (.zhide / .pre) lässt den Monat an seinen Platz im Jahr wandern
   und die anderen Monate von ihm aus nach außen kommen.
   Tippt man mitten im Zoom noch einmal, kehren die Übergänge von der aktuellen Stelle um (Regel 2). Erst am Ende wird neu aufgebaut. */
function sideZoomApply(z) {
  z.surfM.classList.toggle('zhide', z.toYear);
  z.surfY.classList.toggle('pre', !z.toYear);
}
function yearFillNb(later) {
  // beim Zoomen ins Jahr bzw. nach dem Blättern bleiben Nachbarjahre zunächst leer (schneller erster Frame) und werden danach gefüllt – je Schritt eines
  clearTimeout(yearFillNb.t);
  const step = () => {
    if (S.side.mode !== 'year' || !isDesktop()) return;
    if (trackBusy || S.sz || S.yfly) {
      yearFillNb.t = setTimeout(step, 300);
      return;
    }
    const tr = $('sctrack');
    for (const i of [2, 0]) {
      const el = tr.children[i];
      if (el && !el.firstChild) {
        el.innerHTML = yearLayerHTML(sidePeriod(i - 1).y, 'd', 'sidepick', sideLW());
        yearFillNb.t = setTimeout(step, 120);
        return;
      }
    }
  };
  if (later) yearFillNb.t = setTimeout(step, 130);
  else step();
}
function sideZoomEnd() {
  const z = S.sz;
  if (!z) return;
  clearTimeout(z.t);
  S.sz = null;
  setTimeout(yearFillNb, 0);
  const final = z.toYear ? 'year' : 'month';
  if (z.built !== final) {
    S.side.mode = final;
    renderSide();
  }
  z.ghost.remove();
  trackBusy = false;
}
function sideZoom(mode, y, m) {
  yearFlyEnd();
  const tr = $('sctrack'),
    vp = tr.parentElement,
    toYear = mode === 'year',
    ov = S.yl === 'overview',
    z = S.sz;
  if (z) {
    if (z.toYear !== toYear && (m == null || m === z.m) && (y == null || y === S.side.y)) {
      // mitten im Zoom noch einmal getippt: von hier aus zurück
      z.toYear = toYear;
      S.side.mode = mode;
      sideZoomApply(z);
      renderSide(true);
      clearTimeout(z.t);
      z.t = setTimeout(sideZoomEnd, 1100);
      return;
    }
    sideZoomEnd();
  }
  if (y != null) {
    S.side.y = y;
    S.side.m = m;
  }
  const old = tr.children[1],
    ghost = document.createElement('div');
  ghost.className = 'morphghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.appendChild(old.cloneNode(true));
  vp.appendChild(ghost);
  trackBusy = true;
  S.side.mode = mode;
  S.lazyNb = toYear;
  renderSide();
  S.lazyNb = false;
  const np = tr.children[1],
    gp = ghost.firstElementChild;
  const surfM = toYear ? gp : np,
    surfY = toYear ? np.querySelector('.ylay') : gp.querySelector('.ylay');
  const g = yearGeo('d', sideLW());
  const zz = { ghost, surfM, surfY, toYear: !toYear, m: S.side.m, built: mode, t: 0 };
  // Ausgangslage ohne Übergang
  zInit([surfY, surfM], () => {
    yearPrep(surfY, S.side.m);
    zoomVars(surfM, S.side.m, g, ov);
    surfM.classList.add('zmo');
    sideZoomApply(zz);
  });
  zz.toYear = toYear;
  sideZoomApply(zz);
  zz.t = setTimeout(sideZoomEnd, 1100);
  S.sz = zz;
}
/* Wechsel Woche ⇄ Monat ⇄ Jahr (Mac-Seitenleiste): alter Inhalt zoomt weg und blendet aus, neuer zoomt aus der Gegenrichtung herein */
function morphSwap(track, zoomOut, render) {
  const vp = track.parentElement,
    old = track.children[1];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !old || !vp.animate;
  // mitten im Einblenden getippt: der Geist beginnt so blass, wie der Zeitraum gerade war (die Kopie trägt keine Animation)
  let ghost = null;
  const o0 = old ? +getComputedStyle(old).opacity : 1;
  if (!still) {
    ghost = document.createElement('div');
    ghost.className = 'morphghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    ghost.appendChild(old.cloneNode(true));
    vp.appendChild(ghost);
  }
  render();
  if (still) return;
  const ease = 'cubic-bezier(0.32, 0.72, 0, 1)';
  ghost.animate(
    [
      { opacity: o0, transform: 'scale(1)' },
      { opacity: 0, transform: 'scale(' + (zoomOut ? 0.92 : 1.08) + ')' }
    ],
    { duration: 280, easing: ease, fill: 'forwards' }
  ).onfinish = () => ghost.remove();
  const np = track.children[1];
  if (np)
    np.animate(
      [
        { opacity: 0, transform: 'scale(' + (zoomOut ? 1.06 : 0.94) + ')' },
        { opacity: 1, transform: 'scale(1)' }
      ],
      { duration: 550, delay: 60, easing: ease, fill: 'backwards' }
    );
}
