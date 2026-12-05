// Bild-für-Bild-Prüfung der Übergänge: node tests/glitch.mjs [Filter] [--keep]
// Schneidet jeden Ablauf als Screencast mit (Chrome, jedes gezeichnete Bild) und legt die Bilder unter /tmp/glitch/<Ablauf>/ ab;
// tests/glitch.py wertet sie aus (Blitzer A-B-A, Sprünge = Ausreißer in der Bild-Differenz je ms).
// Nach jedem Ablauf (Ruhe 1,2 s) prüft es hängende Zustände: Bewegungs-Klassen, Inline-Transformationen, laufende
// Animationen, Wisch-Hüllen.
import fs from 'node:fs';
import { startServer } from './server.mjs';
import { launch, shutdown, open, seed } from './helpers.mjs';
import { entries, SC } from './ablaeufe.mjs';

const args = process.argv.slice(2),
  FILTER = (args.find((a) => !a.startsWith('--')) || '').toLowerCase(),
  OUT = '/tmp/glitch';
const W = (ms) => ['', ms];
const q = (sel) => `document.querySelector(${JSON.stringify(sel)}).click();`;
const vis = (sel) =>
  `[...document.querySelectorAll(${JSON.stringify(sel)})].find((x)=>x.getBoundingClientRect().width>0).click();`;
// Abläufe: { n, dev, setup, steps: [[Code, danach warten ms], …] }
const FLOWS = [];
for (const s of SC) {
  if (/Leerlauf/.test(s.n)) continue;
  FLOWS.push({
    n: s.n,
    dev: s.dev,
    setup: s.setup,
    steps: [
      ...(s.pre ? [[s.pre[0], s.pre[1]]] : []),
      [s.a[0], s.a[1] + 400],
      ...(s.pre ? [[s.pre[0], s.pre[1]]] : []),
      [s.b[0], s.b[1] + 400]
    ]
  });
}
FLOWS.push(
  // iPhone: Unterbrechen und schnelle Folgen
  {
    n: 'Monat aus, mitten wieder ein',
    dev: 'iPhone',
    steps: [
      [q('#homeTitle'), 220],
      [q('#homeTitle'), 900]
    ]
  },
  {
    n: 'Jahr auf, mitten zu',
    dev: 'iPhone',
    steps: [
      [q('.calbtn'), 260],
      [q('.calbtn'), 1100]
    ]
  },
  // bewegung-5: Jahr öffnen/schließen als Welle – in der Übersicht, mit Tipp auf einen anderen Monat aus der Woche, Umkehren im Schließen
  {
    n: 'Jahr auf/zu in der Übersicht',
    dev: 'iPhone',
    setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1600)); yearLayout('overview'); await new Promise((r)=>setTimeout(r,1500)); document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1600));`,
    steps: [
      [q('.calbtn'), 1600],
      [q('.calbtn'), 1500]
    ]
  },
  {
    n: 'Jahr auf aus der Woche, anderen Monat tippen',
    dev: 'iPhone',
    steps: [
      [q('.calbtn'), 1600],
      [`document.querySelector('#yearlay .yh[data-m="3"]').click();`, 1500]
    ]
  },
  {
    n: 'Jahr zu, mitten wieder auf',
    dev: 'iPhone',
    steps: [
      [q('.calbtn'), 1600],
      [q('.calbtn'), 300],
      [q('.calbtn'), 1700]
    ]
  },
  {
    n: 'Jahr auf aus offenem Monat, Monat tippen',
    dev: 'iPhone',
    steps: [
      [q('#homeTitle'), 800],
      [q('.calbtn'), 1300],
      [`document.querySelector('#yearlay [data-act="yrpick"]').click();`, 1200]
    ]
  },
  {
    n: 'Woche dreimal schnell zurück, dann Heute',
    dev: 'iPhone',
    steps: [
      [q('[data-act="weekshift"][data-dir="-1"]'), 120],
      [q('[data-act="weekshift"][data-dir="-1"]'), 120],
      [q('[data-act="weekshift"][data-dir="-1"]'), 900],
      [q('#wkTodayBtn'), 1500]
    ]
  },
  {
    n: 'Monat wechseln: Titel mitten im Rollen umkehren',
    dev: 'iPhone',
    setup: `document.getElementById('homeTitle').click(); await new Promise((r)=>setTimeout(r,900));`,
    steps: [
      ['rollTitle(MONTHS[(S.hm.m+1)%12]+"|"+(S.hm.m===11?S.hm.y+1:S.hm.y), 1);', 200],
      ['rollTitle(MONTHS[S.hm.m]+"|"+S.hm.y, -1);', 1000]
    ]
  },
  {
    n: 'Monat wechseln schnell hin und her',
    dev: 'iPhone',
    setup: `document.getElementById('homeTitle').click(); await new Promise((r)=>setTimeout(r,900));`,
    steps: [
      ['hmMove(-1, null, false);', 150],
      ['hmMove(1, null, false);', 150],
      ['hmMove(-1, null, false);', 1000]
    ]
  },
  {
    n: 'Eintrag öffnen und sofort schließen',
    dev: 'iPhone',
    steps: [
      [
        `const r=[...document.querySelectorAll('#list .row[data-id]')].find((x)=>{const q=x.getBoundingClientRect();return q.top>300&&q.bottom<700;}); r.click();`,
        200
      ],
      [q('[data-act="entryback"]'), 1100]
    ]
  },
  // bewegung-4: Blatt öffnen filmisch – unterbrochen (Zurück bei 1,0 s, Tippen in den Text bei 1,3 s, Umkehr mitten im Schließen)
  {
    n: 'Eintrag öffnen, Zurück bei 1,0 s',
    dev: 'iPhone',
    steps: [
      [
        `const r=[...document.querySelectorAll('#list .row[data-id]')].find((x)=>{const q=x.getBoundingClientRect();return q.top>300&&q.bottom<700;}); r.click();`,
        1000
      ],
      [q('[data-act="entryback"]'), 1100]
    ]
  },
  {
    n: 'Eintrag öffnen, Tippen in den Text bei 1,3 s',
    dev: 'iPhone',
    steps: [
      [
        `const r=[...document.querySelectorAll('#list .row[data-id]')].find((x)=>{const q=x.getBoundingClientRect();return q.top>300&&q.bottom<700;}); r.click();`,
        1300
      ],
      [`document.getElementById('entry').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));`, 900],
      [`document.activeElement.blur(); document.querySelector('[data-act="entryback"]').click();`, 1100]
    ]
  },
  {
    n: 'Eintrag öffnen, schließen und mitten darin wieder öffnen',
    dev: 'iPhone',
    steps: [
      [
        `const r=[...document.querySelectorAll('#list .row[data-id]')].find((x)=>{const q=x.getBoundingClientRect();return q.top>300&&q.bottom<700;}); r.click();`,
        1500
      ],
      [q('[data-act="entryback"]'), 250],
      [`document.getElementById('entry').click();`, 3300],
      [q('[data-act="entryback"]'), 1100]
    ]
  },
  // erstes Zurück schließt nur die Tastatur (Schreibmarke steht im neuen Blatt), erst das zweite das Blatt
  {
    n: 'Heute-Karte öffnen und schließen',
    dev: 'iPhone',
    noToday: true,
    steps: [
      [q('#list .todaycard'), 900],
      [q('[data-act="entryback"]'), 300],
      [q('[data-act="entryback"]'), 1100]
    ]
  },
  {
    n: 'Tag in der Woche öffnen und schließen (Blatt von unten)',
    dev: 'iPhone',
    steps: [
      [
        `document.querySelector('#weektrack .mpanel:nth-child(2) .mday.srow[data-key="' + keyOf(today()) + '"]').click();`,
        900
      ],
      [q('[data-act="entryback"]'), 1100]
    ]
  },
  {
    n: 'Einstellungen auf und gleich zu',
    dev: 'iPhone',
    steps: [
      [vis('[data-act="settings"]'), 150],
      [`document.querySelector('#settings [data-act="back"], #settings .floatbtn').click();`, 900]
    ]
  },
  {
    n: 'Suche auf, Wort, zu',
    dev: 'iPhone',
    steps: [
      [vis('[data-act="search"]'), 600],
      [
        `const i=document.getElementById('dq'); i.value='Deich'; i.dispatchEvent(new Event('input',{bubbles:true}));`,
        900
      ],
      [vis('[data-act="search"]'), 900]
    ]
  },
  {
    n: 'Liste scrollen bis eingeklappt und zurück',
    dev: 'iPhone',
    steps: [
      [
        `const h=document.getElementById('home'),t0=performance.now();(function f(n){const k=Math.min(1,(n-t0)/600);h.scrollTop=900*k;if(k<1)requestAnimationFrame(f);})(t0);`,
        1000
      ],
      [q('#homeTitle'), 1400]
    ]
  },
  // Mac
  {
    n: 'Tabs Woche → Monat → Jahr → Woche',
    dev: 'Mac',
    steps: [
      [q('#scMonth'), 900],
      [q('#scYear'), 1100],
      [q('#scWeek'), 1100]
    ]
  },
  {
    n: 'Tab mitten im Wechsel',
    dev: 'Mac',
    steps: [
      [q('#scMonth'), 180],
      [q('#scWeek'), 180],
      [q('#scMonth'), 1000]
    ]
  },
  {
    n: 'Kalender einfahren, mitten wieder aus',
    dev: 'Mac',
    steps: [
      [q('#homeTitle'), 200],
      [q('#homeTitle'), 1000]
    ]
  },
  {
    n: 'Liste scrollen (Kalender fährt ein) und hoch',
    dev: 'Mac',
    steps: [
      [
        `const L=document.getElementById('list');let n=0;(function f(){L.dispatchEvent(new WheelEvent('wheel',{deltaY:40,bubbles:true,cancelable:true}));if(++n<12)requestAnimationFrame(f);})();`,
        900
      ],
      [
        `const L=document.getElementById('list');L.scrollTop=0;let n=0;(function f(){L.dispatchEvent(new WheelEvent('wheel',{deltaY:-60,bubbles:true,cancelable:true}));if(++n<10)requestAnimationFrame(f);})();`,
        1000
      ]
    ]
  },
  {
    n: 'Einträge schnell durchklicken',
    dev: 'Mac',
    steps: [
      [`document.querySelectorAll('#list .row[data-id]')[2].click();`, 120],
      [`document.querySelectorAll('#list .row[data-id]')[3].click();`, 120],
      [`document.querySelectorAll('#list .row[data-id]')[4].click();`, 1100]
    ]
  },
  // bewegung-3: Eintrag wechseln am Mac (Filter „Mac Eintrag“)
  {
    n: 'Mac Eintrag wechseln: Karte, Pfeiltaste, Kalendertag',
    dev: 'Mac',
    steps: [
      [`document.querySelectorAll('#list .row[data-id]')[2].click();`, 1100],
      ['switchEntry(-1);', 1100],
      [`const c=document.querySelector('#sctrack > :nth-child(2) .is-entry:not(.is-sel)'); c && c.click();`, 1100]
    ]
  },
  {
    n: 'Mac Eintrag wechseln: gleiche Anrede',
    dev: 'Mac',
    setup: `S.entries.slice(0, 6).forEach((e) => { e.title = 'Guten Abend.'; }); renderHome(); document.querySelectorAll('#list .row[data-id]')[1].click(); await new Promise((r)=>setTimeout(r,1200));`,
    steps: [
      [`document.querySelectorAll('#list .row[data-id]')[2].click();`, 1100],
      [`document.querySelectorAll('#list .row[data-id]')[3].click();`, 1100]
    ]
  },
  {
    n: 'Mac Eintrag schnell durchklicken und zurück',
    dev: 'Mac',
    setup: `document.querySelectorAll('#list .row[data-id]')[1].click(); await new Promise((r)=>setTimeout(r,1200));`,
    steps: [
      [`document.querySelectorAll('#list .row[data-id]')[2].click();`, 90],
      [`document.querySelectorAll('#list .row[data-id]')[3].click();`, 90],
      [`document.querySelectorAll('#list .row[data-id]')[4].click();`, 250],
      [`document.querySelectorAll('#list .row[data-id]')[1].click();`, 1200]
    ]
  },
  {
    n: 'Monat blättern schnell, dann Heute',
    dev: 'Mac',
    setup: `document.getElementById('scMonth').click(); await new Promise((r)=>setTimeout(r,900));`,
    steps: [
      [q('[data-act="sideshift"][data-dir="-1"]'), 100],
      [q('[data-act="sideshift"][data-dir="-1"]'), 100],
      [q('[data-act="sideshift"][data-dir="-1"]'), 700],
      [q('#scTodayBtn'), 1800]
    ]
  },
  {
    n: 'Neuer Eintrag (⌘N) und Einstellungen',
    dev: 'Mac',
    steps: [
      [`document.dispatchEvent(new KeyboardEvent('keydown',{key:'n',metaKey:true,ctrlKey:true,bubbles:true}));`, 900],
      [vis('[data-act="settings"]'), 1100],
      [vis('[data-act="settings"]'), 1300]
    ]
  },
  {
    n: 'Suche auf, Wort, Esc',
    dev: 'Mac',
    steps: [
      [q('#searchBtn'), 700],
      [
        `const i=document.getElementById('dq'); i.value='Tee'; i.dispatchEvent(new Event('input',{bubbles:true}));`,
        900
      ],
      [`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));`, 900]
    ]
  }
);
const LEFT = [
  'wkg',
  'ygnt',
  'lcv',
  'cmorph',
  'tsfade',
  'snapping',
  'swiping',
  'dragging',
  'closing',
  'sfx',
  'lp-press',
  'mfade',
  'ymx',
  'ymL',
  'yrt',
  'ylock',
  'ygh',
  'wc',
  'flipping',
  'leaving',
  'returning',
  'retin',
  'a4-out',
  'rl',
  'mxf',
  'plt',
  'plo',
  'plv',
  'rgl',
  'rgo',
  'roll',
  'sqt',
  'sqk',
  'sfc'
];
const srv = await startServer();
await launch();
if (!FILTER) fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true }); // mit Filter: nur die betroffenen Abläufe neu
const report = [];
for (const f of FLOWS) {
  if (FILTER && !(f.n + ' ' + f.dev).toLowerCase().includes(FILTER)) continue;
  const env = await open(f.dev, srv.url, { motion: true, dsf: 1 });
  const { page, ctx } = env;
  await seed(
    page,
    entries(await page.evaluate(() => keyOf(today()))).filter((e, i) => !(f.noToday && i === 0))
  );
  await page.waitForTimeout(2200);
  if (f.setup) {
    await page.evaluate(`(async()=>{${f.setup}})()`);
    await page.waitForTimeout(1500);
  }
  const dir = OUT + '/' + (f.dev + ' ' + f.n).replace(/[^\wäöüÄÖÜß]+/g, '_');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir);
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  let marks = [];
  cdp.on('Page.screencastFrame', async (e) => {
    frames.push({ t: e.metadata.timestamp, d: e.data });
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId });
    } catch (x) {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 });
  await page.waitForTimeout(300);
  for (const [code, ms] of f.steps) {
    const t = await page.evaluate((c) => {
      try {
        new Function(c)();
      } catch (e) {
        return 'ERR ' + e.message;
      }
      return Date.now() / 1000;
    }, code);
    marks.push(t);
    await page.waitForTimeout(ms);
  }
  await page.waitForTimeout(400);
  await cdp.send('Page.stopScreencast');
  // CDP liefert Bilder gelegentlich vertauscht – nach Zeitstempel ordnen, sonst meldet glitch.py Scheinsprünge
  frames.sort((a, b) => a.t - b.t);
  frames.forEach((fr, i) =>
    fs.writeFileSync(dir + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(fr.d, 'base64'))
  );
  fs.writeFileSync(dir + '/meta.json', JSON.stringify({ n: f.n, dev: f.dev, t: frames.map((x) => x.t), marks }));
  await page.waitForTimeout(1200);
  const left = await page.evaluate((LEFT) => {
    const out = [];
    for (const c of LEFT)
      for (const el of document.getElementsByClassName(c))
        out.push('Klasse .' + c + ' an ' + (el.id ? '#' + el.id : el.className.split(' ')[0]));
    for (const el of document.querySelectorAll(
      '.wm, .rn, .ro, .rg, .cro, .crn, .morphghost, .pageturn, .lp-pv, .rep, .ygh, .rplate, #eDn b.o, .sqo, .sqc'
    ))
      if (el.getBoundingClientRect().width || el.matches('.sqo, .sqc')) out.push('Rest ' + el.className.split(' ')[0]);
    for (const el of [
      document.getElementById('list'),
      ...document.querySelectorAll('#home > .herorest, #sidecal, #sidecal .scinner')
    ])
      if (el && el.style.transform)
        out.push('Inline-transform an ' + (el.id || el.className.split(' ')[0]) + ': ' + el.style.transform);
    const run = document
      .getAnimations()
      .filter(
        (a) =>
          a.playState === 'running' &&
          a.effect &&
          a.effect.getComputedTiming().iterations !== Infinity &&
          !(a.effect.target && a.effect.target.closest && a.effect.target.closest('.ecaret'))
      );
    for (const a of run.slice(0, 5)) {
      const t = a.effect.target;
      out.push(
        'läuft noch: ' +
          (a.animationName || a.transitionProperty || 'WAAPI') +
          ' an ' +
          (t.id || (t.className && t.className.baseVal === undefined ? t.className.split(' ')[0] : t.tagName))
      );
    }
    const pend = document
      .getAnimations()
      .filter(
        (a) =>
          a.playState === 'paused' ||
          (a.playState === 'finished' &&
            a.effect &&
            a.effect.getComputedTiming().fill !== 'none' &&
            !(a.effect.target && a.effect.target.closest && a.effect.target.closest('.ylay')))
      );
    if (pend.length) out.push(pend.length + ' angehaltene/stehengebliebene Animationen (fill)');
    return out;
  }, LEFT);
  report.push({
    n: f.n,
    dev: f.dev,
    frames: frames.length,
    left,
    err: env.errors.slice(0, 3),
    stepErr: marks.filter((m) => typeof m === 'string')
  });
  await ctx.close();
}
await shutdown();
srv.close();
if (!FILTER) fs.writeFileSync(OUT + '/report.json', JSON.stringify(report, null, 1));
for (const r of report)
  console.log(
    (r.left.length || r.err.length || r.stepErr.length ? '✗ ' : '✓ ') +
      r.dev +
      ' · ' +
      r.n +
      ' (' +
      r.frames +
      ' Bilder)' +
      (r.left.length ? '\n    ' + r.left.join('\n    ') : '') +
      (r.err.length ? '\n    Fehler: ' + r.err.join(' | ') : '') +
      (r.stepErr.length ? '\n    Schritt: ' + r.stepErr.join(' | ') : '')
  );
