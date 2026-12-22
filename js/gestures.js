// Gesten: Touch, Gedrückt halten, Schreibmaschine, Trackpad und Tastatur
'use strict';
/* ---------- gestures: touch ---------- */
/* Physik: Geschwindigkeit aus den letzten ~100 ms, Wurfweite wird mitgerechnet,
   Gummiband dort, wo es nicht weitergeht, Dauer der Restanimation passt sich dem Schwung an. */
(function touch() {
  let rowEl = null;
  let sx = 0,
    sy = 0,
    cand = null,
    mode = null,
    dx = 0,
    dy = 0,
    W = 0,
    H = 0,
    raf = 0,
    topEl = null,
    underEl = null,
    track = null,
    canNext = true,
    canPrev = true;
  let samples = [];
  const app = $('app');
  const rubber = (x, lim) => {
    const s = Math.sign(x),
      a = Math.abs(x);
    return s * lim * (1 - 1 / ((a / lim) * 0.55 + 1));
  };
  const vel = (axis) => {
    // px/ms, Vorzeichen wie die Bewegung
    const now = performance.now();
    const recent = samples.filter((p) => now - p.t < 110);
    if (recent.length < 2) return 0;
    const f = recent[0],
      l = recent[recent.length - 1];
    return (l[axis] - f[axis]) / Math.max(1, l.t - f.t);
  };
  const restMs = (remaining, v) => Math.max(160, Math.min(420, Math.abs(remaining) / Math.max(Math.abs(v), 0.9)));
  function frame() {
    raf = 0;
    if (mode === 'row') {
      let x = rowEl._base + dx;
      if (x > 0) x = rubber(x, 14);
      else if (x < -ROW_OPEN) x = -ROW_OPEN + (x + ROW_OPEN) * 0.6; // weiterziehen geht, aber zäher
      rowEl.style.setProperty('--sx', x.toFixed(1) + 'px');
    } else if (mode === 'edge') {
      const x = dx < 0 ? rubber(dx, 24) : dx;
      topEl.style.transform = 'translate3d(' + x + 'px,0,0)';
      const p = Math.max(0, Math.min(1, x / W));
      underEl.style.transform = 'translate3d(' + (-28 + 28 * p) + '%,0,0)';
      underEl.style.setProperty('--dm', String(0.12 * (1 - p)));
    } else if (mode === 'track') {
      // Wochenzeile, wie am Mac: nur die Tage folgen gedämpft dem Finger
      const p = track.children[1];
      p.classList.add('dragging');
      const x = dx * 0.38; // gedämpft ×0,38
      p.style.setProperty('--dx', x.toFixed(1) + 'px');
      p.style.setProperty('--do', Math.max(0.25, 1 - Math.abs(dx) / 420).toFixed(3));
    } else if (mode === 'pull' && SF.drag) {
      sfDragFrame(topEl, underEl, dy);
    } else if (mode === 'pull') {
      const y = dy < 0 ? rubber(dy, 20) : dy;
      const p = Math.max(0, Math.min(1, y / H));
      topEl.style.transform = 'translate3d(0,' + y + 'px,0)';
      topEl.style.setProperty('--r', Math.max(14, Math.min(18, 14 + Math.max(0, y) * 0.05)).toFixed(1) + 'px');
      // dahinter: Startseite leicht verkleinert und abgedunkelt, wächst mit dem Ziehen zurück
      underEl.style.transform =
        'translate3d(0,' + (10 * (1 - p)).toFixed(1) + 'px,0) scale(' + (0.94 + 0.06 * p).toFixed(4) + ')';
      underEl.style.setProperty('--dm', String((0.3 * (1 - p)).toFixed(3)));
    } else if (mode === 'entry') {
      const blocked = (dx < 0 && !canNext) || (dx > 0 && !canPrev);
      const x = blocked ? rubber(dx, 40) : dx * 0.55;
      const el = $('entryInner');
      el.style.transform = 'translate3d(' + x + 'px,0,0)';
      el.style.opacity = blocked ? '' : String(1 - Math.min(Math.abs(dx) / W, 0.6));
    }
  }
  app.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || trackBusy) {
        cand = mode = null;
        return;
      }
      const p = e.touches[0];
      sx = p.clientX;
      sy = p.clientY;
      dx = dy = 0;
      W = innerWidth;
      H = innerHeight;
      mode = null;
      cand = null;
      samples = [{ t: performance.now(), x: sx, y: sy }];
      const top = S.stack[S.stack.length - 1];
      const r = !isDesktop() && top === 'home' && sx >= 32 ? e.target.closest('.row:not(.todaycard)') : null;
      rowEl = r && !$('confirm').classList.contains('show') ? r : null;
      if (S.openRow && S.openRow !== rowEl) closeRow();
      if (!isDesktop() && sx < 32 && S.stack.length > minStack() && top !== 'entry')
        cand = 'edge'; // Eintrag: zurück nach unten, nicht zur Seite
      else if (top === 'home' && e.target.closest('#weekwrap') && !S.yr) {
        cand = 'track';
        track = $('weektrack');
      } else if (top === 'entry' && !typing() && !SF.running && !SF.closing) cand = 'entry';
      else if (top === 'settings') cand = 'pull';
    },
    { passive: true }
  );
  app.addEventListener(
    'touchmove',
    (e) => {
      if (!cand && !mode && !rowEl) return;
      const p = e.touches[0];
      dx = p.clientX - sx;
      dy = p.clientY - sy;
      samples.push({ t: performance.now(), x: p.clientX, y: p.clientY });
      if (samples.length > 8) samples.shift();
      if (!mode) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (rowEl && (dx < 0 || rowEl === S.openRow)) {
            mode = 'row';
            cand = null;
            rowEl.classList.remove('snap');
            rowEl.classList.add('swiping');
            rowEl._base = rowEl === S.openRow ? -ROW_OPEN : 0;
          } else if (cand === 'pull' || !cand) {
            cand = null;
            rowEl = null;
            return;
          } else {
            mode = cand;
            cand = null;
          }
          if (mode === 'edge') {
            topEl = $(S.stack[S.stack.length - 1]);
            underEl = $(S.stack[S.stack.length - 2]);
            topEl.classList.add('dragging');
            underEl.classList.add('dragging');
          }
          if (mode === 'track') track.style.transition = 'none';
          if (mode === 'entry') {
            $('entryInner').style.transition = 'none';
            canNext = !!adjacentOf(1);
            canPrev = !!adjacentOf(-1);
          }
        } else if (
          (cand === 'entry' || cand === 'pull') &&
          dy > 0 &&
          $(S.stack[S.stack.length - 1]).scrollTop <= 0 &&
          S.stack.length > minStack() &&
          !isDesktop()
        ) {
          mode = 'pull';
          cand = null;
          if (typing()) document.activeElement.blur();
          topEl = $(S.stack[S.stack.length - 1]);
          underEl = $(S.stack[S.stack.length - 2]);
          if (!(topEl.id === 'entry' && sfDragStart(topEl, underEl))) {
            topEl.classList.add('dragging', 'sheeting');
            underEl.classList.add('dragging', 'sheet-under');
            underEl.style.transform = 'translate3d(0,10px,0) scale(.94)';
          }
        } else {
          cand = null;
          rowEl = null;
          return;
        }
      }
      e.preventDefault();
      if (!raf) raf = requestAnimationFrame(frame);
    },
    { passive: false }
  );
  function end() {
    if (!mode) {
      cand = null;
      return;
    }
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    const vx = vel('x'),
      vy = vel('y');
    const m = mode;
    mode = null;
    const projX = dx + vx * 180,
      projY = dy + vy * 180; // wohin der Wurf führen würde
    if (m === 'row') {
      const row = rowEl;
      rowEl = null;
      row.classList.remove('swiping');
      const x = row._base + dx,
        px = x + vx * 180;
      // ganz durchgezogen: gleich nachfragen
      if (x < -W * 0.5) {
        setRow(row, -ROW_OPEN, true);
        askDelete(row.dataset.id);
      } else if (px < -ROW_OPEN / 2 && vx < 0.3) setRow(row, -ROW_OPEN, true);
      else {
        setRow(row, 0, true);
      }
      return;
    }
    if (m === 'edge') {
      const commit = projX > W * 0.45 && vx > -0.2;
      const ms = commit ? restMs(W - dx, vx) : restMs(dx, vx);
      topEl.classList.remove('dragging');
      underEl.classList.remove('dragging');
      void topEl.offsetWidth;
      topEl.style.transition = underEl.style.transition =
        'transform ' + Math.round(ms) + 'ms var(--sheet), visibility 0s linear ' + Math.round(ms) + 'ms';
      underEl.style.removeProperty('--dm');
      const t = topEl,
        u = underEl;
      if (commit) {
        back();
      } else {
        t.style.transform = '';
        u.style.transform = '';
      }
      setTimeout(() => {
        t.style.transition = '';
        u.style.transition = '';
      }, ms + 20);
    } else if (m === 'pull' && SF.drag) {
      sfDragEnd(topEl, underEl, dy > 120 || (dy > 30 && vy > 0.6));
    } else if (m === 'pull') {
      topEl.classList.remove('dragging');
      void topEl.offsetWidth;
      const t = topEl,
        u = underEl;
      const clean = () => {
        t.classList.remove('sheeting');
        t.style.removeProperty('--r');
        u.classList.remove('dragging', 'sheet-under');
        u.style.removeProperty('--dm');
      };
      if (projY > H * 0.35 && vy > -0.2) {
        const ms = Math.round(restMs(H - dy, vy) + 40);
        t.style.transition = 'transform ' + ms + 'ms cubic-bezier(0.2, 0.8, 0.2, 1)';
        t.style.transform = 'translate3d(0,100%,0)';
        u.classList.remove('dragging');
        void u.offsetWidth;
        // Rundung springt erst am Ende (bildschirmgroß) – kein Masken-Neuzeichnen je Bild in Safari
        u.style.transition =
          'transform ' + ms + 'ms cubic-bezier(0.2, 0.8, 0.2, 1), border-radius 0s linear ' + ms + 'ms';
        u.style.transform = 'translate3d(0,0,0) scale(1)';
        u.style.borderRadius = '0px';
        u.style.setProperty('--dm', '0');
        setTimeout(() => {
          t.style.transition = 'none';
          u.style.transition = 'none';
          clean();
          u.style.borderRadius = '';
          back();
          requestAnimationFrame(() => {
            t.style.transition = '';
            u.style.transition = '';
          });
        }, ms);
      } else {
        const ms = 380;
        t.style.transition = 'transform ' + ms + 'ms var(--sheet)';
        t.style.transform = '';
        t.style.setProperty('--r', '0px');
        u.classList.remove('dragging');
        void u.offsetWidth;
        u.style.transition = 'transform ' + ms + 'ms var(--sheet)';
        u.style.transform = 'translate3d(0,10px,0) scale(.94)';
        u.style.setProperty('--dm', '.28');
        setTimeout(() => {
          u.style.transition = 'none';
          u.style.transform = '';
          clean();
          void u.offsetWidth;
          t.style.transition = '';
          u.style.transition = '';
        }, ms);
      }
    } else if (m === 'track') {
      const w = track.parentElement.clientWidth;
      if ((Math.abs(projX) > w * 0.4 && Math.sign(projX) === Math.sign(dx)) || Math.abs(dx) > w * 0.5) {
        weekMove(dx < 0 ? 1 : -1);
      } else {
        // zurückgleiten
        const p = track.children[1],
          x = p.style.getPropertyValue('--dx') || '0px',
          o = parseFloat(p.style.getPropertyValue('--do')) || 1;
        p.classList.remove('dragging');
        p.style.removeProperty('--dx');
        p.style.removeProperty('--do');
        p.querySelectorAll('.wday .dot, .mday .dot').forEach((d) =>
          d.animate(
            [
              { transform: 'translate3d(' + x + ',0,0)', opacity: o },
              { transform: 'none', opacity: 1 }
            ],
            { duration: 550, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
          )
        );
      }
    } else if (m === 'entry') {
      const el = $('entryInner');
      const dir = dx < 0 ? 1 : -1;
      const ok = dir > 0 ? canNext : canPrev;
      el.style.transition = 'transform .28s var(--sheet), opacity .28s var(--sheet)';
      if (ok && Math.abs(projX) > W * 0.4 && Math.sign(projX) === Math.sign(dx)) {
        el.style.transform = 'translate3d(' + (dir > 0 ? -W * 0.35 : W * 0.35) + 'px,0,0)';
        el.style.opacity = '0';
        setTimeout(() => {
          el.style.transition = 'none';
          el.style.transform = '';
          el.style.opacity = '';
          adjacent(dir);
          requestAnimationFrame(() => {
            el.style.transition = '';
          });
        }, 170);
      } else {
        el.style.transform = '';
        el.style.opacity = '';
        setTimeout(() => {
          el.style.transition = '';
        }, 320);
      }
    }
  }
  app.addEventListener('touchend', end, { passive: true });
  app.addEventListener('touchcancel', end, { passive: true });
})();

/* Plus (Mac): beim Klick dreht sich das Kreuz mit einer kleinen Feder eine Vierteldrehung weiter,
   ein feiner Ring läuft sanft nach außen – wie ein Tropfen Tinte, der aufs Papier fällt */
$('home')
  .querySelector('.newbtn')
  .addEventListener('click', (e) => {
    const b = e.currentTarget,
      svg = b.querySelector('svg');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    svg.getAnimations().forEach((a) => a.cancel());
    svg.animate(
      [
        { transform: 'rotate(0deg) scale(.84)' },
        { transform: 'rotate(100deg) scale(1.08)', offset: 0.55 },
        { transform: 'rotate(90deg) scale(1)' }
      ],
      { duration: 550, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
    );
    const r = document.createElement('span');
    r.className = 'newring';
    b.appendChild(r);
    r.animate(
      [
        { transform: 'scale(.7)', opacity: 0.55 },
        { transform: 'scale(1.9)', opacity: 0 }
      ],
      { duration: 820, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
    ).onfinish = () => r.remove();
  });

/* Seite (Mac): Klick in den Text oder ⌘N spannt das Blatt als hochkante Seite in die Mitte; Esc oder ein Klick ins Dunkel löst es wieder */
(function pageMode() {
  /* Erst wenn ~3 s am Stück geschrieben wird, tritt alles andere sanft zurück und das Blatt wird zur Seite.
     Erst nach 60 s ohne Tippen kehrt die Ansicht von allein sanft zurück (Zeit zum Nachdenken). Esc oder ein
     Klick ins Dunkel löst sie sofort. */
  const app = $('app');
  let on = false,
    start = 0,
    last = 0,
    idle = null;
  function set(v) {
    clearTimeout(idle);
    if (on === v || (v && (!isDesktop() || S.stack[S.stack.length - 1] !== 'entry'))) return;
    on = v;
    clearTimeout(set.t);
    if (v) {
      app.classList.remove('a4-out');
      app.classList.add('a4');
    } else {
      app.classList.add('a4-out');
      app.classList.remove('a4');
      set.t = setTimeout(() => app.classList.remove('a4-out'), 1700);
    }
    setTheme();
  }
  const input = () => {
    if (!isDesktop()) return;
    const now = performance.now();
    if (now - last > 1500) start = now; // neue Schreibphase beginnt
    last = now;
    if (!on && now - start >= 3000) set(true);
    if (on) {
      clearTimeout(idle);
      idle = setTimeout(() => set(false), 60000);
    }
  };
  $('eBody').addEventListener('input', input);
  app.addEventListener('mousedown', (e) => {
    if (on && !e.target.closest('#entry, .confirm, .ctxmenu')) {
      e.preventDefault();
      set(false);
    }
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (on && e.key === 'Escape') set(false);
    },
    true
  );
  window.addEventListener('resize', () => {
    if (on && !isDesktop()) set(false);
  });
  S.pageOff = () => set(false);
})();

/* Tastatur: Cursor beim Tippen im sichtbaren Bereich halten */
/* ---------- iPhone: Gedrückt halten auf einer Karte (Liste, Suche): Vorschau + Menü ---------- */
(function holdPeek() {
  const app = $('app'),
    LP = {
      ph: 'idle',
      row: null,
      id: null,
      x: 0,
      y: 0,
      tp: 0,
      tm: 0,
      tf: 0,
      until: 0,
      hold: false,
      after: null,
      dim: null,
      pv: null,
      menu: null
    };
  const rm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IC = {
    open: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    share:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6h14v-6"/></svg>',
    del: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>'
  };
  function parts(e) {
    // Titel und Text getrennt (ohne Titel: erste Zeile ist der Titel)
    const t = (e.text || '').trim();
    if (e.title && e.title.trim()) return { ti: e.title.trim(), tx: t };
    const i = t.indexOf('\n');
    return { ti: titleOf(e), tx: i < 0 ? '' : t.slice(i + 1).trim() };
  }
  function mdOf(e) {
    const d = parseKey(e.date),
      p = parts(e);
    return (
      '# ' +
      p.ti +
      '\n\n*' +
      WDLONG[d.getDay()] +
      ', ' +
      d.getDate() +
      '. ' +
      MONTHS[d.getMonth()] +
      ' ' +
      d.getFullYear() +
      '*\n\n' +
      p.tx +
      '\n'
    ).replace(/\u2028/g, '  \n');
  }
  async function shareMd(e) {
    const md = mdOf(e);
    try {
      if (navigator.share) {
        await navigator.share({ text: md });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(md);
      toast('Als Markdown kopiert');
    } catch (err) {
      toast('Kopieren nicht möglich');
    }
  }
  const cancelPress = () => {
    clearTimeout(LP.tp);
    clearTimeout(LP.tm);
    if (LP.ph === 'press') {
      LP.ph = 'idle';
      if (LP.row) LP.row.classList.remove('lp-press');
      LP.row = null;
    }
  };
  // nur Ruhelage setzen, nie animiert
  const put = (el, g) => {
    el.style.top = g.top + 'px';
    el.style.left = g.left + 'px';
    el.style.width = g.width + 'px';
    el.style.height = g.height + 'px';
  };
  const setTf = (v) => {
    LP.pv.style.transform = v;
    LP.sh.style.transform = v;
  };
  function cardState(row, g) {
    // Vorschau in Kartengröße: Lage und Größe nur per transform (translate + scale von oben links), Rundung elliptisch ausgleichen
    const r = row.getBoundingClientRect(),
      pv = LP.pv,
      sx = r.width / g.width || 1,
      sy = r.height / g.height || 1,
      rad = parseFloat(getComputedStyle(row).borderTopLeftRadius) || 0;
    setTf(
      'translate3d(' +
        (r.left - g.left).toFixed(2) +
        'px,' +
        (r.top - g.top).toFixed(2) +
        'px,0) scale(' +
        sx.toFixed(5) +
        ',' +
        sy.toFixed(5) +
        ')'
    );
    pv.style.setProperty('--rx', (1 / sx).toFixed(5));
    pv.style.setProperty('--ry', (1 / sy).toFixed(5));
    pv.style.borderRadius = (rad / sx).toFixed(2) + 'px / ' + (rad / sy).toFixed(2) + 'px';
    pv.style.backgroundColor = sfBg(row);
  }
  function geo() {
    // Zielgröße der Vorschau und Platz des Menüs
    const ar = app.getBoundingClientRect(),
      W = ar.width,
      H = innerHeight,
      mh = 3 * 49 + 2,
      pw = Math.min(W - 32, 440);
    const ph = Math.max(180, Math.min(H * 0.46, 400, H - mh - 12 - 100)),
      total = ph + 12 + mh,
      top = Math.max(48, (H - total) / 2 - 8),
      left = ar.left + (W - pw) / 2;
    return {
      top,
      left,
      width: pw,
      height: ph,
      mtop: top + ph + 12,
      mw: Math.min(282, pw),
      mleft: left + pw - Math.min(282, pw)
    };
  }
  function build(e, row) {
    const d = parseKey(e.date),
      p = parts(e),
      dim = document.createElement('div'),
      pv = document.createElement('div'),
      sh = document.createElement('div'),
      menu = document.createElement('div');
    dim.className = 'lp-dim off';
    dim.setAttribute('aria-hidden', 'true');
    sh.className = 'lp-sh';
    sh.setAttribute('aria-hidden', 'true');
    pv.className = 'lp-pv';
    pv.setAttribute('role', 'dialog');
    pv.setAttribute('aria-label', 'Vorschau: ' + p.ti);
    pv.innerHTML =
      '<div class="inner"><div class="lp-hd"><span class="lp-dn">' +
      d.getDate() +
      '</span><span class="lp-dl"><b>' +
      WDLONG[d.getDay()].toUpperCase() +
      '</b><i>' +
      MONTHS[d.getMonth()] +
      ' ' +
      d.getFullYear() +
      '</i></span></div><div class="lp-ti">' +
      esc(p.ti) +
      '</div><div class="lp-tx">' +
      esc(p.tx.slice(0, 900)) +
      '</div></div>';
    menu.className = 'lp-menu off tp';
    menu.setAttribute('role', 'menu'); // tp: per Finger geöffnet – Fokus ohne Rahmen, bis eine Taste kommt
    menu.innerHTML =
      '<button class="lp-mi" role="menuitem" data-m="open">Öffnen' +
      IC.open +
      '</button><button class="lp-mi" role="menuitem" data-m="share">Als Markdown teilen' +
      IC.share +
      '</button><button class="lp-mi danger" role="menuitem" data-m="del">Löschen …' +
      IC.del +
      '</button>';
    dim.addEventListener('click', () => close());
    menu.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-m]');
      if (b) pick(b.dataset.m);
    });
    pv.addEventListener('click', () => {
      if (LP.ph === 'closing') show();
    });
    document.body.append(dim, pv, sh, menu);
    LP.dim = dim;
    LP.pv = pv;
    LP.sh = sh;
    LP.menu = menu;
  }
  function show() {
    // Vorschau offen (auch: mitten im Schließen wieder getippt – kehrt von der aktuellen Stelle um)
    clearTimeout(LP.tf);
    LP.after = null;
    LP.ph = 'open';
    const g = geo(),
      pv = LP.pv,
      menu = LP.menu;
    put(pv, g);
    put(LP.sh, g);
    setTf('');
    pv.style.borderRadius = '';
    pv.style.backgroundColor = '';
    pv.style.opacity = '';
    pv.classList.remove('small', 'pre', 'closing', 'gone');
    if (rm()) pv.classList.add('in');
    menu.style.top = g.mtop + 'px';
    menu.style.left = g.mleft + 'px';
    menu.style.width = g.mw + 'px';
    menu.classList.remove('off');
    LP.dim.classList.remove('off');
    // zugang-12: Fokus ins Menü (VoiceOver landet dort)
    if (!menu.contains(document.activeElement)) menu.querySelector('button').focus({ preventScroll: true });
  }
  function peek(row) {
    pressClear(row);
    const id = row.dataset.id,
      e = S.entries.find((x) => x.id === id);
    if (!e || !row.isConnected) {
      cancelPress();
      return;
    }
    LP.ph = 'open';
    LP.id = id;
    LP.row = row;
    LP.hold = true;
    LP.until = 0;
    clearTimeout(LP.tp);
    build(e, row);
    const pv = LP.pv,
      g = geo();
    if (rm()) {
      pv.classList.add('rm');
      row.style.transition = 'none';
      row.classList.remove('lp-press');
      row.style.visibility = 'hidden';
      void pv.offsetWidth;
      show();
      return;
    }
    pv.classList.add('small', 'pre');
    sfRep(pv, row);
    put(pv, g);
    put(LP.sh, g);
    cardState(row, g);
    row.style.transition = 'none';
    row.classList.remove('lp-press');
    row.style.visibility = 'hidden';
    void pv.offsetWidth;
    void row.offsetWidth;
    row.style.transition = '';
    show();
    pv.classList.remove('pre');
  }
  function finish() {
    clearTimeout(LP.tf);
    const row = LP.row,
      a = LP.after;
    LP.after = null;
    if (row) {
      row.style.visibility = '';
      row.style.transition = '';
    }
    if (LP.kb) focusBack(row);
    LP.kb = false; // zugang-12: Fokus zurück auf die Karte
    for (const k of ['dim', 'pv', 'sh', 'menu']) {
      if (LP[k]) LP[k].remove();
      LP[k] = null;
    }
    LP.ph = 'idle';
    LP.row = null;
    LP.hold = false;
    LP.until = 0;
    if (a) a();
  }
  function close(after) {
    // Menü zuerst weg, Vorschau und Hintergrund laufen mit derselben Kurve zurück, Kartenkopie blendet im Flug ein
    if (LP.ph !== 'open') {
      if (after && LP.ph === 'closing') LP.after = after;
      return;
    }
    LP.ph = 'closing';
    LP.after = after || null;
    const pv = LP.pv,
      row = LP.row;
    LP.kb = [LP.menu, pv].some((x) => x && x.contains(document.activeElement));
    LP.menu.classList.add('off');
    LP.dim.classList.add('off');
    const ok =
      !rm() &&
      row &&
      row.isConnected &&
      (() => {
        const r = row.getBoundingClientRect();
        return r.width > 0 && r.bottom > 60 && r.top < innerHeight - 20;
      })();
    if (!ok) {
      pv.classList.add('gone');
      pv.classList.remove('in');
      LP.tf = setTimeout(finish, 200);
      return;
    }
    const g = geo();
    if (!pv.querySelector('.rep')) sfRep(pv, row);
    pv.classList.add('small', 'closing');
    put(pv, g);
    put(LP.sh, g);
    cardState(row, g);
    LP.tf = setTimeout(finish, 600);
  }
  function pick(m) {
    const id = LP.id,
      e = S.entries.find((x) => x.id === id);
    LP.until = 0;
    if (m === 'share') {
      if (e) shareMd(e);
      close();
    } else if (m === 'open')
      close(() => {
        const r = document.querySelector('#list .row[data-id="' + CSS.escape(id) + '"]');
        if (r) r.click();
        else openEntryById(id);
      });
    else if (m === 'del') close(() => askDelete(id));
  }
  app.addEventListener(
    'touchstart',
    (ev) => {
      cancelPress();
      if (LP.ph !== 'idle' || ev.touches.length !== 1 || isDesktop()) return;
      const top = S.stack[S.stack.length - 1];
      if (top !== 'home') return;
      const p = ev.touches[0];
      if (p.clientX < 32) return;
      const row = ev.target.closest && ev.target.closest('#list .row:not(.todaycard)');
      if (!row || S.openRow || $('confirm').classList.contains('show')) return;
      LP.ph = 'press';
      LP.row = row;
      LP.x = p.clientX;
      LP.y = p.clientY;
      LP.tp = setTimeout(() => {
        if (LP.ph === 'press') {
          row.classList.add('lp-press');
          if (window.pressDeeper) pressDeeper(row, 0.96);
        }
      }, 120);
      LP.tm = setTimeout(() => peek(row), 480);
    },
    { passive: true }
  );
  app.addEventListener(
    'touchmove',
    (ev) => {
      // kein Wischen/Scrollen unter der Vorschau
      if (LP.ph === 'open' || LP.ph === 'closing') {
        if (ev.cancelable) ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      if (LP.ph !== 'press') return;
      const p = ev.touches[0];
      if (Math.hypot(p.clientX - LP.x, p.clientY - LP.y) >= 8) cancelPress();
    },
    { capture: true, passive: false }
  );
  const lift = () => {
    if (LP.ph === 'press') cancelPress();
    else if (LP.hold) {
      LP.hold = false;
      LP.until = performance.now() + 450;
    }
  };
  document.addEventListener(
    'touchstart',
    () => {
      if (LP.hold && LP.ph !== 'idle' && LP.ph !== 'press') {
        LP.hold = false;
        LP.until = 0;
      }
    },
    true
  );
  document.addEventListener('touchend', lift, true);
  document.addEventListener('touchcancel', lift, true);
  // der Klick nach dem langen Druck öffnet nichts
  document.addEventListener(
    'click',
    (ev) => {
      if (LP.hold || performance.now() < LP.until) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    },
    true
  );
  // zugang-12: …und nimmt dem Menü den Fokus nicht
  document.addEventListener(
    'mousedown',
    (ev) => {
      if (LP.hold || performance.now() < LP.until) ev.preventDefault();
    },
    true
  );
  document.addEventListener('contextmenu', (ev) => {
    if (!isDesktop() && ev.target.closest && ev.target.closest('#list .row:not(.todaycard)')) ev.preventDefault();
  });
  document.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key === 'Escape' && LP.ph === 'open') {
        ev.stopPropagation();
        close();
      } else if (LP.ph === 'open' && LP.menu) {
        LP.menu.classList.remove('tp');
        trapTab(LP.menu, ev);
      }
    },
    true
  );
})();
/* frage-15 · Wo erscheint der nächste Buchstabe? Eine Messung für alle drei Nutzer: gezeichnete Marke (Mac), Schreibmaschine (Mac), Scrollen (iPhone).
   Die Range selbst reicht nicht: Nach Umschalt+Enter meldet sie nichts, und am weichen Umbruch das Ende der Zeile davor (Safari und Chrome).
   Darum zählt zuerst der Buchstabe hinter der Marke, dann die Range, dann das Zeichen davor.
   Ergebnis { x, top, h, el } oder null (nur in einer leeren Zeile, die nichts zu messen hat). */
function caretPoint(rg) {
  let n = rg.startContainer,
    o = rg.startOffset;
  const ok = (r) => (r && r.height ? r : null);
  const chars = (node, a, z) => {
    const q = document.createRange();
    q.setStart(node, a);
    q.setEnd(node, z);
    return ok([...q.getClientRects()].find((r) => r.height));
  };
  const at = (r, x, el) => ({ x, top: r.top, h: r.height, el });
  // in den Absatz bzw. an den Text heran
  while (n.nodeType === 1) {
    const kid = n.childNodes[o],
      pre = n.childNodes[o - 1];
    if (kid && kid.nodeName !== 'BR') [n, o] = [kid, 0];
    else if (pre && pre.nodeType === 3 && pre.length) [n, o] = [pre, pre.length];
    else break;
  }
  const box = n.nodeType === 3 ? n.parentElement : n,
    lineH = () => {
      const cs = getComputedStyle(box);
      return parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6;
    };
  // Lage eines <br>: es sitzt am Ende seiner Zeile; misst der Browser es nicht, von der letzten messbaren Zeile davor weiterzählen
  const brAt = (br) => {
    const r = ok(br.getBoundingClientRect());
    if (r) return at(r, r.left, box);
    let k = 0,
      p = br.previousSibling;
    for (; p; p = p.previousSibling) {
      if (p.nodeName === 'BR') k++;
      else if (p.nodeType === 3 && p.length) {
        const q = chars(p, p.length - 1, p.length);
        return q
          ? { x: k ? box.getBoundingClientRect().left : q.right, top: q.top + k * lineH(), h: q.height, el: box }
          : null;
      }
    }
    return null;
  };
  if (n.nodeType === 1) {
    const kid = n.childNodes[o] || n.childNodes[o - 1];
    // <div><br></div> bleibt der leeren Zeile überlassen (sitzt dort exakt wie eine Zeile mit Text)
    return kid && kid.nodeName === 'BR' && n.childNodes.length > 1 ? brAt(kid) : null;
  }
  const d = n.data,
    next = d[o] || '',
    before = n.previousSibling,
    prev = o ? d[o - 1] : !before ? '' : before.nodeName === 'BR' ? '\n' : (before.data || '').slice(-1);
  if (next && !/\s/.test(next)) {
    const r = chars(n, o, o + (d.codePointAt(o) > 0xffff ? 2 : 1));
    if (r) return at(r, r.left, box);
  }
  if (prev === '\n') {
    // Anfang einer neuen Zeile im Absatz
    const r = next && chars(n, o, o + 1);
    if (r) return at(r, r.left, box);
    if (!next && n.nextSibling && n.nextSibling.nodeName === 'BR') return brAt(n.nextSibling);
    const p = o && chars(n, o - 1, o);
    if (p) return { x: box.getBoundingClientRect().left, top: p.top + lineH(), h: p.height, el: box };
  }
  const r = ok(rg.getClientRects()[0]);
  if (r) return at(r, Math.min(r.left, box.getBoundingClientRect().right), box);
  const p = o && chars(n, o - 1, o);
  return p ? at(p, p.right, box) : null;
}
/* iPhone: Schreibzeile über der Tastatur halten. Ohne weiches Scrollen: das liefe bei jedem Buchstaben neu an, und Safari zeichnet seine
   Marke währenddessen an der alten Stelle. So rückt das Blatt nur beim Zeilenwechsel – um genau eine Zeile. */
(function caret() {
  const vv = window.visualViewport;
  if (!vv) return;
  function keep() {
    if (isDesktop() || !typing() || S.stack[S.stack.length - 1] !== 'entry') return; // Mac: Schreibmaschine übernimmt
    const sel = getSelection();
    if (!sel.rangeCount || !$('eBody').contains(sel.getRangeAt(0).startContainer)) return;
    const rg = sel.getRangeAt(0),
      p = caretPoint(rg);
    let end = p && p.top + p.h;
    if (!p) {
      // leere Zeile
      const n = rg.startContainer,
        el = n.nodeType === 3 ? n.parentElement : n.childNodes[rg.startOffset] || n;
      const r = (el.nodeName === 'BR' ? el.parentElement : el).getBoundingClientRect();
      if (el === $('eBody') || !r.height) return;
      end = r.bottom;
    }
    const limit = vv.offsetTop + vv.height - 36;
    if (end > limit + 1) $('entry').scrollTop += Math.ceil(end - limit);
  }
  vv.addEventListener('resize', () => setTimeout(keep, 60));
  $('eBody').addEventListener('input', () => requestAnimationFrame(keep));
})();

/* Schreibmaschine (Mac), schreiben-6 (02.12.2026, Erics Wahl „Schreibmaschine“ im Prototyp): Solange die
   Schreibzeile über der Blattmitte steht, bewegt sich nichts.
   Ab der Mitte bleibt sie auf dieser Höhe – bei jeder neuen Zeile gleitet das Papier um genau den Unterschied
   nach oben (240 ms, weiches Ausgleiten).
   Läuft schon ein Gleiten, wird nur das Ziel übernommen (kein Neustart, kein Ruck). Gilt auch im Vollbild – das
   Umblättern (premium-8) ist entfernt.
   scrollTop per zeitbasiertem rAF ist hier die einzige begründete Ausnahme vom „nur transform/opacity“ (das
   Blatt muss wirklich scrollen). */
(function typewriter() {
  const v = $('entry');
  let anim = null,
    target = 0,
    from = 0,
    t0 = 0;
  const out3 = (x) => 1 - Math.pow(1 - x, 3); // feinschliff-7: ruhiger (380 ms, kubisch)
  function glide(to) {
    to = Math.max(0, Math.min(v.scrollHeight - v.clientHeight, Math.round(to)));
    if (Math.abs(to - v.scrollTop) < 1 && !anim) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.scrollTop = to;
      return;
    }
    from = v.scrollTop;
    target = to;
    t0 = performance.now();
    if (anim) return;
    const step = (t) => {
      const x = Math.min(1, (t - t0) / 380);
      v.scrollTop = from + (target - from) * out3(x);
      if (x >= 1) {
        anim = null;
        return;
      }
      anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function lineOf() {
    // Ober- und Unterkante der Schreibzeile (Zeilenmitte ± halbe Zeilenhöhe) – leere und volle Zeilen gleich, ohne das Feld anzufassen
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed) return null;
    const rg = sel.getRangeAt(0),
      b = $('eBody');
    if (!b.contains(rg.startContainer)) return null;
    let blk = rg.startContainer.nodeType === 3 ? rg.startContainer.parentElement : rg.startContainer;
    if (blk === b) blk = b.children[Math.min(rg.startOffset, b.children.length - 1)] || b;
    while (blk !== b && blk.parentElement !== b) blk = blk.parentElement;
    const cs = getComputedStyle(blk),
      lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6;
    const r = caretPoint(rg);
    let mid;
    if (r) mid = r.top + r.h / 2;
    // leere Zeile (nach Enter)
    else {
      const q = blk.getBoundingClientRect();
      mid = blk.textContent ? q.bottom - lh / 2 : q.top + lh / 2;
    }
    return { top: mid - lh / 2, bottom: mid + lh / 2 };
  }
  function keep() {
    if (!isDesktop() || S.stack[S.stack.length - 1] !== 'entry') return;
    const L = lineOf();
    if (!L) return;
    // so weit, dass die Zeile genau bei 70 % der Höhe steht (feinschliff-7)
    const vr = v.getBoundingClientRect(),
      want = v.scrollTop + (L.bottom - (vr.top + vr.height * 0.7));
    // ab 70 % mitgehen; aus dem Blick gescrollt: zurückholen
    if (want > (anim ? target : v.scrollTop) + 1 || L.top < vr.top + 70) glide(want);
  }
  $('eBody').addEventListener('input', () => requestAnimationFrame(keep));
  $('eBody').addEventListener('keyup', (e) => {
    if (/^Arrow(Up|Down)$|^Enter$/.test(e.key)) requestAnimationFrame(keep);
  });
  v.addEventListener(
    'wheel',
    () => {
      if (anim) {
        cancelAnimationFrame(anim);
        anim = null;
      }
    },
    { passive: true }
  );
})();

/* ---------- gestures: trackpad + keyboard (Mac) ---------- */
(function desk() {
  /* Trackpad: eine Wischgeste = höchstens ein Wechsel. Der Schwung danach wird geschluckt,
     und horizontales Wischen löst nie das Zurück/Vor des Browsers aus (das hat die Seite neu geladen). */
  let g = null,
    last = 0,
    settleT = null;
  function settle() {
    if (!g || g.fired) return;
    if (g.area === 'side') {
      const tr = $('sctrack'),
        p = tr.children[1];
      if (p && p.classList.contains('dragging')) {
        // losgelassen, ohne zu blättern: die Tage gleiten zurück
        const dx = p.style.getPropertyValue('--dx') || '0px',
          dop = p.style.getPropertyValue('--do') || '1';
        p.classList.remove('dragging');
        p.style.removeProperty('--dx');
        p.style.removeProperty('--do');
        p.querySelectorAll('.wday .dot, .mgrid .dot, .yz').forEach((d) =>
          d.animate(
            [
              { transform: 'translate3d(' + dx + ',0,0)', opacity: dop },
              { transform: 'none', opacity: 1 }
            ],
            { duration: 550, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
          )
        );
      }
      tr.style.transition = 'transform .28s var(--sheet)';
      tr.style.transform = 'translate3d(' + trackX(tr) + 'px,0,0)';
      g.acc = 0;
      return;
    }
    if (g.area !== 'entry') return;
    const el = $('entryInner');
    el.style.transition = 'transform .28s var(--sheet), opacity .28s var(--sheet)';
    el.style.transform = '';
    el.style.opacity = '';
    setTimeout(() => {
      if (!g || g.fired || !g.acc) el.style.transition = '';
    }, 380);
    g.acc = 0;
  }
  window.addEventListener(
    'wheel',
    (e) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const now = performance.now();
      if (now - last > 220) g = null;
      last = now;
      if (!horiz) return;
      e.preventDefault();
      if (!g) {
        const top = S.stack[S.stack.length - 1];
        const area =
          isDesktop() && e.target.closest && e.target.closest('#sidecal')
            ? 'side'
            : top === 'entry'
              ? 'entry'
              : 'other';
        g = { acc: 0, fired: false, area };
      }
      if (g.fired || trackBusy) return;
      g.acc += e.deltaX;
      clearTimeout(settleT);
      settleT = setTimeout(settle, 180);
      const dir = g.acc > 0 ? 1 : -1;
      if (g.area === 'side') {
        // Kalender folgt dem Finger, ab einem Viertel der Breite blättert er weiter
        const tr = $('sctrack'),
          w = tr.parentElement.clientWidth,
          a = Math.abs(g.acc);
        const x = -dir * 30 * (1 - 1 / (a / 110 + 1)); // weicher, gedämpfter Zug nur der Tage
        if (tr.children[1]) {
          const p = tr.children[1];
          p.classList.add('dragging');
          p.style.setProperty('--dx', x.toFixed(1) + 'px');
          p.style.setProperty('--do', (1 - 0.6 * Math.min(1, a / (w * 0.25))).toFixed(3));
        }
        if (a > w * 0.25) {
          g.fired = true;
          shiftSide(dir, Math.round(Math.max(200, 380 * (1 - Math.abs(x) / w))));
        }
      } else if (g.area === 'entry') {
        if (g.has == null || g.dir !== dir) {
          g.dir = dir;
          g.has = !!adjacentOf(dir);
        }
        const has = g.has,
          el = $('entryInner'),
          a = Math.abs(g.acc);
        const x = has ? -dir * Math.min(90, a * 0.5) : -dir * 18 * (1 - 1 / (a / 60 + 1));
        if (!g.raf)
          g.raf = requestAnimationFrame(() => {
            g.raf = 0;
            if (g.fired) return;
            el.style.transition = 'none';
            el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
            el.style.opacity = has ? String(1 - Math.min(a / 300, 0.35)) : '';
          });
        if (has && a > 90) {
          g.fired = true;
          switchEntry(dir);
        }
      } else if (g.area === 'other' && g.acc < -120 && S.stack.length > minStack()) {
        g.fired = true;
        back();
      }
    },
    { passive: false }
  );
  window.addEventListener('keydown', (e) => {
    const top = S.stack[S.stack.length - 1];
    if ((e.metaKey || e.ctrlKey) && e.key === '[') {
      e.preventDefault();
      back();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      newEntry();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      if (S.pageOff) S.pageOff();
      if (S.dsearch) $('dq').focus();
      else deskSearch(true);
      return;
    }
    if (e.key === 'Escape' && S.dsearch && !typing()) {
      deskSearch(false);
      return;
    }
    if (typing()) {
      if (e.key === 'Escape') {
        document.activeElement.blur();
        saveCur();
      }
      return;
    }
    if (e.key === 'Escape') back();
    else if (top === 'entry' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
      switchEntry(e.key === 'ArrowLeft' ? -1 : 1);
  });
})();

/* Eigene Schreibmarke (Mac, premium-6): die des Systems ist in Safari so hoch wie die ganze Zeile und blinkt hart.
   Diese ist schmal (1,5 px), etwa so hoch wie die Buchstaben, blinkt weich und gleitet beim Tippen in derselben Zeile kaum merklich mit.
   Fällt sie aus (keine Messung möglich), bleibt das Feld bedienbar – dann zeigt sie sich einfach nicht. */
(function softCaret() {
  const b = $('eBody'),
    host = $('entryInner');
  if (!b || !host || !matchMedia('(pointer:fine)').matches) return;
  const c = document.createElement('i');
  c.className = 'ecaret';
  c.setAttribute('aria-hidden', 'true');
  host.appendChild(c);
  let lastTop = null,
    holdT = null,
    raf = 0;
  const K = new Map();
  const active = () => isDesktop() && document.activeElement === b && S.stack[S.stack.length - 1] === 'entry';
  function probe(cs) {
    // noch keine Messung für diese Schrift: einmal unsichtbar außerhalb des Feldes nachmessen (das Feld selbst bleibt unberührt)
    const d = document.createElement('div');
    d.style.cssText =
      'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;white-space:pre;padding:0;margin:0';
    for (const k of [
      'fontFamily',
      'fontSize',
      'fontStyle',
      'fontWeight',
      'fontStretch',
      'fontOpticalSizing',
      'fontVariationSettings',
      'lineHeight'
    ])
      d.style[k] = cs[k];
    d.style.letterSpacing = cs.letterSpacing;
    d.textContent = 'Hx';
    host.appendChild(d);
    const rg = document.createRange();
    rg.setStart(d.firstChild, 0);
    rg.setEnd(d.firstChild, 1);
    const r = rg.getClientRects()[0],
      t = d.getBoundingClientRect().top,
      fs = parseFloat(cs.fontSize) || 20;
    d.remove();
    if (!r || !r.height) return null;
    const m = { k: r.height / fs, o: r.top - t };
    K.set(cs.fontFamily + cs.fontStyle + fs, m);
    return m;
  }
  function rectAt(rg) {
    // Lage der Schreibmarke: dort, wo der nächste Buchstabe erscheint (caretPoint), sonst die leere Zeile (div mit <br>) als Ganzes
    const r = caretPoint(rg);
    if (r) {
      const el = r.el,
        cs = getComputedStyle(el),
        fs = parseFloat(cs.fontSize);
      if (fs && el !== b) {
        const lh = parseFloat(cs.lineHeight) || fs * 1.6,
          top0 = el.getBoundingClientRect().top + (parseFloat(cs.paddingTop) || 0),
          n = Math.max(0, Math.round((r.top - top0) / lh));
        // Glyphenfläche und Lage in der Zeile merken – damit leere Zeilen exakt gleich sitzen
        K.set(cs.fontFamily + cs.fontStyle + fs, { k: r.h / fs, o: r.top - top0 - n * lh });
      }
      return r;
    }
    let n = rg.startContainer;
    if (n.nodeType === 3) n = n.parentElement;
    if (n === b) n = b.childNodes[rg.startOffset] || b.lastChild || b;
    if (n && n.nodeType === 3) n = n.parentElement;
    if (!n || !n.getBoundingClientRect) return null;
    const cs = getComputedStyle(n),
      q = n.getBoundingClientRect(),
      fs = parseFloat(cs.fontSize) || 20,
      lh = parseFloat(cs.lineHeight) || fs * 1.6;
    // leere Zeile: so, wie dieselbe Schrift mit Text säße
    const m = K.get(cs.fontFamily + cs.fontStyle + fs) || probe(cs),
      ca = fs * (m ? m.k : /Instrument/.test(cs.fontFamily) ? 1.3 : 0.976);
    return {
      x: q.left + (parseFloat(cs.paddingLeft) || 0),
      top: q.top + (parseFloat(cs.paddingTop) || 0) + (m ? m.o : (lh - ca) / 2),
      h: ca,
      el: n,
      line: true
    };
  }
  function place() {
    raf = 0;
    const sel = getSelection();
    if (!active() || !sel.rangeCount || !sel.isCollapsed) {
      c.classList.remove('on');
      b.classList.toggle('cc', isDesktop());
      lastTop = null;
      return;
    }
    const rg = sel.getRangeAt(0);
    if (!b.contains(rg.startContainer) && rg.startContainer !== b) {
      c.classList.remove('on');
      return;
    }
    // ohne Messung: System-Schreibmarke zeigen
    const p = rectAt(rg);
    if (!p) {
      b.classList.remove('cc');
      c.classList.remove('on');
      return;
    }
    const el = p.el && p.el.nodeType === 1 ? p.el : b,
      fs = parseFloat(getComputedStyle(el).fontSize) || 20;
    const h = Math.round(fs * 1.02),
      top = p.top + (p.h - h) / 2 + fs * 0.04,
      hr = host.getBoundingClientRect();
    const x = Math.round((p.x - hr.left) * 2) / 2 - 0.5,
      y = Math.round((top - hr.top) * 2) / 2;
    // nur innerhalb einer Zeile gleiten, Zeilenwechsel sofort
    c.classList.toggle('glide', lastTop !== null && Math.abs(lastTop - y) < 2);
    c.style.height = h + 'px';
    c.style.setProperty('--cx', x + 'px');
    c.style.setProperty('--cy', y + 'px');
    lastTop = y;
    b.classList.add('cc');
    c.classList.add('on');
  }
  const soon = () => {
    if (!raf) raf = requestAnimationFrame(place);
  };
  // beim Tippen ruhig stehen, danach wieder weich blinken
  const typed = () => {
    c.classList.add('hold');
    clearTimeout(holdT);
    holdT = setTimeout(() => c.classList.remove('hold'), 520);
    soon();
  };
  document.addEventListener('selectionchange', soon);
  b.addEventListener('input', typed);
  b.addEventListener('keydown', typed);
  b.addEventListener('focus', soon);
  b.addEventListener('blur', () => {
    c.classList.remove('on');
    lastTop = null;
  });
  window.addEventListener('resize', soon);
  // Impuls wechselt, Fotos laden: Zeilen rücken – die Marke rückt mit
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(soon);
    ro.observe(host);
    ro.observe(b);
    ro.observe($('eImp'));
  }
  for (const ev of ['transitionend', 'animationend'])
    host.addEventListener(ev, (e) => {
      if (e.target !== c && document.activeElement === b) soon();
    });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
})();
