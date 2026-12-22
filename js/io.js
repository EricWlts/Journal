// ZIP lesen, Day-One-Import, Sicherung
'use strict';
/* ---------- ZIP reading (Day One export) ---------- */
async function readZip(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  if (eocd < 0) throw Object.assign(new Error('Keine gültige ZIP-Datei.'), { wrong: true });
  let count = dv.getUint16(eocd + 10, true),
    cd = dv.getUint32(eocd + 16, true);
  if (cd === 0xffffffff || count === 0xffff) {
    // ZIP64
    const loc = eocd - 20;
    if (dv.getUint32(loc, true) === 0x07064b50) {
      const z = Number(dv.getBigUint64(loc + 8, true));
      count = Number(dv.getBigUint64(z + 32, true));
      cd = Number(dv.getBigUint64(z + 48, true));
    }
  }
  const files = new Map();
  const dec = new TextDecoder();
  let p = cd;
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    let csize = dv.getUint32(p + 20, true),
      usize = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true),
      xl = dv.getUint16(p + 30, true),
      cl = dv.getUint16(p + 32, true);
    let off = dv.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nl));
    if (csize === 0xffffffff || usize === 0xffffffff || off === 0xffffffff) {
      // zip64 extra
      let q = p + 46 + nl;
      const qe = q + xl;
      while (q < qe) {
        const id = dv.getUint16(q, true),
          sz = dv.getUint16(q + 2, true);
        if (id === 1) {
          let r = q + 4;
          if (usize === 0xffffffff) {
            usize = Number(dv.getBigUint64(r, true));
            r += 8;
          }
          if (csize === 0xffffffff) {
            csize = Number(dv.getBigUint64(r, true));
            r += 8;
          }
          if (off === 0xffffffff) {
            off = Number(dv.getBigUint64(r, true));
          }
        }
        q += 4 + sz;
      }
    }
    files.set(name, { method, csize, off });
    p += 46 + nl + xl + cl;
  }
  async function get(name) {
    const f = files.get(name);
    if (!f) return null;
    const lnl = dv.getUint16(f.off + 26, true),
      lxl = dv.getUint16(f.off + 28, true);
    const start = f.off + 30 + lnl + lxl;
    const raw = buf.subarray(start, start + f.csize);
    if (f.method === 0) return raw;
    if (f.method !== 8) throw new Error('Nicht unterstützte Komprimierung.');
    const ds = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(ds).arrayBuffer());
  }
  return { names: [...files.keys()], get };
}

/* ---------- Day One conversion ---------- */
function localParts(iso, tz) {
  const d = new Date(iso);
  try {
    const f = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });
    const o = {};
    for (const p of f.formatToParts(d)) o[p.type] = p.value;
    return { date: o.year + '-' + o.month + '-' + o.day, hh: +o.hour, mm: +o.minute };
  } catch (e) {
    return { date: keyOf(d), hh: d.getHours(), mm: d.getMinutes() };
  }
}
function convertDayOne(entry) {
  let text = String(entry.text || '').replace(/\r\n?/g, '\n');
  const photoIds = [];
  text = text.replace(/!\[[^\]]*\]\(dayone-moment:\/\/([^)]+)\)/g, (m, id) => {
    photoIds.push(id);
    return '';
  });
  text = text.replace(/!\[[^\]]*\]\(dayone-moment:\/[^)]*\)/g, '');
  text = text.replace(/\\([\\`*_{}\[\]()#+\-.!>|~])/g, '$1');
  let lines = text.split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  let title = '';
  if (lines.length && /^#{1,6}\s+/.test(lines[0])) {
    title = lines
      .shift()
      .replace(/^#{1,6}\s+/, '')
      .trim();
  }
  // Day One nutzt die erste Zeile als Titel
  else if (lines.length > 1 && lines[0].trim().length <= 100) {
    title = lines
      .shift()
      .replace(/[*_]{1,2}/g, '')
      .trim();
  }
  let body = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+|\s+$/g, '');
  body = body
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1');
  const lp = localParts(entry.creationDate, entry.timeZone);
  const created = new Date(lp.date + 'T' + pad(lp.hh) + ':' + pad(lp.mm) + ':00').toISOString();
  return {
    id: 'dayone-' + entry.uuid,
    date: lp.date,
    created,
    title,
    text: body,
    photos: [],
    source: 'dayone',
    _photoIds: photoIds
  };
}
$('fileDayOne').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  const note = $('noteDayOne');
  try {
    note.textContent = 'Lese die Datei …';
    const zip = await readZip(file);
    const jsons = zip.names.filter(
      (n) =>
        /\.json$/i.test(n) &&
        n.split('/').length <= 2 &&
        !/(^|\/)(photos|videos|audios|pdfs)\//i.test(n) &&
        !/(^|\/)__MACOSX\//.test(n)
    );
    if (!jsons.length)
      throw Object.assign(new Error('In der ZIP-Datei wurde keine Day-One-JSON-Datei gefunden.'), { wrong: true });
    const photoFiles = new Map(); // md5 -> name
    for (const n of zip.names) {
      const m = n.match(/(?:^|\/)photos\/([0-9a-f]{32})\.([a-z0-9]+)$/i);
      if (m) photoFiles.set(m[1].toLowerCase(), n);
    }
    let nEntries = 0,
      nPhotos = 0;
    const all = [];
    for (const jn of jsons) {
      const data = JSON.parse(new TextDecoder().decode(await zip.get(jn)));
      for (const de of data.entries || []) {
        if (!de.uuid || !de.creationDate) continue;
        all.push({ de, e: convertDayOne(de) });
      }
    }
    let i = 0;
    const batch = [];
    for (const { de, e } of all) {
      i++;
      if (i % 25 === 0) note.textContent = 'Übernehme Eintrag ' + i + ' von ' + all.length + ' …';
      const byIdent = new Map((de.photos || []).map((p) => [p.identifier, p]));
      const order = e._photoIds.length ? e._photoIds.map((id) => byIdent.get(id)).filter(Boolean) : de.photos || [];
      for (const p of order) {
        const fname = p.md5 && photoFiles.get(String(p.md5).toLowerCase());
        if (!fname) continue;
        const bytes = await zip.get(fname);
        const ext = fname.split('.').pop().toLowerCase();
        const type =
          ext === 'png' ? 'image/png' : ext === 'heic' ? 'image/heic' : ext === 'gif' ? 'image/gif' : 'image/jpeg';
        const pid = 'p-' + p.md5;
        await DB.put('photos', { id: pid, blob: new Blob([bytes], { type }), type });
        e.photos.push(pid);
        nPhotos++;
      }
      delete e._photoIds;
      if (!e.title && !e.text && !e.photos.length) continue;
      batch.push(e);
      nEntries++;
    }
    await saveCur();
    // schon importiert und danach hier geändert oder gelöscht: nicht mit dem alten Stand überschreiben
    const mine = (b) => {
      const l = Sync.find(b.id);
      return !!l && (!!l.deleted || (l.modified || l.created) > b.created);
    };
    const take = batch.filter((b) => !mine(b)),
      kept = batch.length - take.length;
    nEntries -= kept;
    for (const b of take) b.modified = b.modified || b.created;
    await takeAll(take);
    note.textContent =
      nEntries +
      (nEntries === 1 ? ' Eintrag' : ' Einträge') +
      ' und ' +
      nPhotos +
      (nPhotos === 1 ? ' Foto' : ' Fotos') +
      ' übernommen.' +
      (kept
        ? ' ' + kept + (kept === 1 ? ' Eintrag' : ' Einträge') + ' von dir geändert oder gelöscht – so gelassen.'
        : '');
    renderAbout();
    toast('Import fertig');
  } catch (err) {
    logErr(err);
    if (err && (err.wrong || err instanceof SyntaxError))
      note.innerHTML = troubleHTML(
        'Diese Datei ist keine Day-One-Sicherung (ZIP mit JSON).',
        'Andere Datei wählen',
        'pickfile:fileDayOne'
      );
    else note.textContent = 'Das hat nicht geklappt: ' + (err && err.message ? err.message : err);
  }
});

/* ---------- backup ---------- */
const blobToB64 = (b) =>
  new Promise((res) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.readAsDataURL(b);
  });
async function exportBackup() {
  const note = $('noteBackup');
  note.textContent = 'Erstelle Sicherung …';
  const photos = await DB.all('photos');
  const out = [];
  for (const p of photos) out.push({ id: p.id, type: p.type, data: await blobToB64(p.blob) });
  const json = JSON.stringify({
    app: 'journal',
    version: 1,
    exported: new Date().toISOString(),
    entries: S.entries.concat(S.trash || []), // der Papierkorb gehört dazu (bleibt beim Laden Papierkorb)
    photos: out
  });
  const name = 'journal-sicherung-' + keyOf(new Date()) + '.json';
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try {
      await navigator.share({ files: [file], title: name });
      note.textContent = 'Sicherung erstellt.';
      return;
    } catch (e) {
      if (e.name === 'AbortError') {
        note.textContent = '';
        return;
      }
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  note.textContent = 'Sicherung gespeichert: ' + name;
}
/* ---------- Markdown-Export (ZIP, eigener Schreiber) ---------- */
const CRC_T = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (u) => {
  let c = 0xffffffff;
  for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
async function deflateRaw(u) {
  const cs = new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(cs).arrayBuffer());
}
// files: [{ name, data: Uint8Array, date: Date, deflate: bool }] → Blob
async function makeZip(files) {
  const enc = new TextEncoder(),
    parts = [],
    cen = [];
  let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name),
      crc = crc32(f.data);
    let body = f.data,
      method = 0;
    if (f.deflate && typeof CompressionStream === 'function' && f.data.length > 64) {
      const z = await deflateRaw(f.data);
      if (z.length < f.data.length) {
        body = z;
        method = 8;
      }
    }
    const d = f.date,
      dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff,
      dd = (((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true);
    lh.setUint16(8, method, true);
    lh.setUint16(10, dt, true);
    lh.setUint16(12, dd, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, body.length, true);
    lh.setUint32(22, f.data.length, true);
    lh.setUint16(26, nm.length, true);
    parts.push(lh, nm, body);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, method, true);
    ch.setUint16(12, dt, true);
    ch.setUint16(14, dd, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, body.length, true);
    ch.setUint32(24, f.data.length, true);
    ch.setUint16(28, nm.length, true);
    ch.setUint32(42, off, true);
    cen.push(ch, nm);
    off += 30 + nm.length + body.length;
  }
  let cs = 0;
  for (const c of cen) cs += c.byteLength;
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, cs, true);
  e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, e], { type: 'application/zip' });
}
// Frage des Eintrags als Zitat über dem Text (Quelle auf eigener Zeile)
const promptMd = (e) => {
  const p = promptOf(e);
  return p ? '> *' + p.text + '*' + (p.source ? '  \n> – ' + p.source : '') + '\n\n' : '';
};
async function exportMarkdown() {
  const note = $('noteMd');
  note.textContent = 'Erstelle Markdown …';
  try {
    const enc = new TextEncoder(),
      files = [],
      used = new Set(),
      list = S.entries
        .filter((e) => !e.deleted)
        .slice()
        .sort((a, b) => (a.created + a.id > b.created + b.id ? 1 : -1));
    const photos = new Map();
    for (const p of await DB.all('photos')) photos.set(p.id, p);
    const taken = new Set();
    let n = 0;
    for (const e of list) {
      const c = new Date(e.created),
        when = isNaN(c) ? parseKey(e.date) : c;
      const base = e.date + ' ' + pad(when.getHours()) + '-' + pad(when.getMinutes());
      let name = base + '.md',
        k = 2;
      while (used.has(name.toLowerCase())) name = base + ' (' + k++ + ').md';
      used.add(name.toLowerCase());
      const day = parseKey(e.date);
      let md =
        '# ' +
        WDLONG[day.getDay()] +
        ', ' +
        day.getDate() +
        '. ' +
        MONTHS[day.getMonth()] +
        ' ' +
        day.getFullYear() +
        '\n\n' +
        promptMd(e) +
        fullOf(e).replace(/\u2028/g, '  \n'); // Umschalt+Enter = harter Zeilenumbruch in Markdown
      const lines = [];
      for (const pid of e.photos || []) {
        const p = photos.get(pid);
        if (!p) continue;
        const u = new Uint8Array(await p.blob.arrayBuffer()),
          t = p.type || sniffType(u);
        const ext = /png/.test(t)
          ? 'png'
          : /gif/.test(t)
            ? 'gif'
            : /hei[cf]/.test(t)
              ? 'heic'
              : /webp/.test(t)
                ? 'webp'
                : 'jpg';
        const fn = String(pid).replace(/[^\w.-]+/g, '_') + '.' + ext;
        if (!taken.has(fn)) {
          taken.add(fn);
          files.push({ name: 'Fotos/' + fn, data: u, date: when, deflate: false });
        }
        lines.push('![](Fotos/' + fn + ')');
        if (++n % 5 === 0) {
          note.textContent = 'Erstelle Markdown … ' + n + ' Fotos';
          await new Promise((r) => setTimeout(r));
        }
      }
      if (lines.length) md += '\n\n' + lines.join('\n');
      files.push({ name, data: enc.encode(md + '\n'), date: when, deflate: true });
    }
    const zname = 'Journal-Markdown-' + keyOf(new Date()) + '.zip',
      file = new File([await makeZip(files)], zname, { type: 'application/zip' });
    if (
      navigator.canShare &&
      navigator.canShare({ files: [file] }) &&
      /iPhone|iPad|Android/i.test(navigator.userAgent)
    ) {
      try {
        await navigator.share({ files: [file], title: zname });
        note.textContent = 'Markdown erstellt.';
        return;
      } catch (e) {
        if (e.name === 'AbortError') {
          note.textContent = '';
          return;
        }
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = zname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    note.textContent = list.length + (list.length === 1 ? ' Eintrag' : ' Einträge') + ' gespeichert: ' + zname;
  } catch (err) {
    logErr(err, 'Markdown');
    note.textContent = 'Das hat nicht geklappt: ' + (err && err.message ? err.message : err);
  }
}
/* ---------- Fehlerprotokoll ---------- */
const readErrLog = () => {
  try {
    return JSON.parse(localStorage.getItem('journal.errlog') || '[]');
  } catch (e) {
    return [];
  }
};
function renderErrLog() {
  const el = $('errCount');
  if (!el) return;
  const n = readErrLog().length;
  if (n) {
    el.textContent = n + (n === 1 ? ' Fehler gemerkt' : ' Fehler gemerkt');
    el.classList.remove('none');
    el.style.fontStyle = '';
  } else {
    el.textContent = 'Keine Fehler.';
    el.style.fontStyle = 'italic';
  }
}
async function copyErrLog() {
  let ver = '';
  try {
    ver =
      (await caches.keys())
        .filter((k) => /^journal-v/.test(k))
        .sort()
        .pop() || '';
  } catch (e) {}
  const txt = ['Journal ' + (ver || 'Version unbekannt') + ' · ' + navigator.userAgent]
    .concat(readErrLog().map((r) => r.t + ' ' + r.m))
    .join('\n');
  try {
    await navigator.clipboard.writeText(txt);
    toast('Fehlerprotokoll kopiert');
  } catch (e) {
    const t = document.createElement('textarea');
    t.value = txt;
    document.body.appendChild(t);
    t.select();
    try {
      document.execCommand('copy');
      toast('Fehlerprotokoll kopiert');
    } catch (x) {
      toast('Kopieren nicht möglich');
    }
    t.remove();
  }
}
// Bestätigung: nutzt das vorhandene #confirm mit eigenem Text und eigenem Knopf
let backupAsk = null;
function askBackupConfirm(text) {
  return new Promise((resolve) => {
    if (backupAsk) backupAsk(false);
    const c = $('confirm'),
      t = $('cTitle'),
      p = $('cText'),
      ok = c.querySelector('[data-act="confirmdel"]');
    const old = { t: t.textContent, p: p.textContent, b: ok.textContent };
    t.textContent = 'Sicherung laden?';
    p.textContent = text;
    ok.textContent = 'Übernehmen';
    const done = (v) => {
      c.removeEventListener('click', onClick, true);
      backupAsk = null;
      setTimeout(() => {
        t.textContent = old.t;
        ok.textContent = old.b;
      }, 500);
      resolve(v);
    };
    const onClick = (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'confirmdel') {
        ev.stopPropagation();
        ev.preventDefault();
        closeConfirm();
        done(true);
      } else if (b.dataset.act === 'canceldel') done(false);
    };
    backupAsk = done;
    c.addEventListener('click', onClick, true);
    c.hidden = false;
    void c.offsetWidth;
    c.classList.add('show');
    setTimeout(() => {
      const x = c.querySelector('[data-act="canceldel"].btn');
      if (x) x.focus({ preventScroll: true });
    }, 60);
  });
}
$('fileBackup').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  const note = $('noteBackup');
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'journal' || !Array.isArray(data.entries))
      throw Object.assign(new Error('Das ist keine Sicherung dieser App.'), { wrong: true });
    note.textContent = 'Lade Sicherung …';
    await saveCur(); // gerade Geschriebenes zählt mit seiner echten Zeit
    const local = new Map();
    for (const x of S.entries.concat(Array.isArray(S.trash) ? S.trash : [])) local.set(x.id, x);
    const take = [];
    let nNew = 0,
      nNewer = 0;
    for (const b of data.entries) {
      if (!b || !b.id) continue;
      b.modified = b.modified || b.created;
      const l = local.get(b.id);
      if (!l) {
        take.push(b);
        nNew++;
      } else if ((b.modified || 0) > (l.modified || 0)) {
        take.push(b);
        nNewer++;
      }
    }
    if (!take.length) {
      note.textContent = '';
      toast('Nichts Neues in der Sicherung');
      return;
    }
    const keep = data.entries.length - take.length;
    const go = await askBackupConfirm(
      take.length +
        (take.length === 1 ? ' Eintrag' : ' Einträge') +
        ' übernehmen? ' +
        nNew +
        (nNew === 1 ? ' neuer' : ' neue') +
        ', ' +
        nNewer +
        (nNewer === 1 ? ' neuere Fassung' : ' neuere Fassungen') +
        '. ' +
        keep +
        ' bleiben unverändert.'
    );
    if (!go) {
      note.textContent = '';
      return;
    }
    note.textContent = 'Lade Sicherung …';
    for (const p of data.photos || []) {
      const bin = atob(p.data);
      const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      await DB.put('photos', { id: p.id, type: p.type, blob: new Blob([u], { type: p.type }) });
    }
    await takeAll(take);
    note.textContent = take.length + (take.length === 1 ? ' Eintrag' : ' Einträge') + ' übernommen.';
    toast('Sicherung geladen');
    renderAbout();
  } catch (err) {
    if (err && (err.wrong || err instanceof SyntaxError))
      note.innerHTML = troubleHTML(
        'Diese Datei ist keine Journal-Sicherung.',
        'Andere Datei wählen',
        'pickfile:fileBackup'
      );
    else note.textContent = 'Das hat nicht geklappt: ' + (err.message || err);
  }
});
async function renderAbout() {
  syncHint();
  renderErrLog();
  let ver = '';
  try {
    ver = ((await (await fetch('sw.js', { cache: 'no-cache' })).text()).match(/journal-v(\d+)/) || [])[1] || '';
  } catch (e) {} /* eine Quelle: VERSION in sw.js */
  $('about').textContent = 'Journal' + (ver ? ' · Version ' + ver : '');
  if (Sync.on()) {
    $('syncToken').placeholder = 'Gespeichert – nur zum Ändern neu eingeben';
  }
  if (!Sync.on()) Sync.status('Noch nicht verbunden – Schlüssel eintragen, dann „Jetzt abgleichen“.');
  else if (!(Sync.meta && Sync.meta.last)) Sync.status('Noch kein Abgleich.');
  if (Sync.meta && Sync.meta.last && Sync.on() && !Sync.busy)
    Sync.status(
      'Stand des letzten Abgleichs: ' +
        new Date(Sync.meta.last).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })
    );
}
