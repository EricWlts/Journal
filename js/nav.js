// Navigation (Stack), Karte wird Blatt, Aktionen, Löschen, Licht und Farbe
'use strict';
/* ---------- navigation ---------- */
const VIEWS = ['home', 'entry', 'settings'];
function minStack() {
  return isDesktop() ? 2 : 1;
}
/* zugang-12: verdeckte Ansicht (.is-under, schon aria-hidden) ist für Tab aus – erst, wenn jemand die Tastatur
   benutzt (S.kbdUsed, erste Tab-Taste):
   inert lässt den Browser die ganze Ansicht neu stilen (iPhone: ~100 ms im ersten Bild von Einstellungen
   auf/zu) – Finger und Maus zahlen das nicht.
   Nicht .is-off: das schließende Blatt bleibt antippbar (Umkehr mitten im Schließen). */
function viewInert() {
  if (!S.kbdUsed) return;
  const top = S.stack[S.stack.length - 1];
  for (const v of VIEWS) {
    const el = $(v),
      on = S.stack.includes(v) && v !== top && !(v === 'home' && isDesktop());
    if (el.inert !== on) el.inert = on;
  }
}
function applyStack() {
  const top = S.stack[S.stack.length - 1],
    was = applyStack.top;
  applyStack.top = top;
  if (top !== 'entry' && SF.on && !SF.closing) sfReset();
  if (!isDesktop()) {
    const ap = $('app');
    clearTimeout(SF.at);
    if (top === 'entry') ap.classList.add('sfx');
    else
      SF.at = setTimeout(() => {
        if (S.stack[S.stack.length - 1] !== 'entry' && !SF.on) ap.classList.remove('sfx', 'card');
      }, 600);
  }
  for (const v of VIEWS) {
    const el = $(v);
    const i = S.stack.lastIndexOf(v);
    el.classList.remove('is-top', 'is-under', 'is-off', 'dragging');
    el.style.transform = '';
    if (v === top) el.classList.add('is-top');
    else if (i >= 0) el.classList.add('is-under');
    else el.classList.add('is-off');
    el.setAttribute('aria-hidden', v === top || (v === 'home' && isDesktop()) ? 'false' : 'true');
  }
  viewInert();
  $('home').classList.toggle('set-open', top === 'settings');
  // iPhone: unter dem Eintrag liegt die vorige Ansicht als zurückgetretenes Blatt
  const under = S.stack[S.stack.length - 2];
  for (const v of VIEWS) $(v).classList.toggle('under-sheet', !isDesktop() && top === 'entry' && v === under);
  document.querySelectorAll('.floatbtn.afar').forEach((b) => b.classList.remove('afar'));
  if (S.hideRail && !isDesktop()) S.hideRail();
  if (S.syncTop) S.syncTop();
  if (isDesktop()) updateSideSel();
  if (top === 'home' && S.homeDirty) renderHome();
  // Rückfall ohne Karte (Plus, Kalendertag): Blatt gleitet wie bisher von unten herein, Kopf und Inhalt laufen in
  // derselben Folge (bewegung-4)
  if (top === 'entry' && was !== 'entry' && !isDesktop() && !SF.on && typeof sqStart === 'function' && sfMotion())
    queueMicrotask(() => {
      if (S.stack[S.stack.length - 1] === 'entry' && !SF.on) sqStart(false);
    });
}
function go(v) {
  if (v === 'home') {
    S.stack = isDesktop() ? ['home', 'entry'] : ['home'];
    applyStack();
    return;
  }
  const i = S.stack.indexOf(v);
  if (i > 0) S.stack = S.stack.slice(0, i + 1);
  else S.stack.push(v);
  if (isDesktop() && S.stack[1] !== 'entry') S.stack.splice(1, 0, 'entry');
  applyStack();
}
function back() {
  if (S.stack.length <= minStack()) return;
  // Mac: Einstellungen verlassen – erst steigen die Abschnitte gestaffelt aus, dann kommt der Eintrag weich zurück
  if (
    isDesktop() &&
    S.stack[S.stack.length - 1] === 'settings' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    if (back.busy) return;
    back.busy = true;
    $('settings').classList.add('leaving');
    back.lt = setTimeout(() => {
      back.busy = false;
      setTimeout(() => $('settings').classList.remove('leaving'), 600);
      S.stack.pop();
      const e = $('entry');
      e.classList.remove('retin');
      e.classList.add('returning'); // Abschnitte stehen unsichtbar bereit und steigen per Übergang ein
      applyStack();
      if (S.homeDirty) renderHome();
      void e.offsetWidth;
      e.classList.add('retin');
      e.classList.remove('returning');
      clearTimeout(back.rt);
      back.rt = setTimeout(() => e.classList.remove('retin'), 800);
    }, 300);
    return;
  }
  // Bewegung abbrechen, Blatt schließt dann wie früher
  if (S.stack[S.stack.length - 1] === 'entry' && SF.on && !SF.closing) sfReset();
  const leaving = S.stack.pop(),
    leftDate = leaving === 'entry' && S.cur ? S.cur.date : null;
  if (leaving === 'entry') {
    if (document.activeElement) document.activeElement.blur();
    saveCur(true);
  }
  applyStack();
  if (leaving === 'entry' || S.homeDirty) {
    renderHome();
  }
  if (leftDate && !isDesktop()) setTimeout(() => hmFollow(leftDate), 380);
}

/* ---------- iPhone: Karte wird Blatt ----------
   Die angetippte Karte wächst zum Blatt (Tageszahl gleitet an ihren Platz, der Text setzt sich per Deckkraft dazu),
   beim Schließen läuft alles mit derselben Kurve zurück zur Karte. Bleibt keine Karte im Bild, gleitet das Blatt nach unten. */
const SF = { on: false, running: false, closing: false, drag: false, row: null, t: 0, at: 0 };
const sfMotion = () => !isDesktop() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
// Blatt (#entry, trägt den Inhalt) und Fläche (#sf, nur transform/opacity) bekommen immer dieselben Zustandsklassen
function sfCl(add, rem) {
  for (const el of [$('entry'), $('sf')]) {
    if (rem) el.classList.remove(...rem);
    if (add) el.classList.add(...add);
  }
}
function sfRel(el, root) {
  let x = 0,
    y = 0,
    n = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent;
  }
  return { x, y };
}
function sfBg(card) {
  // deckende Farbe der Karte (Kartenton über dem Papier)
  const num = (v) => (v.match(/[\d.]+/g) || []).map(Number);
  const f = num(getComputedStyle(document.documentElement).getPropertyValue('--card'));
  let b = [0, 0, 0, 1],
    n = card.parentElement;
  while (n) {
    const c = num(getComputedStyle(n).backgroundColor);
    if (c.length >= 3 && (c.length < 4 || c[3] > 0.01)) {
      b = c;
      break;
    }
    n = n.parentElement;
  }
  const a = f.length > 3 ? f[3] : 1;
  return 'rgb(' + [0, 1, 2].map((i) => Math.round((f[i] || 0) * a + b[i] * (1 - a))).join(',') + ')';
}
function sfRep(ent, card) {
  // exakte Kopie der Karte im Blatt
  const old = ent.querySelector('.rep');
  if (old) old.remove();
  const rep = document.createElement('div');
  rep.className = 'rep';
  rep.setAttribute('aria-hidden', 'true');
  rep.inert = true;
  rep.style.width = card.offsetWidth + 'px';
  rep.style.height = card.offsetHeight + 'px';
  const c = card.cloneNode(true);
  for (const a of ['data-act', 'data-id', 'data-date', 'style']) c.removeAttribute(a);
  c.classList.remove('swiping', 'is-open', 'snap', 'is-current');
  c.tabIndex = -1;
  rep.appendChild(c);
  ent.appendChild(rep);
  return rep;
}
function sfGeo(ent, card, fr) {
  // Kartenlage (fr in App-Koordinaten) als CSS-Variablen: Fläche (Kopf, Mitte, Fuß), Kartenkopie, Tageszahl
  const sf = $('sf'),
    W = $('app').clientWidth,
    top = ent.offsetTop,
    Hs = ent.offsetHeight,
    cT = fr.top - top;
  const set = (el, o) => {
    for (const k in o) el.style.setProperty(k, o[k]);
  };
  set(sf, {
    '--gx': fr.left.toFixed(2) + 'px',
    '--gs': (fr.width / W).toFixed(5),
    '--ty': cT.toFixed(2) + 'px',
    '--my': Math.max(0.001, (fr.height - 32) / (Hs - 16)).toFixed(5),
    '--by': (cT + fr.height - 16 - Hs).toFixed(2) + 'px',
    '--sfc': sfBg(card),
    '--sfr': getComputedStyle(card).borderTopLeftRadius
  });
  // Heute-Karte: die Tageszahl kommt aus dem Gruß
  const dn = $('eDn'),
    px = (el) => parseFloat(getComputedStyle(el).fontSize),
    n = card.querySelector('.n') || card.querySelector('.tsg') || card.querySelector('.d') || card;
  const fn = sfRel(dn, ent),
    cn = sfRel(n, card);
  set(ent, {
    '--rx': fr.left.toFixed(2) + 'px',
    '--ry': cT.toFixed(2) + 'px',
    '--ntf':
      'translate(' +
      (fr.left + cn.x - fn.x).toFixed(2) +
      'px,' +
      (cT + cn.y - fn.y).toFixed(2) +
      'px) scale(' +
      (px(n) / px(dn) || 1).toFixed(4) +
      ')'
  });
  const k = ent.querySelector('.sqo .k'),
    cw = card.querySelector('.wd'); // Kürzel des Wochentags („DI“) reist wie die Zahl (bewegung-4)
  if (k && cw && cw.offsetWidth) {
    const fk = sfRel(k, ent),
      ck = sfRel(cw, card);
    set(ent, {
      '--wtf':
        'translate(' +
        (fr.left + ck.x - fk.x).toFixed(2) +
        'px,' +
        (cT + ck.y - fk.y).toFixed(2) +
        'px) scale(' +
        (px(cw) / px(k) || 1).toFixed(4) +
        ')'
    });
  } else ent.style.removeProperty('--wtf');
}
function sfClear(ent) {
  const sf = $('sf');
  sfCl(null, ['fx', 'nt', 'pre', 'closing', 'down', 'drag', 'far', 'rst']);
  ent.style.transform = '';
  sf.style.cssText = '';
  for (const v of ['--rx', '--ry', '--ntf', '--wtf']) ent.style.removeProperty(v);
  const rep = ent.querySelector('.rep');
  if (rep) rep.remove();
}
// Rückkehr zum Ruhezustand ohne Übergang
function sfNoTr(ent, fn) {
  ent.classList.add('nt0');
  fn();
  void ent.offsetWidth;
  ent.classList.remove('nt0');
}
function sfEnd() {
  // Ende der Bewegung (idempotent, auch als Zeitgeber-Netz): alles im selben Bild zurücksetzen – die echte Karte ist wieder da
  const ent = $('entry');
  clearTimeout(SF.t);
  // die Folge (bewegung-4) läuft nach dem Öffnen weiter und räumt selbst ab
  sfNoTr(ent, () => {
    sfClear(ent);
    if (!SQ.on) sqClear();
  });
  // Schließen dauert jetzt länger als das Aufräumen in applyStack (600 ms)
  $('app').classList.remove('sfc');
  if (S.stack[S.stack.length - 1] !== 'entry') $('app').classList.remove('sfx', 'card');
  if (SF.row) {
    SF.row.style.visibility = '';
    SF.row = null;
  }
  SF.on = SF.running = SF.closing = SF.drag = false;
}
function sfReset() {
  // sofort in den Ruhezustand (z. B. wenn der Eintrag anders geschlossen wird); das Blatt gleitet dann wie früher nach unten
  const ent = $('entry');
  if (!SF.on && !ent.classList.contains('fx')) return;
  clearTimeout(SF.t);
  sfClear(ent);
  sqKill();
  $('app').classList.remove('sfc');
  ent.classList.add('rst');
  setTimeout(() => ent.classList.remove('rst'), 700);
  if (SF.row) {
    SF.row.style.visibility = '';
    SF.row = null;
  }
  const u = $(S.stack[S.stack.length - 2] || 'home');
  if (u) {
    u.classList.remove('dragging');
    u.style.removeProperty('--dm');
  }
  SF.on = SF.running = SF.closing = SF.drag = false;
}
function sfSettle() {
  /* Ende des Öffnens (0,82 s) – die Folge läuft weiter */ SF.running = false;
  if (SF.row) {
    SF.row.style.visibility = '';
    SF.row = null;
  }
  if (!SF.closing) sfEnd();
}
function sfOpen(row, id, draft) {
  // true, wenn die Karte zum Blatt wächst (draft: neues, noch leeres Blatt aus der Heute-Karte)
  if (!sfMotion()) return false;
  const e = draft || S.entries.find((x) => x.id === id);
  if (!e) return false;
  pressClear(row); // Drück-Skalierung weg, sonst stimmt das Ausgangsrechteck nicht
  const ent = $('entry'),
    sf = $('sf'),
    app = $('app'),
    H = app.clientHeight,
    r = row.getBoundingClientRect();
  if (r.bottom < 60 || r.top > H - 20 || !r.width) return false;
  SF.on = true;
  SF.running = true;
  SF.closing = false;
  clearTimeout(SF.t);
  // Netz schon vor der Vorbereitung: bleibt etwas hängen, endet es hier (deckt die 0,82 s der Fläche)
  SF.t = setTimeout(sfSettle, 1300);
  try {
    ent.classList.remove('rst');
    sfCl(['fx', 'nt']);
    app.classList.add('sfx', 'card');
    go('entry');
    openEntry(e);
    // Folge: Strich, Tag und Datum, Anrede, Zeilen (Kürzel reist, wenn die Karte eins zeigt)
    const cw = row.querySelector('.wd');
    sqStart(!!(cw && cw.offsetWidth));
    sfRep(ent, row);
    sfGeo(ent, row, { left: r.left, top: r.top, width: r.width, height: r.height });
    sfCl(['pre']);
    row.style.visibility = 'hidden';
    SF.row = row;
    void ent.offsetWidth;
    void sf.offsetWidth; // Karte steht – ab hier läuft die Bewegung
    sfCl(null, ['nt', 'pre']);
  } catch (err) {
    console.warn(err);
    sfEnd();
    if (S.stack[S.stack.length - 1] !== 'entry') {
      go('entry');
      openEntry(e);
    }
    return true;
  }
  // ersetzt das Netz (sonst endete ein späteres Runterziehen nach 1,3 s mitten im Finger)
  clearTimeout(SF.t);
  SF.t = setTimeout(sfSettle, 840);
  return true;
}
function sfClose() {
  // Zurück-Knopf oder Runterziehen: zur Karte des Eintrags, sonst nach unten
  const ent = $('entry'),
    sf = $('sf'),
    app = $('app'),
    H = app.clientHeight,
    e = S.cur;
  if (SF.closing || isDesktop() || S.stack[S.stack.length - 1] !== 'entry') return;
  if (typing()) document.activeElement.blur();
  if (!sfMotion()) {
    back();
    return;
  }
  SF.closing = true;
  SF.on = true;
  SF.running = false;
  clearTimeout(SF.t);
  SF.t = setTimeout(sfEnd, 1000); // Netz
  sqStop(); // Folge an ihrer Stelle anhalten – das Schließen übernimmt von dort
  const settled = !ent.classList.contains('fx'),
    under = $(S.stack[S.stack.length - 2]);
  app.classList.add('sfx', 'card', 'sfc');
  ent.classList.remove('rst');
  if (settled) sfCl(['fx', 'nt']);
  under.style.removeProperty('--dm');
  const tf = ent.style.transform; // Zieh-Versatz: applyStack löscht ihn, hier festhalten
  back();
  if (tf) {
    ent.style.transform = tf;
    sf.style.transform = tf;
  }
  if (settled || tf) {
    void ent.offsetWidth;
    void sf.offsetWidth;
  }
  if (SF.row) {
    SF.row.style.visibility = '';
    SF.row = null;
  }
  const view = $(S.stack[S.stack.length - 1]);
  let card = e && e.id ? view.querySelector('#list .row[data-id="' + CSS.escape(e.id) + '"]') : null,
    fr = null;
  if (card) {
    const p = sfRel(card, view);
    fr = { left: p.x, top: p.y - view.scrollTop, width: card.offsetWidth, height: card.offsetHeight };
    if (!(fr.top + fr.height > 120 && fr.top < H - 24 && fr.width > 0)) card = null;
  }
  if (!card) {
    sfCl(['down'], ['nt', 'drag', 'far']);
    app.classList.remove('card');
    ent.style.transform = '';
    sf.style.transform = '';
    SF.t = setTimeout(sfEnd, 640);
    return;
  }
  // Kürzel reist mit zurück
  try {
    if (!ent.querySelector('.sqo')) {
      const cw = card.querySelector('.wd');
      if (cw && cw.offsetWidth) sqOv(false, true);
    }
    sfRep(ent, card);
    sfGeo(ent, card, fr);
  } catch (err) {
    console.warn(err);
    sfCl(['down'], ['nt', 'drag', 'far']);
    ent.style.transform = '';
    sf.style.transform = '';
    SF.t = setTimeout(sfEnd, 640);
    return;
  }
  card.style.visibility = 'hidden';
  SF.row = card;
  if (settled) {
    void ent.offsetWidth;
    void sf.offsetWidth;
  }
  sqRelease();
  sfCl(['closing'], ['nt', 'drag', 'far']);
  ent.style.transform = '';
  sf.style.transform = '';
  SF.t = setTimeout(sfEnd, 640);
}
function sfReopen() {
  // mitten im Schließen wieder getippt: das Blatt kehrt von der aktuellen Stelle um (Übergänge laufen von dort weiter)
  const ent = $('entry');
  if (!SF.closing) return;
  clearTimeout(SF.t);
  SF.closing = false;
  SF.running = true;
  S.stack.push('entry');
  applyStack();
  sqReopen();
  $('app').classList.remove('sfc');
  sfCl(null, ['closing', 'down']);
  ent.style.transform = '';
  $('sf').style.transform = '';
  SF.t = setTimeout(sfSettle, 840);
}
// kein Fokus (Tastatur), wenn das Blatt nur umkehren soll
$('entry').addEventListener(
  'mousedown',
  (ev) => {
    if (SF.closing) ev.preventDefault();
  },
  true
);
$('entry').addEventListener(
  'click',
  (ev) => {
    if (SF.closing) {
      ev.preventDefault();
      ev.stopPropagation();
      sfReopen();
    }
  },
  true
);
// Zeitgeber ruhten im Hintergrund
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && (SF.on || $('entry').classList.contains('fx')) && !SF.drag) {
    if (SF.closing) sfEnd();
    else sfSettle();
  }
});
function sfDragStart(ent, under) {
  // Runterziehen: Blatt folgt dem Finger, Startseite kommt nach vorn
  if (SF.closing || SF.running || !sfMotion()) return false;
  SF.drag = true;
  SF.on = true;
  $('app').classList.add('sfx', 'card');
  sfCl(['fx', 'drag']);
  under.classList.add('dragging');
  return true;
}
function sfDragFrame(ent, under, dy) {
  const d = Math.max(0, dy),
    k = Math.min(1, d / 300);
  const tf = 'translate3d(0,' + (d * 0.62).toFixed(1) + 'px,0) scale(' + (1 - k * 0.1).toFixed(4) + ')';
  ent.style.transform = tf;
  $('sf').style.transform = tf;
  ent.classList.toggle('far', d > 20);
  under.style.transform =
    'translate3d(0,' + (10 * (1 - k)).toFixed(1) + 'px,0) scale(' + (0.94 + 0.06 * k).toFixed(4) + ')';
  under.style.setProperty('--dm', (0.4 * (1 - k)).toFixed(3));
}
function sfDragEnd(ent, under, commit) {
  SF.drag = false;
  if (commit) {
    sfClose();
    return;
  }
  sfCl(null, ['drag', 'far']);
  under.classList.remove('dragging');
  ent.style.transform = '';
  $('sf').style.transform = '';
  under.style.transform = '';
  under.style.removeProperty('--dm');
  clearTimeout(SF.t);
  SF.t = setTimeout(sfEnd, 840); // Blatt gleitet mit 0,82 s --se zurück
}

/* ---------- iPhone: Blatt öffnen, filmisch (bewegung-4) ----------
   Nach der Fläche (0,82 s, CSS unter .fx) läuft eine eigene Folge als Web Animations – unabhängig von .fx, die
   sfEnd schon nach 0,82 s abräumt:
   Strich mit Tag und Datum (Buchstaben blenden 0,06 s vor der Strichspitze ein), Anrede, Text Zeile für Zeile
   (Papierstreifen blenden aus), Fotos, Knöpfe.
   Tippen/Scrollen/Tasten zeigen den Rest sofort (0,16 s), Zurück/Runterziehen hält die Folge an der Stelle an
   und das Schließen übernimmt. */
const SQ = { on: false, an: [], t: 0, t0: 0, rel: [] };
// Inhalt erst, wenn die Fläche gelandet ist: die Streifen sind Papier und wären außerhalb der wachsenden Fläche zu sehen
const SQ_LAND = 880;
// prettier-ignore
const SQC = { se: 'cubic-bezier(.4,0,.15,1)', pen: 'cubic-bezier(.65,0,.35,1)', ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)', sheet: 'cubic-bezier(0.32, 0.72, 0, 1)' };
function sqPen(t) {
  const c = (a, b) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
  return [c(0.65, 0.35), c(0, 1)];
}
function sqTip(x, x0, w) {
  // ms ab dem Tipp, zu dem die Strichspitze die Stelle x erreicht
  const y = Math.max(0, Math.min(1, (x - x0) / w));
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (sqPen(m)[1] < y) lo = m;
    else hi = m;
  }
  return 340 + sqPen((lo + hi) / 2)[0] * 900;
}
function sqOv(split, kd) {
  // Kopie von Tag und Datum über dem Original; kd: Kürzel („DI“) als eigenes Stück, das mit der Zahl reist
  if (document.querySelector('#entry .sqo')) return;
  const ed = document.querySelector('#entry .edate'),
    P = [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'fontStyle',
      'letterSpacing',
      'textTransform',
      'color',
      'lineHeight',
      'fontVariantNumeric',
      'fontFeatureSettings',
      'fontKerning'
    ];
  for (const src of [$('eWd'), $('eDtm')]) {
    const o = document.createElement('span'),
      cs = getComputedStyle(src),
      txt = src.textContent;
    let i = 0;
    o.className = 'sqo';
    o.setAttribute('aria-hidden', 'true');
    for (const k of P) o.style[k] = cs[k];
    o.style.left = src.offsetLeft + 'px';
    o.style.top = src.offsetTop + 'px';
    if (kd && src.id === 'eWd') {
      const k = document.createElement('span');
      k.className = 'k';
      k.textContent = txt.slice(0, 2);
      o.appendChild(k);
      i = 2;
    }
    const r = document.createElement('span');
    r.className = 'r';
    if (split)
      for (const ch of txt.slice(i)) {
        const b = document.createElement('span');
        b.textContent = ch;
        r.appendChild(b);
      }
    else r.textContent = txt.slice(i);
    o.appendChild(r);
    ed.appendChild(o);
  }
  ed.classList.add('sqt');
}
function sqStrips() {
  // Papierstreifen über jeder sichtbaren Textzeile: [Element, Start in ms]
  const ent = $('entry'),
    b = $('eBody'),
    kids = [...b.children],
    out = [];
  if (!kids.length) return { out, c: null, n: 0 };
  const er = ent.getBoundingClientRect(),
    br = b.getBoundingClientRect(),
    H = ent.clientHeight,
    st = ent.scrollTop,
    Y = (r) => r.top - er.top + st;
  const c = document.createElement('div');
  c.className = 'sqc';
  c.setAttribute('aria-hidden', 'true');
  ent.appendChild(c);
  const X = Math.max(0, br.left - er.left - 8),
    W = Math.min(er.width - X, br.width + 16);
  const strip = (y, h, at) => {
    const i = document.createElement('i');
    i.style.cssText =
      'left:' +
      X.toFixed(1) +
      'px;top:' +
      y.toFixed(1) +
      'px;width:' +
      W.toFixed(1) +
      'px;height:' +
      Math.ceil(h + 0.5) +
      'px';
    c.appendChild(i);
    out.push([i, at]);
  };
  const g = kids[0].getBoundingClientRect();
  if (g.height) strip(Y(g), g.height, 920); // Anrede als ganze Zeile
  let n = 0;
  for (const p of kids.slice(1)) {
    if (p.classList.contains('bl')) continue;
    const pr = p.getBoundingClientRect();
    if (!pr.height) continue;
    const lh = parseFloat(getComputedStyle(p).lineHeight) || pr.height,
      k = Math.max(1, Math.round(pr.height / lh)),
      h = pr.height / k;
    for (let j = 0; j < k; j++) {
      const y = Y(pr) + j * h,
        at = 1150 + Math.min(n, 14) * 75;
      // der Rest unter dem Bild: ein Streifen mit der 15. Zeile
      if (y > st + H || out.length >= 26) {
        strip(y, Math.max(h, Y(br) + br.height - y), at);
        n++;
        return { out, c, n };
      }
      strip(y, h, at);
      n++;
    }
  }
  return { out, c, n };
}
function sqA(el, kf, o, to, pe) {
  // eine Animation der Folge; to = Endwert (für Zeigen/Anhalten)
  const a = el.animate(kf, Object.assign({ fill: 'both' }, o, pe ? { pseudoElement: pe } : {}));
  SQ.an.push({ a, el, to, pe });
  return a;
}
function sqStart(kd) {
  // Folge beim Öffnen (Karte → Blatt oder Rückfall von unten); kd: Kürzel reist mit der Zahl
  sqKill();
  if (isDesktop() || !sfMotion()) return;
  const ent = $('entry'),
    b = $('eBody'),
    nav = ent.querySelector('.enav');
  SQ.on = true;
  SQ.shown = false;
  SQ.t0 = performance.now();
  SQ.an = [];
  SQ.rel = [];
  try {
    sqOv(true, kd);
    // Strich und Buchstaben
    const nr = nav.getBoundingClientRect(),
      x0 = nr.left + 24,
      w = Math.max(1, nr.width - 48);
    sqA(
      nav,
      { transform: ['scaleX(0)', 'scaleX(1)'] },
      { duration: 900, delay: 340, easing: SQC.pen },
      { transform: 'none' },
      '::after'
    );
    let end = 1240;
    for (const s of ent.querySelectorAll('.sqo .r > span')) {
      const at = Math.max(0, sqTip(s.getBoundingClientRect().left, x0, w) - 60);
      end = Math.max(end, at + 300);
      sqA(s, { opacity: [0, 1] }, { duration: 300, delay: at, easing: SQC.ease }, { opacity: '1' });
    }
    // Anrede und Text
    const draft = b.classList.contains('mt');
    if (draft) {
      for (const el of [b, $('eImp')])
        sqA(el, { opacity: [0, 1] }, { duration: 900, delay: 920, easing: SQC.pen }, { opacity: '1' });
      end = Math.max(end, 1820);
    } else {
      // Frage des Eintrags kommt mit der ersten Zeile, als Ganzes
      if (!$('eImp').hidden)
        sqA($('eImp'), { opacity: [0, 1] }, { duration: 900, delay: 920, easing: SQC.pen }, { opacity: '1' });
      const S2 = sqStrips();
      sqA(b, { opacity: [0, 0] }, { duration: SQ_LAND, fill: 'none' }, { opacity: '1' }, null);
      if (S2.c) {
        sqA(S2.c, { opacity: [0, 0] }, { duration: SQ_LAND, fill: 'none' }, { opacity: '1' }, null);
        for (const [i, at] of S2.out) {
          sqA(i, { opacity: [1, 0] }, { duration: 900, delay: at, easing: SQC.pen }, { opacity: '0' });
          end = Math.max(end, at + 900);
        }
      }
      const pat = 1150 + Math.min(S2.n || 0, 15) * 75; // Fotos nach der letzten Zeile, im selben Tempo
      sqA($('ePhotos'), { opacity: [0, 1] }, { duration: 900, delay: pat, easing: SQC.pen }, { opacity: '1' });
      end = Math.max(end, pat + 900);
    }
    // Knöpfe ab 0,9 s (erst nach dem Tipp: beim neuen Blatt steht die Tastatur schon, dann bleibt der Zurück-Knopf weg wie bisher)
    queueMicrotask(() => {
      if (!SQ.on) return;
      const d = Math.max(0, 900 - (performance.now() - SQ.t0));
      sqA(
        ent.querySelector('.eact'),
        { opacity: [0, 1] },
        { duration: 280, delay: d, easing: SQC.ease },
        { opacity: '1' }
      );
      if (!typing()) {
        const eb = $('entryBtn');
        sqA(eb, { opacity: [0, 1] }, { duration: 280, delay: d, easing: SQC.ease }, { opacity: '1' });
        sqA(
          eb,
          { transform: ['scale(.86)', 'none'] },
          { duration: 550, delay: d, easing: SQC.sheet },
          { transform: 'none' }
        );
      }
    });
    end = Math.max(end, 1450);
    SQ.t = setTimeout(sqFinish, end + 60);
  } catch (err) {
    console.warn(err);
    sqKill();
  }
}
function sqClear() {
  // alles der Folge entfernen (Kopien, Streifen, festgehaltene Werte)
  for (const x of SQ.an) x.a.cancel();
  SQ.an = [];
  for (const el of document.querySelectorAll('#entry .sqo, #entry > .sqc')) el.remove();
  const ed = document.querySelector('#entry .edate');
  if (ed) ed.classList.remove('sqt');
  const nav = document.querySelector('#entry .enav');
  if (nav) {
    nav.classList.remove('sqk');
    nav.style.removeProperty('--sqs');
  }
  for (const el of SQ.rel) el.style.opacity = '';
  SQ.rel = [];
}
function sqFinish() {
  clearTimeout(SQ.t);
  SQ.on = false;
  sqClear();
}
function sqKill() {
  if (SQ.on || SQ.an.length || document.querySelector('#entry .sqo, #entry > .sqc')) sqFinish();
}
function sqReveal() {
  // Eric tippt oder scrollt: der Rest kommt sofort (0,16 s), frühestens wenn die Fläche gelandet ist
  if (!SQ.on || SQ.shown) return;
  SQ.shown = true;
  const wait = Math.max(0, SQ_LAND - (performance.now() - SQ.t0));
  let end = 0;
  const old = SQ.an;
  SQ.an = [];
  for (const x of old) {
    const p = Object.keys(x.to)[0],
      ct = x.a.effect.getComputedTiming();
    if (x.a.playState === 'finished' || ct.progress === 1) {
      SQ.an.push(x);
      continue;
    }
    const cur = getComputedStyle(x.el, x.pe || null)[p];
    x.a.cancel();
    sqA(x.el, { [p]: [cur, x.to[p]] }, { duration: 160, delay: wait, easing: SQC.ease }, x.to, x.pe);
    end = Math.max(end, wait + 160);
  }
  clearTimeout(SQ.t);
  SQ.t = setTimeout(sqFinish, end + 40);
}
function sqStop() {
  // Schließen mitten in der Folge: jeden Wert an seiner Stelle festhalten, dann übernimmt das Schließen (CSS .closing / .down)
  if (!SQ.on && !SQ.an.length) return;
  clearTimeout(SQ.t);
  SQ.on = false;
  const nav = $('entry').querySelector('.enav');
  for (const x of SQ.an) {
    if (x.pe) {
      const m = getComputedStyle(x.el, x.pe).transform,
        v = m && m !== 'none' ? parseFloat(m.slice(7)) : 1;
      nav.style.setProperty('--sqs', isFinite(v) ? v.toFixed(4) : '1');
      nav.classList.add('sqk');
    } else {
      const o = getComputedStyle(x.el).opacity;
      if (x.el.style.opacity === '') SQ.rel.push(x.el);
      x.el.style.opacity = o;
    }
    x.a.cancel();
  }
  SQ.an = [];
  void $('entry').offsetWidth;
}
function sqRelease() {
  // Karte als Ziel: Behälter (Text, Fotos, Knöpfe, Streifen, Strich) blenden ab ihrem Stand per CSS aus – Streifen und Buchstaben behalten ihren Stand
  for (const el of SQ.rel.slice())
    if (!el.matches('.sqc > i, .sqo span')) {
      el.style.opacity = '';
      SQ.rel.splice(SQ.rel.indexOf(el), 1);
    }
  const nav = document.querySelector('#entry .enav');
  if (nav) nav.classList.remove('sqk');
}
function sqReopen() {
  // mitten im Schließen wieder getippt: Streifen weg, Buchstaben ganz, Inhalt blendet per CSS wieder ein
  for (const el of document.querySelectorAll('#entry > .sqc')) el.remove();
  for (const el of SQ.rel) el.style.opacity = '';
  SQ.rel = [];
  const nav = document.querySelector('#entry .enav');
  if (nav) {
    nav.classList.remove('sqk');
    nav.style.removeProperty('--sqs');
  }
}
for (const t of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'input'])
  $('entry').addEventListener(
    t,
    (ev) => {
      if (SQ.on && !(ev.target.closest && ev.target.closest('button'))) sqReveal();
    },
    { capture: true, passive: true }
  );

/* ---------- actions ---------- */
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'search') {
    deskSearch(!S.dsearch);
  } else if (a === 'qchip') {
    $('dq').value = b.dataset.w;
    S.qKeep = false;
    dqRun();
    $('dq').blur();
  }
  // zweiter Klick schließt; mit Hinweis zum Abschnitt Abgleich scrollen
  else if (a === 'settings') {
    if (back.busy && S.stack[S.stack.length - 1] === 'settings') {
      clearTimeout(back.lt);
      back.busy = false;
      $('settings').classList.remove('leaving');
    } /* Regel 2: mitten im Schließen wieder auf */ else if (S.stack[S.stack.length - 1] === 'settings') back();
    else {
      const r = b.getBoundingClientRect(),
        v = $('settings');
      v.style.setProperty('--ox', Math.round(r.left + r.width / 2) + 'px');
      v.style.setProperty('--oy', Math.round(r.top + r.height / 2) + 'px');
      renderAbout();
      renderTrash();
      go('settings');
      if (Sync.health())
        setTimeout(() => {
          const w = $('syncWarn'),
            st = $('settings');
          if (w && !w.hidden) {
            const sc = w.closest('.sect') || w;
            st.scrollTop = Math.max(
              0,
              st.scrollTop + sc.getBoundingClientRect().top - st.getBoundingClientRect().top - 24
            );
          }
        }, 0);
    }
  } else if (a === 'calendar')
    yrToggle(); // iPhone: Kalendersymbol = Jahresübersicht im Kopf
  else if (a === 'sidemode') setSideMode(b.dataset.mode);
  else if (a === 'ylayout') yearLayout(b.dataset.l);
  else if (a === 'yrtoday') yrToday();
  else if (a === 'yrpick') yrLeave(+b.dataset.m);
  else if (a === 'sidepick') setSideMode('month', +b.dataset.y, +b.dataset.m);
  else if (a === 'sideshift') {
    if (trackBusy) queueShift(shiftSide, +b.dataset.dir);
    else shiftSide(+b.dataset.dir);
  }
  // Heute hebt gemerkte Pfeil-Klicks auf und läuft, sobald die Bahn frei ist (vorher ging der Klick mitten im
  // Blättern verloren, die Kapsel blieb zu)
  else if (a === 'sidetoday') {
    S.shiftQ = null;
    whenFree(sideToday);
  } else if (a === 'thisweek') {
    S.shiftQ = null;
    whenFree(weekToToday);
  } else if (a === 'weekshift') {
    if (trackBusy) queueShift(shiftWeek, +b.dataset.dir);
    else shiftWeek(+b.dataset.dir);
  } else if (a === 'day' && b.closest('#weektrack'))
    hmPick(b.dataset.key); // Startseite iPhone: erst wählen, zweites Tippen öffnet
  else if (a === 'day') {
    // Mac-Kalender: Tag öffnen
    const k = b.dataset.key;
    // Mac: Ring antwortet sofort im Klick – deskFade (deskPick) setzt ihn bzw. lässt ihn in derselben Reihe gleiten
    deskFade(() => openDay(k), (S.byDate.get(k) || [{}])[0].id || 'draft' + k);
  } else if (a === 'setlight') {
    S.light = b.dataset.light;
    try {
      localStorage.setItem('journal.light', S.light);
    } catch (e) {}
    applyLight('hand');
  } else if (a === 'setloc') toggleLocation();
  else if (a === 'impnext') impNext();
  else if (a === 'impdrop') promptDrop().catch(logErr);
  else if (a === 'wset') toggleW(b.dataset.k);
  // auch leere gespeicherte Einträge lassen sich löschen
  else if (a === 'trashcur') {
    if (S.cur && S.cur.id) askDelete(S.cur.id);
    else syncTrash();
  } else if (a === 'ctxopen') {
    const id = S.ctxId;
    hideCtx();
    if (id) {
      S.navList = null;
      openEntryById(id);
    }
  } else if (a === 'ctxdel') {
    const id = S.ctxId;
    hideCtx();
    if (id) askDelete(id);
  } else if (a === 'untrash') {
    const e = S.trash.find((x) => x.id === b.dataset.id);
    if (e)
      restoreEntry(e).then(() => {
        renderTrash();
        renderHome();
        if (typeof renderAbout === 'function') renderAbout();
        toast('Wiederhergestellt');
      });
  } else if (a === 'confirmdel') {
    const id = S.pendingDel;
    closeConfirm();
    if (id) deleteEntry(id);
  } else if (a === 'canceldel') {
    closeConfirm();
    closeRow();
  } else if (a === 'open' && S.openRow) {
    // offene Zeile: Tipp auf „Löschen“ fragt nach, sonst schließt sie sich
    const r = S.openRow.getBoundingClientRect();
    if (S.openRow === b && ev.clientX > r.right - ROW_OPEN) askDelete(b.dataset.id);
    else closeRow();
  } else if (a === 'open') {
    S.navList = S.dsearch && b.closest('#list') && S.deskHits ? S.deskHits : null;
    const id = b.dataset.id;
    if (!isDesktop() && b.matches('#list .row')) {
      if (SF.on) sfEnd();
      if (sfOpen(b, id)) return;
    }
    // Mac: Karte und Ring im Kalender antworten sofort im Klick – deskFade (deskPick): Fläche gleitet, Ring gleitet in derselben Reihe
    deskFade(() => {
      openEntryById(id);
      caretEnd();
    }, id);
  } else if (a === 'today') {
    if (!isDesktop() && b.matches('#list .todaycard') && S.stack[S.stack.length - 1] === 'home') {
      // iPhone: die Karte wird zum neuen Blatt
      const k = keyOf(today());
      saveCur(true);
      S.navList = null;
      if (SF.on) sfEnd();
      if (sfOpen(b, null, draftFor(k))) {
        focusEnd($('eBody'));
        return;
      }
    }
    newEntry();
  } else if (a === 'entryback') {
    if (typing()) {
      document.activeElement.blur();
      saveCur();
      if (isDesktop()) {
        renderHome();
        toast('Gespeichert');
      }
    } else if (!isDesktop() && S.stack[S.stack.length - 1] === 'entry') sfClose();
    else back();
  } else if (a === 'done') {
    if (document.activeElement) document.activeElement.blur();
    if (S.cur && hasContent(S.cur)) haptic();
    saveCur();
    if (isDesktop()) {
      renderHome();
      toast('Gespeichert');
    }
  } else if (a === 'back') back();
  else if (a === 'syncnow') {
    const t = $('syncToken').value.trim();
    if (t) Sync.connect($('syncRepo').value, t);
    else Sync.run(true);
  } /* neuer Schlüssel im Feld = verbinden, sonst abgleichen */ else if (a === 'backup') exportBackup();
  else if (a === 'exportmd') exportMarkdown();
  else if (a === 'errcopy') copyErrLog();
  else if (a === 'errclear') {
    localStorage.removeItem('journal.errlog');
    renderErrLog();
    toast('Fehlerprotokoll geleert');
  } else if (a === 'syncretry') Sync.run(true);
  else if (a === 'keyreplace') {
    const t = $('syncToken');
    t.scrollIntoView({ block: 'center' });
    t.focus({ preventScroll: true });
  } else if (a === 'copytext') copyEntryText();
  else if (a === 'clearq') {
    $('dq').value = '';
    dqRun();
    $('dq').focus({ preventScroll: true });
  } else if (a === 'pickfile') {
    const f = $(b.dataset.arg);
    if (f) f.click();
  }
});
function deskSearch(open) {
  // Mac und iPhone: das Suchfeld wächst aus der Lupe, der Kopf (Monat/Woche/Jahr) bleibt sichtbar und leuchtet
  S.dsearch = open;
  $('home').classList.toggle('searching', open);
  $('dq').tabIndex = open ? 0 : -1;
  clearTimeout(S.dqT);
  $('searchBtn').setAttribute('aria-label', open ? 'Suche schließen' : 'Suchen');
  if (S.updateHomeTitleSoft) S.updateHomeTitleSoft();
  if (open) {
    if (isDesktop()) {
      $('list').scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => $('dq').focus({ preventScroll: true }), 80);
    }
    // iPhone: Fokus im Tipp (Tastatur), Monat klappt auf, Vorschläge erscheinen
    else {
      $('dq').focus({ preventScroll: true });
      if (!S.yr) $('home').scrollTo({ top: 0, behavior: 'smooth' });
      renderHome();
    }
  } else {
    const had = !!$('dq').value.trim();
    $('dq').value = '';
    if (S.navList && S.navList === S.deskHits) S.navList = null;
    S.deskHits = null;
    $('dq').blur();
    renderHome();
    // Treffer → ganze Liste: weich statt in einem Bild (nur Deckkraft)
    if (had && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('list').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
  }
}
// Tastatur offen: der Monat klappt zur Woche ein, die Treffer bekommen Platz
function dqRun() {
  clearTimeout(S.dqT);
  S.qKeep = true;
  renderHome();
  if (isDesktop()) $('list').scrollTop = 0;
  else if (S.dsearch && $('dq').value.trim() && document.activeElement === $('dq') && S.foldMonth) S.foldMonth();
}
// entprellt: das Licht fängt nicht bei jedem Tastendruck neu an
$('dq').addEventListener('input', () => {
  clearTimeout(S.dqT);
  if (!$('dq').value.trim()) dqRun();
  else S.dqT = setTimeout(dqRun, 160);
});
$('dq').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    deskSearch(false);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    $('dq').blur();
  }
});
/* Löschen (iPhone: Zeile nach links wischen) */
const ROW_OPEN = 96;
function setRow(row, x, snap) {
  if (S.openRow && S.openRow !== row) closeRow();
  row.classList.toggle('snap', !!snap);
  row.style.setProperty('--sx', x + 'px');
  row.classList.toggle('is-open', x < 0);
  S.openRow = x < 0 ? row : null;
}
/* Pfeile schnell hintereinander: Klicks während einer Bewegung gingen verloren (trackBusy). Jetzt werden bis zu
   drei gemerkt und nacheinander
   abgespielt, sobald die Bahn frei ist; ein Klick in die Gegenrichtung hebt gemerkte auf. */
function queueShift(fn, dir) {
  const q = S.shiftQ;
  if (q && q.fn === fn && q.dir === dir) q.n = Math.min(3, q.n + 1);
  else if (q && q.fn === fn) {
    S.shiftQ = null;
    return;
  } else S.shiftQ = { fn, dir, n: 1 };
  clearTimeout(queueShift.t);
  queueShift.t = setTimeout(drainShift, 40);
}
function whenFree(fn) {
  clearTimeout(whenFree.t);
  if (!trackBusy) {
    fn();
    return;
  }
  whenFree.t = setTimeout(() => whenFree(fn), 30);
}
function drainShift() {
  const q = S.shiftQ;
  if (!q) return;
  if (trackBusy) {
    queueShift.t = setTimeout(drainShift, 30);
    return;
  }
  if (--q.n <= 0) S.shiftQ = null;
  q.fn(q.dir);
  if (S.shiftQ) queueShift.t = setTimeout(drainShift, 30);
}
function closeRow() {
  const r = S.openRow;
  if (!r) return;
  S.openRow = null;
  r.classList.add('snap');
  r.style.setProperty('--sx', '0px');
  setTimeout(() => r.classList.remove('is-open'), 570);
}
function askDelete(id) {
  const e = S.entries.find((x) => x.id === id);
  if (!e) return;
  S.pendingDel = id;
  const d = parseKey(e.date);
  $('cText').textContent =
    '„' +
    titleOf(e) +
    '“ vom ' +
    d.getDate() +
    '. ' +
    MONTHS[d.getMonth()] +
    ' ' +
    d.getFullYear() +
    ' kommt in den Papierkorb und bleibt dort 30 Tage, bevor er auf allen Geräten endgültig verschwindet.';
  const c = $('confirm'),
    a = document.activeElement;
  c.hidden = false;
  void c.offsetWidth;
  c.classList.add('show');
  // zugang-12: Auslöser merken (aus einem Menü heraus: die Karte), danach kehrt der Fokus dorthin zurück
  if (!c.contains(a))
    S.confirmFrom =
      a && a !== document.body && !a.closest('#ctxmenu, .lp-menu, .lp-pv')
        ? a
        : document.querySelector('#list .row[data-id="' + CSS.escape(id) + '"]');
  setTimeout(() => c.querySelector('[data-act="canceldel"].btn').focus({ preventScroll: true }), 60);
}
function closeConfirm() {
  const c = $('confirm'),
    from = S.confirmFrom,
    had = c.contains(document.activeElement);
  S.confirmFrom = null;
  c.classList.remove('show');
  S.pendingDel = null;
  setTimeout(() => {
    if (!c.classList.contains('show')) c.hidden = true;
  }, 570);
  if (had) {
    document.activeElement.blur();
    focusBack(from);
  }
}
async function deleteEntry(id) {
  const e = S.entries.find((x) => x.id === id);
  if (!e) return;
  haptic();
  const nb = S.cur === e ? adjacentOf(-1) || adjacentOf(1) : null;
  let closedSheet = false;
  if (S.cur === e && !isDesktop() && S.stack[S.stack.length - 1] === 'entry') {
    // iPhone: erst zurück dorthin, wo man war (Liste bleibt an ihrer Stelle), dann faltet sich die Karte dort zusammen
    if (document.activeElement) document.activeElement.blur();
    clearTimeout(saveTimer);
    e._savedSig = sigOf(e);
    S.cur = null;
    closedSheet = true;
    sfReset();
    S.stack.pop();
    applyStack();
    if (S.homeDirty) renderHome();
    if (e && e.date) setTimeout(() => hmFollow(e.date), 380);
    await new Promise((r) => setTimeout(r, 570));
  }
  const rows = [...document.querySelectorAll('.row[data-id="' + CSS.escape(id) + '"]')];
  for (const r of rows) {
    r.style.overflow = 'hidden';
    r.animate(
      [
        { height: r.offsetHeight + 'px', opacity: 1 },
        { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px' }
      ],
      { duration: 280, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }
    );
  }
  S.openRow = null;
  await new Promise((r) => setTimeout(r, rows.length ? 360 : 0));
  await trashEntry(e);
  if (S.cur === e) {
    // offener Eintrag: iPhone zurück zur Liste, Mac zum Nachbarn
    if (isDesktop()) {
      S.cur = null;
      openEntry(nb || draftFor(keyOf(today())));
    } else {
      S.cur = null;
      if (!closedSheet && S.stack[S.stack.length - 1] === 'entry') back();
    }
  }
  if (S.navList) S.navList = S.navList.filter((x) => x !== e);
  renderHome();
  toast('Gelöscht · ', { act: 'Rückgängig', ms: 5000, fn: () => undoDelete(e) });
}
async function undoDelete(e) {
  // 5 s nach dem Löschen: zurück an seinen Platz, Karte faltet sich wieder auf
  if (!S.trash.includes(e)) return;
  await restoreEntry(e);
  haptic();
  renderHome();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t3 = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t3')) * 1000 || 550;
  for (const r of document.querySelectorAll('.row[data-id="' + CSS.escape(e.id) + '"]'))
    r.animate(
      [
        { opacity: 0, transform: 'translate3d(0,-8px,0) scale(.96)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: t3, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
    );
}
try {
  S.light = localStorage.getItem('journal.light') || 'auto';
} catch (e) {
  S.light = 'auto';
}
const LIGHTS = ['auto', 'tag', 'nacht'];
if (!LIGHTS.includes(S.light)) {
  S.light = 'auto';
  try {
    localStorage.setItem('journal.light', 'auto');
  } catch (e) {}
} /* licht-9: Dämmerung/Abend/Spät (und alt „Hell“) gibt es nicht mehr → Automatisch */
/* licht-9 · Licht anwenden: Zustand und Farben aus dem Kopf-Skript (lightFor/lightVars/lightPaint). Jede Minute
   ein kleiner Schritt ohne Übergang
   (unsichtbar, kostet nichts); nur eine Wahl von Hand gleitet 2,4 s (html.lt). Genau zwei Momente am Tag sind
   kein Schritt: Einbruch der Nacht (s+90)
   und ihr Ende (r−60) – läuft die App sichtbar, blendet dann der ganze Bildschirm 3,6 s über (View Transitions; Rückfall: html.ltn). */
const LS = { key: '', night: null, t: 0, wait: 0, fx: false };
function applyLight(how) {
  // how: 'hand' (Wahl in den Einstellungen) · 'tick' (Minute) · sonst Start/Rückkehr (ohne Effekt)
  // ein noch ausstehender Minutenschritt ist überholt
  if (LS.idle) {
    cancelIdleCallback(LS.idle);
    LS.idle = 0;
  }
  const html = document.documentElement,
    Lv = window.lightVars(window.lightFor(S.light, new Date()));
  document
    .querySelectorAll('[data-act=setlight]')
    .forEach((x) => x.setAttribute('aria-checked', x.dataset.light === S.light));
  const lb = $('locBtn');
  if (lb) {
    const own = window.sunPlace().own;
    lb.setAttribute('aria-checked', !!own);
  }
  if (LS.pend && how !== 'hand') return; // ein Einbruch der Nacht wartet schon bzw. läuft: nichts dazwischen
  // im Hintergrund nichts rechnen lassen; beim Zurückkehren ohne Effekt nachgezogen
  if (document.hidden && how !== 'hand') return;
  const key = JSON.stringify(Lv.v) + Lv.night;
  if (key === LS.key) {
    if (LS.night === null) LS.night = Lv.night;
    return;
  }
  const flip = LS.night !== null && LS.night !== Lv.night && how === 'tick';
  if (how === 'hand') {
    clearTimeout(LS.t);
    clearTimeout(LS.w);
    LS.wait = 0;
    if (!LS.fx) LS.pend = false;
    html.classList.add('lt');
    void getComputedStyle(html).getPropertyValue('--head'); // Übergänge erst an, dann neue Werte
    lightCommit(Lv, true, true);
    LS.t = setTimeout(() => html.classList.remove('lt'), 2500);
    return;
  }
  if (flip && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    LS.pend = true;
    nightFall();
    return;
  }
  // Minutenschritt: die eine Neuberechnung der Farben (alle Knoten) in einer ruhigen Lücke, nie mitten in einer Bewegung
  if (how === 'tick' && !flip && window.requestIdleCallback) {
    LS.idle = requestIdleCallback(
      () => {
        LS.idle = 0;
        if (!LS.pend) lightCommit(Lv);
      },
      { timeout: 3000 }
    );
    return;
  }
  lightCommit(Lv);
}
function lightCommit(Lv, theme = true, smooth = false) {
  window.lightPaint(Lv, smooth);
  LS.key = JSON.stringify(Lv.v) + Lv.night;
  LS.night = Lv.night;
  if (theme) setTheme();
}
function lightBusy() {
  // läuft gerade ein anderer Übergang (Blatt, Eröffnung, Welle, Jahr …)? Endlose (Schreibmarke) und Mini-Übergänge der Leiste zählen nicht
  if (document.documentElement.classList.contains('intro-on') || LS.fx) return true;
  return document.getAnimations().some((a) => {
    if (a.playState !== 'running' || !a.effect) return false;
    const t = a.effect.getComputedTiming();
    if (!isFinite(t.endTime)) return false;
    const el = a.effect.target;
    return !(el && el.closest && el.closest('.ecaret, .rail, .scrub'));
  });
}
function nightFall() {
  // Einbruch der Nacht bzw. ihr Ende: Überblenden 3,6 s, überall gleich (auch im Vollbild beim Schreiben)
  if (lightBusy() && LS.wait < 40) {
    LS.wait++;
    clearTimeout(LS.w);
    LS.w = setTimeout(nightFall, 250);
    return;
  }
  LS.wait = 0;
  const html = document.documentElement,
    now = () => window.lightVars(window.lightFor(S.light, new Date()));
  if (document.hidden) {
    LS.pend = false;
    lightCommit(now());
    return;
  }
  const Lv = now();
  if (Lv.night === LS.night) {
    LS.pend = false;
    lightCommit(Lv);
    return;
  }
  LS.fx = true;
  clearTimeout(LS.th);
  LS.th = setTimeout(setTheme, 1800); // theme-color wechselt zur Mitte
  const done = () => {
    LS.fx = false;
    LS.pend = false;
  };
  if (document.startViewTransition) {
    try {
      const vt = document.startViewTransition(() => lightCommit(Lv, false));
      vt.finished.then(done, done);
      return;
    } catch (e) {}
  }
  html.classList.add('ltn');
  void getComputedStyle(html).getPropertyValue('--head');
  lightCommit(Lv, false, true);
  setTimeout(() => {
    html.classList.remove('ltn');
    done();
  }, 3700);
}
/* „Genauer nach meinem Standort“: einmal fragen, auf eine Nachkommastelle runden, nur lokal speichern; nochmal
   tippen = vergessen. Sonst fragt die App nirgends nach dem Standort. */
$('syncToken').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.value.trim()) {
    e.preventDefault();
    e.target.blur();
    Sync.connect($('syncRepo').value, e.target.value.trim());
  }
});
function toggleLocation() {
  if (window.sunPlace().own) {
    try {
      localStorage.removeItem('journal.loc');
    } catch (e) {}
    applyLight();
    return;
  }
  if (!navigator.geolocation) {
    toast('Standort ist hier nicht verfügbar.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (p) => {
      const r = (x) => Math.round(x * 10) / 10;
      try {
        localStorage.setItem('journal.loc', JSON.stringify({ lat: r(p.coords.latitude), lon: r(p.coords.longitude) }));
      } catch (e) {}
      applyLight();
    },
    () => toast('Ohne Standort rechnet die App mit deiner Zeitzone.'),
    { maximumAge: 864e5, timeout: 15000, enableHighAccuracy: false }
  );
}
/* Farbe der Titelleiste (Mac: Safari-Web-App) bzw. Statusleiste (iPhone): am Mac im Papierton, damit Leiste und App eine Fläche sind;
   beim Schreiben in der Mitte dunkel wie der Hintergrund; am iPhone im Ton des dunklen Kopfs */
function setTheme() {
  // licht-9: aus dem berechneten Zustand – iPhone = Kopf-Ton, Mac = Fläche (--ground), Vollbild = Grund im Vollbild
  const tc = document.querySelector('meta[name="theme-color"]');
  if (!tc) return;
  const st = document.documentElement.style,
    v = (n, d) => st.getPropertyValue(n).trim() || d;
  let c = v('--head', '#24211d');
  if (isDesktop()) c = $('app').classList.contains('a4') ? v('--a4bg', '#1a1613') : v('--ground', '#e6dece');
  if (tc.content !== c) tc.content = c;
}
window.addEventListener('resize', () => setTheme());
applyLight();
setInterval(() => applyLight('tick'), 60 * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) applyLight();
});
markW();
loadImp();
function hideCtx() {
  const c = $('ctxmenu'),
    id = S.ctxId;
  c.classList.remove('show');
  S.ctxId = null;
  setTimeout(() => {
    if (!c.classList.contains('show')) c.hidden = true;
  }, 300);
  // zugang-12: Fokus zurück auf die Karte
  if (id && c.contains(document.activeElement))
    focusBack(document.querySelector('#list .row[data-id="' + CSS.escape(id) + '"]'));
}
document.addEventListener('contextmenu', (e) => {
  // Mac: Rechtsklick auf einen Eintrag
  const row = e.target.closest && e.target.closest('#list .row:not(.todaycard)');
  if (!row || !isDesktop()) return;
  e.preventDefault();
  S.ctxId = row.dataset.id;
  const c = $('ctxmenu');
  c.hidden = false;
  const x = Math.min(e.clientX, innerWidth - c.offsetWidth - 8),
    y = Math.min(e.clientY, innerHeight - c.offsetHeight - 8);
  c.style.left = x + 'px';
  c.style.top = y + 'px';
  void c.offsetWidth;
  c.classList.add('show');
  c.querySelector('button').focus({ preventScroll: true });
});
document.addEventListener(
  'pointerdown',
  (e) => {
    if (S.ctxId && !e.target.closest('#ctxmenu')) hideCtx();
  },
  true
);
document.addEventListener(
  'keydown',
  (e) => {
    if (!S.ctxId) return;
    const c = $('ctxmenu');
    if (e.key === 'Escape') {
      e.stopPropagation();
      hideCtx();
      return;
    }
    if (trapTab(c, e)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      // zugang-12: im Menü mit Pfeilen
      const bs = [...c.querySelectorAll('button')],
        i = bs.indexOf(document.activeElement);
      e.preventDefault();
      e.stopPropagation();
      bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus();
    }
  },
  true
);
$('list').addEventListener(
  'scroll',
  () => {
    if (S.ctxId) hideCtx();
  },
  { passive: true }
);
