// 汲脈鎮的四位鎮民。身體與頭由 assets/bake-townsfolk.py 雕塑；五官畫在貼圖上，沿臉部曲面貼合，可眨眼與說話。+Z 為正前方。
import * as THREE from 'three';
import { loadParts, sculptMat } from './sculpted.js';

const G = await loadParts(new URL('./assets/townsfolk.glb', import.meta.url).href);
const mat = sculptMat({ bump: .0018, rep: 9 }), skinMat = sculptMat({ bump: .0005, rep: 10 }); mat.userData.shared = skinMat.userData.shared = true;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;
const FACE = {
  talia: { iris: '#3f7f9c', brow: '#33241d', lash: '#1d1412', lip: '#b0584c', tilt: .02, fem: 1 },
  baru: { iris: '#7a5a34', brow: '#7d7871', lash: '#2a1c14', lip: null, tilt: -.05, squint: .78, wide: 1.1 },
  oren: { iris: '#8a6a2a', brow: '#241b16', lash: '#1c130f', lip: '#a3604c', tilt: .07, squint: .8 },
  sia: { iris: '#6d9a3c', brow: '#4c5f3a', lash: '#22200f', lip: '#bb6654', tilt: -.03, fem: 1 },
};
const W = .136, H = .136, Y0 = .078, N = 512;
/** 2×2 圖集：左右＝睜眼／閉眼，上下＝閉口／張口 */
function faceTexture(o) {
  const c = document.createElement('canvas'); c.width = c.height = N * 2; const g = c.getContext('2d'), X = m => N / 2 + m / W * N, Y = y => N - (y - Y0) / H * N, S = N / W;
  for (const shut of [0, 1]) for (const open of [0, 1]) {
    g.save(); g.translate(shut * N, open * N); g.beginPath(); g.rect(0, 0, N, N); g.clip(); g.lineCap = 'round';
    for (const k of [-1, 1]) {
      const ex = X(k * .0355 * (o.wide || 1)), ey = Y(.157), w = .0162 * S, h = .0098 * S * (o.squint || 1) * (o.fem ? 1.12 : 1); g.save(); g.translate(ex, ey); g.scale(k, 1); g.rotate(-(o.tilt || 0));
      const lid = b => { g.moveTo(-w, h * .35); g.bezierCurveTo(-w * .55, -h * 1.05, w * .45, -h * 1.25, w * 1.04, -h * .05); if (b) { g.bezierCurveTo(w * .7, h * .85, -w * .4, h * 1.05, -w, h * .35); } };
      let s = g.createRadialGradient(0, 0, w * .4, 0, 0, w * 1.7); s.addColorStop(0, 'rgba(110,52,34,.34)'); s.addColorStop(1, 'rgba(110,52,34,0)'); g.fillStyle = s; g.scale(1, .72); g.beginPath(); g.arc(0, 0, w * 1.7, 0, TAU); g.fill(); g.scale(1, 1 / .72); // 眼窩陰影
      if (!shut) {
        g.save(); g.beginPath(); lid(1); g.closePath(); g.fillStyle = '#efe9e0'; g.fill(); g.clip(); const r = h * 1.02, iy = -h * .12; s = g.createRadialGradient(0, iy + r * .35, r * .1, 0, iy, r); s.addColorStop(0, '#fff'); s.addColorStop(.16, o.iris); s.addColorStop(.72, o.iris); s.addColorStop(1, '#130d09'); g.fillStyle = s; g.beginPath(); g.arc(0, iy, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.4; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * .45, iy + Math.sin(a) * r * .45); g.lineTo(Math.cos(a) * r * .85, iy + Math.sin(a) * r * .85); g.stroke(); }
        g.fillStyle = '#0b0705'; g.beginPath(); g.arc(0, iy, r * .4, 0, TAU); g.fill(); s = g.createLinearGradient(0, -h * 1.1, 0, h * .25); s.addColorStop(0, 'rgba(20,10,8,.72)'); s.addColorStop(1, 'rgba(20,10,8,0)'); g.fillStyle = s; g.fillRect(-w * 1.2, -h * 1.4, w * 2.4, h * 1.8); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(-r * .32 * k, iy - r * .38, r * .2, 0, TAU); g.arc(r * .34 * k, iy + r * .34, r * .1, 0, TAU); g.fill(); g.restore();
        g.strokeStyle = o.lash; g.lineWidth = o.fem ? 7.5 : 6; g.beginPath(); lid(0); g.stroke(); g.lineWidth = 2; g.globalAlpha = .55; g.beginPath(); g.moveTo(w * .95, h * .1); g.bezierCurveTo(w * .65, h * .92, -w * .3, h * 1.05, -w * .75, h * .62); g.stroke(); g.globalAlpha = .4; g.beginPath(); g.moveTo(-w * .7, -h * .95); g.quadraticCurveTo(w * .2, -h * 1.95, w * .98, -h * .78); g.stroke(); g.globalAlpha = 1;
        if (o.fem) { g.lineWidth = 4; for (const [a, b] of [[.78, .5], [.98, .3], [1.06, .05]]) { g.beginPath(); g.moveTo(w * a, -h * (.95 - a * .85) - h * .12); g.lineTo(w * (a + .24), -h * (b + .62)); g.stroke(); } }
      } else { g.strokeStyle = o.lash; g.lineWidth = 6; g.beginPath(); g.moveTo(-w, h * .3); g.quadraticCurveTo(0, h * 1, w * 1.04, h * .1); g.stroke(); g.lineWidth = 1.8; g.globalAlpha = .4; g.beginPath(); g.moveTo(-w * .7, -h * .4); g.quadraticCurveTo(0, -h * .1, w, -h * .5); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = o.brow; g.globalAlpha = .92; const by = -h * (o.squint ? 2.15 : 2.35), t = o.fem ? .2 : .36; g.beginPath(); g.moveTo(-w * .95, by + h * .28); g.quadraticCurveTo(w * .1, by - h * .5, w * 1.22, by + h * .3); g.quadraticCurveTo(w * .1, by - h * .5 + h * t * 2.2, -w * .92, by + h * (.28 + t * 1.5)); g.fill(); g.restore();
    }
    g.fillStyle = 'rgba(110,45,30,.5)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(X(k * .0055), Y(.1185), 4.5, 2.6, 0, 0, TAU); g.fill(); }
    if (o.lip) { const my = Y(.0955), mw = .0165 * S * (o.fem ? .92 : 1.06); if (open) { g.fillStyle = '#54201c'; g.beginPath(); g.moveTo(-mw * .72 + N / 2, my); g.quadraticCurveTo(N / 2, my - 7, N / 2 + mw * .72, my); g.quadraticCurveTo(N / 2, my + 30, N / 2 - mw * .72, my); g.fill(); g.fillStyle = '#e9e2d8'; g.fillRect(N / 2 - mw * .42, my - 1, mw * .84, 5); } g.fillStyle = o.lip; g.globalAlpha = o.fem ? .8 : .42; const lo = open ? 25 : 0; g.beginPath(); g.moveTo(N / 2 - mw * .8, my); g.quadraticCurveTo(N / 2 - mw * .3, my - 11, N / 2, my - 6); g.quadraticCurveTo(N / 2 + mw * .3, my - 11, N / 2 + mw * .8, my); g.quadraticCurveTo(N / 2, my + 2 - open * 7, N / 2 - mw * .8, my); g.fill(); g.beginPath(); g.moveTo(N / 2 - mw * .55, my + 2 + lo * .7); g.quadraticCurveTo(N / 2, my + 17 + lo, N / 2 + mw * .55, my + 2 + lo * .7); g.quadraticCurveTo(N / 2, my + 5 + lo, N / 2 - mw * .55, my + 2 + lo * .7); g.fill(); g.globalAlpha = .85; if (!open) { g.strokeStyle = '#5b241c'; g.lineWidth = 3; g.beginPath(); g.moveTo(N / 2 - mw, my - 1); g.quadraticCurveTo(N / 2, my + 5, N / 2 + mw, my - 1); g.stroke(); } g.globalAlpha = 1; }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(.5, .5); return t;
}
/** 把五官貼片沿臉部曲面壓上去；被瀏海蓋住的地方退回頭形的近似值 */
function facePatch(id) {
  const o = FACE[id], w = o.wide || 1, geo = new THREE.PlaneGeometry(W, H, 26, 26), p = geo.attributes.position, n = geo.attributes.normal, probe = new THREE.Mesh(G[id + '_head'], new THREE.MeshBasicMaterial()), ray = new THREE.Raycaster(), hits = []; probe.updateMatrixWorld();
  const ell = (x, y, a, b, c, cy, cz) => { const q = 1 - (x / a) ** 2 - ((y - cy) / b) ** 2; return q > 0 ? cz + c * Math.sqrt(q) : -.05; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + Y0 + H / 2, guess = Math.max(ell(x, y, .086 * w, .1, .098, .185, -.008), ell(x, y, .066 * w, .074, .066, .125, .024)) + .003; hits.length = 0; ray.set(v3(x, y, .4), v3(0, 0, -1)); probe.raycast(ray, hits); const h = hits.map(q => [Math.abs(q.point.z - guess), q]).sort((a, b) => a[0] - b[0])[0], on = h && h[0] < .016; p.setXYZ(i, x, y, (on ? h[1].point.z : guess) + .0009); const m = on ? h[1].normal || h[1].face.normal : v3(x * 6, (y - .15) * 3, 1).normalize(); n.setXYZ(i, m.x, m.y, m.z); }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: faceTexture(o), transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.renderOrder = 1; probe.material.dispose(); return m;
}
const ex = v3(), ey = v3(), ez = v3(), mm = new THREE.Matrix4();
/** 骨段沿 a→b，局部 +Z 朝 hint（手掌方向才穩定）；mirror 為左右鏡像 */
function segment(m, a, b, hint, mirror) { ey.subVectors(b, a).normalize(); ez.copy(hint).addScaledVector(ey, -hint.dot(ey)).normalize(); ex.crossVectors(ey, ez); mm.makeBasis(ex, ey, ez); m.quaternion.setFromRotationMatrix(mm); m.position.addVectors(a, b).multiplyScalar(.5); m.scale.x = mirror; }
/** 二骨關節：由肩、手與肘的外開方向求肘的位置 */
export function elbow(out, s, h, l1, l2, pole) { ey.subVectors(h, s); const d = Math.min(ey.length(), (l1 + l2) * .999); ey.normalize(); const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); ez.copy(pole).addScaledVector(ey, -pole.dot(ey)).normalize(); out.copy(s).addScaledVector(ey, a).addScaledVector(ez, Math.sqrt(Math.max(0, l1 * l1 - a * a))); h.copy(s).addScaledVector(ey, d); return out; }

// 每個人閒著時的習慣動作，取自角色卡；回傳 [手的位置, 拇指方向]，k=1 為角色左手
const IDLE = {
  talia: (k, t, q) => (k > 0 ? [v3(.13, 1.06 + Math.sin(t * .8) * .006, .2), v3(-.6, .8, .2)] : [v3(lerp(-.12, -.03, q), lerp(1.0, 1.1, q), lerp(.15, .25, q)), v3(.5, .7, .4)]), // 撥銅牌、看水位
  baru: (k, t, q) => (k > 0 ? [v3(.27, .98, .1), v3(-.4, .2, 1)] : [v3(lerp(-.29, -.13, q), lerp(.86, 1.16, q), lerp(.08, .27, q)), v3(.5, .8, .3)]), // 扠腰、抹手
  oren: (k, t, q) => (k > 0 ? [v3(.17, 1.12 + Math.abs(Math.sin(t * 1.6)) * .05 * q, .27), v3(.9, .1, .5)] : [v3(-.2, .97, .14), v3(.3, .3, 1)]), // 掂水囊的重量
  sia: (k, t, q) => (k > 0 ? [v3(.2, .8, .06), v3(-.2, .1, 1)] : [v3(lerp(-.2, -.24, q), lerp(.8, .92, q), lerp(.06, .26, q)), v3(.8, .2, .6)]), // 掌心朝下聽震動
};
export function createTownsfolk({ id = 'oren', short } = {}) {
  if (!G[id + '_body']) id = 'oren'; const g = new THREE.Group(), torso = new THREE.Group(), add = (p, n, m = mat) => { const q = new THREE.Mesh(G[id + n], m); q.castShadow = q.receiveShadow = true; p.add(q); return q; }, stout = id === 'baru' ? 1.09 : 1; g.add(torso); add(torso, '_body');
  const head = new THREE.Group(); head.position.set(0, 1.432, 0); torso.add(head); add(head, '_head', skinMat); const face = facePatch(id), map = face.material.map; head.add(face);
  const arms = [-1, 1].map(k => ({ k, u: add(torso, '_uarm'), f: add(torso, '_farm', skinMat), h: v3(...IDLE[id](k, 0, 0)[0]), z: v3(0, 0, 1) })), s = v3(), e = v3(), pole = v3(), seed = id.length * 3.7 + id.charCodeAt(1); let blink = 2, talkK = 0, last = 0;
  g.scale.setScalar({ talia: 1.02, baru: .97, oren: 1.05, sia: .99 }[id]);
  return { group: g, height: short ? 1.75 : 1.85, pose(t, talk) {
    const dt = Math.min(.1, Math.max(0, t - last)); last = t; talkK += (talk - talkK) * Math.min(1, dt * 5); const T = t + seed, breathe = Math.sin(T * 1.6), q = THREE.MathUtils.smoothstep(Math.sin(T * .37), .35, .75) * (1 - talkK), sway = Math.sin(T * .46);
    torso.rotation.set(breathe * .006 + talkK * .03, sway * .05 * (1 - talkK), sway * .012); torso.position.set(sway * .008, 0, 0); torso.scale.set(1 + breathe * .003, 1, 1 + breathe * .008);
    head.rotation.set(-.02 + breathe * .008 + (id === 'talia' ? q * .3 : id === 'sia' ? q * .22 : q * .12) + Math.sin(T * 3.1) * .035 * talkK, (Math.sin(T * .31) * .3 + Math.sin(T * .83) * .08) * (1 - talkK) * (1 - q), Math.sin(T * .5) * .03 + Math.sin(T * 1.7) * .03 * talkK - (id === 'sia' ? q * .16 : 0));
    if ((blink -= dt) < -.13) blink = 1.6 + Math.abs(Math.sin(T * 7.3)) * 3.2; const shut = blink < 0 || (id === 'sia' && q > .9), open = talkK > .5 && Math.sin(T * 13) + Math.sin(T * 7.7) > .1; map.offset.set(shut ? .5 : 0, open ? 0 : .5);
    for (const a of arms) { const [h, z] = IDLE[id](a.k, T, q); if (talkK > .01) { const beat = Math.sin(T * 2.3 + a.k) * .05, r = a.k < 0 ? 1 : .45; h.lerp(v3(a.k * (.19 + beat * .5), 1.12 + beat, .29 + beat * .4), talkK * r); z.lerp(v3(-a.k * .3, .9, .3), talkK * r); }
      const c = 1 - Math.exp(-dt * 7); a.h.lerp(h, c); a.z.lerp(z, c); s.set(a.k * .166 * stout, 1.335 + breathe * .003, -.004); pole.set(a.k * .55, -.55, -.75); const w = h.copy(a.h); elbow(e, s, w, .262, .25, pole); segment(a.u, s, e, a.z, a.k); segment(a.f, e, w, a.z, a.k); }
  } };
}
