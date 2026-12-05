// Versionen passen zusammen: index.html lädt styles.css und js/*.js mit ?v=NN, und NN ist die Nummer aus sw.js (VERSION).
// So kann nie eine alte Seite mit neuen Stilen/Skripten zusammenkommen (GitHub Pages hält Dateien bis zu 10 Minuten im Zwischenspeicher).
import fs from 'node:fs';
export default (test, h) => {
  const { ok } = h;
  test(
    'Version: index.html (?v=) und sw.js (VERSION) stimmen überein',
    async ({ page }) => {
      const root = new URL('..', import.meta.url);
      const html = fs.readFileSync(new URL('index.html', root), 'utf8'),
        sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
      const v = (sw.match(/VERSION = 'journal-v(\d+)'/) || [])[1];
      ok(v, 'VERSION in sw.js nicht gefunden');
      const refs = [...html.matchAll(/(?:href|src)="((?:styles\.css|js\/[\w-]+\.js)[^"]*)"/g)].map((m) => m[1]);
      ok(refs.length >= 13, 'zu wenige Stil-/Skript-Verweise gefunden: ' + refs.length);
      const bad = refs.filter((r) => !r.endsWith('?v=' + v));
      ok(!bad.length, 'ohne passende ?v=' + v + ': ' + bad.join(', '));
      const errs = await page.evaluate(
        () => [...document.styleSheets].filter((s) => s.href && /styles\.css/.test(s.href)).length
      );
      ok(errs === 1, 'styles.css nicht geladen');
    },
    ['Mac']
  );

  // Vom 30.11. bis 04.12.2026 (v121–v138) stand in sw.js ein Zeilenkommentar mitten in einer Anweisung: die Datei ließ sich nicht
  // mehr lesen, der Browser behielt still den alten Service Worker. Deshalb hier: wirklich anmelden und nachsehen.
  test(
    'Version: Service Worker lässt sich anmelden und legt alle Dateien der Hülle ab',
    async ({ page }) => {
      const root = new URL('..', import.meta.url),
        sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
      const v = (sw.match(/VERSION = 'journal-v(\d+)'/) || [])[1];
      const shell = [...sw.match(/const SHELL = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)]
        .map((m) => m[1])
        .filter((f) => f !== './');
      const missing = shell.filter((f) => !fs.existsSync(new URL(f, root)));
      ok(!missing.length, 'in SHELL, aber nicht im Ordner: ' + missing.join(', '));
      const env = await h.open('Mac', page.url(), { sw: true });
      try {
        const r = await env.page.evaluate(async (name) => {
          await navigator.serviceWorker.register('sw.js');
          await navigator.serviceWorker.ready;
          const c = await caches.open(name),
            keys = await c.keys();
          return {
            caches: await caches.keys(),
            files: keys.length,
            core: !!(await c.match('js/core.js?v=' + name.split('-v')[1]))
          };
        }, 'journal-v' + v);
        ok(r.caches.length === 1 && r.caches[0] === 'journal-v' + v, 'Zwischenspeicher: ' + r.caches.join(', '));
        ok(r.files >= shell.length, 'abgelegt: ' + r.files + ' von ' + shell.length);
        ok(r.core, 'js/core.js?v=' + v + ' fehlt im Zwischenspeicher');
      } finally {
        await env.ctx.close();
      }
    },
    ['Mac']
  );
};
