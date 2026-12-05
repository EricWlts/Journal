// E · Eröffnung – einmal am Tag beim ersten Öffnen (v128; Erics Wahl 01.12.2026 im Canvas „Journal – Eröffnung“: iPhone „5“, Mac „3j“)
// Ablauf: warmes Licht steigt breit von unten, „Schön, dass du da bist.“ schreibt sich, darunter zieht der Strich (die Jahreslinie).
// Dann löst sich der Gruß auf, der Kalender entsteht um den Strich (die echte Startseite, nur verschoben), fährt
// als Ganzes an seinen Platz,
// die Karten klappen aus (Mac: das Blatt rechts öffnet sich wie eine Seite), der Grund wird über warmes Bernstein zu Papier.
// Alles per Web Animations auf transform/opacity/filter → läuft auf dem Kompositor (Safari-Stromsparmodus,
// Chrome). Tippen/Klicken/Taste überspringt.
'use strict';
const Intro = (() => {
  const R = document.documentElement,
    st = document.getElementById('intro');
  if (!st || !R.classList.contains('intro-on')) return { on: false };
  const q = (s, p) => (p || st).querySelector(s);
  // prettier-ignore
  const E = { ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)', se: 'cubic-bezier(0.4, 0, 0.15, 1)', pen: 'cubic-bezier(0.65, 0, 0.35, 1)', wr: 'cubic-bezier(0.45, 0, 0.25, 1)',
    fold: 'cubic-bezier(0.3, 0.6, 0.15, 1)', flow: 'cubic-bezier(0.45, 0, 0.2, 1)', io: 'cubic-bezier(0.45, 0, 0.55, 1)', rise: 'cubic-bezier(0.3, 0.1, 0.25, 1)', cam: 'cubic-bezier(0.25, 0.5, 0.3, 1)' };
  const anims = [],
    timers = [],
    undo = [];
  let t0 = 0,
    fin = false,
    mac = false,
    T = 3.3,
    G = null;
  // eine Bewegung: Startzeit `at` in Sekunden ab Beginn der Eröffnung (auch wenn sie erst später angelegt wird)
  const a = (el, kf, dur, at, easing, pseudo) => {
    if (!el || fin) return null;
    const o = {
      duration: Math.max(1, dur * 1000),
      delay: at * 1000 - (performance.now() - t0),
      easing: easing || 'linear',
      fill: 'both'
    };
    if (pseudo) o.pseudoElement = pseudo;
    try {
      const x = el.animate(kf, o);
      anims.push(x);
      return x;
    } catch (e) {
      return null;
    }
  };
  const later = (fn, at) =>
    timers.push(
      setTimeout(
        () => {
          if (!fin) fn();
        },
        Math.max(0, at * 1000 - (performance.now() - t0))
      )
    );
  const fadeIn = [{ opacity: 0 }, { opacity: 1 }],
    fadeOut = [{ opacity: 1 }, { opacity: 0 }];
  const fadeUp = [
    { opacity: 0, transform: 'translateY(8px)' },
    { opacity: 1, transform: 'none' }
  ];
  const blurIn = [
    { opacity: 0, filter: 'blur(6px)', transform: 'translateY(6px)' },
    { opacity: 1, filter: 'blur(0px)', transform: 'none' }
  ];
  const setStyle = (el, k, v) => {
    if (!el) return;
    const old = el.style.getPropertyValue(k);
    undo.push(() => el.style.setProperty(k, old));
    el.style.setProperty(k, v);
  };
  const rect = (el) => (el ? el.getBoundingClientRect() : null);
  const ready = () => typeof S !== 'undefined' && S.ready && document.getElementById('list') && isDesktop() === mac;

  function begin() {
    mac = isDesktop();
    t0 = performance.now();
    try {
      sessionStorage.setItem('journal.introS', '1');
      localStorage.removeItem('journal.intro');
    } catch (e) {}
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.content = getComputedStyle(R).getPropertyValue('--head').trim() || tc.content;
    const W = innerWidth,
      H = innerHeight,
      d = today();
    // Bühne nach der echten Jahreslinie ausrichten (Breite, Kupferanteil)
    // Kupferanteil „bis heute“ steht sonst erst nach dem Start fest
    if (typeof updateYearLine === 'function') updateYearLine();
    const yl = document.querySelector(mac ? '#sidecal .yline' : '#yLineW .yline'),
      ry = rect(yl) || { left: 24, width: W - 48, top: 132 };
    const lw = mac ? Math.min(620, W - 160) : ry.width,
      lx = (W - lw) / 2;
    let ly;
    if (mac) {
      // Karte mittig: Jahreslinie liegt um so viel tiefer, wie die Karte nach unten rücken muss
      const top = rect(document.querySelector('#home > .hero')),
        bot = rect(document.querySelector('#home > .herorest'));
      const ch = top && bot ? bot.bottom - top.top : 380;
      ly = Math.round(ry.top + ((H - ch) / 2 - (top ? top.top : 18)));
    } else ly = Math.round(H * 0.38);
    const gs = mac ? 64 : 34,
      glh = mac ? 80 : 50,
      gtop = ly - (mac ? 104 : 70);
    const line = q('.i-line'),
      gr = q('.i-greet'),
      gt = q('.i-gt'),
      wm = q('.wm'),
      kick = q('.i-kick');
    Object.assign(line.style, { left: lx + 'px', top: ly + 'px', width: lw + 'px' });
    line.style.setProperty('--yp', yl ? getComputedStyle(yl).getPropertyValue('--yp').trim() || '50%' : '50%');
    Object.assign(gt.style, { fontSize: gs + 'px', lineHeight: glh + 'px' });
    const gw = Math.ceil(gt.offsetWidth) + 4;
    Object.assign(gr.style, { left: Math.round((W - gw) / 2) + 'px', top: gtop + 'px', height: glh + 'px' });
    Object.assign(wm.style, { width: Math.ceil(gw * 2.5) + 'px', height: glh + 'px' });
    kick.textContent = WDLONG[d.getDay()] + ' · ' + d.getDate() + '. ' + MONTHS[d.getMonth()];
    kick.style.top = gtop - (mac ? 46 : 40) + 'px';
    if (mac) kick.style.fontSize = '12px';
    // Sonne: breit, Mitte sanft (Maße aus dem Canvas, auf die Fensterhöhe bezogen)
    const s = H / (mac ? 800 : 844),
      ga = q('.i-ga'),
      gb = q('.i-gb'),
      wide = mac ? 1.75 : 1.7;
    const place = (el, size, cy) =>
      Object.assign(el.style, {
        width: size + 'px',
        height: size + 'px',
        left: W / 2 - size / 2 + 'px',
        top: cy - size / 2 + 'px'
      });
    place(ga, (mac ? 1700 : 980) * s, H + (mac ? 220 : 86) * s);
    place(gb, (mac ? 1000 : 560) * s, H + (mac ? 10 : -14) * s);
    for (const w of st.querySelectorAll('.i-wide'))
      Object.assign(w.style, { transformOrigin: W / 2 + 'px ' + H + 'px', transform: 'scaleX(' + wide + ')' });
    q('.i-drift').style.transformOrigin = W / 2 + 'px ' + (H - 84 * s) + 'px';
    q('.i-swell').style.transformOrigin = W / 2 + 'px ' + (H - 40 * s) + 'px';
    q('.i-sun').style.transformOrigin = W / 2 + 'px ' + H + 'px';
    q('.i-cam').style.transformOrigin = W / 2 + 'px ' + (ly - 30) + 'px';
    G = { W, H, ly, lx, lw, gw, gs };

    st.addEventListener('pointerdown', skip);
    addEventListener('keydown', skip, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) finish(false);
    });

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // ruhig: Bühne steht, blendet nach kurzer Zeit aus
      R.classList.remove('intro-hg');
      q('.i-tr').style.opacity = 1;
      q('.i-sun').style.opacity = 0.7;
      later(() => {
        const x = st.animate(fadeOut, { duration: 450, easing: E.ease, fill: 'forwards' });
        x.onfinish = () => finish(false);
      }, 1.4);
      return;
    }
    const WR = 0.35,
      WD = mac ? 1.35 : 1.25,
      LN = mac ? 1.65 : 1.55,
      LD = mac ? 1.3 : 1.2,
      SW = mac ? 2.2 : 2.0;
    T = mac ? 3.45 : 3.3;
    // Licht
    a(
      ga,
      [
        { opacity: 0, transform: `translateY(${300 * s}px) scale(.8)` },
        { opacity: 1, transform: 'none' }
      ],
      3.0,
      0,
      E.rise
    );
    a(
      gb,
      [
        { opacity: 0, transform: `translateY(${380 * s}px) scale(.55)` },
        { opacity: 1, transform: 'none' }
      ],
      2.8,
      0.5,
      E.rise
    );
    a(q('.i-swell'), [{ transform: 'none' }, { transform: 'scale(1.16)' }], 1.6, SW, E.se);
    a(q('.i-drift'), [{ transform: 'scale(1.12)' }, { transform: 'none' }], T, 0, E.cam);
    a(q('.i-cam'), [{ transform: `scale(${mac ? 1.04 : 1.045})` }, { transform: 'none' }], T, 0, E.cam);
    // Datum, Gruß (schreibt sich: Maske gleitet, Schrift gegenläufig), Federstrich
    a(kick, blurIn, 1.1, 0.2, E.ease);
    a(wm, [{ transform: `translateX(${-gw * 1.5}px)` }, { transform: 'none' }], WD, WR, E.wr);
    a(gt, [{ transform: `translateX(${gw * 1.5}px)` }, { transform: 'none' }], WD, WR, E.wr);
    a(q('.i-cu'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], LD, LN, E.pen);
    a(
      q('.i-tk'),
      [
        { opacity: 0, transform: 'scaleY(0)' },
        { opacity: 1, transform: 'none' }
      ],
      0.5,
      LN + LD - 0.1,
      E.ease
    );
    later(phaseB, T - 0.4);
  }

  function phaseB() {
    try {
      phaseB_();
    } catch (e) {
      if (typeof logErr === 'function') logErr(e);
      finish(true);
    }
  }
  function phaseB_() {
    // die echte Startseite: steht verschoben (Strich der Bühne = Jahreslinie), Inhalte blenden ein, dann fährt sie an ihren Platz
    // App noch nicht so weit: Bühne hält einen Moment länger
    if (!ready()) {
      T += 0.1;
      later(phaseB, T - 0.4);
      return;
    }
    T = Math.max(T, (performance.now() - t0) / 1000 + 0.3);
    R.classList.add('intro-run');
    const root = getComputedStyle(R),
      mix = (fg, bg) => {
        // halbdurchsichtige Kartenfarbe deckend über Papier (im Dunkeln wären die Karten sonst grau)
        const p = (c) => (c.match(/[\d.]+/g) || []).map(Number),
          f = p(fg),
          b = p(bg),
          al = f.length > 3 ? f[3] : 1;
        return f.length < 3 || b.length < 3
          ? ''
          : 'rgb(' + [0, 1, 2].map((i) => Math.round(f[i] * al + b[i] * (1 - al))).join(',') + ')';
      };
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;visibility:hidden;background:var(--card)';
    document.body.appendChild(probe);
    const card = getComputedStyle(probe).backgroundColor;
    probe.style.background = 'var(--ground)';
    const paper = getComputedStyle(probe).backgroundColor; // licht-9: Ziel ist die Fläche probe.remove();
    setStyle(R, '--icard', mix(card, paper) || 'var(--card)');
    const home = document.getElementById('home'),
      list = document.getElementById('list');
    const yl = document.querySelector(mac ? '#sidecal .yline' : '#yLineW .yline'),
      ry = rect(yl);
    const OX = mac && ry ? Math.round(G.W / 2 - (ry.left + ry.width / 2)) : 0,
      OY = ry ? Math.round(G.ly - ry.top) : 0;
    const T2 = T + (mac ? 1.6 : 1.8),
      MV = mac ? 1.1 : 1.4;
    // Bühne: Datum geht, Gruß löst sich auf, Licht verglimmt, das Dunkel macht den Blick frei (darunter ist es gleich dunkel)
    a(q('.i-kick'), fadeOut, 0.5, T - 0.15, E.ease);
    a(
      q('.i-greet'),
      [
        { opacity: 1, filter: 'blur(0px)', transform: 'none' },
        { opacity: 0, filter: 'blur(5px)', transform: 'translateY(-10px)' }
      ],
      1.0,
      T + 0.05,
      E.ease
    );
    a(
      q('.i-sun'),
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0.35, offset: 0.4 },
        { opacity: 0, transform: 'translateY(-120px) scale(.85)' }
      ],
      2.8,
      T,
      E.se
    );
    a(q('.i-dark'), fadeOut, 0.01, T, 'linear');
    a(q('.i-tr'), fadeIn, 0.6, T + 0.15, E.ease);
    // Strich → echte Jahreslinie (gleiche Stelle; am Mac zieht er sich erst auf Kartenbreite zusammen)
    const HAND = mac ? T + 1.05 : T + 0.85;
    if (mac && ry) a(q('.i-line'), [{ transform: 'none' }, { transform: `scaleX(${ry.width / G.lw})` }], 1.0, T, E.se);
    a(q('.i-line'), fadeOut, 0.3, HAND, 'linear');
    a(yl, fadeIn, 0.3, HAND, 'linear');
    // der ganze Bereich steht zuerst verschoben und fährt dann als Ganzes an seinen Platz
    // translate statt transform: am Mac ist #home transform:none !important
    a(home, [{ translate: `${OX}px ${OY}px` }, { translate: '0px 0px' }], MV, T2, mac ? E.se : E.flow);
    // Kalender-Inhalte blenden um den Strich ein
    const HDR = T + 0.5;
    if (mac) {
      a(document.querySelector('#home > .hero .topbar'), fadeIn, 0.7, HDR, E.ease);
      for (const c of document.querySelectorAll('#stickyTitle > *')) a(c, blurIn, 1.0, HDR, E.ease);
      a(document.getElementById('scview'), fadeUp, 0.7, HDR + 0.2, E.ease);
      a(document.querySelector('#sidecal .scnav'), fadeUp, 0.7, HDR + 0.45, E.ease);
      later(() => R.classList.add('intro-hair'), T + 0.15);
      later(() => R.classList.remove('intro-hair'), T2 + 0.1);
      later(() => R.classList.remove('intro-hg'), T + 0.2);
      // Grund: Dunkel → warmes Bernstein → Papier, während die Karte an ihren Platz fährt
      const bg = document.createElement('div');
      bg.id = 'introBg';
      bg.innerHTML = '<i class="p"></i><i class="a"></i><i class="d"></i>';
      const app = document.getElementById('app');
      app.insertBefore(bg, app.firstChild);
      undo.push(() => bg.remove());
      a(bg.querySelector('.d'), fadeOut, 1.8, T2 + 0.1, E.io);
      a(bg.querySelector('.a'), fadeOut, 1.8, T2 + 1.3, E.io);
    } else {
      const parts = [
        document.querySelector('#home > .hero'),
        document.getElementById('stickyTitle'),
        document.getElementById('mwd'),
        document.getElementById('weekwrap'),
        document.querySelector('#home > .herorest')
      ];
      parts.forEach((p, i) =>
        a(p, i === 1 ? blurIn : fadeIn, i === 1 ? 1.0 : 0.7, HDR + (i === 1 ? -0.1 : 0.1 + i * 0.05), E.ease)
      );
      // warmer Kopfverlauf erst, wenn der Kalender oben steht (keine Kante in der Mitte)
      later(() => R.classList.remove('intro-hg'), T2 + MV);
      a(list, fadeOut, 2.0, T2 + 0.55, E.io, '::after');
      a(list, fadeOut, 2.1, T2 + 1.5, E.io, '::before');
    }
    // Karten klappen nacheinander aus (wie aus der Kante darüber), wenn der Kalender steht
    const CARD = mac ? T2 + 0.95 : T2 + 1.35,
      fold = [
        { opacity: 0, transform: 'perspective(700px) rotateX(-80deg)' },
        { opacity: 1, offset: 0.3 },
        { opacity: 1, transform: 'perspective(700px) rotateX(0deg)' }
      ];
    let n = 0,
      last = CARD;
    for (const el of list.querySelectorAll('.row, .kicker')) {
      const b = el.getBoundingClientRect(),
        top = b.top - OY;
      if (top > G.H || b.bottom - OY < 0) continue;
      if (el.classList.contains('kicker')) {
        a(el, fadeIn, 0.6, CARD + n * 0.16 - 0.05, E.ease);
        continue;
      }
      setStyle(el, 'transform-origin', '50% 0');
      last = CARD + n * 0.16 + (mac ? 0.1 : 0);
      a(el, fold, 0.95, last, E.fold);
      n++;
      if (el.classList.contains('todaycard')) {
        a(el.querySelector('.tsg'), blurIn, 0.8, last + 0.3, E.ease);
        a(el.querySelector('.tss'), fadeIn, 0.5, last + 0.5, E.ease);
      }
    }
    let END = Math.max(last + 1.0, mac ? T2 + 1.3 + 1.8 : T2 + 1.5 + 2.1);
    if (mac) {
      // Blatt rechts öffnet sich an seinem Platz wie eine Seite (Scharnier links), Schatten weicht, Text erscheint
      const ent = document.getElementById('entry'),
        SH = T2 + 1.6;
      if (ent && rect(ent).width) {
        setStyle(ent, 'transform-origin', '0 50%');
        a(
          ent,
          [
            { opacity: 0, transform: 'perspective(2200px) rotateY(82deg)' },
            { opacity: 1, offset: 0.18 },
            { opacity: 1, transform: 'perspective(2200px) rotateY(0deg)' }
          ],
          1.35,
          SH,
          'cubic-bezier(0.3, 0.6, 0.15, 1)'
        );
        const sh = document.createElement('div');
        sh.className = 'i-shade';
        ent.appendChild(sh);
        undo.push(() => sh.remove());
        a(sh, fadeOut, 1.1, SH + 0.25, E.ease);
        a(document.getElementById('entryInner'), fadeIn, 0.8, SH + 0.8, E.ease);
        END = Math.max(END, SH + 1.7);
      }
    }
    later(() => finish(false), END + 0.1);
  }

  function finish(quick) {
    if (fin) return;
    fin = true;
    timers.forEach(clearTimeout);
    removeEventListener('keydown', skip, true);
    st.removeEventListener('pointerdown', skip);
    R.classList.add('intro-end'); // Hintergründe kehren ohne Übergang zurück (Papier liegt schon darunter)
    for (const x of anims) {
      try {
        x.cancel();
      } catch (e) {}
    }
    for (const u of undo.reverse()) {
      try {
        u();
      } catch (e) {}
    }
    R.classList.remove('intro-run', 'intro-hair', 'intro-hg');
    void getComputedStyle(document.getElementById('app')).backgroundColor;
    // schreiben-6: danach steht die Schreibmarke im Blatt (start.js)
    const done = () => {
      st.remove();
      R.classList.remove('intro-on');
      requestAnimationFrame(() => R.classList.remove('intro-end'));
      if (typeof setTheme === 'function') setTheme();
      document.dispatchEvent(new Event('introdone'));
    };
    if (quick) {
      const x = st.animate(fadeOut, { duration: 320, easing: E.ease, fill: 'forwards' });
      x.onfinish = done;
    } else done();
  }
  function skip(ev) {
    if (ev && ev.type === 'keydown' && /^(Shift|Control|Alt|Meta)$/.test(ev.key)) return;
    finish(true);
  }

  // Start: erst wenn die Schrift des Grußes da ist (sonst schreibt er sich in einer Ersatzschrift), höchstens 0,9 s warten
  const go = () => {
    if (t0) return;
    try {
      begin();
    } catch (e) {
      if (typeof logErr === 'function') logErr(e);
      finish(true);
    }
  };
  setTimeout(() => finish(true), 16000); // Netz: was auch passiert, nach 16 s ist die Startseite frei
  try {
    Promise.race([document.fonts.load('italic 34px "Instrument Serif"'), new Promise((r) => setTimeout(r, 900))]).then(
      go,
      go
    );
  } catch (e) {
    go();
  }
  return {
    on: true,
    skip: () => finish(true),
    get done() {
      return fin;
    }
  };
})();
