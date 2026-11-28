// Messung „Eintrag öffnen/schließen“ (iPhone, CPU 4× gedrosselt): node tests/perf-open.mjs
// Berichtet: Layout-Ereignisse nach dem ersten Bild der Bewegung und das längste Bild (rAF-Abstand) in ms.
import { startServer } from './server.mjs';
import { launch, shutdown, open, seed } from './helpers.mjs';

const srv = await startServer(); await launch();
const env = await open('iPhone', srv.url, { motion: true });
const { page, ctx } = env;
await seed(page, [
  { id: 'p1', date: '2026-11-20', title: 'Liebe Anna', text: 'Heute war ein ruhiger Tag am Deich und ich habe viel nachgedacht.' },
  { id: 'p2', date: '2026-11-19', title: 'Heute war ein ruhiger Tag am Deich', text: 'Danach gab es Tee.' },
  { id: 'p3', date: '2026-11-18', title: 'Guten Morgen.', text: 'Noch ein Eintrag.' },
]);
await page.waitForTimeout(500);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.evaluate(() => { // rAF-Abstände; Marke pro Lauf
  window.__f = []; window.__on = false; let last = 0;
  const tick = (t) => { if (window.__on && last) window.__f.push([t, t - last]); last = t; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const events = [];
cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
const phase = async (name, act) => { // eine Bewegung: Marke, Aktion, 1,3 s warten; Bildabstände per rAF
  await page.evaluate((n) => { window.__f = []; performance.mark(n + '-start'); }, name);
  await act(); await page.waitForTimeout(1300);
  await page.evaluate((n) => performance.mark(n + '-end'), name);
  return page.evaluate(() => window.__f.map((f) => f[1]));
};
const runs = []; let layoutsAfter = 0, worst = 0, firstWorst = 0;
for (let i = 0; i < 5; i++) {
  events.length = 0;
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['devtools.timeline', 'blink.user_timing'] }, transferMode: 'ReportEvents' });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await page.evaluate(() => { window.__on = true; });
  const fo = await phase('open', () => page.evaluate(() => document.querySelector('#list .row[data-id="p1"]').click()));
  const fc = await phase('close', () => page.evaluate(() => document.querySelector('[data-act="entryback"]').click()));
  await page.evaluate(() => { window.__on = false; });
  await cdp.send('Tracing.end'); await done;
  const mark = (n) => (events.find((e) => e.name === n) || {}).ts || 0;
  const res = {};
  for (const [n, fr] of [['open', fo], ['close', fc]]) {
    const t0 = mark(n + '-start'), t1 = mark(n + '-end');
    const inW = events.filter((e) => e.ts >= t0 && e.ts <= t1);
    const lay = inW.filter((e) => e.name === 'Layout' && e.ph === 'X').sort((a, b) => a.ts - b.ts);
    // erstes Bild = erstes Commit/DrawFrame nach dem ersten Layout (Ausgangslage der Bewegung steht)
    const fp = lay.length ? (inW.filter((e) => /^(Commit|DrawFrame|ActivateLayerTree)$/.test(e.name) && e.ts > lay[0].ts).map((e) => e.ts).sort((a, b) => a - b)[0] || lay[0].ts) : 0;
    const after = lay.filter((e) => e.ts > fp).length, late = Math.max(0, ...fr.slice(2)), first = Math.max(0, ...fr.slice(0, 2));
    res[n] = { layoutGesamt: lay.length, layoutNachErstemBild: after, laengstesBildNachDenErsten2: +late.toFixed(1), erste2Bilder: +first.toFixed(1), bilderUeber20ms: fr.slice(2).filter((x) => x > 20).length };
    layoutsAfter += after; worst = Math.max(worst, late); firstWorst = Math.max(firstWorst, first);
  }
  runs.push(res);
  await page.waitForTimeout(300);
}
for (const r of runs) console.log(JSON.stringify(r));
console.log(`Summe Layout nach dem ersten Bild (5× öffnen+schließen): ${layoutsAfter} · längstes Bild nach den ersten 2 je Bewegung: ${worst.toFixed(1)} ms · längste der ersten 2 Bilder (Klick-Handler, Stil-Neuberechnung): ${firstWorst.toFixed(1)} ms`);
console.log('Konsolenfehler: ' + (env.errors.length ? env.errors.join(' | ') : 'keine'));
await ctx.close(); await shutdown(); srv.close();
