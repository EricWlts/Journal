// Mac-Scrollleiste, Fokus und Tastatur, Pull-to-refresh, Sticky-Titel, Umklappen Monat/Woche
'use strict';
/* Mac: eigene, ruhige Scroll-Leiste neben der Liste. Erscheint beim Scrollen oder wenn die Maus an den Rand
   kommt und bleibt ein paar Sekunden.
   Fährt man darüber oder zieht daran, zeigt sie die Jahre als Legende; beim Ziehen und schnellen Scrollen
   wandert der Monat als kleine Pille mit. */
(function rail() {
  /* Mac: scrollt die Liste selbst. iPhone (Teil 2, 25.11.2026): scrollt die ganze Startseite – die Leiste
     beginnt dann an der Oberkante der Liste
     (wandert beim Einklappen mit hoch bis unter den Kopf) und endet über dem unteren Rand; der helle iOS-Balken ist ausgeblendet. */
  const L = $('list'),
    HOME = $('home'),
    R = document.createElement('div');
  R.className = 'rail';
  R.setAttribute('aria-hidden', 'true');
  R.innerHTML = '<div class="rail-y"></div><div class="rail-t"></div>';
  document.body.appendChild(R);
  const Y = R.children[0],
    T = R.children[1],
    M = document.createElement('div');
  M.className = 'scrub';
  M.setAttribute('aria-hidden', 'true');
  document.body.appendChild(M);
  const samples = [];
  let H = 0,
    th = 0,
    top = 0,
    thumbY = 0,
    hideT = null,
    mT = null,
    drag = null,
    near = false,
    lastY = 0,
    lastT = 0,
    yKey = '',
    mTxt = '';
  const SC = () => (isDesktop() ? L : HOME);
  const safeB = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0;
  function edge() {
    // Oberkante, an der die Liste sichtbar beginnt (iPhone: unter dem eingeklappten Kopf)
    if (isDesktop()) return L.getBoundingClientRect().top;
    const bar = $('stickyTitle');
    return bar.getBoundingClientRect().bottom + (bar.classList.contains('stuck') ? 14 : 0);
  }
  const ok = () => {
    const sc = SC();
    return (
      (isDesktop() ? S.stack[0] === 'home' : S.stack.length === 1 && S.stack[0] === 'home') &&
      sc.scrollHeight > sc.clientHeight + 4 &&
      L.querySelector('.row:not(.todaycard)')
    );
  };
  function geo() {
    const sc = SC(),
      ch = sc.clientHeight,
      sh = sc.scrollHeight;
    if (isDesktop()) {
      const r = L.getBoundingClientRect();
      top = r.top + 4;
      H = r.height - 8;
      th = Math.max(36, (H * ch) / sh);
      W(R, 'transform', 'translate3d(' + Math.round(r.right - 15) + 'px,' + Math.round(top) + 'px,0)');
    }
    // beim Ziehen steht die Leiste still, auch wenn der Kopf einklappt
    else if (drag) {
      top = drag.top0;
      H = drag.H0;
      th = Math.max(44, (H * ch) / sh);
    } else {
      const r = HOME.getBoundingClientRect();
      top = Math.max(L.getBoundingClientRect().top, edge()) + 10;
      H = Math.max(60, window.innerHeight - safeB() - 18 - top);
      th = Math.max(44, (H * ch) / sh);
      W(R, 'transform', 'translate3d(' + Math.round(r.right - 26) + 'px,' + Math.round(top) + 'px,0)');
    }
    W(R, 'height', H + 'px');
    return { ch, sh };
  }
  function place() {
    const sc = SC(),
      { ch, sh } = geo(),
      y = (sh > ch ? sc.scrollTop / (sh - ch) : 0) * (H - th);
    W(T, 'height', th + 'px');
    W(T, 'transform', 'translate3d(0,' + y.toFixed(1) + 'px,0)');
    thumbY = y;
    return top + y + th / 2;
  }
  function years() {
    // Jahresanfänge als Legende, an der Stelle, an der der Daumen stünde
    const sc = SC(),
      { ch, sh } = geo(),
      key = S.listHTML + '|' + sh + '|' + H + '|' + isDesktop();
    if (key === yKey) return;
    yKey = key;
    // Zielposition: die erste Karte des Jahres steht knapp unter der Kante (iPhone: unter dem eingeklappten Kopf)
    const st = getComputedStyle($('stickyTitle')),
      stuckEdge = isDesktop()
        ? 0
        : (parseFloat(st.top) || 0) + $('stickyTitle').offsetHeight + 14 - HOME.getBoundingClientRect().top;
    const base = sc.getBoundingClientRect().top - sc.scrollTop;
    let last = '',
      lastPos = -99,
      h = '';
    for (const row of L.querySelectorAll('.row:not(.todaycard)')) {
      if (!row.offsetParent) continue;
      const yr = row.dataset.date.slice(0, 4);
      if (yr === last) continue;
      last = yr;
      const target = Math.min(Math.max(0, row.getBoundingClientRect().top - base - 8 - stuckEdge), sh - ch),
        pos = (target / (sh - ch)) * (H - th) + th / 2;
      if (pos - lastPos < 24) continue;
      lastPos = pos;
      h += '<button class="ry" data-y="' + target + '" style="top:' + pos.toFixed(1) + 'px">' + yr + '</button>';
    }
    Y.innerHTML = h;
  }
  function show(ms) {
    if (!ok()) return;
    R.classList.add('on');
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      if (!drag && !near) R.classList.remove('on', 'legend');
    }, ms || 2600);
  }
  function rowAtEdge() {
    if (isDesktop()) return topRowOfList();
    const e = edge() + 6;
    for (const r of L.querySelectorAll('.row:not(.todaycard)')) {
      const b = r.getBoundingClientRect();
      if (b.bottom > e) return r;
    }
    return null;
  }
  function month(cy) {
    const row = rowAtEdge();
    if (row) {
      const d = parseKey(row.dataset.date),
        t = MONTHS[d.getMonth()] + ' <i>' + d.getFullYear() + '</i>';
      if (t !== mTxt) {
        mTxt = t;
        M.innerHTML = t;
      }
    }
    const right = isDesktop() ? L.getBoundingClientRect().right - 26 : HOME.getBoundingClientRect().right - 34;
    M.style.transform = 'translate3d(' + Math.round(right) + 'px,' + Math.round(cy) + 'px,0) translate(-100%,-50%)';
    M.leaving = false;
    M.classList.add('on');
    clearTimeout(mT);
    mT = setTimeout(() => {
      if (!drag) M.classList.remove('on');
    }, 900);
  }
  // P · Safari: Arbeit einmal je Bild (im rAF, zusammen mit dem Titel) statt in jedem scroll-Ereignis; Stil nur
  // schreiben, wenn er sich ändert
  let sraf = 0,
    sTgt = null;
  const W = (el, k, v) => {
    if (el['_' + k] !== v) {
      el['_' + k] = v;
      el.style[k] = v;
    }
  };
  function onScroll(e) {
    sTgt = e.currentTarget;
    if (!sraf)
      sraf = requestAnimationFrame(() => {
        sraf = 0;
        railScroll(sTgt);
      });
  }
  function railScroll(tgt) {
    if (tgt !== SC() || !ok()) {
      if (!isDesktop() && tgt === HOME) {
        R.classList.remove('on', 'legend');
        M.classList.remove('on');
      }
      return;
    }
    const sc = SC(),
      cy = place();
    // ganz oben: keine Leiste (wie iOS)
    if (!isDesktop() && sc.scrollTop < 8 && !drag) {
      R.classList.remove('on');
      return;
    }
    show(isDesktop() ? 2600 : 1600);
    // Monats-Pille nur beim Ziehen oder wirklich schnellen Scrollen: Tempo über die letzten ~120 ms geglättet
    // (einzelne Sprünge zählen nicht);
    // ist sie da, bleibt sie nur, solange es schnell weitergeht – beim normalen Lesen-Scrollen verschwindet sie sofort
    const now = performance.now();
    samples.push([now, sc.scrollTop]);
    while (samples.length > 2 && now - samples[0][0] > 120) samples.shift();
    const dt = now - samples[0][0],
      v = dt > 40 ? Math.abs(sc.scrollTop - samples[0][1]) / dt : 0;
    lastY = sc.scrollTop;
    lastT = now;
    const fast = isDesktop() ? 4 : 2.2,
      keep = isDesktop() ? 2 : 1.2;
    if (drag || v > fast || (M.classList.contains('on') && v > keep)) month(cy);
    else if (M.classList.contains('on') && !drag && !M.leaving) {
      M.leaving = true;
      clearTimeout(mT);
      mT = setTimeout(() => M.classList.remove('on'), 200);
    }
  }
  L.addEventListener('scroll', onScroll, { passive: true });
  HOME.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener(
    'mousemove',
    (e) => {
      // Maus nah am rechten Rand der Liste: Leiste kommt und bleibt, solange sie dort ist
      if (!isDesktop() || drag) return;
      const r = L.getBoundingClientRect();
      const n = e.clientX > r.right - 34 && e.clientX < r.right + 6 && e.clientY > r.top && e.clientY < r.bottom;
      if (n !== near) {
        near = n;
        if (n && ok()) {
          place();
          years();
          R.classList.add('legend');
          show();
        } else if (!n) {
          R.classList.remove('legend');
          show(1400);
        }
      }
    },
    { passive: true }
  );
  R.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.ry')) return;
    e.preventDefault();
    const { ch, sh } = geo();
    place();
    const ty = thumbY + top,
      inThumb = e.clientY >= ty - 10 && e.clientY <= ty + th + 10;
    if (!isDesktop() && !inThumb) return; // iPhone: nur der Daumen ist greifbar – ein Tipp daneben soll nicht springen
    drag = { off: inThumb ? Math.max(0, Math.min(th, e.clientY - ty)) : th / 2, ch, sh, top0: top, H0: H };
    R.setPointerCapture(e.pointerId);
    R.classList.add('drag', 'legend');
    years();
    if (!isDesktop() && navigator.vibrate)
      try {
        navigator.vibrate(8);
      } catch (err) {}
    move(e);
  });
  function move(e) {
    if (!drag) return;
    const f = Math.max(0, Math.min(1, (e.clientY - drag.top0 - drag.off) / (drag.H0 - th)));
    SC().scrollTop = f * (drag.sh - drag.ch);
  }
  R.addEventListener('pointermove', move);
  const end = () => {
    if (!drag) return;
    drag = null;
    R.classList.remove('drag');
    if (!near) R.classList.remove('legend');
    show();
    clearTimeout(mT);
    mT = setTimeout(() => M.classList.remove('on'), 700);
  };
  R.addEventListener('pointerup', end);
  R.addEventListener('pointercancel', end);
  Y.addEventListener('click', (e) => {
    const b = e.target.closest('.ry');
    if (b) SC().scrollTo({ top: +b.dataset.y, behavior: 'smooth' });
  });
  window.addEventListener('resize', () => {
    yKey = '';
    if (R.classList.contains('on')) place();
  });
  S.hideRail = () => {
    R.classList.remove('on', 'legend');
    M.classList.remove('on');
  };
})();
$('confirm').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.stopPropagation();
    closeConfirm();
    closeRow();
  } else trapTab($('confirm'), e);
});
$('home').addEventListener(
  'scroll',
  () => {
    if (S.openRow) closeRow();
  },
  { passive: true }
);
function focusEnd(el) {
  const v = $('entry'),
    y0 = v.scrollTop;
  el.focus({ preventScroll: true });
  const r = document.createRange();
  let n = el;
  while (n.lastChild && n.lastChild.nodeType === 1 && !/^(BR|IMG)$/.test(n.lastChild.nodeName)) n = n.lastChild;
  r.selectNodeContents(n);
  r.collapse(false);
  if (n.lastChild && n.lastChild.nodeName === 'BR') {
    r.setStart(n, n.childNodes.length - 1);
    r.collapse(true);
  }
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
  // Safari scrollt sonst zur Schreibmarke am Ende – ein Eintrag öffnet immer oben
  if (v.contains(el)) {
    v.scrollTop = y0;
    requestAnimationFrame(() => {
      if (v.scrollTop !== y0) v.scrollTop = y0;
    });
  }
}
/* schreiben-6 · Direkt lostippen (Mac): Steht das Blatt von heute offen, landet jede Buchstabentaste darin – auch wenn der Fokus gerade
   woanders ist (Liste, Kalender, nach der Eröffnung). Fokus wechselt im keydown, das Zeichen fügt der Browser
   danach selbst ein (Rückgängig bleibt heil).
   Nicht bei Suche, Einstellungen, Dialogen oder in einem anderen Feld. iPhone: Safari öffnet die Tastatur nie
   ohne Tippen – dort nicht versuchen. */
function canTypeHere() {
  if (!isDesktop() || S.dsearch || S.stack[S.stack.length - 1] !== 'entry' || !S.cur || S.cur.date !== keyOf(today()))
    return false;
  const c = $('confirm');
  if (c && !c.hidden) return false;
  return !document.querySelector('.ctxmenu.show, .lp-menu:not(.off)');
}
function typeHere() {
  if (canTypeHere() && !typing()) focusEnd($('eBody'));
}
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || typing()) return;
  if (
    e.key.length !== 1 ||
    (e.key === ' ' && document.activeElement && document.activeElement.closest('button,[role="switch"],a'))
  )
    return;
  if (canTypeHere()) focusEnd($('eBody'));
});
/* Ein Eintrag öffnet immer oben: Safari scrollt nach dem Setzen der Schreibmarke (Textende) teils erst später
   zu ihr. Kurz nach dem Öffnen wird
   jedes Scrollen, das nicht vom Menschen kommt (Rad, Finger, Taste, Zeiger), sofort zurückgenommen. */
(function holdTop() {
  const v = $('entry');
  let until = 0;
  S.holdTop = (ms) => {
    until = performance.now() + (ms || 900);
  };
  const off = () => {
    until = 0;
  };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
    v.addEventListener(ev, off, { passive: true, capture: true });
  v.addEventListener(
    'scroll',
    () => {
      if (until && performance.now() < until && v.scrollTop) v.scrollTop = 0;
    },
    { passive: true }
  );
})();
function caretEnd() {
  // Mac: ein geöffneter Eintrag steht mit der Schreibmarke am Textende bereit (iPhone erst beim Antippen)
  if (!isDesktop() || S.dsearch || S.stack[S.stack.length - 1] !== 'entry') return;
  focusEnd($('eBody'));
}
// Fokus ohne Zeigen/Tippen (Tab, Programm): Schreibmarke ans Ende, falls sie am Anfang des Textes stünde
{
  let ptr = 0,
    away = false;
  const b = $('eBody');
  b.addEventListener(
    'pointerdown',
    () => {
      ptr = Date.now();
    },
    true
  );
  // Fenster oder App gewechselt: das Feld bleibt activeElement, der Browser stellt die Marke selbst wieder her – nicht anfassen
  b.addEventListener('blur', () => {
    away = document.activeElement === b;
  });
  b.addEventListener('focus', () => {
    const back = away;
    away = false;
    if (back || Date.now() - ptr < 600) return;
    Promise.resolve().then(() => {
      const s = getSelection();
      if (document.activeElement !== b || !s.rangeCount || !s.isCollapsed || !b.textContent) return;
      const r = s.getRangeAt(0).cloneRange();
      r.setStart(b, 0);
      if (r.toString() === '') focusEnd(b);
    });
  });
}
$('eBody').addEventListener('input', onEdit);
// Diktat/Akzent fertig: jetzt darf aufgeräumt werden
$('eBody').addEventListener('compositionend', () => setTimeout(onEdit, 0));
$('eBody').addEventListener('paste', (e) => {
  // nur reiner Text
  e.preventDefault();
  const txt = (e.clipboardData || window.clipboardData).getData('text/plain');
  document.execCommand('insertText', false, txt);
});
$('eBody').addEventListener('drop', (e) => {
  const txt = e.dataTransfer && e.dataTransfer.getData('text/plain');
  e.preventDefault();
  if (txt) document.execCommand('insertText', false, txt);
});
// Umschalt+Enter: neue Zeile im selben Absatz (ohne Absatzabstand)
$('eBody').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && !e.isComposing) {
    e.preventDefault();
    document.execCommand('insertLineBreak');
    return;
  }
  // keine Formatierung – nur Text
  if ((e.metaKey || e.ctrlKey) && /^[biu]$/i.test(e.key)) e.preventDefault();
});
$('eBody').addEventListener('beforeinput', (e) => {
  if (/^format/.test(e.inputType)) e.preventDefault();
});
// ordnen, sobald nicht mehr geschrieben wird (Initiale braucht eine erste Zeile)
$('eBody').addEventListener('blur', () => {
  const b = $('eBody');
  // nur beim echten Verlassen: bei Fenster- oder App-Wechsel stünde die Marke danach am Anfang
  if (document.activeElement !== b && b.firstChild && b.firstChild.nodeType === 3) setBody(bodyText(b));
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveCur(true);
  else {
    renderHome();
    Sync.soon(200);
  }
});
window.addEventListener('pagehide', () => saveCur(true));

/* iOS schiebt beim Fokussieren manchmal den ganzen App-Rahmen – zurücksetzen */
$('app').addEventListener('scroll', () => {
  const a = $('app');
  if (a.scrollLeft || a.scrollTop) {
    a.scrollLeft = 0;
    a.scrollTop = 0;
  }
});
window.addEventListener('scroll', () => {
  if (window.scrollX) window.scrollTo(0, window.scrollY);
});
for (const v of VIEWS)
  $(v).addEventListener('scroll', (e) => {
    if (e.target.scrollLeft) e.target.scrollLeft = 0;
  });

/* Schreib-Modus: Knopf zeigt Haken statt Pfeil; Knopf bleibt über der Tastatur */
// Fokus nicht vorzeitig verlieren
for (const ev of ['pointerdown', 'mousedown'])
  for (const el of [$('entryBtn'), $('doneBtn'), $('eImp').querySelector('.inext')])
    el.addEventListener(ev, (e) => e.preventDefault());
{
  $('eBody').addEventListener('focus', () => $('entry').classList.add('is-typing'));
  $('eBody').addEventListener('blur', () =>
    setTimeout(() => {
      if (!typing()) $('entry').classList.remove('is-typing');
    }, 0)
  );
}
if (window.visualViewport) {
  const kb = () => {
    const v = window.visualViewport;
    const h = Math.max(0, window.innerHeight - v.height - v.offsetTop);
    document.documentElement.style.setProperty('--kb', (h > 80 ? h : 0) + 'px');
    document.documentElement.style.setProperty('--vvtop', Math.max(0, Math.round(v.offsetTop)) + 'px');
  };
  visualViewport.addEventListener('resize', kb);
  visualViewport.addEventListener('scroll', kb);
}

window.addEventListener('resize', () => {
  resetTrack($('weektrack'));
  resetTrack($('sctrack'));
});

/* runder Knopf weicht beim Runterscrollen aus und kommt beim Hochscrollen zurück */
for (const v of VIEWS) {
  const view = $(v),
    btn = view.querySelector('.floatbtn');
  let last = 0;
  if (!btn) continue; // Startseite hat keinen runden Knopf mehr (Plus sitzt im Kopf)
  view.addEventListener(
    'scroll',
    () => {
      if (v === 'home' && isDesktop()) return;
      const y = view.scrollTop,
        atEnd = y + view.clientHeight >= view.scrollHeight - 8;
      if (typing()) btn.classList.remove('afar');
      else if (y > last + 6 && y > 40 && !atEnd) btn.classList.add('afar');
      else if (y < last - 6 || atEnd || y <= 40) btn.classList.remove('afar');
      last = y;
    },
    { passive: true }
  );
}

/* iPhone: im weichen Auslauf unten ein kleiner Pfeil nach oben – erscheint, sobald man ein Stück gescrollt hat,
   und bringt einen ganz nach oben */
(function toTop() {
  const UP =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 18.5V6M6.5 11.5L12 6l5.5 5.5"/></svg>';
  const views = ['settings'].map((v) => {
    const view = $(v),
      b = document.createElement('button');
    b.className = 'totop';
    b.setAttribute('aria-label', 'Nach oben');
    b.tabIndex = -1;
    b.dataset.kbd = '';
    b.innerHTML = UP;
    view.appendChild(b);
    const upd = () => {
      const on =
        !isDesktop() &&
        view.scrollTop > Math.max(500, view.clientHeight * 0.9) &&
        S.stack[S.stack.length - 1] === v &&
        !typing();
      if (on !== b.classList.contains('on')) {
        b.classList.toggle('on', on);
        b.tabIndex = on ? 0 : -1;
      }
    };
    view.addEventListener('scroll', upd, { passive: true });
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      b.classList.remove('on');
      view.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    return upd;
  });
  S.syncTop = () => views.forEach((f) => f());
})();

/* Startseite: nach unten ziehen = aktualisieren */
(function yearSwipe() {
  // iPhone, im Jahr: waagerecht = Jahr wechseln (Tage folgen gedämpft ×0,38), nach oben = zurück in den Monat; die Geste gehört ganz der Jahresebene
  const home = $('home');
  let y0 = null,
    x0 = 0,
    t0 = 0,
    mode = null,
    v = 0,
    lx = 0,
    lt = 0;
  const reset = () => {
    const l = $('yearlay');
    l.classList.remove('dragging');
    l.style.removeProperty('--dx');
    l.style.removeProperty('--do');
  };
  home.addEventListener(
    'touchstart',
    (e) => {
      mode = null;
      y0 = S.yr && e.touches.length === 1 ? e.touches[0].clientY : null;
      x0 = lx = e.touches[0].clientX;
      t0 = lt = performance.now();
      v = 0;
    },
    { passive: true }
  );
  home.addEventListener(
    'touchmove',
    (e) => {
      if (y0 == null || !S.yr) return;
      const dy = e.touches[0].clientY - y0,
        dx = e.touches[0].clientX - x0,
        n = performance.now();
      v = (e.touches[0].clientX - lx) / Math.max(1, n - lt);
      lx = e.touches[0].clientX;
      lt = n;
      // 'y' bleibt Kandidat für „nach oben“ (kleine Schritte)
      if (mode !== 'x') {
        if (dy < -28 && Math.abs(dy) > Math.abs(dx) * 1.5) {
          mode = 'up';
          y0 = null;
          yrLeave(S.hm.m);
          return;
        }
        if (!mode) {
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) mode = 'x';
          else if (Math.abs(dy) > 12) mode = 'y';
        }
      }
      if (e.cancelable && mode) e.preventDefault();
      if (mode === 'x' && !trackBusy) {
        const l = $('yearlay');
        l.classList.add('dragging');
        l.style.setProperty('--dx', (dx * 0.38).toFixed(1) + 'px');
        l.style.setProperty('--do', Math.max(0.25, 1 - Math.abs(dx) / 420).toFixed(3));
      }
    },
    { passive: false }
  );
  const end = (e) => {
    if (mode !== 'x' || !S.yr) {
      mode = null;
      return;
    }
    const dx = (e.changedTouches ? e.changedTouches[0].clientX : lx) - x0;
    mode = null;
    if (!trackBusy && (Math.abs(dx) > 70 || Math.abs(v) > 0.5)) yrMove(dx < 0 ? 1 : -1);
    else {
      const l = $('yearlay'),
        d = l.style.getPropertyValue('--dx') || '0px',
        o = l.style.getPropertyValue('--do') || '1';
      reset();
      l.querySelectorAll('.yz').forEach((c) =>
        c.animate(
          [
            { transform: 'translate3d(' + d + ',0,0)', opacity: o },
            { transform: 'none', opacity: 1 }
          ],
          { duration: 550, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
        )
      );
    }
  };
  home.addEventListener('touchend', end, { passive: true });
  home.addEventListener(
    'touchcancel',
    () => {
      mode = null;
      reset();
    },
    { passive: true }
  );
})();
(function searchSwipeClose() {
  // iPhone: bei offener Suche am Listenanfang nach unten wischen schließt sie (Ziehen-zum-Aktualisieren ist dann aus)
  const home = $('home');
  let x0 = 0,
    y0 = null;
  home.addEventListener(
    'touchstart',
    (e) => {
      y0 = !isDesktop() && S.dsearch && home.scrollTop <= 8 && e.touches.length === 1 ? e.touches[0].clientY : null;
      x0 = e.touches[0].clientX;
    },
    { passive: true }
  );
  home.addEventListener(
    'touchmove',
    (e) => {
      if (y0 == null) return;
      const dy = e.touches[0].clientY - y0,
        dx = e.touches[0].clientX - x0;
      if (dy > 90 && dy > Math.abs(dx) * 1.8 && home.scrollTop <= 8) {
        y0 = null;
        deskSearch(false);
      }
    },
    { passive: true }
  );
})();
(function pullToRefresh() {
  const home = $('home'),
    ptr = $('ptr');
  const TH = 80;
  let y0 = null,
    x0 = 0,
    dist = 0,
    busy = false;
  home.addEventListener(
    'touchstart',
    (e) => {
      if (busy || isDesktop() || S.yr || S.dsearch || home.scrollTop > 0 || e.touches.length !== 1) {
        y0 = null;
        return;
      }
      y0 = e.touches[0].clientY;
      x0 = e.touches[0].clientX;
      dist = 0;
    },
    { passive: true }
  );
  home.addEventListener(
    'touchmove',
    (e) => {
      if (y0 == null) return;
      // waagerecht (Monat wechseln) ist kein Ziehen zum Aktualisieren
      if (Math.abs(e.touches[0].clientX - x0) > Math.abs(e.touches[0].clientY - y0)) {
        dist = 0;
        return;
      }
      dist = e.touches[0].clientY - y0;
      if (dist <= 0 || home.scrollTop > 0) {
        if (dist <= 0) {
          ptr.classList.remove('pulling', 'ready');
          ptr.style.opacity = '';
          ptr.style.transform = '';
        }
        return;
      }
      const p = Math.min(1, dist / TH);
      ptr.classList.add('pulling');
      ptr.classList.toggle('ready', p >= 1);
      ptr.style.setProperty('--p', p.toFixed(3));
      ptr.style.opacity = String(Math.min(1, p * 1.6));
      ptr.style.transform = 'translateY(' + (-14 + 18 * p) + 'px)';
    },
    { passive: true }
  );
  async function release() {
    if (y0 == null) return;
    y0 = null;
    ptr.classList.remove('pulling');
    if (dist < TH) {
      ptr.classList.remove('ready');
      ptr.style.opacity = '';
      ptr.style.transform = '';
      ptr.style.removeProperty('--p');
      return;
    }
    busy = true;
    ptr.classList.add('spin');
    ptr.style.opacity = '1';
    ptr.style.transform = 'translateY(4px)';
    const t0 = Date.now();
    try {
      await saveCur();
      if (Sync.on()) await Sync.run(true);
      renderHome();
    } catch (e) {}
    setTimeout(
      () => {
        ptr.style.opacity = '';
        ptr.style.transform = '';
        setTimeout(() => {
          ptr.classList.remove('spin', 'ready');
          ptr.style.removeProperty('--p');
          busy = false;
        }, 350);
      },
      Math.max(0, 700 - (Date.now() - t0))
    );
  }
  home.addEventListener('touchend', release, { passive: true });
  home.addEventListener('touchcancel', release, { passive: true });
})();

function fitStuck(stuck) {
  // eingeklappt: Titel so weit verkleinern, dass er die Lupe nicht berührt
  for (const h of [$('homeTitle'), $('homeTitleNext')]) {
    const t = h.querySelector('.t'),
      y = h.querySelector('.y');
    if (!t || !y) continue;
    const w = t.offsetWidth + 12 + y.offsetWidth,
      room = $('stickyTitle').clientWidth - 24 - 58 - 44; /* Lupe + Plus im Kopf */
    const k = stuck && w > room ? Math.max(0.7, room / w) : 1;
    h.style.scale = k < 1 ? k.toFixed(3) : '';
  }
}
/* Monatstitel an die Liste gekoppelt: kommt der kleine Monat der Liste unten an der Kante an,
   schiebt sich der große Monat im selben Tempo nach oben weg und der neue gleitet von unten nach. */
const monthLabel = (mk) => {
  const d = parseKey(mk + '-01');
  return MONTHS[d.getMonth()] + '|' + d.getFullYear();
};
function listMonthAt(edge) {
  // aktueller Monat an der Kante + der nächste kleine Monat darunter samt Fortschritt
  const L = $('list'),
    Z = 96;
  let cur = null,
    next = null,
    p = 0;
  for (const s of L.querySelectorAll('.sep[data-month]')) {
    const top = s.getBoundingClientRect().top;
    if (top <= edge) cur = s.dataset.month;
    else {
      if (top < edge + Z) {
        next = s.dataset.month;
        p = 1 - (top - edge) / Z;
      }
      break;
    }
  }
  if (!cur) {
    const r = L.querySelector('.row:not(.todaycard)');
    cur = r ? r.dataset.date.slice(0, 7) : null;
  }
  return { cur: cur && monthLabel(cur), next: next && monthLabel(next), p };
}
function setTitleNow(label) {
  const h = $('homeTitle'),
    [m, y] = label.split('|');
  const t = h.querySelector('.t'),
    yy = h.querySelector('.y');
  if (t && yy && (t.dataset.to || t.textContent) === m && (yy.dataset.to || yy.textContent) === y) return false;
  h.innerHTML = titleHTML(m, y);
  return true;
}
function linkTitle(next, p) {
  const h = $('homeTitle'),
    n = $('homeTitleNext');
  // der nachrückende Titel bekommt gleich die Skalierung des eingeklappten Kopfs
  if (next && n.dataset.l !== next) {
    const [m, y] = next.split('|');
    n.innerHTML = titleHTML(m, y);
    n.dataset.l = next;
    if (!isDesktop()) fitStuck($('stickyTitle').classList.contains('stuck'));
  }
  const e = p * p * (3 - 2 * p),
    D = 34; // weich beschleunigen und abbremsen
  h.style.translate = e ? '0 ' + (-e * D).toFixed(1) + 'px' : '';
  h.style.opacity = e ? String(Math.max(0, 1 - e * 1.5).toFixed(3)) : '';
  n.style.translate = '0 ' + ((1 - e) * D).toFixed(1) + 'px';
  n.style.opacity = next ? String(Math.max(0, (e - 0.25) / 0.75).toFixed(3)) : '0';
}
/* Startseite: Monatstitel bleibt oben stehen und folgt dem Monat der Einträge darunter */
(function stickyTitle() {
  const home = $('home'),
    bar = $('stickyTitle');
  let raf = 0,
    shown = '';
  let fitKey = '';
  function update() {
    raf = 0;
    const barRect = bar.getBoundingClientRect(),
      homeRect = home.getBoundingClientRect(),
      safeT = parseFloat(getComputedStyle(bar).top) || 0;
    const stuck = home.scrollTop > 0 && barRect.top <= homeRect.top + safeT + 0.5;
    let label = isDesktop() ? S.listTitle || S.sideTitle : S.weekTitle;
    if (isDesktop()) {
      bar.classList.toggle('stuck', stuck);
      bar.querySelector('.stickysearch').tabIndex = stuck ? 0 : -1;
      home.classList.remove('sqstuck');
      if (!label) return;
      shown = label;
      if (S.listTitle) setTitleNow(label);
      else {
        linkTitle(null, 0);
        animTitle(label, S.titleDir || 0, S.titleVert);
      }
      S.titleDir = 0;
      S.titleVert = false;
      return;
    }
    /* P · Safari (iPhone): erst alles messen, dann alles schreiben – vorher wechselten Schreiben (--p,
       Deckkraft) und Messen je Bild mehrfach
       (erzwungener Stil/Layout zwei- bis dreimal pro Bild). Was --pt verschiebt (Liste, Zählzeile), wird vor
       dem Schreiben gemessen und um die Änderung (dpt) versetzt. */
    // Monatsblock: --p (0 Monat offen … 1 Woche) kommt aus dem Zustand S.mOpen (siehe monthSnap): im Leerlauf 1
    // (Woche), beim Tippen aus einem Tween,
    // bei offenem Monat und Scrollen 1:1 aus der Scrollposition. Scrollen allein fährt den Monat nie aus.
    const wk = $('weekwrap'),
      L = $('list'),
      tb = bar.offsetHeight,
      hero = home.querySelector(':scope > .hero');
    // so weit scrollt der obere Streifen weg, bevor der Monat einklappt
    const d0 = (S.d0 = hero ? Math.max(0, hero.offsetHeight - safeT) : 0);
    // mCalc kann am Ende des Einklappens die Höhe umstellen (selten) – danach wird frisch gemessen
    const p = S.mCalc ? S.mCalc() : 1,
      pt = S.mPt ? S.mPt(p) : 0;
    // während der Kompositor-Bewegung (S) liegt die Liste dort, wo die Animation sie zeigt
    const pChange = p !== S.hpA || pt !== S.ptA,
      ptLive = S.ptLive ? S.ptLive() : null,
      ptOld = ptLive != null ? ptLive : parseFloat(home.style.getPropertyValue('--pt')) || 0;
    const dpt = pChange && !S.yr && !S.yrT ? Math.round(pt * 10) / 10 - ptOld : 0;
    const wkr = wk.getBoundingClientRect(),
      blockBottom = Math.max(
        barRect.bottom,
        S.yr || S.yrT ? wkr.bottom : wkr.top + 48 + (S.mOpen ? (S.hch || HM_CH) * (1 - p) : 0)
      );
    const card = L.querySelector('.todaycard'),
      cardBottom = card ? card.getBoundingClientRect().bottom + dpt : 0;
    const heroR = home.querySelector(':scope > .herorest'),
      listTop = L.getBoundingClientRect().top + dpt;
    const fades = [
      [$('todayLine'), 0, 0],
      [document.querySelector('#home .herofoot'), 6, 6]
    ]
      .filter((x) => x[0])
      .map(([el, pt_, pb]) => {
        // im Jahr (und beim Verlassen) liegen Heute-Linie und Fußzeile nie unter dem Block – sonst blieben sie nach
        // dem Schließen ausgeblendet
        if (S.yr || S.yrT) return [el, 1];
        const r = el.getBoundingClientRect(),
          t0 = r.top + dpt + pt_,
          b0 = r.bottom + dpt - pb;
        return [el, Math.max(0, Math.min(1, (b0 - blockBottom) / Math.max(1, b0 - t0)))];
      });
    const edge = blockBottom + (stuck ? 14 : 0);
    let link = { next: null, p: 0 };
    // Kicker liegen in der Liste: um dpt versetzt messen
    if (stuck && listTop < edge) {
      link = listMonthAt(edge - dpt);
      if (link.cur) label = link.cur;
    }
    // ab hier nur noch schreiben
    if (stuck !== bar.classList.contains('stuck')) {
      bar.classList.toggle('stuck', stuck);
      bar.querySelector('.stickysearch').tabIndex = stuck ? 0 : -1;
    }
    // Suche + eingeklappt: das Feld rückt an die Stelle des Titels
    home.classList.toggle('sqstuck', stuck && !!S.dsearch);
    if (tb && S.tb !== tb) {
      S.tb = tb;
      home.style.setProperty('--tb', tb + 'px');
    }
    if (pChange) {
      const was = (S.hpA == null ? 1 : S.hpA) > 0.999;
      S.hpA = S.hp = p;
      S.ptA = pt;
      wk.style.setProperty('--p', p.toFixed(4));
      clearTimeout(S.psT);
      S.psT = setTimeout(
        () => $('weektrack').style.setProperty('--ps', p.toFixed(4)),
        160
      ); /* Nachbarfelder (außerhalb des Bildes) folgen erst nach der Bewegung */
      if (!S.yr && !S.yrT) home.style.setProperty('--pt', pt.toFixed(1) + 'px');
      const col = p > 0.5;
      if (col !== wk.classList.contains('col')) {
        wk.classList.toggle('col', col);
        hmPill();
      }
      if (p > 0.999 !== was) hmPill();
    }
    {
      // Plus im Kopf (iPhone): sichtbar, wenn heute schon etwas steht oder die Heute-Karte aus dem Bild ist
      const hp = $('headPlus'),
        on = !S.dsearch && !S.yr && !S.yrT && stuck && (!card || cardBottom <= blockBottom + 2);
      // oben (Kopf noch nicht eingeklappt) und heute schon ein Eintrag: das Plus sitzt oben in der Leiste neben den Einstellungen
      home.classList.toggle('plustop', !card);
      if (on !== hp.classList.contains('on')) {
        hp.classList.toggle('on', on);
        hp.tabIndex = on ? 0 : -1;
      }
    }
    // runde Außenecken unter dem Block (.capped) genau dann, wenn die echte Kante der Liste unter den Block
    // geschoben ist – dann deckt sich ihre Rundung mit den Ecken
    const cap = !S.yr && !S.yrT && !!heroR && listTop <= blockBottom + 0.5;
    if (cap !== wk.classList.contains('capped')) wk.classList.toggle('capped', cap);
    const pin = p > 0.999 && cap;
    if (pin !== wk.classList.contains('pinned')) {
      wk.classList.toggle('pinned', pin);
      hmPill();
    }
    // was unter den Monatsblock gleitet, blendet weich aus
    for (const [el, f] of fades) {
      const o = f < 1 ? (f * f).toFixed(3) : '';
      if (el._o !== o) {
        el._o = o;
        el.style.opacity = o;
      }
    }
    S.listLinked = !!(stuck && link.cur && link.p !== undefined && listTop < edge);
    let refit = false;
    if (label && label !== shown && !S.titleHold) {
      shown = label;
      refit = setTitleNow(label);
    }
    linkTitle(link.next, link.p);
    yMonthLink(S.listLinked ? link.cur : null, link.next, link.p);
    // Titel nur neu einpassen, wenn sich Zustand oder Text geändert haben (fitStuck misst die Breite – je Bild
    // wäre das ein erzwungenes Layout)
    const fk = stuck + '|' + $('homeTitle').textContent + '|' + $('homeTitleNext').textContent;
    if (refit || fk !== fitKey) {
      fitKey = fk;
      fitStuck(stuck);
    }
  }
  home.addEventListener(
    'scroll',
    () => {
      if (!raf) raf = requestAnimationFrame(update);
    },
    { passive: true }
  );
  S.updateHomeTitle = () => {
    shown = '';
    update();
  };
  S.updateHomeTitleSoft = () => update();
})();

/* iPhone: Woche zuerst. Der Kopf ist im Leerlauf die Wochenzeile (S.mOpen = false, p = 1). Der Titel-Tipp fährt
   den Monat aus bzw. ein (Tween von --p, 0,55 s, --sheet;
   unterbrechbar). Ist der Monat offen, klappt Scrollen ihn 1:1 mit dem Finger zur Woche ein (p aus der
   Scrollposition, ab S.mRef); lässt man in der Mitte los, gleitet er
   ganz zu oder ganz auf. Nach oben scrollen fährt nie aus. Layout: .mopen gibt dem Kopf die Höhe des Monats
   (sticky: am Listenanfang schiebt er die Liste, weiter unten
   überlagert er die oberen Karten). Der Wechsel Woche ⇄ Monat ändert die Höhe einmal sofort; die Liste hält per
   transform (--pt, Rest R) und scrollTop (Ausgleich) ihren Platz,
   während nur transform/opacity laufen. */
(function monthSnap() {
  const home = $('home');
  let touching = false,
    t = 0,
    tw = 0,
    y1 = 0,
    t1 = 0,
    v = 0,
    anim = 0,
    to = 1;
  const bez = (x1, y1_, x2, y2) => (x) => {
    // cubic-bezier wie --sheet
    let a = 0,
      b = 1,
      m = 0;
    for (let i = 0; i < 18; i++) {
      m = (a + b) / 2;
      const cx = 3 * (1 - m) * (1 - m) * m * x1 + 3 * (1 - m) * m * m * x2 + m * m * m;
      if (cx < x) a = m;
      else b = m;
    }
    return 3 * (1 - m) * (1 - m) * m * y1_ + 3 * (1 - m) * m * m * y2 + m * m * m;
  };
  const sheet = bez(0.32, 0.72, 0, 1),
    D = 550; // --t3
  const hch = () => S.hch || HM_CH,
    reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Stromsparmodus (S): Monat aus/ein läuft nicht mehr als rAF-Tween (Safari drosselt rAF im Energiesparmodus
     auf 30 Bilder/s), sondern als vorgerechnete
     Web-Animationen auf transform/opacity jedes Verbrauchers von --p (Kompositor). S.hp liest während der
     Bewegung die aktuelle Stelle aus der Uhr der Animation. */
  let hpv = 1,
    fly = null; // fly = { from, to, dur, anims, master }
  const flyP = () => {
    const k = Math.min(1, Math.max(0, (fly.master.currentTime || 0) / fly.dur));
    return fly.from + (fly.to - fly.from) * sheet(k);
  };
  S.ptLive = () => (fly && !S.yr && !S.yrT ? Math.round(S.mPt(flyP()) * 10) / 10 : null);
  Object.defineProperty(S, 'hp', {
    get: () => (fly ? flyP() : hpv),
    set: (x) => {
      hpv = x;
    },
    configurable: true
  });
  S.mOpen = false;
  S.mR = 0;
  S.mP0 = 0;
  S.mRef = 0;
  S.hp = 1;
  const stop = () => {
    if (tw) {
      cancelAnimationFrame(tw);
      tw = 0;
    }
  };
  // hält die Stelle fest (S.hp); der Aufrufer schreibt sie im selben Takt (refresh/run)
  const stopP = () => {
    if (fly) {
      const p = flyP(),
        f = fly;
      fly = null;
      hpv = p;
      clearTimeout(f.mid);
      f.anims.forEach((a) => a.cancel());
    }
    anim = 0;
  };
  const refresh = () => {
    if (S.updateHomeTitleSoft) S.updateHomeTitleSoft();
  };
  const layout = (open) => {
    const w = $('weekwrap');
    w.style.transition = 'none';
    w.classList.toggle('mopen', open);
    void w.offsetHeight;
    w.style.transition = '';
  };
  // so viel der Höhenänderung hält die Liste per transform, der Rest per scrollTop
  const restR = () => Math.max(0, Math.min(hch(), hch() - Math.max(0, home.scrollTop - (S.d0 || 0))));
  // p aus dem Zustand (wird von update() in stickyTitle gefragt)
  S.mCalc = () => {
    if (S.yr || S.yrT || anim) return S.hp == null ? 1 : S.hp;
    if (!S.mOpen) return 1;
    const s = home.scrollTop,
      H = hch();
    if (s < S.mRef) S.mRef = Math.max(S.d0 || 0, s);
    const p = Math.max(0, Math.min(1, (s - S.mRef) / H));
    if (p > 0.9995) {
      closeLayout();
      return 1;
    }
    if (p <= 0 && S.mR) S.mR = 0; // wieder ganz offen: Liste liegt am natürlichen Platz
    return p;
  };
  S.mPt = (p) => (S.mR ? (-S.mR * Math.max(0, p - S.mP0)) / Math.max(0.001, 1 - S.mP0) : 0);
  function closeLayout() {
    // Woche erreicht: Höhe zurück auf eine Zeile, die Liste bleibt optisch stehen (scrollTop gleicht aus)
    const s = home.scrollTop,
      ds = hch() - S.mR;
    stop();
    stopP();
    S.mOpen = false;
    S.mR = 0;
    S.mP0 = 0;
    S.hp = 1;
    S.hpA = null;
    layout(false);
    home.style.setProperty('--pt', '0px');
    home.scrollTop = Math.max(0, s - ds);
  }
  /* Alle Verbraucher von --p als Funktion von p (wie in styles.css: .wkext, .weekwrap.mopen::after, .mday im
     sichtbaren Feld, Liste/Kopfrest per --pt,
     Ausblenden von Heute-Linie und Fußzeile in update()). Gemessen wird einmal vorab; die Bilder dazwischen rechnet der Kompositor. */
  function flyStart(from, target, dur) {
    const wk = $('weekwrap'),
      H = hch(),
      ptNow = parseFloat(home.style.getPropertyValue('--pt')) || 0,
      mopen = wk.classList.contains('mopen');
    // Stützstellen im p-Raum (16 + Knicke); lineare Größen brauchen nur Anfang und Ende for (let i = 1; i < 16;
    // i++) ps.add(from + (target - from) * i / 16);
    const ps = new Set([from, target]);
    for (const k of [S.mP0]) if (k > Math.min(from, target) && k < Math.max(from, target)) ps.add(k);
    const P = [...ps].sort((a, b) => (target > from ? a - b : b - a)),
      off = (p) => (Math.abs(target - from) < 1e-6 ? 0 : (p - from) / (target - from));
    const opt = { duration: dur, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
      anims = [];
    const go = (el, kf, o) => {
      try {
        const a = el.animate(kf, o ? { ...opt, ...o } : opt);
        anims.push(a);
        return a;
      } catch (e) {
        return null;
      }
    };
    const two = (fn) => [
      { offset: 0, ...fn(from) },
      { offset: 1, ...fn(target) }
    ];
    const many = (fn) => P.map((p) => ({ offset: off(p), ...fn(p) }));
    // erst messen (bevor eine Animation die Lage verschiebt): Heute-Linie/Fußzeile wie update() – Unterkante des
    // Monatsblocks gegen die Lage des Elements (wandert mit --pt)
    const bar = $('stickyTitle'),
      wkTop = wk.getBoundingClientRect().top,
      barB = bar.getBoundingClientRect().bottom;
    const bb = (p) => Math.max(barB, wkTop + 48 + (mopen ? H * (1 - p) : 0));
    const fades = [
      [$('todayLine'), 0, 0],
      [home.querySelector('.herofoot'), 6, 6]
    ]
      .filter((x) => x[0])
      .map(([el, a, b]) => {
        const r = el.getBoundingClientRect();
        return [
          el,
          (p) => {
            const d = S.mPt(p) - ptNow,
              t0 = r.top + d + a,
              b0 = r.bottom + d - b,
              f = Math.max(0, Math.min(1, (b0 - bb(p)) / Math.max(1, b0 - t0)));
            return { opacity: f * f };
          }
        ];
      });
    const ext = wk.querySelector(':scope > .wkext');
    const master =
      ext && mopen
        ? go(
            ext,
            two((p) => ({ transform: 'scaleY(' + (1 - p) + ')' }))
          )
        : null;
    if (mopen)
      go(
        wk,
        two((p) => ({ transform: 'translate3d(0,' + (-p * H).toFixed(2) + 'px,0)' })),
        { pseudoElement: '::after' }
      );
    /* bewegung-2 · Vorhang: der Monat gleitet als EIN Block (−sr·48·p), Zeilen unter der gewählten Woche setzen
       sich 6px; das Feld ist die Hülle der unteren Kante
       (gleitet um −mvh·p mit der Unterkante der dunklen Fläche, die Tage gegenläufig zurück), die feste Spur
       schneidet oben. Keine Skalierung, kein Deckkraft-Verlauf:
       nur genau bei p = 1 sind die übrigen Zeilen unsichtbar (hartes Umschalten am Anfang bzw. Ende, 1/10000
       des Wegs). Alles linear in p → zwei Stützstellen genügen. */
    const panel = wk.querySelector('.mpanel:nth-child(2)');
    if (panel) {
      const sr = parseFloat(panel.style.getPropertyValue('--sr')) || 0,
        mvh = parseFloat(panel.style.getPropertyValue('--mvh')) || H,
        hull = mopen && !wk.classList.contains('yrt');
      if (hull)
        go(
          panel,
          two((p) => ({ translate: '0 ' + (-mvh * p).toFixed(2) + 'px' }))
        );
      const E = 1e-4,
        pAt = (o) => from + (target - from) * o,
        end = (p) => p > 0.99995;
      for (const d of panel.querySelectorAll('.mday')) {
        const r = parseFloat(d.style.getPropertyValue('--r')) || 0,
          srow = d.classList.contains('srow'),
          out = d.classList.contains('out');
        const tf = (p) => 'translate3d(0,' + (((hull ? mvh : 0) - sr * 48 - (r > sr ? 6 : 0)) * p).toFixed(2) + 'px,0)';
        if (srow) {
          go(
            d,
            two((p) => ({ transform: tf(p), opacity: out ? 0.28 + 0.72 * p : 1 }))
          );
          continue;
        }
        // Sprung per step-end (die Kurve ist am Ende flach: linear über 1/10000 des Wegs wäre dort eine sichtbare Blende von ~0,1 s)
        const v = out ? 0.28 : 1,
          op = (p) => (end(p) ? 0 : v),
          kf = [{ offset: 0, transform: tf(from), opacity: op(from), ...(end(from) ? { easing: 'step-end' } : {}) }];
        if (end(from)) kf.push({ offset: E, transform: tf(pAt(E)), opacity: v });
        if (end(target)) kf.push({ offset: 1 - E, transform: tf(pAt(1 - E)), opacity: v, easing: 'step-end' });
        kf.push({ offset: 1, transform: tf(target), opacity: op(target) });
        go(d, kf);
      }
    }
    if (!S.yr && !S.yrT) {
      const ptf = (p) => ({ transform: 'translate3d(0,' + Math.round(S.mPt(p) * 10) / 10 + 'px,0)' });
      for (const el of home.querySelectorAll(':scope > .herorest, :scope > .list')) go(el, many(ptf));
    }
    for (const [el, fo] of fades) go(el, many(fo));
    fly = { from, to: target, dur, anims, master: master || anims[0] || { currentTime: dur } };
    if (!anims.length) return false;
    // Halbzeit (p über 0,5): Woche/Monat-Zustand (Heute-Kapsel, Trefferflächen) einmal umschalten, nicht erst am Ende
    const half = 0.5;
    if ((from - half) * (target - half) < 0) {
      let lo = 0,
        hi = 1;
      for (let i = 0; i < 20; i++) {
        const m = (lo + hi) / 2;
        if ((from + (target - from) * sheet(m) - half) * (from - half) > 0) lo = m;
        else hi = m;
      }
      fly.mid = setTimeout(() => {
        if (fly) refresh();
      }, hi * dur);
    }
    return true;
  }
  function run(target) {
    // Bewegung von --p zu target (0 Monat, 1 Woche); startet an der aktuellen Stelle
    stop();
    const from = S.hp == null ? 1 : S.hp;
    stopP();
    to = target;
    const dur = reduced() ? 0 : D * Math.max(0.3, Math.abs(target - from));
    const done = () => {
      anim = 0;
      if (target >= 1) closeLayout();
      else {
        S.hp = 0;
        S.mRef = Math.max(S.d0 || 0, home.scrollTop);
        if (S.mR) S.mR = 0;
      }
      refresh();
    };
    if (!dur) {
      const w = $('weekwrap');
      S.hp = target;
      w.classList.remove('mfade');
      void w.offsetWidth;
      w.classList.add('mfade');
      setTimeout(() => w.classList.remove('mfade'), 260);
      done();
      return;
    }
    anim = 1;
    if (!flyStart(from, target, dur)) {
      fly = null;
      S.hp = target;
      done();
      return;
    }
    const f = fly;
    f.master.finished
      .then(() => {
        if (fly !== f) return;
        fly = null;
        clearTimeout(f.mid);
        f.anims.forEach((a) => a.cancel());
        S.hp = target;
        done();
      })
      .catch(() => {}); // erst abbauen, dann Endzustand schreiben – im selben Takt, kein Bild dazwischen
  }
  S.monthToggle = () => {
    // Tipp auf den Titel: Woche → Monat, Monat → Woche; mitten in der Bewegung kehrt er um
    if (isDesktop() || S.yr || S.yrT) return;
    if (anim) {
      run(1 - to);
      return;
    }
    if (S.mOpen) {
      S.mR = restR();
      S.mP0 = S.hp || 0;
      stop();
      run(1);
      return;
    }
    const s = home.scrollTop,
      H = hch(),
      c = H - restR(); // Ausgleich per scrollTop (Liste am Anfang wird geschoben, weiter unten überlagert der Monat)
    S.mOpen = true;
    S.mR = H - c;
    S.mP0 = 0;
    S.hp = 1;
    S.hpA = null;
    S.mRef = Math.max(S.d0 || 0, s + c);
    layout(true);
    if (c) home.scrollTop = s + c;
    run(0);
    refresh();
  };
  // Suche: Monat weich zur Woche einklappen
  S.foldMonth = () => {
    if (!isDesktop() && !S.yr && S.mOpen && (S.hp == null ? 1 : S.hp) < 0.999 && !(anim && to === 1)) {
      if (!anim) {
        S.mR = restR();
        S.mP0 = S.hp || 0;
      }
      run(1);
    }
  };
  function takeover() {
    // Finger mitten in der Bewegung: dort weitermachen, wo sie gerade steht (Stelle sofort schreiben, sonst springt sie ein Bild lang zurück)
    if (!anim) return;
    stopP();
    S.mRef = home.scrollTop - (S.hp || 0) * hch();
    refresh();
  }
  function settle() {
    t = 0;
    if (touching || isDesktop() || tw || anim || !S.mOpen) return;
    const p = S.hp || 0;
    if (p <= 0.001 || p >= 0.999) return;
    const toCol = Math.abs(v) > 0.3 ? v > 0 : p > 0.5; // v > 0: Finger bewegt sich nach oben (Liste läuft nach unten)
    scrollTween(toCol ? home.scrollTop + (1 - p) * hch() : S.mRef);
  }
  function scrollTween(target) {
    stop();
    const from = home.scrollTop,
      t0 = performance.now();
    if (reduced()) {
      home.scrollTop = target;
      return;
    }
    (function step(now) {
      const k = Math.min(1, (now - t0) / D);
      home.scrollTop = from + (target - from) * sheet(k);
      tw = k < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }
  const arm = () => {
    clearTimeout(t);
    t = setTimeout(settle, 110);
  };
  home.addEventListener(
    'scroll',
    () => {
      if (!isDesktop() && !tw && !anim) arm();
    },
    { passive: true }
  );
  home.addEventListener(
    'touchstart',
    (e) => {
      stop();
      takeover();
      touching = true;
      clearTimeout(t);
      v = 0;
      y1 = e.touches[0].clientY;
      t1 = performance.now();
    },
    { passive: true }
  );
  home.addEventListener(
    'touchmove',
    (e) => {
      const y = e.touches[0].clientY,
        n = performance.now();
      v = (y1 - y) / Math.max(1, n - t1);
      y1 = y;
      t1 = n;
    },
    { passive: true }
  );
  const up = () => {
    touching = false;
    if (performance.now() - t1 > 120) v = 0;
    arm();
  };
  home.addEventListener('touchend', up, { passive: true });
  home.addEventListener('touchcancel', up, { passive: true });
  home.addEventListener(
    'wheel',
    () => {
      stop();
      takeover();
    },
    { passive: true }
  );
})();

/* Mac: Liste und Kalender gehen zusammen */
function topRowOfList() {
  const L = $('list'),
    r = L.getBoundingClientRect(),
    tc = L.querySelector('.row.todaycard'); // feste Heute-Karte oben überspringen
  const y = tc ? Math.max(52, tc.getBoundingClientRect().bottom - r.top + 14) : 52;
  const el = document.elementFromPoint(r.left + 60, r.top + y);
  let row = el && el.closest('.row, .sep');
  if (row && row.classList.contains('sep')) row = row.nextElementSibling;
  return row && row.classList.contains('row') && row.dataset.date ? row : null;
}
function sideJump(next, manual, after) {
  // zu einem Zeitraum gleiten; der Zielinhalt liegt schon im Nachbarfeld bereit
  const cur = S.side;
  const dir =
    cur.mode === 'week'
      ? Math.sign(next.w - cur.w)
      : cur.mode === 'month'
        ? Math.sign(next.y * 12 + next.m - (cur.y * 12 + cur.m))
        : Math.sign(next.y - cur.y);
  if (!dir || trackBusy) return;
  if (manual) S.listTitle = null;
  sideMove(dir, next, 460, after);
}
function scrollListTo(id, gentle) {
  // Wischen/Pfeile: Eintrag wandert nach oben; Klick: nur nachführen, wenn er nicht ganz sichtbar ist
  if (!isDesktop() || !id) return;
  const L = $('list'),
    tc = L.querySelector('.row.todaycard'),
    pad = tc ? tc.offsetHeight + 8 : 0; // feste Heute-Karte oben: Eintrag landet darunter, nicht dahinter
  const row = L.querySelector('.row[data-id="' + CSS.escape(id) + '"]');
  if (!row) return;
  let target;
  if (gentle) {
    const top = row.offsetTop - pad,
      bottom = row.offsetTop + row.offsetHeight - L.clientHeight;
    if (L.scrollTop > top) target = top;
    else if (L.scrollTop < bottom) target = bottom;
    else return;
  } else {
    const prev = row.previousElementSibling;
    // immer mit Luft zum dunklen Kopf
    target = (prev && prev.classList.contains('sep') ? prev.offsetTop : row.offsetTop) - pad;
  }
  target = Math.max(0, Math.min(target, L.scrollHeight - L.clientHeight));
  if (Math.abs(L.scrollTop - target) < 2) return;
  S.autoScrollUntil = performance.now() + 900;
  L.scrollTo({ top: target, behavior: 'smooth' });
}
(function listSync() {
  /* Mac: der Kalender fährt beim Scrollen mit dem Finger ein (wie eine einfahrende Leiste in iOS).
     Erst wird die Leiste kleiner, dann scrollt die Liste. Nach oben: am Listenanfang fährt sie wieder aus. */
  const L = $('list'),
    cal = $('sidecal'),
    inner = cal.querySelector('.scinner');
  let h = null,
    snapT = null,
    raf = 0;
  const full = () => inner.offsetHeight;
  /* S · Stromsparmodus: Die Karte ändert ihre Höhe (Einrasten nach dem Scrollen, Titel-Klick, Woche ⇄ Monat) nicht mehr per height-Übergang
     (Layout je Bild – im Energiesparmodus 30 Bilder/s), sondern das Layout springt einmal auf die KLEINERE Höhe
     (so hat die Liste unten nie eine Lücke)
     und sichtbar läuft alles per transform:
     · #sidecal ist so hoch wie die größere Höhe (negativer Rand gleicht aus) und schneidet per overflow:hidden;
     er gleitet nach oben, sein Inhalt
       gegenläufig – die Schnittkante wandert
     · unter der Karte gleitet ein Kartenboden (.cmext > i: dunkel, unten rund) aus einer Klammer – die runde Unterkante wandert mit
     · die Liste gleitet denselben Weg; ein Papierstreifen (.lcover) deckt unten den Überstand ab
     Unterbrechen (neues Einrasten, Trackpad, Tab) geht an der sichtbaren Stelle weiter. */
  const MD = 550,
    ME = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const mEase = (() => {
    const x1 = 0.32,
      y1 = 0.72,
      x2 = 0,
      y2 = 1;
    return (x) => {
      let a = 0,
        b = 1,
        m = 0;
      for (let i = 0; i < 20; i++) {
        m = (a + b) / 2;
        const cx = 3 * (1 - m) * (1 - m) * m * x1 + 3 * (1 - m) * m * m * x2 + m * m * m;
        if (cx < x) a = m;
        else b = m;
      }
      return 3 * (1 - m) * (1 - m) * m * y1 + 3 * (1 - m) * m * m * y2 + m * m * m;
    };
  })();
  let mo = null; // laufende Bewegung { h0, h1, fin, anims }
  const mVis = (m) => m.h0 + (m.h1 - m.h0) * mEase(Math.min(1, Math.max(0, (m.anims[0].currentTime || 0) / MD)));
  const hr = () => cal.closest('.herorest');
  function mEnd(hold) {
    // Bewegung abbauen; hold: an der sichtbaren Stelle festhalten (Unterbrechung), sonst Endzustand
    const m = mo;
    if (!m) return;
    mo = null;
    const v = hold ? mVis(m) : null;
    m.anims.forEach((a) => a.cancel());
    cal.style.marginBottom = '';
    hr().classList.remove('cmorph');
    $('home').classList.remove('lcv');
    cal.style.height = hold ? v + 'px' : m.fin;
    if (hold) h = v;
  }
  function morph(change) {
    // change() stellt die neue Höhe her (Stil/Klasse), morph lässt sie sichtbar gleiten
    // beim Start (Ansicht, Papierblatt, Schriften) steht die Karte sofort richtig – keine Bewegung beim Öffnen
    if (!S.ready) {
      if (mo) mEnd(false);
      change();
      return;
    }
    // sichtbare Lage der Zeile „x/y Tage · Heute“ (auch mitten in einer Bewegung)
    const nav = inner.querySelector('.scnav'),
      sv = nav ? nav.getBoundingClientRect().top : 0;
    let carry = null;
    if (mo) {
      carry = mo.fin;
      mEnd(true);
    }
    const held = cal.style.height,
      h0 = cal.getBoundingClientRect().height,
      l0 = L.getBoundingClientRect().top;
    change();
    let fin = cal.style.height;
    // change() setzt keine Höhe (z. B. Papierblatt, Woche ⇄ Monat): das Ziel der unterbrochenen Bewegung gilt
    // weiter – sonst blieb die Zwischenhöhe hängen (Karte mit leerem Raum)
    if (carry != null && fin === held) {
      fin = carry;
      cal.style.height = carry;
    }
    const h1 = cal.offsetHeight;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !cal.animate || Math.abs(h1 - h0) < 0.5) return;
    const d = Math.abs(h1 - h0),
      grow = h1 > h0,
      card = hr(),
      o = { duration: MD, easing: ME, fill: 'forwards' };
    let ext = card.querySelector(':scope > .cmext');
    if (!ext) {
      ext = document.createElement('div');
      ext.className = 'cmext';
      ext.setAttribute('aria-hidden', 'true');
      ext.innerHTML = '<i></i>';
      card.appendChild(ext);
    }
    cal.style.height = Math.max(h0, h1) + 'px';
    cal.style.marginBottom = -d + 'px';
    ext.style.height = d + 14 + 'px';
    card.classList.add('cmorph');
    $('home').classList.add('lcv');
    const T = (y) => 'translate3d(0,' + y.toFixed(1) + 'px,0)',
      a = (el, y0, y1) => el.animate([{ transform: T(y0) }, { transform: T(y1) }], o);
    const l1 = L.getBoundingClientRect().top; // Liste in der Endlage (kleinere Höhe); sie startet an ihrem alten Platz
    const anims = [
      a(cal, grow ? -d : 0, grow ? 0 : -d),
      a(inner, grow ? d : 0, grow ? 0 : d),
      a(ext.firstChild, grow ? -d : 0, grow ? 0 : -d),
      a(L, l0 - l1, l0 - l1 + (h1 - h0))
    ];
    // Woche ⇄ Monat: die Zeile fährt mit der Kartenkante, statt in einem Bild zu springen bzw. zu verschwinden
    if (nav) {
      const dn = sv - nav.getBoundingClientRect().top;
      if (Math.abs(dn) > 0.5) anims.push(a(nav, dn, 0));
    }
    const m = (mo = { h0, h1, fin, anims });
    anims[0].finished
      .then(() => {
        if (mo === m) mEnd(false);
      })
      .catch(() => {});
  }
  S.calMorph = (change) => {
    if (isDesktop()) morph(change);
    else change();
  };
  function apply(nh, snap) {
    if (snap) {
      morph(() => applyNow(nh, true));
      return;
    }
    if (mo) mEnd(true);
    applyNow(nh, false);
  }
  function applyNow(nh, snap) {
    const f = full();
    h = Math.max(0, Math.min(f, nh));
    cal.style.height = h >= f ? '' : h + 'px';
    const p = f ? h / f : 1;
    inner.style.transition = snap ? 'opacity .55s var(--sheet)' : 'none';
    inner.style.opacity = String(Math.max(0, (p - 0.25) / 0.75).toFixed(3));
    $('home').classList.toggle('cal-in', h <= 0.5);
    updateTitle();
  }
  let userTop = false; // nur wenn der Mensch selbst nach oben scrollt (nicht beim Nachführen nach einem Klick)
  function toNow() {
    // ganz oben steht wieder der heutige Zeitraum (premium-6) – vorher blieb der Monat des zuletzt angeklickten Eintrags stehen
    if (S.dsearch || trackBusy) return;
    const t = today(),
      s = S.side;
    let ch = false;
    if (s.mode === 'week') {
      if (s.w !== 0) {
        s.w = 0;
        ch = true;
      }
    } else if (s.y !== t.getFullYear() || (s.mode === 'month' && s.m !== t.getMonth())) {
      s.y = t.getFullYear();
      s.m = t.getMonth();
      ch = true;
    }
    if (ch) {
      S.listTitle = null;
      renderSide();
      updateSideSel();
    }
  }
  function updateTitle() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const on = L.scrollTop > 2 && $('home').classList.contains('cal-in');
      if (!on && L.scrollTop <= 2 && userTop) toNow();
      userTop = false;
      const link = on ? listMonthAt(L.getBoundingClientRect().top) : null;
      S.listTitle = link && link.cur ? link.cur : null;
      S.updateHomeTitleSoft && S.updateHomeTitleSoft();
      if (link) linkTitle(link.next, link.p);
      yMonthLink(link && link.cur ? link.cur : null, link && link.next, link ? link.p : 0);
    });
  }
  function settle() {
    // nach dem Loslassen sanft ganz ein- oder ausfahren
    const f = full();
    if (h == null || h <= 0 || h >= f) return;
    apply(h > f * 0.5 && L.scrollTop <= 0 ? f : 0, true);
  }
  L.addEventListener(
    'wheel',
    (e) => {
      if (!isDesktop() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (mo) mEnd(true); // mitten im Einrasten: der Finger übernimmt an der sichtbaren Stelle
      const f = full();
      if (h == null) h = f;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (dy > 0 && h > 0) {
        e.preventDefault();
        apply(h - dy);
      } else if (dy < 0 && L.scrollTop <= 0 && h < f) {
        e.preventDefault();
        userTop = true;
        apply(h - dy);
      } else return;
      clearTimeout(snapT);
      snapT = setTimeout(settle, 160);
    },
    { passive: false }
  );
  L.addEventListener(
    'scroll',
    () => {
      if (!isDesktop()) return;
      if (performance.now() > (S.autoScrollUntil || 0)) userTop = true;
      updateTitle();
    },
    { passive: true }
  );
  S.calIsOpen = () => h == null || h >= full() - 0.5;
  S.calOpen = () => {
    // auf die volle Höhe der (neuen) Ansicht ausfahren – an der sichtbaren Stelle weiter, auch mitten in einer anderen Bewegung
    morph(() => {
      cal.style.height = '';
      h = full();
    });
    inner.style.transition = 'opacity .55s var(--sheet)';
    inner.style.opacity = '1';
    $('home').classList.remove('cal-in');
    updateTitle();
  };
  // zugang-12: Titel wie ein Knopf
  $('homeTitle').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      e.currentTarget.click();
    }
  });
  $('homeTitle').addEventListener('click', () => {
    if (!isDesktop()) {
      if (S.yr) yrLeave(S.hm.m);
      // gescrollt: Tipp bringt die Liste nach oben
      else if ($('home').scrollTop > 8)
        $('home').scrollTo({
          top: 0,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        });
      else S.monthToggle();
      return;
      // iPhone: Woche ⇄ Monat, im Jahr zurück
    }
    if ($('home').classList.contains('cal-in') || (h != null && h < full())) {
      // ausfahren, und zwar dort, wo die Liste gerade steht
      const row = topRowOfList();
      if (row) {
        const d = parseKey(row.dataset.date);
        if (S.side.mode === 'week') S.side.w = weekOf(d);
        else {
          S.side.y = d.getFullYear();
          S.side.m = d.getMonth();
        }
      }
      S.listTitle = null;
      renderSide();
      updateSideSel();
      apply(full(), true);
      return;
    }
    // Kalender offen: im Monat zoomt der Titel ins Jahr, im Jahr zurück in den Monat (wie am iPhone); in der Woche
    // fährt er den Kalender ein (Woche/Monat/Jahr bleibt, wie es ist)
    if (S.side.mode === 'month') setSideMode('year');
    else if (S.side.mode === 'year') setSideMode('month');
    else apply(0, true);
  });
})();

/* Tippen/Klicken in die freie Fläche unter dem Text: weiterschreiben am Ende */
$('entry').addEventListener('click', (ev) => {
  const b = $('eBody');
  if (
    S.stack[S.stack.length - 1] !== 'entry' ||
    ev.defaultPrevented ||
    b.contains(ev.target) ||
    ev.target.closest('button,a,input,label,img,.eimp,#ePhotos')
  )
    return;
  const r = b.getBoundingClientRect();
  if (ev.clientY < r.bottom || ev.clientX < r.left - 40 || ev.clientX > r.right + 40) return;
  if (document.activeElement !== b) focusEnd(b);
});

/* ---------- Drücken gibt nach ----------
   Karten .98, Kalendertage und kleine Symbole .92, alle übrigen Knöpfe .96; 0,16 s (--t1) hin und zurück.
   Die einzelne Eigenschaft `scale` (per Web Animations) stört kein bestehendes transform/transition und läuft
   auf iPhone wie Mac über Pointer-Ereignisse (kein :active-Umweg).
   Wer die Ausgangsfläche einer Karte misst (sfOpen, holdPeek), ruft vorher pressClear(el) auf. */
const pressClear = (el) => {
  if (el && el.getAnimations)
    el.getAnimations().forEach((a) => {
      if (a.press) a.cancel();
    });
};
(function press() {
  let cur = null,
    x0 = 0,
    y0 = 0;
  const t1 = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t1')) * 1000 || 160;
  const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
  function pick(el) {
    if (!el || !el.closest || el.closest('.rep,.lp-pv,.rail,#hapL')) return null;
    // Mac: Tage geben nicht nach – Safari zeichnete den Ring (::before) während der Drück-Animation nicht neu, er
    // kam erst beim zweiten Klick
    const day = el.closest('.wday,.cell,.mday');
    if (day) {
      if (isDesktop()) return null;
      const d = day.querySelector('.dot');
      return d ? [d, 0.92] : null;
    }
    const row = el.closest('.row,.otd,.yz');
    if (row) return row.matches('.row.is-open,.row.swiping,.row.lp-press') ? null : [row, 0.98];
    const b = el.closest('button,[data-act],.btn,label.wrow');
    if (!b || b.disabled || b.matches('.newbtn,#hapL')) return null;
    if (b.matches('.iconbtn,.trash,.done,.calbtn,.totop,.back,.roundbtn')) return [b, 0.92];
    if (b.matches('.trow,.tr,.sect .wrow,.lseg button')) return [b, 0.98];
    return [b, 0.96];
  }
  function down(e) {
    if (e.button > 0) return;
    release();
    const p = pick(e.target);
    if (!p) return;
    const [el, k] = p;
    x0 = e.clientX;
    y0 = e.clientY;
    pressClear(el);
    const a = el.animate([{ scale: '1' }, { scale: String(k) }], { duration: t1(), easing: EASE, fill: 'forwards' });
    a.press = true;
    cur = { el, a };
  }
  function release() {
    if (!cur) return;
    const { el, a } = cur;
    cur = null;
    const from = getComputedStyle(el).scale;
    a.cancel();
    if (!el.isConnected || from === 'none') return;
    const b = el.animate([{ scale: from }, { scale: '1' }], { duration: t1(), easing: EASE });
    b.press = true;
  }
  document.addEventListener('pointerdown', down, { passive: true, capture: true });
  // Wischen oder Scrollen: sofort loslassen
  document.addEventListener(
    'pointermove',
    (e) => {
      if (cur && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) release();
    },
    { passive: true, capture: true }
  );
  for (const t of ['pointerup', 'pointercancel', 'dragstart', 'contextmenu'])
    document.addEventListener(t, release, { passive: true, capture: true });
  window.addEventListener('blur', release);
  window.pressDeeper = (el, k) => {
    // Gedrückt halten: die Karte gibt noch etwas weiter nach
    if (!cur || cur.el !== el) return;
    const from = getComputedStyle(el).scale;
    cur.a.cancel();
    cur.a = el.animate([{ scale: from === 'none' ? '1' : from }, { scale: String(k) }], {
      duration: t1(),
      easing: EASE,
      fill: 'forwards'
    });
    cur.a.press = true;
  };
})();

/* ---------- zugang-12 · Tastatur ----------
   Kalendertage, Monate im Jahr und Karten der Liste sind je EIN Tab-Halt (wandernder tabindex); darin führen die Pfeiltasten weiter
   (←/→ der Reihe nach, ↑/↓ in die Zeile darüber/darunter, Pos1/Ende), Enter bzw. Leertaste öffnet wie ein Klick.
   Knöpfe, die nur manchmal zu sehen sind (data-kbd: „Heute“, Plus und Lupe im eingeklappten Kopf, „Nach oben“), stehen nur dann im Tab-Weg.
   Gerechnet wird erst im Tastendruck (Tab oder Pfeil) – Maus, Trackpad und Finger merken nichts davon, kein Neuaufbau, keine Bewegung. */
(function keyboard() {
  const GROUPS = [
    { box: 'weekwrap', item: '.wday, .mday, .yh', grid: true }, // iPhone: Woche, Monat, Jahr im dunklen Kopf
    { box: 'sidecal', item: '.wday, .cell[data-key], .yh', grid: true }, // Mac: Seitenleiste
    { box: 'list', item: '.row', grid: false } // Karten (auch Suche)
  ];
  const last = new Map(); // je Gruppe: zuletzt gewählter Punkt (data-key / data-id / Monat)
  const idOf = (el) =>
    el.dataset.key ||
    el.dataset.id ||
    (el.dataset.y ? el.dataset.y + '-' + el.dataset.m : '') ||
    (el.classList.contains('todaycard') ? 'today' : '');
  function shown(el, clip) {
    if (el.closest('[inert],[aria-hidden="true"],[hidden]')) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const c = clip || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    return (
      r.right > Math.max(0, c.left) + 1 &&
      r.left < Math.min(innerWidth, c.right) - 1 &&
      r.bottom > Math.max(0, c.top) + 1 &&
      r.top < Math.min(innerHeight, c.bottom) - 1
    );
  }
  const itemsOf = (g, box) => {
    const clip = box.getBoundingClientRect();
    return [...box.querySelectorAll(g.item)].filter((el) => shown(el, clip));
  };
  function sync() {
    // vor jedem Tab: je Gruppe genau ein Halt, und zwar ein sichtbarer
    for (const g of GROUPS) {
      const box = $(g.box);
      if (!box) continue;
      const all = box.querySelectorAll(g.item);
      if (!all.length) continue;
      const vis = itemsOf(g, box),
        a = document.activeElement;
      let pick = vis.includes(a) ? a : null;
      if (!pick) {
        const k = last.get(g.box);
        pick = k && vis.find((el) => idOf(el) === k);
      }
      if (!pick)
        pick =
          vis.find((el) => el.matches('.is-sel')) ||
          vis.find((el) => el.matches('.is-now, .is-current')) ||
          vis[0] ||
          null;
      for (const el of all) if (el !== pick && el.getAttribute('tabindex') !== '-1') el.setAttribute('tabindex', '-1');
      if (pick && pick.getAttribute('tabindex') !== '0') pick.setAttribute('tabindex', '0');
    }
    for (const b of document.querySelectorAll('[data-kbd]')) {
      // nur sichtbar und antippbar = im Tab-Weg
      const on = shown(b) && getComputedStyle(b).pointerEvents !== 'none' && !b.closest('.view.is-off');
      const t = on ? '0' : '-1';
      if (b.getAttribute('tabindex') !== t) b.setAttribute('tabindex', t);
    }
  }
  S.kbdSync = sync;
  function step(g, box, cur, key) {
    const vis = itemsOf(g, box);
    if (!vis.length) return null;
    const i = vis.indexOf(cur);
    if (key === 'Home') return vis[0];
    if (key === 'End') return vis[vis.length - 1];
    if (i < 0) return vis[0];
    if (!g.grid) return key === 'ArrowUp' ? vis[i - 1] : key === 'ArrowDown' ? vis[i + 1] : null;
    if (key === 'ArrowLeft') return vis[i - 1];
    if (key === 'ArrowRight') return vis[i + 1];
    const r0 = cur.getBoundingClientRect(),
      cx = r0.left + r0.width / 2,
      cy = r0.top + r0.height / 2,
      dn = key === 'ArrowDown';
    let best = null,
      bd = Infinity; // ↑/↓: nächste Zeile, dort die nächste Spalte
    for (const el of vis) {
      const r = el.getBoundingClientRect(),
        dy = r.top + r.height / 2 - cy;
      if (dn ? dy < r0.height / 2 : dy > -r0.height / 2) continue;
      const d = Math.abs(dy) * 4 + Math.abs(r.left + r.width / 2 - cx);
      if (d < bd) {
        bd = d;
        best = el;
      }
    }
    return best;
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!S.kbdUsed) {
          S.kbdUsed = true;
          viewInert();
        }
        sync();
      }
      return;
    }
    if (
      !/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(e.key) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey ||
      typing()
    )
      return;
    const t = document.activeElement;
    if (!t || t === document.body) return;
    for (const g of GROUPS) {
      const box = $(g.box);
      if (!box || !box.contains(t) || !t.matches(g.item)) continue;
      // Liste: ←/→ blättert wie bisher von Eintrag zu Eintrag
      if (!g.grid && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      e.preventDefault();
      e.stopPropagation(); // nicht doppelt: kein Scrollen, kein Blättern dahinter
      const n = step(g, box, t, e.key);
      if (!n || n === t) return;
      t.setAttribute('tabindex', '-1');
      n.setAttribute('tabindex', '0');
      n.focus();
      last.set(g.box, idOf(n));
      return;
    }
  });
  document.addEventListener('focusin', (e) => {
    // gewählten Punkt merken (auch per Klick), damit Tab dorthin zurückkehrt
    const t = e.target;
    if (!t || !t.matches) return;
    for (const g of GROUPS) {
      const box = $(g.box);
      if (box && box.contains(t) && t.matches(g.item)) {
        last.set(g.box, idOf(t));
        return;
      }
    }
  });
})();
/* Fokus im Dialog halten: Tab und Umschalt+Tab laufen im Kreis, Fokus verlässt das Kästchen nicht */
function trapTab(box, e) {
  if (e.key !== 'Tab') return false;
  const f = [...box.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])')].filter(
    (x) => !x.disabled && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'
  );
  if (!f.length) return false;
  const i = f.indexOf(document.activeElement);
  e.preventDefault();
  e.stopPropagation();
  f[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  return true;
}
/* Fokus zurück zum Auslöser – nur, wenn er noch da und sichtbar ist */
function focusBack(el) {
  if (el && el.isConnected && el.getClientRects().length && !el.closest('[inert]'))
    try {
      el.focus({ preventScroll: true });
    } catch (err) {}
}
