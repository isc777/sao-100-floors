// 有關節的鎮民：走、坐、喝、歡呼、彈琴、擦吧台。零件由 assets/folk.py 雕塑，五官畫在同一張圖集上。第 16、33 層共用同一份。+Z 為正前方，+X 為角色左手邊。
import * as THREE from 'three';
import { loadParts, sculptMat } from './sculpted.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, TAU = Math.PI * 2;
export const clothMat = sculptMat({ bump: .001, rep: 9 }), skinMat = sculptMat({ bump: .0004, rep: 10 }); clothMat.userData.shared = skinMat.userData.shared = true;

// ── 五官 ──
const W = .136, H = .136, Y0 = .078, N = 512, CELL = 256, COLS = 8, S = N / W, X = m => N / 2 + m / W * N, Y = y => N - (y - Y0) / H * N;
export const CALM = 0, BLINK = 1, TALK = 2, JOY = 3;
/** 一格五官。o：iris brow lash lip tilt squint fem age wide red */
function drawFace(g, o, st) {
  const w = .0186 * S * (o.fem ? 1.02 : .96), h = .0128 * S * (o.squint || 1) * (o.fem ? 1.16 : .95), shut = st === BLINK, joy = st === JOY, line = (c, wd, a = 1) => { g.strokeStyle = c; g.lineWidth = wd; g.globalAlpha = a; }; g.lineCap = g.lineJoin = 'round';
  for (const k of [-1, 1]) { // 腮紅
    const x = X(k * .047 * (o.wide || 1)), y = Y(.121), s = g.createRadialGradient(x, y, 4, x, y, 74), a = (o.red ?? .1) + (o.fem ? .06 : 0) + (joy ? .08 : 0); s.addColorStop(0, `rgba(214,84,62,${a})`); s.addColorStop(1, 'rgba(214,84,62,0)'); g.fillStyle = s; g.fillRect(x - 80, y - 80, 160, 160);
  }
  for (const k of [-1, 1]) {
    g.save(); g.translate(X(k * .0348 * (o.wide || 1)), Y(.1555)); g.scale(k, 1); g.rotate(-(o.tilt || 0));
    const lid = b => { g.moveTo(-w, h * .4); g.bezierCurveTo(-w * .62, -h * 1.02, w * .42, -h * 1.3, w * 1.03, -h * .1); if (b) g.bezierCurveTo(w * .78, h * .86, -w * .42, h * 1.06, -w, h * .4); };
    let s = g.createRadialGradient(0, 0, w * .4, 0, 0, w * 1.75); s.addColorStop(0, 'rgba(104,50,34,.3)'); s.addColorStop(1, 'rgba(104,50,34,0)'); g.fillStyle = s; g.save(); g.scale(1, .74); g.beginPath(); g.arc(0, 0, w * 1.75, 0, TAU); g.fill(); g.restore(); // 眼窩
    if (joy) { line(o.lash, o.fem ? 9 : 8); g.beginPath(); g.moveTo(-w * .92, h * .42); g.quadraticCurveTo(w * .02, -h * 1.15, w * 1.0, h * .3); g.stroke(); line(o.lash, 2.4, .45); g.beginPath(); g.moveTo(-w * .5, h * .78); g.quadraticCurveTo(w * .1, h * .5, w * .7, h * .74); g.stroke(); g.globalAlpha = 1; }
    else if (shut) { line(o.lash, o.fem ? 9 : 7.5); g.beginPath(); g.moveTo(-w, h * .36); g.quadraticCurveTo(0, h * 1.12, w * 1.03, h * .12); g.stroke(); line(o.lash, 2.2, .4); g.beginPath(); g.moveTo(-w * .7, -h * .35); g.quadraticCurveTo(0, -h * .05, w, -h * .46); g.stroke(); g.globalAlpha = 1; }
    else {
      g.save(); g.beginPath(); lid(1); g.closePath(); g.fillStyle = '#f3eee6'; g.fill(); g.clip(); const ry = h * 1.06, rx = Math.min(ry * .92, w * .62), iy = -h * .1, ix = -w * .02;
      g.save(); g.translate(ix, iy); g.scale(rx / ry, 1); s = g.createRadialGradient(0, ry * .5, ry * .08, 0, 0, ry); s.addColorStop(0, '#fff2d8'); s.addColorStop(.22, o.iris); s.addColorStop(.74, o.iris); s.addColorStop(1, '#120c08'); g.fillStyle = s; g.beginPath(); g.arc(0, 0, ry, 0, TAU); g.fill();
      line('rgba(255,255,255,.2)', 1.6); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * ry * .44, Math.sin(a) * ry * .44); g.lineTo(Math.cos(a) * ry * .86, Math.sin(a) * ry * .86); g.stroke(); }
      g.fillStyle = '#0a0604'; g.beginPath(); g.ellipse(0, 0, ry * .38, ry * .44, 0, 0, TAU); g.fill(); g.restore();
      s = g.createLinearGradient(0, -h * 1.15, 0, h * .3); s.addColorStop(0, 'rgba(18,9,7,.8)'); s.addColorStop(1, 'rgba(18,9,7,0)'); g.fillStyle = s; g.fillRect(-w * 1.2, -h * 1.4, w * 2.4, h * 1.8); g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.ellipse(ix - rx * .3 * k, iy - ry * .36, rx * .22, ry * .24, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(ix + rx * .36 * k, iy + ry * .4, rx * .12, 0, TAU); g.fill(); g.restore();
      g.fillStyle = o.lash; g.beginPath(); g.moveTo(-w * 1.02, h * .42); g.bezierCurveTo(-w * .62, -h * 1.02, w * .42, -h * 1.3, w * 1.1, -h * .16); g.bezierCurveTo(w * .5, -h * (o.fem ? 1.72 : 1.58), -w * .6, -h * 1.34, -w * 1.02, h * .42); g.fill(); // 上睫毛：外側較粗
      if (o.fem) { line(o.lash, 5); for (const [a, b] of [[.72, .86], [.92, .56], [1.04, .24]]) { g.beginPath(); g.moveTo(w * a, -h * b); g.lineTo(w * (a + .26), -h * (b + .36)); g.stroke(); } }
      line(o.lash, 2.4, .5); g.beginPath(); g.moveTo(w * .96, h * .06); g.bezierCurveTo(w * .7, h * .92, -w * .3, h * 1.08, -w * .72, h * .7); g.stroke(); line(o.lash, 2.4, .42); g.beginPath(); g.moveTo(-w * .72, -h * 1.02); g.quadraticCurveTo(w * .18, -h * 2.05, w * .98, -h * .92); g.stroke(); g.globalAlpha = 1;
    }
    g.fillStyle = o.brow; g.globalAlpha = .94; const by = -h * (o.fem ? 2.3 : 2.12) - (joy ? h * .4 : 0), t = o.fem ? .16 : .3; g.beginPath(); g.moveTo(-w * .95, by + h * .3); g.quadraticCurveTo(w * .1, by - h * .5, w * 1.24, by + h * .34); g.quadraticCurveTo(w * .1, by - h * .5 + h * t * 2.1, -w * .92, by + h * (.3 + t * 1.5)); g.fill(); g.globalAlpha = 1; g.restore();
  }
  if (o.age) for (const k of [-1, 1]) { line('rgb(96,46,30)', 2.4, .36); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X(k * (.057 + i * .001) * (o.wide || 1)), Y(.16 - i * .0035)); g.lineTo(X(k * .0645 * (o.wide || 1)), Y(.164 - i * .0075)); g.stroke(); } g.beginPath(); g.moveTo(X(k * .014), Y(.122)); g.quadraticCurveTo(X(k * .024), Y(.112), X(k * .025), Y(.1)); g.stroke(); g.globalAlpha = 1; }
  g.fillStyle = 'rgba(110,45,30,.46)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(X(k * .0052), Y(.1185), 4.2, 2.4, 0, 0, TAU); g.fill(); }
  if (!o.lip) return; const my = Y(.0955), mw = .0168 * S * (o.fem ? .9 : 1.05), m = N / 2;
  if (joy) { g.fillStyle = '#5a1f1b'; g.beginPath(); g.moveTo(m - mw * 1.2, my - 9); g.quadraticCurveTo(m, my + 10, m + mw * 1.2, my - 9); g.quadraticCurveTo(m + mw * .7, my + 46, m, my + 47); g.quadraticCurveTo(m - mw * .7, my + 46, m - mw * 1.2, my - 9); g.fill(); g.save(); g.clip(); g.fillStyle = '#f2ece2'; g.beginPath(); g.moveTo(m - mw * 1.2, my - 12); g.quadraticCurveTo(m, my + 8, m + mw * 1.2, my - 12); g.quadraticCurveTo(m, my + 30, m - mw * 1.2, my - 12); g.fill(); g.fillStyle = '#b4564c'; g.beginPath(); g.ellipse(m, my + 47, mw * .6, 15, 0, 0, TAU); g.fill(); g.restore(); line(o.lip, 3.4, .75); g.beginPath(); g.moveTo(m - mw * 1.24, my - 11); g.quadraticCurveTo(m, my + 8, m + mw * 1.24, my - 11); g.stroke(); g.globalAlpha = 1; return; }
  const open = st === TALK, lo = open ? 25 : 0; if (open) { g.fillStyle = '#54201c'; g.beginPath(); g.moveTo(m - mw * .72, my); g.quadraticCurveTo(m, my - 7, m + mw * .72, my); g.quadraticCurveTo(m, my + 30, m - mw * .72, my); g.fill(); g.fillStyle = '#efe8de'; g.fillRect(m - mw * .42, my - 1, mw * .84, 5); }
  g.fillStyle = o.lip; g.globalAlpha = o.fem ? .78 : .36; g.beginPath(); g.moveTo(m - mw * .8, my); g.quadraticCurveTo(m - mw * .3, my - 11, m, my - 6); g.quadraticCurveTo(m + mw * .3, my - 11, m + mw * .8, my); g.quadraticCurveTo(m, my + 2 - open * 7, m - mw * .8, my); g.fill(); g.beginPath(); g.moveTo(m - mw * .55, my + 2 + lo * .7); g.quadraticCurveTo(m, my + 17 + lo, m + mw * .55, my + 2 + lo * .7); g.quadraticCurveTo(m, my + 5 + lo, m - mw * .55, my + 2 + lo * .7); g.fill(); g.globalAlpha = 1;
  if (!open) { line('#5b241c', 3.2, .85); g.beginPath(); g.moveTo(m - mw, my - 2); g.quadraticCurveTo(m, my + 6, m + mw, my - 2); g.stroke(); g.globalAlpha = 1; }
}
/** 把五官貼片壓在臉部曲面上：把正面三角形掃進格點，取最接近頭形的那一層；被瀏海與鬍鬚蓋住處退回頭形近似值 */
function facePatch(head, w, n = 20) {
  const geo = new THREE.PlaneGeometry(W, H, n, n), p = geo.attributes.position, q = geo.attributes.normal, m = n + 1, best = new Float32Array(m * m).fill(.016), z = new Float32Array(m * m), NO = [], P = head.attributes.position, NN = head.attributes.normal, ix = head.index, gx = i => -W / 2 + i / n * W, gy = j => Y0 + H - j / n * H;
  const ell = (x, y, a, b, c, cy, cz) => { const t = 1 - (x / a) ** 2 - ((y - cy) / b) ** 2; return t > 0 ? cz + c * Math.sqrt(t) : -.05; }, guess = (x, y) => Math.max(ell(x, y, .086 * w, .1, .098, .185, -.008), ell(x, y, .066 * w, .074, .066, .125, .024)) + .003;
  for (let t = 0; t < ix.count; t += 3) {
    const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2), az = P.getZ(a); if (az < .02) continue; const ax = P.getX(a), ay = P.getY(a), bx = P.getX(b), by = P.getY(b), cx = P.getX(c), cy = P.getY(c), d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (d < 1e-12) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) + W / 2) / W * n)), i1 = Math.min(n, Math.floor((Math.max(ax, bx, cx) + W / 2) / W * n)), j0 = Math.max(0, Math.ceil((Y0 + H - Math.max(ay, by, cy)) / H * n)), j1 = Math.min(n, Math.floor((Y0 + H - Math.min(ay, by, cy)) / H * n));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = gx(i), y = gy(j), u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, s = 1 - u - v; if (u < 0 || v < 0 || s < 0) continue; const zz = az * u + P.getZ(b) * v + P.getZ(c) * s, e = Math.abs(zz - guess(x, y)), k = j * m + i; if (e < best[k]) { best[k] = e; z[k] = zz; NO[k] = [NN.getX(a) * u + NN.getX(b) * v + NN.getX(c) * s, NN.getY(a) * u + NN.getY(b) * v + NN.getY(c) * s, NN.getZ(a) * u + NN.getZ(b) * v + NN.getZ(c) * s]; } }
  }
  const t = v3(); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i, x = gx(i), y = gy(j), on = NO[k]; p.setXYZ(k, x, y, (on ? z[k] : guess(x, y)) + .0009); if (on) t.set(...on).normalize(); else t.set(x * 6, (y - .15) * 3, 1).normalize(); q.setXYZ(k, t.x, t.y, t.z); } return geo;
}
/** 所有人的五官共用一張圖集與一個材質。list：[{ id, head 幾何, look }]；回傳 { mat, geo: { id: [平靜, 閉眼, 說話, 大笑] } } */
export function faceAtlas(list) {
  const c = document.createElement('canvas'), H2 = Math.ceil(list.length * 4 / COLS) * CELL; c.width = 2048; c.height = H2; const g = c.getContext('2d'), geo = {}, k = CELL / N;
  list.forEach(({ id, head, look }, i) => {
    const base = facePatch(head, look.wide || 1); geo[id] = [0, 1, 2, 3].map(st => {
      const n = i * 4 + st, cx = n % COLS * CELL, cy = Math.floor(n / COLS) * CELL; g.save(); g.beginPath(); g.rect(cx + 1, cy + 1, CELL - 2, CELL - 2); g.clip(); g.translate(cx, cy); g.scale(k, k); drawFace(g, look, st); g.restore();
      const q = base.clone(), u = q.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (cx + 2 + u.getX(j) * (CELL - 4)) / 2048, 1 - (cy + 2 + (1 - u.getY(j)) * (CELL - 4)) / H2); q.userData.lo = q.userData.shade = q; q.userData.shared = true; return q; }); base.dispose();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .8, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); mat.userData.shared = true; return { mat, geo };
}
/** 換表情：在合批池裡只要換幾何編號 */
export function setFace(mesh, geos, st) { if (mesh.userData.st === st) return; mesh.userData.st = st; mesh.geometry = geos[st]; mesh.userData.swap?.(geos[st]); }

// ── 骨架 ──
const ex = v3(), ey = v3(), ez = v3(), mm = new THREE.Matrix4(), qq = new THREE.Quaternion();
/** 骨段沿 a→b，局部 +Z 朝 hint（拇指方向）；零件雕的是右手，左手用鏡像 */
export function segment(m, a, b, hint, mirror) { ey.subVectors(b, a).normalize(); ez.copy(hint).addScaledVector(ey, -hint.dot(ey)).normalize(); ex.crossVectors(ey, ez); mm.makeBasis(ex, ey, ez); m.quaternion.setFromRotationMatrix(mm); m.position.addVectors(a, b).multiplyScalar(.5); m.scale.x = mirror; }
/** 二骨關節：由根、末端與外開方向求中間關節；末端太遠時拉回可及範圍 */
export function elbow(out, s, h, l1, l2, pole) { ey.subVectors(h, s); const d = clamp(ey.length(), .02, (l1 + l2) * .999); ey.normalize(); const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); ez.copy(pole).addScaledVector(ey, -pole.dot(ey)).normalize(); out.copy(s).addScaledVector(ey, a).addScaledVector(ez, Math.sqrt(Math.max(0, l1 * l1 - a * a))); h.copy(s).addScaledVector(ey, d); return out; }

export async function loadFolk(url) { const G = await loadParts(url); return G; }

const L1 = .262, L2 = .25, T1 = .42, T2 = .4, STAND = .928;
/** 一位鎮民。base：stand walk sit；arms 見 ARMS；o：{ seat 座面高, top 桌面高, … } */
export function createPerson({ G, id, faces, scale = 1, w = 1, seed = 1, sitSkirt = false }) {
  const g = new THREE.Group(), hips = new THREE.Group(), add = (p, n, m = clothMat) => { const geo = G[id + n]; if (!geo) return null; const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; p.add(q); return q; }; g.add(hips); add(hips, '_torso'); g.scale.setScalar(scale);
  const head = new THREE.Group(); head.position.set(0, .502, 0); hips.add(head); add(head, '_head', skinMat); const face = new THREE.Mesh(faces.geo[id][0], faces.mat); face.renderOrder = 1; face.receiveShadow = true; face.userData.st = 0; head.add(face);
  const skirt = add(g, '_skirt'), arms = [-1, 1].map(k => ({ k, u: add(g, '_uarm'), f: add(g, '_farm', skinMat), fist: add(g, '_fist', skinMat), hold: g.add(new THREE.Group()).children.at(-1), h: v3(k * .2, .9, .06), z: v3(0, 0, 1), grip: 0 })), legs = [-1, 1].map(k => ({ k, t: add(g, '_thigh'), s: add(g, '_shin'), f: add(g, '_foot'), p: v3(k * .1, .08, 0), pitch: 0, yaw: k * .14 }));
  const s = v3(), e = v3(), h = v3(), pole = v3(), z = v3(), B = [0, STAND, 0, 0, 0, 0], HD = [0, 0, 0], A = { b: [0, STAND, 0, 0, 0, 0], hd: [0, 0, 0], h: { 1: v3(), '-1': v3() }, z: { 1: v3(), '-1': v3() }, grip: { 1: 0, '-1': 0 }, f: { 1: [0, 0, 0, 0, 0], '-1': [0, 0, 0, 0, 0] } }, m4 = new THREE.Matrix4(), eul = new THREE.Euler(), wide = .5 + w * .5;
  const p = { group: g, id, base: 'stand', arms: 'relax', o: {}, look: null, talk: 0, joy: 0, speed: 0, phase: seed * .37, hands: { 1: arms[1].hold, '-1': arms[0].hold }, headNode: head, rate: 7, seed: seed * 3.71, time: 0, height: 1.72 * scale,
    /** 立刻擺好，不做過渡 */
    snap(t) { p.update(t, 0, true); },
    update(t, dt, now = false) {
      const T = t + p.seed, k = now ? 1 : 1 - Math.exp(-dt * p.rate), b = A.b, c = p.time += dt; b[0] = b[2] = b[3] = b[4] = b[5] = 0; b[1] = STAND; A.hd[0] = Math.sin(T * 1.6) * .008; A.hd[1] = Math.sin(T * .31) * .22 + Math.sin(T * .83) * .07; A.hd[2] = Math.sin(T * .5) * .03; A.grip[1] = A.grip[-1] = 0;
      BASE[p.base](p, A, T, dt); ARMS[p.arms](p, A, T, c, B[1]);
      if (p.talk && !p.o.keep) { const q = Math.sin(T * 2.3) * .05; A.h[-1].lerp(z.set(-.2 - q * .5, B[1] + .19 + q, .3 + q * .4), .8); A.z[-1].lerp(z.set(.3, .9, .3), .8); A.hd[0] += Math.sin(T * 3.1) * .04; A.hd[2] += Math.sin(T * 1.7) * .03; }
      if (p.look) { g.updateMatrixWorld(); h.copy(p.look).applyMatrix4(m4.copy(g.matrixWorld).invert()); const yaw = Math.atan2(h.x - B[0], h.z - B[2]) - B[4], y = clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -1.15, 1.15); if (Math.abs(yaw) < 2.4) { A.hd[1] = y; A.hd[0] += clamp(-Math.atan2(h.y - (B[1] + .66), Math.hypot(h.x, h.z)), -.5, .55); } }
      for (let i = 0; i < 6; i++) B[i] += (b[i] - B[i]) * k; for (let i = 0; i < 3; i++) HD[i] += (A.hd[i] - HD[i]) * (now ? 1 : 1 - Math.exp(-dt * 6));
      const br = Math.sin(T * 1.6); hips.position.set(B[0], B[1], B[2]); hips.rotation.set(B[3] + br * .005, B[4], B[5]); hips.updateMatrix(); head.rotation.set(HD[0], HD[1], HD[2]); if (skirt) { skirt.position.set(B[0], B[1], B[2]); skirt.rotation.set(sitSkirt ? 0 : p.speed * -.05 + Math.sin(p.phase * TAU) * .03 * p.speed, B[4] * .6, B[5] * .4 + Math.cos(p.phase * TAU) * .025 * p.speed); if (!sitSkirt) skirt.scale.z = 1 + Math.min(1.2, p.speed) * .22; }
      for (const a of arms) {
        a.h.lerp(A.h[a.k], k); a.z.lerp(A.z[a.k], k); s.set(a.k * .168 * w, .405 + br * .002, -.004).applyMatrix4(hips.matrix); pole.set(a.k * (p.o.out ?? .5), -.6, -.72); h.copy(a.h); elbow(e, s, h, L1, L2, pole); segment(a.u, s, e, a.z, -a.k); segment(a.f, e, h, a.z, -a.k);
        const grip = A.grip[a.k] || a.hold.children.length > 0; a.f.visible = !(grip && a.fist); if (a.fist) { a.fist.visible = grip; a.fist.position.copy(a.f.position); a.fist.quaternion.copy(a.f.quaternion); a.fist.scale.copy(a.f.scale); }
        a.hold.position.set(a.k * .036, .205, .0).applyQuaternion(a.f.quaternion).add(a.f.position); a.hold.quaternion.copy(a.f.quaternion).multiply(TURN[a.k]); // 手裡的東西：+Y 為拇指方向，+X 朝掌心外側
      }
      for (const l of legs) {
        const f = A.f[l.k], q = p.base === 'walk' ? 1 : k; l.p.x += (f[0] - l.p.x) * q; l.p.y += (f[1] - l.p.y) * q; l.p.z += (f[2] - l.p.z) * q; l.pitch += (f[3] - l.pitch) * q; l.yaw += (f[4] - l.yaw) * q; s.set(l.k * .088 * wide, -.03, 0).applyQuaternion(qq.setFromEuler(eul.set(0, B[4], B[5]))).add(hips.position); h.copy(l.p);
        if (l.t) { pole.set(l.k * .16 + Math.sin(l.yaw) * .6, .1, 1); elbow(e, s, h, T1, T2, pole); bone(l.t, s, e, pole); bone(l.s, e, h, pole); } if (l.f) { l.f.position.copy(h); l.f.rotation.set(l.pitch, l.yaw, 0, 'YXZ'); }
      }
      if ((p.wink = (p.wink ?? 2) - dt) < -.13) p.wink = 1.6 + Math.abs(Math.sin(T * 7.3)) * 3.2; setFace(face, faces.geo[id], p.joy > .3 ? JOY : p.talk && Math.sin(T * 13) + Math.sin(T * 7.7) > .1 ? TALK : p.wink < 0 ? BLINK : CALM);
    } };
  return p;
}
const TURN = { 1: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(1, 0, 0), v3(0, 0, 1), v3(0, -1, 0))), '-1': new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(-1, 0, 0), v3(0, 0, 1), v3(0, 1, 0))) };
/** 腿段：原點在近端、沿 −Y 伸展 */
function bone(m, a, b, hint) { ey.subVectors(a, b).normalize(); ez.copy(hint).addScaledVector(ey, -hint.dot(ey)).normalize(); ex.crossVectors(ey, ez); mm.makeBasis(ex, ey, ez); m.quaternion.setFromRotationMatrix(mm); m.position.copy(a); }

const set = (a, x, y, z) => a.set(x, y, z), foot = (A, k, x, y, z, pitch = 0, yaw = k * .14) => { const f = A.f[k]; f[0] = x; f[1] = y; f[2] = z; f[3] = pitch; f[4] = yaw; };
const BASE = {
  stand(p, A, T) { const q = Math.sin(T * .46); A.b[0] = q * .022; A.b[1] = STAND - .006 * Math.abs(q); A.b[4] = q * .05; A.b[5] = q * .014; for (const k of [-1, 1]) foot(A, k, k * .1, .08, k * .022); p.speed = 0; },
  /** 腳踩地的六成時間以身體速度往後走，所以不會滑步。p.speed 為公尺／秒 */
  walk(p, A, T, dt) {
    const v = Math.max(.05, p.speed), L = .74 + v * .4, reach = L * .3; p.phase += v * dt / L; for (const k of [-1, 1]) { const u = (p.phase + (k > 0 ? 0 : .5)) % 1; if (u < .6) { const s = u / .6, up = smooth(s, .62, 1); foot(A, k, k * .075, .08 + up * .055, lerp(reach, -reach, s), up * .5, k * .08); } else { const s = (u - .6) / .4; foot(A, k, k * .08, .135 + Math.sin(s * Math.PI) * .07 - s * .045, lerp(-reach, reach, s * s * (3 - 2 * s)), lerp(.55, -.28, s), k * .08); } }
    const a = p.phase * TAU; A.b[1] = STAND - .03 - Math.cos(a * 2) * .012; A.b[0] = Math.sin(a + .3) * .014; A.b[3] = .03 + v * .012; A.b[4] = Math.cos(a) * .06; A.b[5] = Math.sin(a) * .02; A.hd[1] *= .5; },
  sit(p, A, T) { const h = p.o.seat ?? .46, q = Math.sin(T * .4), f = p.o.feet ?? .08; A.b[1] = h + .115; A.b[2] = 0; A.b[3] = (p.o.lean ?? .04) + q * .012; A.b[4] = q * .05; A.b[5] = q * .012; for (const k of [-1, 1]) foot(A, k, k * (p.o.spread ?? .13), f, (p.o.reach ?? .37) + (k > 0 ? .03 : -.02), 0, k * .2); p.speed = 0; },
};
const ARMS = {
  relax(p, A, T, c, y) { const w = p.base === 'walk', a = p.phase * TAU; for (const k of [-1, 1]) if (p.base === 'sit') { set(A.h[k], k * .15, y + .1, .27); set(A.z[k], -k * .8, .3, .5); } else { const s = w ? Math.cos(a) * -k * (.1 + p.speed * .07) : 0; set(A.h[k], k * (.215 - Math.abs(s) * .1), y - .035 + Math.abs(s) * .2, .05 + s); set(A.z[k], -k * .15, .1, 1); } },
  belt(p, A, T, c, y) { set(A.h[1], .2, y + .07, .12); set(A.z[1], -.5, .5, .6); set(A.h[-1], -.2, y + .07, .12); set(A.z[-1], .5, .5, .6); },
  hip(p, A, T, c, y) { ARMS.relax(p, A, T, c, y); set(A.h[1], .19, y + .06, .03); set(A.z[1], -.3, .2, -1); },
  cross(p, A, T, c, y) { set(A.h[1], -.075, y + .225, .2); set(A.z[1], .1, 1, .2); set(A.h[-1], .085, y + .175, .225); set(A.z[-1], -.1, 1, .2); },
  /** 桌面或吧台：手擱在 top 上 */
  rest(p, A, T, c, y) { const h = p.o.top ?? .8, z = p.o.far ?? .36; for (const k of [-1, 1]) { set(A.h[k], k * .16, h + .035, z); set(A.z[k], -k, .2, .1); } },
  cards(p, A, T, c, y) { const h = p.o.top ?? .8, z = p.o.far ?? .3, q = Math.max(0, Math.sin(T * .7)) ** 12; set(A.h[1], .08, h + .15, z); set(A.z[1], .1, 1, -.25); set(A.h[-1], lerp(-.05, -.12, q), h + .16 - q * .1, z + q * .16); set(A.z[-1], .4, .9, .1); A.grip[1] = A.grip[-1] = 1; A.hd[0] = .3 - q * .1; },
  /** 舉杯喝：c 為累計時間，每 cycle 秒喝一次；o.sip 直接指定 0–1 的舉杯程度 */
  drink(p, A, T, c, y) { const n = p.o.cycle ?? 8.5, u = (c + p.seed) % n, q = p.o.sip ?? smooth(u, .2, .9) * (1 - smooth(u, 2.3, 3)), h = p.o.top ?? .8, z = p.o.far ?? .38; set(A.h[-1], lerp(-.2, -.13, q), lerp(h + .075, y + .565, q), lerp(z, .235, q)); set(A.z[-1], lerp(.1, .35, q), lerp(1, .42, q), lerp(.05, -.9, q)); if (p.o.free) { set(A.h[1], .19, y + .05, .1); set(A.z[1], -.4, .5, .7); } else { set(A.h[1], .17, h + .035, z - .02); set(A.z[1], -1, .25, .1); } A.b[3] -= q * .1; A.hd[0] -= q * .34; A.hd[1] *= 1 - q; A.grip[-1] = 1; },
  cheer(p, A, T, c, y) { const a = Math.abs(Math.sin(T * 5.2)), b = Math.abs(Math.sin(T * 5.2 + .9)); set(A.h[-1], -.27, y + .72 + a * .1, .1); set(A.z[-1], .3, .1, -1); if (p.o.one) ARMS.rest(p, { ...A, h: { 1: A.h[1], '-1': z0 }, z: { 1: A.z[1], '-1': z0 } }, T, c, y); else { set(A.h[1], .27, y + .68 + b * .1, .1); set(A.z[1], -.3, .1, -1); } A.grip[1] = A.grip[-1] = 1; A.hd[0] -= .1 + a * .06; if (p.base === 'stand') A.b[1] -= .02 * (1 - a); },
  clap(p, A, T, c, y) { const a = Math.abs(Math.sin(T * 8)) * .09; for (const k of [-1, 1]) { set(A.h[k], k * (.045 + a), y + .3, .24); set(A.z[k], -k * .1, 1, -.2); } A.hd[0] += Math.sin(T * 4) * .03; },
  wipe(p, A, T, c, y) { const h = p.o.top ?? 1.12, a = T * 2.6; set(A.h[-1], -.1 + Math.cos(a) * .13, h + .035, .37 + Math.sin(a) * .06); set(A.z[-1], 1, .15, .2); set(A.h[1], .24, h + .035, .3); set(A.z[1], -1, .2, .2); A.b[3] = .16; A.hd[0] = .26; A.b[5] += Math.cos(a) * .02; },
  polish(p, A, T, c, y) { const a = Math.sin(T * 5) * .4; set(A.h[1], .1, y + .3, .27); set(A.z[1], .1, 1, -.1); set(A.h[-1], -.05, y + .32 + a * .02, .29); set(A.z[-1], .5 + a, .7, .2); A.grip[1] = A.grip[-1] = 1; A.hd[0] = .22; },
  pour(p, A, T, c, y) { const q = p.o.pour ?? 1; set(A.h[1], .08, y + .16, .34); set(A.z[1], .1, 1, .1); set(A.h[-1], -.12, lerp(y + .2, y + .36, q), .4); set(A.z[-1], .2, 1, lerp(.1, -.4, q)); A.grip[1] = A.grip[-1] = 1; A.hd[0] = .3; },
  /** 彈琴：手在琴鍵上游走，拍子落在 o.beat（每秒幾拍） */
  piano(p, A, T, c, y) { const h = p.o.top ?? .78, b = (p.o.beat ?? 2.4) * Math.PI, hop = i => Math.abs(Math.sin(c * b + i)) * .03; for (const k of [-1, 1]) { set(A.h[k], k * .2 + Math.sin(c * (1.1 + k * .23)) * .13, h + .045 + hop(k > 0 ? 0 : 1.57), (p.o.far ?? .4) + hop(1) * .4); set(A.z[k], -k, .1, .15); } A.b[4] = Math.sin(c * .9) * .09; A.b[3] = .1 + Math.sin(c * b) * .012; A.b[5] = Math.sin(c * 1.3) * .03; A.hd[0] = .16 + Math.abs(Math.sin(c * b * .5)) * .09; },
  /** 投擲：o.k 0 預備 → 1 出手 → 2 收勢 */
  throw(p, A, T, c, y) { const k = p.o.k ?? 0, a = clamp(k, 0, 1), b = clamp(k - 1, 0, 1); set(A.h[-1], lerp(-.2, -.3, a) + b * .22, lerp(y + .22, y + .62, a) - b * .28, lerp(.2, -.12, a) + b * .62); set(A.z[-1], .2, lerp(1, .4, a), lerp(.2, -1, a) + b * 1.2); set(A.h[1], .2, y + .12, .24); set(A.z[1], -.4, .8, .3); A.b[4] = lerp(0, .5, a) - b * .9; A.b[3] = b * .12; A.grip[-1] = b > .35 ? 0 : 1; },
  shade(p, A, T, c, y) { set(A.h[-1], -.1, y + .66, .17); set(A.z[-1], .1, .2, 1); set(A.h[1], .2, y + .07, .12); set(A.z[1], -.5, .5, .6); A.hd[0] -= .1; },
  wave(p, A, T, c, y) { ARMS.relax(p, A, T, c, y); set(A.h[-1], -.3 + Math.sin(T * 7) * .06, y + .64, .12); set(A.z[-1], 1, .1, .1); },
  /** 角色自己的習慣動作：o.habit(A, T, q, y)，q 為 0–1 的動作程度 */
  habit(p, A, T, c, y) { ARMS.relax(p, A, T, c, y); p.o.habit(A, T, p.talk ? 0 : smooth(Math.sin(T * .37), .35, .75), y); },
  /** 攪鍋：長勺從右手伸到 o.pot（人物座標），順著鍋邊畫圈 */
  stir(p, A, T, c, y) { ARMS.relax(p, A, T, c, y); const q = p.o.pot, a = c * 1.9, x = q[0] + Math.cos(a) * .09, z = q[2] + Math.sin(a) * .09, f = p.o.far ?? .42; set(A.h[-1], -.1 + Math.cos(a) * .035, y + (p.o.up ?? .33) + Math.sin(a) * .015, f + Math.sin(a) * .035); set(A.z[-1], A.h[-1].x - x, A.h[-1].y - q[1], A.h[-1].z - z); A.z[-1].normalize(); set(A.h[1], .22, y + .06, .1); set(A.z[1], -.4, .5, .7); A.grip[-1] = 1; A.hd[0] = .3; A.hd[1] *= .5; A.b[3] = .06; },
  /** 持竿等魚：偶爾輕輕提一下 */
  fish(p, A, T, c, y) { const q = Math.max(0, Math.sin(T * .43)) ** 14; set(A.h[-1], -.1, y + .2 + q * .05, .36); set(A.z[-1], .05, .5 + q * .16, .86); set(A.h[1], .04, y + .1, .2); set(A.z[1], -.2, .5, .84); A.grip[-1] = A.grip[1] = 1; A.hd[0] = .16; A.hd[1] *= .7; },
  /** 補網：左手撐著網眼，右手拿梭子穿過去、拉緊 */
  mend(p, A, T, c, y) { const u = (c * .55) % 1, a = Math.sin(u * Math.PI * 2), b = smooth(u, .55, .8) * (1 - smooth(u, .86, 1)); set(A.h[1], .1, y + .2, .3); set(A.z[1], -.6, .7, .2); set(A.h[-1], -.03 - b * .22 + a * .04, y + .2 + b * .16 - a * .05, .33 - b * .06); set(A.z[-1], .5, .8, .3); A.grip[1] = 1; A.grip[-1] = 1; A.hd[0] = .42 - b * .12; A.hd[1] *= .3; },
  /** 拄著東西或扶欄杆：o.at 為左右手的位置 */
  hold(p, A, T, c, y) { ARMS.relax(p, A, T, c, y); for (const k of [-1, 1]) { const q = p.o.at?.[k]; if (q) { set(A.h[k], q[0], q[1], q[2]); set(A.z[k], q[3] ?? 0, q[4] ?? 1, q[5] ?? 0); A.grip[k] = 1; } } },
}, z0 = v3();
export const POSES = { BASE, ARMS };
