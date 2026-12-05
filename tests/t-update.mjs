// prüflauf-13: Update-Weg des Service Workers – Fassung N → N+1 und der Weg von Erics Geräten (v120 → heute).
// Eigener kleiner Server mit umschaltbarem Ordner: erst liefert er die eine Fassung, dann die andere (andere VERSION, andere ?v=).
// Die App meldet ihren Service Worker sonst nur unter https an; hier schaltet localStorage „journal.swtest“ das für 127.0.0.1 frei.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = ['index.html', 'styles.css', 'sw.js', 'manifest.webmanifest', 'impulse.json', 'js', 'fonts', 'icons'];
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};
const versionOf = (dir) => +fs.readFileSync(path.join(dir, 'sw.js'), 'utf8').match(/VERSION = 'journal-v(\d+)'/)[1];
function copyApp(to) {
  fs.mkdirSync(to, { recursive: true });
  for (const f of APP)
    if (fs.existsSync(path.join(ROOT, f))) fs.cpSync(path.join(ROOT, f), path.join(to, f), { recursive: true });
  return to;
}
function bump(dir, n) {
  // Fassung n: VERSION in sw.js und alle ?v= in index.html
  const sw = path.join(dir, 'sw.js'),
    ix = path.join(dir, 'index.html');
  fs.writeFileSync(
    sw,
    fs.readFileSync(sw, 'utf8').replace(/VERSION = 'journal-v\d+'/, "VERSION = 'journal-v" + n + "'")
  );
  fs.writeFileSync(ix, fs.readFileSync(ix, 'utf8').replace(/\?v=\d+/g, '?v=' + n));
}
function serve() {
  // Ordner umschaltbar: srv.root = …
  const srv = { root: null };
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(srv.root, p);
    if (!f.startsWith(srv.root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404);
      res.end('nicht gefunden');
      return;
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) =>
    s.listen(0, '127.0.0.1', () => {
      srv.url = 'http://127.0.0.1:' + s.address().port + '/';
      srv.close = () => s.close();
      r(srv);
    })
  );
}
const swState = (page) =>
  page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration(),
      k = await caches.keys();
    return {
      caches: k,
      active: r && r.active ? r.active.scriptURL : null,
      ctl: !!navigator.serviceWorker.controller,
      css: (document.querySelector('link[href*="styles.css"]') || {}).href || '',
      app: typeof S !== 'undefined' && !!document.getElementById('home')
    };
  });
async function until(page, fn, arg, ms = 8000) {
  const t = Date.now();
  for (;;) {
    const v = await page.evaluate(fn, arg).catch(() => null);
    if (v) return v;
    if (Date.now() - t > ms) return null;
    await page.waitForTimeout(100);
  }
}
async function hide(page) {
  // App geht in den Hintergrund (Playwright kann das Fenster nicht verstecken: document.hidden vorgeben)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

export default (test, h) => {
  const { ok } = h;

  test(
    'Update: N → N+1 im Hintergrund, kein Neuladen unter den Augen, Entwurf bleibt, offline startbar',
    async ({ device }) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'journal-upd-')),
        A = copyApp(path.join(tmp, 'a')),
        B = copyApp(path.join(tmp, 'b'));
      const n = versionOf(A);
      bump(B, n + 1);
      const srv = await serve();
      srv.root = A;
      const env = await h.open(device, srv.url, { sw: true, init: true });
      const { page, ctx } = env;
      try {
        await page.evaluate(() => localStorage.setItem('journal.swtest', '1'));
        await page.reload();
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && DB.db);
        const s0 = await until(page, async () => {
          const r = await navigator.serviceWorker.getRegistration();
          return r && r.active && navigator.serviceWorker.controller ? 1 : 0;
        });
        ok(s0, 'Fassung N: Service Worker nicht angemeldet');
        // Seite gehört jetzt dem Service Worker
        await page.reload();
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && DB.db);
        let st = await swState(page);
        ok(
          st.ctl && st.caches.join() === 'journal-v' + n && st.css.endsWith('?v=' + n),
          'Fassung N nicht eingerichtet: ' + JSON.stringify(st)
        );
        // ungesicherter Entwurf: neues Blatt, tippen
        await page.evaluate(() => {
          window.__same = 1;
          window.__cc = 0;
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            window.__cc++;
          });
          newEntry();
          if (!isDesktop()) go('entry');
        });
        await page.waitForTimeout(900);
        await page.evaluate(() => document.getElementById('eBody').focus());
        await page.keyboard.type('Entwurf vor dem Update');
        // Server liefert N+1, die App fragt nach (wie beim Zurückkehren in den Vordergrund)
        srv.root = B;
        await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
        ok(
          await until(page, () => window.__cc > 0, null, 10000),
          'neuer Service Worker übernimmt nicht (oder die Seite lud schon unter den Augen neu)'
        );
        ok(
          await until(
            page,
            async (v) => {
              const k = await caches.keys();
              return k.length === 1 && k[0] === v;
            },
            'journal-v' + (n + 1)
          ),
          'alter Zwischenspeicher nicht gelöscht: ' + (await swState(page)).caches
        );
        await page.waitForTimeout(1500);
        ok(await page.evaluate(() => window.__same === 1), 'Seite hat unter den Augen neu geladen');
        ok(
          await page.evaluate(
            () => S.cur && /Entwurf vor dem Update/.test(document.getElementById('eBody').textContent)
          ),
          'Entwurf im Blatt weg'
        );
        // in den Hintergrund: jetzt wird gesichert und neu geladen
        const nav = page.waitForEvent('load', { timeout: 10000 });
        await hide(page);
        await nav;
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && DB.db);
        st = await swState(page);
        ok(
          st.css.endsWith('?v=' + (n + 1)) && st.caches.join() === 'journal-v' + (n + 1),
          'nach dem Neuladen nicht Fassung N+1: ' + JSON.stringify(st)
        );
        ok(
          await page.evaluate(() => S.entries.some((e) => /Entwurf vor dem Update/.test(e.text + e.title))),
          'Entwurf nach dem Update verloren'
        );
        // ohne Netz: Start aus dem Zwischenspeicher
        await ctx.setOffline(true);
        await page.reload();
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && DB.db, null, { timeout: 10000 });
        st = await swState(page);
        ok(
          st.app && st.css.endsWith('?v=' + (n + 1)),
          'offline nicht aus dem Zwischenspeicher gestartet: ' + JSON.stringify(st)
        );
        ok(
          await page.evaluate(() => S.entries.some((e) => /Entwurf vor dem Update/.test(e.text + e.title))),
          'offline: Entwurf fehlt'
        );
        ok(!env.errors.length, 'Fehler auf der Seite: ' + env.errors.slice(0, 3).join(' | '));
      } finally {
        await ctx.setOffline(false).catch(() => {});
        await ctx.close();
        srv.close();
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    },
    ['iPhone', 'Mac']
  );

  // Erics Geräte: v121–v138 war sw.js nicht lesbar, der Browser behielt den Service Worker von v120. Von dort auf die heutige Fassung.
  test(
    'Update: vom Service Worker v120 auf die heutige Fassung',
    async () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'journal-v120-')),
        OLD = path.join(tmp, 'old'),
        CUR = copyApp(path.join(tmp, 'cur'));
      let commit = null;
      try {
        commit = execFileSync(
          'git',
          [
            '-C',
            ROOT,
            'log',
            '--format=%h',
            '-1',
            '--before=2026-11-30T19:17:00+01:00',
            '-G',
            "VERSION = 'journal-v120'",
            '--',
            'sw.js'
          ],
          { encoding: 'utf8' }
        ).trim();
      } catch (e) {}
      if (!commit) {
        console.log(
          '    (übersprungen: Stand v120 nicht in der Git-Geschichte – flacher Klon? `git fetch --depth=80 origin main`)'
        );
        fs.rmSync(tmp, { recursive: true, force: true });
        return;
      }
      fs.mkdirSync(OLD);
      execFileSync('sh', ['-c', 'git -C "$0" archive "$1" | tar -x -C "$2"', ROOT, commit, OLD]);
      ok(versionOf(OLD) === 120, 'Stand ' + commit + ' ist nicht v120');
      const n = versionOf(CUR),
        srv = await serve();
      srv.root = OLD;
      const env = await h.open('iPhone', srv.url, { sw: true });
      const { page, ctx } = env;
      try {
        // v120 meldete den Service Worker nur unter https an: hier von Hand, wie auf dem Gerät
        await page.evaluate(() => navigator.serviceWorker.register('sw.js'));
        ok(await until(page, () => !!navigator.serviceWorker.controller), 'v120: Service Worker übernimmt nicht');
        await page.reload();
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack);
        await page.evaluate(async () => {
          await DB.put('entries', {
            id: 'ealt120',
            date: '2026-11-29',
            created: '2026-11-29T10:00:00.000Z',
            modified: '2026-11-29T10:00:00.000Z',
            title: 'Aus v120',
            text: 'bleibt',
            photos: [],
            source: 'app'
          });
        });
        let st = await swState(page);
        ok(st.caches.join() === 'journal-v120', 'v120 nicht eingerichtet: ' + JSON.stringify(st));
        srv.root = CUR;
        await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
        ok(
          await until(
            page,
            async (v) => {
              const k = await caches.keys();
              return k.length === 1 && k[0] === v;
            },
            'journal-v' + n,
            10000
          ),
          'v120-Zwischenspeicher nicht ersetzt: ' + (await swState(page)).caches
        );
        // die alte Seite lädt (in v120 sofort beim Wechsel des Service Workers) neu – danach muss die heutige Fassung stehen
        await page.reload();
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && DB.db);
        st = await swState(page);
        ok(
          st.ctl && st.css.endsWith('?v=' + n) && /sw\.js$/.test(st.active || ''),
          'nach dem Neuladen nicht die heutige Fassung: ' + JSON.stringify(st)
        );
        ok(await page.evaluate(() => S.entries.some((e) => e.id === 'ealt120')), 'Eintrag aus v120 fehlt');
        ok(
          await page.evaluate(
            () =>
              document.querySelectorAll('script[src^="js/"]').length >= 13 &&
              [...document.querySelectorAll('script[src^="js/"]')].every((s) => s.src.includes('?v=')),
            'Skripte ohne Version'
          )
        );
        await page.evaluate(() => {
          window.__same = 1;
        });
        await page.waitForTimeout(1500);
        ok(await page.evaluate(() => window.__same === 1), 'heutige Fassung lädt von selbst neu (Schleife)');
        await ctx.setOffline(true);
        await page.reload();
        await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && DB.db, null, { timeout: 10000 });
        st = await swState(page);
        ok(st.app && st.css.endsWith('?v=' + n), 'offline nach dem Update nicht startbar: ' + JSON.stringify(st));
        ok(!env.errors.length, 'Fehler auf der Seite: ' + env.errors.slice(0, 3).join(' | '));
      } finally {
        await ctx.setOffline(false).catch(() => {});
        await ctx.close();
        srv.close();
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    },
    ['iPhone']
  );
};
