"""有關節的鎮民零件：軀幹、頭、上下臂、大小腿、鞋、裙。第 16、33 層共用；角色外觀由各層的 bake-folk.py 以字典描述。
座標：軀幹原點在骨盆中心、頭部原點在頸根、四肢原點在近端關節並沿 −Y 伸展（手臂沿 +Y、以中點為原點，與 townsfolk.js 相同）。+Z 為正前方。"""
import numpy as np
from sculpt import Clay, rgb, noise
BRASS, LEATHER, IRON, SOLE = 0xc0964a, 0x5b3d25, 0x8d9294, 0x2a2019
NZ = {}
def nz(P, f, beta, seed, n=96):
    k = (beta, seed, n); NZ[k] = NZ[k] if k in NZ else noise((n, n, n), beta, seed); q = (P * f).astype(int) % n; return NZ[k][q[:, 0], q[:, 1], q[:, 2]]
def cloth(seed, amt=.055): return lambda P, N, C, occ: (C.__setitem__((slice(None), slice(0, 3)), C[:, :3] * (1 + amt * nz(P, 34, 1.7, seed) + amt * .4 * nz(P, 110, .7, seed + 1))[:, None]), C)[1]
def wear(P, N, C, occ): m = np.clip((occ - .93) * 14, 0, 1); C[:, :3] *= (1 + .18 * m)[:, None]; return C
def dust(col, y1, k=.6): return lambda P, N, C, occ: (C.__setitem__((slice(None), slice(0, 3)), C[:, :3] + (rgb(col) - C[:, :3]) * (np.clip(1 - (P[:, 1] - P[:, 1].min()) / y1, 0, 1) ** 1.5 * k)[:, None]), C)[1]

def torso(s, tris):
    w, fem = s.get('w', 1.), s.get('fem', 0); c = Clay([-.36, -.2, -.3], [.36, .62, .34], .0068); r = np.random.default_rng(s['seed']); top, vest, tr = s['top'], s.get('vest'), .97 if s.get('plaid') else .88 # 粗糙度 .97 是格紋布的記號，著色器會畫上格線
    prof = [[-.13, .16, .118, .128, 0], [-.03, .168, .12, .13, 0], [.08, .134, .102, .1, .003], [.2, .15, .118, .104, .006], [.32, .16, .112, .1, .002], [.42, .126, .08, .08, -.004], [.49, .058, .05, .05, -.008]] if fem else [[-.13, .15, .116, .122, 0], [-.02, .156, .118, .12, 0], [.09, .15, .112, .108, .002], [.22, .17, .122, .112, .004], [.35, .184, .118, .108, .002], [.44, .14, .088, .088, -.004], [.5, .068, .06, .06, -.008]]
    c.loft([[y, a * w, b * w, d * w, e] for y, a, b, d, e in prof], top, None, axis=1, power=2.15, k=.02, rough=tr); sx = .13 if fem else .142
    for k in (-1, 1): c.ell([k * sx * w, .4, -.004], [.05 * w, .05, .054 * w], top, .055, rough=tr); c.cap([k * .05, .485, -.01], [k * .15 * w, .435, -.006], .034, .032, top, .05, rough=tr)
    if fem: # 胸線與腰身
        for k in (-1, 1): c.ell([k * .06, .27, .074], [.064, .064, .05], top, .06, rough=.88)
    if s.get('belly'): b = s['belly']; c.ell([0, .07, .05 + b * .3], [.16 * w, .17, .1 + b], top, .07, rough=tr)
    for i in range(9 if fem else 14): # 上衣皺褶：往腰間與腋下收
        k = 1 if i % 2 else -1; y = .06 + i * .022; c.cap([k * .15 * w, y, .05], [k * .05 * w, y + .05, .114 * w], .008, .004, top, .024, rough=tr); c.cap([k * .13 * w, y - .02, -.06], [k * .03, y + .03, -.108 * w], .008, .004, top, .024, rough=tr)
    c.loft([[-.15, .158 * w, .12 * w, .13 * w, 0], [-.06, .166 * w, .124 * w, .132 * w, 0], [.03, .152 * w, .114 * w, .116 * w, 0]], s['pants'], None, axis=1, power=2.2, k=.012, rough=.9) # 褲頭
    c.cap([0, .44, -.006], [0, .505, -.002], .046 if fem else .053, .043 if fem else .049, s['skin'], .015, rough=.6)
    if s.get('open'): # 敞開的領口
        vneck = lambda P, N, C, occ: (C.__setitem__(slice(None), C + (np.append(rgb(s['skin']) * .94, .62) - C) * (np.clip(((P[:, 1] - .372) * .52 - np.abs(P[:, 0])) * 260, 0, 1) * (P[:, 2] > .03) * (P[:, 1] < .5))[:, None]), C)[1]; c.paint(vneck); [c.horn([[k * .004, .385, .118 * w ** .5], [k * .035, .44, .112 * w ** .5], [k * .062, .5, .06]], .009, .012, top, .005, n=6, rough=tr) for k in (-1, 1)]
    if vest: # 背心：前襟敞開露出襯衫
        zf = lambda y: np.interp(y, [-.06, .09, .22, .35, .47], [p * w + s.get('belly', 0) * q for p, q in (((.14, .7), (.138, 1), (.158, .5), (.146, 0), (.104, 0)) if fem else ((.138, .8), (.134, 1.15), (.142, .7), (.136, 0), (.102, 0)))]).astype(np.float32); xs = lambda y: np.interp(y, [-.06, .09, .22, .35, .44], [(.182 if fem else .172) * w, (.15 if fem else .166) * w, (.166 if fem else .186) * w, .172 * w, .13 * w]).astype(np.float32); gap = s.get('gap', .03)
        def shell(x, y, z): zz = np.where(z > 0, zf(y), .13 * w); q = ((np.abs(x) / xs(y)) ** 2.3 + (np.abs(z) / zz) ** 2.3) ** (1 / 2.3) - 1; return np.maximum(np.maximum(np.maximum(q * .1, -(q * .1 + .02)), np.maximum(y - .455 + np.abs(np.abs(x) - .1) * .15, -.075 - y - np.clip(z, 0, 1) * .25)), np.where(z > 0, np.maximum(gap + np.clip(y - .16, 0, 1) * .36 - np.abs(x), np.abs(x) - .122 * w - np.clip(.3 - y, 0, 1) * .4), -9)) * .85
        c.add(shell, [-.24, -.13, -.18], [.24, .47, .2], vest, .004, rough=.72)
        for i in range(4): c.ell([gap + .016, -.015 + i * .052, zf(-.015 + i * .052) * .985], [.0085, .0085, .007], BRASS, .003, rough=.3)
        if s.get('chain'): c.horn([[.035, .04, .136 * w], [.075, -.005, .142 * w], [.112, .05, .118 * w]], .0035, .0035, BRASS, .002, n=8, rough=.28)
    if s.get('susp') is not None: # 吊帶
        for k in (-1, 1): c.horn([[k * .085, -.0, .112 * w], [k * .09, .2, .134 * w], [k * .09, .36, .122 * w], [k * .085, .47, .02], [k * .06, .3, -.12 * w], [k * .05, .02, -.118 * w]], .017, .017, s['susp'], .003, n=16, flat=(2, 1.5), rough=.7); c.slab([k * .086, .03, .118 * w], [.014, .012, .008], BRASS, .003, .004, rough=.3)
    if s.get('scarf') is not None: # 領巾
        for i in range(2): c.ring([0, .485 + i * .018, .004], .074 - i * .006, .018, s['scarf'], .01, sq=(1, .9), rot=(.1 + .1 * i, 0, .07 * (i - .5)), rough=.92)
        t0 = .33; tri = lambda x, y, z: np.maximum(np.maximum(np.abs(z - np.interp(y, [t0, .49], [.142 * w, .1]).astype(np.float32) + x * x * 2.2 - .004 * np.sin(x * 90 + y * 40)) - .007, np.abs(x) - (y - t0) * .52), y - .5) * .7; c.add(tri, [-.12, t0, .03], [.12, .51, .2], s['scarf'], .006, rough=.92)
    else: # 立領
        for k in (-1, 1): c.horn([[k * .01, .455, .085 * w ** .5], [k * .062, .5, .05], [k * .06, .52, -.03], [0, .52, -.06]], .014, .013, s.get('collar', top), .008, n=8, flat=(1, .7), rough=.86); c.slab([k * .036, .455, .088 * w ** .5], [.024, .017, .006], s.get('collar', top), .006, .004, rot=(-.5, k * .3, k * .5), rough=.86)
    if s.get('tie') is not None: # 蝴蝶結
        for k in (-1, 1): c.ell([k * .027, .452, .1 * w ** .5], [.026, .017, .01], s['tie'], .004, rot=(0, 0, k * .12), rough=.6)
        c.ell([0, .452, .106 * w ** .5], [.01, .011, .009], s['tie'], .002, rough=.6)
    c.ring([0, .022, .002], .15 * w, .014, s.get('belt', LEATHER), .005, sq=(1.02, .8), rough=.6); c.slab([0, .022, .126 * w + s.get('belly', 0) * .5], [.026, .021, .009], BRASS, .004, .005, rough=.3)
    if s.get('apron') is not None: # 圍裙：胸片或只有腰片
        bib = s.get('bib', 1); zz = lambda y: np.interp(y, [-.18, -.05, .06, .2, .34], [p * w + s.get('belly', 0) * q for p, q in ((.156, .7), (.156, .95), (.15, 1.), (.158, .7), (.15, 0))]).astype(np.float32)
        def ap(x, y, z): h = np.interp(y, [-.18, .04, .1, .32], [.17, .165, .13 if bib else .16, .095]).astype(np.float32) * w; return np.maximum(np.maximum(np.abs(z - zz(y) + x * x * 1.7) - .0105, np.abs(x) - h), np.maximum(y - (.33 if bib else .045), -.18 - y)) * .8
        c.add(ap, [-.21, -.19, .03], [.21, .34, .3], s['apron'], .003, rough=.86); c.ring([0, .036, .0], .158 * w, .008, s['apron'], .004, sq=(1.03, .86), rough=.86)
        for k in (-1, 1): (c.horn([[k * .085, .325, .13 * w], [k * .1, .46, .06], [k * .05, .5, -.06]], .009, .009, s['apron'], .004, n=7, rough=.8) if bib else 0); c.ell([k * .035, .035, -.14 * w], [.034, .02, .012], s['apron'], .005, rot=(0, 0, k * .4), rough=.86); c.cap([k * .012, .03, -.142 * w], [k * .04, -.12, -.146 * w], .009, .013, s['apron'], .004, flat=(2, 1.7), rough=.86)
        if s.get('towel'): c.horn([[.17 * w, .05, .02], [.185 * w, -.02, .04], [.18 * w, -.15, .045]], .03, .034, 0xe6dfcc, .006, n=6, flat=(0, 2.4), rough=.95)
    if s.get('sash') is not None: # 斜背的背帶與腰包
        a, b, prev = np.array([-.11, .47, .05]), np.array([.15, .06, .07]), None
        for i in range(15): p = a + (b - a) * i / 14; p[2] = a[2] + np.sin(i / 14 * np.pi) * .05 * w + (b[2] - a[2]) * i / 14 + .02; (c.cap(prev, p, .013, .013, s['sash'], .004, flat=(2, 1.6), rough=.65) if prev is not None else 0); prev = p
        c.slab([.178 * w, -.03, .03], [.036, .06, .06], s['sash'], .008, .014, rough=.7); c.slab([.19 * w, .0, .03], [.032, .035, .064], 0x4a301d, .004, .01, rough=.65)
    return c.warp(.0006, 1.3, s['seed']).paint(cloth(s['seed'])).paint(wear).mesh(tris, ao=.85)

def head(s, tris):
    sk, hr, fem, wide = s['skin'], s['hair'], s.get('fem', 0), s.get('wide', 1.); c = Clay([-.25, -.2, -.29], [.25, .42, .27], .0048); r = np.random.default_rng(s['seed'] + 40); style, beard, hat = s.get('style', 'short'), s.get('beard'), s.get('hat')
    c.cap([0, -.085, -.014], [0, .09, -.006], (.041 if fem else .046) * wide ** .5, .041 * wide, sk, .012, rough=.6); c.ell([0, .185, -.008], [.086 * wide, .1, .098], sk, .03, rough=.58)
    c.ell([0, .125, .024], [.066 * wide, .074, .066], sk, .035, rough=.56); c.ell([0, .068, .052], [.03 * wide if fem else .038 * wide, .022, .026], sk, .034, rough=.56)
    for k in (-1, 1): c.ell([k * .045 * wide, .118, .056], [.026, .024, .024], sk, .026, rough=.56); c.ell([k * .086 * wide, .148, -.006], [.012, .03, .02], sk, .01, rot=(0, k * .35, 0), rough=.6); c.ell([k * .092 * wide, .15, .0], [.006, .017, .009], sk, .006, cut=True)
    nz_ = (.096 if fem else .1) + s.get('nose', 0); c.horn([[0, .162, .088], [0, .14, nz_], [0, .1255, nz_ + (.004 if fem else .006)]], .005, (.0068 if fem else .0102) * wide * (1 + s.get('nose', 0) * 18), sk, .012, n=5, rough=.52); c.cap([-.012, .095, .087], [.012, .095, .087], .0045, .0045, sk, .012, rough=.5)
    lock = lambda pts, a, b, **o: c.horn(pts, a, b, hr, .008, n=8, rough=.46, **o)
    def shell(x, y, z): d = np.sqrt((x / (.094 * wide)) ** 2 + ((y - .192) / .106) ** 2 + ((z + .012) / .107) ** 2) - 1; return np.maximum(d * .094, (z - (.028 + (y - .2) * .62)) * .8)
    def ringhair(x, y, z): return np.maximum(shell(x, y, z), y - .225) # 禿頂，只剩兩側與後腦
    if style != 'none': c.add(ringhair if style == 'bald' else shell, [-.11, .06, -.13], [.11, .31, .11], hr, .008, rough=.5)
    if style in ('short', 'long', 'braid', 'bun'):
        n = 26 if style in ('short', 'long') else 14
        for i in range(n): a = r.uniform(1.75, 4.53); d = np.array([np.sin(a), np.cos(a)]); y1 = r.uniform(.07, .12) if style == 'short' else r.uniform(-.07, .0) if style == 'long' else .12; lock([[d[0] * .07, .27, d[1] * .07 - .01], [d[0] * .1, .24, d[1] * .108 - .012], [d[0] * .108, .17, d[1] * .118 - .012], [d[0] * .088, y1, d[1] * .1 - .016]], .015, .004)
        for k in (-1, 1): lock([[k * .08, .24, .055], [k * .099, .18, .06], [k * .094, .125 if not fem else .09, .046]], .011, .0025)
        if not hat or fem: # 額前的髮
            pt = s.get('part', .02)
            for i in range(17): u = i / 16 * 2 - 1; x = u * .086; dr = (.186 + abs(x - pt) * .22 if abs(u) < .55 else .168 - (abs(u) - .55) * .11) + r.uniform(-.004, .005); zf = .108 * np.sqrt(max(.05, 1 - (u * .93) ** 2)); lock([[pt + u * .03, .29, .03], [x * .92, .268, zf + .002], [x * 1.08, dr + .022, zf + .007], [x * 1.1 + np.sign(x - pt) * .012, dr, zf - .002]], .0138, .0036, flat=(2, 1.25))
    if style == 'bun':
        for i in range(11): a = i / 11 * 6.283; c.horn([[np.cos(a) * .012, .3, -.075], [np.cos(a) * .044, .325 + np.sin(a) * .03, -.1], [np.cos(a) * .03, .33 + np.sin(a) * .028, -.13]], .017, .012, hr, .008, n=5, rough=.45)
        c.ell([0, .325, -.1], [.044, .038, .04], hr, .02, rough=.46); c.ring([0, .3, -.078], .038, .006, s.get('ribbon', LEATHER), .004, rot=(.7, 0, 0), rough=.6)
    if style == 'braid':
        for i in range(9): t = i / 8; p = np.array([.035 + .05 * t, .11 - t * .24, -.105 + .06 * t]); c.ell(p, [.022 - t * .007, .021, .02 - t * .006], hr, .006, rot=(0, 0, .55 * (-1) ** i), rough=.5)
        c.ring([.086, -.14, -.042], .012, .005, s.get('ribbon', 0xa8402c), .003, rough=.7); c.horn([[.086, -.145, -.042], [.09, -.17, -.035], [.084, -.195, -.03]], .012, .003, hr, .004, n=5, rough=.5)
    bc = s.get('beardcol', hr)
    if beard in ('stache', 'full', 'long'):
        big = s.get('stache', 1.)
        for k in (-1, 1): c.horn([[k * .003, .113, .114], [k * .034, .107, .112], [k * .062 * big, .088, .104], [k * .082 * big, .112 if beard == 'stache' else .06, .096]], .012, .0028, bc, .006, n=8, rough=.55)
    if beard in ('full', 'long'):
        L = .0 if beard == 'full' else .13
        for k in (-1, 1):
            for i in range(9): a = 1.35 + i * .2; d = np.array([k * np.sin(a), np.cos(a)]); c.horn([[d[0] * .1, .2, d[1] * .1 - .01], [d[0] * .112, .15, d[1] * .112 - .01], [d[0] * .1, .07 - r.uniform(0, .03), d[1] * .1 - .012]], .013, .005, bc, .008, n=6, rough=.6)
        for i in range(38): u = r.uniform(-1, 1); v = r.random(); x = u * .08; z0 = .054 + .046 * np.sqrt(max(0, 1 - u * u)); c.horn([[x, .108 - v * .035, z0 + .002], [x * 1.08, .055 - v * .03, z0 + .024], [x * .6, .0 - v * .03 - (1 - u * u) * (.035 + L), z0 + .014 + v * .012]], .0135, .004, bc, .008, n=5, rough=.62)
    if s.get('specs'):
        for k in (-1, 1): c.ring([k * .0355, .157, .1], .0205, .0021, BRASS, .001, rot=(1.5, k * .22, 0), rough=.3); c.horn([[k * .056, .162, .094], [k * .082, .165, .05], [k * .094, .16, .0]], .0019, .0017, BRASS, .001, n=5, rough=.3)
        c.cap([-.0155, .16, .104], [.0155, .16, .104], .0019, .0019, BRASS, .001, rough=.3)
    if s.get('ears'): [c.ell([k * .09 * wide, .118, .004], [.006, .009, .006], BRASS, .002, rough=.25) for k in (-1, 1)]
    if hat:
        kind, hc, band = hat[0], hat[1], hat[2]; y0 = .245
        if kind in ('cowboy', 'straw', 'leaf'):
            curl, bw, dip, hh = dict(cowboy=(1.7, .2, .45, .125), straw=(.35, .235, .0, .105), leaf=(-1.0, .24, -.5, .09))[kind]; curl, bw = s.get('curl', curl), bw
            def brim(x, y, z): z = z + .012; R = np.sqrt(x ** 2 + (z / 1.08) ** 2); up = np.maximum(np.abs(x) - .08, 0) ** 1.5 * curl - np.abs(z) ** 2 * dip + (.006 * np.sin(np.arctan2(x, z) * 5 + s['seed']) if kind == 'straw' else 0); return np.maximum(np.maximum(np.abs(y - y0 - up) - .0056, R - bw), .085 - R) * .66
            c.add(brim, [-.25, .1, -.275], [.25, .4, .25], hc, .006, rough=.92)
            def crown(x, y, z): z = z + .012; t = np.clip((y - y0) / .12, 0, 1); a = (.108 - .022 * t) * wide ** .5; b = .118 - .026 * t; q = np.sqrt((x / a) ** 2 + (z / b) ** 2) - 1; top = y0 + hh - (.036 * np.exp(-(x / .02) ** 2) + .022 * np.exp(-((np.abs(x) - .062) / .022) ** 2 - ((z - .055) / .035) ** 2) if kind == 'cowboy' else (x * x + z * z) * 3.2) + .014 * np.clip(-z / .1, -1, 1); return np.maximum(q * .1, np.maximum(y - top, y0 - .012 - y)) * .8
            c.add(crown, [-.13, y0 - .02, -.14], [.13, .42, .12], hc, .014, rough=.92); c.ring([0, y0 + .014, -.012], .111 * wide ** .5, .0085, band, .003, sq=(1, 1.09), rough=.7)
            if kind != 'cowboy': # 編紋
                def weave(P, N, C, occ): on = np.clip(1.4 - np.abs(C[:, :3] / np.maximum(occ, .35)[:, None] ** .3 - rgb(hc)).sum(1) * 3, 0, 1); a = np.arctan2(P[:, 0], P[:, 2] + .012); R = np.hypot(P[:, 0], P[:, 2] + .012); C[:, :3] *= (1 + on * (.12 * np.sin(R * 520 + P[:, 1] * 420) + .1 * np.sin(a * 60)))[:, None]; return C
                c.paint(weave)
        if kind == 'bowler':
            def dome(x, y, z): z = z + .012; return (np.sqrt((x / .106) ** 2 + ((y - y0) / .125) ** 2 + (z / .118) ** 2) - 1) * .1 if True else 0
            c.add(lambda x, y, z: np.maximum(dome(x, y, z), y0 - .012 - y), [-.13, y0 - .02, -.14], [.13, .4, .12], hc, .01, rough=.8); c.ring([0, y0 + .006, -.012], .134, .009, hc, .008, sq=(1, 1.12), rough=.8); c.ring([0, y0 + .022, -.012], .109, .008, band, .003, sq=(1, 1.09), rough=.6)
        if kind == 'wrap': # 頭巾
            c.add(lambda x, y, z: np.maximum((np.sqrt((x / (.1 * wide)) ** 2 + ((y - .2) / .112) ** 2 + ((z + .012) / .114) ** 2) - 1) * .1, .222 - y + z * -.35), [-.12, .17, -.14], [.12, .33, .12], hc, .008, rough=.9)
            for i in range(3): c.ring([0, .232 + i * .02, -.012], .1 * wide - i * .004, .011, band if i == 1 else hc, .008, sq=(1, 1.13), rot=(-.32, 0, .05 * (i - 1)), rough=.9)
            for k in (-1, 1): c.horn([[0, .19, -.125], [k * .03, .15, -.15], [k * .045, .08, -.145]], .014, .01, hc, .006, n=5, flat=(2, 1.6), rough=.9)
    def tone(P, N, C, occ):
        skin = np.clip(1 - np.abs(C[:, :3] - rgb(sk)).sum(1) * 3, 0, 1); b = sum(np.exp(-(((P[:, 0] - x) / .024) ** 2 + ((P[:, 1] - y) / .02) ** 2 + ((P[:, 2] - z) / .03) ** 2)) * g for x, y, z, g in ((-.05, .122, .075, .5), (.05, .122, .075, .5), (0, .126, .108, s.get('red', .45)), (-.095, .15, 0, .6), (.095, .15, 0, .6))); C[:, :3] += (rgb(0xc8604a) - C[:, :3]) * (b * skin * .55)[:, None]; return C
    def strands(P, N, C, occ): hair = np.clip(1 - np.abs(C[:, :3] / np.maximum(occ, .3)[:, None] ** .3 - rgb(hr)).sum(1) * 3.5, 0, 1); a = np.arctan2(P[:, 0], P[:, 2] + .01); C[:, :3] *= (1 + hair * (.16 * np.sin(a * 46 + np.sin(P[:, 1] * 60)) + .3 * np.exp(-((P[:, 1] - .262) / .018) ** 2)))[:, None]; return C
    return c.paint(tone).paint(strands).mesh(tris, ao=.72)

def arm(s, seg, tris):
    w = s.get('w', 1.) * .5 + .5; w *= .84 if s.get('fem') else 1; top, sk = s['top'], s['skin']; roll, tr = s.get('roll', 0), .97 if s.get('plaid') else .88 # roll：袖子捲到手肘
    if seg == 'u':
        c = Clay([-.1, -.21, -.1], [.1, .2, .1], .0062); puff = s.get('puff', 0); c.cap([0, -.13, 0], [0, .13, 0], (.054 + puff) * w, .046 * w, top, .02, rough=tr)
        for i in range(9): y = -.08 + i * .026; a = i * 2.1; c.cap([np.cos(a) * .046 * w, y, np.sin(a) * .046 * w], [np.cos(a + 1.5) * .046 * w, y + .02, np.sin(a + 1.5) * .046 * w], .0085, .005, top, .018, rough=tr)
        if roll: [c.ring([0, .1 + i * .016, 0], .049 * w - i * .002, .012, top, .006, rot=(.06 * (-1) ** i, 0, .05), rough=.9) for i in range(2)]
        if s.get('garter') is not None: c.ring([0, .02, 0], .053 * w, .007, s['garter'], .003, rough=.5)
        return c.warp(.0005, 1.3, 4).paint(cloth(5)).mesh(tris)
    c = Clay([-.09, -.2, -.09], [.09, .3, .11], .0048); sl = -.1 if roll else .115; c.cap([0, -.125, 0], [0, .125, 0], .038 * w, .027 * w, sk, .015, rough=.6); c.cap([0, -.08, 0], [0, -.02, 0], .042 * w, .042 * w, sk, .03, rough=.6)
    if not roll:
        c.cap([0, -.13, 0], [0, sl - .02, 0], .05 * w, .044 * w, top, .012, rough=.88); c.ring([0, sl - .012, 0], .041 * w, .012, s.get('collar', top), .006, rough=.9)
        for i in range(6): y = -.1 + i * .03; a = i * 1.9; c.cap([np.cos(a) * .043 * w, y, np.sin(a) * .043 * w], [np.cos(a + 1.6) * .043 * w, y + .016, np.sin(a + 1.6) * .043 * w], .008, .005, top, .012, rough=.88)
    else: c.cap([0, -.14, 0], [0, -.1, 0], .046 * w, .046 * w, top, .008, rough=.88)
    if s.get('wrap') is not None: [c.ring([0, .06 + i * .012, 0], .032 * w - i * .0008, .0072, s['wrap'], .003, rot=(.12 * (-1) ** i, 0, 0), rough=.8) for i in range(5)]
    h = s.get('glove', sk); q = .9 if s.get('fem') else 1.; c.ell([0, .168, .004], [.0165 * q, .042, .034 * q], h, .014, rough=.58)
    if seg == 'g': # 握拳：手指繞著平行於 Z 的握把
        for i in range(4): z = (.031 - i * .0185) * q; l = [.95, 1.05, 1., .82][i] * q; b = np.array([-.002, .196, z]); m = b + [-.014, .036 * l, 0]; e = m + [-.034 * l, -.004, 0]; t = e + [-.002, -.028 * l, 0]; c.cap(b, m, .0092 * q, .0088 * q, h, .005, rough=.56); c.cap(m, e, .0088 * q, .0082 * q, h, .003, rough=.56); c.cap(e, t, .0082 * q, .007 * q, h, .003, rough=.56)
        c.horn([[-.004, .15, .034 * q], [-.03, .166, .05 * q], [-.055, .19, .042 * q]], .0118 * q, .008 * q, h, .008, n=5, rough=.56)
    else:
        for i in range(4): z = (.031 - i * .0185) * q; l = [.066, .074, .069, .054][i] * q; b = np.array([-.002, .198, z]); m = b + [-.01, l * .46, 0]; e = m + [-.026, l * .36, -.001]; c.cap(b, m, .0088 * q, .0082 * q, h, .005, rough=.56); c.cap(m, e, .0082 * q, .0064 * q, h, .004, rough=.56)
        c.horn([[-.004, .15, .034 * q], [-.018, .175, .052 * q], [-.022, .206, .05 * q]], .0115 * q, .0075 * q, h, .008, n=5, rough=.56)
    return c.paint(cloth(6, .03)).mesh(tris)

def leg(s, seg, tris):
    w = (s.get('w', 1.) * .5 + .5) * (.94 if s.get('fem') else 1); p, b = s['pants'], s['boot']; bare = s.get('bare', 0)
    if seg == 'thigh':
        c = Clay([-.13, -.5, -.13], [.13, .1, .13], .0072); c.cap([0, .0, 0], [0, -.42, .004], .092 * w, .064 * w, p, .02, rough=.9)
        for i in range(9): y = -.06 - i * .04; a = i * 2.2; rr = .088 - i * .003; c.cap([np.cos(a) * rr * w, y, np.sin(a) * rr * w], [np.cos(a + 1.4) * rr * w, y - .025, np.sin(a + 1.4) * rr * w], .009, .005, p, .016, rough=.9)
        if s.get('patch') is not None: c.ell([.0, -.33, .058 * w], [.036, .042, .014], s['patch'], .004, rough=.9)
        return c.warp(.0006, 1.3, 7).paint(cloth(8)).paint(wear).mesh(tris)
    if seg == 'shin':
        c = Clay([-.11, -.46, -.11], [.11, .09, .11], .0062); tuck = s.get('tuck', 1)
        if bare: c.cap([0, .0, 0], [0, -.16, 0], .066 * w, .062 * w, p, .015, rough=.9); c.ring([0, -.165, 0], .06 * w, .012, p, .006, rough=.9); c.cap([0, -.12, -.004], [0, -.4, -.01], .046, .032, s['skin'], .02, rough=.62); c.cap([0, -.14, -.02], [0, -.24, -.018], .042, .036, s['skin'], .03, rough=.62)
        else:
            c.cap([0, 0, 0], [0, -.2 if tuck else -.38, 0], .066 * w, .056 * w if tuck else .062 * w, p, .015, rough=.9)
            for i in range(5): y = .0 - i * .04; a = i * 2.; c.cap([np.cos(a) * .06 * w, y, np.sin(a) * .06 * w], [np.cos(a + 1.4) * .06 * w, y - .02, np.sin(a + 1.4) * .06 * w], .008, .005, p, .012, rough=.9)
            if tuck: c.cap([0, -.13, -.006], [0, -.4, -.012], .063 * w, .05 * w, b, .008, rough=.55); c.ring([0, -.125, -.006], .064 * w, .011, b, .005, rough=.5); c.horn([[.03, -.12, .055 * w], [0, -.15, .07 * w], [-.03, -.12, .055 * w]], .008, .008, b, .005, n=5, rough=.5)
        return c.warp(.0005, 1.3, 9).paint(cloth(10)).mesh(tris)
    c = Clay([-.075, -.1, -.1], [.075, .07, .2], .0048) # 鞋：原點在腳踝
    if bare:
        c.cap([0, .05, -.01], [0, -.02, 0], .032, .034, s['skin'], .02, rough=.62); c.ell([0, -.045, .04], [.04, .032, .1], s['skin'], .03, rough=.62); c.ell([0, -.04, -.04], [.032, .036, .036], s['skin'], .025, rough=.62); [c.ell([i * .0165 - .033, -.06, .14 - abs(i - 1) * .009], [.0112 - i * .0008, .012, .018], s['skin'], .008, rough=.6) for i in range(5)]
        c.slab([0, -.076, .035], [.042, .007, .115], 0x6a4a2c, .004, .006, rough=.9); [c.horn([[k * .04, -.07, .05], [k * .03, -.02, .06], [0, -.012, .062]], .006, .006, LEATHER, .003, n=5, rough=.7) for k in (-1, 1)]
    else:
        c.cap([0, .05, -.012], [0, -.02, -.004], .047 * w, .044, b, .02, rough=.55); c.ell([0, -.035, .035], [.043, .045, .1], b, .03, rough=.55); c.ell([0, -.05, .125], [.027, .024, .045], b, .02, rough=.5); c.ell([0, -.072, .035], [.046, .012, .108], SOLE, .004, rough=.9); c.slab([0, -.07, -.045], [.03, .024, .026], SOLE, .006, .006, rough=.8)
        if s.get('spur'): c.ring([0, -.02, -.03], .046, .006, IRON, .003, rot=(.15, 0, 0), rough=.3); c.ring([0, -.02, -.11], .016, .005, IRON, .002, rot=(0, 0, 1.57), rough=.3)
    return c.paint(wear).mesh(tris)

def skirt(s, tris, sit=False):
    """站姿為長裙，坐姿則攤在大腿上往前垂。原點同軀幹（骨盆中心）"""
    col, trim, w = s['skirt'], s.get('hemcol', s['skirt']), s.get('w', 1.); r = np.random.default_rng(s['seed'] + 9)
    if sit:
        c = Clay([-.34, -.5, -.26], [.34, .14, .66], .0088); c.loft([[-.17, .19, .1, .12, -.0], [.0, .2, .1, .13, -.01], [.25, .215, .088, .1, -.02], [.42, .23, .085, .13, -.03], [.5, .235, .07, .2, -.05]], col, None, axis=2, power=2.6, k=.03, rough=.9)
        def fall(x, y, z): q = np.interp(y, [-.44, -.02], [.26, .225]).astype(np.float32); f = .014 * np.sin(x * 62 + y * 5) * np.clip(-.02 - y, 0, .3) * 6; return np.maximum(np.maximum(np.abs(z - .47 - f - np.clip(-.05 - y, 0, 1) * .05) - .03, np.abs(x) - q), np.maximum(y - .02, -.44 - y)) * .7
        c.add(fall, [-.3, -.45, .36], [.3, .03, .62], col, .04, rough=.9); [c.horn([[u * .2, -.02, .5], [u * .23, -.2, .53], [u * .25, -.43, .54]], .012, .02, col, .02, n=6, rough=.9) for u in np.linspace(-1, 1, 12)]; c.slab([0, -.43, .52], [.27, .014, .03], trim, .01, .01, rough=.88)
    else:
        c = Clay([-.4, -.9, -.38], [.4, .1, .4], .0098); c.loft([[-.86, .285, .27, .27, 0], [-.6, .25, .232, .232, 0], [-.3, .205, .18, .185, 0], [-.05, .165 * w, .13 * w, .138 * w, 0], [.05, .142 * w, .112 * w, .112 * w, 0]], col, None, axis=1, power=2.1, k=.02, rough=.9)
        for i in range(24): a = i / 24 * 6.283 + r.uniform(-.05, .05); q = [np.array([np.sin(a) * x, y, np.cos(a) * z]) for y, x, z in ((-.855, .292, .276), (-.5, .235, .215), (-.02 - r.uniform(0, .12), .16 * w, .128 * w))]; c.horn(q, .024, .006, col, .024, n=6, rough=.9)
        c.ring([0, -.845, 0], .287, .013, trim, .008, sq=(1, .95), rough=.88)
        cut = lambda x, y, z: np.maximum(np.sqrt((x / 1.04) ** 2 + z ** 2) - np.interp(y, [-.87, -.6], [.243, .195]).astype(np.float32), y + .62); c.add(cut, [-.27, -.9, -.26], [.27, -.6, .26], 0x2a201a, .006, cut=True)
    return c.warp(.0006, 1.3, 5).paint(cloth(14)).paint(wear).mesh(tris, ao=.8)

def jobs(cast, q=1.):
    """cast：{名稱: 外觀字典} → sculpt.bake 的工作清單與需要低面數版的部位"""
    j, low = {}, []; n = lambda v: int(v * q)
    for k, s in cast.items():
        j[k + '_torso'] = (torso, s, n(7600)); j[k + '_head'] = (head, s, n(7600)); j[k + '_uarm'] = (arm, s, 'u', n(760)); j[k + '_farm'] = (arm, s, 'f', n(1700)); j[k + '_fist'] = (arm, s, 'g', n(1700)); low += [k + '_torso', k + '_head']
        if s.get('skirt') is not None: j[k + '_skirt'] = (skirt, s, n(3400), bool(s.get('sit'))); low.append(k + '_skirt')
        j[k + '_foot'] = (leg, s, 'foot', n(900))
        if s.get('skirt') is None: j[k + '_thigh'] = (leg, s, 'thigh', n(700)); j[k + '_shin'] = (leg, s, 'shin', n(900))
    return j, low
