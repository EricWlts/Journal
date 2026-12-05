// Bildvergleich: sechs Kernansichten × hell/Nacht = 12 Bilder, dazu Startseite Mac/iPhone mit Automatik um 16:00,
// 17:30, 20:30 (licht-9) = 18 Bilder.
// node tests/shots.mjs            vergleicht mit tests/shots/<name>.png (webkit: tests/shots/webkit/)
// node tests/shots.mjs --update   schreibt die Referenzen neu
// Exit 0 = alle gleich, 1 = Abweichung/fehlende Referenz.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { startServer } from './server.mjs';
import { launch, shutdown, open, seed, BROWSER } from './helpers.mjs';

const UPDATE = process.argv.includes('--update');
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots', BROWSER === 'webkit' ? 'webkit' : '');
fs.mkdirSync(DIR, { recursive: true });
const TOL = 8,
  MAXFRAC = 0.002; // Toleranz je Kanal, Schwelle abweichender Pixel
const FIXED = '2026-11-28T15:00:00+01:00';

const DATA = [
  [
    's1',
    '2026-11-28',
    'Liebe Zeilen',
    'Heute war ein stiller Tag am Deich. Der Wind kam aus Westen, und ich bin bis zum Leuchtturm gegangen.\n\nAm Abend gab es Suppe und Tee.'
  ],
  ['s2', '2026-11-27', 'Freitag', 'Weiterbildung, danach lange telefoniert und ein bisschen aufgeräumt.'],
  [
    's3',
    '2026-11-25',
    'Mittwoch im Regen',
    'Der Regen hörte den ganzen Tag nicht auf. Gelesen, gekocht, früh schlafen gegangen.'
  ],
  ['s4', '2026-11-22', 'Sonntag', 'Spaziergang mit Dustin, danach Kuchen.'],
  ['s5', '2026-11-19', 'Gym', 'Upper B, die Schultern fühlten sich gut an.'],
  ['s6', '2026-11-15', 'Notizen', 'Ideen für die Journal-App gesammelt.'],
  ['s7', '2026-11-11', 'Nebel', 'Morgens dichter Nebel über der Ems.'],
  ['s8', '2026-11-06', 'Kurze Pause', 'Nur ein paar Zeilen heute.'],
  ['s9', '2026-11-02', 'Monatsanfang', 'Neuer Monat, neuer Plan.'],
  ['s10', '2026-10-30', 'Oktoberende', 'Der letzte warme Tag des Jahres.'],
  ['s11', '2026-10-17', 'Herbst', 'Blätter, Licht, Ruhe.'],
  ['s12', '2026-09-30', 'Dreißig', 'Geburtstagswochenende.']
].map(([id, date, title, text]) => ({ id, date, title, text }));

const HIDE =
  '*,*::before,*::after{caret-color:transparent!important}.rail,.scrub,#toast,.ecaret{display:none!important}';
const settle = (page, ms) => page.waitForTimeout(ms);
const VIEWS = [
  { n: 'startseite-woche', dev: 'iPhone', go: async () => {} },
  {
    n: 'startseite-monat',
    dev: 'iPhone',
    go: async (p) => {
      await p.evaluate(() => S.monthToggle());
      await settle(p, 1200);
    }
  },
  {
    n: 'blatt',
    dev: 'iPhone',
    go: async (p) => {
      await p.evaluate(() => openEntryById('s1'));
      await settle(p, 1500);
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      await settle(p, 300);
    }
  },
  {
    n: 'jahr',
    dev: 'iPhone',
    go: async (p) => {
      await p.locator('#home .calbtn').tap();
      await settle(p, 1800);
    }
  },
  {
    n: 'einstellungen',
    dev: 'iPhone',
    go: async (p) => {
      await p.locator('#home .setbtn').dispatchEvent('click');
      await settle(p, 1500);
    }
  },
  {
    n: 'mac-haupt',
    dev: 'Mac',
    go: async (p) => {
      await p.evaluate(() => openEntryById('s1'));
      await settle(p, 1800);
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      await settle(p, 300);
    }
  }
];

async function diff(a, b) {
  // PNG-Vergleich im Browser (Canvas), ohne Zusatzpakete
  return cmpPage.evaluate(
    async ([a, b, TOL]) => {
      const load = (s) =>
        new Promise((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = 'data:image/png;base64,' + s;
        });
      const [x, y] = await Promise.all([load(a), load(b)]);
      if (x.width !== y.width || x.height !== y.height) return { size: [x.width, x.height, y.width, y.height] };
      const px = (i) => {
        const c = document.createElement('canvas');
        c.width = i.width;
        c.height = i.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(i, 0, 0);
        return g.getImageData(0, 0, i.width, i.height);
      };
      const A = px(x),
        B = px(y),
        out = new ImageData(x.width, x.height);
      let n = 0;
      for (let k = 0; k < A.data.length; k += 4) {
        const bad =
          Math.abs(A.data[k] - B.data[k]) > TOL ||
          Math.abs(A.data[k + 1] - B.data[k + 1]) > TOL ||
          Math.abs(A.data[k + 2] - B.data[k + 2]) > TOL;
        if (bad) {
          n++;
          out.data[k] = 255;
          out.data[k + 1] = 0;
          out.data[k + 2] = 60;
          out.data[k + 3] = 255;
        } else {
          out.data[k] =
            out.data[k + 1] =
            out.data[k + 2] =
              255 - (255 - (A.data[k] + A.data[k + 1] + A.data[k + 2]) / 3) * 0.25;
          out.data[k + 3] = 255;
        }
      }
      const c = document.createElement('canvas');
      c.width = x.width;
      c.height = x.height;
      c.getContext('2d').putImageData(out, 0, 0);
      return { n, total: A.data.length / 4, png: c.toDataURL('image/png').split(',')[1] };
    },
    [a, b, TOL]
  );
}

const srv = await startServer();
await launch();
const cmpCtx = await (await import('./helpers.mjs')).newPlainContext();
const cmpPage = await cmpCtx.newPage();
await cmpPage.goto('about:blank');
let ok = 0,
  total = 0;
// licht-9: zusätzlich Startseite Mac und iPhone mit Automatik am 4. Dezember in Leer – 16:00 (Fläche halb dunkel),
// 17:30 (Fläche dunkel, Blatt Papier), 20:30 (Nacht)
const RUNS = [];
for (const theme of ['tag', 'nacht'])
  for (const v of VIEWS) RUNS.push({ v, theme, name: `${v.n}-${theme}`, fixed: FIXED });
const HOME = [
  { n: 'startseite', dev: 'iPhone', go: async () => {} },
  { n: 'mac-start', dev: 'Mac', go: async () => {} }
];
for (const [t, night] of [
  ['1600', false],
  ['1730', false],
  ['2030', true]
])
  for (const v of HOME)
    RUNS.push({
      v,
      theme: night ? 'nacht' : 'tag',
      auto: true,
      name: `${v.n}-auto-${t}`,
      fixed: `2026-12-04T${t.slice(0, 2)}:${t.slice(2)}:00+01:00`
    });
for (const { v, theme, name, fixed, auto } of RUNS) {
  total++;
  const env = await open(v.dev, srv.url, { fixedTime: fixed, light: auto ? 'auto' : theme, dsf: 2 });
  const { page } = env;
  if (auto) {
    await page.evaluate(() => localStorage.setItem('journal.loc', JSON.stringify({ lat: 53.2, lon: 7.5 })));
    await page.reload();
    await page.waitForFunction(() => typeof S !== 'undefined' && S.stack && typeof DB !== 'undefined' && DB.db);
  }
  try {
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: HIDE });
    await seed(page, DATA);
    await settle(page, 700);
    await v.go(page);
    await page.evaluate(() => document.fonts.ready);
    await settle(page, 400);
    ok_(
      await page.evaluate((t) => document.documentElement.classList.contains('night') === (t === 'nacht'), theme),
      name + ': Licht stimmt nicht'
    );
    const buf = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    const file = path.join(DIR, name + '.png'),
      dfile = path.join(DIR, 'diff-' + name + '.png');
    if (UPDATE || !fs.existsSync(file)) {
      if (!UPDATE) {
        console.log(`✗ ${name}: keine Referenz (erst --update)`);
        continue;
      }
      fs.writeFileSync(file, buf);
      fs.rmSync(dfile, { force: true });
      console.log(`+ ${name} geschrieben`);
      ok++;
      continue;
    }
    const r = await diff(fs.readFileSync(file).toString('base64'), buf.toString('base64'));
    if (r.size) {
      fs.writeFileSync(dfile, buf);
      console.log(`✗ ${name}: Größe ${r.size.slice(0, 2)} ≠ ${r.size.slice(2)}`);
      continue;
    }
    const frac = r.n / r.total;
    if (frac > MAXFRAC) {
      fs.writeFileSync(dfile, Buffer.from(r.png, 'base64'));
      console.log(`✗ ${name}: ${(frac * 100).toFixed(2)} % abweichend → ${path.relative(process.cwd(), dfile)}`);
    } else {
      fs.rmSync(dfile, { force: true });
      console.log(`✓ ${name} (${(frac * 100).toFixed(3)} %)`);
      ok++;
    }
  } catch (e) {
    console.log(`✗ ${name}: ${e.message.split('\n')[0]}`);
  } finally {
    await env.ctx.close();
  }
}
function ok_(c, m) {
  if (!c) throw new Error(m);
}
await shutdown();
srv.close();
console.log(`\n${ok}/${total} ${UPDATE ? 'geschrieben' : 'gleich'}`);
process.exit(ok === total ? 0 : 1);
