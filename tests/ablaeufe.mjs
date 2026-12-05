// Gemeinsame Abläufe für tests/perf.mjs (Messung) und tests/strom.mjs (Stromsparmodus-Prüfung)
export const entries = (today) => {
  // 45 Einträge, alle 2 Tage rückwärts ab heute (~ 3 Monate), Titel/Texte unterschiedlich lang
  const t = new Date(today + 'T12:00:00'),
    L = [
      'Heute war ein ruhiger Tag am Deich und ich habe viel nachgedacht.',
      'Danach gab es Tee.',
      'Noch ein Eintrag.',
      'Lange Zeile über das Wetter, den Wind, die Boote im Hafen und was sonst noch so war an diesem Tag, damit die Karte zwei Zeilen braucht.'
    ];
  return Array.from({ length: 45 }, (_, i) => {
    const d = new Date(t);
    d.setDate(d.getDate() - i * 2);
    const k =
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return {
      id: 'p' + i,
      date: k,
      title: ['Liebe Anna', 'Guten Morgen.', 'Am Deich', 'Notizen'][i % 4] + ' ' + i,
      text: L[i % 4]
    };
  });
};
export const click = (sel) => `const b=document.querySelector(${JSON.stringify(sel)}); b.click();`;
// sichtbarer Umschalter Monate | Übersicht
export const seg = (l) =>
  `[...document.querySelectorAll('[data-act="ylayout"][data-l="${l}"]')].find((b)=>b.getBoundingClientRect().width>0).click();`;
// Zeiger kommt über den Schalter
export const hover = `const b=[...document.querySelectorAll('.yseg')].find((x)=>x.getBoundingClientRect().width>0); b && b.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));`;
export const rowAt = `const rs=[...document.querySelectorAll('#list .row')].filter((r)=>{const q=r.getBoundingClientRect();return q.top>260&&q.bottom<700;}); const r=rs[0]; r.click();`;
export const P = { iPhone: 'iPhone', Mac: 'Mac' };
// Liste scrollen wie mit dem Finger: scrollTop je Bild (zeitbasiert, ~1,8 px/ms), über Monatsgrenzen (Titel + Jahreslinie gekoppelt)
export const scrollBy = (dy, ms) =>
  `const h=document.getElementById('home'),s0=h.scrollTop,t0=performance.now();(function f(n){const k=Math.min(1,(n-t0)/${ms});h.scrollTop=s0+${dy}*k;if(k<1)requestAnimationFrame(f);})(t0);`;
// Touch-Ereignisse auf einer Karte (Gedrückt halten, Löschen-Wischen); Touch-Objekte wie im Browser
export const touchOn = (
  type,
  dx
) => `const r=window.__row||(window.__row=[...document.querySelectorAll('#list .row:not(.todaycard)')].find((x)=>{const q=x.getBoundingClientRect();return q.top>300&&q.bottom<700;}));const q=r.getBoundingClientRect();
  const t=new Touch({identifier:1,target:r,clientX:q.left+200+(${dx}||0),clientY:q.top+20});r.dispatchEvent(new TouchEvent('${type}',{touches:'${type}'==='touchend'?[]:[t],changedTouches:[t],targetTouches:'${type}'==='touchend'?[]:[t],bubbles:true,cancelable:true}));`;
export const swipe = (to) =>
  `${touchOn('touchstart', 0)} let i=0;const t0=performance.now();(function f(n){const k=Math.min(1,(n-t0)/260);eval(${JSON.stringify(touchOn('touchmove', 'DX'))}.replace('DX',String(Math.round(${to}*k))));if(k<1)requestAnimationFrame(f);else eval(${JSON.stringify(touchOn('touchend', 'DX'))}.replace('DX',String(${to})));})(t0);`;
// Ablauf: { n, dev, setup (Seite-JS, async), a: [Code, ms, Name], b: [Code, ms, Name], pre: [Code, ms] (optional,
// vor jeder Richtung, z. B. Zeiger über dem Knopf) }
export const SC = [
  { n: 'Leerlauf (Vergleich, nichts passiert)', dev: P.Mac, a: ['', 700, 'ruhig'], b: ['', 700, 'ruhig'] },
  { n: 'Leerlauf (Vergleich, nichts passiert)', dev: P.iPhone, a: ['', 700, 'ruhig'], b: ['', 700, 'ruhig'] },
  // bewegung-4: Fläche 0,82 s, Folge bis ≈ 3,1 s; Schließen 0,62 s
  {
    n: 'Eintrag öffnen / schließen',
    dev: P.iPhone,
    a: [rowAt, 3300, 'öffnen'],
    b: [click('[data-act="entryback"]'), 800, 'schließen']
  },
  {
    n: 'Eintrag öffnen / schließen',
    dev: P.Mac,
    a: [
      `const rs=document.querySelectorAll('#list .row'); (document.querySelector('#list .row.is-current')===rs[2]?rs[3]:rs[2]).click();`,
      950,
      'Klick in Liste'
    ],
    b: [
      `const rs=document.querySelectorAll('#list .row'); (document.querySelector('#list .row.is-current')===rs[2]?rs[3]:rs[2]).click();`,
      950,
      'Klick zurück'
    ]
  },
  {
    n: 'Eintrag wechseln (Fläche, Ring, Zählwerk)',
    dev: P.Mac,
    setup: `document.querySelectorAll('#list .row[data-id]')[1].click(); await new Promise((r)=>setTimeout(r,1200));`,
    a: [`document.querySelectorAll('#list .row[data-id]')[2].click();`, 950, 'älter (Karte)'],
    b: [`document.querySelectorAll('#list .row[data-id]')[1].click();`, 950, 'neuer (Karte)']
  },
  {
    n: 'Monat ausfahren / einfahren',
    dev: P.iPhone,
    a: [click('#homeTitle'), 650, 'ausfahren'],
    b: [click('#homeTitle'), 650, 'einfahren']
  },
  {
    n: 'Kalender ein / aus (Titel)',
    dev: P.Mac,
    setup: `document.getElementById('scWeek').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [click('#homeTitle'), 650, 'einfahren'],
    b: [click('#homeTitle'), 650, 'ausfahren']
  },
  {
    n: 'Monat wechseln',
    dev: P.iPhone,
    setup: `document.getElementById('homeTitle').click(); await new Promise((r)=>setTimeout(r,1000));`,
    a: [`hmMove(1, null, false);`, 900, 'vor'],
    b: [`hmMove(-1, null, false);`, 900, 'zurück']
  },
  {
    n: 'Monat wechseln',
    dev: P.Mac,
    setup: `document.getElementById('scMonth').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [click('[data-act="sideshift"][data-dir="-1"]'), 800, 'zurück'],
    b: [click('[data-act="sideshift"][data-dir="1"]'), 800, 'vor']
  },
  // bewegung-5: Öffnen ≈ 1,36 s, Schließen ≈ 1,11 s
  {
    n: 'Jahresübersicht auf / zu',
    dev: P.iPhone,
    a: [click('.calbtn'), 1450, 'auf'],
    b: [click('.calbtn'), 1200, 'zu']
  },
  {
    n: 'Jahresübersicht auf / zu',
    dev: P.Mac,
    setup: `document.getElementById('scMonth').click(); await new Promise((r)=>setTimeout(r,900));`,
    a: [click('#scYear'), 1000, 'Tab Jahr'],
    b: [click('#scMonth'), 1000, 'Tab Monat']
  },
  {
    n: 'Jahr Monate ⇄ Übersicht',
    dev: P.iPhone,
    setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400));`,
    a: [seg('overview'), 950, 'Übersicht'],
    b: [seg('months'), 950, 'Monate']
  },
  {
    n: 'Jahr Monate ⇄ Übersicht',
    dev: P.Mac,
    setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400));`,
    a: [seg('overview'), 950, 'Übersicht'],
    b: [seg('months'), 950, 'Monate']
  },
  {
    n: 'Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf)',
    dev: P.iPhone,
    pre: [hover, 120],
    setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400));`,
    a: [seg('overview'), 950, 'Übersicht'],
    b: [seg('months'), 950, 'Monate']
  },
  {
    n: 'Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf)',
    dev: P.Mac,
    pre: [hover, 300],
    setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400));`,
    a: [seg('overview'), 950, 'Übersicht'],
    b: [seg('months'), 950, 'Monate']
  },
  // Jahr blättern (Pfeile ‹ › bzw. Wischen): iPhone über yrMove (Wischen ruft es auf), Mac über die Pfeile der
  // Kapsel; je Monate- und Übersicht-Ansicht
  {
    n: 'Jahr blättern (Monate)',
    dev: P.iPhone,
    setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400));`,
    a: [`yrMove(-1);`, 900, 'zurück'],
    b: [`yrMove(1);`, 900, 'vor']
  },
  {
    n: 'Jahr blättern (Übersicht)',
    dev: P.iPhone,
    setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400)); ${seg('overview')} await new Promise((r)=>setTimeout(r,1400));`,
    a: [`yrMove(-1);`, 900, 'zurück'],
    b: [`yrMove(1);`, 900, 'vor']
  },
  {
    n: 'Jahr blättern (Monate)',
    dev: P.Mac,
    setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400));`,
    a: [click('[data-act="sideshift"][data-dir="-1"]'), 900, 'zurück'],
    b: [click('[data-act="sideshift"][data-dir="1"]'), 900, 'vor']
  },
  {
    n: 'Jahr blättern (Übersicht)',
    dev: P.Mac,
    setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400)); ${seg('overview')} await new Promise((r)=>setTimeout(r,1400));`,
    a: [click('[data-act="sideshift"][data-dir="-1"]'), 900, 'zurück'],
    b: [click('[data-act="sideshift"][data-dir="1"]'), 900, 'vor']
  },
  {
    n: 'Suche auf / zu',
    dev: P.iPhone,
    a: [
      `const b=[...document.querySelectorAll('[data-act="search"]')].find((x)=>x.getBoundingClientRect().width>0); b.click();`,
      650,
      'auf'
    ],
    b: [
      `const b=[...document.querySelectorAll('[data-act="search"]')].find((x)=>x.getBoundingClientRect().width>0); b.click();`,
      650,
      'zu'
    ]
  },
  { n: 'Suche auf / zu', dev: P.Mac, a: [click('#searchBtn'), 650, 'auf'], b: [click('#searchBtn'), 650, 'zu'] },
  {
    n: 'Einstellungen auf / zu',
    dev: P.iPhone,
    a: [click('[data-act="settings"]'), 650, 'auf'],
    b: [`document.querySelector('#settings [data-act="back"], #settings .floatbtn').click();`, 650, 'zu']
  },
  {
    n: 'Liste scrollen (Titel + Jahreslinie gekoppelt)',
    dev: P.iPhone,
    setup: `document.getElementById('home').scrollTop=400;`,
    a: [scrollBy(1300, 700), 750, 'runter'],
    b: [scrollBy(-1300, 700), 750, 'hoch']
  },
  {
    n: 'Gedrückt halten (Vorschau)',
    dev: P.iPhone,
    a: [touchOn('touchstart', 0), 1150, 'halten'],
    b: [
      touchOn('touchend', 0) +
        `window.__row=null;document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));`,
      700,
      'schließen'
    ]
  },
  {
    n: 'Löschen-Wischen',
    dev: P.iPhone,
    a: [swipe(-110), 900, 'auf'],
    b: [`window.__row=null;closeRow();`, 650, 'zu']
  },
  {
    n: 'Einstellungen auf / zu',
    dev: P.Mac,
    a: [click('[data-act="settings"]'), 950, 'auf'],
    b: [click('[data-act="settings"]'), 1250, 'zu']
  }
];
