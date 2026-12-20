// GUNWOO IS RESIDENT 3D — 준비 단계: 우리 집 (60초 동안 아이템을 챙겨 마당의 벙커 해치에 던져 넣기)
// 그 다음 외계인 습격 컷씬: 벙커에 넣은 것만 무사하고 나머지는 모두 터져요.
import * as THREE from 'three';
import { cube, buildEnemy } from './voxel.js';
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

  // ── 집: 실제 집처럼 방으로 나눈 3층집 (지붕은 밖에서 볼 때만, 안에 들어오면 위층·지붕을 걷어 내고 들여다봐요)
  //   1층: 거실(서) · 현관 복도(가운데) · 부엌·식당(북동) · 화장실(남동)
  //   2층: 안방 · 서재 · 복도 · 욕실 · 아이 방      3층(다락): 다락방 · 창고 · 층계참
  const house = new THREE.Group(); scene.add(house);
  const upper = [house, new THREE.Group(), new THREE.Group()]; house.add(upper[1], upper[2]);
  const solidL = (lv, x0, z0, x1, z1) => solids.push({ x0, z0, x1, z1, lv });
  const EXT = ['#f4e3c3', '#f4e3c3', '#f0dcb8'], INT = '#fffaf0';
  // 벽: 축을 따라 문 구멍(gaps)을 뚫고, 문 위에는 상인방
  function wall(lv, x0, z0, x1, z1, c, gaps = []) {
    const F = FLOORS[lv], g = upper[lv], ax = (x1 - x0) > (z1 - z0), a0 = ax ? x0 : z0, a1 = ax ? x1 : z1;
    let p = a0; const segs = [];
    for (const [g0, g1] of [...gaps].sort((a, b) => a[0] - b[0])) {
      if (g0 > p) segs.push([p, g0]);
      destroy.push(ax ? boxMesh(g, g0, F + WH - 0.4, z0, g1, F + WH, z1, '#c77b45') : boxMesh(g, x0, F + WH - 0.4, g0, x1, F + WH, g1, '#c77b45'));
      p = g1;
    }
    if (p < a1) segs.push([p, a1]);
    for (const [s0, s1] of segs) {
      destroy.push(ax ? boxMesh(g, s0, F, z0, s1, F + WH, z1, c) : boxMesh(g, x0, F, s0, x1, F + WH, s1, c));
      ax ? solidL(lv, s0, z0, s1, z1) : solidL(lv, x0, s0, x1, s1);
    }
  }
  const win = (lv, side, a, w = 1.4) => { // 바깥벽 창문
    const F = FLOORS[lv], g = upper[lv], y0 = F + 1.0, y1 = F + 2.0;
    const m = side === 'S' ? boxMesh(g, a - w / 2, y0, 3.06, a + w / 2, y1, 3.1, '#8fd0ff') : side === 'N' ? boxMesh(g, a - w / 2, y0, -6.1, a + w / 2, y1, -6.06, '#8fd0ff')
      : side === 'W' ? boxMesh(g, -7.1, y0, a - w / 2, -7.06, y1, a + w / 2, '#8fd0ff') : boxMesh(g, 7.06, y0, a - w / 2, 7.1, y1, a + w / 2, '#8fd0ff');
    destroy.push(m);
  };
  const floorPatch = (lv, x0, z0, x1, z1, c, tile) => {
    const F = FLOORS[lv] + (lv ? 0.002 : 0.062), g = upper[lv];
    const m = boxMesh(g, x0, F, z0, x1, F + 0.004, z1, c); m.castShadow = false; m.userData.small = true;
    if (tile) { // 타일: 2색 체크 텍스처 한 장
      const cv = document.createElement('canvas'); cv.width = cv.height = 2; const gx = cv.getContext('2d');
      gx.fillStyle = c; gx.fillRect(0, 0, 2, 2); gx.fillStyle = tile; gx.fillRect(0, 0, 1, 1); gx.fillRect(1, 1, 1, 1);
      const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set((x1 - x0), (z1 - z0)); tex.colorSpace = THREE.SRGBColorSpace;
      m.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
    }
  };
  const furnL = (lv, x, z, w, d, build, rot = 0) => { const g = new THREE.Group(); g.position.set(x, FLOORS[lv], z); g.rotation.y = rot; upper[lv].add(g); build(g); solidL(lv, x - w / 2, z - d / 2, x + w / 2, z + d / 2); destroy.push(g); return g; };
  const deco = (lv, x, z, build, rot = 0) => { const g = new THREE.Group(); g.position.set(x, FLOORS[lv], z); g.rotation.y = rot; upper[lv].add(g); build(g); destroy.push(g); return g; };
  // 바닥판 (2·3층)
  for (const lv of [1, 2]) { boxMesh(upper[lv], -7.1, FLOORS[lv] - 0.14, -6.1, 7.1, FLOORS[lv], 3.1, '#c8955c').userData.slab = true; }
  boxMesh(house, -7, 0, -6, 7, 0.06, 3, '#c8955c');
  for (const lv of [0, 1, 2]) for (let i = 0; i < 9; i++) boxMesh(upper[lv], -7, FLOORS[lv] + (lv ? 0.001 : 0.061), -6 + i + 0.48, 7, FLOORS[lv] + (lv ? 0.003 : 0.064), -6 + i + 0.52, '#a87644').userData.small = true;

  // ━━ 1층
  floorPatch(0, -1.44, -5.94, 6.94, -1.56, '#ffffff', '#d6e2ea');   // 부엌 타일
  floorPatch(0, 3.56, -1.44, 6.94, 2.94, '#ffffff', '#bfe3f5');     // 화장실 타일
  floorPatch(0, -1.44, -1.44, 3.44, 2.94, '#e8d6b0');              // 현관 복도
  floorPatch(0, -6.2, -4.4, -2.6, -2.2, '#7fb6e0');                // 거실 러그
  boxMesh(house, -1, 0.065, 2.2, 1, 0.08, 2.94, '#8a6a46');          // 현관 매트
  wall(0, -7.06, -6.06, 7.06, -5.94, EXT[0]); wall(0, -7.06, -6, -6.94, 3, EXT[0]); wall(0, 6.94, -6, 7.06, 3, EXT[0]);
  wall(0, -7.06, 2.94, 7.06, 3.06, EXT[0], [[-1, 1]]);
  wall(0, -1.56, -5.94, -1.44, 2.94, INT, [[-4.5, -3.3], [-0.2, 1.2]]);
  wall(0, -1.44, -1.56, 6.94, -1.44, INT, [[0, 1.3]]);
  wall(0, 3.44, -1.44, 3.56, 2.94, '#dff3fb', [[0.3, 1.5]]);
  win(0, 'S', -4.3); win(0, 'S', 5.2, 1.0); win(0, 'N', -4.3); win(0, 'N', 3.5); win(0, 'W', -2.5); win(0, 'W', 1.2);
  // 거실
  furnL(0, -4.3, -5.4, 2.4, 0.9, g => { cube(g, -12, 0, -4.5, 24, 4, 9, '#5b8bd0'); cube(g, -12, 4, -4.5, 24, 5, 2.5, '#4a78ba'); cube(g, -12, 4, -4.5, 2.5, 3, 9, '#4a78ba'); cube(g, 9.5, 4, -4.5, 2.5, 3, 9, '#4a78ba'); cube(g, -8, 4, -1.5, 5, 3, 2, '#ffc83d'); });
  furnL(0, -4.3, -3.3, 1.4, 0.9, g => { cube(g, -7, 4, -4.5, 14, 0.8, 9, '#a0683a'); for (const [a, b] of [[-6, -3.5], [5, -3.5], [-6, 2.5], [5, 2.5]]) cube(g, a, 0, b, 1, 4, 1, '#7a4c28'); });
  furnL(0, -4.3, -0.6, 1.8, 0.6, g => { cube(g, -9, 0, -3, 18, 5, 6, '#3a3f44'); cube(g, -7, 5, -1, 14, 8, 1.2, '#1b2430'); cube(g, -6.4, 5.6, -1.25, 12.8, 6.8, 0.2, '#3b6ea8'); }, Math.PI);
  furnL(0, -6.6, 1.3, 0.6, 2.2, g => { cube(g, -3, 0, -11, 6, 18, 22, '#8a5a34'); for (const y of [5, 10, 15]) cube(g, -3, y, -11, 6.2, 0.6, 22, '#6b4424'); for (let k = 0; k < 12; k++) cube(g, 1.8, 5.6 + Math.floor(k / 4) * 5, -10 + (k % 4) * 5, 1, 3.6, 3, ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f'][k % 4]); });
  furnL(0, -2.2, 2.4, 0.5, 0.5, g => { cube(g, -2, 0, -2, 4, 3, 4, '#c77b45'); cube(g, -3, 3, -3, 6, 6, 6, '#5bb348'); cube(g, -2, 9, -2, 4, 3, 4, '#6cc456'); });
  // 부엌·식당
  furnL(0, 6.4, -5.5, 0.9, 0.9, g => { cube(g, -4.5, 0, -4.5, 9, 19, 9, '#e8eef3'); cube(g, -4.2, 9, 4.5, 0.8, 6, 0.6, '#9aa4ad'); cube(g, -4.5, 12, 4.5, 9, 0.3, 0.3, '#c5ced6'); });
  furnL(0, 3.9, -5.55, 3.2, 0.8, g => { cube(g, -16, 0, -4, 32, 9, 8, '#ffffff'); cube(g, -16, 9, -4, 32, 0.8, 8, '#7f8c8d'); cube(g, 2, 9.8, -2, 6, 0.5, 4, '#bdc3c7'); cube(g, 4.5, 9.8, -3.5, 0.6, 4, 0.6, '#9aa4ad'); for (let k = 0; k < 4; k++) cube(g, -15 + k * 8, 3, 4, 7, 5, 0.2, '#e8eef3'); cube(g, -16, 16, -4, 32, 6, 4, '#f4e3c3'); });
  furnL(0, 1.2, -5.55, 1.2, 0.8, g => { cube(g, -6, 0, -4, 12, 9, 8, '#3a3f44'); cube(g, -6, 9, -4, 12, 0.4, 8, '#1b1b1b'); for (const [a, b] of [[-3.5, -2], [1.5, -2], [-3.5, 1], [1.5, 1]]) cube(g, a, 9.4, b, 2, 0.3, 2, '#e74c3c'); cube(g, -5, 2, 4, 10, 5, 0.3, '#1b2430'); });
  furnL(0, 2.2, -3.4, 1.3, 1.3, g => { cube(g, -6.5, 7, -6.5, 13, 0.8, 13, '#e0b27a'); cube(g, -0.6, 0, -0.6, 1.2, 7, 1.2, '#a0683a'); for (const [a, b] of [[-9, -1.5], [7, -1.5]]) cube(g, a, 0, b, 2.5, 4.5, 3, '#c77b45'); cube(g, -1, 7.8, -1, 2, 2, 2, '#ff7a8a'); });
  // 화장실
  furnL(0, 6.25, 1.7, 1.3, 2.3, g => { cube(g, -6.5, 0, -11.5, 13, 5.5, 23, '#ffffff'); cube(g, -5.5, 1.5, -10.5, 11, 4.2, 21, '#8fd0ff'); cube(g, 4, 5.5, 9, 1, 3, 1, '#bdc3c7'); });
  furnL(0, 4.1, -1.05, 0.6, 0.7, g => { cube(g, -2.5, 0, -1.5, 5, 4, 5, '#ffffff'); cube(g, -2.8, 4, -1.8, 5.6, 0.5, 5.6, '#e8eef3'); cube(g, -3, 4, -3.5, 6, 6, 2, '#ffffff'); });
  furnL(0, 5.3, -1.2, 0.8, 0.5, g => { cube(g, -1, 0, -1, 2, 8, 2, '#ffffff'); cube(g, -4, 8, -2.5, 8, 1.2, 5, '#ffffff'); cube(g, -2.5, 8.6, -1.5, 5, 0.7, 3, '#8fd0ff'); cube(g, -3, 12, -2.6, 6, 7, 0.2, '#cfeaff'); });
  deco(0, 3.75, 2.2, g => { cube(g, -1, 10, -4, 0.5, 0.5, 8, '#bdc3c7'); cube(g, -1.2, 6, -3.5, 0.4, 4, 7, '#ff9a3c'); });
  // 현관 복도
  furnL(0, 2.9, 2.55, 1.0, 0.5, g => { cube(g, -5, 0, -2.5, 10, 5, 5, '#a0683a'); cube(g, -4, 5, -1.5, 3, 1, 2.5, '#e74c3c'); cube(g, 0.5, 5, -1.5, 3, 1, 2.5, '#2c3e50'); });
  furnL(0, -1.0, -1.0, 0.4, 0.4, g => { cube(g, -0.5, 0, -0.5, 1, 17, 1, '#6b4424'); cube(g, -3, 15, -0.5, 6, 0.6, 1, '#6b4424'); cube(g, -3, 11, -1, 2, 4, 2, '#4a78ba'); });

  // ━━ 2층 (계단탑 → 북동쪽 문)
  floorPatch(1, 3.56, -2.94, 6.94, -0.06, '#ffffff', '#bfe3f5');   // 욕실 타일
  floorPatch(1, -6.0, -5.2, -3.6, -3.0, '#ffc8dd');                // 안방 러그
  floorPatch(1, 4.0, 0.5, 6.4, 2.5, '#caffbf');                    // 아이 방 러그
  wall(1, -7.06, -6.06, 7.06, -5.94, EXT[1]); wall(1, -7.06, -6, -6.94, 3, EXT[1]); wall(1, -7.06, 2.94, 7.06, 3.06, EXT[1]);
  wall(1, 6.94, -6, 7.06, 3, EXT[1], [[-6, -4.4]]);
  wall(1, 1.44, -5.94, 1.56, 2.94, INT, [[-4.6, -3.4], [0.5, 1.7]]);
  wall(1, -6.94, -1.06, 1.44, -0.94, INT);
  wall(1, 3.56, -3.06, 6.94, -2.94, '#dff3fb');
  wall(1, 3.44, -2.94, 3.56, 2.94, INT, [[-2.0, -0.8], [1.0, 2.2]]);
  wall(1, 3.56, -0.06, 6.94, 0.06, INT);
  win(1, 'S', -4.3); win(1, 'S', -0.8, 1.0); win(1, 'S', 5.2, 1.0); win(1, 'N', -4.3); win(1, 'N', 4.5); win(1, 'W', -3.5); win(1, 'W', 1.0); win(1, 'E', 1.5, 1.0);
  // 안방
  furnL(1, -4.8, -4.6, 2.0, 2.4, g => { cube(g, -10, 0, -12, 20, 4, 24, '#8a5a34'); cube(g, -9.5, 4, -11.5, 19, 2, 23, '#ffffff'); cube(g, -9.5, 6, -11.5, 19, 2, 5, '#bde0fe'); cube(g, -9.5, 4.1, -3, 19, 2.2, 14.5, '#ffc83d'); cube(g, -10, 0, -12, 20, 10, 1.5, '#6b4424'); });
  furnL(1, -2.6, -5.6, 0.6, 0.6, g => { cube(g, -3, 0, -3, 6, 5, 6, '#a0683a'); cube(g, -1, 5, -1, 2, 3, 2, '#ffd84a', '#ffcc66'); });
  furnL(1, 0.4, -2.0, 1.6, 0.7, g => { cube(g, -8, 0, -3.5, 16, 20, 7, '#c77b45'); cube(g, -7.5, 2, 3.5, 7, 16, 0.3, '#d8935a'); cube(g, 0.5, 2, 3.5, 7, 16, 0.3, '#d8935a'); cube(g, -1.2, 9, 3.8, 0.6, 2, 0.5, '#ffd84a'); cube(g, 0.6, 9, 3.8, 0.6, 2, 0.5, '#ffd84a'); });
  // 서재
  furnL(1, -2.5, 2.45, 1.6, 0.8, g => { cube(g, -8, 7, -4, 16, 0.8, 8, '#a0683a'); for (const [a, b] of [[-7.5, -3.5], [6.5, -3.5], [-7.5, 2.5], [6.5, 2.5]]) cube(g, a, 0, b, 1, 7, 1, '#7a4c28'); cube(g, -3, 7.8, 0, 6, 4, 0.6, '#1b2430'); cube(g, -2.6, 8.2, -0.05, 5.2, 3.2, 0.1, '#4aa8ff'); }, Math.PI);
  furnL(1, -6.6, 1.0, 0.6, 2.0, g => { cube(g, -3, 0, -10, 6, 18, 20, '#8a5a34'); for (const y of [5, 10, 15]) cube(g, -3, y, -10, 6.2, 0.6, 20, '#6b4424'); for (let k = 0; k < 12; k++) cube(g, 1.8, 5.6 + Math.floor(k / 4) * 5, -9 + (k % 4) * 4.6, 1, 3.6, 3, ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f'][k % 4]); });
  deco(1, -2.5, 1.5, g => { cube(g, -2, 0, -2, 4, 4, 4, '#2c3e50'); cube(g, -2, 4, 1.5, 4, 5, 0.6, '#2c3e50'); });
  // 욕실
  furnL(1, 6.3, -2.6, 0.6, 0.7, g => { cube(g, -2.5, 0, -1.5, 5, 4, 5, '#ffffff'); cube(g, -2.8, 4, -1.8, 5.6, 0.5, 5.6, '#e8eef3'); cube(g, -3, 4, -3.5, 6, 6, 2, '#ffffff'); });
  furnL(1, 4.4, -2.7, 0.8, 0.5, g => { cube(g, -1, 0, -1, 2, 8, 2, '#ffffff'); cube(g, -4, 8, -2.5, 8, 1.2, 5, '#ffffff'); cube(g, -2.5, 8.6, -1.5, 5, 0.7, 3, '#8fd0ff'); cube(g, -3, 12, -2.6, 6, 7, 0.2, '#cfeaff'); });
  furnL(1, 6.35, -0.65, 1.1, 1.1, g => { cube(g, -5.5, 0, -5.5, 11, 0.6, 11, '#e8eef3'); cube(g, -5.5, 0, 5.2, 11, 20, 0.3, '#cfeaff'); cube(g, -5.5, 0, -5.5, 0.3, 20, 11, '#cfeaff'); cube(g, 3, 18, -3, 2, 0.6, 2, '#bdc3c7'); });
  // 아이 방
  furnL(1, 5.8, 2.2, 1.9, 1.1, g => { cube(g, -9.5, 0, -5.5, 19, 3.5, 11, '#4aa8ff'); cube(g, -9, 3.5, -5, 18, 1.6, 10, '#ffffff'); cube(g, -9, 5.1, -5, 5, 1.5, 10, '#ffd84a'); cube(g, -2, 3.6, -5, 10, 1.8, 10, '#ff7a8a'); });
  furnL(1, 6.3, 0.6, 1.2, 0.8, g => { cube(g, -6, 0, -4, 12, 6, 8, '#4aa8ff'); cube(g, -6.2, 6, -4.2, 12.4, 1, 8.4, '#ffc83d'); });
  // 복도
  deco(1, 2.5, -5.6, g => { cube(g, -2, 0, -2, 4, 3, 4, '#c77b45'); cube(g, -3, 3, -3, 6, 6, 6, '#5bb348'); });
  solidL(1, 2.25, -5.85, 2.75, -5.35);

  // ━━ 3층 다락 (계단탑 → 남동쪽 문)
  floorPatch(2, -6.4, -1.4, -3.4, 1.4, '#c39bd3');
  wall(2, -7.06, -6.06, 7.06, -5.94, EXT[2]); wall(2, -7.06, -6, -6.94, 3, EXT[2]); wall(2, -7.06, 2.94, 7.06, 3.06, EXT[2]);
  wall(2, 6.94, -6, 7.06, 3, EXT[2], [[1.9, 3]]);
  wall(2, 3.44, -5.94, 3.56, 2.94, INT, [[0.5, 1.7]]);
  wall(2, 3.56, -1.06, 6.94, -0.94, INT, [[4.5, 5.7]]);
  win(2, 'S', -3.5); win(2, 'S', 1.0, 1.0); win(2, 'N', -3.5); win(2, 'N', 1.5); win(2, 'W', -1.5); win(2, 'E', -3.5, 1.0);
  // 다락방
  furnL(2, -5.5, -5.1, 1.6, 0.9, g => { cube(g, -8, 0, -4.5, 16, 6, 9, '#7a4c28'); cube(g, -8.2, 2.5, -4.7, 16.4, 0.8, 9.4, '#c9a46a'); cube(g, -1, 4, 4.5, 2, 2, 0.4, '#ffd84a'); });
  furnL(2, -6.1, 2.1, 1.0, 1.0, g => { cube(g, -5, 0, -5, 10, 5, 10, '#b08a52'); cube(g, -4, 5, -4, 8, 4, 8, '#c9a46a'); });
  furnL(2, 2.4, -5.2, 0.7, 0.7, g => { for (const [a, b] of [[-3, -3], [2, -3], [0, 2]]) cube(g, a, 0, b, 0.6, 9, 0.6, '#3a3f44'); const tb = new THREE.Group(); tb.position.set(0, 1.0, 0); tb.rotation.x = -0.6; g.add(tb); cube(tb, -1, -1, -5, 2, 2, 10, '#e8eef3'); cube(tb, -1.2, -1.2, 5, 2.4, 2.4, 0.4, '#4aa8ff'); });
  furnL(2, -1.6, -5.3, 1.8, 0.8, g => { cube(g, -9, 7, -4, 18, 0.8, 8, '#8a5a34'); for (const [a, b] of [[-8.5, -3.5], [7.5, -3.5], [-8.5, 2.5], [7.5, 2.5]]) cube(g, a, 0, b, 1, 7, 1, '#6b4424'); cube(g, 4, 7.8, -2, 3, 4, 3, '#f3e2b0'); cube(g, 4.5, 11.8, -0.8, 2, 0.6, 0.6, '#ff9a3c', '#ffcc66'); });
  furnL(2, -4.9, 0.0, 1.0, 0.9, g => { cube(g, -5, 0, -4.5, 10, 4, 9, '#c0392b'); cube(g, -5, 4, -4.5, 10, 6, 2, '#a93226'); cube(g, -5, 4, -4.5, 2, 3, 9, '#a93226'); cube(g, 3, 4, -4.5, 2, 3, 9, '#a93226'); });
  furnL(2, 0.6, 1.9, 1.2, 0.6, g => { cube(g, -6, 0, -1, 12, 1, 2, '#8a5a34'); cube(g, -4, 1, -1.5, 8, 5, 3, '#ffffff'); cube(g, 3, 6, -0.5, 3, 3, 1, '#ffffff'); cube(g, -3, 1, 1.5, 1, 4, 0.5, '#e74c3c'); });
  // 창고
  furnL(2, 5.6, -5.0, 2.2, 1.4, g => { cube(g, -11, 0, -7, 7, 6, 6, '#c9a46a'); cube(g, -3, 0, -7, 7, 5, 12, '#b08a52'); cube(g, 5, 0, -7, 6, 8, 7, '#c9a46a'); cube(g, -10, 6, -6, 6, 4, 5, '#d8b47a'); });
  furnL(2, 6.6, -2.4, 0.6, 2.0, g => { cube(g, -3, 0, -10, 6, 16, 20, '#6b757e'); for (const y of [5, 10, 15]) cube(g, -3, y, -10, 6.2, 0.6, 20, '#4a535b'); for (let k = 0; k < 8; k++) cube(g, -2, 5.6 + Math.floor(k / 4) * 5, -9 + (k % 4) * 4.6, 3, 3, 3, ['#c9a46a', '#7f8c8d', '#e67e22', '#bdc3c7'][k % 4]); });
  // 층계참
  deco(2, 6.5, 0.2, g => { cube(g, -2, 0, -2, 4, 6, 4, '#a0683a'); cube(g, -1, 6, -1, 2, 3, 2, '#ffd84a', '#ffcc66'); }); solidL(2, 6.3, 0.0, 6.7, 0.4);

  // ━━ 지붕 (박공): 밖에서 볼 때만
  const roof = new THREE.Group(); house.add(roof);
  { const eave = 8.2, ridge = 10.2, zr = -1.5, ang = Math.atan2(ridge - eave, 3.6 - zr), len = Math.hypot(ridge - eave, 3.6 - zr) + 0.15;
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.22, len), lam(s > 0 ? '#d0503a' : '#b8432f')); m.position.set(0, (eave + ridge) / 2 + 0.1, zr + s * (3.6 - zr) / 2); m.rotation.x = s * ang; m.castShadow = m.receiveShadow = true; roof.add(m); destroy.push(m);
      for (let k = 1; k < 6; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.06, 0.08), lam('#8e2f20')); r.position.copy(m.position); r.rotation.x = m.rotation.x; r.translateZ((k / 6 - 0.5) * len); r.translateY(0.14); roof.add(r); destroy.push(r); } }
    const tri = new THREE.Shape([new THREE.Vector2(-6.06, 0), new THREE.Vector2(3.06, 0), new THREE.Vector2(zr, ridge - eave)]);
    for (const x of [-7.0, 7.0]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: EXT[2], side: THREE.DoubleSide, flatShading: true })); m.rotation.y = -Math.PI / 2; m.position.set(x, eave, 0); m.scale.x = -1; roof.add(m); destroy.push(m); }
    const ch = boxMesh(roof, 3.2, 8.6, -4.4, 4.2, 11.0, -3.6, '#8a5a34'); destroy.push(ch); destroy.push(boxMesh(roof, 3.1, 11.0, -4.5, 4.3, 11.2, -3.5, '#5a3a24'));
    destroy.push(boxMesh(roof, -1.2, WH - 0.05, 3.06, 1.2, WH + 0.1, 3.9, '#c77b45')); }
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
  for (const g of [tower, upper[1], upper[2], roof]) for (const o of g.children) { if (o.userData.small) continue; o.userData.h = true; if (!destroy.includes(o)) destroy.push(o); }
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
  const SPOTS = [ // 1층: 거실·부엌·화장실·현관 + 마당
    [-5.6, -5.4, 0.41], [-3.9, -3.4, 0.49], [-6.6, 0.6, 1.06], [-6.6, 1.8, 0.56], [-3.0, 0.9, 0.06], [-5.0, 1.6, 0.06], [-2.4, -5.4, 0.06],
    [3.3, -5.55, 0.98], [4.6, -5.55, 0.98], [6.4, -4.6, 0.06], [1.8, -3.5, 0.78], [2.5, -3.1, 0.78], [-0.6, -3.0, 0.06], [5.5, -2.4, 0.06],
    [5.3, -1.15, 0.95], [4.5, 0.8, 0.06], [6.25, 1.6, 0.35], [0.5, 0.5, 0.06], [2.9, 2.55, 0.55], [-0.8, 2.0, 0.06],
    [-3.0, 5.5, 0.0], [1.0, 11.2, 0.0], [-5.5, 10.5, 0.0], [7.5, 4.8, 0.0]];
  const SPOTS2 = [[-4.8, -4.6, 0.62], [-1.0, -3.2, 0.06], [-3.6, -2.0, 0.06], [-2.5, 2.45, 0.78], [-5.0, 0.5, 0.06], [4.4, -2.7, 0.95], [5.0, -1.6, 0.06], [5.8, 2.2, 0.55], [6.3, 0.6, 0.72], [2.5, -4.6, 0.06], [2.5, 1.0, 0.06]];
  const SPOTS3 = [[-5.5, -5.1, 0.62], [-1.6, -5.3, 0.78], [-6.1, 2.1, 0.95], [-3.0, 0.0, 0.06], [0.5, -2.0, 0.06], [-4.9, 0.0, 0.45], [5.0, -3.6, 0.06], [4.4, -2.0, 0.06], [5.0, 1.5, 0.06], [-2.5, 2.2, 0.06]];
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
  // 봇 길찾기용 (1층): 방 사이는 문을 거쳐서
  const region = (x, z) => z > 3.0 ? 'out' : x < -1.5 ? 'liv' : z < -1.5 ? 'kit' : x > 3.5 ? 'bath' : 'hall';
  const DOORS = [ // [방A, 방B, A쪽 점, B쪽 점]
    ['out', 'hall', [0, 3.9], [0, 2.1]], ['hall', 'liv', [-0.8, 0.5], [-2.3, 0.5]], ['hall', 'kit', [0.65, -0.8], [0.65, -2.3]],
    ['hall', 'bath', [2.8, 0.9], [4.3, 0.9]], ['liv', 'kit', [-2.3, -3.9], [-0.8, -3.9]],
  ];
  function route(a, b) { // 방 그래프 BFS → 다음 문
    const prev = { [a]: null }, q = [a];
    while (q.length) { const r = q.shift(); if (r === b) break; for (const d of DOORS) for (const [x, y] of [[d[0], d[1]], [d[1], d[0]]]) if (x === r && !(y in prev)) { prev[y] = [r, d]; q.push(y); } }
    let r = b, step = null; while (prev[r]) { step = prev[r]; r = step[0]; } return step && step[1];
  }
  function waypoint(bx, bz, tx, tz) {
    const rb = region(bx, bz), rt = region(tx, tz);
    if (rb === rt) return [tx, tz];
    const d = route(rb, rt); if (!d) return [tx, tz];
    const [near, far] = d[0] === rb ? [d[2], d[3]] : [d[3], d[2]];
    // 문 앞 점에 거의 왔으면 반대편 점으로 통과
    const vx = far[0] - near[0], vz = far[1] - near[1], t = ((bx - near[0]) * vx + (bz - near[1]) * vz) / (vx * vx + vz * vz);
    const px = near[0] + vx * t - bx, pz = near[1] + vz * t - bz;
    return (Math.hypot(bx - near[0], bz - near[1]) < 0.35 || (t > 0 && t < 1.2 && Math.hypot(px, pz) < 0.45)) ? far : near;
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
    cut.queue = [...q, ...introFoes.map(f => f.m.root), ...sUfos.map(u => u.g)]; setViewer(99, 99, 0);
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
          box.setFromObject(o); box.getCenter(tmp); o.visible = false; if (o.userData.slab) o.parent.children.forEach(c => { if (c.userData.small) c.visible = false; });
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
    introG.visible = false; introFoes.forEach(f => f.m.root.removeFromParent()); introFoes = [];
    destroy.forEach(o => { o.visible = true; }); for (const g of [upper[1], upper[2]]) g.children.forEach(c => { c.visible = true; }); ufos.forEach(u => { u.visible = false; });
    lidPivot.rotation.x = -1.75; arrow.visible = true;
    for (const d of debris) scene.remove(d.d); debris.length = 0; for (const e of fx) scene.remove(e.f, e.l); fx.length = 0; for (const b of beams) scene.remove(b.b); beams.length = 0;
  }

  // ━━ 오프닝: 외계인 침공 뉴스 컷씬 ━━
  const introG = new THREE.Group(); introG.visible = false; scene.add(introG);
  const metal = new THREE.MeshStandardMaterial({ color: '#8f98a8', metalness: 0.55, roughness: 0.35, flatShading: true });
  const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 });
  const mother = new THREE.Group(); introG.add(mother);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(14, 19, 2.6, 28), metal); d.castShadow = true; mother.add(d);
    const d2 = new THREE.Mesh(new THREE.CylinderGeometry(9, 14, 1.6, 28), metal); d2.position.y = 2; mother.add(d2);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9dffb0', emissive: '#3dff6a', emissiveIntensity: 0.6, transparent: true, opacity: 0.85 })); dome.position.y = 2.8; mother.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(12, 0.7, 6, 32), glow('#7dff5a')); ring.rotation.x = Math.PI / 2; ring.position.y = -1.4; mother.add(ring);
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, l = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), glow(k % 2 ? '#ff3b5a' : '#ffe14a')); l.position.set(Math.cos(a) * 17.5, -0.6, Math.sin(a) * 17.5); mother.add(l); } }
  const mShadow = new THREE.Mesh(new THREE.CircleGeometry(19, 32), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, depthWrite: false })); mShadow.rotation.x = -Math.PI / 2; mShadow.position.y = 0.04; introG.add(mShadow);
  const alarm = new THREE.PointLight(0xff2a2a, 0, 40, 1.4); alarm.position.set(0, 7, 6); introG.add(alarm);
  const FOE_AT = [[-15, -17], [-5, -20], [6, -19], [15, -15], [-17, 3], [17, 5], [-14, 18], [14, 19]];
  const sUfos = FOE_AT.map((p, i) => {
    const g = new THREE.Group(); introG.add(g);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.3, 0.55, 14), metal); disc.castShadow = true; g.add(disc);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9dffb0', emissive: '#3dff6a', emissiveIntensity: 0.8 })); dome.position.y = 0.25; g.add(dome);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#9dff7a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); introG.add(beam);
    return { g, beam, from: new THREE.Vector3(-80 + i * 22, 45, 70 - i * 8), to: new THREE.Vector3(p[0], 13, p[1]) };
  });
  let introFoes = [], I = null;
  const DUSK = new THREE.Color('#4a3a6e'), DUSKF = new THREE.Color('#6a4a7a');
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const KEYS = [ // [시간, 카메라 위치, 바라보는 곳]
    [0, [4, 1.6, 16], [0, 6, -10]], [3.6, [-5, 1.4, 15], [-26, 14, -40]], [7, [-8, 1.8, 13], [-12, 26, -22]],
    [8.6, [-24, 15, 24], [0, 9, -6]], [10.6, [-27, 9, -4], [-10, 4, -15]], [13, [-19, 3.2, -9.5], [-14, 1.2, -17]],
    [15.2, [0, 7, 15], [0, 2, 2]], [17.5, [0, 3.4, 9.2], [0, 1.2, 4.6]],
  ];
  const v3 = a => new THREE.Vector3(...a), cp = new THREE.Vector3(), cl = new THREE.Vector3();
  function startIntro() {
    introFoes.forEach(f => f.m.root.removeFromParent()); introFoes = [];
    I = { T: 0, shake: 0 }; introG.visible = true;
    mother.position.set(-110, 36, -90); mother.visible = true;
    FOE_AT.forEach(([x, z], i) => {
      const m = buildEnemy(i % 2 ? 'snache' : 'doge'); m.root.position.set(x, 13, z); m.root.visible = false; m.root.rotation.y = Math.atan2(-x, 4 - z); introG.add(m.root);
      m.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
      introFoes.push({ m, x, z, y: 13, drop: 10.7 + i * 0.32, land: false, t: Math.random() * 5 });
    });
    sUfos.forEach(u => { u.g.position.copy(u.from); u.g.visible = true; u.beam.material.opacity = 0; });
  }
  function introUpdate(dt, camera) {
    const T = (I.T += dt);
    const k = ease((T - 3.6) / 3.4);
    scene.background.copy(SKY).lerp(DUSK, k); scene.fog.color.set('#cfeaff').lerp(DUSKF, k);
    sun.intensity = 2.3 * (1 - 0.55 * k); hemi.intensity = 1.2 * (1 - 0.35 * k);
    alarm.intensity = T > 3.6 ? Math.max(0, Math.sin(T * 6)) * 60 : 0;
    // 모선이 하늘을 가르며 들어와요
    const mk = ease((T - 3.6) / 4.6); mother.position.set(-110 + 110 * mk, 36 - 6 * mk, -90 + 66 * mk); mother.rotation.y += dt * 0.25;
    mShadow.position.set(mother.position.x, 0.04, mother.position.z); mShadow.material.opacity = 0.35 * mk;
    // 작은 UFO들이 날아와 자리를 잡고 빛줄기를 내려요
    sUfos.forEach((u, i) => {
      const f = introFoes[i], uk = ease((T - 7 - i * 0.18) / 2.6);
      u.g.position.lerpVectors(u.from, u.to, uk); u.g.position.y += Math.sin(T * 3 + i) * 0.15; u.g.rotation.y += dt * 3;
      const on = T > f.drop - 0.5 && T < f.drop + 1.8;
      u.beam.material.opacity += ((on ? 0.45 : 0) - u.beam.material.opacity) * Math.min(1, dt * 8);
      u.beam.scale.set(1, 13, 1); u.beam.position.set(u.to.x, 6.5, u.to.z);
    });
    // Doge·Snache가 빛줄기를 타고 내려와요
    for (const f of introFoes) {
      f.t += dt;
      if (T > f.drop && !f.land) { f.m.root.visible = true; f.y = Math.max(0, 13 - (T - f.drop) * 10); f.m.root.rotation.y += dt * 6; if (f.y <= 0) { f.land = true; I.shake = 0.5; I.flash = 0.15; f.m.root.rotation.y = Math.atan2(-f.x, 4 - f.z); } }
      if (f.land && T > 14) { const d = Math.hypot(f.x, f.z - 3); if (d > 15) { f.x -= f.x / d * dt * 1.2; f.z -= (f.z - 3) / d * dt * 1.2; } }
      f.m.root.position.set(f.x, f.y, f.z); f.m.animate(f.t, f.land && T > 14, false);
    }
    // 카메라
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (T >= KEYS[i][0] && T < KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const e = T >= b[0] ? 1 : ease((T - a[0]) / (b[0] - a[0]));
    cp.lerpVectors(v3(a[1]), v3(b[1]), e); cl.lerpVectors(v3(a[2]), v3(b[2]), e);
    I.shake = Math.max(0, I.shake - dt);
    cp.x += (Math.random() - 0.5) * I.shake; cp.y += (Math.random() - 0.5) * I.shake;
    camera.position.copy(cp); camera.lookAt(cl);
    const fl = I.flash > 0; I.flash = Math.max(0, (I.flash || 0) - dt);
    return { T, flash: fl };
  }
  function endIntro() { // 하늘은 다시 밝게, 모선은 높이 떠 있고 적들은 울타리 밖에서 서성여요
    I = null; scene.background.copy(SKY); scene.fog.color.set('#cfeaff'); sun.intensity = 2.3; hemi.intensity = 1.2; alarm.intensity = 0;
    mother.position.set(0, 42, -45); mShadow.material.opacity = 0; sUfos.forEach(u => { u.beam.material.opacity = 0; u.g.position.copy(u.to).setY(24); });
    for (const f of introFoes) { f.land = true; f.y = 0; f.m.root.visible = true; const d = Math.hypot(f.x, f.z - 3); if (d > 15) { f.x = f.x / d * 15; f.z = 3 + (f.z - 3) / d * 15; } }
  }

  reset();

  // 보는 사람 위치에 따라 위층 숨기기
  let vFloor = 0, vIn = false, vLv = 0;
  function setViewer(x, z, y) {
    vIn = x > -7.3 && x < 10 && z > -6.4 && z < 3.3; vLv = levelOf(y); vFloor = FLOORS[vLv];
    upper[1].visible = !vIn || vLv >= 1; upper[2].visible = !vIn || vLv >= 2; roof.visible = !vIn;
    for (const it of items) if (it.state === 'ground') it.mesh.visible = !vIn || it.lv <= vLv;
  }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 220);
  return {
    groundAt, setViewer, startIntro, introUpdate, endIntro,
    scene, camera, solids, items, blocked, waypoint, throwItem, throwTo, reset, startCutscene, cutUpdate,
    spots: [{ id: 'hatch', x: HATCH.x, z: HATCH.z, r: 1.9, label: '🕳 벙커로 들어가기' }],
    get stashed() { return stashed; },
    set onStash(f) { onStash = f; },
    camOk: p => p.y > vFloor + 0.2,
    update(t, dt) {
      arrow.position.y = 1.6 + Math.sin(t * 4) * 0.15; arrow.rotation.y = t * 2;
      if (!I && introG.visible) { mother.rotation.y += dt * 0.1; sUfos.forEach((u, i) => { u.g.position.y = 24 + Math.sin(t * 1.5 + i) * 0.4; u.g.rotation.y += dt * 2; }); for (const f of introFoes) { f.t += dt; f.m.root.position.set(f.x, 0, f.z); f.m.animate(f.t, false, false); } }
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
