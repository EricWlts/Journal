// J · Markdown-Export (ZIP) und Fehlerprotokoll
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export default (test, h) => {
  const { ok } = h;
  const PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  test('Export: Markdown-ZIP mit Umlauten, gleicher Minute, Foto', async ({ page }) => {
    await page.evaluate(async (b64) => {
      const bin = atob(b64),
        u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      await DB.put('photos', { id: 'ph1', type: 'image/png', blob: new Blob([u], { type: 'image/png' }) });
      const mk = (id, date, hm, title, text, photos) => {
        const [H, M] = hm.split(':').map(Number);
        const c = new Date(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), H, M, 5);
        return {
          id,
          date,
          created: c.toISOString(),
          modified: c.toISOString(),
          title,
          text,
          photos: photos || [],
          source: 'app'
        };
      };
      const list = [
        mk('m1', '2026-11-28', '21:40', 'Liebes Tagebuch', 'Schöne Grüße – äöüß', []),
        mk('m2', '2026-11-28', '21:40', 'Zweiter', 'gleiche Minute', []),
        mk('m3', '2026-11-27', '08:05', 'Mit Foto', 'Text *roh* # nicht escaped', ['ph1'])
      ];
      for (const e of list) {
        await DB.put('entries', e);
        S.entries.push(e);
      }
      reindex();
    }, PNG.toString('base64'));
    const dl = page.waitForEvent('download');
    await page.evaluate(() => exportMarkdown());
    const d = await dl;
    ok(/^Journal-Markdown-\d{4}-\d\d-\d\d\.zip$/.test(d.suggestedFilename()), 'ZIP-Name ' + d.suggestedFilename());
    const dir = mkdtempSync(join(tmpdir(), 'jx-')),
      zip = join(dir, 'x.zip');
    await d.saveAs(zip);
    const out = join(dir, 'out');
    const t = execFileSync('unzip', ['-t', zip]).toString();
    ok(/No errors detected/.test(t), 'unzip -t: ' + t.slice(-200));
    execFileSync('unzip', ['-q', '-O', 'UTF-8', zip, '-d', out]);
    const names = readdirSync(out).sort();
    ok(
      names.includes('2026-11-28 21-40.md') &&
        names.includes('2026-11-28 21-40 (2).md') &&
        names.includes('2026-11-27 08-05.md') &&
        names.includes('Fotos'),
      'Namen ' + names
    );
    const a = readFileSync(join(out, '2026-11-28 21-40.md'), 'utf8');
    ok(
      a.startsWith('# Samstag, 28. November 2026\n\nLiebes Tagebuch\nSchöne Grüße – äöüß'),
      'Kopf/Text: ' + JSON.stringify(a)
    );
    const c = readFileSync(join(out, '2026-11-27 08-05.md'), 'utf8');
    ok(
      c.startsWith('# Freitag, 27. November 2026\n\nMit Foto\nText *roh* # nicht escaped') &&
        c.includes('![](Fotos/ph1.png)'),
      'Foto-Zeile: ' + JSON.stringify(c)
    );
    ok(readFileSync(join(out, 'Fotos', 'ph1.png')).equals(PNG), 'Foto ungleich');
  });

  test('Fehlerprotokoll: Ringpuffer, bereinigt, kopieren, leeren', async ({ page, ctx }) => {
    await page.evaluate(() => localStorage.removeItem('journal.errlog'));
    await page.evaluate(() => {
      S.cur = { title: 'Geheimer Titel', text: 'Mein privater Satz hier' };
      setTimeout(() => {
        throw new Error('Timeout-Fehler');
      }, 0);
      Promise.reject(new Error('abgelehnt'));
      logErr(
        new Error(
          'Token ghp_abcdefghijklmnopqrstuvwxyz0123456789ABCD und github_pat_11AAAAAAA0abcdefghij_klmnop und ' +
            'Q'.repeat(50)
        ),
        'Test'
      );
      logErr(new Error('Fehler bei Mein privater Satz hier!'), 'Test');
      for (let i = 0; i < 60; i++) logErr(new Error('Nr ' + i));
    });
    await page.waitForTimeout(300);
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('journal.errlog')));
    ok(log.length === 50, 'Länge ' + log.length);
    ok(
      log.every((r) => /^\d{4}-\d\d-\d\dT/.test(r.t) && r.m.length <= 260),
      'Format'
    );
    await page.evaluate(() => {
      localStorage.removeItem('journal.errlog');
      logErr(
        new Error(
          'Token ghp_abcdefghijklmnopqrstuvwxyz0123456789ABCD github_pat_11AAAAAAA0abcdefghij_klmnop ' + 'Q'.repeat(50)
        ),
        'T'
      );
      logErr(new Error('Fehler bei Mein privater Satz hier!'), 'T');
    });
    const s = await page.evaluate(() => localStorage.getItem('journal.errlog'));
    ok(!/ghp_|github_pat_|QQQQQ|privater Satz/.test(s), 'nicht bereinigt: ' + s);
    ok(/\[Schlüssel\]/.test(s) && /\[Text\]/.test(s), 'Platzhalter fehlen: ' + s);
    // Ereignisse
    await page.evaluate(() => {
      localStorage.removeItem('journal.errlog');
      setTimeout(() => {
        throw new Error('Zeitfehler');
      }, 0);
      Promise.reject(new Error('Versprechen'));
    });
    await page.waitForTimeout(300);
    const s2 = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('journal.errlog'))
        .map((r) => r.m)
        .join('|')
    );
    ok(/Zeitfehler/.test(s2) && /Versprechen/.test(s2), 'Ereignisse: ' + s2);
    // Kopieren + Leeren
    await page.evaluate(() => {
      renderAbout();
      window.__clip = '';
      navigator.clipboard.writeText = async (t) => {
        window.__clip = t;
      };
    });
    ok(/\d+ Fehler gemerkt/.test(await page.locator('#errCount').textContent()), 'Anzahl');
    await page.evaluate(() => copyErrLog());
    const clip = await page.evaluate(() => window.__clip);
    ok(
      /^Journal /.test(clip) && /Zeitfehler/.test(clip) && clip.split('\n').length >= 3,
      'Kopie: ' + clip.slice(0, 200)
    );
    await page.evaluate(() => document.querySelector('[data-act="errclear"]').click());
    ok((await page.evaluate(() => localStorage.getItem('journal.errlog'))) === null, 'nicht geleert');
    ok(/Keine Fehler/.test(await page.locator('#errCount').textContent()), 'Leer-Text');
  });

  test('Fehlerprotokoll: Zitate und Eintragszeilen werden nicht mitgeschrieben', async ({ page }) => {
    const r = await page.evaluate(() => {
      S.entries.push({
        id: 'zz',
        date: '2026-01-01',
        title: 'Geheimer Titel hier',
        text: 'Dies ist eine private Zeile im Eintrag\nkurz'
      });
      const a = errClean(
        'Unexpected token in JSON at position 5 ' + 'x'.repeat(60) + ' Dies ist eine private Zeile im Eintrag'
      );
      const b = errClean('Fehler: "ein längeres Zitat aus einer Datei" und noch mehr text dahinter ' + 'y'.repeat(30));
      const c = errClean('Meldung mit Geheimer Titel hier mittendrin und genug Länge dazu ' + 'z'.repeat(20));
      const d = errClean('q'.repeat(500));
      S.entries.pop();
      return { a, b, c, d: d.length };
    });
    ok(!/private Zeile/.test(r.a) && !/JSON at position 5 x/.test(r.a), 'a: ' + r.a);
    ok(!/Zitat aus einer Datei/.test(r.b), 'b: ' + r.b);
    ok(!/Geheimer Titel/.test(r.c), 'c: ' + r.c);
    ok(r.d <= 200, 'Länge');
  });
};
