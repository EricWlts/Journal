// Abgleich mit GitHub (Sync, applyRemote)
'use strict';
/* ---------- Abgleich über ein privates GitHub-Repository ---------- */
async function pool(items, n, fn) {
  let i = 0;
  const run = async () => {
    while (i < items.length) {
      const k = i++;
      await fn(items[k]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, run));
}
const b64ToBytes = (b64) => {
  const bin = atob(b64.replace(/\s/g, ''));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
};
const cleanEntry = (e) =>
  Object.assign(
    {
      id: e.id,
      date: e.date,
      created: e.created,
      modified: e.modified || e.created,
      title: e.title || '',
      text: e.text || '',
      photos: e.photos || [],
      source: e.source || 'app'
    },
    e.wx ? { wx: e.wx } : {},
    e.sun ? { sun: e.sun } : {},
    promptField(e) ? { prompt: promptField(e) } : {},
    e.deleted ? { deleted: e.deleted } : {}
  );
const deviceName = () =>
  /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Mac/.test(navigator.userAgent) ? 'Mac' : 'Gerät';
function sniffType(u) {
  if (u[0] === 0x89 && u[1] === 0x50) return 'image/png';
  if (u[0] === 0x47 && u[1] === 0x49) return 'image/gif';
  if (u[4] === 0x66 && u[5] === 0x74 && u[6] === 0x79 && u[7] === 0x70) return 'image/heic';
  return 'image/jpeg';
}
const sinceText = (t) => {
  // „Seit gestern 21:40“
  const d = new Date(t),
    hm = pad(d.getHours()) + ':' + pad(d.getMinutes()),
    n = Math.round((parseKey(keyOf(new Date())) - parseKey(keyOf(d))) / 864e5);
  return n <= 0
    ? 'Seit heute ' + hm
    : n === 1
      ? 'Seit gestern ' + hm
      : n < 7
        ? 'Seit ' + WDLONG[d.getDay()] + ' ' + hm
        : 'Seit ' + d.getDate() + '. ' + MONTHS[d.getMonth()];
};
/* leises Zeichen am Regler-Symbol + klarer Satz in Einstellungen › Abgleich */
function syncHint() {
  const h = Sync.health(),
    dot = $('syncDot'),
    btn = dot && dot.closest('.setbtn'),
    w = $('syncWarn');
  if (dot) {
    dot.classList.toggle('on', !!h);
    dot.dataset.kind = h ? h.kind : '';
  }
  if (btn) btn.setAttribute('aria-label', h ? 'Einstellungen – ' + h.text : 'Einstellungen');
  if (w) {
    const k = h ? h.kind : Sync.on() && !navigator.onLine ? 'offline' : '';
    const html =
      k === 'offline'
        ? troubleHTML('Gerade kein Netz. Deine Einträge sind sicher auf diesem Gerät.', 'Erneut versuchen', 'syncretry')
        : k === '401'
          ? troubleHTML(
              'Der Zugangsschlüssel ist abgelaufen. Erstelle auf GitHub einen neuen und füge ihn hier ein.',
              'Schlüssel ersetzen',
              'keyreplace'
            )
          : '';
    w.hidden = !h && !k;
    if (html) {
      if (w.dataset.k !== k) w.innerHTML = html;
    } else {
      w.textContent = h ? h.text : '';
    }
    w.dataset.k = html ? k : '';
  }
}
const Sync = {
  cfg: null,
  meta: { shas: {}, deletes: [], last: null, head: null, init: false },
  busy: false,
  again: false,
  timer: null,
  remote: new Map(),
  uploading: new Set(),
  load() {
    try {
      this.cfg = JSON.parse(localStorage.getItem('journal.sync') || 'null');
    } catch (e) {
      this.cfg = null;
    }
    try {
      const m = JSON.parse(localStorage.getItem('journal.syncmeta') || 'null');
      if (m) this.meta = Object.assign(this.meta, m);
    } catch (e) {}
  },
  saveMeta() {
    try {
      localStorage.setItem('journal.syncmeta', JSON.stringify(this.meta));
    } catch (e) {}
  },
  on() {
    return !!(this.cfg && this.cfg.repo && this.cfg.token);
  },
  status(msg) {
    const n = $('noteSync');
    if (n) n.textContent = msg;
  },
  branch() {
    return (this.cfg && this.cfg.branch) || 'main';
  },
  // auch ohne bekannten sha vormerken (Upload kann noch laufen)
  markDeleted(id) {
    if (!this.meta.deletes.includes(id)) {
      this.meta.deletes.push(id);
      this.saveMeta();
    }
  },
  all() {
    return S.entries.concat(S.trash);
  },
  find(id) {
    return S.entries.find((x) => x.id === id) || S.trash.find((x) => x.id === id);
  },
  prune() {
    // vorgemerkte Löschungen vergessen, wenn die Datei remote fehlt und kein Upload mehr aussteht
    const keep = this.meta.deletes.filter(
      (id) =>
        this.remote.has('entries/' + id + '.json') || this.uploading.has(id) || (this.find(id) && this.find(id)._dirty)
    );
    if (keep.length !== this.meta.deletes.length) {
      this.meta.deletes = keep;
      this.saveMeta();
    }
  },
  soon(ms) {
    if (!this.on()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), ms == null ? 2500 : ms);
  },
  // Antwortet GitHub gar nicht, wird abgebrochen (60 s, beim Hochladen 3 min) – sonst bliebe der Abgleich bis zum Neuladen „beschäftigt“
  waitMs: [60000, 180000],
  async api(path, opts = {}) {
    const ac = new AbortController(),
      t = setTimeout(() => ac.abort(), this.waitMs[opts.body ? 1 : 0]);
    try {
      return await this.ask(path, opts, ac.signal);
    } finally {
      clearTimeout(t);
    }
  },
  async ask(path, opts, signal) {
    const r = await fetch('https://api.github.com/repos/' + this.cfg.repo + path, {
      method: opts.method || 'GET',
      cache: 'no-store',
      signal,
      headers: Object.assign(
        {
          Authorization: 'Bearer ' + this.cfg.token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        },
        opts.body ? { 'Content-Type': 'application/json' } : {}
      ),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    if (!r.ok) {
      const err = new Error('GitHub ' + r.status);
      err.status = r.status;
      try {
        err.detail = (await r.json()).message;
      } catch (e) {}
      throw err;
    }
    return r.status === 204 ? null : await r.json();
  },
  kindOf(e) {
    return !navigator.onLine || e instanceof TypeError
      ? 'offline'
      : e.status === 401
        ? '401'
        : e.status === 403
          ? '403'
          : e.status === 404
            ? '404'
            : 'other';
  },
  // Zustand für das leise Zeichen: null = alles gut, sonst { kind, text }
  health() {
    if (!this.on()) return null;
    const m = this.meta,
      last = m.last ? Date.parse(m.last) : 0,
      old = !!last && Date.now() - last > 864e5;
    const kind = m.err ? m.err.kind : old ? (navigator.onLine ? 'old' : 'offline') : null;
    if (!kind) return null;
    const since = last ? sinceText(last) + ' nicht abgeglichen.' : 'Noch nicht abgeglichen.';
    const text = {
      offline: 'Gerade kein Netz. Deine Einträge sind sicher auf diesem Gerät.',
      401: 'Der Zugangsschlüssel ist abgelaufen. Erstelle auf GitHub einen neuen und füge ihn unten ein.',
      403: 'Der Zugangsschlüssel hat keinen Zugriff auf das Repository. Prüfe auf GitHub, ob „Contents: Read and write“ gesetzt ist.',
      404: 'Das Repository wurde nicht gefunden. Prüfe unten die Schreibweise (Konto/Name).',
      other: since + ' Die App versucht es von selbst noch einmal.',
      old: since + ' Tippe unten auf „Jetzt abgleichen“.'
    }[kind];
    return { kind, text };
  },
  errorText(e) {
    if (!navigator.onLine) return 'Offline – der Abgleich läuft, sobald wieder Internet da ist.';
    if (e.status === 401) return 'Der Zugangsschlüssel ist ungültig oder abgelaufen.';
    if (e.status === 403)
      return 'Kein Zugriff. Der Schlüssel braucht für dieses Repository „Contents: Read and write“.';
    if (e.status === 404) return 'Repository nicht gefunden. Schreibweise prüfen: Konto/Name.';
    return 'Abgleich hat nicht geklappt' + (e.detail ? ': ' + e.detail : e.message ? ': ' + e.message : '.');
  },
  async connect(repo, token) {
    repo = String(repo || '')
      .trim()
      .replace(/^https?:\/\/github\.com\//, '')
      .replace(/\.git$/, '')
      .replace(/\/$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
      this.status('Bitte das Repository als Konto/Name eingeben, z. B. EricWlts/journal-daten.');
      return;
    }
    token = String(token || '').trim() || (this.cfg && this.cfg.repo === repo ? this.cfg.token : '');
    if (!token) {
      this.status('Bitte den Zugangsschlüssel einfügen.');
      return;
    }
    const changedRepo = !this.cfg || this.cfg.repo !== repo;
    this.cfg = { repo, token, branch: 'main' };
    try {
      localStorage.setItem('journal.sync', JSON.stringify(this.cfg));
    } catch (e) {}
    if (changedRepo) {
      this.meta = { shas: {}, deletes: [], last: null, head: null, init: false };
      this.remote = new Map();
      this.saveMeta();
    }
    $('syncToken').value = '';
    $('syncToken').placeholder = 'Gespeichert – nur zum Ändern neu eingeben';
    this.status('Verbinde …');
    await this.run(true);
    renderAbout();
  },
  async head() {
    try {
      const sha = (await this.api('/git/ref/heads/' + this.branch())).object.sha;
      // Der Baum eines Commits ändert sich nie: nur bei neuem Stand nachfragen (sonst zwei Anfragen je Abgleich, alle 30 s)
      if (!this.headSeen || this.headSeen.commit !== sha)
        this.headSeen = { commit: sha, tree: (await this.api('/git/commits/' + sha)).tree.sha };
      return { ...this.headSeen };
    } catch (e) {
      if (e.status === 409 || e.status === 404) return null;
      throw e;
    }
  },
  async ensureRepo() {
    let h = await this.head();
    if (h) return h;
    await this.api('/contents/LIESMICH.md', {
      method: 'PUT',
      body: { message: 'Journal-Daten anlegen', content: btoa('Daten der Journal-App. Bitte nicht von Hand ändern.\n') }
    });
    h = await this.head();
    if (!h) throw new Error('Repository konnte nicht vorbereitet werden.');
    return h;
  },
  async run(verbose) {
    if (!this.on()) return;
    if (!navigator.onLine) {
      if (!this.meta.err) {
        this.meta.err = { kind: 'offline', at: new Date().toISOString() };
        this.saveMeta();
      }
      if (verbose) this.status(this.errorText({}));
      syncHint();
      return;
    }
    if (this.busy) {
      this.again = true;
      return;
    }
    this.busy = true;
    try {
      await this.cycle(verbose);
      if (await promptBackfill()) this.again = true; // nachgetragene Fragen gehen gleich mit hoch
      this.meta.last = new Date().toISOString();
      this.meta.err = null;
      this.saveMeta();
      this.status(
        'Abgeglichen · ' +
          new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) +
          ' · ' +
          S.entries.length +
          ' Einträge'
      );
    } catch (e) {
      logErr(e);
      this.meta.err = { kind: this.kindOf(e), at: new Date().toISOString() };
      this.saveMeta();
      this.status(this.errorText(e));
      if (verbose) toast('Abgleich fehlgeschlagen');
    } finally {
      this.busy = false;
      this.uploading = new Set();
      syncHint();
      if (this.again) {
        this.again = false;
        this.soon(400);
      }
    }
  },
  async cycle(verbose) {
    let h = await this.ensureRepo();
    if (h.commit !== this.meta.head || !this.remote.size || !this.meta.init) await this.pull(h);
    if (!this.meta.init) {
      // erster Abgleich: alles hochladen, was dort noch fehlt
      for (const e of this.all()) if (!this.remote.has('entries/' + e.id + '.json')) e._dirty = true;
      this.meta.init = true;
      this.saveMeta();
    }
    await purgeTrash();
    this.prune();
    if (!this.all().some((e) => e._dirty) && !this.meta.deletes.length) return;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await this.push(h);
        return;
      } catch (e) {
        if (e.status !== 422 && e.status !== 409) throw e;
        h = await this.head();
        await this.pull(h);
      }
    }
  },
  async pull(h) {
    const tree = await this.api('/git/trees/' + h.tree + '?recursive=1');
    this.remote = new Map();
    for (const it of tree.tree) if (it.type === 'blob') this.remote.set(it.path, it.sha);
    const changed = [];
    for (const [path, sha] of this.remote)
      if (path.startsWith('entries/') && path.endsWith('.json') && this.meta.shas[path] !== sha)
        changed.push([path, sha]);
    const updated = [],
      seen = []; // erst als bekannt merken, wenn der Inhalt wirklich gespeichert ist – sonst käme eine verpasste Fassung nie wieder
    let done = 0;
    await pool(changed, 6, async ([path, sha]) => {
      const b = await this.api('/git/blobs/' + sha);
      const r = JSON.parse(new TextDecoder().decode(b64ToBytes(b.content)));
      const local = this.find(r.id);
      if (!(local && ownChange(local) && (local.modified || '') >= (r.modified || ''))) updated.push(r);
      // Fall B: eigene Fassung ist neuer und wird gleich hochgeladen – die fremde bei verschiedenem Inhalt in den Papierkorb
      else if (sigOf(local) !== sigOf(r)) await keepLoser(r);
      seen.push([path, sha]);
      if (++done % 25 === 0) this.status('Lade Einträge … ' + done + ' von ' + changed.length);
    });
    const removed = [],
      known = Object.keys(this.meta.shas),
      lost = known.filter((path) => !this.remote.has(path));
    /* Fehlt auf einmal mehr als die Hälfte, hat niemand einzeln gelöscht: das Daten-Repository wurde geleert oder neu angelegt. Dann nichts
       vom Gerät nehmen, sondern alles wieder hochladen. (Gelöschtes reist sonst als `deleted` mit; Dateien verschwinden erst nach 30 Tagen.) */
    const wiped = lost.length >= 5 && lost.length > known.length / 2;
    for (const path of lost) {
      const local = this.find(path.slice(8, -5));
      if (local && wiped) local._dirty = true;
      else if (local && !ownChange(local)) removed.push(local.id);
    }
    if (wiped) {
      await DB.putMany(
        'entries',
        this.all().filter((e) => e._dirty)
      );
      toast('Im Daten-Repository fehlten Einträge – sie werden wieder hochgeladen', { ms: 5200 });
    }
    if (updated.length || removed.length) await applyRemote(updated, removed);
    for (const path of lost) delete this.meta.shas[path];
    for (const [path, sha] of seen) this.meta.shas[path] = sha;
    this.meta.head = h.commit;
    this.saveMeta();
  },
  async push(h) {
    const dirty = this.all().filter((e) => e._dirty);
    // erster Upload dieses Eintrags
    const fresh = dirty.filter(
      (e) => !e.deleted && !this.meta.shas['entries/' + e.id + '.json'] && !this.remote.has('entries/' + e.id + '.json')
    );
    const dels = this.meta.deletes.filter(
      (id) => this.remote.has('entries/' + id + '.json') && !dirty.some((e) => e.id === id)
    );
    const stamp = (e) => e.modified + '|' + (e.deleted || '');
    const snap = new Map(dirty.map((e) => [e.id, stamp(e)]));
    this.uploading = new Set(dirty.map((e) => e.id));
    const photoIds = [...new Set(dirty.flatMap((e) => e.photos || []))].filter(
      (pid) => !this.remote.has('photos/' + pid)
    );
    const items = [];
    let n = 0;
    await pool(photoIds, 3, async (pid) => {
      const p = await DB.get('photos', pid);
      if (!p) return;
      const b = await this.api('/git/blobs', {
        method: 'POST',
        body: { content: await blobToB64(p.blob), encoding: 'base64' }
      });
      items.push({ path: 'photos/' + pid, mode: '100644', type: 'blob', sha: b.sha });
      if (++n % 5 === 0 || n === photoIds.length) this.status('Lade Fotos hoch … ' + n + ' von ' + photoIds.length);
    });
    for (const e of dirty)
      items.push({
        path: 'entries/' + e.id + '.json',
        mode: '100644',
        type: 'blob',
        content: JSON.stringify(cleanEntry(e), null, 1)
      });
    for (const id of dels) items.push({ path: 'entries/' + id + '.json', mode: '100644', type: 'blob', sha: null });
    if (!items.length) {
      this.uploading = new Set();
      this.prune();
      return;
    }
    if (dirty.length > 20) this.status('Lade ' + dirty.length + ' Einträge hoch …');
    const tree = await this.api('/git/trees', { method: 'POST', body: { base_tree: h.tree, tree: items } });
    const msg =
      [
        dirty.length ? dirty.length + (dirty.length === 1 ? ' Eintrag' : ' Einträge') : '',
        dels.length ? dels.length + ' gelöscht' : ''
      ]
        .filter(Boolean)
        .join(', ') +
      ' · ' +
      deviceName();
    const commit = await this.api('/git/commits', {
      method: 'POST',
      body: { message: msg, tree: tree.sha, parents: [h.commit] }
    });
    await this.api('/git/refs/heads/' + this.branch(), { method: 'PATCH', body: { sha: commit.sha, force: false } });
    const nt = await this.api('/git/trees/' + tree.sha + '?recursive=1');
    this.remote = new Map();
    for (const it of nt.tree) if (it.type === 'blob') this.remote.set(it.path, it.sha);
    for (const e of dirty) {
      const path = 'entries/' + e.id + '.json';
      if (this.remote.has(path)) this.meta.shas[path] = this.remote.get(path);
      // in der Zwischenzeit geändert? Dann beim nächsten Mal
      if (stamp(e) === snap.get(e.id)) {
        e._dirty = false;
        await DB.put('entries', e);
      }
    }
    for (const id of dels) delete this.meta.shas['entries/' + id + '.json'];
    this.meta.deletes = this.meta.deletes.filter((id) => !dels.includes(id));
    this.meta.head = commit.sha;
    this.uploading = new Set();
    this.prune();
    this.saveMeta();
  },
  async fetchPhoto(pid) {
    if (!this.on()) return null;
    const sha = this.remote.get('photos/' + pid);
    if (!sha) return null;
    try {
      const b = await this.api('/git/blobs/' + sha);
      const u = b64ToBytes(b.content);
      const p = { id: pid, type: sniffType(u), blob: new Blob([u], { type: sniffType(u) }) };
      await DB.put('photos', p);
      return p;
    } catch (e) {
      return null;
    }
  }
};
/* Konflikt (abgleich-11): beide Seiten seit dem letzten gemeinsamen Stand geändert, Inhalt verschieden.
   Es gewinnt weiter die zuletzt geänderte Fassung; die unterlegene bleibt als eigene Kopie 30 Tage im Papierkorb.
   Fotos bleiben verknüpft (gleiche IDs, keine Kopie der Bilddaten; der Papierkorb löscht nie Fotos).
   Jede unterlegene Fassung (id + modified) wird nur einmal abgelegt, auch bei wiederholtem Abgleich. */
// `_dirty: 'frage'` heißt: nur die Frage wurde nachgetragen oder gerettet. Das muss hochgeladen werden, ist aber keine eigene Änderung – eine fremde
// Fassung gewinnt dann ohne Kopie im Papierkorb
const ownChange = (e) => !!e._dirty && e._dirty !== 'frage';
async function keepLoser(e) {
  const key = e.id + '|' + (e.modified || ''),
    kept = Sync.meta.kept || (Sync.meta.kept = []);
  if (kept.includes(key)) return null;
  const now = new Date().toISOString();
  let id = e.id + '-k' + Date.now();
  while (Sync.find(id)) id += '1';
  const c = Object.assign(cleanEntry(e), { id, deleted: now, source: 'konflikt', _dirty: true });
  c._savedSig = sigOf(c);
  try {
    await DB.put('entries', c);
  } catch (err) {
    logErr(err);
    return null;
  }
  S.trash.push(c);
  kept.push(key);
  if (kept.length > 300) kept.splice(0, kept.length - 300);
  Sync.saveMeta();
  // ein Hinweis je Abgleich
  clearTimeout(keepLoser.t);
  keepLoser.t = setTimeout(() => toast('Zwei Fassungen – die andere liegt im Papierkorb'), 0);
  return c;
}
/* frage-15 · „Ich habe getippt“ oder „von außen geändert“? Allein die Schreibmarke im Blatt zählt nicht als Schreiben (am Mac steht sie immer
   dort – früher verlor deshalb die neuere Fassung vom iPhone gegen das nur offen stehende Blatt).
   Es schreibt, wer Ungespeichertes hat, gerade speichert oder in den letzten Sekunden getippt hat. */
const WRITE_MS = 5000;
const isWriting = (e) =>
  isSaving(e) ||
  !!e._unsaved ||
  (e._savedSig !== undefined && sigOf(e) !== e._savedSig) ||
  (e === S.cur && !!S.typed && S.typed.e === e && performance.now() - S.typed.t < WRITE_MS);
// Eine Fassung von außen (Abgleich, Sicherung, Import) übernehmen. Das Objekt behält seine Identität: offenes Blatt, Suchtreffer und Liste
// zeigen weiter auf denselben Eintrag – sonst schriebe das offene Blatt danach in eine abgehängte, alte Fassung
function takeIn(r, dirty) {
  const old = Sync.find(r.id),
    before = old ? sigOf(old) : '',
    t = old ? Object.assign(old, r) : r;
  if (!r.deleted) delete t.deleted;
  delete t._unsaved;
  t._dirty = dirty;
  t._savedSig = sigOf(t);
  S.entries = S.entries.filter((x) => x !== t);
  S.trash = S.trash.filter((x) => x !== t);
  (t.deleted ? S.trash : S.entries).push(t);
  return { t, changed: before !== t._savedSig };
}
// Sicherung und Import: übernehmen, speichern, offenes Blatt nachziehen; geht als eigene Änderung mit hoch
async function takeAll(list) {
  const got = list.map((r) => takeIn(r, true)),
    cur = got.find((x) => x.t === S.cur);
  reindex();
  if (cur && cur.t.deleted) {
    S.cur = null;
    if (isDesktop()) openEntry(draftFor(keyOf(today())));
  } else if (cur && cur.changed && S.stack.includes('entry')) refreshSheet();
  S.homeDirty = true;
  renderHome();
  await DB.putMany(
    'entries',
    got.map((x) => x.t)
  );
  Sync.soon(500);
}
async function applyRemote(updated, removed) {
  /* Alles, was Zustand und Blatt betrifft, läuft in einem Zug ohne Warten: Dazwischen kann kein Buchstabe fallen, der danach als fremde Änderung
     gelten würde. Erst danach wird gespeichert. */
  const put = [],
    jobs = [],
    del = [];
  let fresh = false,
    gone = false;
  for (const r of updated) {
    const old = Sync.find(r.id);
    if (old && isWriting(old)) {
      // lokale Fassung bleibt, lädt erneut hoch; die fremde bei verschiedenem Inhalt in den Papierkorb
      if (sigOf(old) !== sigOf(r)) jobs.push(keepLoser(r));
      old._dirty = true;
      if (!old._unsaved) put.push(old);
      continue;
    }
    // Fall A: fremde Fassung ist neuer, die lokale ungeladene bleibt im Papierkorb (keepLoser kopiert sofort)
    if (old && ownChange(old) && sigOf(old) !== sigOf(r)) jobs.push(keepLoser(old));
    // eine ältere App-Fassung kennt das Feld `prompt` nicht und lässt es weg: die Frage bleibt und geht wieder mit hoch
    const lacks = !!(old && promptField(old) && !promptField(r)),
      { t, changed } = takeIn(r, lacks ? 'frage' : false);
    put.push(t);
    if (t === S.cur) {
      gone = !!t.deleted;
      fresh = !gone && changed;
    }
  }
  for (const id of removed) {
    const old = Sync.find(id);
    if (old && isWriting(old)) {
      old._dirty = true;
      put.push(old);
      continue;
    }
    if (old && old === S.cur) gone = true;
    S.entries = S.entries.filter((x) => x.id !== id);
    S.trash = S.trash.filter((x) => x.id !== id);
    del.push(id);
  }
  reindex();
  if (S.navList) S.navList = S.navList.filter((x) => !x.deleted && S.entries.includes(x));
  if (gone) {
    // der offene Eintrag wurde anderswo gelöscht: Mac zum Nachbarn, iPhone zurück zur Liste
    if (isDesktop()) {
      const had = document.activeElement === $('eBody'),
        nb = adjacentOf(-1) || adjacentOf(1);
      S.cur = null;
      openEntry(nb || draftFor(keyOf(today())));
      if (had) caretEnd();
    } else {
      S.cur = null;
      if (S.stack[S.stack.length - 1] === 'entry') back();
    }
  } else if (fresh && S.stack.includes('entry')) refreshSheet();
  bandSync();
  S.homeDirty = true;
  renderHome();
  await Promise.all(jobs);
  if (put.length) await DB.putMany('entries', put);
  for (const id of del) await DB.del('entries', id);
}
