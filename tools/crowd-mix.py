"""One sheet of a figure in other colours: crowd-mix.py <in> <out.png> <sheet of its head> [what ...]. See crowd-mix.mjs."""
import sys
import numpy as np
from PIL import Image
I = Image.open(sys.argv[1]); alpha = I.getchannel('A') if I.mode == 'RGBA' else None
def read(i): i = i.convert('RGB'); a = np.asarray(i, float) / 255; h = np.asarray(i.convert('HSV'), float); return a, h[..., 0] / 255 * 360, h[..., 1] / 255, a.max(2)
def lin(s): v = int(s, 16); return np.array([v >> 16 & 255, v >> 8 & 255, v & 255]) / 255
a, H, Sa, V = read(I); n = a.shape[0]; yy, xx = np.mgrid[0:n, 0:n] / n
def put(m, c): global a; a = np.clip(np.where(m[..., None], c, a), 0, 1)
for what in sys.argv[4:]:
    k, _, arg = what.partition(':')
    if k == 'badge': put(((H > 345) | (H < 6)) & (Sa > .62), np.stack([.1 * V, .55 * V, .55 * V], -1))          # the red cross is a protected sign: a teal one instead
    elif k in ('skin', 'skin-dark'):                                                                                              # the hands take the tone of the face
        f, fh, fs, fv = read(Image.open(sys.argv[3])); m = f.shape[0]; p = f[int(.27 * m):int(.42 * m), int(.40 * m):int(.60 * m)].reshape(-1, 3); w = (H < 42) & (Sa > .2) & (Sa < (.74 if k == 'skin' else .86)) & (V > (.4 if k == 'skin' else .1)) & ((yy > .8) | (yy < .28)) & ((xx < .27) | (xx > .73))
        if k == 'skin': put(w, a * np.median(p, 0) / np.median(a[w], 0))
        else:                                                                                                      # dark hands for a light face: palm and back are evened out as well
            w = (H < 50) & (V > .07) & (yy > .82) & ((xx < .25) | (xx > .75)); L = a.mean(-1, keepdims=True); put(w, np.clip(np.median(p, 0) * (L / np.median(L[w])) ** .3, 0, 1 if a.max() <= 1 else 255))
    elif k == 'sand': put((H > 190) & (H < 240) & (Sa > .35), np.stack([.10 + V, .09 + .86 * V, .07 + .62 * V], -1))
    elif k == 'police':
        for x0, x1 in ((.10, .19), (.80, .90)):                                                                    # the badges on the sleeves go, cloth from below takes their place
            r = lambda v: int(v * n)
            a[r(.48):r(.57), r(x0):r(x1)] = a[r(.58):r(.58) + r(.57) - r(.48), r(x0):r(x1)]
        I2 = Image.fromarray((a * 255).astype('uint8')); _, H, Sa, V = read(I2); navy = (H > 215) & (H < 250) & (Sa > .6) & (V < .6); cloth = (H > 190) & (H < 230) & (Sa > .18) & ~navy
        g = np.clip(V / .62, 0, 1.5) ** .8; put(cloth, np.stack([.66 * g, .585 * g, .47 * g], -1)); put(navy, np.stack([V * .25] * 3, -1))
        s = (abs(xx - .85) < .028) & (abs(yy - .525) < .034) & (abs(xx - .85) + .7 * np.maximum(0, yy - .53) < .03); put(s, np.array([.05, .30, .16])); e = s & ((abs(yy - .525) < .003) | (abs(xx - .85) < .0025)); put(e, np.array([.80, .66, .34]))   # a plain green shield
    elif k == 'beret': put(yy > .5, np.clip(V, 0, 1)[..., None] * np.array([.17, .17, .185]) + .012)
    elif k == 'scarf': c = lin(arg); eye = (xx < .345) & (yy > .84) | (xx < .17) & (yy > .67); put((Sa < .16) & (V > .2) & ~eye, V[..., None] * c * 1.08)
    elif k == 'veil': a = V[..., None] * lin(arg) * 1.08                                                          # a scarf worn round another's face: the whole sheet
    elif k == 'cap': c = lin(arg); put((yy > .7) & ~((xx < .28) & (yy < .81)) | (yy < .225) & (abs(xx - .5) > .165), V[..., None] * c * 1.3 + .01)      # crown at the foot of the sheet, peak in its upper corners
o = Image.fromarray((a * 255).astype('uint8'));
if alpha is not None: o.putalpha(alpha)
o.save(sys.argv[2])
