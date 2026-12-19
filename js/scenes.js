// GUNWOO IS RESIDENT 3D — 장면: 시작 화면 / 캐릭터 선택 / 로비(광장)
// 로비는 가운데 분수가 있는 화사한 광장이에요. 서버·데이터베이스 없이 브라우저 안에서만 동작합니다.
import * as THREE from 'three';
import { V, cube, mat, buildCharacter } from './voxel.js';
import { CHARS } from './data.js';

// ── 공용: 도트 텍스처
function pixelTexture(draw, size = 32) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  draw(g, size, rnd);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const specks = (base, cols, n) => (g, size, rnd) => { g.fillStyle = base; g.fillRect(0, 0, size, size); for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; g.fillRect((rnd() * size) | 0, (rnd() * size) | 0, 1, 1); } };
const TILE = () => pixelTexture((g, size, rnd) => { // 연한 베이지 돌바닥 (어긋난 벽돌 무늬)
  const h = size / 4;
  for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) {
    const x = k * size / 2 + (r % 2 ? size / 4 : 0);
    g.fillStyle = ['#f3ead8', '#ece0c8', '#f7f0e2', '#e8dcc2'][(r * 3 + k + 4) % 4]; g.fillRect(x, r * h, size / 2, h);
    g.fillStyle = '#d6c8aa'; g.fillRect(x, r * h, size / 2, 1); g.fillRect(x, r * h, 1, h);
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = rnd() < 0.5 ? '#e2d5ba' : '#fbf6ea'; g.fillRect((rnd() * size) | 0, (rnd() * size) | 0, 1, 1); }
});
const GRASS = () => pixelTexture(specks('#86cf5e', ['#7cc456', '#93d96a', '#74ba4f', '#9fe076'], 420));
function texMat(tex, rx, ry, color = '#ffffff') { tex.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: tex, color, roughness: 0.95 }); }
const lam = (c, opts = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...opts });

// ════════ 광장 (로비·시작·선택 화면이 함께 씀) ════════
// 가운데 분수(반지름 2.6), 바닥 반지름 PLAZA.r. 북쪽(−z) 끝에 탐사 출발 게이트.
export const PLAZA = { r: 15.5 };
function buildPlaza(scene, { shadows = true, stage = false } = {}) { // stage: 시작·선택 화면용(카메라 앞 남쪽 벤치·가로등 비움)
  scene.background = new THREE.Color('#9fd6ff');
  scene.fog = new THREE.Fog('#cfeaff', 30, 75);
  scene.add(new THREE.HemisphereLight(0xdff1ff, 0x9ccf73, 1.25));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.position.set(14, 22, 10);
  if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; }
  scene.add(sun);
  // 하늘에 뭉게구름 (복셀)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.3, d = 48 + (i % 3) * 6, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 16 + (i % 4) * 2.5, Math.sin(a) * d); g.rotation.y = -a; scene.add(g);
    cube(g, -30, 0, -10, 60, 10, 20, '#ffffff'); cube(g, -18, 8, -8, 30, 8, 16, '#ffffff'); cube(g, 4, 6, -7, 20, 7, 14, '#f4f9ff');
  }
  // 잔디 + 광장 바닥 + 바깥 테두리 + 안쪽 원형 무늬
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), texMat(GRASS(), 80, 80)); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.r + 1.2, 64), texMat(TILE(), 14, 14)); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; floor.receiveShadow = true; scene.add(floor);
  const edge = new THREE.Mesh(new THREE.RingGeometry(PLAZA.r + 1.2, PLAZA.r + 1.7, 64), lam('#c9b48e')); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.03; edge.receiveShadow = true; scene.add(edge);
  for (const [r0, r1, c] of [[3.6, 4.1, '#d8bf94'], [6.2, 6.5, '#e6a6a0'], [6.5, 6.8, '#d8bf94']]) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64), lam(c)); m.rotation.x = -Math.PI / 2; m.position.y = 0.035; m.receiveShadow = true; scene.add(m); }

  const solids = [], spots = [];
  const circle = (x, z, r) => solids.push({ c: true, x, z, r });
  const boxS = (x0, z0, x1, z1) => solids.push({ x0, z0, x1, z1 });

  // ── 분수: 큰 물받이 + 가운데 기둥 + 위 그릇 + 꼭대기 구슬, 물줄기는 입자로
  const F = new THREE.Group(); scene.add(F);
  const stone = lam('#f1ece2'), stone2 = lam('#d9d0c0'), water = new THREE.MeshStandardMaterial({ color: '#56c3ff', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#1d8fe0', emissiveIntensity: 0.25 });
  const add = (geo, m, y, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = cast; o.receiveShadow = true; F.add(o); return o; };
  add(new THREE.CylinderGeometry(2.75, 2.9, 0.55, 16), stone2, 0.275);
  add(new THREE.CylinderGeometry(2.45, 2.45, 0.56, 16), water, 0.29, false);
  add(new THREE.TorusGeometry(2.62, 0.16, 6, 16), stone, 0.58).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.42, 0.6, 1.5, 8), stone, 1.0);
  add(new THREE.CylinderGeometry(1.25, 0.7, 0.35, 12), stone2, 1.8);
  add(new THREE.CylinderGeometry(1.08, 1.08, 0.36, 12), water, 1.83, false);
  add(new THREE.CylinderGeometry(0.2, 0.3, 0.8, 8), stone, 2.3);
  add(new THREE.IcosahedronGeometry(0.26, 0), lam('#ffd45a', { metalness: 0.4, roughness: 0.35, emissive: '#7a5a00', emissiveIntensity: 0.3 }), 2.85);
  circle(0, 0, 2.95);
  spots.push({ id: 'fountain', x: 0, z: 3.4, r: 1.3, label: '🪙 분수에 동전 던지기' });
  // 물 입자: 꼭대기에서 솟는 물 + 위 그릇에서 넘치는 물
  const NP = 520, pp = new Float32Array(NP * 3), pv = new Float32Array(NP * 3);
  const spawn = i => {
    const top = i % 3 !== 0, a = Math.random() * Math.PI * 2;
    if (top) { const s = 0.5 + Math.random() * 0.55; pp.set([0, 3.0, 0], i * 3); pv.set([Math.cos(a) * s, 2.6 + Math.random() * 0.8, Math.sin(a) * s], i * 3); }
    else { pp.set([Math.cos(a) * 1.22, 1.98, Math.sin(a) * 1.22], i * 3); pv.set([Math.cos(a) * 0.55, 0.2, Math.sin(a) * 0.55], i * 3); }
  };
  for (let i = 0; i < NP; i++) { spawn(i); pp[i * 3 + 1] -= Math.random() * 2; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const drops = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xe8f7ff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })); F.add(drops);
  const ripples = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.58; m.userData.t = i / 4; F.add(m); return m; });

  // ── 나무 (초록·벚꽃) 링
  const tree = (x, z, pink) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; scene.add(g);
    cube(g, -1.5, 0, -1.5, 3, 18, 3, '#8a5a34');
    const L = pink ? ['#ffb8d2', '#ff9fc2', '#ffd0e0'] : ['#5bb348', '#4ea43d', '#6cc456'];
    cube(g, -9, 14, -9, 18, 10, 18, L[0]); cube(g, -7, 24, -7, 14, 6, 14, L[1]); cube(g, -4, 30, -4, 8, 4, 8, L[2]);
    cube(g, 6, 16, -4, 5, 6, 8, L[2]); cube(g, -11, 17, 0, 4, 5, 6, L[1]);
    circle(x, z, 0.45);
  };
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.12; if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.35) continue; tree(Math.cos(a) * 14.2, Math.sin(a) * 14.2, i % 2 === 0); }
  // ── 꽃밭 (분수 둘레 4곳)
  const FL = ['#ff5a7a', '#ffd23a', '#ff8ad8', '#8f7bff', '#ffffff', '#ff9a3c'];
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 5.0, z = Math.sin(a) * 5.0, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a; scene.add(g);
    cube(g, -6, 0, -12, 12, 3, 24, '#c9a27a'); cube(g, -5, 3, -11, 10, 0.6, 22, '#6b4a2e');
    for (let i = 0; i < 22; i++) { const fx = -4 + (i * 37 % 8), fz = -10 + (i * 53 % 20); cube(g, fx, 3.6, fz, 1, 2 + (i % 2), 1, '#3f9a3a'); cube(g, fx - 0.5, 5.4 + (i % 2), fz - 0.5, 2, 1.4, 2, FL[i % FL.length]); }
    boxS(x - 0.75, z - 0.75, x + 0.75, z + 0.75); // 대략적인 충돌
  }
  // ── 벤치 4개 (쉬면 마나 회복)
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2, x = Math.cos(a) * 8.6, z = Math.sin(a) * 8.6;
    if (k === 3) continue; // 북쪽은 게이트 길
    if (stage && k === 1) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a - Math.PI / 2; scene.add(g);
    cube(g, -9, 4, -2.5, 18, 1, 5, '#c7783a'); cube(g, -9, 5, -3, 18, 4, 1, '#b86a30');
    for (const lx of [-8, 7]) { cube(g, lx, 0, -2.5, 1, 4, 1, '#3a3f44'); cube(g, lx, 0, 1.5, 1, 4, 1, '#3a3f44'); }
    circle(x, z, 0.75);
    const ia = a; spots.push({ id: 'bench', x: Math.cos(ia) * 7.4, z: Math.sin(ia) * 7.4, r: 1.1, label: '🪑 벤치에 앉아 쉬기 (마나 회복)' });
  }
  // ── 가로등
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6, x = Math.cos(a) * 11, z = Math.sin(a) * 11;
    if (stage && z > 9) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    cube(g, -1, 0, -1, 2, 1, 2, '#2e3a46'); cube(g, -0.5, 1, -0.5, 1, 30, 1, '#2e3a46'); cube(g, -1.5, 30, -1.5, 3, 3, 3, '#fff2b0', '#ffd860'); cube(g, -2, 33, -2, 4, 1, 4, '#2e3a46');
    circle(x, z, 0.2);
  }
  // ── 탐사 출발 게이트 (북쪽)
  const gate = new THREE.Group(); gate.position.set(0, 0, -13.6); scene.add(gate);
  cube(gate, -22, 0, -3, 6, 34, 6, '#f1ece2'); cube(gate, 16, 0, -3, 6, 34, 6, '#f1ece2'); cube(gate, -24, 34, -4, 48, 6, 8, '#e0d6c4');
  cube(gate, -6, 40, -2, 12, 4, 4, '#b6ff3a', '#7fd11a');
  const portalMat = new THREE.MeshStandardMaterial({ color: '#b6ff3a', emissive: '#7fd11a', emissiveIntensity: 0.6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.4), portalMat); portal.position.set(0, 1.7, 0); gate.add(portal);
  boxS(-2.3, -14, -1.5, -13.2); boxS(1.5, -14, 2.3, -13.2); solids.push({ x0: -1.5, z0: -14.4, x1: 1.5, z1: -13.9 });
  spots.push({ id: 'gate', x: 0, z: -12.3, r: 1.4, label: '🚀 탐사 출발 게이트' });
  // ── 파티 게시판 (북동) · 옷장 부스 (북서)
  const board = new THREE.Group(); board.position.set(5.6, 0, -9.8); board.rotation.y = -0.45; scene.add(board);
  cube(board, -12, 0, -1, 2, 22, 2, '#8a5a34'); cube(board, 10, 0, -1, 2, 22, 2, '#8a5a34'); cube(board, -12, 8, -0.5, 24, 14, 1, '#b07a48');
  ['#ffffff', '#ffe27a', '#bfe6ff', '#ffc4d8', '#d6ffb0'].forEach((c, i) => cube(board, -10 + i * 4.2, 10 + (i % 2) * 5, 0.5, 3.4, 4, 0.3, c));
  cube(board, -12, 22, -1.5, 24, 2, 3, '#7a4c28');
  boxS(4.3, -10.6, 6.9, -9.2); spots.push({ id: 'board', x: 5.0, z: -8.6, r: 1.2, label: '📋 파티 게시판 (공개 파티 찾기)' });
  const booth = new THREE.Group(); booth.position.set(-5.6, 0, -9.8); booth.rotation.y = 0.45; scene.add(booth);
  cube(booth, -9, 0, -6, 18, 24, 12, '#7ec8ff'); cube(booth, -10, 24, -7, 20, 3, 14, '#ff7aa8');
  cube(booth, -6, 0, 6, 12, 18, 0.5, '#ffffff'); cube(booth, -5, 1, 6.5, 10, 16, 0.3, '#ffd6e6');
  cube(booth, -3, 19, 6.2, 6, 3, 0.4, '#ffd23a', '#c79a00');
  boxS(-6.8, -10.8, -4.4, -8.8); spots.push({ id: 'booth', x: -5.0, z: -8.4, r: 1.2, label: '👕 캐릭터 바꾸기' });
  // ── 광장 바깥 알록달록 집들
  const HC = ['#ffd6a5', '#bde0fe', '#ffc8dd', '#caffbf', '#fdffb6', '#e4c1f9', '#a0e7e5', '#ffadad'], RC = ['#e85d5d', '#4a7bd0', '#f08a24', '#3e9e6b'];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.26, d = 23 + (i % 2) * 3, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.rotation.y = -a - Math.PI / 2; scene.add(g);
    const w = 36 + (i % 3) * 8, h = 30 + (i % 4) * 8;
    cube(g, -w / 2, 0, -15, w, h, 30, HC[i % HC.length]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w / 10 * 0.78, 2.2, 4), lam(RC[i % RC.length])); roof.position.y = h / 10 + 1.1; roof.rotation.y = Math.PI / 4; roof.scale.z = 30 / w; roof.castShadow = true; g.add(roof);
    for (let wx = -w / 2 + 5; wx < w / 2 - 4; wx += 9) for (let wy = 8; wy < h - 6; wy += 11) cube(g, wx, wy, 15, 5, 6, 0.4, '#ffffff'), cube(g, wx + 1, wy + 1, 15.3, 3, 4, 0.3, '#6fb7e8');
    cube(g, -3, 0, 15, 6, 10, 0.5, '#8a5a34');
  }

  // 이동 충돌: 원(반지름 r)
  function blocked(x, z, r) {
    if (Math.hypot(x, z) > PLAZA.r - r) return true;
    for (const s of solids) {
      if (s.c) { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return true; }
      else { const cx = Math.max(s.x0, Math.min(x, s.x1)), cz = Math.max(s.z0, Math.min(z, s.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true; }
    }
    return false;
  }
  let gateGlow = 0;
  return {
    solids, spots, blocked, portal,
    openGate(sec) { gateGlow = sec; },
    update(t, dt) {
      for (let i = 0; i < NP; i++) {
        const k = i * 3; pv[k + 1] -= 6.5 * dt; pp[k] += pv[k] * dt; pp[k + 1] += pv[k + 1] * dt; pp[k + 2] += pv[k + 2] * dt;
        const r = Math.hypot(pp[k], pp[k + 2]);
        if ((pp[k + 1] < 2.0 && r < 1.1 && pv[k + 1] < 0 && i % 3 !== 0) || pp[k + 1] < 0.57) spawn(i);
      }
      pg.attributes.position.needsUpdate = true;
      for (const m of ripples) { m.userData.t = (m.userData.t + dt * 0.35) % 1; const s = 0.4 + m.userData.t * 2.0; m.scale.set(s, s, 1); m.material.opacity = 0.45 * (1 - m.userData.t); }
      if (gateGlow > 0) gateGlow -= dt;
      const want = gateGlow > 0 ? 1 : 0; portalMat.opacity += ((want ? 0.9 : 0.3 + Math.sin(t * 2) * 0.06) - portalMat.opacity) * Math.min(1, dt * 4);
      portalMat.emissiveIntensity = want ? 1.6 + Math.sin(t * 12) * 0.3 : 0.6;
    },
  };
}

// ════════ 시작 화면: 분수 앞에 모인 네 주민 ════════
export function makeStartScene() {
  const scene = new THREE.Scene(), P = buildPlaza(scene, { stage: true });
  const SPOT = { dorag: [2.2, 5.4], gtong: [3.6, 5.2], junchi: [5.1, 5.5], energy: [6.5, 5.0] };
  const chars = CHARS.map(c => { const ch = buildCharacter(c.id), [x, z] = SPOT[c.id]; ch.root.position.set(x, 0, z); ch.root.rotation.y = c.id === 'junchi' ? -0.9 : -0.12; scene.add(ch.root); return ch; });
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  return {
    scene, camera,
    update(t, dt) {
      P.update(t, dt);
      chars.forEach((c, i) => c.animate(t + i * 0.7, 'idle'));
      camera.position.set(2.0 + Math.sin(t * 0.12) * 0.4, 1.6 + Math.sin(t * 0.2) * 0.08, 12.2); camera.lookAt(2.0, 1.3, 3);
    },
  };
}

// ════════ 캐릭터 선택: 분수 앞 받침대 ════════
export function makeSelectScene() {
  const scene = new THREE.Scene(), P = buildPlaza(scene, { stage: true });
  const slots = CHARS.map((c, i) => {
    const x = -3.3 + i * 2.2, z = 6, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    cube(g, -7, 0, -7, 14, 2, 14, '#f1ece2'); cube(g, -6.5, 2, -6.5, 13, 0.6, 13, '#ffffff');
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.82, 32), new THREE.MeshBasicMaterial({ color: 0x7fd11a, transparent: true, opacity: 0 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.27; g.add(ring);
    const ch = buildCharacter(c.id); ch.root.position.y = 0.26; g.add(ch.root);
    return { g, ring, ch, x, z };
  });
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  let sel = 0, ang = 0;
  return {
    scene, camera, slots,
    setSelected(i) { sel = i; },
    spin(d) { ang += d; },
    pick(ray) { // 3D 캐릭터 클릭 → 번호
      let best = -1, bd = 1e9; slots.forEach((s, i) => { const p = new THREE.Vector3(s.x, 0.8, s.z), d = ray.distanceToPoint(p); if (d < 0.9 && d < bd) { bd = d; best = i; } }); return best;
    },
    update(t, dt) {
      P.update(t, dt);
      slots.forEach((s, i) => {
        const on = i === sel;
        s.ring.material.opacity += ((on ? 0.95 : 0) - s.ring.material.opacity) * 0.15;
        const sc = on ? 1.25 : 1; s.ch.root.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.15);
        const base = s.ch.id === 'junchi' ? -Math.PI / 2 : 0; // 준치는 원작처럼 옆모습부터
        s.ch.root.rotation.y = on ? base + ang + Math.sin(t * 0.7) * 0.2 : base + Math.sin(t * 0.6 + i) * 0.25;
        s.ch.animate(t + i, on && Math.sin(t * 1.3) > 0.6 ? 'walk' : 'idle');
      });
      const tx = slots[sel].x * 0.35;
      camera.position.set(tx, 1.5, 12.6); camera.lookAt(tx, 1.0, 6);
    },
  };
}

// ════════ 로비: 분수 광장 ════════
export function makeLobbyScene() {
  const scene = new THREE.Scene(), P = buildPlaza(scene);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 220);
  return { scene, camera, solids: P.solids, spots: P.spots, blocked: P.blocked, openGate: P.openGate, update: P.update };
}
