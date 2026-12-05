// Eintrag: Blatt „Schlicht“, Tagesimpuls, Meta, Haptik
'use strict';
/* ---------- rendering: entry ---------- */
const photoURLs = new Map();
async function renderEntry(dir) {
  const e = S.cur;
  const c = new Date(e.created),
    d = e.date ? parseKey(e.date) : c; // Tag nach `date` (4-Uhr-Grenze), Uhrzeit echt
  // eine laufende Öffnen-Folge (bewegung-4) gehört zum vorigen Inhalt
  if (!isDesktop() && typeof sqKill === 'function') sqKill();
  $('eWd').textContent = WDLONG[d.getDay()];
  $('eDt').textContent = d.getDate() + '. ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  // zugang-12: VoiceOver nennt das Blatt beim Namen
  $('eBody').setAttribute('aria-label', 'Eintrag vom ' + d.getDate() + '. ' + MONTHS[d.getMonth()]);
  // Mac: Randspalte – Tageszahl in Fächern (Zählwerk), Monat/Jahr/Uhrzeit einzeln (bewusst zwei Zeilen)
  if (isDesktop()) {
    dnSet(String(d.getDate()));
    dtmSet(MONTHS[d.getMonth()], String(d.getFullYear()), pad(c.getHours()) + ':' + pad(c.getMinutes()));
  } else {
    const n = $('eDn');
    n.textContent = d.getDate();
    delete n.dataset.n;
    $('eDtm').textContent =
      MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + pad(c.getHours()) + ':' + pad(c.getMinutes());
  }
  syncTrash();
  saveMark(null);
  setBody(fullOf(e));
  writeAids();
  $('entry').scrollTop = 0;
  if (S.holdTop) S.holdTop(); // sofort oben – auch bevor Fotos geladen sind
  const ph = $('ePhotos');
  ph.innerHTML = '';
  for (const pid of e.photos || []) {
    let url = photoURLs.get(pid);
    if (!url) {
      let p = await DB.get('photos', pid);
      if (!p) p = await Sync.fetchPhoto(pid);
      if (!p) continue;
      url = URL.createObjectURL(p.blob);
      photoURLs.set(pid, url);
    }
    const img = new Image();
    img.src = url;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    ph.appendChild(img);
  }
  const inner = $('entryInner');
  inner.classList.remove('in-l', 'in-r');
  void inner.offsetWidth;
  // Mac: nichts bewegt sich beim Wechseln (bewegung-3)
  if (dir && !isDesktop()) inner.classList.add(dir < 0 ? 'in-l' : 'in-r');
  $('entry').scrollTop = 0;
  if (S.holdTop) S.holdTop(); // bleibt oben, auch wenn der Browser gleich zur Schreibmarke scrollen will
  if (isDesktop()) {
    const d0 = parseKey(e.date);
    updateSideSel();
    markCurrentRow();
    scrollListTo(e.id, !dir);
    if (S.side.mode === 'week' && weekOf(d0) !== S.side.w)
      flipTo({ w: weekOf(d0) }); // andere Woche gewählt: ab 3 Wochen Daumenkino, sonst eine Welle
    else if (S.side.mode === 'month' && (d0.getFullYear() !== S.side.y || d0.getMonth() !== S.side.m) && dir)
      sideJump({ y: d0.getFullYear(), m: d0.getMonth() });
  }
}
/* ---------- Blatt „Schlicht“: ein Feld, die erste Zeile ist der Titel (Datenmodell bleibt title + text) ---------- */
const fullOf = (e) => ((e.title || '') && (e.text || '') ? e.title + '\n' + e.text : e.title || e.text || '');
function setBody(full) {
  // jede Zeile ein eigener Absatz (div) – so bekommen Absätze ihren Abstand
  const b = $('eBody');
  b.textContent = '';
  // leeres Blatt: die erste Zeile gibt es trotzdem (Schreibmarke darin)
  if (!full) {
    b.innerHTML = '<div><br></div>';
    markMt(b);
    return;
  }
  for (const ln of full.split('\n')) {
    const d = document.createElement('div');
    if (!ln) {
      d.appendChild(document.createElement('br'));
      d.className = 'bl';
    }
    // Umschalt+Enter: Zeilenumbruch im Absatz (U+2028); am Ende braucht die leere Zeile ein zweites <br>
    else if (ln.includes('\u2028')) {
      const ps = ln.split('\u2028');
      ps.forEach((t, i) => {
        if (i) d.appendChild(document.createElement('br'));
        if (t) d.appendChild(document.createTextNode(t));
      });
      if (!ps[ps.length - 1]) d.appendChild(document.createElement('br'));
    } else d.textContent = ln;
    b.appendChild(d);
  }
  markMt(b);
}
// leer = Platzhalter/Vorschlag zeigen
function markMt(b) {
  b.classList.toggle('mt', !b.textContent.replace(/[\u200b\s]/g, '') && !b.querySelector('img'));
}
function bodyText(b) {
  // Text aus dem Feld lesen – unabhängig davon, wie der Browser Zeilen anlegt (div, br oder \n)
  const lines = [];
  let cur = null;
  const flush = () => {
    if (cur !== null) {
      lines.push(cur);
      cur = null;
    }
  };
  const real = (n) => n && !(n.nodeType === 3 && !n.data); // leere Textknoten zählen nicht
  const lastIn = (c) => {
    let n = c.nextSibling;
    while (n && !real(n)) n = n.nextSibling;
    return !n;
  };
  const walk = (n, inBlock) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) cur = (cur || '') + c.data;
      else if (c.nodeName === 'BR') {
        // im Absatz: <br> = Umschalt+Enter (weicher Umbruch); das letzte <br> hält nur die Zeile offen
        if (inBlock) {
          if (lastIn(c)) {
            if (cur === null) cur = '';
          } else cur = (cur || '') + '\u2028';
        } else {
          if (cur === null) cur = '';
          flush();
        }
      }
      // Chrome legt Umschalt+Enter als „\n“ im Text an (am Absatzende plus ein Platzhalter-„\n“)
      else if (c.nodeType === 1) {
        if (/^(DIV|P|LI|H\d|BLOCKQUOTE|PRE|SECTION)$/.test(c.nodeName)) {
          flush();
          walk(c, true);
          if (cur !== null) cur = cur.replace(/\n$/, '').replace(/\n/g, '\u2028');
          flush();
        } else walk(c, inBlock);
      }
    }
  };
  walk(b, false);
  flush();
  return lines
    .join('\n')
    .replace(/\u00a0/g, ' ')
    .replace(/\u200b/g, '');
}
function tidyBody(b) {
  // erste Zeile in einen eigenen Absatz holen, sobald die Schreibmarke woanders steht; Leerzeilen markieren
  const f = b.firstChild,
    sel = getSelection(),
    an = sel.rangeCount ? sel.anchorNode : null;
  if (f && f.nodeType === 3 && b.childNodes.length > 1 && !(an && f.contains(an))) {
    const d = document.createElement('div');
    b.insertBefore(d, f);
    while (d.nextSibling && !(d.nextSibling.nodeType === 1 && /^(DIV|P)$/.test(d.nextSibling.nodeName))) {
      const n = d.nextSibling;
      d.appendChild(n);
      if (n.nodeName === 'BR') break;
    }
  }
  // schreiben-6: `.bl` nur aus setBody (alte Leerzeilen), beim Tippen nie neu setzen – sonst rutscht ein neuer
  // Absatz mit dem ersten Buchstaben nach
  for (const c of b.children)
    if (c.classList.contains('bl') && c.textContent.replace(/[​\s]/g, '')) c.classList.remove('bl');
}

/* ---------- Beim Schreiben: Tagesimpuls, Begrüßung ---------- */
const WS = (() => {
  const d = { greet: true, imp: true };
  try {
    Object.assign(d, JSON.parse(localStorage.getItem('journal.write') || '{}'));
  } catch (e) {}
  return d;
})(); // „Heute vor einem Jahr“ ist seit premium-6 entfernt
function markW() {
  document
    .querySelectorAll('.wrow[data-k]')
    .forEach((r) => r.setAttribute('aria-checked', WS[r.dataset.k] ? 'true' : 'false'));
}
function toggleW(k) {
  WS[k] = !WS[k];
  try {
    localStorage.setItem('journal.write', JSON.stringify({ greet: WS.greet, imp: WS.imp }));
  } catch (e) {}
  markW();
  if (k === 'greet') writeAids();
}
let IMP = null;
function loadImp() {
  if (IMP || loadImp.p) return;
  loadImp.p = fetch('impulse.json')
    .then((r) => r.json())
    .then((j) => {
      if (Array.isArray(j) && j.length) {
        IMP = j;
        writeAids();
      }
    })
    .catch(() => {
      loadImp.p = null;
    });
}
const AID = { e: null, i: -1 }; // das neue Blatt, für das der Impuls gilt; i < 0 = Impuls des Tages
const doyOf = (k) => {
  const d = parseKey(k);
  return Math.round((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1;
};
const typo = (t) =>
  String(t || '')
    .replace(/"([^"]*)"/g, '„$1“')
    .replace(/ - /g, ' – ')
    .replace(/\.\.\./g, '…');
const impIdx = () => (AID.i >= 0 ? AID.i : (doyOf(S.cur.date) - 1) % IMP.length);
/* Tagesimpuls als Motto über dem Blatt (wie in einem Buch): natürliche Höhe, keine feste Zeilenzahl.
   Beim Losschreiben bleibt er genau an seinem Platz und tritt nur farblich zurück – nichts rückt, nichts schrumpft. */
function paintImp(soft) {
  // Wörter bauen sich gestaffelt auf (nur opacity/transform)
  const e = S.cur,
    i = impIdx(),
    c = IMP[i],
    box = $('eImp'),
    q = $('eImpT');
  const ws = typo(c.t).split(' ');
  box.classList.add('pre');
  box.classList.remove('out');
  q.innerHTML = ws.map((w, k) => '<span class="wq" style="--k:' + k + '">' + esc(w) + '</span>').join(' ');
  $('eImpS').textContent = c.q ? '– ' + typo(c.q) : '';
  box.style.setProperty('--n', ws.length);
  box.dataset.for = e.created + '|' + i;
  void box.offsetWidth;
  box.classList.remove('pre');
}
function impNext() {
  // anderer Impuls: Wörter treten zurück, die neuen bauen sich auf; die Höhe gleitet, statt zu springen
  if (!IMP || !S.cur || $('eImp').classList.contains('wr')) return;
  const box = $('eImp'),
    cur = impIdx();
  let ni = cur;
  while (ni === cur) ni = Math.floor(Math.random() * IMP.length);
  AID.i = ni;
  clearTimeout(impNext.t);
  clearTimeout(impNext.h);
  const h0 = box.getBoundingClientRect().height;
  box.classList.remove('pre');
  box.classList.add('out');
  impNext.t = setTimeout(() => {
    box.style.height = h0 + 'px';
    paintImp();
    box.style.height = 'auto';
    const h1 = box.getBoundingClientRect().height;
    box.style.height = h0 + 'px';
    void box.offsetWidth;
    if (Math.abs(h1 - h0) < 1) {
      box.style.height = '';
      return;
    }
    box.classList.add('hgt');
    box.style.height = h1 + 'px';
    impNext.h = setTimeout(() => {
      box.classList.remove('hgt');
      box.style.height = '';
    }, 600);
  }, 200);
}
/* Haptik iPhone (iOS 18+, Regel 4): ein versteckter Schalter <input switch> gibt beim Umschalten ein leises Tippen. Scheitert leise. */
// Fokus nie behalten
function haptic() {
  try {
    if (isDesktop() || !matchMedia('(pointer:coarse)').matches) return;
    const l = $('hapL');
    if (!l) return;
    const prev = document.activeElement;
    l.click();
    const i = l.querySelector('input');
    i.blur();
    if (prev && prev !== document.body && prev !== i && prev.focus) prev.focus({ preventScroll: true });
  } catch (e) {}
}
$('hapL').addEventListener('click', (e) => e.stopPropagation());
