// Blatt-Hilfen, Speichern, Eintrag öffnen und wechseln
'use strict';
function writeAids() {
  const e = S.cur; if (!e) return;
  if (AID.e !== e && !e.id && !hasContent(e)) { AID.e = e; AID.i = -1; $('eImp').dataset.for = ''; } // neues, leeres Blatt
  const fresh = AID.e === e, empty = !hasContent(e);
  const box = $('eImp'), want = fresh && WS.imp;
  if (want && !IMP) loadImp();
  box.hidden = !(want && IMP); box.classList.toggle('wr', !empty); // beim Schreiben tritt der Impuls nur zurück (Farbe), die Lage bleibt
  if (!box.hidden && box.dataset.for !== e.created + '|' + impIdx()) paintImp();
  delete $('eBody').dataset.g; // schreiben-6: kein Gruß mehr auf dem Blatt – der Impuls ist die Überschrift, „Schön, dass du da bist.“ gehört der Eröffnung
  $('eBody').dataset.ph = 'Was möchtest du festhalten?';
}
const writeAidsSoon = writeAids;

function draftFor(k) {
  const now = new Date(); let d;
  if (k === dayKeyOf(now)) d = now; // heute (nach 4-Uhr-Grenze): created = echte Zeit, sekundengenau – mehrere Einträge am Tag bleiben richtig sortiert
  else { d = parseKey(k); d.setHours(20, 0, 0, 0); }
  return { id: null, date: k, created: d.toISOString(), title: '', text: '', photos: [], source: 'app' };
}
let saveTimer = null;
/* ---------- voller Speicher: ruhiger Satz im Blatt, Text bleibt erhalten ---------- */
const isQuota = (err) => !!err && (err.name === 'QuotaExceededError' || (err.inner && err.inner.name === 'QuotaExceededError') || /quota/i.test(err.message || ''));
function keepDraft(e) { try { localStorage.setItem('journal.draft', JSON.stringify({ id: e.id, date: e.date, created: e.created, modified: new Date().toISOString(), title: e.title, text: e.text, photos: e.photos || [], source: e.source || 'app' })); } catch (x) {} }
function dropDraft(e) { try { const d = JSON.parse(localStorage.getItem('journal.draft') || 'null'); if (d && d.id === e.id) localStorage.removeItem('journal.draft'); } catch (x) {} }
async function restoreDraft() { // beim Start: ein geretteter Entwurf wird wieder zum Eintrag, sobald der Speicher es erlaubt
  let d; try { d = JSON.parse(localStorage.getItem('journal.draft') || 'null'); } catch (x) {}
  if (!d || !d.id) return;
  const old = Sync.find ? S.entries.concat(S.trash || []).find((x) => x.id === d.id) : null;
  if (old && sigOf(old) === sigOf(d)) { localStorage.removeItem('journal.draft'); return; }
  const e = old || d; if (old) { old.title = d.title; old.text = d.text; old.photos = d.photos; }
  e._dirty = true; e.modified = d.modified;
  try { await DB.put('entries', e); localStorage.removeItem('journal.draft'); e._savedSig = sigOf(e); } catch (x) { return; }
  if (!old) { S.entries.push(e); S.entries.sort((a, b) => (b.created > a.created ? 1 : -1)); }
  reindex(); S.homeDirty = true;
}
function showFull() {
  const b = $('eTrouble'); b.innerHTML = troubleHTML('Der Speicher dieses Geräts ist voll. Dein Text ist noch hier – sichere ihn, bevor du das Blatt schließt.', 'Text kopieren', 'copytext', 'Sicherung speichern', 'backup'); b.hidden = false;
}
async function copyEntryText() {
  const e = S.cur; if (!e) return;
  const txt = (e.title || '') + (e.text ? '\n' + e.text : '');
  try { await navigator.clipboard.writeText(txt); toast('Text kopiert'); return; } catch (x) {}
  const body = $('eBody'), r = document.createRange(); r.selectNodeContents(body); const s = getSelection(); s.removeAllRanges(); s.addRange(r); // Notlösung: Text markieren
  try { if (document.execCommand('copy')) { toast('Text kopiert'); return; } } catch (x) {}
  toast('Text markiert – bitte selbst kopieren');
}
function saveMark(st) { // premium-7: Speichern läuft unsichtbar – der Punkt zeigt sich nur, wenn etwas schiefgeht
  const d = $('saveDot'); clearTimeout(saveMark.t);
  d.className = st === 'error' ? 'savedot error' : 'savedot';
}
function onEdit() {
  const e = S.cur; if (!e) return; const had = hasContent(e);
  const b = $('eBody'), full = bodyText(b), nl = full.indexOf('\n');
  e.title = nl < 0 ? full : full.slice(0, nl); e.text = nl < 0 ? '' : full.slice(nl + 1); // erste Zeile = Titel, der Rest = Text
  if (!full.trim() && nl < 0) { const f = b.firstChild; if (!(b.childNodes.length === 1 && f.nodeName === 'DIV' && !f.textContent && !f.querySelector('img'))) { b.innerHTML = '<div><br></div>'; const r = document.createRange(); r.setStart(b.firstChild, 0); r.collapse(true); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); } else f.className = ''; } else tidyBody(b);
  markMt(b);
  writeAidsSoon();
  if (e.deleted) { delete e.deleted; S.trash = S.trash.filter((x) => x !== e); if (!S.entries.includes(e)) { S.entries.push(e); reindex(); } } // im Papierkorb weitergeschrieben: wieder lebendig
  // nur die übernommene Anrede ist noch kein Eintrag
  if (!e.id && (e.text.trim() || (e.title.trim() && !/^Guten (Morgen|Tag|Abend)\.?$/.test(e.title.trim())))) { e.id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); S.entries.push(e); reindex(); }
  syncTrash();
  if (e.id && had !== hasContent(e)) { reindex(); S.homeDirty = true; if (isDesktop()) { S.liveFlip = e.id; renderHomeSoon(); } } // schreiben-6: Karte erscheint/geht mit Gleiten (listFlipRun)
  else liveRow(e); // Live-Zeile: der Kartentext schreibt mit // leer getippt: Karte und Kalenderpunkt verschwinden sofort (und kommen beim Weiterschreiben zurück)
  if (e.id) saveMark('pending');
  clearTimeout(saveTimer); saveTimer = setTimeout(saveCur, 350);
}
// Mülleimer nur, wenn es wirklich etwas zu löschen gibt (gespeichert und nicht leer)
const hasContent = (e) => !!(e && ((e.title || '').trim() || (e.text || '').trim() || (e.photos || []).length));
function syncTrash() { const e = S.cur; $('entry').classList.toggle('has-id', !!(e && e.id)); } // premium-6: auch ein leerer, gespeicherter Eintrag (z. B. vom anderen Gerät) lässt sich löschen
const sigOf = (e) => (e.title || '') + '\u0001' + (e.text || '') + '\u0001' + (e.photos || []).join(',');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* Speichern: _savedSig erst nach erfolgreichem DB.put; bis zu 3 neue Versuche (0,5 s, 1,5 s, 4 s), dann sichtbar melden.
   Gearbeitet wird mit dem Objekt, nicht mit S.cur – so geht nichts verloren, wenn das Blatt inzwischen wechselt. */
function saveCur(leave) { clearTimeout(saveTimer); const e = S.cur; return e && e.id ? saveEntry(e, leave === true) : Promise.resolve(); }
const SV = new WeakMap(); // laufendes Speichern je Eintrag (nicht am Objekt: IndexedDB kann keine Promises klonen)
const isSaving = (e) => SV.has(e);
function saveEntry(e, leave) {
  const run = SV.get(e);
  if (run) { run.again = true; if (leave) run.leave = true; return run.p; }
  const st = { again: false, leave: !!leave, p: null }; SV.set(e, st);
  st.p = (async () => {
    try {
      do {
        st.again = false;
        if (e.deleted) break;
        if (st.leave) { st.leave = false; if (!hasContent(e)) { await trashEmpty(e); break; } } // leeres Blatt verlassen: letzte Fassung still in den Papierkorb
        if (!hasContent(e)) break; // leer getippt: die gespeicherte Fassung nicht überschreiben – sie geht beim Verlassen in den Papierkorb
        if (sigOf(e) === e._savedSig) break; // nichts geändert
        let done = false, full = false;
        for (let i = 0; i < 4 && !done && !full; i++) {
          if (i) await wait([500, 1500, 4000][i - 1]);
          if (e.deleted) break;
          const sig = sigOf(e); e.modified = new Date().toISOString(); e._dirty = true;
          try { await DB.put('entries', e); e._savedSig = sig; done = true; } catch (err) { logErr(err); full = isQuota(err); }
        }
        if (e.deleted) break;
        if (!done) { // Text bleibt im Blatt und in S.cur; bei vollem Speicher zusätzlich als Entwurf in localStorage (Notnagel)
          if (full) { e._unsaved = true; keepDraft(e); if (S.cur === e) { saveMark('error'); showFull(); } else toast('Der Speicher dieses Geräts ist voll. Ein Eintrag ist noch nicht gesichert.'); }
          else { if (S.cur === e) saveMark('error'); toast('Nicht gespeichert – neuer Versuch beim nächsten Tippen'); }
          break;
        }
        dropDraft(e); delete e._unsaved; if (S.cur === e) $('eTrouble').hidden = true;
        if (S.cur === e && !st.again) saveMark('saved');
        Sync.soon(); S.homeDirty = true; if (isDesktop()) renderHomeSoon();
      } while (st.again);
    } catch (err) { logErr(err); }
    SV.delete(e);
  })();
  return st.p;
}
/* ---------- Papierkorb ---------- */
const TRASH_DAYS = 30;
function splitEntries(all) { S.entries = all.filter((e) => !e.deleted); S.trash = all.filter((e) => e.deleted); reindex(); }
async function trashEntry(e) { // in den Papierkorb legen: Löschmarke setzen, speichern, abgleichen
  const now = new Date().toISOString();
  e.deleted = now; e.modified = now; e._dirty = true;
  S.entries = S.entries.filter((x) => x !== e); if (!S.trash.includes(e)) S.trash.push(e); reindex();
  if (S.navList) S.navList = S.navList.filter((x) => x !== e);
  S.homeDirty = true;
  try { const sig = sigOf(e); await DB.put('entries', e); e._savedSig = sig; } catch (err) { logErr(err); toast('Nicht gespeichert – neuer Versuch beim nächsten Tippen'); }
  Sync.soon(800);
}
async function trashEmpty(e) { // leer verlassen: zuletzt gespeicherten Inhalt zurückholen und in den Papierkorb; nie Gespeichertes einfach verwerfen
  let st = null; try { st = await DB.get('entries', e.id); } catch (err) {}
  if (st && hasContent(st)) { e.title = st.title; e.text = st.text; e.photos = st.photos || []; await trashEntry(e); return; }
  S.entries = S.entries.filter((x) => x !== e); reindex(); S.homeDirty = true;
  try { await DB.del('entries', e.id); } catch (err) {}
  if (Sync.meta.shas['entries/' + e.id + '.json']) Sync.markDeleted(e.id);
  e.id = null; if (S.cur === e) syncTrash();
}
async function restoreEntry(e) { // aus dem Papierkorb zurück in die Liste
  delete e.deleted; e.modified = new Date().toISOString(); e._dirty = true;
  { const i = Sync.meta.deletes.indexOf(e.id); if (i >= 0) { Sync.meta.deletes.splice(i, 1); Sync.saveMeta(); } } // vorgemerkte Löschung für den Abgleich zurücknehmen
  S.trash = S.trash.filter((x) => x !== e); if (!S.entries.includes(e)) S.entries.push(e); reindex();
  S.homeDirty = true;
  try { const sig = sigOf(e); await DB.put('entries', e); e._savedSig = sig; } catch (err) { logErr(err); }
  Sync.soon(800);
}
async function purgeTrash() { // endgültig nach 30 Tagen: lokal entfernen, Datei im Daten-Repo löschen
  const lim = Date.now() - TRASH_DAYS * 864e5, old = S.trash.filter((e) => Date.parse(e.deleted) < lim);
  if (!old.length) return;
  for (const e of old) { try { await DB.del('entries', e.id); } catch (err) { continue; } S.trash = S.trash.filter((x) => x !== e); Sync.markDeleted(e.id); }
  Sync.soon();
}
function renderTrash() {
  const box = $('trashList'); if (!box) return;
  const L = (S.trash || []).slice().sort((a, b) => (a.deleted < b.deleted ? 1 : -1));
  if (!L.length) { box.innerHTML = '<p class="trashempty">Der Papierkorb ist leer.</p>'; return; }
  box.innerHTML = L.map((e) => { const d = parseKey(e.date); return '<div class="trow"><span><span class="wl">' + esc(titleOf(e)) + '</span><span class="ws">' + d.getDate() + '. ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + '</span></span><button class="btn ghost" data-act="untrash" data-id="' + esc(e.id) + '">Wiederherstellen</button></div>'; }).join('');
}
let homeTimer = null;
function renderHomeSoon() { clearTimeout(homeTimer); homeTimer = setTimeout(renderHome, 400); }
function openEntry(e, dir) { const prev = S.cur; if (prev && prev !== e && prev.id && !hasContent(prev) && !prev.deleted) saveEntry(prev, true); // leeren Eintrag verlassen (Mac wechselt ohne „Zurück“): still in den Papierkorb bzw. weg
  S.cur = e; $('eTrouble').hidden = true; if (e._unsaved) showFull(); if (e._savedSig === undefined && !e._unsaved) e._savedSig = sigOf(e); renderEntry(dir); }
function openEntryById(id) { const e = S.entries.find((x) => x.id === id); if (e) { go('entry'); openEntry(e); } }
function openDay(k) {
  S.navList = null;
  const list = S.byDate.get(k);
  go('entry');
  openEntry(list && list.length ? list[0] : draftFor(k)); caretEnd();
}
function newEntry() { // Plus / ⌘N: immer ein neues, leeres Blatt für heute – mehrere Einträge am Tag sind erlaubt
  const k = keyOf(today()), top = S.stack[S.stack.length - 1];
  if (top === 'entry' && S.cur && !S.cur.id && S.cur.date === k) { focusEnd($('eBody')); return; } // steht schon ein leeres Blatt offen
  saveCur(true); S.navList = null;
  const open = () => { go('entry'); openEntry(draftFor(k)); focusEnd($('eBody')); };
  if (isDesktop() && top === 'entry') deskFade(open, 'new' + Date.now()); else open();
}
function navNeighbour(dir) { // innerhalb der Suchtreffer (neueste zuerst)
  const L = S.navList, i = L ? L.indexOf(S.cur) : -1;
  return i < 0 ? undefined : (L[i - dir] || null);
}
function adjacentOf(dir) {
  const e = S.cur; if (!e) return null;
  const nn = navNeighbour(dir); if (nn !== undefined) return nn;
  const asc = S.entries.slice().reverse(); const i = e.id ? asc.indexOf(e) : -1;
  if (i >= 0) return asc[i + dir] || null;
  return dir < 0 ? (S.entries.find((x) => x.created < e.created) || null) : (asc.find((x) => x.created > e.created) || null);
}
function adjacent(dir) { // dir -1 = older, +1 = newer
  const n = adjacentOf(dir);
  if (n) { saveCur(true); openEntry(n, dir < 0 ? -1 : 1); return true; }
  return false;
}

/* bewegung-3 · Mac: Eintrag wechseln in einem Zug (Erics Prototyp-Werte, Grundwerte × 1,35 – bewusst außerhalb von --t1…--t4).
   Im Klick: dunkle Fläche gleitet zur neuen Karte, Ring gleitet im Kalender (nur gleiche Reihe), Tageszahl rollt als Zählwerk – alles 0,74 s --sheet.
   Text wechselt an Ort und Stelle: alt 0,16 s aus (ease-in), Tausch, neu 0,38 s ein ab 0,15 s (letzter Teil 0,20 s). Was gleich bleibt
   (Anrede, Wochentag, Monat, Jahr, Uhrzeit), wird weder aus- noch eingeblendet. Das Blatt selbst steht. Nur transform/opacity (+ Farbe der Kartentexte).
   Im Klick erst alles messen (prep), dann alles schreiben (commit) – ein Layout, kein erzwungener Stil zwischendurch. */
const SWD = 740, SWO = 160, SWI = 380;
const SW = { timer: 0, open: null, t0: 0, target: null, outs: new Set(), ease: '', sheet: '' };
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const ty = (el, pseudo) => { const m = getComputedStyle(el, pseudo || null).transform; if (!m || m === 'none') return [0, 0]; const v = m.match(/-?[\d.e]+/g).map(Number); return v.length === 6 ? [v[4], v[5]] : [v[12], v[13]]; }; // [x, y] der aktuellen Verschiebung (auch mitten in einer Animation)
function deskNext(id) { // welcher Eintrag nach dem Wechsel offen ist (für Richtung, Zählwerk und „was gleich bleibt“)
  if (!id) return null;
  const e = S.entries.find((x) => x.id === id); if (e) return e;
  if (/^draft/.test(id)) { const k = id.slice(5), l = S.byDate.get(k); return l && l.length ? l[0] : { date: k, created: new Date().toISOString(), title: '', text: '' }; }
  if (/^new/.test(id)) return { date: keyOf(today()), created: new Date().toISOString(), title: '', text: '' };
  return null;
}
const ordKey = (e) => (e.date || '') + '|' + String(new Date(e.created || 0).getTime() || 0).padStart(15, '0');
const dirOf = (a, b) => (!a || !b ? 1 : ordKey(b) < ordKey(a) ? 1 : -1); // +1 = der neue steht weiter unten (älter)
function partsOf(e) {
  const c = new Date(e.created || Date.now()), d = e.date ? parseKey(e.date) : c;
  return { wd: WDLONG[d.getDay()], mo: MONTHS[d.getMonth()], yr: String(d.getFullYear()), ti: pad(c.getHours()) + ':' + pad(c.getMinutes()), dn: String(d.getDate()), first: fullOf(e).split('\n')[0].replace(/\u2028/g, '') };
}
/* Tageszahl (Mac): je Ziffer ein Fach; geänderte Stellen rollen gleichzeitig hinaus und herein (ohne Deckkraft) */
function dnSet(txt) {
  const el = $('eDn'); if (el.dataset.n === txt && el.querySelector('.dg') && !el._strip) return;
  clearTimeout(dnTidy.t); el._strip = null; el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  el.innerHTML = txt.split('').map((c) => '<span class="dg"><b>' + c + '</b></span>').join(''); el.dataset.n = txt;
  el.classList.remove('roll'); el.style.minWidth = '';
}
/* Zählwerk über mehrere Tage (02.12.2026, Eric: „1 → 4 soll über 2 und 3 rollen“): ein Streifen mit allen Zahlen dazwischen
   (höchstens 9, bei großen Sprüngen gleichmäßig ausgewählt) rollt als EIN Element per transform – Kompositor, Energiesparmodus-fest.
   Ein Tag Abstand bleibt bei der bisherigen Rolle je Ziffer. */
const DN_EZ = 'cubic-bezier(0.42, 0, 0.12, 1)';
function dnSeq(a, b) { // Tageszahlen von a nach b (Datumsschlüssel), beide einschließlich; null bei weniger als 2 Tagen Abstand
  if (!a || !b || a === b) return null; const A = parseKey(a), B = parseKey(b), n = Math.round(Math.abs(B - A) / 864e5), s = B > A ? 1 : -1;
  if (n < 2) return null;
  const idx = n <= 8 ? Array.from({ length: n + 1 }, (_, i) => i) : Array.from({ length: 9 }, (_, i) => Math.round(i * n / 8));
  return idx.map((i) => String(new Date(A.getFullYear(), A.getMonth(), A.getDate() + s * i).getDate()));
}
const dnDur = (seq) => Math.min(1250, SWD + 110 * (seq.length - 2));
function dnStripEnd(el) { const S0 = el._strip; if (!S0) return; el._strip = null; S0.a.cancel(); S0.st.remove(); el.querySelectorAll(':scope > .dg.hid').forEach((s) => s.classList.remove('hid')); el.classList.remove('roll'); el.style.minWidth = ''; }
function dnStripShown(el) { // welche Zahl der laufende Streifen gerade zeigt
  const S0 = el._strip; if (!S0) return null; const k = Math.round(-ty(S0.st)[1] / S0.H); return S0.order[Math.max(0, Math.min(S0.order.length - 1, k))];
}
function dnStrip(txt, d, seq) {
  const el = $('eDn'), slots = [...el.querySelectorAll(':scope > .dg')], H = slots.length ? slots[0].offsetHeight : 0, w0 = el.getBoundingClientRect().width;
  if (!H) return () => dnSet(txt);
  return () => {
    dnStripEnd(el); clearTimeout(dnTidy.t); el.getAnimations({ subtree: true }).forEach((a) => a.cancel()); el.querySelectorAll(':scope > b.o').forEach((b) => b.remove());
    el.innerHTML = txt.split('').map((c) => '<span class="dg hid"><b>' + c + '</b></span>').join(''); el.dataset.n = txt; // Ziel steht unsichtbar an seinem Platz
    const order = d > 0 ? seq : seq.slice().reverse(), n = seq.length - 1; // oben → unten
    const st = document.createElement('span'); st.className = 'dstrip'; st.setAttribute('aria-hidden', 'true');
    st.innerHTML = order.map((t) => '<b>' + t + '</b>').join(''); el.appendChild(st);
    el.style.minWidth = Math.max(w0, st.offsetWidth) + 'px'; el.classList.add('roll');
    const y0 = d > 0 ? 0 : -n * H, y1 = d > 0 ? -n * H : 0, dur = dnDur(seq);
    const a = st.animate([{ transform: 'translateY(' + y0 + 'px)' }, { transform: 'translateY(' + y1 + 'px)' }], { duration: dur, easing: DN_EZ, fill: 'forwards' });
    el._strip = { st, a, order, H };
    a.onfinish = () => { if (el._strip && el._strip.a === a) dnStripEnd(el); };
  };
}
function dnTidy() { const el = $('eDn'); el.querySelectorAll('b.o').forEach((b) => { b.getAnimations().forEach((a) => a.cancel()); b.remove(); }); el.querySelectorAll('.dg > b').forEach((b) => b.getAnimations().forEach((a) => a.cancel())); el.classList.remove('roll'); el.style.minWidth = ''; }
function dnPrep(txt, d, seq) {
  const el = $('eDn');
  if (el._strip) { const s = dnStripShown(el); dnStripEnd(el); if (s && s !== txt) dnSet(s); else if (s === txt) { dnSet(txt); return null; } seq = null; } // mitten im Rollen: von der Zahl aus, die gerade zu sehen ist
  const cur = el.dataset.n || '';
  if (cur === txt) return null;
  if (seq && seq[0] === cur && seq[seq.length - 1] === txt && el.getClientRects().length) return dnStrip(txt, d, seq);
  if (!el.querySelector('.dg') || !el.getClientRects().length) return () => dnSet(txt);
  let pre = 0; while (pre < cur.length && pre < txt.length && cur[pre] === txt[pre]) pre++; // gleiche Stellen von links (gleiche Lage) bleiben stehen
  const box = el.getBoundingClientRect(), slots = [...el.querySelectorAll(':scope > .dg')], mw = Math.max(box.width, parseFloat(el.style.minWidth) || 0);
  const H = slots.length ? slots[0].offsetHeight : 0;
  const leave = slots.map((s, i) => { const b = s.querySelector(':scope > b'); return i < pre || !b ? null : { b, i, x: s.getBoundingClientRect().left - box.left, y: ty(b)[1] }; });
  const copies = [...el.querySelectorAll(':scope > b.o')].map((b) => ({ b, i: +b.dataset.i, c: b.textContent, y: ty(b)[1] })); // Ziffern, die gerade hinausrollen
  return () => {
    el.style.minWidth = mw + 'px'; el.classList.add('roll'); // Maske reicht über alte und neue Breite
    // Schnell hintereinander: was auf der Seite liegt, von der die neuen Ziffern kommen, darf ihnen nicht entgegenlaufen –
    // dieselbe Ziffer an derselben Stelle kehrt um (A → B → A rollt zurück), andere verschwinden dort, wo sie schon fast draußen sind
    const back = new Map();
    for (const o of copies) if (d * o.y > 0) { if (o.i >= pre && o.c === txt[o.i] && !back.has(o.i)) back.set(o.i, o); else { o.b.getAnimations().forEach((a) => a.cancel()); o.b.remove(); } }
    const start = new Map(); // Startlage der neuen Ziffer je Fach: mindestens eine Fachhöhe hinter der Ziffer, die vor ihr hinausrollt
    for (const o of leave) { if (!o) continue; const { b } = o;
      b.getAnimations().forEach((a) => a.cancel()); b.classList.add('o'); b.dataset.i = o.i; b.style.left = o.x + 'px'; el.appendChild(b); // alte Ziffer: bleibt an ihrer Stelle und rollt hinaus
      const a = b.animate([{ transform: 'translateY(' + o.y + 'px)' }, { transform: 'translateY(' + (-d * 100) + '%)' }], { duration: SWD, easing: SW.sheet, fill: 'forwards' });
      a.onfinish = () => { a.cancel(); b.remove(); };
      if (d * o.y > 0) start.set(o.i, o.y + d * H); }
    const first = el.querySelector(':scope > b.o');
    for (let i = pre; i < txt.length; i++) {
      let s = slots[i]; if (!s) { s = document.createElement('span'); s.className = 'dg'; el.insertBefore(s, first); }
      const r = back.get(i); let b, from;
      if (r) { b = r.b; b.getAnimations().forEach((a) => a.cancel()); b.classList.remove('o'); b.style.left = ''; delete b.dataset.i; from = 'translateY(' + r.y + 'px)'; }
      else { b = document.createElement('b'); b.textContent = txt[i]; from = start.has(i) ? 'translateY(' + start.get(i) + 'px)' : 'translateY(' + (d * 100) + '%)'; }
      s.appendChild(b);
      const a = b.animate([{ transform: from }, { transform: 'none' }], { duration: SWD, easing: SW.sheet }); a.onfinish = () => a.cancel();
    }
    slots.slice(txt.length).forEach((s) => s.remove());
    el.dataset.n = txt; clearTimeout(dnTidy.t); dnTidy.t = setTimeout(dnTidy, SWD + 60);
  };
}
function dtmSet(mo, yr, ti) { // Mac: „November\n2026 · 21:40“ in drei Teilen, damit Gleiches stehen bleibt
  const el = $('eDtm'); if (!el.querySelector('.mo')) el.innerHTML = '<span class="mo"></span>\n<span class="yr"></span> · <span class="ti"></span>';
  for (const [c, v] of [['mo', mo], ['yr', yr], ['ti', ti]]) { const s = el.querySelector('.' + c); if (s.textContent !== v) s.textContent = v; }
}
/* Dunkle Auswahl in der Liste: eine Fläche gleitet von Karte zu Karte (nur gleich hohe Karten, keine Folgekarte desselben Tages) */
const PL = { el: null, base: 0, row: null, t: 0, path: new Set() };
function plateEnd() {
  clearTimeout(PL.t); const R = PL.row;
  if (R && R.classList.contains('plt')) { R.style.transition = 'none'; R.classList.remove('plt'); void getComputedStyle(R).backgroundColor; R.style.transition = ''; } // die Karte übernimmt die Fläche im selben Bild
  if (PL.el) { PL.el.getAnimations().forEach((a) => a.cancel()); PL.el.remove(); }
  document.querySelectorAll('#list .row.plo, #list .row.plt').forEach((r) => r.classList.remove('plo', 'plt'));
  PL.path.forEach((r) => r.classList.remove('plv')); PL.path.clear();
  PL.el = null; PL.row = null;
}
function rowPrep(next, anim) {
  const L = $('list'); if (!L) return null;
  const R0 = L.querySelector('.row.is-current'), R1 = next && next.id ? L.querySelector('.row[data-id="' + CSS.escape(next.id) + '"]') : null;
  if (R0 === R1 && R0) return null;
  const live = !!(PL.el && PL.el.isConnected && PL.row === R0);
  const jump = () => { if (PL.el) plateEnd(); document.querySelectorAll('.row.is-current').forEach((r) => r.classList.remove('is-current')); if (R1) R1.classList.add('is-current'); }; // wie bisher: Auswahl springt
  if (!(anim && R0 && R1) || R0.classList.contains('cont') || R1.classList.contains('cont') || Math.abs(R0.offsetHeight - R1.offsetHeight) > 0.5) return jump;
  const rows = [...L.querySelectorAll('.row')], i0 = rows.indexOf(R0), i1 = rows.indexOf(R1);
  if (Math.abs(i1 - i0) > 40) return jump;
  const Lr = L.getBoundingClientRect(), top = (r) => r.getBoundingClientRect().top - Lr.top - L.clientTop + L.scrollTop;
  const y1 = top(R1), y0 = live ? PL.base + ty(PL.el)[1] : top(R0);
  const geo = live ? null : { left: (R0.getBoundingClientRect().left - Lr.left - L.clientLeft) + 'px', width: R0.offsetWidth + 'px', height: R0.offsetHeight + 'px', background: getComputedStyle(R0).backgroundColor };
  return () => {
    if (!live) { if (PL.el) plateEnd(); const p = document.createElement('i'); p.className = 'rplate'; p.setAttribute('aria-hidden', 'true');
      PL.base = y0; Object.assign(p.style, geo, { top: y0 + 'px' }); L.appendChild(p); PL.el = p; }
    else PL.el.getAnimations().forEach((a) => a.cancel());
    for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) if (!PL.path.has(rows[i])) { rows[i].classList.add('plv'); PL.path.add(rows[i]); } // Karten auf dem Weg: Texte liegen über der Fläche
    R0.classList.remove('is-current', 'plt'); R0.classList.add('plo');
    R1.classList.remove('plo'); R1.classList.add('is-current', 'plt'); PL.row = R1;
    PL.el.style.transform = 'translateY(' + (y1 - PL.base) + 'px)';
    const a = PL.el.animate([{ transform: 'translateY(' + (y0 - PL.base) + 'px)' }, { transform: 'translateY(' + (y1 - PL.base) + 'px)' }], { duration: SWD, easing: SW.sheet }); a.onfinish = () => a.cancel();
    clearTimeout(PL.t); PL.t = setTimeout(plateEnd, SWD + 30);
  };
}
/* Ring im Kalender: gleitet nur in derselben Reihe (Woche fast immer), sonst wie bisher je Tag aus/ein; der kupferne Heute-Ring bewegt sich nie */
function dayPrep(next, anim) {
  const tr = $('sctrack'); if (!tr || !next || !next.date) return null;
  const k = next.date, all = tr.querySelectorAll('.cell, .wday'), vis = tr.children[1];
  if (![...all].some((c) => c.dataset.key === k)) return null; // anderer Zeitraum: renderEntry blättert (Daumenkino/Welle) wie bisher
  const C0 = vis && vis.querySelector('.is-sel'), C1 = vis && vis.querySelector('[data-key="' + k + '"]');
  if (C0 === C1 && C0) return null;
  const flying = tr.querySelector('.rgl'), d0 = C0 && C0.querySelector('.dot'), d1 = C1 && C1.querySelector('.dot');
  const can = anim && d0 && d1 && S.side.mode !== 'year' && !C0.classList.contains('is-now') && !C1.classList.contains('is-now');
  const r0 = can && d0.getBoundingClientRect(), r1 = can && d1.getBoundingClientRect();
  const glide = can && Math.abs(r0.top - r1.top) < 2; // gleiche Reihe
  const dx = glide ? r0.left + (C0.classList.contains('rgl') ? ty(d0, '::before')[0] : 0) - r1.left : 0;
  return () => {
    clearTimeout(dayPrep.t);
    if (flying) { flying.querySelector('.dot').getAnimations({ subtree: true }).forEach((a) => a.cancel()); flying.classList.remove('rgl'); flying.classList.add('rgo'); } // Ring im Flug verschwindet an seiner Stelle, nicht am Start
    if (!glide) { all.forEach((c) => c.classList.toggle('is-sel', c.dataset.key === k)); dayPrep.t = setTimeout(() => tr.querySelectorAll('.rgo').forEach((c) => c.classList.remove('rgo')), 40); return; }
    C0.classList.add('rgo'); C1.classList.add('rgl');
    all.forEach((c) => c.classList.toggle('is-sel', c.dataset.key === k));
    const rd = SW.rd || SWD, a = d1.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], { duration: rd, easing: SW.re || SW.sheet, pseudoElement: '::before' }); a.onfinish = () => a.cancel();
    dayPrep.t = setTimeout(() => tr.querySelectorAll('.rgl, .rgo').forEach((c) => c.classList.remove('rgl', 'rgo')), rd + 30);
  };
}
function deskPick(next, d, anim) { // Rückmeldung im selben Bild wie der Klick: erst messen, dann schreiben
  if (!SW.sheet) { SW.sheet = cssVar('--sheet'); SW.ease = cssVar('--ease'); }
  const src = SW.timer && SW.target ? SW.target : S.cur, seq = anim && next && src ? dnSeq(src.date, next.date) : null; // mehrere Tage: Zahl rollt durch alle dazwischen, der Ring gleitet im selben Takt
  SW.rd = seq ? dnDur(seq) : SWD; SW.re = seq ? DN_EZ : SW.sheet;
  const w = [rowPrep(next, anim), dayPrep(next, anim), anim && next ? dnPrep(partsOf(next).dn, d, seq) : null];
  return () => w.forEach((f) => f && f());
}
/* Teile des Blatts, die aus- und eingeblendet werden */
function swParts() {
  const m = $('eDtm'), b = $('eBody');
  const t = [['wd', $('eWd')], ['mo', m.querySelector('.mo')], ['yr', m.querySelector('.yr')], ['ti', m.querySelector('.ti')]].filter((x) => x[1]);
  const lines = b.classList.contains('mt') ? [b] : [...b.children];
  return { t, lines, imp: $('eImp'), ph: $('ePhotos') };
}
const opa = (el) => (el._swo || el._swi ? +getComputedStyle(el).opacity : 1); // nur Teile in Bewegung nachmessen
function swOut(el, o) {
  if (el._swo) return false;
  if (el._swi) { el._swi.cancel(); el._swi = null; }
  el._swo = el.animate([{ opacity: o }, { opacity: 0 }], { duration: SWO * Math.max(o, 0.3), easing: 'ease-in', fill: 'forwards' }); SW.outs.add(el); return true;
}
function swIn(el, delay, from) {
  if (el._swo) { el._swo.cancel(); el._swo = null; SW.outs.delete(el); }
  if (el._swi) el._swi.cancel();
  const a = el.animate([{ opacity: from == null ? 0 : from }, { opacity: 1 }], { duration: SWI, delay, easing: SW.ease, fill: 'backwards' });
  el._swi = a; a.onfinish = () => { a.cancel(); if (el._swi === a) el._swi = null; };
}
function swSwap() {
  SW.timer = 0; const open = SW.open; SW.open = null; if (!open) return;
  const P = swParts(), was = {}; P.t.forEach(([k, el]) => { was[k] = { txt: el.textContent, out: !!el._swo }; });
  const f = P.lines[0], keep = f && f !== $('eBody') && !f._swo ? f.textContent : null; // Anrede, die stehen geblieben ist
  open(); // Inhalt tauschen (renderEntry)
  SW.outs.forEach((el) => { if (el._swo) { el._swo.cancel(); el._swo = null; } }); SW.outs.clear();
  const Q = swParts(), t = performance.now() - SW.t0;
  Q.t.forEach(([k, el]) => { const w = was[k]; if (!w || w.out || w.txt !== el.textContent) swIn(el, 150 - t); });
  Q.lines.forEach((ln, i) => { if (i === 0 && keep !== null && ln !== $('eBody') && ln.textContent === keep) return; swIn(ln, (i < 2 ? 150 : 200) - t); });
  if (!Q.imp.hidden) swIn(Q.imp, 150 - t);
  swIn(Q.ph, 200 - t);
}
function swDrop() { clearTimeout(SW.timer); SW.timer = 0; SW.open = null; SW.outs.forEach((x) => { if (x._swo) { x._swo.cancel(); x._swo = null; } }); SW.outs.clear(); }
function deskFade(open, id, next) {
  const top = S.stack[S.stack.length - 1];
  if (next === undefined) next = deskNext(id);
  if (!isDesktop() || top !== 'entry') { if (isDesktop()) { swDrop(); deskPick(next, 1, false)(); } open(); return; }
  const curId = S.cur && (S.cur.id || 'draft' + S.cur.date);
  const el = $('entryInner'), rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) { // reduzierte Bewegung: wie bisher kurz überblenden, keine Wege, kein Zählwerk
    if (curId === id && !SW.timer) return;
    swDrop(); deskPick(next, 1, false)(); open();
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: parseFloat(cssVar('--t1')) * 1000 || 160, easing: cssVar('--ease') }); return;
  }
  const from = SW.timer && SW.target ? SW.target : S.cur;
  if (curId === id) { // schon offen – oder während der Ausblende zurück zum offenen Eintrag: zurückholen
    if (!SW.timer) return;
    clearTimeout(SW.timer); SW.timer = 0; SW.open = null;
    const pick = deskPick(S.cur, dirOf(from, S.cur), true), back = [...SW.outs].map((x) => [x, +getComputedStyle(x).opacity]);
    pick(); SW.target = S.cur; back.forEach(([x, o]) => swIn(x, 0, o)); SW.outs.clear(); return;
  }
  // messen …
  const pick = deskPick(next, dirOf(from, next), true), want = next ? partsOf(next) : null, P = swParts(), plan = [];
  P.t.forEach(([k, x]) => plan.push([x, !(want && x.textContent === want[k]), opa(x)]));
  P.lines.forEach((ln, i) => plan.push([ln, !(i === 0 && want && want.first && ln !== $('eBody') && ln.textContent === want.first), opa(ln)])); // gleiche Anrede bleibt stehen
  if (!P.imp.hidden) plan.push([P.imp, true, +getComputedStyle(P.imp).opacity]); // Impuls kann nach dem Losschreiben gedämpft stehen (.wr)
  if (P.ph.childElementCount) plan.push([P.ph, true, opa(P.ph)]);
  // … dann schreiben: Fläche, Ring, Zählwerk im selben Bild wie der Klick, Text blendet aus
  pick(); SW.target = next; SW.t0 = performance.now(); SW.open = open;
  let started = false;
  for (const [x, out, o] of plan) { if (out) { if (swOut(x, o)) started = true; } else if (x._swo) swIn(x, 0, o); }
  if (started || !SW.timer) { clearTimeout(SW.timer); SW.timer = setTimeout(swSwap, SWO); }
}
function switchEntry(dir) { // mit kurzer Ausblende, dann blendet der neue Eintrag von der anderen Seite ein
  const el = $('entryInner');
  if (!adjacentOf(dir)) { el.style.transition = 'transform .28s var(--sheet), opacity .28s var(--sheet)'; el.style.transform = ''; el.style.opacity = ''; setTimeout(() => { el.style.transition = ''; }, 340); return false; }
  if (typing()) document.activeElement.blur();
  if (isDesktop()) { // Mac: dieselbe Überblendung wie beim Klick auf eine Karte
    const c = S.cur, base = SW.timer && SW.target && SW.target.id ? SW.target : c; S.cur = base; const n = adjacentOf(dir); S.cur = c; // schnell hintereinander: vom Ziel aus weiter, nicht vom noch offenen Eintrag
    if (!n) return false;
    if (el.style.transform || el.style.opacity) { el.style.transition = 'transform .28s var(--sheet), opacity .28s var(--sheet)'; el.style.transform = ''; el.style.opacity = ''; clearTimeout(switchEntry.t); switchEntry.t = setTimeout(() => { el.style.transition = ''; }, 340); } // Trackpad: das mitgezogene Blatt gleitet zurück, der Text wechselt an Ort und Stelle
    deskFade(() => { saveCur(true); openEntry(n, dir < 0 ? -1 : 1); }, n.id || 'sw' + Date.now(), n); return true;
  }
  el.style.transition = 'transform .16s cubic-bezier(0.4, 0, 1, 1), opacity .16s linear';
  el.style.transform = 'translate3d(' + (dir > 0 ? -72 : 72) + 'px,0,0)'; el.style.opacity = '0';
  clearTimeout(switchEntry.t);
  switchEntry.t = setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; adjacent(dir); requestAnimationFrame(() => { el.style.transition = ''; }); }, 140);
  return true;
}
