// GUNWOO IS RESIDENT 3D — 준비 단계: 우리 집 (60초 동안 아이템을 챙겨 마당의 벙커 해치에 던져 넣기)
// 그 다음 외계인 습격 컷씬: 벙커에 넣은 것만 무사하고 나머지는 모두 터져요.
import * as THREE from 'three';
import { cube } from './voxel.js';
import { makeItem, ITEM_IDS } from './items.js';

export const FLOORS = [0, 2.8, 5.6]; // 1층·2층·3층 바닥 높이
export const levelOf = y => y < 1.5 ? 0 : y < 4.3 ? 1 : 2;

export const HATCH = { x: 4.5, z: 8.6 };
const FENCE = { x0: -10, x1: 10, z0: -8, z1: 13 };
const WH = 2.6; // 벽 높이

export function makeHouseScene() {
  const scene = new THREE.Scene();
  const SKY = new THREE.Color('#9fd6ff'), RED = new THREE.Color('#5a1430');
  scene.background = SKY.clone(); scene.fog = new THREE.Fog('#cfeaff', 30, 80);
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x9ccf73, 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.3); sun.position.set(10, 18, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun);
  const lam = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true });
  const boxMesh = (parent, x0, y0, z0, x1, y1, z1, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), lam(c)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), lam('#86cf5e')); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const solids = [], destroy = []; // 충돌 상자, 컷씬에서 터질 것들
  const solid = (x0, z0, x1, z1) => solids.push({ x0, z0, x1, z1 });

  // ── 집: 바닥·벽(지붕 없이 위에서 들여다보는 단면) — 왼쪽 거실, 오른쪽 부엌·침실, 남쪽 현관
  const house = new THREE.Group(); scene.add(house);
  boxMesh(house, -7, 0, -6, 7, 0.06, 3, '#c8955c');
  for (let i = 0; i < 9; i++) boxMesh(house, -7, 0.061, -6 + i + 0.48, 7, 0.065, -6 + i + 0.52, '#a87644'); // 마루 줄
  boxMesh(house, -6.2, 0.07, -4.2, -2.6, 0.08, -1.2, '#7fb6e0'); // 러그
  const walls = [
    [-7.1, -6.1, 7.1, -5.9, '#f4e3c3'], [-7.1, -6.1, -6.9, 3.1, '#f4e3c3'], [6.9, -6.1, 7.1, 3.1, '#f4e3c3'],
    [-7.1, 2.9, -1, 3.1, '#f4e3c3'], [1, 2.9, 7.1, 3.1, '#f4e3c3'], [-0.1, -6, 0.1, -2, '#ffd9e0'],
  ];
  for (const [x0, z0, x1, z1, c] of walls) { destroy.push(boxMesh(house, x0, 0, z0, x1, WH, z1, c)); solid(x0, z0, x1, z1); }
  for (const x of [-4.5, 4.5]) destroy.push(boxMesh(house, x - 0.8, 1.1, 3.1, x + 0.8, 2.0, 3.14, '#8fd0ff')); // 창문
  destroy.push(boxMesh(house, -1.2, WH - 0.2, 2.85, 1.2, WH, 3.15, '#c77b45')); // 현관 위 상인방
  // 가구 (그룹 하나씩: 터질 때 따로따로)
  const furn = (x, z, w, d, build) => { const g = new THREE.Group(); g.position.set(x, 0, z); house.add(g); build(g); solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2); destroy.push(g); return g; };
  furn(-5, -5.3, 2.4, 0.9, g => { cube(g, -12, 0, -4.5, 24, 4, 9, '#5b8bd0'); cube(g, -12, 4, -4.5, 24, 5, 2.5, '#4a78ba'); cube(g, -12, 4, -4.5, 2.5, 3, 9, '#4a78ba'); cube(g, 9.5, 4, -4.5, 2.5, 3, 9, '#4a78ba'); });
  furn(-3.6, -2.4, 1.4, 0.9, g => { cube(g, -7, 4, -4.5, 14, 0.8, 9, '#a0683a'); for (const [a, b] of [[-6, -3.5], [5, -3.5], [-6, 2.5], [5, 2.5]]) cube(g, a, 0, b, 1, 4, 1, '#7a4c28'); });
  furn(-6.6, -1, 0.6, 2.2, g => { cube(g, -3, 0, -11, 6, 18, 22, '#8a5a34'); for (const y of [5, 10, 15]) cube(g, -3, y, -11, 6.2, 0.6, 22, '#6b4424'); });
  furn(-5.4, 1.9, 1.8, 0.6, g => { cube(g, -9, 0, -3, 18, 5, 6, '#3a3f44'); cube(g, -7, 5, -1, 14, 8, 1.2, '#1b2430'); cube(g, -6.4, 5.6, 0.25, 12.8, 6.8, 0.2, '#3b6ea8'); });
  furn(6.4, -5.5, 0.9, 0.9, g => { cube(g, -4.5, 0, -4.5, 9, 19, 9, '#e8eef3'); cube(g, 3, 9, 4.5, 0.8, 6, 0.6, '#9aa4ad'); cube(g, -4.5, 12, 4.5, 9, 0.3, 0.3, '#c5ced6'); });
  furn(4.2, -5.55, 2.6, 0.8, g => { cube(g, -13, 0, -4, 26, 9, 8, '#ffffff'); cube(g, -13, 9, -4, 26, 0.8, 8, '#7f8c8d'); cube(g, 3, 9.8, -2, 6, 0.5, 4, '#bdc3c7'); });
  furn(2.5, -2.8, 1.3, 1.3, g => { cube(g, -6.5, 7, -6.5, 13, 0.8, 13, '#e0b27a'); cube(g, -0.6, 0, -0.6, 1.2, 7, 1.2, '#a0683a'); for (const [a, b] of [[-9, -1.5], [7, -1.5]]) cube(g, a, 0, b, 2.5, 4.5, 3, '#c77b45'); });
  furn(5.9, -0.9, 1.7, 2.4, g => { cube(g, -8.5, 0, -12, 17, 4, 24, '#8a5a34'); cube(g, -8, 4, -11.5, 16, 2, 23, '#ffffff'); cube(g, -8, 6, -11.5, 16, 2, 5, '#f7c8d8'); cube(g, -8, 4.1, -3, 16, 2.2, 14.5, '#7ec8ff'); cube(g, -8.5, 0, -12, 17, 10, 1.5, '#6b4424'); });
  furn(3.0, 1.9, 1.2, 0.6, g => { cube(g, -6, 0, -3, 12, 10, 6, '#c77b45'); cube(g, -5, 3, 3, 4, 2, 0.3, '#f1c40f'); cube(g, 1, 3, 3, 4, 2, 0.3, '#f1c40f'); });

  // ── 2층(침실)·3층(다락방): 집 동쪽 바깥 계단탑으로 올라가요. 안에 있을 땐 내 층보다 위층은 숨겨서 들여다봐요.
  const upper = [null, new THREE.Group(), new THREE.Group()]; house.add(upper[1], upper[2]);
  const solidL = (lv, x0, z0, x1, z1) => solids.push({ x0, z0, x1, z1, lv });
  const WALLC = [null, '#dff0ff', '#ffe3b3'], FLOORC = [null, '#e0b27a', '#b98a5a'];
  for (const lv of [1, 2]) {
    const g = upper[lv], F = FLOORS[lv];
    boxMesh(g, -7.1, F - 0.14, -6.1, 7.1, F, 3.1, FLOORC[lv]);
    for (let i = 0; i < 9; i++) boxMesh(g, -7, F + 0.001, -6 + i + 0.48, 7, F + 0.005, -6 + i + 0.52, '#8a6a46');
    const gap = lv === 1 ? [-6.1, -4.4] : [1.9, 3.1]; // 계단탑과 이어지는 문
    const ws = [[-7.1, -6.1, 7.1, -5.9], [-7.1, -6.1, -6.9, 3.1], [-7.1, 2.9, 7.1, 3.1], lv === 1 ? [6.9, -4.4, 7.1, 3.1] : [6.9, -6.1, 7.1, 1.9]];
    for (const [x0, z0, x1, z1] of ws) { boxMesh(g, x0, F, z0, x1, F + WH, z1, WALLC[lv]); solidL(lv, x0, z0, x1, z1); }
    for (const x of [-4.5, 0, 4.5]) boxMesh(g, x - 0.8, F + 1.1, 3.1, x + 0.8, F + 2.0, 3.14, '#8fd0ff');
    boxMesh(g, 6.9, F + WH - 0.2, gap[0], 7.1, F + WH, gap[1], '#c77b45');
  }
  const furnL = (lv, x, z, w, d, build) => { const g = new THREE.Group(); g.position.set(x, FLOORS[lv], z); upper[lv].add(g); build(g); solidL(lv, x - w / 2, z - d / 2, x + w / 2, z + d / 2); destroy.push(g); return g; };
  // 2층: 큰 침대·옷장·책상·책장·장난감 상자
  boxMesh(upper[1], -3, 2.81, -3, 2, 2.82, 0.5, '#ffc8dd');
  furnL(1, -5, -4.6, 2.0, 2.4, g => { cube(g, -10, 0, -12, 20, 4, 24, '#8a5a34'); cube(g, -9.5, 4, -11.5, 19, 2, 23, '#ffffff'); cube(g, -9.5, 6, -11.5, 19, 2, 5, '#bde0fe'); cube(g, -9.5, 4.1, -3, 19, 2.2, 14.5, '#ffc83d'); cube(g, -10, 0, -12, 20, 10, 1.5, '#6b4424'); });
  furnL(1, -6.5, 1.4, 0.8, 2.0, g => { cube(g, -4, 0, -10, 8, 20, 20, '#c77b45'); cube(g, 4, 2, -9, 0.3, 16, 8.5, '#d8935a'); cube(g, 4, 2, 0.5, 0.3, 16, 8.5, '#d8935a'); cube(g, 4.3, 9, -1.2, 0.5, 2, 0.6, '#ffd84a'); cube(g, 4.3, 9, 0.6, 0.5, 2, 0.6, '#ffd84a'); });
  furnL(1, 3, -5.4, 1.6, 0.8, g => { cube(g, -8, 7, -4, 16, 0.8, 8, '#a0683a'); for (const [a, b] of [[-7.5, -3.5], [6.5, -3.5], [-7.5, 2.5], [6.5, 2.5]]) cube(g, a, 0, b, 1, 7, 1, '#7a4c28'); cube(g, -3, 7.8, -3, 6, 4, 0.6, '#1b2430'); cube(g, -2.6, 8.2, -2.35, 5.2, 3.2, 0.1, '#4aa8ff'); });
  furnL(1, 6.4, -1, 0.6, 2.0, g => { cube(g, -3, 0, -10, 6, 18, 20, '#8a5a34'); for (const y of [5, 10, 15]) cube(g, -3, y, -10, 6.2, 0.6, 20, '#6b4424'); for (let k = 0; k < 12; k++) cube(g, -3.2, 5.6 + Math.floor(k / 4) * 5, -9 + (k % 4) * 4.6, 1, 3.6, 3, ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f'][k % 4]); });
  furnL(1, 0, 1.9, 1.2, 0.8, g => { cube(g, -6, 0, -4, 12, 6, 8, '#4aa8ff'); cube(g, -6.2, 6, -4.2, 12.4, 1, 8.4, '#ffc83d'); });
  // 3층(다락방): 오래된 상자·트렁크·망원경·책상
  furnL(2, -5.5, -5, 1.6, 0.9, g => { cube(g, -8, 0, -4.5, 16, 6, 9, '#7a4c28'); cube(g, -8.2, 2.5, -4.7, 16.4, 0.8, 9.4, '#c9a46a'); cube(g, -1, 4, 4.5, 2, 2, 0.4, '#ffd84a'); });
  furnL(2, 5.6, 1.8, 1.4, 1.2, g => { cube(g, -7, 0, -6, 7, 6, 6, '#c9a46a'); cube(g, 0, 0, -6, 7, 5, 12, '#b08a52'); cube(g, -6, 6, -5, 6, 4, 5, '#d8b47a'); });
  furnL(2, -6.1, 1.9, 1.0, 1.0, g => { cube(g, -5, 0, -5, 10, 5, 10, '#b08a52'); cube(g, -4, 5, -4, 8, 4, 8, '#c9a46a'); });
  furnL(2, 3.2, -5.2, 0.7, 0.7, g => { for (const [a, b] of [[-3, -3], [2, -3], [0, 2]]) cube(g, a, 0, b, 0.6, 9, 0.6, '#3a3f44'); const tb = new THREE.Group(); tb.position.set(0, 1.0, 0); tb.rotation.x = -0.6; g.add(tb); cube(tb, -1, -1, -5, 2, 2, 10, '#e8eef3'); cube(tb, -1.2, -1.2, 5, 2.4, 2.4, 0.4, '#4aa8ff'); });
  furnL(2, -1, -5.3, 1.8, 0.8, g => { cube(g, -9, 7, -4, 18, 0.8, 8, '#8a5a34'); for (const [a, b] of [[-8.5, -3.5], [7.5, -3.5], [-8.5, 2.5], [7.5, 2.5]]) cube(g, a, 0, b, 1, 7, 1, '#6b4424'); cube(g, 4, 7.8, -2, 3, 4, 3, '#f3e2b0'); cube(g, 4.5, 11.8, -0.8, 2, 0.6, 0.6, '#ff9a3c', '#ffcc66'); });
  // 계단탑 (집 동쪽): 1층→2층 계단(서쪽 줄), 2층 층계참, 2층→3층 계단(동쪽 줄), 3층 층계참
  const tower = new THREE.Group(); house.add(tower);
  const TA = [7.1, 8.5], TB = [8.6, 9.8];
  for (let k = 0; k < 14; k++) { const z1 = 3 - k * 7.5 / 14, z0 = z1 - 7.5 / 14; boxMesh(tower, TA[0], 0, z0, TA[1], (k + 1) * 0.2, z1, k % 2 ? '#e0b27a' : '#d0a06a'); }
  for (let k = 0; k < 14; k++) { const z0 = -4.5 + k * 6.5 / 14, z1 = z0 + 6.5 / 14, top = 2.8 + (k + 1) * 0.2; boxMesh(tower, TB[0], top - 0.2, z0, TB[1], top, z1, k % 2 ? '#e0b27a' : '#d0a06a'); }
  boxMesh(tower, TB[0] + 0.05, 2.8, -4.5, TB[0] + 0.15, 5.4, 2, '#c9a46a'); // 계단 옆판
  boxMesh(tower, TA[0], 2.66, -6.1, TB[1], 2.8, -4.5, '#c8955c'); boxMesh(tower, TA[0], 5.46, 2, TB[1], 5.6, 3.1, '#c8955c');
  for (const [x, z, h] of [[9.75, -6.05, 2.66], [9.75, -4.55, 2.66], [9.75, 3.05, 5.46], [7.15, 3.05, 5.46], [9.75, 1.95, 5.46]]) boxMesh(tower, x - 0.08, 0, z - 0.08, x + 0.08, h, z + 0.08, '#8a5a34');
  boxMesh(tower, 8.5, 0, -4.5, 8.6, 2.66, 3, '#f4e3c3'); // 두 계단 사이 벽
  for (const [y, z0, z1] of [[2.8, -6.1, 3], [5.6, -4.5, 3.1]]) boxMesh(tower, 9.8, y, z0, 9.88, y + 0.9, z1, '#ffffff'); // 난간
  boxMesh(tower, TA[0], 5.6, 3.0, TB[1], 6.5, 3.08, '#ffffff'); boxMesh(tower, TA[0], 5.6, 1.92, TA[1], 6.5, 2.0, '#ffffff');
  solids.push({ x0: 9.8, z0: -6.3, x1: 10.1, z1: 3.2, lv: 'all' }, { x0: 7, z0: -6.4, x1: 10.1, z1: -6.05, lv: 'all' }, { x0: 8.5, z0: -4.5, x1: 8.6, z1: 2.0, lv: 'all' });
  solidL(2, 7, 3.0, 10, 3.1); solidL(2, 7, 1.92, 8.5, 2.0); solidL(1, 8.5, 2.0, 8.6, 3.1);
  function groundAt(x, z, y) { // 지금 높이에서 디딜 수 있는 가장 높은 바닥
    let best = 0; const cand = h => { if (h <= y + 0.55 && h > best) best = h; };
    if (x > -7.1 && x < 7.1 && z > -6.1 && z < 3.1) { cand(FLOORS[1]); cand(FLOORS[2]); }
    if (x >= TA[0] - 0.05 && x <= TA[1] && z > -4.5 && z <= 3.05) cand(Math.max(0, Math.min(2.8, 2.8 * (3 - z) / 7.5)));
    if (x >= TA[0] - 0.05 && x <= TB[1] && z >= -6.1 && z <= -4.5) cand(2.8);
    if (x >= TB[0] && x <= TB[1] && z > -4.5 && z < 2) cand(2.8 + 2.8 * (z + 4.5) / 6.5);
    if (x >= TA[0] - 0.05 && x <= TB[1] && z >= 2 && z <= 3.1) cand(5.6);
    return best;
  }
  for (const g of [tower, upper[1], upper[2]]) for (const o of g.children) { o.userData.h = true; if (!destroy.includes(o)) destroy.push(o); }
  house.children.forEach(o => { if (destroy.includes(o)) o.userData.h = true; });

  // ── 마당: 울타리 + 벙커 해치
  const yard = new THREE.Group(); scene.add(yard);
  for (let x = FENCE.x0; x <= FENCE.x1; x += 1) for (const z of [FENCE.z0, FENCE.z1]) destroy.push(boxMesh(yard, x - 0.06, 0, z - 0.06, x + 0.06, 0.9, z + 0.06, '#ffffff'));
  for (let z = FENCE.z0; z <= FENCE.z1; z += 1) for (const x of [FENCE.x0, FENCE.x1]) destroy.push(boxMesh(yard, x - 0.06, 0, z - 0.06, x + 0.06, 0.9, z + 0.06, '#ffffff'));
  for (const z of [FENCE.z0, FENCE.z1]) destroy.push(boxMesh(yard, FENCE.x0, 0.6, z - 0.03, FENCE.x1, 0.7, z + 0.03, '#ffffff'));
  for (const x of [FENCE.x0, FENCE.x1]) destroy.push(boxMesh(yard, x - 0.03, 0.6, FENCE.z0, x + 0.03, 0.7, FENCE.z1, '#ffffff'));
  boxMesh(yard, -1, 0.01, 3.1, 1, 0.03, 5.6, '#d8c9a8'); boxMesh(yard, -1, 0.01, 5.6, 3.4, 0.03, 7.4, '#d8c9a8'); // 디딤돌 길 → 해치
  const hatch = new THREE.Group(); hatch.position.set(HATCH.x, 0, HATCH.z); scene.add(hatch);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.22, 16), lam('#59616a')); ring.position.y = 0.11; ring.castShadow = ring.receiveShadow = true; hatch.add(ring);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.23, 16), new THREE.MeshBasicMaterial({ color: '#07080a' })); hole.position.y = 0.115; hatch.add(hole);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.22, -0.85); lidPivot.rotation.order = 'YXZ'; hatch.add(lidPivot); hatch.rotation.y = -Math.PI / 2; // 경첩이 동쪽
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16), lam('#8a9096')); lid.position.set(0, 0.06, 0.85); lid.castShadow = true; lidPivot.add(lid);
  cube(lid, -1, 0.6, -1, 2, 0.6, 2, '#e8c12a'); lidPivot.rotation.x = -1.75; // 열린 상태
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 4), new THREE.MeshStandardMaterial({ color: '#b6ff3a', emissive: '#7fd11a', emissiveIntensity: 0.8 })); arrow.rotation.x = Math.PI; hatch.add(arrow);
  solids.push({ c: true, x: HATCH.x, z: HATCH.z, r: 0.8 });
  // 이웃 집·나무 (컷씬에서 함께 터짐)
  const HC = ['#ffd6a5', '#bde0fe', '#ffc8dd', '#caffbf', '#e4c1f9'];
  [[-18, -4], [18, -2], [-17, 12], [17, 13], [0, -18], [-12, -18], [12, -19]].forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); destroy.push(g);
    boxMesh(g, -3, 0, -2.5, 3, 3.2 + (i % 3) * 0.6, 2.5, HC[i % HC.length]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2, 4), lam(['#e85d5d', '#4a7bd0', '#f08a24'][i % 3])); roof.position.y = 4.2 + (i % 3) * 0.6; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  });
  [[-12, 4], [12, 6], [-13, -9], [13, -10], [6, 16], [-6, 16]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); destroy.push(g);
    cube(g, -1.5, 0, -1.5, 3, 18, 3, '#8a5a34'); cube(g, -9, 14, -9, 18, 10, 18, '#5bb348'); cube(g, -6, 24, -6, 12, 6, 12, '#6cc456');
  });

  // ── 아이템 배치 (바닥 / 가구 위)
  const SPOTS = [[-5.6, -5.3, 0.41], [-4.4, -5.2, 0.41], [-3.9, -2.3, 0.49], [-3.2, -2.6, 0.49], [-6.6, -1.6, 1.06], [-6.6, -0.4, 0.56], [-5.4, 1.9, 0.51], [-2.0, -4.6, 0.08], [-1.4, 0.6, 0.06], [-4.8, -0.3, 0.08],
    [4.2, -5.5, 0.98], [5.0, -5.5, 0.98], [6.4, -4.7, 0.06], [2.3, -2.9, 0.78], [2.8, -2.6, 0.78], [5.6, -1.4, 0.62], [6.2, 0.0, 0.62], [3.0, 1.9, 1.0], [1.4, -4.8, 0.06], [4.0, 0.9, 0.06],
    [-3.0, 5.5, 0.0], [1.0, 11.2, 0.0], [-5.5, 10.5, 0.0], [7.5, 4.8, 0.0]];
  const SPOTS2 = [[-4.6, -4.6, 0.62], [-3.0, -1.0, 0.06], [3.2, -5.4, 0.78], [1.5, -2.0, 0.06], [5.0, 1.8, 0.06], [-1.0, 0.0, 0.06], [0, 1.9, 0.72], [-5.4, 0.6, 0.06]];
  const SPOTS3 = [[-5.5, -5.0, 0.62], [-1.6, -5.3, 0.78], [5.9, 1.9, 0.62], [-3.0, 0.0, 0.06], [2.0, -1.0, 0.06], [0.0, 2.0, 0.06], [5.0, -2.5, 0.06]];
  const items = [];
  const itemGroup = new THREE.Group(); scene.add(itemGroup);
  function resetItems() {
    itemGroup.clear(); items.length = 0;
    const all = [...SPOTS.map(s => [...s, 0]), ...SPOTS2.map(s => [...s, 1]), ...SPOTS3.map(s => [...s, 2])];
    const ids = all.map(() => ITEM_IDS[Math.floor(Math.random() * ITEM_IDS.length)]);
    const at = lv => { const c = all.map((s, i) => i).filter(i => all[i][3] === lv && !['bat', 'pan', 'pipe', 'map'].includes(ids[i])); return c[Math.floor(Math.random() * c.length)]; };
    ids[at(0)] = 'bat'; ids[at(1)] = 'pan'; ids[at(2)] = 'pipe'; ids[at(Math.random() < 0.5 ? 1 : 2)] = 'map'; // 지도는 2층이나 3층 어딘가
    all.forEach(([x, z, y, lv], i) => {
      const id = ids[i], m = makeItem(id), Y = FLOORS[lv] + y; m.position.set(x, Y, z); m.rotation.y = i * 1.3; itemGroup.add(m);
      items.push({ id, mesh: m, x, y: Y, z, lv, state: 'ground', vx: 0, vy: 0, vz: 0, by: null });
    });
  }

  function blocked(x, z, r, y = 0) {
    if (x < FENCE.x0 + r || x > FENCE.x1 - r || z < FENCE.z0 + r || z > FENCE.z1 - r) return true;
    const lv = levelOf(y);
    for (const s of solids) {
      if (s.lv !== 'all' && (s.lv || 0) !== lv) continue;
      if (s.c) { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return true; }
      else { const cx = Math.max(s.x0, Math.min(x, s.x1)), cz = Math.max(s.z0, Math.min(z, s.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true; }
    }
    return false;
  }
  // 봇 길찾기용: 방(거실 L / 부엌 R / 마당 out) 사이는 문을 거쳐서
  const region = (x, z) => z > 3.05 ? 'out' : x < 0 ? 'L' : 'R';
  function waypoint(bx, bz, tx, tz) {
    const rb = region(bx, bz), rt = region(tx, tz);
    if (rb === rt) return [tx, tz];
    if (rb === 'out') return (Math.abs(bx) > 0.45 || bz > 4.3) ? [0, 4.0] : [0, 1.6];
    if (rt === 'out') return (Math.abs(bx) > 0.45 || bz < 1.4) && bz < 2.6 ? [0, 1.8] : [0, 4.4];
    return bz < -1.4 ? [bx < 0 ? -0.7 : 0.7, -0.7] : [tx, tz];
  }

  // ── 던지기: 포물선으로 날아가 해치(반지름 1.1)에 떨어지면 저장
  let stashed = [], onStash = null;
  function throwItem(it, x, y, z, vx, vy, vz) { it.state = 'flying'; it.by = null; Object.assign(it, { x, y, z, vx, vy, vz }); it.mesh.visible = true; it.mesh.position.set(x, y, z); }
  function throwTo(it, x, y, z, tx, tz, T = 0.6) { throwItem(it, x, y, z, (tx - x) / T, (0.25 - y + 6 * T * T) / T, (tz - z) / T); }

  // ── 컷씬용
  const ufos = [], beams = [], fx = [], debris = [];
  const ufoMat = lam('#9aa4ad'), domeMat = new THREE.MeshStandardMaterial({ color: '#9dffb0', emissive: '#3dff6a', emissiveIntensity: 0.9, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.4, 0.6, 16), ufoMat); disc.castShadow = true; g.add(disc);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.position.y = 0.3; g.add(dome);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, l = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.25), new THREE.MeshBasicMaterial({ color: k % 2 ? '#ff4a6a' : '#ffe14a' })); l.position.set(Math.cos(a) * 2.1, -0.05, Math.sin(a) * 2.1); g.add(l); }
    g.userData = { home: new THREE.Vector3([-9, 0, 9][i], 13 + i, [-2, -8, 3][i]) }; ufos.push(g);
  }
  const beamMat = new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0.75, depthWrite: false });
  function boom(pos, color, big = 1) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb340', transparent: true, opacity: 0.95, depthWrite: false })); f.position.copy(pos); scene.add(f);
    const l = new THREE.PointLight(0xff8a2a, 30 * big, 14, 1.6); l.position.copy(pos); scene.add(l);
    fx.push({ f, l, t: 0, big });
    for (let k = 0; k < 10 * big; k++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), lam(k % 3 === 0 ? '#3a3a3a' : color)); d.position.copy(pos); d.castShadow = true; scene.add(d);
      debris.push({ d, v: new THREE.Vector3((Math.random() - 0.5) * 9, 4 + Math.random() * 7, (Math.random() - 0.5) * 9), r: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0), life: 3 });
    }
  }
  function colorOf(o) { let c = '#999999'; o.traverse(m => { if (m.isMesh && c === '#999999' && m.material.color) c = '#' + m.material.color.getHexString(); }); return c; }
  let cut = null;
  function startCutscene() {
    cut = { T: 0, queue: [], next: 0, shake: 0 };
    // 터질 차례: 마당 바깥 아이템 → 가구 → 벽 → 울타리 → 이웃
    const left = items.filter(it => it.state !== 'stashed');
    const q = [...left.map(it => it.mesh), ...destroy.filter(o => o.userData.h).sort(() => Math.random() - 0.5), ...destroy.filter(o => o.isMesh && o.parent === yard), ...destroy.filter(o => !o.isMesh && o.parent === scene)];
    cut.queue = q; setViewer(99, 99, 0);
    hatch.userData.closing = true;
    ufos.forEach((u, i) => { u.visible = true; u.position.set(u.userData.home.x * 3, 45 + i * 4, u.userData.home.z * 3 - 30); });
  }
  const tmp = new THREE.Vector3(), box = new THREE.Box3();
  function cutUpdate(dt, camera) {
    const c = cut; c.T += dt; const T = c.T;
    // 하늘이 붉게
    const k = Math.min(1, T / 2.2);
    scene.background.copy(SKY).lerp(RED, k); scene.fog.color.set('#cfeaff').lerp(new THREE.Color('#3a0c1e'), k);
    sun.intensity = 2.3 * (1 - k * 0.75); sun.color.set('#fff1d6').lerp(new THREE.Color('#ff6a4a'), k); hemi.intensity = 1.2 * (1 - k * 0.5);
    // 해치 닫힘
    lidPivot.rotation.x = Math.min(0, -1.75 + Math.max(0, T - 0.2) * 3); arrow.visible = false;
    // UFO 내려오기
    ufos.forEach((u, i) => { const h = u.userData.home, p = Math.min(1, Math.max(0, (T - 1.2 - i * 0.3) / 2.2)), e = 1 - (1 - p) ** 3; u.position.set(h.x * 3 + (h.x - h.x * 3) * e, 45 + i * 4 + (h.y - 45 - i * 4) * e, h.z * 3 - 30 + (h.z - h.z * 3 + 30) * e); u.rotation.y += dt * 2; });
    // 레이저 + 폭발 (3.6초부터)
    if (T > 3.6 && c.queue.length) {
      c.next -= dt;
      while (c.next <= 0 && c.queue.length) {
        const n = Math.min(c.queue.length, 2 + Math.floor(Math.random() * 3));
        for (let q = 0; q < n; q++) {
          const o = c.queue.shift(); if (!o.visible) continue;
          box.setFromObject(o); box.getCenter(tmp); o.visible = false;
          boom(tmp.clone(), colorOf(o), o.isMesh && o.parent === yard ? 0.4 : 1);
          const u = ufos[Math.floor(Math.random() * 3)], b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1, 6, 1, true), beamMat);
          const from = u.position.clone().add(new THREE.Vector3(0, -0.4, 0)), len = from.distanceTo(tmp);
          b.position.copy(from).lerp(tmp, 0.5); b.scale.y = len; b.lookAt(tmp); b.rotateX(Math.PI / 2); scene.add(b); beams.push({ b, t: 0.18 });
        }
        c.next += 0.16; c.shake = 0.35;
      }
    }
    for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i]; b.t -= dt; if (b.t <= 0) { scene.remove(b.b); beams.splice(i, 1); } }
    for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; const s = (0.4 + e.t * 5) * e.big; e.f.scale.setScalar(s); e.f.material.opacity = Math.max(0, 0.95 - e.t * 2); e.f.material.color.set(e.t < 0.15 ? '#fff4c0' : e.t < 0.3 ? '#ffb340' : '#5a5a5a'); e.l.intensity = Math.max(0, 30 * e.big * (1 - e.t * 2.5)); if (e.t > 0.5) { scene.remove(e.f, e.l); fx.splice(i, 1); } }
    for (let i = debris.length - 1; i >= 0; i--) { const d = debris[i]; d.v.y -= 14 * dt; d.d.position.addScaledVector(d.v, dt); d.d.rotation.x += d.r.x * dt; d.d.rotation.y += d.r.y * dt; if (d.d.position.y < 0.11) { d.d.position.y = 0.11; d.v.multiplyScalar(0.4); d.v.y = Math.abs(d.v.y) * 0.3; } d.life -= dt; if (d.life < 0 && T > 9) { scene.remove(d.d); debris.splice(i, 1); } }
    // 카메라: 넓게 돌면서, 폭발 때 흔들림
    c.shake = Math.max(0, c.shake - dt);
    const a = 0.75 + T * 0.05, R = 21 - Math.min(4, T * 0.4);
    camera.position.set(Math.sin(a) * R + (Math.random() - 0.5) * c.shake, 9.5 + (Math.random() - 0.5) * c.shake, Math.cos(a) * R + 2 + (Math.random() - 0.5) * c.shake);
    camera.lookAt(0, 1.5 + Math.min(2, T * 0.3), 1);
    return T;
  }

  function reset() {
    resetItems(); stashed = []; cut = null;
    scene.background.copy(SKY); scene.fog.color.set('#cfeaff'); sun.intensity = 2.3; sun.color.set('#fff1d6'); hemi.intensity = 1.2;
    destroy.forEach(o => { o.visible = true; }); ufos.forEach(u => { u.visible = false; });
    lidPivot.rotation.x = -1.75; arrow.visible = true;
    for (const d of debris) scene.remove(d.d); debris.length = 0; for (const e of fx) scene.remove(e.f, e.l); fx.length = 0; for (const b of beams) scene.remove(b.b); beams.length = 0;
  }
  reset();

  // 보는 사람 위치에 따라 위층 숨기기
  let vFloor = 0, vIn = false, vLv = 0;
  function setViewer(x, z, y) {
    vIn = x > -7.3 && x < 10 && z > -6.4 && z < 3.3; vLv = levelOf(y); vFloor = FLOORS[vLv];
    upper[1].visible = !vIn || vLv >= 1; upper[2].visible = !vIn || vLv >= 2;
    for (const it of items) if (it.state === 'ground') it.mesh.visible = !vIn || it.lv <= vLv;
  }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 220);
  return {
    groundAt, setViewer,
    scene, camera, solids, items, blocked, waypoint, throwItem, throwTo, reset, startCutscene, cutUpdate,
    spots: [{ id: 'hatch', x: HATCH.x, z: HATCH.z, r: 1.9, label: '🕳 벙커로 들어가기' }],
    get stashed() { return stashed; },
    set onStash(f) { onStash = f; },
    camOk: p => p.y > vFloor + 0.2,
    update(t, dt) {
      arrow.position.y = 1.6 + Math.sin(t * 4) * 0.15; arrow.rotation.y = t * 2;
      for (const it of items) {
        if (it.state === 'ground') { it.mesh.rotation.y += dt * 0.8; it.mesh.position.y = it.y + Math.max(0, Math.sin(t * 3 + it.x)) * 0.05; }
        else if (it.state === 'flying') {
          it.vy -= 12 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt; it.mesh.position.set(it.x, it.y, it.z); it.mesh.rotation.x += dt * 8;
          if (it.y <= 0.25 && it.vy < 0) {
            if (Math.hypot(it.x - HATCH.x, it.z - HATCH.z) < 1.1) { it.state = 'stashed'; it.mesh.visible = false; stashed.push(it.id); onStash?.(it, true); }
            else { it.state = 'ground'; it.y = 0; it.lv = 0; it.x = Math.max(FENCE.x0 + 0.3, Math.min(FENCE.x1 - 0.3, it.x)); it.z = Math.max(FENCE.z0 + 0.3, Math.min(FENCE.z1 - 0.3, it.z)); it.mesh.rotation.x = 0; it.mesh.position.set(it.x, 0, it.z); onStash?.(it, false); }
          }
        }
      }
    },
  };
}
