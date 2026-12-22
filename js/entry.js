// Eintrag: Blatt „Schlicht“, Tagesimpuls, Meta, Haptik
'use strict';
/* ---------- rendering: entry ---------- */
const photoURLs = new Map();
async function photoURL(pid) {
  const p = (await DB.get('photos', pid)) || (await Sync.fetchPhoto(pid));
  if (!p) return null;
  if (!photoURLs.has(pid)) photoURLs.set(pid, URL.createObjectURL(p.blob));
  return photoURLs.get(pid);
}
function photoImg(url) {
  const img = new Image();
  img.src = url;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}
// Uhrzeit im Kopf des Blatts (Mac: eigener Teil der Randspalte)
function paintTime(e) {
  const c = new Date(e.created),
    d = parseKey(e.date),
    ti = pad(c.getHours()) + ':' + pad(c.getMinutes());
  if (isDesktop()) dtmSet(MONTHS[d.getMonth()], String(d.getFullYear()), ti);
  else $('eDtm').textContent = MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + ti;
}
async function renderEntry(dir, stay) {
  // stay: derselbe Eintrag, nur neuer Inhalt vom Abgleich – nichts scrollt, nichts blendet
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
  } else {
    const n = $('eDn');
    n.textContent = d.getDate();
    delete n.dataset.n;
  }
  paintTime(e);
  syncTrash();
  saveMark(null);
  setBody(fullOf(e));
  writeAids();
  if (!stay) {
    $('entry').classList.remove('wrote', 'mv');
    bandDrop();
    renderAround(dir);
    bandSoon(isDesktop() ? 420 : 900);
  }
  // Fotos zuletzt: sie brauchen Zeit (Datenbank, Abgleich). Ist inzwischen ein anderer Eintrag offen, gehören sie nicht mehr hierher
  const ph = $('ePhotos'),
    turn = (renderEntry.n = (renderEntry.n || 0) + 1);
  ph.innerHTML = '';
  for (const pid of e.photos || []) {
    let url = photoURLs.get(pid);
    if (!url) {
      url = await photoURL(pid);
      if (turn !== renderEntry.n) return;
      if (!url) continue;
    }
    ph.appendChild(photoImg(url));
  }
}
// Blatt nach oben, Kalender und Liste ziehen nach
function renderAround(dir) {
  const inner = $('entryInner');
  inner.classList.remove('in-l', 'in-r');
  void inner.offsetWidth;
  // Mac: nichts bewegt sich beim Wechseln (bewegung-3)
  if (dir && !isDesktop()) inner.classList.add(dir < 0 ? 'in-l' : 'in-r');
  $('entry').scrollTop = 0;
  if (S.holdTop) S.holdTop(); // bleibt oben, auch wenn der Browser gleich zur Schreibmarke scrollen will
  if (isDesktop()) {
    updateSideSel();
    markCurrentRow();
    scrollListTo(S.cur.id, !dir);
    sideFollow(S.cur, dir);
  }
}
// Mac: der Kalender zeigt den Zeitraum des Eintrags
function sideFollow(e, dir) {
  const d0 = parseKey(e.date);
  if (S.side.mode === 'week' && weekOf(d0) !== S.side.w)
    flipTo({ w: weekOf(d0) }); // andere Woche gewählt: ab 3 Wochen Daumenkino, sonst eine Welle
  else if (S.side.mode === 'month' && (d0.getFullYear() !== S.side.y || d0.getMonth() !== S.side.m) && dir)
    sideJump({ y: d0.getFullYear(), m: d0.getMonth() });
}
/* ---------- Blatt „Schlicht“: ein Feld, die erste Zeile ist der Titel (Datenmodell bleibt title + text) ---------- */
const fullOf = (e) => ((e.title || '') && (e.text || '') ? e.title + '\n' + e.text : e.title || e.text || '');
const setBody = (full) => fillBody($('eBody'), full);
function fillBody(b, full) {
  // jede Zeile ein eigener Absatz (div) – so bekommen Absätze ihren Abstand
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
/* Schreibmarke über einen Neuaufbau retten (Abgleich bringt neuen Inhalt in das offene Blatt): gemerkt wird Zeile und Stelle darin, danach
   wandert sie mit ihrem Text – auch wenn davor Zeilen dazugekommen sind. */
const lenOf = (n) =>
  n.nodeType === 3 ? n.length : n.nodeName === 'BR' ? 1 : [...n.childNodes].reduce((a, c) => a + lenOf(c), 0);
function caretMark(b) {
  const s = getSelection();
  if (document.activeElement !== b || !s.rangeCount) return null;
  const r = s.getRangeAt(0);
  if (!b.contains(r.startContainer)) return null;
  const lines = bodyText(b).split('\n');
  if (r.startContainer === b) return { i: Math.min(r.startOffset, lines.length - 1), o: 0, lines };
  let d = r.startContainer;
  while (d.parentNode !== b) d = d.parentNode;
  const q = document.createRange();
  q.setStart(d, 0);
  q.setEnd(r.startContainer, r.startOffset);
  return { i: [...b.childNodes].indexOf(d), o: lenOf(q.cloneContents()), lines };
}
function caretBack(b, m) {
  const A = m.lines,
    B = bodyText(b).split('\n'),
    same = (x, y) => {
      let k = 0;
      while (k < x.length && k < y.length && x[k] === y[k]) k++;
      return k;
    },
    rev = (x) => [...x].reverse();
  let i = m.i,
    o = m.o;
  const pre = same(A, B);
  if (i >= pre) {
    // die Zeile mit den meisten gemeinsamen Zeichen (Anfang + Ende), sonst dieselbe Nummer
    const x = A[i] || '',
      like = (y) => {
        const p = same(x, y);
        return p + (p === x.length || p === y.length ? 0 : same(rev(x), rev(y)));
      };
    let best = 0;
    i = Math.min(i, B.length - 1);
    for (let k = pre; k < B.length; k++) if (like(B[k]) > best) [best, i] = [like(B[k]), k];
    const y = B[i];
    if (o > same(x, y) && x.length - o <= same(rev(x), rev(y))) o = y.length - (x.length - o);
    o = Math.max(0, Math.min(o, y.length));
  }
  const r = document.createRange(),
    d = b.childNodes[i];
  if (!d) return;
  r.setStart(d, 0);
  for (const c of d.childNodes) {
    const l = lenOf(c);
    if (c.nodeType === 3 && o <= l) {
      r.setStart(c, o);
      break;
    }
    if (o < l) {
      r.setStartBefore(c);
      break;
    }
    o -= l;
    r.setStartAfter(c);
  }
  r.collapse(true);
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
}
// offenes Blatt zeigt den neuen Inhalt von S.cur: Scrollstand und Schreibmarke bleiben, wo sie waren
function refreshSheet() {
  const b = $('eBody'),
    v = $('entry'),
    y = v.scrollTop,
    m = caretMark(b);
  renderEntry(0, true);
  if (m) caretBack(b, m);
  v.scrollTop = y;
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
  writeAids(); // gleich anwenden – sonst verschwände die Frage erst mit dem ersten Buchstaben und der Text spränge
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
const AID = { e: null, i: -1 }; // das neue Blatt, für das eine Frage zur Wahl steht; i < 0 = Frage des Tages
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
/* frage-15 · Die Frage gehört zum Eintrag: Feld `prompt: { text, source }` – der Wortlaut, wie er auf dem Blatt stand, keine Nummer
   (impulse.json darf sich ändern). Gesetzt wird es mit dem ersten geschriebenen Zeichen, danach nie mehr geraten oder ergänzt. */
const promptNow = () => {
  const c = IMP[impIdx()];
  return Object.assign({ text: typo(c.t) }, c.q ? { source: typo(c.q) } : {});
};
// noch wählbar: neues Blatt, noch leer, Tagesimpuls an und geladen
const promptOpen = (e) => AID.e === e && !hasContent(e) && WS.imp && !!IMP;
// nur saubere Felder weitergeben (Abgleich, Entwurf). `day` = nachgetragen (siehe promptBackfill)
const promptOf = (e) => {
  const p = e.prompt;
  if (!p || typeof p.text !== 'string' || !p.text) return null;
  return Object.assign(
    { text: p.text },
    typeof p.source === 'string' && p.source ? { source: p.source } : {},
    p.day ? { day: true } : {}
  );
};
// zum Weitergeben: die Frage oder die Notiz „hier war es nicht diese“ ({ off: true })
const promptField = (e) => promptOf(e) || (e.prompt && e.prompt.off ? { off: true } : null);
/* gespraech-17 · Fragen zurückholen (Erics Wunsch 22.12.2026): Zwischen dem ersten Tagesimpuls (27.11.2026) und v145 stand über jedem neuen Blatt eine
   Frage, gespeichert wurde sie nicht. Die Frage des Tages ist aus dem Datum eindeutig bestimmt (Rechnung und impulse.json seitdem
   unverändert) und wird einmal nachgetragen. War damals eine andere geladen, weiß das niemand mehr – darum tragen diese Fragen `day` und
   lassen sich mit „nicht meine Frage“ entfernen. Nur in der App geschriebene Einträge; Day One und ältere bleiben ohne.
   Läuft erst nach einem gelungenen Abgleich (oder ohne Abgleich), damit nichts Neueres vom anderen Gerät in Konflikt gerät. */
const ASK_FROM = '2026-11-27T20:50:00.000Z',
  ASK_TO = '2026-12-23T03:00:00.000Z';
async function promptBackfill() {
  if (!IMP || !WS.imp) return 0;
  // das offene Blatt bleibt, wie es ist (sonst rutscht der Text beim Lesen nach unten); es kommt beim nächsten Mal dran
  const open = isDesktop() || S.stack[S.stack.length - 1] === 'entry' ? S.cur : null;
  const L = S.entries.filter(
    (e) =>
      e.id &&
      !e.prompt &&
      e.source === 'app' &&
      e.created >= ASK_FROM &&
      e.created < ASK_TO &&
      hasContent(e) &&
      e !== open &&
      !isWriting(e)
  );
  if (!L.length) return 0;
  for (const e of L) {
    const c = IMP[(doyOf(e.date) - 1) % IMP.length];
    e.prompt = Object.assign({ text: typo(c.t) }, c.q ? { source: typo(c.q) } : {}, { day: true });
    e._dirty = e._dirty || 'frage'; // `modified` bleibt: am Text hat sich nichts geändert (siehe ownChange)
  }
  await DB.putMany('entries', L);
  if (L.includes(S.cur)) writeAids();
  return L.length;
}
async function promptDrop() {
  // „nicht meine Frage“: weg, auf allen Geräten; 5 s zurückholbar
  const e = S.cur,
    was = e && e.prompt;
  if (!was || !was.day) return;
  const set = async (p) => {
    e.prompt = p;
    e._dirty = true;
    e.modified = new Date().toISOString();
    if (S.cur === e) writeAids();
    await DB.put('entries', e);
    Sync.soon(800);
  };
  await set({ off: true });
  toast('Frage entfernt · ', { act: 'Rückgängig', ms: 5000, fn: () => set(was).catch(logErr) });
}
/* Frage „Im Gespräch“ über dem Text: Die Quellenzeile steht fest, die Frage wächst nach oben (styles.css .ibox) – nichts rückt, nichts schrumpft.
   still: gespeicherte Frage steht einfach da; sonst bauen sich die Wörter gestaffelt auf (nur opacity/transform) */
const promptKey = (p) => p.text + '|' + (p.source || '');
const askWords = (t) =>
  t
    .split(' ')
    .map((w, k) => '<span class="wq" style="--k:' + k + '">' + esc(w) + '</span>')
    .join(' ');
// auf dem Blatt nur der Name; das Werk („· Vom Spazierengehen“) bleibt im Eintrag und im Export
const askName = (p) => (p.source || '').split(' · ')[0];
function paintImp(p, still) {
  const box = $('eImp'),
    ws = p.text.split(' ');
  if (!still) box.classList.add('pre');
  $('eImpT').innerHTML = askWords(p.text);
  $('eImpS').textContent = askName(p);
  $('eImpX').hidden = !p.day;
  box.style.setProperty('--n', ws.length);
  box.dataset.for = promptKey(p);
  void box.offsetWidth;
  box.classList.remove('pre');
}
/* Andere Frage laden: Zählwerk wie bei der Tageszahl (Erics Wahl, Tempo 1). Je Zeile ein Fach: die alte rollt nach oben hinaus, die neue kommt von
   unten nach. Der echte Text ist sofort der neue (unsichtbar, für VoiceOver und Maße), gerollt wird mit Kopien (.ig). Mitten im Lauf erneut
   geklickt: jede Zeile geht von ihrer sichtbaren Stelle weiter, es zählt sofort die letzte Wahl. */
let IG = null; // Kopien, die gerade zu sehen sind: { els, rows, src, name }
function impGhost() {
  // deckungsgleiche Kopien des echten Texts, Zeile für Zeile
  const rows = [];
  let y = null;
  for (const w of $('eImpT').children) {
    if (y === null || w.offsetTop > y + 4) rows.push([]);
    y = w.offsetTop;
    rows[rows.length - 1].push(w.textContent);
  }
  const make = (cls, lines, host) => {
    const g = document.createElement('div');
    g.className = cls;
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = lines.map((l) => '<span><span>' + esc(l) + '</span></span>').join('');
    host.appendChild(g);
    return g;
  };
  const box = $('eImp'),
    name = $('eImpS').textContent,
    a = make(
      'ig',
      rows.map((r) => r.join(' ')),
      box.querySelector('.ibox')
    ),
    b = make('ig igs', [name], box.querySelector('.isrc'));
  return { els: [a, b], rows: [...a.children].map((x) => x.firstChild), src: b.firstChild.firstChild, name };
}
function impRest() {
  // Ruhe: Kopien weg, der echte Text steht deckungsgleich da
  $('eImp')
    .querySelectorAll('.ig')
    .forEach((g) => g.remove());
  $('eImp').classList.remove('roll');
  IG = null;
}
function impRoll(p) {
  const box = $('eImp');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paintImp(p, true);
    for (const el of [$('eImpT'), $('eImpS')]) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
    return;
  }
  box.classList.add('quiet');
  const old = IG || impGhost();
  paintImp(p, true);
  const now = (IG = impGhost());
  box.classList.add('roll');
  // erst messen …
  const at = (x) => ({ y: ty(x)[1], o: +getComputedStyle(x).opacity, h: x.parentNode.offsetHeight }),
    pos = old.rows.map(at),
    ps = at(old.src),
    H = now.rows[0].parentNode.offsetHeight,
    sameName = old.name === now.name;
  // … dann bewegen; k = Fach von oben (drei Fächer, die Frage steht unten)
  const out = (x, m, k) => {
      x.getAnimations().forEach((a) => a.cancel());
      return x.animate(
        [
          { transform: 'translateY(' + m.y + 'px)', opacity: m.o },
          { transform: 'translateY(' + -m.h + 'px)', opacity: 0 }
        ],
        { duration: 340, delay: k * 24, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' }
      );
    },
    into = (x, y0, h, k) =>
      x.animate(
        [
          { transform: 'translateY(' + (h + Math.max(0, y0)) + 'px)', opacity: 0 },
          { opacity: 1, offset: 0.45 },
          { transform: 'none', opacity: 1 }
        ],
        { duration: 600, delay: 150 + k * 42, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'both' }
      );
  const slot = (n, i) => Math.max(0, 3 - n + i),
    gone = old.rows.map((x, i) => out(x, pos[i], slot(old.rows.length, i)));
  now.rows.forEach((x, i) => {
    const m = pos[old.rows.length - now.rows.length + i]; // dasselbe Fach, von unten gezählt
    into(x, m ? m.y : 0, H, slot(now.rows.length, i));
  });
  let last;
  if (sameName) {
    // gleiche Quelle („Impuls“ → „Impuls“): bleibt stehen bzw. rollt zu Ende
    old.els[1].remove();
    if (Math.abs(ps.y) > 0.5 || ps.o < 0.99)
      now.src.animate(
        [
          { transform: 'translateY(' + ps.y + 'px)', opacity: ps.o },
          { transform: 'none', opacity: 1 }
        ],
        { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'both' }
      );
    last = now.rows[now.rows.length - 1].getAnimations()[0];
  } else {
    gone.push(out(old.src, ps, 3));
    last = into(now.src, ps.y, ps.h, 3);
  }
  gone[gone.length - 1].onfinish = () => old.els.forEach((g) => g.remove());
  last.onfinish = () => {
    if (IG === now) impRest();
  };
}
function impNext() {
  if (!S.cur || !promptOpen(S.cur)) return;
  const cur = impIdx();
  let ni = cur;
  while (ni === cur) ni = Math.floor(Math.random() * IMP.length);
  AID.i = ni;
  impRoll(promptNow());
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
