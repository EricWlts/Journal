// Kontrast im dunklen Kopf: alle Texte je Lichtstufe (WCAG, ≥ 4,5:1 gegen Kopfton + Verlaufsanteil an der Textposition).
// Jahreszahl und „/y“ ≥ 4,5:1; Zukunftstage (Deckkraft .5, Eric 28.11.2026) ≥ 3:1.
export default (test, h) => {
  const { ok } = h;
  // licht-9: stufenlos – Ortszeiten am 4.12. in Leer (golden 15:30 mit stärkstem Glühen, Sonnenuntergang 16:15,
  // späte Dämmerung 17:30, frühe Nacht 17:50, tiefe Nacht 21:00, Morgen 8:00)
  const STAGES = [
    [[12, 0], 'Tag'],
    [[15, 30], 'goldene Stunde'],
    [[16, 15], 'Sonnenuntergang'],
    [[17, 30], 'späte Dämmerung'],
    [[17, 50], 'frühe Nacht'],
    [[21, 0], 'tiefe Nacht'],
    [[8, 0], 'Morgen']
  ];
  const measure = (page) =>
    page.evaluate(() => {
      const num = (c) => {
        const m = c.match(/[\d.]+/g).map(Number);
        return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 };
      };
      const lin = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      const mix = (f, b, a) => ({ r: f.r * a + b.r * (1 - a), g: f.g * a + b.g * (1 - a), b: f.b * a + b.b * (1 - a) });
      const cs = (el, p) => getComputedStyle(el, p);
      const probe = (v) => {
        const i = document.createElement('i');
        i.style.color = v;
        document.body.appendChild(i);
        const c = num(cs(i).color);
        i.remove();
        return c;
      };
      const tone = probe('var(--head)'),
        hg = probe('var(--hg)'),
        mac = innerWidth >= 960;
      const pieces = '.stickytitle,.ylinew,.mwd,.weekwrap,.wkext,.herorest';
      const st = document.getElementById('stickyTitle').getBoundingClientRect(),
        wk = document.getElementById('weekwrap').getBoundingClientRect();
      const Hs = Math.min(wk.bottom, st.top + 1e4) - st.top,
        out = [];
      const root = document.getElementById('home'),
        hr = root.querySelector('.herorest').getBoundingClientRect(),
        macTop = root.querySelector('.hero').getBoundingClientRect().top,
        macBot = hr.bottom;
      const scope = mac
        ? root.querySelectorAll('.hero, .stickytitle')
        : root.querySelectorAll('.hero, .stickytitle, .ylinew, .mwd, .weekwrap');
      const seen = new Set();
      for (const top of scope)
        for (const el of [top, ...top.querySelectorAll('*')]) {
          if (seen.has(el) || !el.isConnected) continue;
          seen.add(el);
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
          let op = 1,
            vis = true;
          for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
            const c = cs(e);
            op *= +c.opacity;
            if (c.display === 'none' || c.visibility === 'hidden') vis = false;
          }
          if (!vis || op < 0.02) continue;
          const piece = el.closest(pieces);
          let frac = 0;
          if (piece) {
            const pr = piece.getBoundingClientRect();
            if (mac) frac = Math.max(0, Math.min(1, (r.bottom - macTop) / (macBot - macTop)));
            else if (piece.classList.contains('herorest') || piece.classList.contains('wkext')) frac = 1;
            else frac = Math.max(0, Math.min(1, (r.bottom - st.top) / Hs));
          }
          if (mac) frac = Math.max(0, Math.min(1, (r.bottom - macTop) / (macBot - macTop)));
          let bg = mix(hg, tone, hg.a * frac);
          for (let e = el; e && e !== piece && e !== top.parentElement; e = e.parentElement) {
            const c = num(cs(e).backgroundColor);
            if (c.a > 0.05) {
              bg = mix(c, bg, c.a);
              break;
            }
          }
          const t = num(cs(el).color),
            eff = mix(t, bg, t.a * op);
          const l1 = L(eff),
            l2 = L(bg),
            cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          out.push({
            s:
              el.tagName.toLowerCase() +
              '.' +
              [...el.classList].join('.') +
              ' "' +
              el.textContent.trim().slice(0, 12) +
              '"',
            cr,
            op,
            cls: el.className,
            par: el.parentElement.className
          });
        }
      return out;
    });
  const run = async (page, device) => {
    await page.addStyleTag({ content: 'html,html *{transition:none !important}' });
    const res = {};
    for (const [hm, name] of STAGES) {
      await page.evaluate((hm) => {
        const t = sunTimes(new Date(2026, 11, 4, 12), 53.2, 7.5);
        lightPaint(lightVars(lightState(hm[0] * 60 + hm[1], t.r, t.s)));
      }, hm);
      await page.waitForTimeout(200);
      res[name] = await measure(page);
    }
    return res;
  };
  // Zukunftstage (Deckkraft .5) und Tage außerhalb des Monats (.28 im Übergang) sind bewusst leiser: Zukunft ≥ 3:1
  const limit = (x) => (x && /is-future|\bout\b/.test(x.par || '') ? 3 : 4.5);
  test('Kontrast: Kopftexte je Lichtstufe ≥ 4,5:1', async ({ page, device }) => {
    const today = new Date();
    const k = (d) => d.toISOString().slice(0, 10);
    await h.seed(page, [
      { id: 'c1', date: k(today), title: 'x', text: 'Heute' },
      { id: 'c2', date: k(new Date(today - 86400000 * 3)), title: 'y', text: 'Früher' }
    ]);
    await page.waitForTimeout(400);
    const res = await run(page, device);
    const bad = [],
      mins = [];
    for (const [name, list] of Object.entries(res)) {
      ok(list.length > 5, name + ': zu wenige Texte gefunden (' + list.length + ')');
      let m = 99,
        w = '';
      for (const x of list) {
        if (x.cr < m) {
          m = x.cr;
          w = x.s;
        }
        if (x.cr < limit(x)) bad.push(name + ' ' + x.s + ' ' + x.cr.toFixed(2));
      }
      mins.push(name + ' ' + m.toFixed(2) + ' (' + w + ')');
    }
    if (process.env.KONTRAST) console.log('    ' + device + ': ' + mins.join(' | '));
    ok(!bad.length, 'Kontrast zu niedrig: ' + bad.slice(0, 8).join('; '));
  });
};
