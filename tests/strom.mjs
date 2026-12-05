// Stromsparmodus-Prüfung: node tests/strom.mjs [Filter] [--all]
// Safari drosselt im Energiesparmodus (iPhone und Mac) requestAnimationFrame und alles, was der Hauptfaden zeichnet, auf 30 Bilder/s.
// Flüssig bleibt nur, was Core Animation selbst abspielt: CSS-Übergänge, CSS-Animationen und WAAPI auf
// transform/opacity (auch translate/scale/rotate, filter).
// Diese Prüfung sucht je Ablauf (Abläufe aus tests/ablaeufe.mjs) die Stellen, die im Energiesparmodus ruckeln würden:
// · JS-Bilder (> 2 = Bewegung per JS): rAF-Rückrufe der App (angefordert aus js/*.js), die während der Bewegung
// Stil (style-Attribut, Custom Properties) oder scrollTop schreiben
// · Hauptfaden-Animationen: laufende Übergänge/Animationen auf anderen Eigenschaften (height, width, clip-path,
// Custom Properties, Farben …), mit Fläche des Elements
// Ausgabe: Tabelle je Ablauf; --all zeigt auch kleine Fälle (Flächen < 600 px², z. B. Haarlinien).
import { startServer } from './server.mjs';
import { launch, shutdown, open, seed } from './helpers.mjs';
import { entries, SC } from './ablaeufe.mjs';

const args = process.argv.slice(2),
  FILTER = args.find((a) => !a.startsWith('--')) || '',
  ALL = args.includes('--all');
// Abläufe, deren Bewegung der Finger (bzw. der Test) je Bild vorgibt – JS-Bilder dort nicht gewertet
const DRIVEN = /scrollen|Gedrückt|Wischen/i;
// Farbwechsel bewegen nichts: mit 30 Bildern/s sieht eine Überblendung von Farbe genauso ruhig aus (kein Ruckeln
// ohne Bewegung) – nur gemeldet, nicht gewertet
const COLOR =
  /^(color|background-color|border(-\w+)?-color|outline-color|box-shadow|fill|stroke|caret-color|text-decoration-color)$/;
// begründet belassen (siehe tests/ANIMATIONEN.md, Abschnitt S): [Muster auf „Element · Eigenschaft“, Grund]
const KEEP = [];

const probe = () => {
  // in der Seite: zählt JS-Bilder und sammelt Hauptfaden-Animationen
  if (window.__strom) return;
  const ST = (window.__strom = { on: false, js: 0, jsWho: {}, anims: {} });
  const COMP = new Set([
    'transform',
    'opacity',
    'translate',
    'scale',
    'rotate',
    'filter',
    'offset',
    'computedOffset',
    'easing',
    'composite',
    'visibility',
    'pointer-events',
    'z-index',
    'all'
  ]);
  const who = (el) =>
    (el.id ? '#' + el.id : el.tagName.toLowerCase()) +
    (el.classList && el.classList.length ? '.' + [...el.classList].slice(0, 3).join('.') : '');
  let writes = 0,
    last = '';
  const mo = new MutationObserver((rs) => {
    for (const r of rs) {
      writes++;
      last = who(r.target);
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style'], subtree: true });
  const d = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
  Object.defineProperty(Element.prototype, 'scrollTop', {
    get() {
      return d.get.call(this);
    },
    set(v) {
      if (ST.inRaf) {
        writes++;
        last = who(this) + ' scrollTop';
      }
      d.set.call(this, v);
    },
    configurable: true
  });
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => {
    const app = /\/js\/[a-z]+\.js/.test(new Error().stack || '');
    return raf((t) => {
      // nur Rückrufe aus js/*.js zählen (Testtreiber laufen aus new Function)
      if (!ST.on || !app) return cb(t);
      ST.inRaf = true;
      writes = 0;
      last = '';
      try {
        cb(t);
      } finally {
        mo.takeRecords().forEach((r) => {
          writes++;
          last = who(r.target);
        });
        ST.inRaf = false;
      }
      if (writes) {
        ST.js++;
        ST.jsWho[last] = (ST.jsWho[last] || 0) + 1;
      }
    });
  };
  const tick = () => {
    // eigenes Bild (nicht gezählt): laufende Animationen einsammeln
    if (ST.on)
      for (const a of document.getAnimations()) {
        if (a.playState !== 'running') continue;
        const el = a.effect && a.effect.target;
        if (!el) continue;
        // 0s mit Verzögerung = Umschalten am Ende, keine Bewegung
        if (!(a.effect.getComputedTiming().duration > 0)) continue;
        let props = [];
        if (a.transitionProperty) props = [a.transitionProperty];
        else {
          try {
            props = [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))];
          } catch (e) {}
        }
        const pe = a.effect.pseudoElement || '';
        for (const p of props) {
          if (COMP.has(p)) continue;
          const r = el.getBoundingClientRect();
          const k = who(el) + pe + ' · ' + p;
          const o = ST.anims[k] || (ST.anims[k] = { n: 0, area: 0, kind: a.constructor.name.replace('CSS', '') });
          o.n++;
          o.area = Math.max(o.area, Math.round(r.width * r.height));
        }
      }
    raf(tick);
  };
  raf(tick);
};

const srv = await startServer();
await launch();
const rows = [];
const extra = [
  // tägliche Handgriffe, die perf.mjs nicht abdeckt
  {
    n: 'Woche wechseln (Pfeil)',
    dev: 'iPhone',
    a: [`document.querySelector('[data-act="weekshift"][data-dir="-1"]').click();`, 800, 'zurück'],
    b: [`document.querySelector('[data-act="weekshift"][data-dir="1"]').click();`, 800, 'vor']
  },
  {
    n: 'Woche wechseln (Pfeil)',
    dev: 'Mac',
    setup: `document.getElementById('scWeek').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [`document.querySelector('[data-act="sideshift"][data-dir="-1"]').click();`, 800, 'zurück'],
    b: [`document.querySelector('[data-act="sideshift"][data-dir="1"]').click();`, 800, 'vor']
  },
  {
    n: 'Heute (Daumenkino zurück)',
    dev: 'Mac',
    setup: `document.getElementById('scMonth').click(); await new Promise((r)=>setTimeout(r,900)); for(let i=0;i<4;i++){document.querySelector('[data-act="sideshift"][data-dir="-1"]').click(); await new Promise((r)=>setTimeout(r,900));}`,
    a: [`document.getElementById('scTodayBtn').click();`, 1600, 'Heute'],
    b: ['', 300, '–']
  },
  {
    n: 'Kalender einfahren durch Scrollen',
    dev: 'Mac',
    a: [
      `const L=document.getElementById('list'); L.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true})); L.scrollTop+=0;`,
      900,
      'einfahren'
    ],
    b: [
      `const L=document.getElementById('list'); L.scrollTop=0; L.dispatchEvent(new WheelEvent('wheel',{deltaY:-200,bubbles:true}));`,
      900,
      'ausfahren'
    ]
  },
  {
    n: 'Woche ⇄ Monat (Tab)',
    dev: 'Mac',
    setup: `document.getElementById('scWeek').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [`document.getElementById('scMonth').click();`, 900, 'Monat'],
    b: [`document.getElementById('scWeek').click();`, 900, 'Woche']
  },
  {
    n: 'Monat ⇄ Jahr (Tab, Kalender eingefahren)',
    dev: 'Mac',
    setup: `document.getElementById('scWeek').click(); await new Promise((r)=>setTimeout(r,900)); document.getElementById('homeTitle').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [`document.getElementById('scMonth').click();`, 900, 'Monat ausfahren'],
    b: ['', 300, '–']
  },
  {
    n: 'Blatt nach unten ziehen (Einstellungen zu)',
    dev: 'iPhone',
    setup: `document.querySelector('[data-act="settings"]').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [`document.querySelector('#settings [data-act="back"], #settings .floatbtn').click();`, 700, 'zu'],
    b: ['', 300, '–']
  }
];
for (const sc of SC.concat(extra)) {
  if (/Leerlauf/.test(sc.n)) continue;
  if (FILTER && !(sc.n + ' ' + sc.dev).toLowerCase().includes(FILTER.toLowerCase())) continue;
  const env = await open(sc.dev, srv.url, { motion: true });
  const { page } = env;
  await seed(page, entries(await page.evaluate(() => keyOf(today()))));
  await page.waitForTimeout(2500);
  await page.evaluate(probe);
  if (sc.setup) {
    await page.evaluate(`(async()=>{${sc.setup}})()`);
    await page.waitForTimeout(2000);
  }
  for (const [code, ms, name] of [sc.a, sc.b]) {
    if (!code) continue;
    if (sc.pre) {
      await page.evaluate(sc.pre[0]);
      await page.waitForTimeout(sc.pre[1]);
    }
    // Treiber-rAF der Testabläufe (Finger/Scroll-Simulation) als __drv markieren
    await page.evaluate((code) => {
      const ST = window.__strom;
      ST.js = 0;
      ST.jsWho = {};
      ST.anims = {};
      ST.on = true;
      try {
        new Function(code)();
      } catch (e) {
        ST.err = e.message;
      }
    }, code);
    await page.waitForTimeout(ms + 150);
    const R = await page.evaluate(() => {
      const ST = window.__strom;
      ST.on = false;
      return { js: ST.js, jsWho: ST.jsWho, anims: ST.anims, err: ST.err };
    });
    const all = Object.entries(R.anims)
      .filter(([, o]) => ALL || o.area >= 600)
      .sort((a, b) => b[1].area - a[1].area);
    const prop = (k) => k.split(' · ')[1],
      anims = all.filter(([k]) => !COLOR.test(prop(k)) && !KEEP.some(([re]) => re.test(k)));
    const soft = all.filter(([k]) => COLOR.test(prop(k))).map(([k]) => k),
      kept = all.filter(([k]) => !COLOR.test(prop(k)) && KEEP.some(([re]) => re.test(k))).map(([k]) => k);
    const js = DRIVEN.test(sc.n) ? 0 : R.js;
    rows.push({
      n: sc.n,
      dev: sc.dev,
      dir: name,
      soft,
      kept,
      js,
      jsWho: Object.entries(R.jsWho)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k, v]) => k + ' ×' + v)
        .join(', '),
      anims,
      err: R.err
    });
  }
  if (env.errors.length) console.error(sc.n, sc.dev, env.errors.slice(0, 2).join(' | '));
  await env.ctx.close();
}
await shutdown();
srv.close();
let bad = 0;
console.log(
  '| Ablauf | Gerät | Richtung | JS-Bilder | Hauptfaden-Bewegung (Element · Eigenschaft, Fläche px²) | Urteil |\n|---|---|---|---|---|---|'
);
for (const r of rows) {
  // 1–2 JS-Bilder = einmaliges Vorbereiten (z. B. Klasse im nächsten Bild), keine Bewegung if (!ok) bad++;
  const ok = r.js <= 2 && !r.anims.length;
  const a =
    r.anims
      .slice(0, 5)
      .map(([k, o]) => k + ' (' + o.area + ')')
      .join('<br>') + (r.anims.length > 5 ? '<br>… +' + (r.anims.length - 5) : '');
  const note =
    (r.kept.length ? ' · begründet: ' + r.kept.join(', ') : '') + (r.soft.length ? ' · Farbe: ' + r.soft.length : '');
  console.log(
    `| ${r.n} | ${r.dev} | ${r.dir} | ${r.js ? r.js + ' (' + r.jsWho + ')' : '–'} | ${a || '–'} | ${ok ? 'flüssig' : 'ruckelt im Stromsparmodus'}${note}${r.err ? ' (Fehler: ' + r.err + ')' : ''} |`
  );
}
console.log(
  '\n' +
    (rows.length - bad) +
    ' von ' +
    rows.length +
    ' Richtungen ohne Hauptfaden-Bewegung (Farbwechsel und begründete Ausnahmen nicht gezählt).'
);
process.exitCode = bad ? 1 : 0;
