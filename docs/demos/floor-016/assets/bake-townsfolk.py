"""第 16 層鎮民雕塑，外貌依 floors/floor-016/npcs/ 四張角色卡。用法：python3 bake-townsfolk.py <輸出資料夾>（依賴同 bake-creatures.py）
身體原點在腳底、頭部原點在頸根、手臂沿 +Y（遠端為正）。五官由 creatures.js 貼在臉上，這裡只雕輪廓。"""
import sys, numpy as np
from sculpt import Clay, bake, rgb, noise
BRASS, LEATHER, STRAW, IRON, LINEN = 0xc9973f, 0x5b3d25, 0xc2a563, 0x8d9294, 0xd9cfb4
W = dict(
    talia=dict(skin=0xe2b594, hair=0x4a3327, coat=0x476577, trim=0xe4dcc6, pants=0x2c3138, boot=0x4a3524, w=.92, long=.36),
    baru=dict(skin=0xc98f68, hair=0x8f8a82, coat=0x7a5438, trim=0x4e3626, pants=0x3c3a36, boot=0x33271c, w=1.22, long=.74),
    oren=dict(skin=0xcf9d75, hair=0x3a2d25, coat=0x9a8455, trim=0x7d443b, pants=0x4b4335, boot=0x584129, w=1.02, long=.3),
    sia=dict(skin=0xd9a57c, hair=0x7d7458, coat=0x56674c, trim=0xc4b284, pants=0x5e5138, boot=0, w=.86, long=.72))
def cloth(seed, amt=.1):
    n = noise((96, 96, 96), 1.7, seed); fine = noise((96, 96, 96), .7, seed + 1)
    def f(P, N, C, occ):
        q = (P * 34).astype(int) % 96; r = (P * 110).astype(int) % 96; C[:, :3] *= (1 + amt * n[q[:, 0], q[:, 1], q[:, 2]] + amt * .4 * fine[r[:, 0], r[:, 1], r[:, 2]])[:, None]; return C
    return f
def edge_wear(light=1.18):
    def f(P, N, C, occ): m = np.clip((occ - .93) * 14, 0, 1); C[:, :3] *= (1 + (light - 1) * m)[:, None]; return C
    return f
def body(who, tris):
    s = W[who]; w = s['w']; c = Clay([-.5, -.03, -.36], [.5, 1.5, .4], .0082); r = np.random.default_rng(len(who) * 7 + 3); coat, trim = s['coat'], s['trim']; hem = s['long']
    # 腿與鞋
    for k in (-1, 1):
        x = k * .095 * (w * .5 + .5); z0 = .015 * k
        if s['boot']:
            c.cap([x, .5, z0], [x * .9, .92, 0], .07 * w, .098 * w, s['pants'], .03, rough=.9); c.cap([x * 1.02, .3, z0 - .005], [x, .52, z0], .058 * w, .07 * w, s['pants'], .02, rough=.9)
            c.cap([x * 1.04, .1, z0 - .02], [x * 1.02, .38, z0 - .008], .056 * w, .068 * w, s['boot'], .01, rough=.6); c.ring([x * 1.02, .385, z0 - .008], .069 * w, .013, s['boot'], .006, rough=.55); c.ring([x * 1.04, .2, z0 - .015], .063 * w, .009, trim if who == 'baru' else LEATHER, .005, rough=.5)
            c.ell([x * 1.06, .05, z0 + .03], [.047, .05, .108], s['boot'], .03, rough=.55); c.ell([x * 1.06, .012, z0 + .03], [.049, .013, .111], 0x2a2019, .004, rough=.9); c.slab([x * 1.06, .1, z0 + .046], [.03, .012, .03], BRASS, .006, .005, rot=(.5, 0, 0), rough=.35)
        else: # 赤腳與腳踝繩
            c.cap([x, .5, z0], [x * .9, .9, 0], .064, .09, s['pants'], .03, rough=.9); c.cap([x * 1.02, .4, z0], [x, .52, z0], .062, .066, s['pants'], .015, rough=.9); c.ring([x * 1.02, .4, z0], .06, .011, trim, .006, rough=.9)
            c.cap([x * 1.04, .09, z0 - .015], [x * 1.02, .4, z0 - .006], .034, .05, s['skin'], .02, rough=.62); c.ell([x * 1.08, .04, z0 + .04], [.042, .036, .105], s['skin'], .03, rough=.62); c.ell([x * 1.05, .045, z0 - .035], [.034, .04, .04], s['skin'], .025, rough=.62)
            for i in range(5): c.ell([x * 1.08 + k * (i * .0165 - .03), .024, z0 + .142 - i * .009], [.0115 - i * .0008, .013, .019], s['skin'], .008, rough=.6)
            for y in (.115, .135): c.ring([x * 1.04, y, z0 - .012], .04, .007, LEATHER, .004, rough=.85)
    # 上身與外衣
    prof = [[hem, .235, .17, .17, 0], [hem + .22, .19, .145, .145, 0], [.93, .165, .125, .12, 0], [1.02, .15, .11, .108, .002], [1.15, .168, .122, .112, .004], [1.28, .182, .118, .108, .002], [1.37, .14, .088, .088, -.004], [1.43, .068, .06, .06, -.008]]
    if hem > .7: prof = [[hem, .2, .15, .15, 0], [.86, .185, .14, .138, 0]] + prof[2:]
    c.loft([[y, a * w, b * w, d * w, e] for y, a, b, d, e in prof], coat, None, axis=1, power=2.15, k=.02, rough=.88)
    for k in (-1, 1): c.ell([k * .142 * w, 1.335, -.004], [.052 * w, .052, .056 * w], coat, .055, rough=.88); c.cap([k * .05, 1.42, -.01], [k * .15 * w, 1.365, -.006], .034, .032, coat, .05, rough=.88) # 肩與斜方肌
    if who == 'baru': c.ell([0, 1.03, .06], [.17, .15, .13], coat, .06, rough=.88)
    for i in range(22): # 下襬褶子
        a = i / 22 * 6.283 + r.uniform(-.06, .06); y0, y1 = hem + .005, min(.98, hem + r.uniform(.22, .48)); R0 = np.array([np.sin(a) * prof[0][1], np.cos(a) * prof[0][2]]) * w; R1 = np.array([np.sin(a) * .158, np.cos(a) * .118]) * w; c.cap([R0[0], y0, R0[1]], [R1[0], y1, R1[1]], .02, .007, coat, .022, rough=.88)
    for i in range(10): # 軀幹斜褶
        k = 1 if i % 2 else -1; y = 1.06 + i * .024; c.cap([k * .15 * w, y, .05], [k * .05 * w, y + .06, .112 * w], .009, .005, coat, .018, rough=.88)
    c.ring([0, hem + .012, 0], .2 * w if hem > .7 else .232 * w, .011, trim, .006, sq=(1, .74), rough=.85)
    c.cap([0, 1.4, -.005], [0, 1.5, .004], .052, .046, s['skin'], .015, rough=.6) # 頸
    c.slab([0, (hem + .95) / 2, .16 * w], [.0045, (.95 - hem) / 2, .06], 0x15120e, .008, .002, cut=True) # 前襟開衩
    c.cap([.012, .98, .122 * w], [-.02, 1.38, .092 * w], .011, .011, trim, .006, rough=.85)
    for i in range(5): c.ell([.034 - i * .006, 1.03 + i * .073, (.128 - max(0, i - 3) * .012) * w], [.0125, .0125, .0075], BRASS, .003, rough=.3)
    for k in (-1, 1): c.horn([[k * .012, 1.37, .096 * w], [k * .085, 1.43, .06], [k * .08, 1.46, -.03], [0, 1.47, -.075]], .017, .015, trim, .012, n=9, flat=(1, .7), rough=.86) # 領
    c.ring([0, 1.0, .002], .157 * w, .017, LEATHER, .006, sq=(1, .76), rough=.6); c.ring([0, 1.0, .002], .16 * w, .009, LEATHER, .004, sq=(1, .76), rough=.6); c.slab([0, 1.0, .124 * w], [.03, .025, .01], BRASS, .004, .006, rough=.3); c.slab([0, 1.0, .134 * w], [.017, .013, .02], LEATHER, .004, .003, cut=True)
    def pouch(x, z, a, sz=1, col=LEATHER): d = np.array([np.sin(a), 0, np.cos(a)]); p = np.array([x, .93, z]) + d * .025; c.slab(p, [.045 * sz, .05 * sz, .027], col, .008, .014, rot=(0, a, 0), rough=.7); c.slab(p + d * .012 + [0, .028 * sz, 0], [.048 * sz, .026 * sz, .022], 0x4a301d, .004, .01, rot=(0, a, 0), rough=.65); c.ell(p + d * .036 + [0, .012, 0], [.008, .008, .006], BRASS, .003, rough=.3)
    def strap(a, b, col=LEATHER, r_=.013): # 斜背帶貼著軀幹走
        a, b = np.array(a, float), np.array(b, float); n = 14; prev = None
        for i in range(n + 1): p = a + (b - a) * i / n; p[2] = a[2] + np.sin(i / n * np.pi) * .028 + (b[2] - a[2]) * i / n; (c.cap(prev, p, r_, r_, col, .004, flat=(2, 1.6), rough=.65) if prev is not None else 0); prev = p
    if who == 'talia':
        for i, (x, l) in enumerate(((-.105, .075), (-.075, .095), (-.045, .07))): # 量水銅牌
            z = .1 + i * .012; c.cap([x, .985, z], [x, .95, z + .012], .004, .004, BRASS, .002, rough=.3); c.slab([x, .95 - l / 2, z + .014], [.013, l / 2, .0045], BRASS, .002, .003, rough=.28)
            for j in range(3): c.slab([x, .94 - j * l / 4, z + .02], [.007, .0016, .003], 0x4a3416, .002, .001, cut=True)
        c.ring([.115, .95, .085], .03, .005, IRON, .003, rot=(1.4, 0, .3), rough=.35)
        for i in range(3): a = .5 - i * .4; e = np.array([.115 + np.sin(a) * .1, .925 - np.cos(a) * .1, .1 + i * .006]); c.cap([.115 + np.sin(a) * .028, .95 - np.cos(a) * .028, .092], e, .0055, .0055, IRON if i % 2 else BRASS, .003, rough=.35); c.slab(e + [.009, .008, 0], [.01, .008, .004], IRON if i % 2 else BRASS, .002, .002, rough=.35)
        pouch(.15, -.03, 1.6, 1.15); strap([.12, 1.4, .05], [-.15, 1.02, .07]); c.slab([-.165, .9, -.03], [.03, .085, .065], 0x7d5a35, .006, .008, rot=(0, 0, .08), rough=.8); c.slab([-.168, .9, -.03], [.024, .078, .07], LINEN, .003, .004, rot=(0, 0, .08), rough=.95) # 配給帳本
        for k in (-1, 1): c.horn([[k * .055, 1.425, .055], [k * .16, 1.37, .035], [k * .185, 1.29, -.02]], .03, .02, coat, .03, n=6, rough=.88)
        c.horn([[-.1, 1.42, .04], [.0, 1.36, .1], [.1, 1.42, .04]], .026, .026, trim, .012, n=8, rough=.9); c.horn([[.02, 1.37, .1], [.05, 1.3, .13], [.045, 1.2, .13]], .026, .034, trim, .012, n=6, flat=(2, 1.8), rough=.9)
    if who == 'baru': # 皮圍裙：焦痕、口袋、鎚與鑿
        def apron(x, y, z): h = np.interp(y, [.48, .95, 1.05, 1.32], [.19, .19, .17, .1]).astype(np.float32); zz = np.interp(y, [.48, .74, .9, 1.03, 1.18, 1.32], [.215, .205, .205, .208, .172, .145]).astype(np.float32) - x * x * 1.9; return np.maximum(np.maximum(np.abs(z - zz) - .0085, np.abs(x) - h), np.maximum(y - 1.32, .48 - y)) * .8
        c.add(apron, [-.2, .46, .05], [.2, 1.34, .24], 0x6b4425, .005, rough=.7)
        for k in (-1, 1): c.horn([[k * .09, 1.31, .135], [k * .13, 1.42, .06], [k * .06, 1.45, -.07]], .012, .012, LEATHER, .005, n=7, rough=.65); c.slab([k * .085, .78, .205], [.055, .06, .012], 0x5a371d, .004, .008, rough=.72); c.ell([k * .088, 1.3, .15], [.012, .012, .008], BRASS, .003, rough=.3)
        c.cap([.21, .7, .06], [.215, 1.02, .05], .011, .012, 0x8a6a42, .004, rough=.8); c.slab([.215, 1.05, .05], [.024, .03, .06], IRON, .004, .008, rough=.4); c.cap([-.1, .84, .215], [-.12, .98, .222], .008, .008, IRON, .003, rough=.35); c.cap([-.06, .84, .215], [-.055, .95, .222], .01, .007, 0x8a6a42, .003, rough=.8)
        def burn(P, N, C, occ): n = noise((96, 96, 96), 1.5, 31); q = (P * 40).astype(int) % 96; m = np.clip((n[q[:, 0], q[:, 1], q[:, 2]] - .9) * 3, 0, 1) * (P[:, 2] > .1) * (P[:, 1] < 1.33) * (P[:, 1] > .47); C[:, :3] *= (1 - m * .72)[:, None]; return C
        c.paint(burn)
    if who == 'oren': # 面巾垂在胸前、鹽秤、短刀、鹽包
        for i in range(3): c.ring([0, 1.42 + i * .022, .004], .086 - i * .006, .024, trim, .012, sq=(1, .92), rot=(.12 * i, 0, .08 * (i - 1)), rough=.92)
        c.horn([[.03, 1.42, .1], [.06, 1.3, .15], [.05, 1.16, .145]], .03, .045, trim, .015, n=7, flat=(2, 2), rough=.92)
        c.cap([-.17, .99, .06], [-.19, .985, .1], .006, .006, BRASS, .003, rough=.3); c.cap([-.29, .93, .1], [-.1, .945, .1], .0055, .0055, BRASS, .003, rough=.3)
        for x in (-.285, -.105): [c.cap([x, .935, .1], [x + d, .83, .1 + e], .002, .002, IRON, .001, rough=.4) for d, e in ((.026, 0), (-.026, 0), (0, .026))]; c.ell([x, .825, .1], [.036, .012, .036], BRASS, .003, rough=.28); c.ell([x, .84, .1], [.026, .012, .026], 0xf0ece0, .004, rough=.95)
        c.cap([.165, 1.0, .05], [.2, .8, -.02], .02, .012, LEATHER, .004, flat=(0, 1.5), rough=.6); c.cap([.158, 1.02, .058], [.145, 1.1, .085], .011, .011, 0x2c211a, .004, rough=.7); c.slab([.16, 1.015, .056], [.024, .007, .016], BRASS, .003, .004, rough=.3)
        strap([-.12, 1.4, .05], [.15, 1.02, .07]); pouch(.1, .1, .5, 1.05, 0x8a6b3e); c.ell([-.13, .95, -.14], [.085, .1, .07], LINEN, .02, rough=.95); c.ring([-.13, 1.04, -.14], .03, .01, 0x8a6b3e, .006, rough=.9)
        def salt(P, N, C, occ): m = np.clip(1 - P[:, 1] / .07, 0, 1) * .5 * (P[:, 1] < .11); C[:, :3] += (rgb(0xeae6d8) - C[:, :3]) * m[:, None]; return C
        c.paint(salt)
    if who == 'sia': # 短斗篷、投擲刃、根索
        def cape(x, y, z): R = np.interp(y, [1.05, 1.2, 1.36, 1.45], [.27, .235, .16, .075]).astype(np.float32); a = np.arctan2(x, z); q = np.sqrt((x / 1.05) ** 2 + (z / .78) ** 2) - R * (1 + .045 * np.sin(a * 11)); return np.maximum(np.maximum(np.abs(q) - .009, np.maximum(1.07 + .03 * np.sin(a * 7 + 1) - y, y - 1.45)), (.42 - np.abs(np.arctan2(np.sin(a), np.cos(a)))) * .16) * .75
        c.add(cape, [-.32, 1.02, -.26], [.32, 1.47, .26], 0x74805a, .008, rough=.9); c.ell([0, 1.4, .075], [.02, .02, .012], 0x8a5a34, .004, rough=.5)
        for i in range(5): x = -.13 + i * .03; z = .118 + .01 * np.sin(i); c.slab([x, .955, z], [.0095, .036, .005], LEATHER, .003, .003, rot=(0, 0, .1), rough=.6); c.cap([x, .985, z + .004], [x - .003, 1.03, z + .004], .0045, .003, IRON, .002, rough=.3); c.ring([x - .003, 1.037, z + .004], .007, .0025, IRON, .001, rot=(1.57, 0, 0), rough=.3)
        for i in range(4): c.ring([.165, .9 - i * .008, .0 + i * .012], .062 - i * .005, .0095, 0x7d6a43, .004, rot=(0, 0, 1.45 + i * .06), rough=.95)
        pouch(.09, .1, .5, .9, 0x6a5a34)
    return c.warp(.0012, 1.3, 9).paint(cloth(12, .085)).paint(edge_wear()).mesh(tris)
def head(who, tris):
    s = W[who]; sk, hr = s['skin'], s['hair']; c = Clay([-.2, -.12 if who != 'sia' else -.3, -.24], [.2, .4, .2], .0042); r = np.random.default_rng(len(who) + 40); fem = who in ('talia', 'sia'); wide = 1.1 if who == 'baru' else 1.
    c.cap([0, -.05, -.012], [0, .09, -.006], .042 * wide, .042 * wide, sk, .012, rough=.6); c.ell([0, .185, -.008], [.086 * wide, .1, .098], sk, .03, rough=.58) # 顱
    c.ell([0, .125, .024], [.066 * wide, .074, .066], sk, .035, rough=.56); c.ell([0, .068, .052], [.03 * wide if fem else .038 * wide, .022, .026], sk, .034, rough=.56) # 臉與下巴
    for k in (-1, 1): c.ell([k * .045 * wide, .118, .056], [.026, .024, .024], sk, .026, rough=.56); c.ell([k * .086 * wide, .148, -.006], [.012, .03, .02], sk, .01, rot=(0, k * .35, 0), rough=.6); c.ell([k * .092 * wide, .15, .0], [.006, .017, .009], sk, .006, cut=True)
    nz = .101 if who != 'baru' else .106; c.horn([[0, .165, .09], [0, .14, nz], [0, .124, nz + .006]], .0055, .0085 if fem else .0115 * wide, sk, .012, n=5, rough=.52); c.cap([-.012, .095, .087], [.012, .095, .087], .0045, .0045, sk, .012, rough=.5)
    # 髮：底層貼合頭形，外層用彎曲髮束
    def shell(x, y, z): d = np.sqrt((x / (.094 * wide)) ** 2 + ((y - .192) / .106) ** 2 + ((z + .012) / .107) ** 2) - 1; return np.maximum(d * .094, (z - (.028 + (y - .2) * .62)) * .8)
    if who != 'baru': c.add(shell, [-.11, .06, -.13], [.11, .31, .11], hr, .008, rough=.5)
    lock = lambda pts, a, b, **o: c.horn(pts, a, b, hr, .008, n=8, rough=.46, **o)
    if who in ('talia', 'oren', 'sia'):
        n = 15; side = -1 if who == 'talia' else 1
        for i in range(n): # 瀏海
            u = i / (n - 1) * 2 - 1; x = u * .084; top = [side * .02 + u * .035, .292, .012]; drop = (.196 if abs(u) < .55 else .15 - (abs(u) - .55) * .12) + r.uniform(-.008, .008) + (.012 if who == 'oren' else 0); zf = .108 * np.sqrt(max(.05, 1 - (u * .93) ** 2)); lock([top, [x * .95, .275, zf + .012], [x * 1.13 + side * -.008, drop + .02, zf + .008], [x * 1.08 + side * -.016, drop, zf - .002]], .015, .0028)
        for i in range(26): # 頭頂與後腦
            a = r.uniform(1.9, 4.4) if i < 18 else r.uniform(0, 6.283); y1 = r.uniform(.09, .17) if who != 'oren' else r.uniform(.1, .2); d = np.array([np.sin(a), np.cos(a)]); lock([[d[0] * .02, .298, d[1] * .02 - .01], [d[0] * .092, .285, d[1] * .1 - .012], [d[0] * .108, .2, d[1] * .118 - .012], [d[0] * .096, y1, d[1] * .104 - .014]], .014, .004)
    if who == 'talia': # 低髮髻與銅簪
        c.ell([0, .135, -.128], [.05, .046, .042], hr, .012, rough=.46)
        for i in range(7): a = i / 7 * 6.283; c.horn([[np.cos(a) * .012, .135 + np.sin(a) * .012, -.17], [np.cos(a + .8) * .04, .135 + np.sin(a + .8) * .038, -.155], [np.cos(a + 1.6) * .05, .135 + np.sin(a + 1.6) * .045, -.12]], .01, .006, hr, .005, n=6, rough=.42)
        c.cap([-.085, .165, -.14], [.085, .115, -.13], .004, .003, BRASS, .002, rough=.3); c.ell([-.09, .167, -.14], [.01, .01, .01], 0x3f9a92, .003, rough=.2)
        for k in (-1, 1): lock([[k * .075, .24, .055], [k * .098, .17, .062], [k * .088, .085, .05]], .009, .002); c.ell([k * .093, .112, .0], [.005, .011, .005], BRASS, .002, rough=.25)
    if who == 'sia': # 側辮與耳邊的葉
        p = [np.array([.085 + .02 * np.sin(i * .4), .1 - i * .029, .03 + .012 * np.cos(i * .5)]) for i in range(12)]
        for i, q in enumerate(p[:-1]): sz = .021 * (1 - i * .045); [c.ell(q + [k * .009, k * .006, 0], [sz * .8, sz * 1.15, sz * .85], hr, .004, rot=(0, 0, k * .6), rough=.45) for k in (-1, 1)]
        c.ring(p[10], .013, .0045, W[who]['trim'], .003, rough=.9); lock([p[10], p[10] + [0, -.03, 0], p[10] + [.006, -.06, .004]], .012, .002)
        for i, (a, l) in enumerate(((.5, .085), (1.0, .07), (.1, .06))): e = np.array([-.1 - np.sin(a) * l * .5, .165 + np.cos(a) * l, .0 - np.sin(a) * l * .7]); c.cap([-.09, .16, .01], e, .017, .003, 0x7fa347, .003, flat=(0, 2.6), rough=.45); c.cap([-.094, .16, .012], e + [-.004, 0, 0], .002, .001, 0xc8d98a, .001, rough=.5)
    if who == 'oren': # 斗笠與頭巾
        def hat(x, y, z): R = np.sqrt(x * x + (z + .01) ** 2); q = y - (.345 - R * .52 - .02 * np.sin(np.minimum(R, .2) * 15)); return np.maximum(np.abs(q) - .0065 - .0014 * np.sin(R * 330), R - .192) * .82
        c.add(hat, [-.195, .2, -.205], [.195, .38, .19], STRAW, .004, rough=.92); c.ring([0, .272, -.01], .118, .012, W[who]['trim'], .004, sq=(1, 1), rough=.9); c.ring([0, .245, -.01], .19, .006, 0x94783f, .003, rough=.9)
        for k in (-1, 1): c.horn([[k * .1, .26, .0], [k * .098, .15, .02], [k * .05, .06, .05], [0, .04, .055]], .0045, .0045, W[who]['trim'], .003, n=9, rough=.9)
    if who == 'baru': # 禿頂、鬢髮、大鬍子、推到額頭的護目鏡
        for k in (-1, 1):
            for i in range(9): a = 1.35 + i * .2; d = np.array([k * np.sin(a), np.cos(a)]); c.horn([[d[0] * .096, .215, d[1] * .1 - .01], [d[0] * .108, .175, d[1] * .112 - .01], [d[0] * .102, .125 - r.uniform(0, .02), d[1] * .106 - .012]], .014, .005, hr, .008, n=5, rough=.6)
        for i in range(34): u = r.uniform(-1, 1); v = r.random(); x = u * .078; z0 = .052 + .046 * np.sqrt(max(0, 1 - u * u)); c.horn([[x, .112 - v * .035, z0 + .002], [x * 1.05, .07 - v * .03, z0 + .02], [x * .7, .0 - v * .03 - (1 - u * u) * .035, z0 + .008 + v * .012]], .0135, .003, hr, .008, n=5, rough=.62)
        for k in (-1, 1): c.horn([[k * .003, .113, .111], [k * .03, .108, .106], [k * .062, .082, .09]], .0105, .003, hr, .006, n=6, rough=.55); c.ring([k * .036, .238, .096], .025, .0075, BRASS, .003, rot=(1.15, k * .3, 0), rough=.3); c.ell([k * .036, .238, .094], [.022, .021, .008], 0x31565a, .002, rough=.08)
        c.ring([0, .236, -.004], .1, .0095, LEATHER, .004, rot=(-.03, 0, 0), sq=(1, 1), rough=.65); c.cap([-.012, .24, .106], [.012, .24, .106], .005, .005, BRASS, .003, rough=.3)
    def tone(P, N, C, occ): # 臉頰、鼻尖、耳朵的血色
        skin = np.clip(1 - np.abs(C[:, :3] - rgb(sk)).sum(1) * 3, 0, 1); b = sum(np.exp(-(((P[:, 0] - x) / .024) ** 2 + ((P[:, 1] - y) / .02) ** 2 + ((P[:, 2] - z) / .03) ** 2)) * g for x, y, z, g in ((-.05, .122, .075, .5), (.05, .122, .075, .5), (0, .126, .108, .45), (-.095, .15, 0, .6), (.095, .15, 0, .6))); C[:, :3] += (rgb(0xc8604a) - C[:, :3]) * (b * skin * .55)[:, None]; return C
    def strands(P, N, C, occ): hair = np.clip(1 - np.abs(C[:, :3] / np.maximum(occ, .3)[:, None] ** .3 - rgb(hr)).sum(1) * 3.5, 0, 1); a = np.arctan2(P[:, 0], P[:, 2] + .01); C[:, :3] *= (1 + hair * (.16 * np.sin(a * 46 + np.sin(P[:, 1] * 60)) + .3 * np.exp(-((P[:, 1] - .262) / .018) ** 2)))[:, None]; return C
    return c.paint(tone).paint(strands).mesh(tris, ao=.72)
def arm(who, seg, tris):
    s = W[who]; w = s['w'] * .5 + .5; coat, trim, sk = s['coat'], s['trim'], s['skin']; bare = who in ('sia', 'baru')
    if seg == 'u':
        c = Clay([-.09, -.21, -.09], [.09, .2, .09], .0062); c.cap([0, -.13, 0], [0, .13, 0], .054 * w, .046 * w, coat, .02, rough=.88)
        for i in range(8): y = -.07 + i * .027; a = i * 2.1; c.cap([np.cos(a) * .046, y, np.sin(a) * .046], [np.cos(a + 1.5) * .046, y + .02, np.sin(a + 1.5) * .046], .0095, .006, coat, .014, rough=.88)
        if bare: c.ring([0, .105, 0], .05 * w, .014, trim, .008, rough=.88)
        return c.warp(.001, 1.3, 4).paint(cloth(5, .08)).mesh(tris)
    c = Clay([-.09, -.2, -.09], [.09, .3, .11], .0046); sleeve = .02 if bare else .115 # 前臂沿 +Y，掌心朝 -X
    c.cap([0, -.125, 0], [0, .125, 0], .038 * w, .027 * w, sk, .015, rough=.6)
    if who == 'baru': c.cap([0, -.08, 0], [0, -.02, 0], .044, .046, sk, .03, rough=.6)
    if not bare:
        c.cap([0, -.13, 0], [0, sleeve - .02, 0], .05 * w, .047 * w, coat, .012, rough=.88); c.ring([0, sleeve - .012, 0], .045 * w, .013, trim, .006, rough=.9); c.ring([0, sleeve - .04, 0], .047 * w, .007, trim, .004, rough=.9)
        for i in range(6): y = -.1 + i * .03; a = i * 1.9; c.cap([np.cos(a) * .044, y, np.sin(a) * .044], [np.cos(a + 1.6) * .044, y + .016, np.sin(a + 1.6) * .044], .008, .005, coat, .012, rough=.88)
    else:
        for i in range(6): c.ring([0, .045 + i * .012, 0], .034 * w - i * .0008, .0075, LEATHER if who == 'baru' else trim, .003, rot=(.12 * (-1) ** i, 0, 0), rough=.8)
    c.ell([0, .168, .004], [.0165, .042, .034], sk, .014, rough=.58) # 手掌與微彎的手指
    for i in range(4): z = .031 - i * .0185; l = [.066, .074, .069, .054][i]; b = np.array([-.002, .198, z]); m = b + [-.008, l * .48, 0]; e = m + [-.02, l * .4, -.001]; c.cap(b, m, .0088, .0082, sk, .005, rough=.56); c.cap(m, e, .0082, .0064, sk, .004, rough=.56)
    c.horn([[-.004, .15, .034], [-.018, .175, .052], [-.022, .206, .05]], .0115, .0075, sk, .008, n=5, rough=.56)
    if who == 'baru': c.paint(lambda P, N, C, occ: (C.__setitem__((slice(None), slice(0, 3)), C[:, :3] + (rgb(0x9b4f3c) - C[:, :3]) * (np.clip((noise((96, 96, 96), 1.4, 6)[tuple(((P * 60).astype(int) % 96).T)] - 1) * 2, 0, 1) * (P[:, 1] > .1) * .7)[:, None]), C)[1]) # 舊燙疤
    if who == 'talia': c.paint(lambda P, N, C, occ: (C.__setitem__((slice(None), slice(0, 3)), C[:, :3] + (rgb(0xf2eee2) - C[:, :3]) * (np.clip((P[:, 1] - .05) * 14, 0, 1) * (P[:, 1] < sleeve + .01) * .55)[:, None]), C)[1]) # 袖口的鹽
    return c.paint(cloth(6, .05)).mesh(tris)
if __name__ == '__main__':
    j = {}
    for n in W: j |= {n + '_body': (body, n, 17000), n + '_head': (head, n, 11000), n + '_uarm': (arm, n, 'u', 1300), n + '_farm': (arm, n, 'f', 3000)}
    bake(sys.argv[1] + '/townsfolk.glb', j, [n + s for n in W for s in ('_body', '_head')])
