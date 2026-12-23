// 汲脈鎮的居民。四位主要人物由 assets/bake-townsfolk.py 雕塑，其餘有關節的鎮民由 assets/bake-folk.py 產生；五官共用一張圖集，可眨眼、說話與大笑。+Z 為正前方。
// ai_assisted: true，human_reviewed: false。
import * as THREE from 'three';
import { loadParts } from './sculpted.js';
import { faceAtlas, createPerson } from './folk.js';

const [G, K] = await Promise.all(['townsfolk', 'folk'].map(n => loadParts(new URL(`./assets/${n}.glb`, import.meta.url).href)));
const lerp = THREE.MathUtils.lerp;
const LOOK = {
  talia: { iris: '#3f7f9c', brow: '#33241d', lash: '#1d1412', lip: '#b0584c', tilt: .02, fem: 1, squint: .92 },
  baru: { iris: '#7a5a34', brow: '#7d7871', lash: '#2a1c14', lip: null, tilt: -.05, squint: .78, wide: 1.1, age: 1, red: .26 },
  oren: { iris: '#8a6a2a', brow: '#241b16', lash: '#1c130f', lip: '#a3604c', tilt: .07, squint: .8, age: 1 },
  sia: { iris: '#6d9a3c', brow: '#4c5f3a', lash: '#22200f', lip: '#bb6654', tilt: -.03, fem: 1 },
  luka: { iris: '#4f6f5c', brow: '#2a1f18', lash: '#1c1410', lip: '#9c5c48', tilt: .03, squint: .84, age: 1 },
  uma: { iris: '#6a4a2c', brow: '#4a2c20', lash: '#241610', lip: '#b8523f', tilt: .03, fem: 1, squint: .9, wide: 1.04, red: .24 },
  hakan: { iris: '#7a8a80', brow: '#d8d2c6', lash: '#3a3028', lip: null, tilt: -.06, squint: .7, age: 1, red: .2 },
  petta: { iris: '#4a8a86', brow: '#33251c', lash: '#1c130f', lip: '#b05c4c', tilt: .05, fem: 1 },
  dongo: { iris: '#5a3f2a', brow: '#1f1712', lash: '#140e0a', lip: null, tilt: .02, squint: .86, wide: 1.12 },
};
const faces = faceAtlas(Object.entries(LOOK).map(([id, look]) => ({ id, look, head: (G[id + '_head'] || K[id + '_head']) })));

// 四位主要人物閒著時的習慣動作，取自角色卡。A 為姿勢目標（1 為左手、-1 為右手），q 為動作程度，y 為骨盆高度
const HABIT = {
  talia(A, T, q, y) { A.h[1].set(.12, y + .13 + Math.sin(T * .8) * .006, .2); A.z[1].set(-.6, .8, .2); A.h[-1].set(lerp(-.12, -.03, q), y + lerp(.07, .17, q), lerp(.15, .25, q)); A.z[-1].set(.5, .7, .4); A.hd[0] += q * .24; A.hd[1] += (1 - q) * .3 * Math.sin(T * .35); }, // 撥銅牌、看水位
  baru(A, T, q, y) { A.h[1].set(.3, y + .04, .1); A.z[1].set(-.4, .2, 1); A.h[-1].set(lerp(-.3, -.1, q), y + lerp(-.02, .3, q), lerp(.1, .28, q)); A.z[-1].set(.5, .8, .3); A.hd[0] -= (1 - q) * .1; }, // 扠腰、抹手，抬頭看蒸汽
  oren(A, T, q, y) { A.h[1].set(.17, y + .19 + Math.abs(Math.sin(T * 1.6)) * .05 * q, .27); A.z[1].set(.9, .1, .5); A.h[-1].set(-.2, y + .04, .14); A.z[-1].set(.3, .3, 1); A.hd[0] += q * .18; A.hd[2] += q * .1; }, // 掂水囊的重量
  sia(A, T, q, y) { A.h[1].set(.2, y - .1, .06); A.z[1].set(-.2, .1, 1); A.h[-1].set(lerp(-.2, -.24, q), y + lerp(-.12, -.01, q), lerp(.06, .28, q)); A.z[-1].set(.9, .1, .4); A.hd[0] += q * .3; A.hd[2] -= q * .16; }, // 掌心朝下聽震動
};
const MAIN = { talia: [.965, .93], baru: [.9, 1.22], oren: [1.0, 1.02], sia: [.93, .88] };
export function createTownsfolk({ id = 'oren' } = {}) {
  if (!MAIN[id]) id = 'oren'; const [scale, w] = MAIN[id], p = createPerson({ G, id, faces, scale, w, seed: id.length * 1.7 }); p.arms = 'habit'; p.o.habit = HABIT[id]; let last = 0;
  return { group: p.group, person: p, pose(t, talk) { const dt = Math.min(.1, Math.max(0, t - last)); last = t; p.talk = talk ? 1 : 0; p.update(t, dt); } };
}
/** 有關節的鎮民；scale 為身高比例，w 與雕塑時的體寬一致 */
const BODY = { luka: [1.01, 1.0], uma: [.94, 1.12], hakan: [.95, .96], petta: [.95, .95], dongo: [1.07, 1.2] };
export const FOLK = Object.keys(BODY);
export function createFolk(id) { const [scale, w] = BODY[id]; return createPerson({ G: K, id, faces, scale, w, seed: FOLK.indexOf(id) + 1 }); }
