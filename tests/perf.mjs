// Messung „Messen statt schätzen“: node tests/perf.mjs [Filter] [--stack] [--rate=6] [--comp]
// Playwright headless Chrome, CPU 4× gedrosselt (--rate=6 stellt Stromsparmodus nach), Bewegung an (reducedMotion aus), 45 Einträge über 3 Monate, je Ablauf 3 Wiederholungen.
// Je Richtung (hin / zurück) ein Messfenster = Dauer der Bewegung + 100 ms. Ausgabe: Markdown-Tabelle (stdout) und tests/PERF.md (Abschnitt „Aktuell“ wird ersetzt;
// mit --save=vorher bzw. --save=nachher wird der gleichnamige Abschnitt geschrieben).
//  · Layouts nach 1. Bild: Trace-Ereignisse „Layout“ (L) und „UpdateLayoutTree“ (S, Stil) NACH dem Ende des ersten Commit nach dem Auslöser
//  · längstes Bild: größter rAF-Abstand nach dem ersten Bild; Bilder > 16,7 ms: Anzahl rAF-Abstände > 17,5 ms; Main-Aufgaben: RunTask (Hauptfaden: Skript+Stil+Layout+Paint-Aufzeichnung+Commit; ohne Raster/Compositor) > 16 ms, Anzahl und längste, nach dem 1. Bild
//  · 1. Bild: Auslöser bis Ende des ersten Commit (gesamt) / davon Handler (synchron) / Stil / Layout
//  · Wert = schlechtester von 3 Wiederholungen. --stack schreibt zu jedem späten Layout den Auslöser (JS-Stapel) aus dem Trace.
import fs from 'node:fs';
import { startServer } from './server.mjs';
import { launch, shutdown, open, seed } from './helpers.mjs';

const args = process.argv.slice(2), FILTER = args.find((a) => !a.startsWith('--')) || '', STACK = args.includes('--stack');
const COMP = args.includes('--comp'); // zusätzlich Kompositor-Bilder (DrawFrame) während der Bewegung: zeigt, ob die Bewegung selbst flüssig bleibt, auch wenn der Hauptfaden hängt
const SAVE = (args.find((a) => a.startsWith('--save=')) || '').slice(7), REPS = 3, RATE = +((args.find((a) => a.startsWith('--rate=')) || '').slice(7) || 4), OUT = new URL('./PERF.md', import.meta.url).pathname;

const entries = (today) => { // 45 Einträge, alle 2 Tage rückwärts ab heute (~ 3 Monate), Titel/Texte unterschiedlich lang
  const t = new Date(today + 'T12:00:00'), L = ['Heute war ein ruhiger Tag am Deich und ich habe viel nachgedacht.', 'Danach gab es Tee.', 'Noch ein Eintrag.', 'Lange Zeile über das Wetter, den Wind, die Boote im Hafen und was sonst noch so war an diesem Tag, damit die Karte zwei Zeilen braucht.'];
  return Array.from({ length: 45 }, (_, i) => { const d = new Date(t); d.setDate(d.getDate() - i * 2); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return { id: 'p' + i, date: k, title: ['Liebe Anna', 'Guten Morgen.', 'Am Deich', 'Notizen'][i % 4] + ' ' + i, text: L[i % 4] }; });
};
const click = (sel) => `const b=document.querySelector(${JSON.stringify(sel)}); b.click();`;
const seg = (l) => `[...document.querySelectorAll('[data-act="ylayout"][data-l="${l}"]')].find((b)=>b.getBoundingClientRect().width>0).click();`; // sichtbarer Umschalter Monate | Übersicht
const hover = `const b=[...document.querySelectorAll('.yseg')].find((x)=>x.getBoundingClientRect().width>0); b && b.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));`; // Zeiger kommt über den Schalter
const rowAt = `const rs=[...document.querySelectorAll('#list .row')].filter((r)=>{const q=r.getBoundingClientRect();return q.top>260&&q.bottom<700;}); const r=rs[0]; r.click();`;
const P = { iPhone: 'iPhone', Mac: 'Mac' };
// Liste scrollen wie mit dem Finger: scrollTop je Bild (zeitbasiert, ~1,8 px/ms), über Monatsgrenzen (Titel + Jahreslinie gekoppelt)
const scrollBy = (dy, ms) => `const h=document.getElementById('home'),s0=h.scrollTop,t0=performance.now();(function f(n){const k=Math.min(1,(n-t0)/${ms});h.scrollTop=s0+${dy}*k;if(k<1)requestAnimationFrame(f);})(t0);`;
// Touch-Ereignisse auf einer Karte (Gedrückt halten, Löschen-Wischen); Touch-Objekte wie im Browser
const touchOn = (type, dx) => `const r=window.__row||(window.__row=[...document.querySelectorAll('#list .row:not(.todaycard)')].find((x)=>{const q=x.getBoundingClientRect();return q.top>300&&q.bottom<700;}));const q=r.getBoundingClientRect();
  const t=new Touch({identifier:1,target:r,clientX:q.left+200+(${dx}||0),clientY:q.top+20});r.dispatchEvent(new TouchEvent('${type}',{touches:'${type}'==='touchend'?[]:[t],changedTouches:[t],targetTouches:'${type}'==='touchend'?[]:[t],bubbles:true,cancelable:true}));`;
const swipe = (to) => `${touchOn('touchstart', 0)} let i=0;const t0=performance.now();(function f(n){const k=Math.min(1,(n-t0)/260);eval(${JSON.stringify(touchOn('touchmove', 'DX'))}.replace('DX',String(Math.round(${to}*k))));if(k<1)requestAnimationFrame(f);else eval(${JSON.stringify(touchOn('touchend', 'DX'))}.replace('DX',String(${to})));})(t0);`;
// Ablauf: { n, dev, setup (Seite-JS, async), a: [Code, ms, Name], b: [Code, ms, Name], pre: [Code, ms] (optional, vor jeder Richtung, z. B. Zeiger über dem Knopf) }
const SC = [
  { n: 'Leerlauf (Vergleich, nichts passiert)', dev: P.Mac, a: ['', 700, 'ruhig'], b: ['', 700, 'ruhig'] },
  { n: 'Leerlauf (Vergleich, nichts passiert)', dev: P.iPhone, a: ['', 700, 'ruhig'], b: ['', 700, 'ruhig'] },
  { n: 'Eintrag öffnen / schließen', dev: P.iPhone, a: [rowAt, 720, 'öffnen'], b: [click('[data-act="entryback"]'), 720, 'schließen'] },
  { n: 'Eintrag öffnen / schließen', dev: P.Mac, a: [`const rs=document.querySelectorAll('#list .row'); (document.querySelector('#list .row.is-current')===rs[2]?rs[3]:rs[2]).click();`, 950, 'Klick in Liste'], b: [`const rs=document.querySelectorAll('#list .row'); (document.querySelector('#list .row.is-current')===rs[2]?rs[3]:rs[2]).click();`, 950, 'Klick zurück'] },
  { n: 'Monat ausfahren / einfahren', dev: P.iPhone, a: [click('#homeTitle'), 650, 'ausfahren'], b: [click('#homeTitle'), 650, 'einfahren'] },
  { n: 'Kalender ein / aus (Titel)', dev: P.Mac, setup: `document.getElementById('scWeek').click(); await new Promise((r)=>setTimeout(r,900));`, a: [click('#homeTitle'), 650, 'einfahren'], b: [click('#homeTitle'), 650, 'ausfahren'] },
  { n: 'Monat wechseln', dev: P.iPhone, setup: `document.getElementById('homeTitle').click(); await new Promise((r)=>setTimeout(r,1000));`, a: [`hmMove(1, null, false);`, 900, 'vor'], b: [`hmMove(-1, null, false);`, 900, 'zurück'] },
  { n: 'Monat wechseln', dev: P.Mac, setup: `document.getElementById('scMonth').click(); await new Promise((r)=>setTimeout(r,900));`, a: [click('[data-act="sideshift"][data-dir="-1"]'), 800, 'zurück'], b: [click('[data-act="sideshift"][data-dir="1"]'), 800, 'vor'] },
  { n: 'Jahresübersicht auf / zu', dev: P.iPhone, a: [click('.calbtn'), 1000, 'auf'], b: [click('.calbtn'), 1000, 'zu'] },
  { n: 'Jahresübersicht auf / zu', dev: P.Mac, setup: `document.getElementById('scMonth').click(); await new Promise((r)=>setTimeout(r,900));`, a: [click('#scYear'), 1000, 'Tab Jahr'], b: [click('#scMonth'), 1000, 'Tab Monat'] },
  { n: 'Jahr Monate ⇄ Übersicht', dev: P.iPhone, setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400));`, a: [seg('overview'), 950, 'Übersicht'], b: [seg('months'), 950, 'Monate'] },
  { n: 'Jahr Monate ⇄ Übersicht', dev: P.Mac, setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400));`, a: [seg('overview'), 950, 'Übersicht'], b: [seg('months'), 950, 'Monate'] },
  { n: 'Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf)', dev: P.iPhone, pre: [hover, 120], setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400));`, a: [seg('overview'), 950, 'Übersicht'], b: [seg('months'), 950, 'Monate'] },
  { n: 'Jahr Monate ⇄ Übersicht (Finger/Zeiger vorher auf dem Knopf)', dev: P.Mac, pre: [hover, 300], setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400));`, a: [seg('overview'), 950, 'Übersicht'], b: [seg('months'), 950, 'Monate'] },
  // Jahr blättern (Pfeile ‹ › bzw. Wischen): iPhone über yrMove (Wischen ruft es auf), Mac über die Pfeile der Kapsel; je Monate- und Übersicht-Ansicht
  { n: 'Jahr blättern (Monate)', dev: P.iPhone, setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400));`, a: [`yrMove(-1);`, 900, 'zurück'], b: [`yrMove(1);`, 900, 'vor'] },
  { n: 'Jahr blättern (Übersicht)', dev: P.iPhone, setup: `document.querySelector('.calbtn').click(); await new Promise((r)=>setTimeout(r,1400)); ${seg('overview')} await new Promise((r)=>setTimeout(r,1400));`, a: [`yrMove(-1);`, 900, 'zurück'], b: [`yrMove(1);`, 900, 'vor'] },
  { n: 'Jahr blättern (Monate)', dev: P.Mac, setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400));`, a: [click('[data-act="sideshift"][data-dir="-1"]'), 900, 'zurück'], b: [click('[data-act="sideshift"][data-dir="1"]'), 900, 'vor'] },
  { n: 'Jahr blättern (Übersicht)', dev: P.Mac, setup: `document.getElementById('scYear').click(); await new Promise((r)=>setTimeout(r,1400)); ${seg('overview')} await new Promise((r)=>setTimeout(r,1400));`, a: [click('[data-act="sideshift"][data-dir="-1"]'), 900, 'zurück'], b: [click('[data-act="sideshift"][data-dir="1"]'), 900, 'vor'] },
  { n: 'Suche auf / zu', dev: P.iPhone, a: [`const b=[...document.querySelectorAll('[data-act="search"]')].find((x)=>x.getBoundingClientRect().width>0); b.click();`, 650, 'auf'], b: [`const b=[...document.querySelectorAll('[data-act="search"]')].find((x)=>x.getBoundingClientRect().width>0); b.click();`, 650, 'zu'] },
  { n: 'Suche auf / zu', dev: P.Mac, a: [click('#searchBtn'), 650, 'auf'], b: [click('#searchBtn'), 650, 'zu'] },
  { n: 'Einstellungen auf / zu', dev: P.iPhone, a: [click('[data-act="settings"]'), 650, 'auf'], b: [`document.querySelector('#settings [data-act="back"], #settings .floatbtn').click();`, 650, 'zu'] },
  { n: 'Liste scrollen (Titel + Jahreslinie gekoppelt)', dev: P.iPhone, setup: `document.getElementById('home').scrollTop=400;`, a: [scrollBy(1300, 700), 750, 'runter'], b: [scrollBy(-1300, 700), 750, 'hoch'] },
  { n: 'Gedrückt halten (Vorschau)', dev: P.iPhone, a: [touchOn('touchstart', 0), 1150, 'halten'], b: [touchOn('touchend', 0) + `window.__row=null;document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));`, 700, 'schließen'] },
  { n: 'Löschen-Wischen', dev: P.iPhone, a: [swipe(-110), 900, 'auf'], b: [`window.__row=null;closeRow();`, 650, 'zu'] },
  { n: 'Einstellungen auf / zu', dev: P.Mac, a: [click('[data-act="settings"]'), 950, 'auf'], b: [click('[data-act="settings"]'), 1250, 'zu'] },
];

const srv = await startServer(); await launch();
const med = (a) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0;
const f1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const results = [], notes = [];
for (const sc of SC) {
  if (FILTER && !(sc.n + ' ' + sc.dev).toLowerCase().includes(FILTER.toLowerCase())) continue;
  const env = await open(sc.dev, srv.url, { motion: true }); const { page, ctx } = env;
  await seed(page, entries(await page.evaluate(() => keyOf(today())))); await page.waitForTimeout(3000);
  if (process.env.INJECT) await page.addStyleTag({ content: process.env.INJECT }); // Experiment: CSS zusätzlich einspielen
  if (sc.setup) { await page.evaluate(`(async()=>{${sc.setup}})()`); await page.waitForTimeout(2500); }
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  await page.evaluate(() => { window.__f = []; window.__on = false; let last = 0; const tick = (t) => { if (window.__on && last) window.__f.push([t, t - last]); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  const events = []; cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
  const cats = ['devtools.timeline', 'blink.user_timing', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame'].concat(STACK ? ['disabled-by-default-devtools.timeline.stack', 'devtools.timeline.invalidationTracking'] : []);
  const agg = {};
  for (let rep = 0; rep < REPS; rep++) {
    events.length = 0;
    await cdp.send('Tracing.start', { traceConfig: { includedCategories: cats }, transferMode: 'ReportEvents' });
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    const frames = {};
    for (const [key, [code, ms, name]] of [['a', sc.a], ['b', sc.b]]) {
      const tag = key + rep;
      if (sc.pre) { await page.evaluate(sc.pre[0]); await page.waitForTimeout(sc.pre[1]); } // z. B. Zeiger über dem Knopf (Mac) bzw. Finger auf dem Knopf vor dem Loslassen (iPhone)
      const [p0, hand] = await page.evaluate(({ code, tag }) => { window.__f = []; window.__on = true; performance.mark(tag + '-start'); const p0 = performance.now();
        new Function(code)(); return [p0, performance.now() - p0]; }, { code, tag });
      await page.waitForTimeout(ms + 100);
      frames[tag] = { p0, hand, ms: ms + 100, fr: await page.evaluate((t) => { window.__on = false; performance.mark(t + '-end'); return window.__f.slice(); }, tag), name, key };
      await page.waitForTimeout(700);
    }
    await cdp.send('Tracing.end'); await done;
    for (const [tag, F] of Object.entries(frames)) {
      const T0 = (events.find((e) => e.name === tag + '-start') || {}).ts, T1 = (events.find((e) => e.name === tag + '-end') || {}).ts;
      if (!T0 || !T1) { notes.push('Marke fehlt: ' + sc.n + ' ' + tag); continue; }
      const inW = events.filter((e) => e.ts >= T0 && e.ts <= T1 && e.ph === 'X');
      const mainTid = (events.find((e) => e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain') || inW.find((e) => e.name === 'UpdateLayoutTree') || {}).tid;
      const commit = inW.filter((e) => e.name === 'Commit').sort((x, y) => x.ts - y.ts)[0];
      const fcEnd = commit ? commit.ts + (commit.dur || 0) : T0;
      const pre = inW.filter((e) => e.ts < fcEnd), post = inW.filter((e) => e.ts >= fcEnd);
      const sum = (l, n) => l.filter((e) => e.name === n).reduce((s, e) => s + e.dur, 0) / 1000;
      const lay = post.filter((e) => e.name === 'Layout'), sty = post.filter((e) => e.name === 'UpdateLayoutTree');
      const toPage = (ts) => F.p0 + (ts - T0) / 1000, fcP = toPage(fcEnd);
      const gaps = F.fr.filter(([t, g]) => t - g >= fcP).map((x) => x[1]);
      const tasks = post.filter((e) => e.name === 'RunTask').map((e) => e.dur / 1000);
      const T2 = T0 + (F.ms - 100) * 1000, dfs = events.filter((e) => e.name === 'DrawFrame' && e.ts >= fcEnd && e.ts <= T2).map((e) => e.ts).sort((x, y) => x - y); // Kompositor: gezeichnete Bilder während der Bewegung
      const dgap = dfs.slice(1).map((t, i) => (t - dfs[i]) / 1000);
      const r = { L: lay.length, S: sty.length, lay: Math.max(0, ...lay.map((e) => e.dur / 1000)), longest: Math.max(0, ...gaps), over: gaps.filter((g) => g > 17.5).length, task: Math.max(0, ...tasks), tover: tasks.filter((t) => t > 16).length,
        first: (fcEnd - T0) / 1000, hand: F.hand, cg: Math.max(0, ...dgap), cn: dgap.filter((g) => g > 20).length, cf: dfs.length, fS: sum(pre, 'UpdateLayoutTree'), fL: sum(pre, 'Layout'),
        // Rechenzeit des Hauptfadens (Thread-Zeit tdur statt Wanduhr): unempfindlich, wenn die Maschine nebenher ausgelastet ist
        cpu1: pre.filter((e) => e.name === 'RunTask' && e.tid === mainTid).reduce((s, e) => s + (e.tdur || 0), 0) / 1000, cpu: inW.filter((e) => e.name === 'RunTask' && e.tid === mainTid).reduce((s, e) => s + (e.tdur || 0), 0) / 1000 };
      if (STACK) { // Ursache je spätem Layout: umschließende JS-Ereignisse (FunctionCall/Timer/rAF) samt Installationsstelle des Timers
        const fr = (d) => ((d && d.stackTrace) || []).slice(0, 3).map((s) => s.functionName + ':' + s.url.split('/').pop() + ':' + s.lineNumber).join(' < ');
        const tin = new Map(events.filter((e) => e.name === 'TimerInstall').map((e) => [e.args.data.timerId, fr(e.args.data) + ' (' + e.args.data.timeout + 'ms)']));
        const raf = new Map(events.filter((e) => e.name === 'RequestAnimationFrame').map((e) => [e.args.data.id, fr(e.args.data)]));
        const js = events.filter((e) => e.ph === 'X' && /^(FunctionCall|TimerFire|FireAnimationFrame|EventDispatch|FireIdleCallback|XHRReadyStateChange|v8.callFunction)$/.test(e.name));
        if (process.env.FIRST) { console.log('--- 1. Bild', tag); const sm = {}; for (const e of pre) if (/^(ParseHTML|Layout|UpdateLayoutTree|Paint|PrePaint|FunctionCall|EvaluateScript|v8.compile|MinorGC|MajorGC|HitTest|UpdateLayer|Layerize)$/.test(e.name)) sm[e.name] = (sm[e.name] || 0) + e.dur / 1000; console.log('Summe vor 1. Bild (ms):', Object.entries(sm).map(([k, v]) => k + '=' + Math.round(v)).join(' ')); for (const e of pre.filter((x) => x.name === 'UpdateLayoutTree' && x.dur > 3000)) console.log('UpdateLayoutTree', Math.round(e.dur / 1000) + 'ms', 'Elemente', e.args && e.args.elementCount, '@' + Math.round((e.ts - T0) / 1000));
          const cnt = {}; for (const e of events.filter((x) => x.ts >= T0 && x.ts < fcEnd && /StyleRecalcInvalidationTracking|StyleInvalidatorInvalidationTracking/.test(x.name))) { const d = e.args.data || {}; const k = e.name.slice(0, 18) + ' ' + d.reason + ' ' + (d.extraData || '') + ' <' + (d.nodeName || '').slice(0, 40) + '> ' + fr(d); cnt[k] = (cnt[k] || 0) + 1; }
          console.log(Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => n + '× ' + k).join('\n')); }
        const tasks14 = post.filter((e) => e.name === 'RunTask' && e.dur > 14000).map((e) => { const kids = {}; for (const c of events) if (c.ph === 'X' && c !== e && c.tid === e.tid && c.ts >= e.ts && c.ts + c.dur <= e.ts + e.dur && /^(Layout|UpdateLayoutTree|PrePaint|Paint|Layerize|Commit|FunctionCall|TimerFire|FireAnimationFrame|EventDispatch|HitTest|ParseHTML|RunMicrotasks|v8.run|ProfileCall|GC|MajorGC|MinorGC|UpdateLayer|CompositeLayers|Animation|ScheduleStyleRecalculation)$/.test(c.name)) kids[c.name] = (kids[c.name] || 0) + c.dur / 1000; const fn = js.filter((j) => j.ts <= e.ts + e.dur && j.ts + j.dur >= e.ts && j.tid === e.tid && j.name !== 'EventDispatch').map((j) => { const d = (j.args && j.args.data) || {}; return j.name === 'TimerFire' ? 'Timer[' + tin.get(d.timerId) + ']' : j.name === 'FireAnimationFrame' ? 'rAF[' + raf.get(d.id) + ']' : (d.functionName || '?') + ':' + String(d.url || '').split('/').pop() + ':' + d.lineNumber; }).slice(0, 2).join(' | '); return 'TASK ' + Math.round(e.dur / 1000) + 'ms @' + Math.round((e.ts - T0) / 1000) + 'ms ' + Object.entries(kids).map(([k, v]) => k + '=' + Math.round(v)).join(' ') + ' ' + fn; });
        r.late = tasks14.concat([...lay, ...sty].filter((e) => e.name === 'Layout' || e.dur > 1500).map((e) => {
          const enc = js.filter((j) => j.ts <= e.ts && j.ts + j.dur >= e.ts + e.dur && j.tid === e.tid).sort((x, y) => x.dur - y.dur);
          const w = enc.map((j) => { const d = (j.args && j.args.data) || {}; return j.name === 'TimerFire' ? 'Timer[' + tin.get(d.timerId) + ']' : j.name === 'FireAnimationFrame' ? 'rAF[' + raf.get(d.id) + ']' : j.name === 'FunctionCall' ? 'Fn ' + (d.functionName || '?') + ':' + String(d.url || '').split('/').pop() + ':' + d.lineNumber : j.name === 'EventDispatch' ? 'Event ' + d.type : j.name; }).slice(0, 2).join(' in ');
          const bd = (e.args && e.args.beginData) || {};
          return e.name + (bd.dirtyObjects != null ? ' dirty=' + bd.dirtyObjects + '/' + bd.totalObjects : '') + ' ' + (e.dur / 1000 > 4 ? '>4ms ' : '') + '@' + Math.round((e.ts - T0) / 1000) + 'ms ' + (w || '(Frame/Animation)');
        }));
      }
      const a = (agg[F.key] ||= { name: F.name, runs: [] }); a.runs.push(r);
    }
  }
  for (const k of ['a', 'b']) { const a = agg[k]; if (!a) continue; const R = a.runs, mx = (f) => Math.max(...R.map((x) => x[f]));
    const md = (f) => med(R.map((x) => x[f]));
    results.push({ n: sc.n, dev: sc.dev, dir: a.name, L: mx('L'), S: mx('S'), longest: mx('longest'), over: mx('over'), task: mx('task'), tover: mx('tover'), first: mx('first'), hand: mx('hand'), fS: mx('fS'), fL: mx('fL'), cpu1: md('cpu1'), cpu: md('cpu'), cg: mx('cg'), cn: mx('cn'), cf: Math.min(...R.map((x) => x.cf)), late: R.flatMap((x) => x.late || []) }); }
  if (env.errors.length) notes.push(sc.n + ' ' + sc.dev + ': Konsolenfehler ' + env.errors.join(' | '));
  await ctx.close();
}
await shutdown(); srv.close();
const head = '| Ablauf | Gerät | Richtung | Layout (L) / Stil (S) nach 1. Bild | längstes Bild ms | Bilder > 16,7 ms | Main-Aufgaben > 16 ms / längste ms | 1. Bild ms (Handler / Stil / Layout) | CPU Hauptfaden ms, Median (1. Bild / ganzer Ablauf) |' + (COMP ? ' Kompositor: Bilder / Lücken > 20 ms / längste ms |' : '') + '\n|---|---|---|---|---|---|---|---|---|' + (COMP ? '---|' : '') + '\n';
const table = head + results.map((r) => `| ${r.n} | ${r.dev} | ${r.dir} | ${r.L} / ${r.S} | ${f1(r.longest)} | ${r.over} | ${r.tover} / ${f1(r.task)} | ${f1(r.first)} (${f1(r.hand)} / ${f1(r.fS)} / ${f1(r.fL)}) | ${f1(r.cpu1)} / ${f1(r.cpu)} |` + (COMP ? ` ${r.cf} / ${r.cn} / ${f1(r.cg)} |` : '')).join('\n') + '\n';
console.log(table); if (notes.length) console.log(notes.join('\n'));
if (STACK) for (const r of results) if (r.late.length) console.log('## ' + r.n + ' ' + r.dev + ' ' + r.dir + '\n' + r.late.slice(0, 40).join('\n'));
if (SAVE && !FILTER) {
  const title = { vorher: 'VORHER (Commit 069586e)', nachher: 'NACHHER' }[SAVE] || SAVE;
  let md = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '# Messung Animationen (tests/perf.mjs)\n\nCPU 4× gedrosselt, headless Chrome, 45 Einträge, je Ablauf 3 Wiederholungen, Wert = schlechtester von 3.\n';
  const sec = '\n## ' + title + '\n\n' + table + (notes.length ? '\n' + notes.join('\n') + '\n' : '');
  const re = new RegExp('\\n## ' + title.replace(/[()]/g, '\\$&') + '\\n[\\s\\S]*?(?=\\n## |$)');
  md = re.test(md) ? md.replace(re, sec) : md + sec; fs.writeFileSync(OUT, md);
}
