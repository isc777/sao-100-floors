"""第 33 層鎮民雕塑，外貌依 floors/floor-033/npcs/ 三張角色卡。用法：python3 bake-townsfolk.py <輸出資料夾>（依賴同 bake-creatures.py）
身體原點在腳底、頭部原點在頸根、手臂沿 +Y（遠端為正）。五官由 townsfolk.js 貼在臉上，這裡只雕輪廓。"""
import sys, numpy as np
from sculpt import Clay, bake, rgb, noise
BRASS, LEATHER, FELT, IRON, LINEN = 0xb98a3c, 0x5b3d25, 0x4a3628, 0x8d9294, 0xd9cfb4
W = dict(
    maren=dict(skin=0xc98d68, hair=0x5a4334, coat=0x5a3a28, trim=0x8c382c, pants=0x3a3430, boot=0x3a2618, hat=0x3e2c21, vest=0x6e5a40, w=.98, long=.3),
    eli=dict(skin=0xe0b08c, hair=0x5c4028, coat=0xd6cbb0, trim=0x4c716a, pants=0x57493a, boot=0x4a3322, hat=0x7a6549, vest=0x4f5f58, w=.97, long=.32),
    brandt=dict(skin=0xc08462, hair=0x7e4a2d, coat=0x5d5b57, trim=0xb07a35, pants=0x3d3833, boot=0x2e231b, hat=0x7a5a34, vest=0x54402c, w=1.24, long=.62))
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
            c.cap([x * 1.04, .1, z0 - .02], [x * 1.02, .38, z0 - .008], .056 * w, .068 * w, s['boot'], .01, rough=.6); c.ring([x * 1.02, .385, z0 - .008], .069 * w, .013, s['boot'], .006, rough=.55); c.ring([x * 1.04, .2, z0 - .015], .063 * w, .009, trim if who == 'brandt' else LEATHER, .005, rough=.5)
            c.ell([x * 1.06, .05, z0 + .03], [.047, .05, .108], s['boot'], .03, rough=.55); c.ell([x * 1.06, .012, z0 + .03], [.049, .013, .111], 0x2a2019, .004, rough=.9); c.ell([x * 1.06, .035, z0 + .125], [.028, .026, .045], s['boot'], .02, rough=.5); c.slab([x * 1.06, .03, z0 - .04], [.03, .03, .024], 0x2a2019, .006, .006, rough=.8); c.ring([x * 1.06, .075, z0 - .035], .046, .006, IRON, .003, rot=(.15, 0, 0), rough=.3); c.ring([x * 1.06, .075, z0 - .115], .016, .005, IRON, .002, rot=(0, 0, 1.57), rough=.3)
        else: # 赤腳與腳踝繩
            c.cap([x, .5, z0], [x * .9, .9, 0], .064, .09, s['pants'], .03, rough=.9); c.cap([x * 1.02, .4, z0], [x, .52, z0], .062, .066, s['pants'], .015, rough=.9); c.ring([x * 1.02, .4, z0], .06, .011, trim, .006, rough=.9)
            c.cap([x * 1.04, .09, z0 - .015], [x * 1.02, .4, z0 - .006], .034, .05, s['skin'], .02, rough=.62); c.ell([x * 1.08, .04, z0 + .04], [.042, .036, .105], s['skin'], .03, rough=.62); c.ell([x * 1.05, .045, z0 - .035], [.034, .04, .04], s['skin'], .025, rough=.62)
            for i in range(5): c.ell([x * 1.08 + k * (i * .0165 - .03), .024, z0 + .142 - i * .009], [.0115 - i * .0008, .013, .019], s['skin'], .008, rough=.6)
            for y in (.115, .135): c.ring([x * 1.04, y, z0 - .012], .04, .007, LEATHER, .004, rough=.85)
    # 上身與外衣
    prof = [[hem, .235, .17, .17, 0], [hem + .22, .19, .145, .145, 0], [.93, .165, .125, .12, 0], [1.02, .15, .11, .108, .002], [1.15, .168, .122, .112, .004], [1.28, .182, .118, .108, .002], [1.37, .14, .088, .088, -.004], [1.43, .068, .06, .06, -.008]]
    if hem > .55: prof = [[hem, .2, .15, .15, 0], [.86, .185, .14, .138, 0]] + prof[2:]
    c.loft([[y, a * w, b * w, d * w, e] for y, a, b, d, e in prof], coat, None, axis=1, power=2.15, k=.02, rough=.88)
    for k in (-1, 1): c.ell([k * .142 * w, 1.335, -.004], [.052 * w, .052, .056 * w], coat, .055, rough=.88); c.cap([k * .05, 1.42, -.01], [k * .15 * w, 1.365, -.006], .034, .032, coat, .05, rough=.88) # 肩與斜方肌
    if who == 'brandt': c.ell([0, 1.03, .06], [.17, .15, .13], coat, .06, rough=.88)
    for i in range(22): # 下襬褶子
        a = i / 22 * 6.283 + r.uniform(-.06, .06); y0, y1 = hem + .005, min(.98, hem + r.uniform(.22, .48)); R0 = np.array([np.sin(a) * prof[0][1], np.cos(a) * prof[0][2]]) * w; R1 = np.array([np.sin(a) * .158, np.cos(a) * .118]) * w; c.cap([R0[0], y0, R0[1]], [R1[0], y1, R1[1]], .02, .007, coat, .022, rough=.88)
    for i in range(10): # 軀幹斜褶
        k = 1 if i % 2 else -1; y = 1.06 + i * .024; c.cap([k * .15 * w, y, .05], [k * .05 * w, y + .06, .112 * w], .009, .005, coat, .018, rough=.88)
    c.ring([0, hem + .012, 0], .2 * w if hem > .55 else .232 * w, .011, trim, .006, sq=(1, .74), rough=.85)
    c.cap([0, 1.4, -.005], [0, 1.5, .004], .052, .046, s['skin'], .015, rough=.6) # 頸
    c.slab([0, (hem + .95) / 2, .16 * w], [.0045, (.95 - hem) / 2, .06], 0x15120e, .008, .002, cut=True) # 前襟開衩
    vest = lambda x, y, z: np.maximum(np.maximum(np.sqrt((x / (.15 * w)) ** 2 + (z / (np.interp(y, [.9, 1.02, 1.15, 1.28, 1.4], [.128, .121, .125, .121, .092]).astype(np.float32) * w)) ** 2) * .1 - .1, np.abs(x) - np.interp(y, [.9, 1.1, 1.38], [.052, .055, .07]).astype(np.float32)), np.maximum(np.maximum(y - 1.4, .93 - y), .04 - z)) * .8
    c.add(vest, [-.1, .92, .03], [.1, 1.41, .2], s['vest'], .003, rough=.8)
    for k in (-1, 1): c.horn([[k * .05, .97, .135 * w], [k * .062, 1.15, .137 * w], [k * .058, 1.27, .13 * w], [k * .085, 1.39, .075]], .013, .02, coat, .008, n=9, flat=(2, 1.5), rough=.8) # 翻領
    for i in range(5): c.ell([.0, 1.05 + i * .058, (.128 - max(0, i - 3) * .008) * w], [.0085, .0085, .006], BRASS, .003, rough=.3)
    for k in (-1, 1): c.horn([[k * .012, 1.37, .096 * w], [k * .085, 1.43, .06], [k * .08, 1.46, -.03], [0, 1.47, -.075]], .017, .015, trim, .012, n=9, flat=(1, .7), rough=.86) # 領
    c.ring([0, 1.0, .002], .157 * w, .017, LEATHER, .006, sq=(1, .76), rough=.6); c.ring([0, 1.0, .002], .16 * w, .009, LEATHER, .004, sq=(1, .76), rough=.6); c.slab([0, 1.0, .124 * w], [.03, .025, .01], BRASS, .004, .006, rough=.3); c.slab([0, 1.0, .134 * w], [.017, .013, .02], LEATHER, .004, .003, cut=True)
    def pouch(x, z, a, sz=1, col=LEATHER): d = np.array([np.sin(a), 0, np.cos(a)]); p = np.array([x, .93, z]) + d * .025; c.slab(p, [.045 * sz, .05 * sz, .027], col, .008, .014, rot=(0, a, 0), rough=.7); c.slab(p + d * .012 + [0, .028 * sz, 0], [.048 * sz, .026 * sz, .022], 0x4a301d, .004, .01, rot=(0, a, 0), rough=.65); c.ell(p + d * .036 + [0, .012, 0], [.008, .008, .006], BRASS, .003, rough=.3)
    def strap(a, b, col=LEATHER, r_=.013): # 斜背帶貼著軀幹走
        a, b = np.array(a, float), np.array(b, float); n = 14; prev = None
        for i in range(n + 1): p = a + (b - a) * i / n; p[2] = a[2] + np.sin(i / n * np.pi) * .028 + (b[2] - a[2]) * i / n; (c.cap(prev, p, r_, r_, col, .004, flat=(2, 1.6), rough=.65) if prev is not None else 0); prev = p
    def bandana(tip): # 領巾：頸上兩圈加胸前三角
        for i in range(2): c.ring([0, 1.42 + i * .02, .004], .08 - i * .006, .02, trim, .01, sq=(1, .9), rot=(.1 + .1 * i, 0, .07 * (i - .5)), rough=.92)
        tri = lambda x, y, z: np.maximum(np.maximum(np.abs(z - np.interp(y, [tip, 1.42], [.15 * w, .1]).astype(np.float32) + x * x * 2.2 - .004 * np.sin(x * 90 + y * 40)) - .007, np.abs(x) - (y - tip) * .52), y - 1.43) * .7
        c.add(tri, [-.12, tip, .03], [.12, 1.44, .2], trim, .006, rough=.92)
        for k in (-1, 1): c.horn([[k * .02, 1.42, -.085], [k * .05, 1.37, -.13], [k * .045, 1.3, -.135]], .014, .012, trim, .008, n=5, flat=(2, 1.6), rough=.92)
    def dusty(P, N, C, occ): m = np.clip(1 - P[:, 1] / .55, 0, 1) ** 1.6 * .62; C[:, :3] += (rgb(0xc79a68) - C[:, :3]) * m[:, None]; return C # 下襬與靴子積沙
    c.paint(dusty)
    if who == 'maren': # 磨平的警徽、背上的短柄長槍、子彈帶換成釘帶
        bandana(1.24); a5 = [(np.sin(i / 5 * 6.283), np.cos(i / 5 * 6.283)) for i in range(5)]
        for q, e in a5: c.cap([.115, 1.262, .118], [.115 + q * .034, 1.262 + e * .034, .112], .0115, .003, BRASS, .004, flat=(2, 1.6), rough=.42)
        c.ring([.115, 1.262, .117], .021, .0045, BRASS, .003, rot=(1.45, 0, .1), rough=.38)
        c.cap([-.2, .66, -.17], [.2, 1.62 - .16, -.15], .0125, .0125, 0x6d4a2c, .004, rough=.7); c.cap([.2, 1.46, -.15], [.222, 1.5, -.149], .018, .016, IRON, .004, rough=.35); strap([.1, 1.4, .05], [-.15, 1.0, .07]); pouch(.15, .06, 1.1, 1.1); pouch(-.13, .09, -.7, .9)
        for i in range(6): a = -.9 - i * .16; c.cap([np.sin(a) * .162, .985, np.cos(a) * .122], [np.sin(a) * .168, 1.02, np.cos(a) * .127], .007, .005, IRON, .003, rough=.35)
        for k in (-1, 1): c.horn([[k * .05, 1.43, -.05], [k * .15, 1.38, -.05], [k * .2, 1.31, -.01]], .03, .02, coat, .03, n=6, rough=.86)
        c.slab([0, 1.31, -.125], [.15, .085, .012], coat, .01, .01, rough=.86) # 風衣背片
    if who == 'eli': # 藥瓶腰帶、聽診用的喇叭、布包；外套上的藥草漬
        c.horn([[-.06, 1.42, .06], [0, 1.37, .105], [.06, 1.42, .06]], .018, .018, trim, .008, n=8, rough=.9); c.horn([[0, 1.37, .11], [.015, 1.28, .135], [.01, 1.2, .135]], .018, .026, trim, .01, n=6, flat=(2, 1.8), rough=.9)
        for i, (a, col) in enumerate(((-1.0, 0x6d9a4a), (-.72, 0xa8552e), (-.44, 0x4f8a86), (.44, 0xc0a040), (.72, 0x6d9a4a))): p = np.array([np.sin(a) * .178, .935, np.cos(a) * .148]); c.cap(p, p + [0, .05, 0], .0165, .0165, col, .003, rough=.12); c.cap(p + [0, .06, 0], p + [0, .078, 0], .008, .008, 0xd6e0d8, .003, rough=.15); c.ell(p + [0, .087, 0], [.0085, .009, .0085], 0x9a7148, .002, rough=.9); c.ring(p + [0, .03, 0], .018, .004, LEATHER, .002, rough=.6)
        strap([-.12, 1.4, .05], [.15, 1.02, .07]); c.slab([.2, .84, .0], [.045, .1, .11], 0x7d5a35, .008, .018, rot=(0, 0, .06), rough=.75); c.slab([.225, .885, .0], [.032, .055, .113], 0x5f4228, .005, .014, rot=(0, 0, .06), rough=.7); c.slab([.262, .85, .0], [.004, .022, .007], 0xb84a3a, .002, .002, rough=.7); c.slab([.262, .85, .0], [.004, .007, .022], 0xb84a3a, .002, .002, rough=.7)
        def stain(P, N, C, occ): n = noise((96, 96, 96), 1.6, 8); q = (P * 38).astype(int) % 96; m = np.clip((n[q[:, 0], q[:, 1], q[:, 2]] - 1.05) * 2.4, 0, 1) * (P[:, 1] < 1.1) * (P[:, 1] > .35) * .5; C[:, :3] += (rgb(0x7b8450) - C[:, :3]) * m[:, None]; return C
        c.paint(stain)
    if who == 'brandt': # 皮圍裙、鎚子、礦石袋
        def apron(x, y, z): h = np.interp(y, [.42, .95, 1.05, 1.3], [.18, .19, .17, .105]).astype(np.float32); zz = np.interp(y, [.42, .74, .9, 1.03, 1.18, 1.32], [.215, .212, .21, .212, .176, .148]).astype(np.float32) - x * x * 1.9; return np.maximum(np.maximum(np.abs(z - zz) - .0085, np.abs(x) - h), np.maximum(y - 1.3, .42 - y)) * .8
        c.add(apron, [-.2, .4, .05], [.2, 1.32, .25], 0x5f3c22, .005, rough=.7); bandana(1.31)
        for k in (-1, 1): c.horn([[k * .095, 1.29, .138], [k * .135, 1.42, .06], [k * .06, 1.45, -.07]], .012, .012, LEATHER, .005, n=7, rough=.65); c.slab([k * .085, .76, .212], [.055, .06, .012], 0x4e2f19, .004, .008, rough=.72); c.ell([k * .09, 1.275, .155], [.012, .012, .008], BRASS, .003, rough=.3)
        c.cap([.235, .52, .02], [.225, 1.0, .02], .014, .015, 0x8a6a42, .004, rough=.8); c.slab([.225, 1.04, .02], [.036, .04, .085], IRON, .005, .012, rough=.38); c.slab([.225, 1.04, .02], [.041, .045, .02], 0x5a4a3a, .003, .006, rough=.5)
        for i, col in enumerate((0xb5623a, 0x6f8f8a, 0xc9a24a)): c.slab([-.085 + i * .03, .835 + (i % 2) * .012, .222], [.017, .02, .014], col, .004, .003, rot=(.4 * i, .5 + i, .3), rough=.35)
        def soot(P, N, C, occ): n = noise((96, 96, 96), 1.5, 31); q = (P * 40).astype(int) % 96; m = np.clip((n[q[:, 0], q[:, 1], q[:, 2]] - .8) * 2.4, 0, 1) * (P[:, 2] > .1) * (P[:, 1] < 1.3) * (P[:, 1] > .42); C[:, :3] *= (1 - m * .6)[:, None]; return C
        c.paint(soot)
    return c.warp(.0012, 1.3, 9).paint(cloth(12, .085)).paint(edge_wear()).mesh(tris)
def head(who, tris):
    s = W[who]; sk, hr = s['skin'], s['hair']; c = Clay([-.25, -.18, -.28], [.25, .42, .27], .0048); r = np.random.default_rng(len(who) + 40); fem = who == 'maren'; wide = 1.12 if who == 'brandt' else 1.
    c.cap([0, -.05, -.012], [0, .09, -.006], .042 * wide, .042 * wide, sk, .012, rough=.6); c.ell([0, .185, -.008], [.086 * wide, .1, .098], sk, .03, rough=.58) # 顱
    c.ell([0, .125, .024], [.066 * wide, .074, .066], sk, .035, rough=.56); c.ell([0, .068, .052], [.03 * wide if fem else .038 * wide, .022, .026], sk, .034, rough=.56) # 臉與下巴
    for k in (-1, 1): c.ell([k * .045 * wide, .118, .056], [.026, .024, .024], sk, .026, rough=.56); c.ell([k * .086 * wide, .148, -.006], [.012, .03, .02], sk, .01, rot=(0, k * .35, 0), rough=.6); c.ell([k * .092 * wide, .15, .0], [.006, .017, .009], sk, .006, cut=True)
    nz = .101 if who != 'brandt' else .107; c.horn([[0, .165, .09], [0, .14, nz], [0, .124, nz + .006]], .0055, .0085 if fem else .0115 * wide, sk, .012, n=5, rough=.52); c.cap([-.012, .095, .087], [.012, .095, .087], .0045, .0045, sk, .012, rough=.5)
    # 髮：底層貼合頭形，外層用彎曲髮束
    def shell(x, y, z): d = np.sqrt((x / (.094 * wide)) ** 2 + ((y - .192) / .106) ** 2 + ((z + .012) / .107) ** 2) - 1; return np.maximum(d * .094, (z - (.028 + (y - .2) * .62)) * .8)
    if True: c.add(shell, [-.11, .06, -.13], [.11, .31, .11], hr, .008, rough=.5)
    lock = lambda pts, a, b, **o: c.horn(pts, a, b, hr, .008, n=8, rough=.46, **o)
    if who == 'eli':
        for i in range(13): # 旁分瀏海
            u = i / 12 * 2 - 1; x = u * .084; drop = (.186 if abs(u) < .5 else .15 - (abs(u) - .5) * .06) + r.uniform(-.006, .008); zf = .108 * np.sqrt(max(.05, 1 - (u * .93) ** 2)); lock([[-.02 + u * .035, .27, .03], [x * .95, .25, zf + .008], [x * 1.12 + .006, drop + .018, zf + .008], [x * 1.08 + .012, drop, zf - .002]], .013, .0028)
    if who in ('eli', 'maren'):
        for i in range(24): a = r.uniform(1.75, 4.53); d = np.array([np.sin(a), np.cos(a)]); y1 = r.uniform(.07, .13) if who == 'eli' else r.uniform(.06, .1); lock([[d[0] * .07, .27, d[1] * .07 - .01], [d[0] * .1, .24, d[1] * .108 - .012], [d[0] * .108, .17, d[1] * .118 - .012], [d[0] * .09, y1, d[1] * .1 - .016]], .015, .004)
        for k in (-1, 1): lock([[k * .08, .24, .055], [k * .099, .18, .06], [k * .094, .125 if who == 'eli' else .1, .044]], .011, .0025)
    if who == 'maren': # 頸後束起的馬尾，夾幾絲灰髮
        for i in range(9): a = i / 9 * 6.283; o = np.array([np.cos(a) * .018, np.sin(a) * .014, 0]); lock([[o[0], .13 + o[1], -.11], [o[0] * 1.5, .09, -.165], [o[0] * 1.4, -.02, -.165], [o[0] * .5 + r.uniform(-.01, .01), -.13 + r.uniform(-.02, .02), -.13]], .013, .003)
        c.ring([0, .1, -.145], .024, .0065, LEATHER, .004, rot=(1.1, 0, 0), rough=.6)
        for k in (-1, 1): c.horn([[k * .02, .186, .098], [k * .036, .19, .095], [k * .06, .18, .08]], .003, .002, sk, .004, n=4, rough=.6)
    if who == 'eli': # 圓框眼鏡
        for k in (-1, 1): c.ring([k * .0355, .157, .1], .0205, .0021, BRASS, .001, rot=(1.5, k * .22, 0), rough=.3); c.horn([[k * .056, .162, .094], [k * .082, .165, .05], [k * .094, .16, .0]], .0019, .0017, BRASS, .001, n=5, rough=.3)
        c.cap([-.0155, .16, .104], [.0155, .16, .104], .0019, .0019, BRASS, .001, rough=.3)
    if who == 'brandt': # 編鬍、八字鬚、帽簷下的護目鏡
        for k in (-1, 1):
            for i in range(9): a = 1.35 + i * .2; d = np.array([k * np.sin(a), np.cos(a)]); c.horn([[d[0] * .1, .215, d[1] * .1 - .01], [d[0] * .114, .16, d[1] * .114 - .01], [d[0] * .1, .06 - r.uniform(0, .03), d[1] * .1 - .012]], .015, .005, hr, .008, n=6, rough=.6)
        for i in range(40): u = r.uniform(-1, 1); v = r.random(); x = u * .08; z0 = .054 + .046 * np.sqrt(max(0, 1 - u * u)); c.horn([[x, .112 - v * .035, z0 + .002], [x * 1.08, .06 - v * .03, z0 + .028], [x * .6, -.03 - v * .03 - (1 - u * u) * .04, z0 + .02 + v * .012]], .0145, .004, hr, .008, n=5, rough=.62)
        for k in (-1, 0, 1): # 三股鬍辮
            for i in range(4): c.ell([k * .035, -.075 - i * .022, .098 - i * .003], [.0165 - i * .002, .0155, .0145], hr, .005, rot=(0, 0, .5 * (-1) ** i), rough=.55)
            c.ring([k * .035, -.158, .087], .0095, .0042, BRASS, .002, rough=.3)
        for k in (-1, 1): c.horn([[k * .003, .113, .114], [k * .035, .108, .11], [k * .07, .07, .1], [k * .082, .035, .1]], .013, .003, hr, .006, n=7, rough=.55); c.ring([k * .034, .212, .108], .0235, .0075, BRASS, .003, rot=(1.35, k * .3, 0), rough=.3); c.ell([k * .034, .212, .105], [.021, .02, .008], 0x31565a, .002, rough=.08)
        c.ring([0, .212, .0], .108, .0085, LEATHER, .004, sq=(1, .98), rough=.65)
    if True: # 牛仔帽：捲邊、壓摺帽冠
        curl, bw, dip = dict(maren=(2.3, .205, .6), eli=(1.5, .188, .45), brandt=(1.1, .225, .1))[who]; hc = s['hat']; y0 = .243 if who != 'brandt' else .256
        def brim(x, y, z): z = z + .012; R = np.sqrt((x / 1.) ** 2 + (z / 1.08) ** 2); up = np.maximum(np.abs(x) - .08, 0) ** 1.5 * curl - np.abs(z) ** 2 * dip; return np.maximum(np.maximum(np.abs(y - y0 - up) - .0058, R - bw), .085 - R) * .66
        c.add(brim, [-.24, .17, -.265], [.24, .4, .24], hc, .006, rough=.9)
        def crown(x, y, z): z = z + .012; t = np.clip((y - y0) / .12, 0, 1); a = (.108 - .022 * t) * wide ** .5; b = .118 - .026 * t; q = np.sqrt((x / a) ** 2 + (z / b) ** 2) - 1; top = y0 + .125 - .036 * np.exp(-(x / .02) ** 2) + .014 * np.clip(-z / .1, -1, 1) - .022 * np.exp(-((np.abs(x) - .062) / .022) ** 2 - ((z - .055) / .035) ** 2); return np.maximum(q * .1, np.maximum(y - top, y0 - .012 - y)) * .8
        c.add(crown, [-.13, y0 - .02, -.14], [.13, .42, .12], hc, .014, rough=.9); c.ring([0, y0 + .014, -.012], .111 * wide ** .5, .0085, trim_ if (trim_ := dict(maren=0x241812, eli=s['trim'], brandt=LEATHER)[who]) else 0, .003, sq=(1, 1.09), rough=.7)
        n = 40
        for i in range(n): a, b = i / n * 6.283, (i + 1) / n * 6.283; e = lambda a: np.array([np.sin(a) * bw, y0 + max(abs(np.sin(a) * bw) - .08, 0) ** 1.5 * curl - (np.cos(a) * bw * 1.08) ** 2 * dip, np.cos(a) * bw * 1.08 - .012]); c.cap(e(a), e(b), .0072, .0072, hc, .004, rough=.85)
        if who == 'maren': c.ell([0, y0 + .016, .112], [.011, .011, .005], BRASS, .002, rough=.35)
        if who == 'eli': c.cap([.106, y0 + .01, -.02], [.128, y0 + .1, -.07], .012, .003, 0x7f9a57, .003, flat=(0, 2.6), rough=.6)
        def sweat(P, N, C, occ): m = np.exp(-((P[:, 1] - y0 - .032) / .016) ** 2) * .3 * (np.hypot(P[:, 0], P[:, 2]) > .09) + np.clip(N[:, 1], 0, 1) * (P[:, 1] > y0 - .06) * .22 * (np.abs(C[:, :3] - rgb(hc)).sum(1) < .5); C[:, :3] += (rgb(0xb08a5e) - C[:, :3]) * m[:, None]; return C # 帽上的沙
        c.paint(sweat)
    def tone(P, N, C, occ): # 臉頰、鼻尖、耳朵的血色
        skin = np.clip(1 - np.abs(C[:, :3] - rgb(sk)).sum(1) * 3, 0, 1); b = sum(np.exp(-(((P[:, 0] - x) / .024) ** 2 + ((P[:, 1] - y) / .02) ** 2 + ((P[:, 2] - z) / .03) ** 2)) * g for x, y, z, g in ((-.05, .122, .075, .5), (.05, .122, .075, .5), (0, .126, .108, .45), (-.095, .15, 0, .6), (.095, .15, 0, .6))); C[:, :3] += (rgb(0xc8604a) - C[:, :3]) * (b * skin * .55)[:, None]; return C
    def strands(P, N, C, occ): hair = np.clip(1 - np.abs(C[:, :3] / np.maximum(occ, .3)[:, None] ** .3 - rgb(hr)).sum(1) * 3.5, 0, 1); a = np.arctan2(P[:, 0], P[:, 2] + .01); C[:, :3] *= (1 + hair * (.16 * np.sin(a * 46 + np.sin(P[:, 1] * 60)) + .3 * np.exp(-((P[:, 1] - .262) / .018) ** 2)))[:, None]; return C
    return c.paint(tone).paint(strands).mesh(tris, ao=.72)
def arm(who, seg, tris):
    s = W[who]; w = s['w'] * .5 + .5; coat, trim, sk = s['coat'], s['trim'], s['skin']; bare = who == 'brandt'
    if seg == 'u':
        c = Clay([-.09, -.21, -.09], [.09, .2, .09], .0062); c.cap([0, -.13, 0], [0, .13, 0], .054 * w, .046 * w, coat, .02, rough=.88)
        for i in range(8): y = -.07 + i * .027; a = i * 2.1; c.cap([np.cos(a) * .046, y, np.sin(a) * .046], [np.cos(a + 1.5) * .046, y + .02, np.sin(a + 1.5) * .046], .0095, .006, coat, .014, rough=.88)
        if bare: c.ring([0, .105, 0], .05 * w, .014, trim, .008, rough=.88)
        return c.warp(.001, 1.3, 4).paint(cloth(5, .08)).mesh(tris)
    c = Clay([-.09, -.2, -.09], [.09, .3, .11], .0046); sleeve = .02 if bare else .115 # 前臂沿 +Y，掌心朝 -X
    c.cap([0, -.125, 0], [0, .125, 0], .038 * w, .027 * w, sk, .015, rough=.6)
    if who == 'brandt': c.cap([0, -.08, 0], [0, -.02, 0], .044, .046, sk, .03, rough=.6)
    if not bare:
        c.cap([0, -.13, 0], [0, sleeve - .02, 0], .05 * w, .047 * w, coat, .012, rough=.88); c.ring([0, sleeve - .012, 0], .045 * w, .013, trim, .006, rough=.9); c.ring([0, sleeve - .04, 0], .047 * w, .007, trim, .004, rough=.9)
        for i in range(6): y = -.1 + i * .03; a = i * 1.9; c.cap([np.cos(a) * .044, y, np.sin(a) * .044], [np.cos(a + 1.6) * .044, y + .016, np.sin(a + 1.6) * .044], .008, .005, coat, .012, rough=.88)
    else:
        for i in range(6): c.ring([0, .045 + i * .012, 0], .034 * w - i * .0008, .0075, LEATHER, .003, rot=(.12 * (-1) ** i, 0, 0), rough=.8)
    c.ell([0, .168, .004], [.0165, .042, .034], sk, .014, rough=.58) # 手掌與微彎的手指
    for i in range(4): z = .031 - i * .0185; l = [.066, .074, .069, .054][i]; b = np.array([-.002, .198, z]); m = b + [-.008, l * .48, 0]; e = m + [-.02, l * .4, -.001]; c.cap(b, m, .0088, .0082, sk, .005, rough=.56); c.cap(m, e, .0082, .0064, sk, .004, rough=.56)
    c.horn([[-.004, .15, .034], [-.018, .175, .052], [-.022, .206, .05]], .0115, .0075, sk, .008, n=5, rough=.56)
    if who == 'eli': c.paint(lambda P, N, C, occ: (C.__setitem__((slice(None), slice(0, 3)), C[:, :3] + (rgb(0x66753c) - C[:, :3]) * (np.clip((P[:, 1] - .03) * 16 + noise((96, 96, 96), 1.5, 3)[tuple(((P * 70).astype(int) % 96).T)] * .5, 0, 1) * (P[:, 1] < sleeve + .012) * .55)[:, None]), C)[1]) # 袖口洗不掉的藥草漬
    if who == 'maren': # 皮手套
        c.paint(lambda P, N, C, occ: (C.__setitem__((slice(None), slice(0, 3)), C[:, :3] + (rgb(0x6b4a2e) * np.clip(occ, .4, 1)[:, None] - C[:, :3]) * (P[:, 1] > sleeve + .008)[:, None] * .92), C)[1])
    return c.paint(cloth(6, .05)).mesh(tris)
if __name__ == '__main__':
    j = {}
    for n in W: j |= {n + '_body': (body, n, 17000), n + '_head': (head, n, 11000), n + '_uarm': (arm, n, 'u', 1300), n + '_farm': (arm, n, 'f', 3000)}
    bake(sys.argv[1] + '/townsfolk.glb', j, [n + s for n in W for s in ('_body', '_head')])
