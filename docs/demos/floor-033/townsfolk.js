// 鏽風鎮的居民。三位主線人物由 assets/bake-townsfolk.py 雕塑，其餘有關節的鎮民由 assets/bake-folk.py 產生；五官共用一張圖集，可眨眼、說話與大笑。+Z 為正前方。
import * as THREE from 'three';
import { loadParts } from './sculpted.js';
import { faceAtlas, createPerson } from './folk.js';

const [G, K] = await Promise.all(['townsfolk', 'folk'].map(n => loadParts(new URL(`./assets/${n}.glb`, import.meta.url).href)));
const lerp = THREE.MathUtils.lerp;
const LOOK = {
  maren: { iris: '#8a7650', brow: '#3d2a20', lash: '#1f1410', lip: '#a4584a', tilt: .04, squint: .82, fem: 1, age: 1 },
  eli: { iris: '#4f8a7e', brow: '#46301f', lash: '#231711', lip: '#ad6a55', tilt: -.02, squint: .94 },
  brandt: { iris: '#94692e', brow: '#8a4420', lash: '#2a1a12', lip: null, tilt: .03, squint: .78, wide: 1.12, age: 1 },
  owen: { iris: '#6a7d8c', brow: '#4a3528', lash: '#241812', lip: '#a65f4c', tilt: -.04, squint: .86, wide: 1.05, age: 1, red: .24 },
  lulu: { iris: '#5c8a4c', brow: '#7a3a20', lash: '#1c100c', lip: '#b8443e', tilt: .05, fem: 1, red: .16 },
  hank: { iris: '#7a5a34', brow: '#8a4424', lash: '#2a1812', lip: null, tilt: .02, squint: .84, wide: 1.12, red: .3 },
  dot: { iris: '#4a7fa0', brow: '#9a7436', lash: '#33221a', lip: '#b06250', tilt: .02, fem: 1, squint: .96, red: .2 },
  silas: { iris: '#7d8a90', brow: '#d6cfc4', lash: '#3a3028', lip: null, tilt: -.06, squint: .7, age: 1, red: .2 },
  nell: { iris: '#6e5a3c', brow: '#6a5a50', lash: '#2a1f1a', lip: '#a8584c', tilt: -.03, fem: 1, squint: .84, age: 1 },
};
const faces = faceAtlas(Object.entries(LOOK).map(([id, look]) => ({ id, look, head: (G[id + '_head'] || K[id + '_head']) })));

// 主線三人閒著時的習慣動作，取自角色卡。A 為姿勢目標（1 為左手、-1 為右手），q 為動作程度，y 為骨盆高度
const HABIT = {
  maren(A, T, q, y) { A.h[1].set(.2, y + .07, .12); A.z[1].set(-.5, .5, .6); A.h[-1].set(lerp(-.2, -.085, q), y + lerp(.06, .67, q), lerp(.1, .17, q)); A.z[-1].set(lerp(.5, .1, q), lerp(.5, .2, q), lerp(.6, 1, q)); A.hd[0] -= q * .2; A.hd[1] *= 1 - q; }, // 拇指扣腰帶；抬手遮光看天色
  eli(A, T, q, y) { A.h[1].set(.12, y + .11, .22); A.z[1].set(-.6, .7, .3); A.h[-1].set(-.14 + .16 * q * (.5 + .5 * Math.sin(T * 1.9)), y + .1 + Math.abs(Math.sin(T * 3.8)) * .03 * q, .21); A.z[-1].set(.5, .8, .2); A.hd[0] += q * .34; }, // 一瓶一瓶數藥
  brandt(A, T, q, y) { A.h[1].set(.31, y + .02, .1); A.z[1].set(-.4, .3, 1); A.h[-1].set(lerp(-.31, -.2, q), y + lerp(-.06, .22, q) - Math.max(0, Math.sin(T * 3.4)) ** 6 * .16 * q, lerp(.08, .34, q)); A.z[-1].set(.5, .4, .8); A.hd[0] += q * .16; A.hd[2] -= q * .2; A.grip[-1] = q > .3 ? 1 : 0; }, // 敲一下石頭聽聲音
};
const MAIN = { maren: [.97, .98], eli: [1.0, .97], brandt: [.9, 1.24] };
export function createTownsfolk({ id = 'eli' } = {}) {
  if (!MAIN[id]) id = 'eli'; const [scale, w] = MAIN[id], p = createPerson({ G, id, faces, scale, w, seed: id.length * 1.7 }); p.arms = 'habit'; p.o.habit = HABIT[id]; let last = 0;
  return { group: p.group, person: p, pose(t, talk) { const dt = Math.min(.1, Math.max(0, t - last)); last = t; p.talk = talk ? 1 : 0; p.update(t, dt); } };
}
/** 有關節的鎮民；scale 為身高比例，w 與雕塑時的體寬一致 */
const BODY = { owen: [1.01, 1.12], lulu: [.945, .94], hank: [1.06, 1.3], dot: [.96, .98], silas: [.96, .95], nell: [.93, 1.06] };
export const FOLK = Object.keys(BODY);
export function createFolk(id) { const [scale, w] = BODY[id]; return createPerson({ G: K, id, faces, scale, w, seed: FOLK.indexOf(id) + 1, sitSkirt: id === 'lulu' }); }
