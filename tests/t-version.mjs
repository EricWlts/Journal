// Versionen passen zusammen: index.html lädt styles.css und js/*.js mit ?v=NN, und NN ist die Nummer aus sw.js (VERSION).
// So kann nie eine alte Seite mit neuen Stilen/Skripten zusammenkommen (GitHub Pages hält Dateien bis zu 10 Minuten im Zwischenspeicher).
import fs from 'node:fs';
export default (test, h) => {
  const { ok } = h;
  test('Version: index.html (?v=) und sw.js (VERSION) stimmen überein', async ({ page }) => {
    const root = new URL('..', import.meta.url);
    const html = fs.readFileSync(new URL('index.html', root), 'utf8'), sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
    const v = (sw.match(/VERSION = 'journal-v(\d+)'/) || [])[1];
    ok(v, 'VERSION in sw.js nicht gefunden');
    const refs = [...html.matchAll(/(?:href|src)="((?:styles\.css|js\/[\w-]+\.js)[^"]*)"/g)].map((m) => m[1]);
    ok(refs.length >= 13, 'zu wenige Stil-/Skript-Verweise gefunden: ' + refs.length);
    const bad = refs.filter((r) => !r.endsWith('?v=' + v));
    ok(!bad.length, 'ohne passende ?v=' + v + ': ' + bad.join(', '));
    const errs = await page.evaluate(() => [...document.styleSheets].filter((s) => s.href && /styles\.css/.test(s.href)).length);
    ok(errs === 1, 'styles.css nicht geladen');
  }, ['Mac']);
};
