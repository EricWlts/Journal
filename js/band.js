// Ein Band: unter dem offenen Eintrag laufen die älteren Tage weiter; dazu der Schluss (Haken im Kalender)
'use strict';
/* band-18 (22.12.2026, Erics Wahl „Ein Band“, Zahl „läuft mit“). Der offene Eintrag (#entryInner) bleibt das einzige Schreibfeld. Darunter hängt #band:
   je Tag ein <article class="entry bday"> mit denselben Klassen wie das Blatt, nur zum Lesen. Jeder Tag trägt sein eigenes Datum, das per
   position:sticky nur innerhalb seines Tages haftet – der nächste schiebt es weg. Reines Scrollen, kein Skript je Bild: ein
   IntersectionObserver meldet, wenn ein anderer Tag oben steht (BD.on), Kalender und Karte (Mac) ziehen erst nach, wenn das Scrollen ruht.
   Tipp auf einen Tag macht ihn an Ort und Stelle zum offenen Eintrag. Beim Schreiben ist das Band weg. */
const BD = { on: null, days: [], rest: [], io: null, more: null, t: 0, calm: 0, fade: 0, marked: null };
const BAND_LINE = 140; // px unter der Blattkante: Tage, deren Oberkante darüber liegt, gelten als gelesen
const sheetTop = () => S.stack[S.stack.length - 1] === 'entry';
// der Tag, der gerade gelesen wird – sonst der offene Eintrag
const bandSeen = () => (BD.on && sheetTop() && !BD.on.deleted && S.entries.includes(BD.on) ? BD.on : S.cur);
const bandEl = () => $('band');

function bandDrop() {
  clearTimeout(BD.t);
  clearTimeout(BD.calm);
  if (BD.io) BD.io.disconnect();
  if (BD.more) BD.more.disconnect();
  BD.io = BD.more = BD.on = BD.marked = null;
  BD.days = [];
  BD.rest = [];
  if (!$('entry').classList.contains('banded')) return;
  bandEl().textContent = '';
  $('entry').classList.remove('banded', 'bandin');
  $('entryInner').classList.remove('far');
}
// kurz nach dem Öffnen, wenn nichts mehr läuft
function bandSoon(ms) {
  clearTimeout(BD.t);
  BD.t = setTimeout(() => {
    const e = S.cur;
    if (!e || !e.id || !hasContent(e) || !sheetTop() || $('entry').classList.contains('wrote')) return;
    if (SF.on || SQ.on || SW.timer || $('entry').classList.contains('fx')) bandSoon(200);
    else bandBuild();
  }, ms);
}
function bandDay(e) {
  const c = new Date(e.created),
    d = parseKey(e.date),
    p = promptOf(e),
    day = d.getDate() + '. ' + MONTHS[d.getMonth()],
    ti = pad(c.getHours()) + ':' + pad(c.getMinutes()),
    a = document.createElement('article');
  a.className = 'entry bday far';
  a._e = e;
  a._sig = sigOf(e) + (p ? promptKey(p) : '');
  a.setAttribute('aria-label', 'Eintrag vom ' + day);
  a.innerHTML =
    '<div class="enav"><div class="edate"><span class="wd">' +
    WDLONG[d.getDay()] +
    '</span><span class="dn" aria-hidden="true">' +
    (isDesktop()
      ? [...String(d.getDate())].map((x) => '<span class="dg"><b>' + x + '</b></span>').join('')
      : d.getDate()) +
    '</span><span class="dt">' +
    day +
    ' ' +
    d.getFullYear() +
    '</span><span class="dtm" aria-hidden="true">' +
    MONTHS[d.getMonth()] +
    (isDesktop() ? '\n' : ' ') +
    d.getFullYear() +
    ' · ' +
    ti +
    '</span><button class="bopen" aria-label="Eintrag vom ' +
    day +
    ' öffnen"></button></div></div>' +
    (p
      ? '<div class="eimp wr still"><div class="ibox"><p class="iq">' +
        askWords(p.text) +
        '</p></div><div class="isrc"><i class="idash" aria-hidden="true"></i><span class="bsrc">' +
        esc(askName(p)) +
        '</span></div></div>'
      : '') +
    '<div class="ebody" lang="de"></div><div class="ephotos"></div>';
  fillBody(a.querySelector('.ebody'), fullOf(e));
  bandPhotos(a, e);
  return a;
}
async function bandPhotos(a, e) {
  const ph = a.querySelector('.ephotos');
  for (const pid of e.photos || []) {
    const url = photoURLs.get(pid) || (await photoURL(pid).catch(() => null));
    if (!url) continue;
    if (!a.isConnected && BD.days.length && !BD.days.includes(a)) return;
    ph.appendChild(photoImg(url));
  }
}
function bandMore(n) {
  const b = bandEl(),
    tail = b.lastChild;
  for (const e of BD.rest.splice(0, n)) {
    const a = bandDay(e);
    BD.days.push(a);
    b.insertBefore(a, tail);
    BD.io.observe(a);
  }
  // ganz unten: so viel Luft, dass auch der letzte Tag oben ankommt
  if (!BD.rest.length) {
    BD.more.disconnect();
    const l = BD.days[BD.days.length - 1];
    tail.style.height = Math.max(120, $('entry').clientHeight - (l === $('entryInner') ? 0 : l.offsetHeight)) + 'px';
  }
}
// meldet, welcher Tag oben steht (die Linie hängt an der Höhe des Blatts – nach einer Größenänderung neu)
function bandWatch() {
  const v = $('entry'),
    seen = new Set();
  if (BD.io) BD.io.disconnect();
  BD.io = new IntersectionObserver(
    (R) => {
      for (const r of R) seen[r.isIntersecting ? 'add' : 'delete'](r.target);
      let k = BD.days.length - 1;
      while (k > 0 && !seen.has(BD.days[k])) k--;
      bandSet(k);
    },
    { root: v, rootMargin: '0px 0px -' + Math.max(0, v.clientHeight - BAND_LINE) + 'px 0px' }
  );
  BD.days.forEach((d) => BD.io.observe(d));
}
window.addEventListener('resize', () => {
  clearTimeout(bandWatch.t);
  bandWatch.t = setTimeout(() => {
    if (!$('entry').classList.contains('banded')) return;
    if (BD.desk === isDesktop()) return bandWatch();
    // iPhone- und Mac-Aufbau sind verschieden (Tablet gedreht, Fenster sehr schmal): neu bauen
    bandDrop();
    bandBuild(true);
  }, 200);
});
function bandBuild(now) {
  const v = $('entry'),
    e = S.cur,
    L = S.navList && S.navList.includes(e) ? S.navList : S.entries,
    i = L.indexOf(e);
  if (v.classList.contains('banded') || i < 0) return;
  BD.rest = L.slice(i + 1).filter((x) => hasContent(x) && !x.deleted);
  if (!BD.rest.length) return;
  BD.days = [$('entryInner')];
  BD.desk = isDesktop();
  bandWatch();
  BD.more = new IntersectionObserver((R) => R[R.length - 1].isIntersecting && bandMore(4), {
    root: v,
    rootMargin: '0px 0px 150% 0px'
  });
  const tail = document.createElement('div');
  tail.className = 'btail';
  bandEl().appendChild(tail);
  v.classList.add('banded');
  bandMore(3);
  if (BD.rest.length) BD.more.observe(tail);
  // sanft dazu – oder sofort, wenn das Band schon zu sehen war
  if (!now) void v.offsetWidth;
  v.classList.toggle('bandnow', !!now);
  v.classList.add('bandin');
}
function bandSet(k) {
  const a = BD.days[k],
    e = k ? a._e : null;
  if (BD.on === e) return;
  BD.on = e;
  BD.days.forEach((x, i) => x.classList.toggle('far', i !== k));
  if (!isDesktop()) return;
  // Kalender und Karten erst, wenn das Band steht: alle 90 ms nachsehen, ob es sich noch bewegt
  const v = $('entry');
  let y = -1;
  const still = () => {
    if (v.scrollTop !== y) {
      y = v.scrollTop;
      BD.calm = setTimeout(still, 90);
    } else bandMark();
  };
  clearTimeout(BD.calm);
  BD.calm = setTimeout(still, 90);
}
// Mac: Ring im Kalender und dunkle Karte gleiten zum gelesenen Tag
function bandMark() {
  const e = bandSeen();
  if (!e || !isDesktop() || !sheetTop() || trackBusy || (BD.marked || S.cur) === e) return;
  const from = BD.marked || S.cur;
  BD.marked = e;
  deskPick(e, 0, !matchMedia('(prefers-reduced-motion: reduce)').matches)();
  scrollListTo(e.id, true);
  sideFollow(e, dirOf(from, e));
}
/* Tipp auf einen Tag im Band: er wird zum offenen Eintrag, ohne dass etwas springt. Steht er noch tiefer im Blatt, rückt er mit allem an seinen
   Platz, als würde das Band dorthin gescrollt: was darüber stand, wandert als Kopie im selben Zug hinaus. */
function bandOpen(a, x, y) {
  const e = a._e,
    v = $('entry'),
    vt = v.getBoundingClientRect().top,
    was = a.querySelector('.ebody').getBoundingClientRect().top,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!S.entries.includes(e)) return;
  // sichtbare Tage darüber (nur nötig, wenn sich etwas bewegt)
  const gh = calm
    ? []
    : BD.days
        .slice(0, BD.days.indexOf(a))
        .filter((b) => b.getBoundingClientRect().bottom > vt)
        .map((b) => {
          const c = b.cloneNode(true);
          c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
          c.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
          c.querySelectorAll('.eact,.ecaret').forEach((n) => n.remove());
          c.removeAttribute('id');
          c.classList.add('bghost');
          c.setAttribute('aria-hidden', 'true');
          c.inert = true;
          c.style.top = b.getBoundingClientRect().top - vt + 'px';
          c.style.height = b.offsetHeight + 'px';
          return c;
        });
  const nav = S.navList;
  saveCur(true);
  openEntry(e);
  S.navList = nav;
  bandBuild(true);
  S.holdTop(-1);
  const at = was - $('eBody').getBoundingClientRect().top;
  v.scrollTop = Math.max(0, -at);
  if (at > 0 && !calm) {
    const o = { duration: 550, easing: cssVar('--sheet') },
      m = $('sheetMove').animate([{ transform: 'translateY(' + at + 'px)' }, { transform: 'none' }], o);
    m.onfinish = () => m.cancel();
    for (const c of gh) {
      v.appendChild(c);
      c.animate([{ transform: 'none' }, { transform: 'translateY(' + -at + 'px)' }], {
        ...o,
        fill: 'forwards'
      }).onfinish = () => c.remove();
    }
  }
  if (isDesktop()) {
    // Mac: Schreibmarke dorthin, wo geklickt wurde
    const b = $('eBody'),
      r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
    b.focus({ preventScroll: true });
    if (r && b.contains(r.startContainer)) {
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    } else caretEnd();
  } else $('eBody').blur();
}
bandEl().addEventListener('click', (ev) => {
  const a = ev.target.closest('.bday');
  if (!a || SF.on || !sheetTop()) return;
  const s = getSelection();
  // Text markiert: nicht öffnen
  if (s && !s.isCollapsed && bandEl().contains(s.anchorNode)) return;
  bandOpen(a, ev.clientX, ev.clientY);
});
/* Mac: Karte oder Kalendertag angeklickt, während weiter unten im Band gelesen wird – das ganze Blatt blendet kurz über (das Zählwerk läge
   außerhalb des Bilds) */
function bandAway(open, next) {
  const v = $('entry'),
    mv = $('sheetMove'),
    from = bandSeen();
  if (!isDesktop() || !v.classList.contains('banded') || v.scrollTop < 60) return false;
  swDrop();
  clearTimeout(BD.fade);
  clearTimeout(BD.calm);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  deskPick(next, dirOf(from, next), true)();
  const o = +getComputedStyle(mv).opacity;
  mv.getAnimations().forEach((a) => a.cancel());
  const out = mv.animate([{ opacity: o }, { opacity: 0 }], { duration: SWO, easing: 'ease-in', fill: 'forwards' });
  BD.fade = setTimeout(() => {
    if (next === S.cur) {
      BD.on = BD.marked = null;
      S.holdTop();
      v.scrollTop = 0;
      caretEnd();
    } else open();
    out.cancel();
    const a = mv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SWI, easing: cssVar('--ease') });
    a.onfinish = () => a.cancel();
  }, SWO);
  return true;
}
// Abgleich oder Löschen hat Einträge geändert: Tage im Band nachziehen, ohne dass das Gelesene rückt
function bandSync() {
  const v = $('entry');
  if (!v.classList.contains('banded')) return;
  BD.rest = BD.rest.filter((e) => S.entries.includes(e) && hasContent(e));
  for (const a of BD.days.slice(1)) {
    const e = a._e,
      live = S.entries.includes(e) && !e.deleted && hasContent(e),
      p = promptOf(e);
    if (live && a._sig === sigOf(e) + (p ? promptKey(p) : '')) continue;
    const above = a.getBoundingClientRect().bottom < v.getBoundingClientRect().top + BAND_LINE,
      h = v.scrollHeight,
      y = v.scrollTop;
    BD.io.unobserve(a);
    if (live) {
      const n = bandDay(e);
      n.classList.toggle('far', a.classList.contains('far'));
      BD.days[BD.days.indexOf(a)] = n;
      a.replaceWith(n);
      BD.io.observe(n);
    } else {
      BD.days.splice(BD.days.indexOf(a), 1);
      a.remove();
      if (BD.on === e) BD.on = null;
    }
    if (above) v.scrollTop = y + v.scrollHeight - h;
  }
}
// Schreiben beginnt: das Band tritt zurück, danach ist wieder freies Papier unter dem Text
function wroteNow() {
  const v = $('entry');
  v.classList.remove('mv');
  if (v.classList.contains('wrote')) return;
  v.classList.add('wrote');
  clearTimeout(BD.t);
  if (v.classList.contains('banded')) BD.t = setTimeout(bandDrop, 300);
}
// Mac: beim Schreiben ist nur Papier da; bewegt sich die Maus, kommt der Haken
$('entry').addEventListener('pointermove', (ev) => ev.pointerType === 'mouse' && $('entry').classList.add('mv'), {
  passive: true
});

/* Der Schluss (Erics Wahl: Haken oben rechts, der Punkt wandert nicht): derselbe Haken erscheint im Kalender auf dem Tag, steht einen Augenblick
   und zieht sich an Ort und Stelle zum Eintragspunkt zusammen. Nur transform/opacity. Werte aus dem Prototyp „Abgehakt“. */
const TICK = { t: 0, el: null, cell: null };
function tickEnd() {
  clearTimeout(TICK.t);
  if (TICK.el) TICK.el.remove();
  if (TICK.cell) TICK.cell.classList.remove('tk');
  TICK.el = TICK.cell = null;
}
function tickDay(k, wait) {
  tickEnd();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const find = () => {
    const tr = $(isDesktop() ? 'sctrack' : 'weektrack'),
      p = tr && tr.children[1],
      c = p && p.querySelector('.is-entry[data-key="' + k + '"]'),
      r = c && c.querySelector('.dot') && c.getBoundingClientRect();
    return r && r.width && r.bottom > 0 && r.top < innerHeight ? c : null;
  };
  // der Punkt wartet, bis der Haken da war
  const hold = find();
  if (hold) (TICK.cell = hold).classList.add('tk');
  TICK.t = setTimeout(() => {
    const c = find();
    if (TICK.cell && TICK.cell !== c) TICK.cell.classList.remove('tk');
    if (!c) return tickEnd();
    (TICK.cell = c).classList.add('tk');
    const dot = c.querySelector('.dot'),
      s = document.createElement('span');
    s.className = 'tickd';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<i></i>' + $('doneBtn').querySelector('svg').outerHTML;
    dot.appendChild(s);
    TICK.el = s;
    // Bezugspunkt so, dass der verkleinerte Kreis genau auf dem Eintragspunkt endet
    const H = dot.offsetHeight,
      cs = getComputedStyle(dot, '::after'),
      w = parseFloat(cs.width) || 3.5,
      q = w / 36,
      y = H - (parseFloat(cs.bottom) || H * 0.17) - w / 2 - (H / 2 - 18),
      [i, v] = s.children;
    i.style.transformOrigin = '50% ' + (y - 18 * q) / (1 - q) + 'px';
    const E = cssVar('--ease'),
      go = 860;
    i.animate(
      [
        { opacity: 0, transform: 'scale(.82)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 280, easing: E, fill: 'both' }
    );
    v.animate(
      [
        { opacity: 0, transform: 'scale(.7)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 300, delay: 70, easing: E, fill: 'both' }
    );
    v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: go, easing: 'ease-in', fill: 'forwards' });
    i.animate(
      [
        { transform: 'none', opacity: 1 },
        { opacity: 1, offset: 0.8 },
        { transform: 'scale(' + q + ')', opacity: 0.75 }
      ],
      { duration: 620, delay: go + 60, easing: 'cubic-bezier(.5,0,.1,1)', fill: 'forwards' }
    );
    TICK.t = setTimeout(tickEnd, go + 700);
  }, wait);
}
// Haken oben rechts: fertig geschrieben
function entryDone() {
  const e = S.cur,
    v = $('entry'),
    full = hasContent(e),
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (SF.closing) return;
  if (document.activeElement) document.activeElement.blur();
  if (full) haptic();
  const mark = full && S.typed && S.typed.e === e && e.date === keyOf(today());
  if (isDesktop()) {
    const wide = $('app').classList.contains('a4');
    if (S.pageOff) S.pageOff();
    saveCur();
    renderHome();
    v.classList.remove('wrote', 'mv');
    if (!full) return;
    if (!calm)
      $('entryInner').animate([{ opacity: 1 }, { opacity: 0.6, offset: 0.3 }, { opacity: 1 }], {
        duration: 1500,
        easing: cssVar('--ease')
      });
    if (mark) tickDay(e.date, wide ? 1100 : 240);
    bandSoon(mark ? 1900 : 700);
    return;
  }
  if (!full) return saveCur();
  // iPhone: der Knopf antwortet, dann geht das Blatt zurück zur Karte
  const press = $('doneBtn').firstElementChild;
  if (!calm)
    press.animate([{ transform: 'none' }, { transform: 'scale(.88)', offset: 0.35 }, { transform: 'none' }], {
      duration: 280,
      easing: cssVar('--ease')
    });
  clearTimeout(entryDone.t);
  entryDone.t = setTimeout(
    () => {
      if (!sheetTop() || S.cur !== e || SF.closing) return;
      sfClose();
      if (mark) tickDay(e.date, 480);
    },
    calm ? 0 : 130
  );
}
