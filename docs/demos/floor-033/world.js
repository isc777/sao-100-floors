// 第 33 層場景：沙丘、西部小鎮、礦坑、沉沙廢都、鬥場與鋼骨。全部程序建模，只借用第 1 層的 CC0 材質貼圖。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOWN, ARENA, MINE, BUILDINGS, BELLS, WORLD_R, inTown } from './data.js';
import { heightMap, groundMaterial, createGrass, portalMesh, surface, weather, strata, clothMaterial } from './detail.js';
import { boulder, mesa, sweep, saguaro, pricklyPear, skeleton, wheel, drift, BELL } from './props.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
function mulberry(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function height(x, z) {
  const dune = 2.6 * Math.sin(x * .031 + Math.sin(z * .017) * 1.6) + 1.9 * Math.sin(z * .041 + x * .013)
    + 4.2 * (1 - Math.abs(Math.sin((x * .55 + z) * .023 + Math.sin(x * .02) * .8))) - 1.4;
  const town = smooth(.95, 1.7, Math.hypot((x - TOWN.x) / TOWN.rx, (z - TOWN.z) / TOWN.rz));
  const arena = smooth(ARENA.r - 1, ARENA.r + 22, Math.hypot(x - ARENA.x, z - ARENA.z));
  const mine = smooth(16, 40, Math.hypot(x - MINE.x, z - MINE.z));
  const ruins = .28 + .72 * Math.max(smooth(70, 110, Math.abs(x)), smooth(-70, -35, z));
  const road = .35 + .65 * smooth(5, 26, Math.abs(x));
  return dune * town * arena * mine * ruins * road;
}

/** 依材質合批；UV 用世界座標投影，木板與石磚的尺度就不會被拉長。 */
function batcher() {
  const bins = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    add(key, geo, [x, y, z], { rot = [0, 0, 0], scale = [1, 1, 1], color = 0xffffff, uv = .25, parent = null, free = null } = {}) {
      if (geo.small && Math.max(...scale) < .75) geo = geo.small; // 小石頭用低面數版
      let g = geo.index ? geo.toNonIndexed() : geo.clone();
      m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(...rot)), new THREE.Vector3(...scale));
      if (parent) m.premultiply(parent);
      const round = /Cylinder|Cone/.test(geo.type) ? 1 : geo.type === 'TorusGeometry' ? 2 : 0, ou = round ? g.attributes.uv.array : null, on = round === 1 ? g.attributes.normal.clone() : null, oc = g.attributes.color, rad = Math.max(scale[0], scale[2]), L = round === 2 ? geo.parameters : 0;
      g.applyMatrix4(m);
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      const p = g.attributes.position, n = g.attributes.normal, t = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3), col = new THREE.Color(color);
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        const u = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
        t[i * 2] = u[0] * uv; t[i * 2 + 1] = u[1] * uv; if (round === 1 && Math.abs(on.getY(i)) < .8) { t[i * 2] = ou[i * 2] * Math.max(1, Math.round(6.283 * rad * uv)); t[i * 2 + 1] = ou[i * 2 + 1] * scale[1] * uv; } if (round === 2) { t[i * 2] = ou[i * 2] * L.arc * L.radius * rad * uv; t[i * 2 + 1] = ou[i * 2 + 1] * 6.283 * L.tube * rad * uv; }
        col.toArray(c, i * 3); if (oc) { c[i * 3] *= oc.getX(i); c[i * 3 + 1] *= oc.getY(i); c[i * 3 + 2] *= oc.getZ(i); }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      if (key === 'cloth') { const f = new Float32Array(p.count); if (free) for (let i = 0; i < p.count; i++) f[i] = free(p.getX(i), p.getY(i), p.getZ(i)); g.setAttribute('aFree', new THREE.BufferAttribute(f, 1)); }
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(g);
    },
    flush(scene, mats) {
      for (const [key, all] of bins) {
        // 面數多的材質依 120 公尺方格分開合批，鏡頭與陰影範圍外的方格就不必繪製
        const cells = new Map(), many = all.reduce((n, g) => n + g.attributes.position.count, 0) > 60000;
        for (const g of all) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = many ? `${Math.floor(c.x / 120 + .5)},${Math.floor(c.z / 120)}` : ''; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); }
        for (const list of cells.values()) { const mesh = new THREE.Mesh(mergeGeometries(list), mats[key]); mesh.castShadow = key !== 'glass'; mesh.receiveShadow = true; scene.add(mesh); }
        all.forEach(g => g.dispose());
      }
      bins.clear();
    },
  };
}
const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 12), cone = new THREE.ConeGeometry(1, 1, 12), ball = new THREE.IcosahedronGeometry(1, 2);

let bellT = null; /** 沉鐘：銅綠、鏽流與一圈浮雕 */
function bellTex() {
  if (bellT) return bellT; const r = mulberry(9), c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#c9a27c'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 420; i++) { const x = r() * 1024, y = r() * 512, q = r(), w = 6 + r() * 50; g.fillStyle = q < .45 ? `rgba(84,150,128,${.05 + r() * .13})` : `rgba(70,32,16,${.05 + r() * .13})`; g.beginPath(); g.ellipse(x, y, w, w * (.3 + r()), r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 300, l = 40 + r() * 170, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, r() > .4 ? 'rgba(90,160,136,.4)' : 'rgba(60,26,12,.4)'); k.addColorStop(1, 'rgba(60,26,12,0)'); g.fillStyle = k; g.fillRect(x, y, 2 + r() * 7, l); }
  g.strokeStyle = 'rgba(50,24,12,.75)'; g.lineWidth = 5; for (const y of [236, 300]) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); } g.lineWidth = 6; for (let i = 0; i < 16; i++) { const x = i * 64 + 32; g.beginPath(); g.arc(x, 268, 15, 0, 7); g.moveTo(x - 9, 268); g.lineTo(x + 9, 268); g.moveTo(x, 259); g.lineTo(x, 277); g.stroke(); }
  bellT = new THREE.CanvasTexture(c); bellT.colorSpace = THREE.SRGBColorSpace; bellT.wrapS = THREE.RepeatWrapping; bellT.anisotropy = 4; return bellT;
}

function signTexture([zh, en]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#d9c39a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#4a2a18'; g.lineWidth = 8; g.strokeRect(9, 9, 494, 110);
  g.fillStyle = '#3a2013'; g.textAlign = 'center'; g.font = '900 56px "Noto Serif TC","Songti TC",serif'; g.fillText(zh, 256, 68); g.font = '700 27px Rockwell,"Roboto Slab",Georgia,serif'; g.fillText(en, 256, 104);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildWorld(scene) {
  const B = batcher(), R = mulberry(3300), Q = mulberry(77), // Q 只給新增的細節用，不影響既有配置
     solids = [], movers = [], lamps = [], camP = new THREE.Vector3(), storm = { v: 0, target: 0 };
  const tex = (n, srgb) => { const t = new THREE.TextureLoader().load(new URL(`../floor-001/textures/pbr/${n}.webp`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pbr = (n, o = {}) => new THREE.MeshStandardMaterial({ map: tex(n + '_diff', true), normalMap: tex(n + '_nor'), roughnessMap: tex(n + '_rough'), vertexColors: true, ...o });
  // color 把第 1 層的深色貼圖換算成中性灰階，實際顏色交給頂點色
  const mats = {
    wood: weather(surface('planks', { bump: 2.6 }), { sand: .5, grime: .3 }), stone: weather(pbr('castle_stone', { roughness: 1, color: new THREE.Color(3.14, 4.08, 6.87) }), { sand: .72, grime: .5, foot: 2.2, warm: .62 }), plaster: weather(pbr('plaster', { roughness: 1, color: new THREE.Color(2.27, 3.02, 4.12) }), { sand: .55, grime: .3 }),
    iron: surface('rust', { metalness: .3, roughness: .74, bump: 1.6, gain: 1.4 }),
    plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), rock: strata(), bone: strata({ band: 0, bump: .5, rough: .72, freq: 2, tone: .55 }), plant: strata({ band: 0, bump: .25, rough: .8, freq: 4, tone: .4 }), cloth: clothMaterial(), ashlar: strata({ band: .3, bump: .6, freq: 1.6, tone: .8 }), ember: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glass: new THREE.MeshStandardMaterial({ color: 0x3c4a4e, roughness: .25, metalness: .4, emissive: 0xffa84a, emissiveIntensity: 0, vertexColors: true }),
  };
  const solidBox = (x, z, hx, hz) => solids.push({ x, z, hx, hz }), solidCircle = (x, z, r) => solids.push({ x, z, r });

  // ── 沙地 ──
  const ground = new THREE.PlaneGeometry(580, 580, 290, 290).rotateX(-Math.PI / 2), gp = ground.attributes.position, gc = new Float32Array(gp.count * 3);
  const rocks = [1, 4, 9].map(k => Object.assign(boulder(k, 5), { small: boulder(k, 2) })), cliff = [2, 6, 11].map(k => boulder(k, 13, .16)), WH = wheel();
  const cA = new THREE.Color(0xc98f52), cB = new THREE.Color(0xe9c48a), cT = new THREE.Color(0xa87b50), cR = new THREE.Color(0xb98a5f), cc = new THREE.Color();
  const tint = (c, x, z, h = height(x, z)) => { c.copy(cA).lerp(cB, clamp(.45 + h * .09)); if (inTown(x, z)) c.lerp(cT, .55 * (1 - smooth(4, 14, Math.abs(x)))); if (z < -60 && Math.abs(x) < 90) c.lerp(cR, .5); return c; };
  const heap = (x, z, rx, rz, h, yaw = 0) => B.add('sand', drift(x, z, rx, rz, h, yaw, height, tint), [0, 0, 0]);
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), h = height(x, z), r = Math.hypot(x, z);
    gp.setY(i, h - smooth(272, 288, r) * 60);
    tint(cc, x, z, h);
    cc.toArray(gc, i * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(gc, 3)); ground.computeVertexNormals();
  mats.sand = groundMaterial({ scale: .19, bump: .62, rough: .97, tint: .95 }); const sand = new THREE.Mesh(ground, mats.sand); sand.receiveShadow = true; scene.add(sand);
  const map = heightMap(ground, 290, 580, (x, z) => (inTown(x, z) && Math.abs(x) < 30 || Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 12 || Math.hypot(x - MINE.x, z - MINE.z) < 17 || Math.abs(x) < 5 ? 0 : 1));
  const tufts = createGrass(scene, map, { size: 64, count: { high: 5200, medium: 3400, low: 900 }, color: [0x6b4f26, 0xc6a359], dry: 0xd8bd7c, height: [.3, .85], range: [-20, 40], clump: [.56, .7], width: .026 });

  // ── 西部小鎮 ──
  const loader = [];
  for (const b of BUILDINGS) {
    const s = b.side, x = s * (13.5 + b.d / 2), fx = s * 13.5, P = 3, dark = new THREE.Color(b.color).multiplyScalar(.62).getHex(), trim = 0xe0d0ac;
    B.add('wood', box, [x, b.h * .42, b.z], { scale: [b.d, b.h * .84, b.w], color: b.color, uv: .35 });
    for (const k of [-1, 1]) B.add('wood', box, [x, b.h * .84 + .55, b.z + k * b.w * .25], { scale: [b.d + .5, .16, b.w * .54], rot: [k * .26, 0, 0], color: 0x5c4a3c, uv: .35 });
    // 假立面：比屋頂高一截的門面，是西部街屋的招牌輪廓
    B.add('wood', box, [fx, b.h * .56, b.z], { scale: [.35, b.h * 1.12, b.w + .5], color: b.color, uv: .35 });
    B.add('wood', box, [fx - s * .1, b.h * 1.12 + .1, b.z], { scale: [.75, .28, b.w + 1], color: trim, uv: .5 });
    for (let i = 0; i < 3; i++) B.add('wood', box, [fx, b.h * 1.12 + .35 + i * .34, b.z], { scale: [.33, .36, b.w * (.52 - i * .14)], color: i === 2 ? trim : b.color, uv: .35 });
    // 門廊與木棧道
    B.add('wood', box, [fx - s * P / 2, .16, b.z], { scale: [P, .32, b.w + .5], color: 0x9b7a54, uv: .45 });
    B.add('wood', box, [fx - s * P / 2, 3.25, b.z], { scale: [P + .3, .14, b.w + .7], rot: [0, 0, s * .1], color: dark, uv: .45 });
    const posts = Math.round(b.w / 3.6);
    for (let i = 0; i <= posts; i++) {
      const pz = b.z - b.w / 2 + i * b.w / posts; if (Math.abs(pz - b.z) < 1) continue;
      B.add('wood', box, [fx - s * (P - .2), 1.65, pz], { scale: [.18, 2.9, .18], color: trim }); solidCircle(fx - s * (P - .2), pz, .16);
      B.add('wood', box, [fx - s * (P - .2), 2.85, pz], { scale: [.12, .12, 1], color: trim });
    }
    for (const k of [-1, 1]) B.add('wood', box, [fx - s * (P - .2), 1.02, b.z + k * (b.w / 4 + .55)], { scale: [.09, .1, b.w / 2 - 1.2], color: trim });
    // 門窗
    B.add('wood', box, [fx - s * .2, 1.5, b.z], { scale: [.12, 2.4, 1.5], color: 0x3a261a });
    for (const k of [-1, 1]) if (b.id === 'saloon') B.add('wood', box, [fx - s * .42, 1.45, b.z + k * .4], { scale: [.08, 1.15, .72], rot: [0, k * s * .35, 0], color: 0xc08a52 });
    const floors = b.h > 8 ? [1.9, 5.1] : [1.9];
    for (const y of floors) for (const k of [-1, 1]) for (const o of b.w > 12 ? [.24, .4] : [.32]) {
      B.add('wood', box, [fx - s * .2, y, b.z + k * b.w * o], { scale: [.1, 1.7, 1.35], color: trim });
      B.add('glass', box, [fx - s * .25, y, b.z + k * b.w * o], { scale: [.1, 1.4, 1.05] });
      B.add('wood', box, [fx - s * .31, y, b.z + k * b.w * o], { scale: [.06, .07, 1.05], color: trim });
      B.add('wood', box, [fx - s * .31, y, b.z + k * b.w * o], { scale: [.06, 1.4, .07], color: trim });
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(7.2, b.w * .62), Math.min(1.8, b.w * .155)), new THREE.MeshStandardMaterial({ map: signTexture(b.sign), roughness: .9 }));
    sign.position.set(fx - s * .24, b.h * .56 + (floors.length > 1 ? 2.55 : 1.5), b.z); sign.rotation.y = -s * Math.PI / 2; scene.add(sign);
    solidBox(x, b.z, b.d / 2 + .3, b.w / 2 + .3);
    { // 簷口托架、百葉窗、門板、角柱、煙囪、側窗
      for (let i = 0, n = Math.round(b.w / .9); i <= n; i++) B.add('wood', box, [fx - s * .3, b.h * 1.12 - .16, b.z - b.w / 2 + i * b.w / n], { scale: [.3, .26, .13], color: trim, uv: .5 });
      for (const k of [-1, 1]) { B.add('wood', box, [fx - s * .2, b.h * .56, b.z + k * (b.w / 2 + .16)], { scale: [.16, b.h * 1.12, .22], color: trim, uv: .4 }); B.add('wood', box, [x + s * b.d / 2, b.h * .42, b.z + k * b.w / 2], { scale: [.2, b.h * .84, .2], color: trim, uv: .4 }); }
      for (const y of [b.h * .84 + .06]) for (const k of [-1, 1]) B.add('wood', box, [x, y, b.z + k * (b.w / 2 + .12)], { scale: [b.d + .6, .2, .12], color: trim, uv: .4 });
      const shut = new THREE.Color(b.color).offsetHSL(.42, 0, -.05).lerp(new THREE.Color(0x4f4a3c), .62).getHex(); for (const y of floors) for (const k of [-1, 1]) for (const o of b.w > 12 ? [.24, .4] : [.32]) for (const e of [-1, 1]) if (Q() > .12) { const a = Q() > .8 ? .5 : .06; B.add('wood', box, [fx - s * (.26 + a * .4), y, b.z + k * b.w * o + e * .9], { scale: [.05, 1.62, .5], rot: [0, -e * s * a * -1, (Q() - .5) * .05], color: shut, uv: .8 }); for (let q = -3; q <= 3; q++) B.add('wood', box, [fx - s * (.3 + a * .4), y + q * .2, b.z + k * b.w * o + e * .9], { scale: [.04, .05, .4], rot: [0, e * s * a, 0], color: shut }); }
      if (b.id !== 'saloon') { for (const [y, h] of [[.95, .7], [1.95, .85]]) B.add('wood', box, [fx - s * .28, y, b.z], { scale: [.05, h, 1.05], color: 0x54382a, uv: .7 }); B.add('iron', ball, [fx - s * .34, 1.4, b.z + .52], { scale: [.05, .05, .05], color: 0xd0a860 }); }
      B.add('stone', box, [fx - s * (P + .25), .09, b.z], { scale: [.5, .18, 2.2], color: 0xc9a074, uv: .5 }); const cz = b.z + (Q() > .5 ? 1 : -1) * b.w * .3; B.add('iron', cyl, [x + s * b.d * .2, b.h * .84 + 1.4, cz], { scale: [.2, 2.6, .2], color: 0x8a6a58 }); B.add('iron', cone, [x + s * b.d * .2, b.h * .84 + 2.85, cz], { scale: [.36, .3, .36], color: 0x8a6a58 });
      for (const k of [-1, 1]) for (const o of [-.22, .22]) { const wx = x + b.d * o, wz = b.z + k * (b.w / 2 + .02); B.add('wood', box, [wx, 2, wz], { scale: [1.2, 1.5, .1], color: trim }); B.add('glass', box, [wx, 2, wz + k * .05], { scale: [.95, 1.25, .08] }); B.add('wood', box, [wx, 2, wz + k * .1], { scale: [.06, 1.25, .05], color: trim }); }
      if (floors.length > 1) { const by = 3.42; for (let i = 0, n = Math.round(b.w / .55); i <= n; i++) B.add('wood', box, [fx - s * (P - .1), by + .5, b.z - b.w / 2 + i * b.w / n], { scale: [.06, .9, .06], color: trim }); B.add('wood', box, [fx - s * (P - .1), by + .97, b.z], { scale: [.12, .09, b.w + .2], color: trim }); for (const k of [-1, 1]) B.add('wood', box, [fx - s * P / 2, by + .97, b.z + k * b.w / 2], { scale: [P, .09, .1], color: trim }); }
      // 簷下懸掛的招牌與風燈
      const hz = b.z - b.w * .3, hx = fx - s * 1.5; for (const k of [-1, 1]) B.add('iron', cyl, [hx + k * .45, 2.85, hz], { scale: [.015, .5, .015], color: 0x6a5a50 }); B.add('wood', box, [hx, 2.45, hz], { scale: [1.2, .42, .07], color: 0xc9b088, uv: .6 });
      for (const y of [2.78, 2.3]) B.add('iron', cyl, [fx - s * (P - .5), y, b.z + b.w * .28], { scale: [.15, .04, .15], color: 0x6a5a50 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; B.add('iron', cyl, [fx - s * (P - .5) + Math.cos(a) * .12, 2.53, b.z + b.w * .28 + Math.sin(a) * .12], { scale: [.012, .46, .012], color: 0x6a5a50 }); }
      heap(x + s * b.d / 2, b.z, 2.6, b.w * .62, .9 + Q() * .5); for (const k of [-1, 1]) heap(x + (Q() - .5) * 4, b.z + k * b.w / 2, b.d * .45, 1.5, .5);
    }
    const lx = fx - s * (P - .5), lz = b.z + b.w * .28;
     lamps.push([lx, 2.45, lz]);
    // 拴馬樁、木桶、木箱、飲水槽
    if (R() > .35) { for (const k of [-1, 1]) B.add('wood', cyl, [s * 9.4, .55, b.z + 2.6 + k * 1.2], { scale: [.08, 1.1, .08], color: 0x7a5a3c }); B.add('wood', cyl, [s * 9.4, .98, b.z + 2.6], { scale: [.06, 2.9, .06], rot: [Math.PI / 2, 0, 0], color: 0x7a5a3c }); solidBox(s * 9.4, b.z + 2.6, .2, 1.4); }
    for (let i = 0; i < 3; i++) { const bz = b.z - b.w / 2 + .9 + i * .85, r = .36; if (R() > .45) { B.add('wood', cyl, [fx - s * .75, .32 + .48, bz], { scale: [r, .96, r], color: 0x8a6238 }); for (const y of [.55, 1.05]) B.add('iron', cyl, [fx - s * .75, y, bz], { scale: [r + .02, .06, r + .02], color: 0xa06a48 }); } }
  }
  // 街上的東西：布篷、電報線、旗桿、馬車、乾井、乾草與飲水槽
  const awn = (x, z, w, s, y, c1, c2) => { const n = Math.round(w / .55); for (let i = 0; i < n; i++) { const zz = z - w / 2 + (i + .5) * w / n, col = i % 2 ? c1 : c2, top = [x, y, zz], a = .42; B.add('cloth', box, [x - s * .95, y - .38, zz], { scale: [2.05, .03, w / n], rot: [0, 0, s * a], color: col, free: () => .12 }); B.add('cloth', new THREE.PlaneGeometry(w / n, .34, 1, 3), [x - s * 1.9, y - .95, zz], { rot: [0, Math.PI / 2, 0], color: col, free: (X, Y) => Math.max(0, y - .8 - Y) }); } };
  awn(-10.5, 86, 9.6, -1, 3.3, 0xe6d9ba, 0xa8493a); awn(-10.5, 71, 8.6, -1, 3.2, 0xe9e0c8, 0x5f8a80); awn(10.5, 87, 12.6, 1, 3.3, 0xe6d3a8, 0x8a6a3a);
  const wire = (a, b, sag) => B.add('plain', sweep([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], .018, { rad: 3, seg: 10 }), [0, 0, 0], { color: 0x1c1512 });
  const PZ = [124, 107.5, 94.8, 79, 62.5, 44]; for (const [i, z] of PZ.entries()) { const x = 9.75; B.add('wood', cyl, [x, 3.9, z], { scale: [.13, 7.8, .13], rot: [0, 0, (Q() - .5) * .04], color: 0x7a5c42 }); for (const y of [7, 6.4]) { B.add('wood', box, [x, y, z], { scale: [2, .13, .13], color: 0x6a4c34 }); for (const k of [-.85, -.4, .4, .85]) B.add('plain', cyl, [x + k, y + .16, z], { scale: [.05, .14, .05], color: 0x86b8a8 }); } solidCircle(x, z, .2); heap(x, z, .8, .8, .22); if (i) for (const [k, y] of [[-.85, 7.2], [.85, 7.2], [-.4, 6.6], [.4, 6.6]]) wire([9.75 + k, y, PZ[i - 1]], [9.75 + k, y, z], .55 + Math.abs(k) * .2); }
  for (const z of [99, 79, 60]) { const L = [-13.2, 5.3, z], E = [13.2, 5.3, z + 1.4]; wire(L, E, 1.1); for (let i = 1; i < 12; i++) { const t = i / 12, x = L[0] + (E[0] - L[0]) * t, y = 5.3 - 4 * 1.1 * t * (1 - t), zz = z + 1.4 * t; if (i % 3 === 0) { B.add('iron', cyl, [x, y - .12, zz], { scale: [.09, .05, .09], color: 0x6a5a50 }); lamps.push([x, y - .25, zz]); } else B.add('cloth', new THREE.CylinderGeometry(.0, .23, .42, 3, 2).scale(1, -1, .06), [x, y - .24, zz], { color: [0xb5483a, 0xe0c070, 0x5f8a80, 0xe6d9ba][i % 4], free: (X, Y) => clamp((y - Y) * 1.6) }); } }
  { // 警長所前的旗桿：瑪倫說話前會先看旗子的方向
    const x = 8.6, z = 111; B.add('wood', cyl, [x, 5, z], { scale: [.09, 10, .09], color: 0xb09a7a }); B.add('iron', ball, [x, 10.05, z], { scale: [.16, .16, .16], color: 0xd0a860 }); solidCircle(x, z, .2); for (let i = 0; i < 6; i++) { const a = i * 1.047; B.add('stone', rocks[i % 3], [x + Math.cos(a) * .4, .1, z + Math.sin(a) * .4], { scale: [.24, .18, .24], color: 0xc9a074 }); }
    const fg = new THREE.PlaneGeometry(2.6, 1.5, 26, 10).translate(1.35, 0, 0), fc = document.createElement('canvas'); fc.width = 256; fc.height = 148; const g = fc.getContext('2d'); g.fillStyle = '#8f3a2c'; g.fillRect(0, 0, 256, 148); g.fillStyle = '#d9b878'; g.fillRect(0, 98, 256, 50); g.fillStyle = '#e9d6a6'; g.beginPath(); g.moveTo(128, 26); g.bezierCurveTo(158, 30, 156, 66, 170, 86); g.lineTo(86, 86); g.bezierCurveTo(100, 66, 98, 30, 128, 26); g.fill(); g.fillRect(80, 88, 96, 8); g.beginPath(); g.arc(128, 104, 8, 0, 7); g.fill(); g.globalAlpha = .18; for (let i = 0; i < 260; i++) { g.fillStyle = Q() > .5 ? '#000' : '#fff'; g.fillRect(Q() * 256, Q() * 148, 1 + Q() * 9, 1); }
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: .95 })), rest = fg.attributes.position.array.slice(); fm.position.set(x, 9, z); fm.castShadow = true; scene.add(fm); let ph = 0;
    movers.push((dt, t) => { if (Math.hypot(camP.x - x, camP.z - z) > 110) return; ph += dt * (5 + storm.v * 9); const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const u = rest[i * 3] / 2.6, y = rest[i * 3 + 1]; p.setXYZ(i, rest[i * 3] * (.95 - u * .04), y - u * u * .22 * (1 - storm.v) + Math.sin(u * 5 - ph * .8) * .05 * u, Math.sin(u * 8 - ph + y * .9) * .2 * u); } p.needsUpdate = true; fg.computeVertexNormals(); fm.rotation.y = -.35 + Math.sin(t * .23) * .25; });
  }
  const cart = (x, z, yaw, cover, tip = 0) => { const M = new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), A = (k, g, p, o = {}) => B.add(k, g, p, { ...o, parent: M });
    A('wood', box, [0, .95, 0], { scale: [1.5, .12, 3.4], color: 0x8a6440, uv: .6 }); for (const k of [-1, 1]) { A('wood', box, [k * .8, 1.3, 0], { scale: [.08, .6, 3.5], rot: [0, 0, -k * .16], color: 0x7a5638, uv: .6 }); A('wood', box, [0, 1.28, k * 1.72], { scale: [1.6, .55, .08], color: 0x7a5638, uv: .6 }); for (const e of [-1, 1]) { const r = e > 0 ? .72 : .58; A('wood', WH, [k * .98, r, e * 1.15], { scale: [.7, r, r], color: 0x6a4a30, rot: [Q() * 3, 0, 0] }); } } for (const e of [-1, 1]) A('iron', cyl, [0, e > 0 ? .72 : .58, e * 1.15], { scale: [.06, 1.9, .06], rot: [0, 0, Math.PI / 2], color: 0x7a5a48 }); A('wood', box, [0, .7, -2.7], { scale: [.1, .1, 2.2], rot: [.14, 0, 0], color: 0x6a4a30 });
    if (cover) { const h = new THREE.CylinderGeometry(1, 1, 1, 16, 6, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2); A('cloth', h, [0, 1.62, 0], { scale: [.95, 1.25, 3.5], color: 0xe6dcc2, free: () => .06 }); for (let i = 0; i < 4; i++) A('wood', new THREE.TorusGeometry(.98, .03, 5, 14, Math.PI), [0, 1.62, -1.7 + i * 1.13], { scale: [.99, 1.28, 1], color: 0x7a5638 }); } else { for (let i = 0; i < 4; i++) A('wood', cyl, [(i % 2 - .5) * .7, 1.45, (i >> 1) * .85 - .9], { scale: [.32, .8, .32], color: 0x8a6238 }); A('cloth', rocks[0], [.1, 1.35, 1.1], { scale: [.55, .35, .45], color: 0xc9b088 }); }
    solidCircle(x, z, 1.7); heap(x, z, 2.2, 2.2, .16); };
  cart(-7.6, 113.5, .5, true); cart(7.4, 64, -.25, false); cart(-46, 40, 1.2, true, .22); cart(24, -46, 2.2, false, -.2);
  { const x = -4.4, z = 94; for (let l = 0; l < 4; l++) for (let i = 0; i < 12; i++) { const a = (i + l * .5) / 12 * 6.283; B.add('stone', box, [x + Math.cos(a) * 1.05, .14 + l * .24, z + Math.sin(a) * 1.05], { scale: [.32, .23, .53], rot: [0, -a, (Q() - .5) * .06], color: [0xd0a878, 0xc0966a, 0xdab58a][Math.floor(Q() * 3)], uv: .7 }); } // 乾井
    B.add('plain', cyl, [x, .5, z], { scale: [.92, .1, .92], color: 0x0c0806 }); for (const k of [-1, 1]) { B.add('wood', box, [x + k * 1.05, 1.6, z], { scale: [.14, 2.6, .14], color: 0x7a5a3c }); B.add('wood', box, [x, 3.05, z + k * .42], { scale: [2.9, .08, 1.05], rot: [k * .6, 0, 0], color: 0x6a4a35 }); } B.add('wood', cyl, [x, 2.2, z], { scale: [.1, 2.3, .1], rot: [0, 0, Math.PI / 2], color: 0x8a6a48 }); B.add('cloth', cyl, [x, 1.75, z], { scale: [.018, .9, .018], color: 0xa58a5a }); B.add('wood', cyl, [x, 1.2, z], { scale: [.17, .28, .17], color: 0x8a6238 }); solidCircle(x, z, 1.35); heap(x + .6, z - .5, 2, 1.8, .22); }
  for (const [x, z, y, r] of [[9.2, 58, .42, .1], [9.1, 56.9, .42, .5], [9.3, 57.6, 1.2, .2], [8.4, 57.5, .42, 1.2], [22, 47, .42, .4], [23.4, 47.3, .42, -.3]]) { B.add('hay', box, [x, y, z], { scale: [1.15, .75, .8], rot: [0, r, 0], color: 0xd2ac58, uv: .9 }); for (const k of [-.3, .3]) B.add('wood', box, [x + Math.cos(r) * k, y, z - Math.sin(r) * k], { scale: [.03, .78, .83], rot: [0, r, 0], color: 0x7a5a30 }); } solidCircle(9, 57.4, 1.2);
  for (const [x, z] of [[8.7, 52.4], [-9, 109.6]]) { B.add('wood', box, [x, .4, z], { scale: [.7, .6, 2.4], color: 0x7a5a3c, uv: .6 }); B.add('plain', box, [x, .7, z], { scale: [.56, .05, 2.2], color: 0x47605e }); for (const k of [-1, 1]) B.add('iron', box, [x, .4, z + k * .8], { scale: [.74, .62, .06], color: 0xa06a48 }); solidBox(x, z, .4, 1.25); }
  { // 警長所的懸賞單
    const poster = (t, e, n) => { const c = document.createElement('canvas'); c.width = 128; c.height = 176; const g = c.getContext('2d'); g.fillStyle = '#e0c890'; g.fillRect(0, 0, 128, 176); g.fillStyle = '#3a2013'; g.textAlign = 'center'; g.font = '900 25px "Noto Serif TC",serif'; g.fillText(t, 64, 30); g.fillStyle = '#6a3a20'; g.beginPath(); if (n) { for (let i = 0; i < 7; i++) g.arc(28 + i * 12, 84 + Math.sin(i) * 12, 10 - i * .6, 0, 7); } else { g.ellipse(64, 84, 14, 26, .5, 0, 7); g.ellipse(50, 66, 26, 8, -.5, 0, 7); g.ellipse(82, 68, 26, 8, .8, 0, 7); } g.fill(); g.fillStyle = '#3a2013'; g.font = '700 15px "Noto Serif TC",serif'; g.fillText(e, 64, 140); g.fillRect(24, 152, 80, 3); g.fillRect(36, 160, 56, 2); g.globalAlpha = .1; for (let i = 0; i < 60; i++) g.fillRect(Q() * 128, Q() * 176, 2 + Q() * 8, 2); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; };
    for (const [z, a, b, n, r] of [[101.35, '懸賞', '鏽翅巨蜂', 0, .05], [104.65, '懸賞', '沙棘巨蜈', 1, -.06]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .85), new THREE.MeshStandardMaterial({ map: poster(a, b, n), roughness: 1 })); m.position.set(13.27, 1.75, z); m.rotation.set(0, -Math.PI / 2, r, 'YXZ'); scene.add(m); } }
  // 轉移門：砂岩雙柱與鏽鐵環
  const gate = new THREE.Group(); gate.position.set(0, 0, 126); scene.add(gate);
  for (let i = 0; i < 3; i++) B.add('stone', cyl, [0, .12 + i * .16, 126], { scale: [5 - i * .7, .2, 5 - i * .7], color: 0xe0b682, uv: .3 });
  for (const k of [-1, 1]) { B.add('stone', box, [k * 2.9, 3.1, 126], { scale: [1.1, 6.2, 1.1], color: 0xe0b682, uv: .3 }); B.add('stone', box, [k * 2.9, 6.4, 126], { scale: [1.5, .5, 1.5], color: 0xc99a68 }); solidCircle(k * 2.9, 126, .9); }
  B.add('stone', box, [0, 7, 126], { scale: [8, .8, 1.3], color: 0xd8ac78, uv: .3 }); B.add('iron', new THREE.TorusGeometry(2.1, .14, 10, 48), [0, 3.4, 126], { color: 0xc07a50 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.add('iron', ball, [Math.cos(a) * 2.12, 3.4 + Math.sin(a) * 2.12, 126.12], { scale: [.08, .08, .08], color: 0xd09060 }); } for (const k of [-1, 1]) { for (let y = 1; y < 6; y += 1.02) B.add('stone', box, [k * 2.9, y, 126], { scale: [1.22, .1, 1.22], color: 0xc99a68 }); B.add('iron', cyl, [k * 2.2, 3.4, 126], { scale: [.09, .9, .09], rot: [0, 0, Math.PI / 2], color: 0xc07a50 }); B.add('iron', cyl, [k * 4.4, 1.05, 124.4], { scale: [.1, 1.5, .1], color: 0x7a5a48 }); B.add('iron', new THREE.CylinderGeometry(1, .55, 1, 10), [k * 4.4, 1.95, 124.4], { scale: [.42, .4, .42], color: 0x8a5a40 }); B.add('ember', rocks[1], [k * 4.4, 2.12, 124.4], { scale: [.32, .16, .32], color: 0xff9a40 }); lamps.push([k * 4.4, 2.6, 124.4]); solidCircle(k * 4.4, 124.4, .4); heap(k * 3.6, 127.2, 3.4, 2.2, .7); } for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * .9; B.add('stone', box, [Math.sin(a) * 4.6, 7.55 + Math.cos(a) * .5, 126], { scale: [.86, .62, 1.5], rot: [0, 0, -a * .4], color: i === 4 ? 0xecd0a0 : 0xd8ac78, uv: .5 }); }
  const portal = portalMesh(2.05); portal.position.y = 3.4; gate.add(portal); movers.push((dt, t) => portal.userData.tick(t));
  // 教堂在轉移門後方
  B.add('plaster', box, [0, 3.6, 150], { scale: [9, 7.2, 14], color: 0xe6d8bc, uv: .3 }); for (const k of [-1, 1]) B.add('wood', box, [k * 2.55, 8.35, 150], { scale: [6.2, .22, 15], rot: [0, 0, -k * .52], color: 0x5c4436 });
  B.add('plaster', box, [0, 7, 142.2], { scale: [3.8, 14, 3.4], color: 0xe6d8bc, uv: .3 }); B.add('wood', new THREE.ConeGeometry(1, 1, 4), [0, 16, 142.2], { scale: [3, 4.2, 3], rot: [0, Math.PI / 4, 0], color: 0x5c4436 });
  B.add('wood', box, [0, 1.6, 140.45], { scale: [1.8, 3.2, .16], color: 0x4a2f1f }); B.add('glass', new THREE.CylinderGeometry(1, 1, 1, 20), [0, 5.8, 140.45], { scale: [.9, .12, .9], rot: [Math.PI / 2, 0, 0] });
  B.add('wood', box, [0, 11.2, 140.45], { scale: [1.7, 2.2, .1], color: 0x2a1c14 }); solidBox(0, 149, 4.8, 8.7);
  for (const k of [-1, 1]) { for (const z of [146, 150, 154]) { B.add('wood', box, [k * 4.52, 3.6, z], { scale: [.1, 2.9, 1.3], color: 0x5c4436 }); B.add('glass', box, [k * 4.58, 3.6, z], { scale: [.08, 2.6, 1] }); B.add('wood', box, [k * 4.62, 3.6, z], { scale: [.06, 2.6, .07], color: 0x5c4436 }); } B.add('wood', box, [k * 1.95, 7, 140.35], { scale: [.22, 14, .22], color: 0x6a4e3c }); heap(k * 4.6, 149, 1.8, 7, .9); heap(k * 2.6, 140.3, 2, 1.4, .5); } for (const y of [4.3, 9.6, 13.4]) B.add('wood', box, [0, y, 142.2], { scale: [4.1, .22, 3.7], color: 0x6a4e3c });
  B.add('iron', new THREE.LatheGeometry(BELL, 18), [0, 10.35, 140.2], { scale: [.52, .6, .52], color: 0xd0a070 }); for (let i = 0; i < 3; i++) B.add('stone', box, [0, .1 + i * .15, 139.4 + i * .35], { scale: [3 - i * .3, .18, 1.2], color: 0xcaa67c, uv: .4 });
  // 水塔
  const wt = [31, 118];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { B.add('wood', box, [wt[0] + a * 1.7, 4, wt[1] + b * 1.7], { scale: [.3, 8, .3], rot: [b * .05, 0, -a * .05], color: 0x7a5a3c }); solidCircle(wt[0] + a * 1.8, wt[1] + b * 1.8, .3); }
  for (const y of [2.4, 5.2]) for (const k of [-1, 1]) { B.add('wood', box, [wt[0], y, wt[1] + k * 1.75], { scale: [4.2, .16, .12], rot: [0, 0, k * .5], color: 0x7a5a3c }); B.add('wood', box, [wt[0] + k * 1.75, y, wt[1]], { scale: [.12, .16, 4.2], rot: [k * .5, 0, 0], color: 0x7a5a3c }); }
  B.add('wood', cyl, [wt[0], 8.1, wt[1]], { scale: [2.9, .25, 2.9], color: 0x6b4d34 }); B.add('wood', new THREE.CylinderGeometry(1, 1, 1, 24), [wt[0], 10.1, wt[1]], { scale: [2.5, 3.8, 2.5], color: 0x9a7048, uv: .5 });
  for (const y of [8.8, 10.1, 11.4]) B.add('iron', new THREE.CylinderGeometry(1, 1, 1, 24), [wt[0], y, wt[1]], { scale: [2.55, .1, 2.55], color: 0xc07a50 }); B.add('wood', new THREE.ConeGeometry(1, 1, 24), [wt[0], 12.8, wt[1]], { scale: [2.9, 1.7, 2.9], color: 0x5c4436 });
  for (let i = 0; i < 20; i++) B.add('wood', box, [wt[0], 1 + i * .55, wt[1] - 2.62], { scale: [.6, .05, .06], color: 0x8a6a48 }); for (const k of [-1, 1]) B.add('wood', box, [wt[0] + k * .32, 6, wt[1] - 2.62], { scale: [.07, 11, .07], color: 0x7a5a3c }); B.add('iron', cyl, [wt[0] + 1.2, 5.2, wt[1] - 1.2], { scale: [.12, 6, .12], color: 0xa86a48 }); B.add('iron', new THREE.TorusGeometry(.4, .11, 8, 14, Math.PI / 2), [wt[0] + 1.6, 2.2, wt[1] - 1.2], { rot: [0, 0, Math.PI], color: 0xa86a48 }); { const r = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; B.add('wood', box, [wt[0] + Math.sin(a) * 2.53, 10.1, wt[1] + Math.cos(a) * 2.53], { scale: [.5, 3.7, .07], rot: [0, a, 0], color: i % 3 ? 0x9a7048 : 0x8a6240, uv: .5 }); } } for (const q of [[-1, -1], [1, 1], [1, -1]]) heap(wt[0] + q[0] * 1.8, wt[1] + q[1] * 1.8, 1.2, 1.2, .3);
  // 風車
  const wm = [-33, 117];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.add('wood', box, [wm[0] + a * .85, 6, wm[1] + b * .85], { scale: [.2, 12.2, .2], rot: [-b * .09, 0, a * .09], color: 0x8a6a48 });
  for (const y of [3, 6, 9]) for (const k of [-1, 1]) B.add('wood', box, [wm[0], y, wm[1] + k * (1.4 - y * .09)], { scale: [2.6 - y * .15, .1, .1], rot: [0, 0, k * .4], color: 0x8a6a48 });
  solidBox(wm[0], wm[1], 1.4, 1.4);
  const rotor = new THREE.Group(); rotor.position.set(wm[0], 12.3, wm[1] - .9); const vane = new THREE.BoxGeometry(.42, 2.1, .04), vm = new THREE.MeshStandardMaterial({ color: 0xb8a48a, roughness: .7, metalness: .4 });
  for (let i = 0; i < 14; i++) { const v = new THREE.Mesh(vane, vm), a = i / 14 * Math.PI * 2; v.position.set(Math.sin(a) * 1.55, Math.cos(a) * 1.55, 0); v.rotation.set(0, .5, -a, 'ZYX'); v.castShadow = true; rotor.add(v); }
  scene.add(rotor); movers.push((dt, t) => { rotor.rotation.z += dt * (1.5 + Math.sin(t * .3)); });

  // ── 礦坑與礦車軌道 ──
  {
    const { x, z } = MINE;
    for (let i = 0; i < 9; i++) { const a = -2.5 + i * .42, r = 21 + R() * 5, s = 9 + R() * 7; B.add('rock', cliff[i % 3], [x - 6 + Math.cos(a + Math.PI) * r * .8, 3, z + Math.sin(a) * r], { scale: [s, s * (1 + R() * .7), s], rot: [R() * .16, R() * 6, R() * .16], color: [0xb4683c, 0xc47c4a, 0xa65c36][i % 3] }); solidCircle(x - 6 - Math.cos(a) * r * .8, z + Math.sin(a) * r, s * .85); }
    for (let i = 0; i < 4; i++) { const px = x - 4 - i * 2.4; for (const k of [-1, 1]) B.add('wood', box, [px, 2, z + k * 2.1], { scale: [.45, 4, .45], color: 0x7a5636 }); B.add('wood', box, [px, 4.1, z], { scale: [.5, .5, 5.2], color: 0x7a5636 }); }
    for (let i = 0; i < 4; i++) { const px = x - 4 - i * 2.4; for (const k of [-1, 1]) { B.add('wood', box, [px, 3.5, z + k * 1.6], { scale: [.22, 1.5, .22], rot: [k * .8, 0, 0], color: 0x6a4a30 }); B.add('stone', box, [px, .12, z + k * 2.1], { scale: [.8, .3, .8], color: 0x9a6a48 }); } for (let q = 0; q < 6; q++) B.add('wood', box, [px - 1.2, 4.42, z - 2.3 + q * .92], { scale: [2.6, .1, .7], rot: [0, (Q() - .5) * .07, 0], color: 0x6a4a35 }); if (i % 2 === 0) { B.add('iron', cyl, [px, 3.5, z + 1.2], { scale: [.1, .28, .1], color: 0x6a5a50 }); lamps.push([px, 3.4, z + 1.2]); } }
    // 銅礦脈、碎石堆、絞盤吊臂、鎬與爐火
    for (let i = 0; i < 46; i++) { const a = -2.3 + Q() * 3.2, r = 12.5 + Q() * 2.4, px = x - 6 - Math.cos(a) * r * .8, pz = z + Math.sin(a) * r, s = .12 + Q() * .26; if (Math.abs(pz - z) < 3.4) continue; B.add('iron', new THREE.OctahedronGeometry(1), [px, height(px, pz) + .1 + Q() * .5, pz], { scale: [s, s * 1.7, s], rot: [Q(), Q() * 6, Q()], color: [0x5fa08c, 0xd98a50, 0x7fb8a0][i % 3] }); }
    for (const [hx, hz, n] of [[x + 4, z - 8, 26], [x + 17, z + 13, 18]]) { for (let i = 0; i < n; i++) { const a = Q() * 6.283, d = Math.sqrt(Q()) * 2.2, s = .25 + Q() * .4; B.add('rock', rocks[i % 3], [hx + Math.cos(a) * d, height(hx, hz) + (2.2 - d) * .42, hz + Math.sin(a) * d], { scale: [s, s * .8, s], rot: [Q() * 3, Q() * 6, 0], color: [0x9a6242, 0xb87850, 0x86624c][i % 3] }); } solidCircle(hx, hz, 1.7); }
    { const cx = x + 3, cz = z + 9; B.add('wood', box, [cx, 3, cz], { scale: [.3, 6, .3], color: 0x7a5636 }); B.add('wood', box, [cx + 1.7, 5.4, cz], { scale: [4.6, .24, .24], rot: [0, 0, .16], color: 0x7a5636 }); B.add('wood', box, [cx + .9, 4.3, cz], { scale: [2.4, .16, .16], rot: [0, 0, .9], color: 0x6a4a30 }); B.add('iron', cyl, [cx, 1.3, cz + .35], { scale: [.3, .7, .3], rot: [Math.PI / 2, 0, 0], color: 0xa06a48 }); B.add('iron', cyl, [cx + 3.7, 3.9, cz], { scale: [.03, 3.6, .03], color: 0x5a4a40 }); B.add('wood', cyl, [cx + 3.7, 1.7, cz], { scale: [.45, .8, .45], color: 0x7a5636 }); B.add('rock', rocks[2], [cx + 3.7, 2.1, cz], { scale: [.38, .24, .38], color: 0x86624c }); solidCircle(cx, cz, .4); }
    for (const [px, pz, r] of [[x + 9.4, z + 10.5, .3], [x + 9.7, z + 10.6, -.2], [x - 2.6, z - 2.6, .4]]) { const y = height(px, pz); B.add('wood', cyl, [px, y + .6, pz], { scale: [.035, 1.25, .035], rot: [r, 0, r], color: 0x8a6a48 }); B.add('iron', new THREE.TorusGeometry(.5, .04, 5, 10, 1.3), [px - Math.sin(r) * .6, y + .72, pz + Math.sin(r) * .6], { rot: [0, r * 4, .92], color: 0x9a8a80 }); }
    B.add('ember', rocks[0], [x + 11, 1.12, z + 8], { scale: [.95, .13, .55], color: 0xff7a28 }); lamps.push([x + 11, 1.7, z + 8]); B.add('stone', box, [x + 11, 1.6, z + 8.95], { scale: [2.4, 1.1, .35], color: 0x8a5c40, uv: .4 }); B.add('stone', new THREE.CylinderGeometry(.5, 1, 1, 4), [x + 11, 2.9, z + 8.7], { scale: [1.1, 1.7, .8], rot: [0, .785, 0], color: 0x7a5038, uv: .4 }); for (const y of [.35, .75]) B.add('iron', box, [x + 11, y, z + 7.18], { scale: [2.3, .08, .06], color: 0x8a6a58 });
    B.add('iron', cone, [x + 14.2, .98, z + 7.2], { scale: [.2, .7, .16], rot: [0, 0, -Math.PI / 2], color: 0x9a8a80 }); B.add('iron', box, [x + 13.4, .75, z + 7.2], { scale: [.6, .3, .3], color: 0x7a6a62 });
    B.add('plain', box, [x - 13, 2.2, z], { scale: [.4, 4.4, 4.4], color: 0x120c08 }); solidBox(x - 14, z, 1.5, 4);
    B.add('stone', box, [x + 11, .55, z + 8], { scale: [2.4, 1.1, 1.6], color: 0x9a6a48 }); B.add('iron', box, [x + 13.4, .95, z + 7.2], { scale: [1.1, .28, .45], color: 0x9a8a80 }); B.add('wood', cyl, [x + 13.4, .4, z + 7.2], { scale: [.42, .8, .42], color: 0x6a4a30 }); solidCircle(x + 12, z + 8, 1.6);
    B.add('wood', box, [x + 12, 3.7, z + 8.5], { scale: [6.5, .16, 5], rot: [.12, 0, 0], color: 0x6a4a35 }); for (const a of [-1, 1]) for (const b of [-1, 1]) { B.add('wood', box, [x + 12 + a * 3, 1.8, z + 8.5 + b * 2.2], { scale: [.2, 3.7, .2], color: 0x7a5636 }); solidCircle(x + 12 + a * 3, z + 8.5 + b * 2.2, .2); }
    const A = new THREE.Vector2(x - 10, z), E = new THREE.Vector2(-34, 56), dir = E.clone().sub(A), L = dir.length(), yaw = Math.atan2(dir.x, dir.y); dir.normalize();
    for (let d = 0; d < L; d += 1.15) { const px = A.x + dir.x * d, pz = A.y + dir.y * d, y = height(px, pz); B.add('wood', box, [px, y + .04, pz], { scale: [2, .14, .3], rot: [0, yaw, 0], color: 0x6a4c34 });
      const y2 = height(px + dir.x * 1.15, pz + dir.y * 1.15); for (const k of [-1, 1]) B.add('iron', box, [px + dir.y * k * .62 + dir.x * .57, (y + y2) / 2 + .17, pz - dir.x * k * .62 + dir.y * .57], { scale: [.08, .13, 1.2], rot: [-Math.atan2(y2 - y, 1.15), yaw, 0, 'YXZ'], color: 0xb87650 }); }
    for (const d of [24, 27.2, 78]) { const px = A.x + dir.x * d, pz = A.y + dir.y * d, y = height(px, pz); { const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(px, y, pz), o = { parent: M }; for (const k of [-1, 1]) { B.add('iron', box, [k * .68, 1.05, 0], { ...o, scale: [.08, .95, 2.3], rot: [0, 0, -k * .16], color: 0xa8623e }); B.add('iron', box, [0, 1.05, k * 1.13], { ...o, scale: [1.35, .95, .08], rot: [k * .1, 0, 0], color: 0xa8623e }); for (const e of [-.7, .7]) { B.add('iron', cyl, [k * .62, .36, e], { ...o, scale: [.27, .1, .27], rot: [0, 0, Math.PI / 2], color: 0x7a5a48 }); B.add('iron', box, [k * .77, 1.05, e], { ...o, scale: [.06, .98, .1], rot: [0, 0, -k * .16], color: 0x7a4a34 }); } B.add('iron', box, [k * .78, 1.52, 0], { ...o, scale: [.12, .09, 2.45], color: 0x7a4a34 }); } B.add('iron', box, [0, .6, 0], { ...o, scale: [1.2, .12, 2.2], color: 0x7a4a34 }); for (let q = 0; q < 12; q++) { const s = .24 + Q() * .16; B.add('rock', rocks[q % 3], [(Q() - .5) * .85, 1.42 + Q() * .22, (Q() - .5) * 1.7], { ...o, scale: [s, s, s], rot: [Q() * 3, Q() * 3, 0], color: q % 4 ? 0x7d6655 : 0x5fa08c }); } } solidCircle(px, pz, 1.3); }
  }

  // ── 沉沙廢都：半埋的砂岩樓塔、拱廊與鏽蝕鋼骨 ──
  const SAND = [0xd9a468, 0xc98f58, 0xe2b57c, 0xb97f50];
  const pick = a => a[Math.floor(R() * a.length)], pick2 = a => a[Math.floor(Q() * a.length)];
  function tower(x, z, w, h, tilt) {
    const y = height(x, z) - 1.5, col = pick(SAND), M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0], 0, tilt[1])), new THREE.Vector3(1, 1, 1));
    const add = (p, s, c = col, k = 'stone', r) => B.add(k, box, p, { scale: s, color: c, uv: .16, parent: M, rot: r });
    const levels = Math.ceil(h / 4.2);
    for (let l = 0; l < levels; l++) {
      const ww = w * (1 - l * .035), yy = l * 4.2; add([0, yy + 2.1, 0], [ww, 4.2, ww]); add([0, yy + 4.15, 0], [ww + .55, .38, ww + .55], pick(SAND));
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = -1; i <= 1; i++) if (R() > .14) {
        const o = i * ww * .29, W2 = ww * .15, at = (e, y, u, dy, a, b, c, col2, k, r) => add([dx * (ww / 2 + e) + dz * (o + u), yy + y + dy, dz * (ww / 2 + e) + dx * (o + u)], [dx ? a : c, b, dz ? a : c], col2, k, r); at(0, 2.2, 0, 0, .16, 2.1, W2, 0x1e130c, 'plain');
        const tone = pick2(SAND); for (const e of [-1, 1]) at(.1, 2.2, e * (W2 / 2 + .11), 0, .34, 2.2, .24, tone); at(.12, 2.2, 0, 1.2, .42, .34, W2 + .75, pick2(SAND)); at(.16, 2.2, 0, -1.16, .5, .2, W2 + .6, tone);
        const q = Q(); if (q < .2) for (let j = 0; j < 3; j++) at(.12, 2.2, 0, -.7 + j * .62, .06, .17, W2 + .3, 0x6a4c34, 'wood', dx ? [(Q() - .5) * .5, 0, 0] : [0, 0, (Q() - .5) * .5]); else if (q < .29) { const y0 = y + yy + 3.2, cx = x + dx * (ww / 2 + .34) + dz * o, cz = z + dz * (ww / 2 + .34) + dx * o; B.add('cloth', new THREE.PlaneGeometry(W2 + .3, 2.4, 4, 6), [cx, y0 - 1.2, cz], { rot: [0, dx ? Math.PI / 2 : 0, 0], color: [0x9a4a38, 0xc9ae7c, 0x5f7a70][Math.floor(Q() * 3)], free: (X, Y) => clamp((y0 - Y) / 2.4) }); } else if (q < .36 && l) { at(.6, .95, 0, 0, 1.1, .16, W2 + 1, tone); for (let j = -2; j <= 2; j++) at(1.08, .95, j * (W2 + .8) / 4, .4, .07, .72, .07, 0xb5623a, 'iron'); at(1.08, .95, 0, .78, .1, .09, W2 + 1, 0xb5623a, 'iron'); } }
      // 牆角的隅石、剝落露出的磚面
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (let j = 0; j < 5; j++) if (Q() > .18) add([a * (ww / 2 + .02), yy + .5 + j * .74, b * (ww / 2 + .02)], [j % 2 ? 1 : .62, .5, j % 2 ? .62 : 1], pick2(SAND));
    }
    if (Q() > .35) { const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Q() * 4)], hw = w / 2; for (let j = 0; j < 9; j++) { const a = j / 8 * Math.PI, u = Math.cos(a) * 1.35, v = 2.6 + Math.sin(a) * 1.35; add([dx * (hw + .16) + dz * u, v, dz * (hw + .16) + dx * u], [dx ? .5 : .55, .42, dz ? .5 : .55], pick2(SAND), 'stone', dx ? [-(a - Math.PI / 2), 0, 0] : [0, 0, a - Math.PI / 2]); } add([dx * (hw + .04), 1.9, dz * (hw + .04)], [dx ? .2 : 2.2, 3.2, dz ? .2 : 2.2], 0x1e130c, 'plain'); }
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + Q() * .8, d = w * .5 + .3; heap(x + Math.cos(a) * d, z + Math.sin(a) * d, w * (.4 + Q() * .3), w * (.35 + Q() * .2), .8 + Q() * 1.3, Q() * 3); }
    const top = levels * 4.2, W = w * (1 - levels * .035); // 崩塌的頂部
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, hh = .6 + R() * 4.2; add([Math.cos(a) * W * .42, top + hh / 2, Math.sin(a) * W * .42], [W * .26, hh, W * .26]); }
    if (R() > .3) for (let i = 0; i < 4; i++) add([(R() - .5) * W * .7, top + 2.2, (R() - .5) * W * .7], [.22, 5 + R() * 5, .22], 0xb5623a, 'iron', [(R() - .5) * .5, 0, (R() - .5) * .5]);
    solidBox(x, z, w / 2 + .5, w / 2 + .5);
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, d = w * (.65 + R() * .5), s = .5 + R() * 1.3, rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d; B.add('stone', box, [rx, height(rx, rz) + s * .2, rz], { scale: [s * 1.5, s, s], rot: [R(), R() * 6, R()], color: pick(SAND), uv: .2 }); }
  }
  for (let gz = -72; gz >= -158; gz -= 21) for (const gx of [-78, -58, -36, -17, 17, 36, 58, 78]) {
    const x = gx + (R() - .5) * 6, z = gz + (R() - .5) * 7, w = 7 + R() * 5;
    if (R() < .22 || BELLS.some(b => Math.hypot(b.x - x, b.z - z) < w * .7 + 6)) continue;
    tower(x, z, w, 6 + R() * 16 + (Math.abs(gx) > 50 ? 8 : 0), [(R() - .5) * .16, (R() - .5) * .16]);
  }
  function column(x, z, h, broken) { const y = height(x, z); B.add('ashlar', sweep([[0, 0, 0], [0, h * .5, 0], [0, h, 0]], t => .6 - t * .06, { ribs: 14, seg: 6 }), [x, y - .4, z], { color: 0xe6c290 }); for (const q of [.5, .72]) B.add('ashlar', cyl, [x, y + q, z], { scale: [.86 - (q - .5) * .6, .2, .86 - (q - .5) * .6], color: 0xd8a86e, uv: .4 });
    if (!broken) { B.add('ashlar', new THREE.CylinderGeometry(1, .7, 1, 14), [x, y + h - .72, z], { scale: [.86, .45, .86], color: 0xd8a86e, uv: .4 }); } else for (let i = 0; i < 5; i++) { const a = Q() * 6.283, s = .2 + Q() * .16; B.add('ashlar', box, [x + Math.cos(a) * .3, y + h - .42 + Q() * .16, z + Math.sin(a) * .3], { scale: [s * 1.4, .5 + Q() * .5, s * 1.4], rot: [Q() * .6, a, Q() * .6], color: 0xe2b57c }); if (i < 2) { const d = 1.6 + Q() * 1.6, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d; if (Math.hypot(fx - ARENA.x, fz - ARENA.z) > 1) { const l = .9 + Q(); B.add('ashlar', sweep([[0, -l / 2, 0], [0, 0, 0], [0, l / 2, 0]], .55, { ribs: 14, seg: 2 }), [fx, height(fx, fz) + .3, fz], { rot: [Math.PI / 2, 0, a], color: 0xe0b880 }); B.add('ashlar', cyl, [fx, height(fx, fz) + .3, fz], { scale: [.53, l, .53], rot: [Math.PI / 2, 0, a], color: 0xe0b880 }); } } } heap(x + .5, z, 1.7, 1.5, .42);
    B.add('stone', box, [x, y + .1, z], { scale: [1.8, .6, 1.8], color: 0xc98f58 }); if (!broken) B.add('stone', box, [x, y + h - .3, z], { scale: [1.7, .5, 1.7], color: 0xc98f58 }); solidCircle(x, z, .9); }
  for (let z = -64; z >= -164; z -= 10) for (const k of [-1, 1]) { const br = R() < .45; column(k * 8.2, z, br ? 2 + R() * 3 : 7, br); }
  for (const z of [-60, -110, -160]) { const y = height(0, z); for (const k of [-1, 1]) { B.add('stone', box, [k * 5.6, y + 4, z], { scale: [2.4, 9, 2.6], color: 0xd9a468, uv: .16 }); solidBox(k * 5.6, z, 1.4, 1.5); }
    // 拱圈由一塊塊楔石砌成，中間那座掉了幾塊
    for (const e of [-1, 0, 1]) for (let i = 0; i < 17; i++) { if (z === -110 && i > 9 && i < 13 - Math.abs(e)) continue; const a = (i + .5) / 17 * Math.PI, j = 1 + (Q() - .5) * .04, big = i === 8; B.add('stone', box, [Math.cos(a) * 5.1 * j, y + 7.9 + Math.sin(a) * 4.2 * j, z + e * .98], { scale: [big ? 2.1 : 1.75, .93, 1], rot: [(Q() - .5) * .04, (Q() - .5) * .05, a], color: pick2(SAND), uv: .3 }); }
    for (const k of [-1, 1]) { for (const yy of [1, 8.2]) B.add('stone', box, [k * 5.6, y + yy, z], { scale: [2.9, .5, 3.1], color: 0xe2b57c, uv: .3 }); heap(k * 5.6, z + 1.2, 3.2, 2.6, 1.1); for (let i = 0; i < 5; i++) { const s = .4 + Q() * .6, rx = k * (4 + Q() * 4), rz = z + (Q() - .5) * 7; B.add('stone', box, [rx, height(rx, rz) + s * .2, rz], { scale: [s * 1.6, s, s], rot: [Q(), Q() * 6, Q()], color: pick2(SAND), uv: .3 }); } } }
  { // 乾涸的噴泉與倒塌的石像
    const x = 0, z = -86, y = height(x, z); for (const [r, h, n] of [[3.1, .7, 26], [1.1, 1.9, 12]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (r > 2 && i > 3 && i < 6) continue; B.add('stone', box, [x + Math.cos(a) * r, y + h / 2 - .1, z + Math.sin(a) * r], { scale: [.42, h, 6.283 * r / n * 1.03], rot: [0, -a, 0], color: pick2(SAND), uv: .4 }); } B.add('stone', new THREE.CylinderGeometry(1, .5, 1, 18), [x, y + 2.1, z], { scale: [1.8, .5, 1.8], color: 0xe2b57c, uv: .3 }); B.add('stone', rocks[0], [x, y + 2.7, z], { scale: [.6, .7, .6], color: 0xd8a86e, uv: .4 }); solidCircle(x, z, 3.4); heap(x + .4, z + .4, 3, 3, .55); }
  // 沉鐘：玩家要敲的三口鐘
  const bells = BELLS.map(b => {
    const y = height(b.x, b.z), g = new THREE.Group(); g.position.set(b.x, y, b.z);
    for (const k of [-1, 1]) { B.add('stone', box, [b.x + k * 2.3, y + 1.9, b.z], { scale: [.9, 4.4, 1.2], color: 0xd9a468, uv: .25 }); solidCircle(b.x + k * 2.3, b.z, .8); }
    B.add('wood', box, [b.x, y + 4.2, b.z], { scale: [6, .5, .6], color: 0x6a4a30 });
    for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) B.add('stone', box, [b.x + k * 2.3, y + .3 + i * 1.08, b.z], { scale: [1.04 + (i % 2) * .1, .14, 1.36], color: 0xe8c08a, uv: .4 }); B.add('wood', box, [b.x + k * 1.6, y + 3.6, b.z], { scale: [.2, 1.5, .24], rot: [0, 0, k * .8], color: 0x5a3e28 }); B.add('iron', box, [b.x + k * .55, y + 4.2, b.z], { scale: [.1, .62, .7], color: 0xa06a48 }); heap(b.x + k * 2.5, b.z + .3, 1.8, 1.6, .55); } B.add('cloth', cyl, [b.x + .9, y + 2.2, b.z + .7], { scale: [.025, 3.2, .025], color: 0xb09060, free: (X, Y) => clamp((y + 3.8 - Y) * .3) });
    const prof = BELL;
    const mat = new THREE.MeshStandardMaterial({ color: 0xc08a58, metalness: .5, roughness: .45, map: bellTex(), bumpMap: bellTex(), bumpScale: 2, emissive: 0xffa040, emissiveIntensity: 0, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), mat); m.position.y = -2.1; m.castShadow = true; { const c = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), mat); c.position.y = .05; m.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, 1.5, 6), mat); r.position.y = .85; m.add(r); const l = new THREE.Mesh(new THREE.TorusGeometry(.17, .055, 6, 14), mat); l.position.y = 2.2; m.add(l); } const sw = new THREE.Group(); sw.position.y = 3.95; sw.add(m); g.add(sw); scene.add(g);
    const o = { ...b, y, swing: 0, rung: false, ring() { this.swing = 1; this.rung = true; mat.emissiveIntensity = .5; }, reset() { this.rung = false; mat.emissiveIntensity = 0; } };
    movers.push((dt, t) => { o.swing = Math.max(0, o.swing - dt * .22); sw.rotation.x = Math.sin(t * 5) * .5 * o.swing * o.swing; }); return o;
  });

  // ── 鬥場：半沉的圓形看台 ──
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2, open = Math.abs(((a - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < .2; if (open) continue; // 缺口朝南，面向廢都大道
    for (let l = 0; l < 3; l++) { if (l === 2 && R() < .35) continue; const r = ARENA.r + 2 + l * 2.6, h = 2.6 + l * 2 + R() * .5; B.add('stone', box, [ARENA.x + Math.cos(a) * r, h / 2 - .3, ARENA.z + Math.sin(a) * r], { scale: [2.7, h, r * .148], rot: [0, -a, 0], color: SAND[(i + l) % 4], uv: .2 }); }
    if (i % 4 === 0) { const r = ARENA.r + 8.6, h = 9 + R() * 7; B.add('stone', box, [ARENA.x + Math.cos(a) * r, h / 2, ARENA.z + Math.sin(a) * r], { scale: [2, h, 2], rot: [(R() - .5) * .12, -a, (R() - .5) * .12], color: SAND[i % 4], uv: .2 }); }
  }
  for (let i = 0; i < 44; i++) { // 看台的座面、碎石與牆腳的沙
    const a = i / 44 * 6.283, open = Math.abs(((a - Math.PI / 2 + Math.PI * 3) % 6.283) - Math.PI) < .2; if (open) continue; const at = r => [ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r]; if (Q() > .25) { const [x, z] = at(ARENA.r + 1.55); B.add('stone', box, [x, 2.55 + Q() * .3, z], { scale: [2, .28, 5.1], rot: [(Q() - .5) * .05, -a, (Q() - .5) * .08], color: pick2(SAND), uv: .3 }); }
    if (i % 2) { const [x, z] = at(ARENA.r + .6); heap(x, z, 2.4, 3, .9 + Q() * .7, -a); } if (Q() > .5) { const [x, z] = at(ARENA.r - 1.2 - Q() * 3), s = .35 + Q() * .6; B.add('stone', box, [x, s * .2, z], { scale: [s * 1.5, s, s], rot: [Q(), Q() * 6, Q()], color: pick2(SAND), uv: .3 }); } }
  for (let i = 0; i < 70; i++) { const a = Q() * 6.283, r = 6 + Math.sqrt(Q()) * 26, x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r, s = .7 + Q() * 1.1; B.add('ashlar', box, [x, height(x, z) - .03 + Q() * .035, z], { scale: [s * 1.3, .1, s], rot: [(Q() - .5) * .05, a + Q() * .3, (Q() - .5) * .05], color: pick2([0xb98a5c, 0xc79a6a, 0xa87a50]) }); }
  for (let i = 0; i < 15; i++) { const a = .5 + i / 15 * 6.283 + Q() * .3, r = 26 + Q() * 6, x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r, y = height(x, z), M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((Q() - .5) * .8, Q() * 6, (Q() - .5) * .8)), new THREE.Vector3(1, 1, 1)), o = { parent: M }; // 先前攻略者留下的兵器
    if (i % 3) { B.add('iron', box, [0, .42, 0], { ...o, scale: [.075, .9, .02], color: 0xa89a90 }); B.add('iron', box, [0, .88, 0], { ...o, scale: [.3, .05, .06], color: 0x8a6a48 }); B.add('wood', cyl, [0, 1.02, 0], { ...o, scale: [.022, .24, .022], color: 0x4a3020 }); } else { B.add('wood', new THREE.CylinderGeometry(1, 1, 1, 20), [0, .3, 0], { ...o, scale: [.52, .07, .52], rot: [1.2, 0, 0], color: 0x7a4a34 }); B.add('iron', new THREE.TorusGeometry(.52, .035, 5, 24), [0, .3, 0], { ...o, rot: [1.2 + Math.PI / 2, 0, 0], color: 0x9a8a80 }); B.add('iron', ball, [0, .33, .05], { ...o, scale: [.14, .14, .14], color: 0x9a8a80 }); } }
  { // 半埋在看台後方的大沉鐘：鬥場的名字由來
    const M = new THREE.Matrix4().compose(new THREE.Vector3(ARENA.x + 6, 1.2, ARENA.z - ARENA.r - 15), new THREE.Quaternion().setFromEuler(new THREE.Euler(.34, .4, -.3)), new THREE.Vector3(8.6, 8.6, 8.6)), big = new THREE.Mesh(new THREE.LatheGeometry(BELL, 56), new THREE.MeshStandardMaterial({ color: 0xb07a4a, map: bellTex(), bumpMap: bellTex(), bumpScale: 5, metalness: .35, roughness: .6, side: THREE.DoubleSide })); big.applyMatrix4(M); big.castShadow = big.receiveShadow = true; scene.add(big); B.add('iron', new THREE.TorusGeometry(.2, .06, 8, 18), [0, 2.24, 0], { parent: M, color: 0xb07a4a }); heap(ARENA.x + 6, ARENA.z - ARENA.r - 10, 15, 7, 6); heap(ARENA.x - 4, ARENA.z - ARENA.r - 14, 6, 9, 3); solidCircle(ARENA.x + 6, ARENA.z - ARENA.r - 15, 10);
    for (const k of [-1, 1]) { const px = ARENA.x + 6 + k * 14, pz = ARENA.z - ARENA.r - 15; for (let i = 0; i < 6; i++) B.add('stone', box, [px, 1.6 + i * 3.4, pz], { scale: [3.4 - i * .16, 3.4, 3.4 - i * .16], rot: [0, i * .02, k * .02], color: SAND[(i + (k > 0)) % 4], uv: .2 }); B.add('stone', box, [px, 20.6, pz], { scale: [4, .9, 4], color: 0xe2b57c, uv: .2 }); for (let i = 0; i < 13; i++) B.add('iron', new THREE.TorusGeometry(.42, .12, 6, 12), [px - k * (2.3 + Math.sin(i * .2) * .5), 19.6 - i * .66, pz + 1], { rot: [0, i % 2 ? 1.57 : 0, 0], scale: [.8, 1.1, .8], color: 0xa86a48 }); heap(px, pz + 1.6, 4, 3.4, 1.6); }
    for (const k of [-1, 1]) { const x = ARENA.x + k * 7.6, z = ARENA.z + ARENA.r + 1.5; for (let i = 0; i < 4; i++) B.add('stone', box, [x, .8 + i * 1.6, z], { scale: [2.2 - i * .12, 1.62, 2.2 - i * .12], rot: [0, i * .03, 0], color: SAND[i], uv: .25 }); B.add('stone', box, [x, 7, z], { scale: [2.6, .5, 2.6], color: 0xe8c08a, uv: .25 }); B.add('iron', new THREE.CylinderGeometry(1, .5, 1, 12), [x, 7.6, z], { scale: [.85, .7, .85], color: 0x8a5a40 }); B.add('ember', rocks[1], [x, 7.95, z], { scale: [.65, .3, .65], color: 0xff8a30 }); lamps.push([x, 8.6, z]); const bz = z + 1.18; B.add('cloth', new THREE.PlaneGeometry(1.3, 4.4, 5, 10), [x, 4.4, bz], { color: 0x8f3a2c, free: (X, Y) => clamp((6.4 - Y) / 4.4) * .6 }); B.add('cloth', new THREE.PlaneGeometry(1.3, .5, 5, 2), [x, 3.2, bz + .02], { color: 0xd9b878, free: (X, Y) => clamp((6.4 - Y) / 4.4) * .6 }); heap(x, z, 2.8, 2.6, .8); } }
  const pillars = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .3, x = ARENA.x + Math.cos(a) * 21, z = ARENA.z + Math.sin(a) * 21; column(x, z, i % 2 ? 3.4 : 6.5, i % 2); pillars.push({ x, z }); }

  // ── 台地、仙人掌、岩石、獸骨 ──
  const free = (x, z, r) => !inTown(x, z) && Math.hypot((x - TOWN.x) / (TOWN.rx + r), (z - TOWN.z) / (TOWN.rz + r)) > 1 && Math.hypot(x - ARENA.x, z - ARENA.z) > ARENA.r + 14 + r && Math.hypot(x - MINE.x, z - MINE.z) > 32 + r && !(z < -55 && Math.abs(x) < 92 + r) && Math.abs(x) > 7 + r;
  for (const [x, z, r, h] of [[150, 70, 26, 52], [196, -20, 22, 38], [128, -40, 13, 30], [-190, 90, 28, 58], [-130, 120, 14, 26], [-170, -90, 26, 46], [165, -130, 27, 62], [90, 185, 24, 40], [-85, 205, 26, 48], [-215, 5, 14, 34], [118, 118, 9, 24]]) {
    for (const g of mesa(r * .86, h, x * .13 + z)) B.add('rock', g, [x, -3, z]); for (let i = 0; i < 9; i++) { const a = Q() * 6.283, d = r * (1.1 + Q() * .3), s = 1 + Q() * 2.6, rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d; if (Math.hypot(rx, rz) < 250) B.add('rock', rocks[i % 3], [rx, height(rx, rz) + s * .2, rz], { scale: [s * 1.2, s, s], rot: [Q() * .4, Q() * 6, 0], color: 0xb1643a }); }
    solidCircle(x, z, r * 1.08);
  }
  const place = (n, r, fn) => { for (let i = 0, t = 0; i < n && t < n * 9; t++) { const a = R() * 6.28, d = Math.sqrt(R()) * 238, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z, r) || solids.some(s => s.r > 3 && Math.hypot(s.x - x, s.z - z) < s.r + 1.5)) continue; fn(x, height(x, z), z); i++; } };
  const SG = [1, 2, 3, 4, 5, 7].map(saguaro), PP = [0, 2].map(pricklyPear);
  place(95, 1, (x, y, z) => { // 巨柱仙人掌
    const h = 3 + R() * 3.6, w = h * (.85 + R() * .3), yaw = R() * 6.28; B.add('plant', SG[Math.floor(R() * 6)], [x, y, z], { scale: [w, h, w], rot: [(R() - .5) * .08, yaw, (R() - .5) * .08], color: [0x8a9a5c, 0x97a568, 0x7f9056][Math.floor(R() * 3)] }); solidCircle(x, z, .5); });
  place(60, 1, (x, y, z) => { const s = .8 + R() * .7; B.add('plant', PP[Math.floor(R() * 2)], [x, y - .05, z], { scale: [s, s, s], rot: [0, R() * 6, 0], color: 0x94a462 }); for (let i = 0; i < 5; i++) { const a = R() * 6.28, d = .4 * s; B.add('plant', ball, [x + Math.cos(a) * d, y + (.75 + R() * .3) * s, z + Math.sin(a) * d], { scale: [.06 * s, .09 * s, .06 * s], color: 0xc8405a }); } });
  place(120, 1, (x, y, z) => { const s = .5 + R() * R() * 3.4; B.add('rock', rocks[Math.floor(R() * 3)], [x, y + s * .25, z], { scale: [s * 1.3, s * .8, s], rot: [R() * .4, R() * 6, R() * .4], color: pick([0xb4683c, 0xc88a58, 0x9c6240]) }); if (s > .9) { solidCircle(x, z, s); heap(x - s * .7, z, s * 1.7, s * 1.4, s * .4); } for (let i = 0; i < 3; i++) { const a = Q() * 6.283, q = s * (.12 + Q() * .16), d = s * (1.2 + Q()), rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d; B.add('rock', rocks[i], [rx, height(rx, rz) + q * .3, rz], { scale: [q * 1.2, q, q], rot: [0, Q() * 6, 0], color: 0xb1764a }); } });
  place(260, .2, (x, y, z) => { for (let i = 0; i < 4; i++) { const a = R() * 6.28; B.add('plain', cone, [x + Math.cos(a) * .16, y + .22, z + Math.sin(a) * .16], { scale: [.05, .6 + R() * .4, .05], rot: [Math.sin(a) * .6, 0, -Math.cos(a) * .6], color: pick([0xa58a4c, 0x8a7d46, 0xb89a58]) }); } });
  for (const [x, z, yaw] of [[34, -30, .6], [-46, 12, 2.1]]) { // 巨獸肋骨
    const y = height(x, z), M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - .15, z); B.add('bone', skeleton(), [0, 0, 0], { color: 0xf6d8a2, parent: M }); for (const q of [0, 3, 6, 9]) heap(x + Math.sin(yaw) * q, z + Math.cos(yaw) * q, 2.2, 2, .3 + q % 2 * .2); heap(x - Math.sin(yaw) * 2.4, z - Math.cos(yaw) * 2.4, 2, 1.8, .45);
  }

  // ── 鋼鐵之城的鋼骨：鏽味的來源，也是本層的鋼鐵錨點 ──
  const girder = (x, z, h, tx, tz, w = 3) => { const M = new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) - 4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tx, 0, tz)), new THREE.Vector3(1, 1, 1)), o = { parent: M, color: 0xb5643c, uv: .12 };
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.add('iron', box, [a * w / 2, h / 2, b * w / 2], { ...o, scale: [w * .16, h, w * .16] });
    for (let y = w; y < h; y += w * 1.35) for (const k of [-1, 1]) { B.add('iron', box, [0, y, k * w / 2], { ...o, scale: [w * 1.42, w * .1, w * .08], rot: [0, 0, k * .75] }); B.add('iron', box, [k * w / 2, y, 0], { ...o, scale: [w * .08, w * .1, w * 1.42], rot: [k * .75, 0, 0] }); } solidCircle(x, z, w * .9); };
  girder(98, -86, 74, .05, .34, 5); girder(-104, -128, 60, -.1, -.42, 4.5); girder(64, 26, 26, .3, .5, 2.6); girder(-92, 58, 20, -.2, .7, 2.4); girder(27, -128, 34, .1, -.3, 2.6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + .2; girder(Math.cos(a) * 266, Math.sin(a) * 266, 390, 0, 0, 11); }
  B.add('iron', new THREE.TorusGeometry(278, 1.6, 6, 120), [0, 6, 0], { rot: [Math.PI / 2, 0, 0], color: 0xa85c38, uv: .1 });

  mats.hay = strata({ band: 1.2, bump: 1, freq: 9 }); B.flush(scene, mats);
  // 路燈：夜晚只點最近的幾盞，避免太多動態光
  const lights = Array.from({ length: 3 }, () => { const l = new THREE.PointLight(0xffc890, 0, 19, 1.5); scene.add(l); return l; });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc27a }), lamps.length); lamps.forEach((l, i) => bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...l))); scene.add(bulbs);

  // 風沙與風滾草
  const gc2 = document.createElement('canvas'); gc2.width = gc2.height = 32; { const g = gc2.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); } const grain = new THREE.CanvasTexture(gc2);
  const N = 900, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { dp[i * 3] = (R() - .5) * 60; dp[i * 3 + 1] = R() * 9; dp[i * 3 + 2] = (R() - .5) * 60; }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), new THREE.PointsMaterial({ map: grain, color: 0xe8c793, size: .07, transparent: true, opacity: .5, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
  const weedG = mergeGeometries(Array.from({ length: 9 }, () => new THREE.TorusGeometry(.42 + R() * .16, .018, 4, 16).rotateX(R() * 6).rotateY(R() * 6))), weeds = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(weedG, new THREE.MeshStandardMaterial({ color: 0x9a7a45, roughness: 1 })); m.position.set((R() - .5) * 60, 0, 20 + i * 14); m.castShadow = true; m.userData.v = 2.4 + R() * 2.4; scene.add(m); return m; });

  // 盤旋的禿鷹
  { const bm = new THREE.MeshStandardMaterial({ color: 0x241a16, roughness: 1, side: THREE.DoubleSide }), wg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .28, 1.1, .12, .34, 0, 0, -.3, 1.1, .12, .34, 1.15, .08, -.22, 0, 0, -.3, 1.1, .12, .34, 2.1, 0, .02, 1.15, .08, -.22, 2.1, 0, .02, 1.9, -.02, -.34, 1.15, .08, -.22], 3)); wg.computeVertexNormals();
    for (let i = 0; i < 4; i++) { const b = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6).scale(.16, .15, .55), bm), tail = new THREE.Mesh(new THREE.ConeGeometry(.22, .6, 4).scale(1, 1, .2).rotateX(Math.PI / 2), bm); tail.position.z = -.7; const W = [-1, 1].map(k => { const m = new THREE.Mesh(wg, bm); m.scale.x = k; b.add(m); return m; }); b.add(body, tail); scene.add(b); const cx = [10, 34, -20, 40][i], cz = [-60, -26, -120, -130][i], r = 16 + i * 5, sp = .16 + i * .02; movers.push((dt, t) => { const a = t * sp + i * 2; b.position.set(cx + Math.cos(a) * r, 34 + i * 5 + Math.sin(t * .3 + i) * 2, cz + Math.sin(a) * r); b.rotation.set(0, -a, .32, 'YXZ'); const f = Math.max(0, Math.sin(t * .5 + i * 1.7) - .55) * Math.sin(t * 7) * .9; W[0].rotation.z = -.12 - f; W[1].rotation.z = .12 + f; b.visible = storm.v < .5; }); } }
  return {
    solids, bells, pillars, storm, mats,
    collide(p, r) {
      for (const s of solids) {
        if (s.r) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > 1e-4) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } } else {
          const dx = p.x - s.x, dz = p.z - s.z, ox = s.hx + r - Math.abs(dx), oz = s.hz + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += ox * Math.sign(dx || 1); else p.z += oz * Math.sign(dz || 1); } } }
      const d = Math.hypot(p.x, p.z); if (d > WORLD_R) { p.x *= WORLD_R / d; p.z *= WORLD_R / d; }
      const ax = p.x - ARENA.x, az = p.z - ARENA.z, ad = Math.hypot(ax, az), wall = ARENA.r - .2, gateway = Math.abs(ax) < 5.6 && az > 0; // 看台牆
      if (!gateway && ad > wall - r && ad < wall + 11) { const k = (ad < wall + 4 ? wall - r : wall + 11) / ad; p.x = ARENA.x + ax * k; p.z = ARENA.z + az * k; }
    },
    setQuality(q) { tufts.setQuality(q); },
    update(dt, t, cam, night, player) {
      camP.copy(cam); mats.cloth.userData.tick(t, .35 + storm.v * 1.2); storm.v += (storm.target - storm.v) * Math.min(1, dt * .8);
      for (const f of movers) f(dt, t); tufts.update(t * (1 + storm.v * .3), cam, player, .4 + storm.v * 1.1);
      const a = dust.geometry.attributes.position, w = 5 + storm.v * 22;
      for (let i = 0; i < N; i++) { let x = a.getX(i) + dt * w * (.6 + i % 5 * .16), y = a.getY(i) + Math.sin(t * 1.3 + i) * dt * .5, z = a.getZ(i) + dt * w * .22; if (x - cam.x > 30) x -= 60; if (x - cam.x < -30) x += 60; if (z - cam.z > 30) z -= 60; if (z - cam.z < -30) z += 60; a.setXYZ(i, x, y, z); } a.needsUpdate = true;
      dust.position.y = height(cam.x, cam.z); dust.material.opacity = .38 + storm.v * .5; dust.material.size = .06 + storm.v * .09;
      for (const m of weeds) { m.position.x += m.userData.v * dt; m.rotation.z -= m.userData.v * dt * 2; if (m.position.x > 70) m.position.x = -70; m.position.y = height(m.position.x, m.position.z) + .5 + Math.abs(Math.sin(t * 2.2 + m.position.z)) * .35; m.visible = Math.abs(m.position.x) < 11 || Math.abs(m.position.x) > 30 || m.position.z < 44; }
      mats.glass.emissiveIntensity = night * 1.6; bulbs.visible = night > .05;
      if (night > .05) { const near = lamps.map(l => [Math.hypot(l[0] - cam.x, l[2] - cam.z), l]).sort((p, q) => p[0] - q[0]); lights.forEach((l, i) => { l.position.set(...near[i][1]); l.intensity = night * 17; }); } else lights.forEach(l => { l.intensity = 0; });
    },
  };
}
