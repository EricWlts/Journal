# Auswertung zu tests/glitch.mjs: python3 tests/glitch.py [Filter]
# Je Ablauf: Bild-Differenzen (Graustufen, verkleinert). Gemeldet werden
#  · Blitzer: ein Bild weicht von beiden Nachbarn stark ab, die Nachbarn sind sich aber ähnlich (A-B-A) – etwas taucht für ein Bild auf/verschwindet
#  · Sprünge: mitten in einer Bewegung ist ein Bildwechsel viel größer als die Wechsel davor und danach (Ausreißer je ms)
# Zu jedem Fund ein Streifen (vorher | Fund | nachher | Differenz) unter /tmp/glitch/funde/.
import json, os, sys, glob
from PIL import Image, ImageChops, ImageOps
ROOT = '/tmp/glitch'; F = (sys.argv[1] if len(sys.argv) > 1 else '').lower()
os.makedirs(ROOT + '/funde', exist_ok=True)
def load(p):
    im = Image.open(p).convert('L'); return im.resize((im.width // 3, im.height // 3))
def diff(a, b):
    d = ImageChops.difference(a, b); h = d.histogram(); n = a.width * a.height
    return sum(i * c for i, c in enumerate(h)) / n, d.getbbox()
tot = 0
for d in sorted(glob.glob(ROOT + '/*/meta.json')):
    m = json.load(open(d)); base = os.path.dirname(d)
    if F and F not in (m['dev'] + ' ' + m['n']).lower(): continue
    fs = sorted(glob.glob(base + '/*.jpg')); t = m['t']
    if len(fs) < 4: continue
    ims = [load(p) for p in fs]
    D = [diff(ims[i], ims[i + 1]) for i in range(len(ims) - 1)]
    hits = []
    for i in range(1, len(ims) - 1):
        a, b = D[i - 1][0], D[i][0]; c, box = diff(ims[i - 1], ims[i + 1])
        if a > 0.6 and b > 0.6 and c < 0.3 * min(a, b): hits.append(('Blitzer', i, a, b, D[i - 1][1]))
    for i in range(len(D)):
        dt = max(1, (t[i + 1] - t[i]) * 1000); s = D[i][0] / dt
        nb = [D[j][0] / max(1, (t[j + 1] - t[j]) * 1000) for j in range(max(0, i - 3), min(len(D), i + 4)) if j != i and D[j][0] > 0.05]
        if len(nb) >= 3 and D[i][0] > 1.5:
            nb.sort(); med = nb[len(nb) // 2]
            if s > 4 * med and med > 0.004: hits.append(('Sprung', i + 1, D[i][0], s / med, D[i][1]))
    if not hits: continue
    print('·', m['dev'], m['n'], '–', len(hits), 'Funde')
    for k, (kind, i, x, y, box) in enumerate(hits[:6]):
        tot += 1; ms = (t[i] - t[0]) * 1000
        print('   %s bei Bild %d (%.0f ms): %.2f / %.2f, Bereich %s' % (kind, i, ms, x, y, tuple(v * 3 for v in box) if box else None))
        a, b, c = [Image.open(fs[j]).convert('RGB') for j in (max(0, i - 1), i, min(len(fs) - 1, i + 1))]
        dd = ImageOps.autocontrast(ImageChops.difference(a, b).convert('L')).convert('RGB')
        S = Image.new('RGB', (a.width * 4 + 30, a.height), 'red')
        for j, im in enumerate((a, b, c, dd)): S.paste(im, (j * (a.width + 10), 0))
        S.thumbnail((1600, 900)); S.save(ROOT + '/funde/%s_%s_%d.png' % (m['dev'], m['n'][:40].replace(' ', '_').replace('/', '-'), i))
print(tot, 'Funde insgesamt')
