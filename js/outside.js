// GUNWOO IS RESIDENT 3D — 벙커 밖 탐사 (시간 제한 없음, 밝은 낮)
// 지역 3곳: 🏘 무너진 동네(기본) · 🌳 도라지 공원 · 🛒 건우 마트 — 지도를 챙겼으면 고를 수 있어요.
// 적: 건우대전쟁의 Doge·Snache. 해치로 돌아와 E를 누르면 벙커로 들어가요 (챙긴 것은 가방에 그대로).
import * as THREE from 'three';
import { cube, buildEnemy } from './voxel.js';
import { makeItem, ITEM_IDS, WEAPONS } from './items.js';

export const OUT = { r: 30 };
export const ZONES = {
  town: { name: '🏘 무너진 동네', desc: '집 잔해 사이에 이것저것. 무기가 자주 나와요', foes: { doge: 1, snache: 1 },
    loot: [...ITEM_IDS, 'plank', 'plank', 'tools', 'rope', 'bat', 'pipe', 'umbrella', 'pan'], ground: '#a9c98a' },
  park: { name: '🌳 도라지 공원', desc: '나무와 연못. 물·빵·담요가 많고 Snache 소굴이에요', foes: { snache: 3, doge: 1 },
    loot: ['water', 'water', 'water', 'bread', 'bread', 'blanket', 'rope', 'plank', 'medkit', 'umbrella', 'can'], ground: '#8fd46a' },
  mart: { name: '🛒 건우 마트', desc: '통조림·배터리·가스가 가득. Doge 무리가 지켜요', foes: { doge: 3, snache: 1 },
    loot: ['can', 'can', 'can', 'bread', 'battery', 'battery', 'gas', 'gas', 'medkit', 'flash', 'water', 'radio', 'hammer'], ground: '#c8ccc4' },
};
const FOE = {
  doge: { name: 'Doge', emoji: '🐶', hp: 60, dmg: 9, speed: 2.3, reach: 1.0, cd: 1.1 },
  snache: { name: 'Snache', emoji: '🐍', hp: 42, dmg: 6, speed: 3.1, reach: 1.1, cd: 0.8 },
};

export function makeOutsideScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a8dcff'); scene.fog = new THREE.Fog('#d8efff', 34, 95);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9ccf73, 1.35));
  const sun = new THREE.DirectionalLight(0xfff4dc, 2.5); sun.position.set(-14, 22, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 80 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);
  const lam = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, flatShading: true });
  const box = (parent, x0, y0, z0, x1, y1, z1, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), lam(c)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const groundMat = lam('#a9c98a');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // 구역 경계: 노랑·검정 경고 기둥 (건우대전쟁 버튼 색)
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * (OUT.r + 0.6), 0, Math.sin(a) * (OUT.r + 0.6)); scene.add(g);
    for (let k = 0; k < 5; k++) cube(g, -1, k * 2.4, -1, 2, 2.4, 2, k % 2 ? '#3a2100' : '#ffc83d');
    cube(g, -1.3, 12, -1.3, 2.6, 1.2, 2.6, '#ff9d1c', '#ff7a00');
  }
  // 벙커 해치
  const hatch = new THREE.Group(); scene.add(hatch);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.22, 16), lam('#59616a')); ring.position.y = 0.11; ring.castShadow = ring.receiveShadow = true; hatch.add(ring);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.23, 16), new THREE.MeshBasicMaterial({ color: '#07080a' })); hole.position.y = 0.115; hatch.add(hole);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16), lam('#8a9096')); lid.position.set(-1.1, 0.8, 0); lid.rotation.z = 1.4; lid.castShadow = true; hatch.add(lid);
  cube(lid, -1, 0.6, -1, 2, 0.6, 2, '#ffc83d');
  const homeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffc83d', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })); homeBeam.position.y = 4.5; hatch.add(homeBeam);
  const spots = [{ id: 'hatch', x: 0, z: 0, r: 1.9, label: '🕳 벙커로 들어가기' }];
  // 하늘의 UFO (멀리 떠 있어요)
  const ufo = new THREE.Group(); ufo.position.set(0, 22, -40); scene.add(ufo);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#b8c2d0', metalness: 0.4, roughness: 0.35, flatShading: true })); ufo.add(disc);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9dffb0', emissive: '#3fd16a', emissiveIntensity: 0.5, transparent: true, opacity: 0.85 })); dome.position.y = 0.4; ufo.add(dome);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffe14a' : '#ff5a8a' })); l.position.set(Math.cos(a) * 4, -0.2, Math.sin(a) * 4); ufo.add(l); }
  // 구름
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let i = 0; i < 10; i++) { const g = new THREE.Group(), a = i / 10 * 6.28; g.position.set(Math.cos(a) * 55, 24 + (i % 3) * 3, Math.sin(a) * 55); for (let k = 0; k < 3; k++) box(g, -3 + k * 2, k % 2, -1.5, -0.5 + k * 2.4, 1.6 + k % 2, 1.5, '#ffffff'); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); clouds.add(g); }

  // ── 지역별로 다시 짓는 부분
  const zoneG = new THREE.Group(); scene.add(zoneG);
  let solids = [], anchors = [], seed = 7, zone = 'town';
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const solid = (x0, z0, x1, z1, h = 2.5) => solids.push({ x0, z0, x1, z1, h }); // h: 카메라가 못 들어가는 높이
  const circ = (x, z, r, h = 0) => solids.push({ c: true, x, z, r, h });
  const rotBox = (x, z, r, hx, hz, h = 1.3) => { const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), ax = hx * c + hz * s, az = hx * s + hz * c; solid(x - ax, z - az, x + ax, z + az, h); };
  const clearOK = (x, z, d = 4) => Math.abs(x) > 2.4 && Math.abs(z) > 2.4 && Math.hypot(x, z) > d;
  function car(x, z, r, col) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; zoneG.add(g);
    cube(g, -9, 3, -4.5, 18, 6, 9, col); cube(g, -5, 9, -4, 10, 4, 8, col); cube(g, -4.5, 9.5, -4.2, 9, 3, 8.4, '#cfe8ff');
    for (const [a, b] of [[-7, -5.5], [5, -5.5], [-7, 4.5], [5, 4.5]]) cube(g, a, 0, b, 3, 3, 1, '#2b2b2b');
    rotBox(x, z, r, 0.9, 0.45);
  }
  function tree(x, z, big = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(big); zoneG.add(g);
    cube(g, -1.5, 0, -1.5, 3, 16, 3, '#8a5a34'); cube(g, -8, 12, -8, 16, 9, 16, '#5bb348'); cube(g, -5.5, 21, -5.5, 11, 5, 11, '#6cc456');
    if (rnd() < 0.4) for (let k = 0; k < 3; k++) cube(g, -6 + k * 5, 14 + k * 2, 7.6, 1.6, 1.6, 0.8, '#ff7a8a');
    circ(x, z, 0.3 * big, 3);
  }
  function crater(x, z, r) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45, 5, 12), lam('#8a7a62')); rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.1, z); rim.castShadow = rim.receiveShadow = true; zoneG.add(rim);
    const g = new THREE.Mesh(new THREE.CircleGeometry(r - 0.2, 12), new THREE.MeshStandardMaterial({ color: '#9dff7a', emissive: '#5fe14a', emissiveIntensity: 0.6, roughness: 0.4 })); g.rotation.x = -Math.PI / 2; g.position.set(x, 0.05, z); g.userData.goo = true; zoneG.add(g);
    circ(x, z, r - 0.3);
  }
  const BUILD = {
    town() {
      box(zoneG, -1.6, 0, -40, 1.6, 0.02, 40, '#8d8a84'); box(zoneG, -40, 0, -1.6, 40, 0.021, 1.6, '#8d8a84');
      for (let i = 0; i < 18; i++) { const z = -38 + i * 4.4; box(zoneG, -0.12, 0.022, z, 0.12, 0.03, z + 2, '#ffc83d'); box(zoneG, z, 0.023, -0.12, z + 2, 0.031, 0.12, '#ffc83d'); }
      const WALLC = ['#ffe3b3', '#bde0fe', '#ffc8dd', '#caffbf', '#e4c1f9'];
      const ruins = [[-12, 7], [12, -9], [-14, -14], [14, 12], [0, -22], [-22, 2], [22, 2], [-5, 24], [8, 22], [-20, 18], [20, -18]];
      anchors = ruins;
      ruins.forEach(([x, z], i) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (i % 4) * Math.PI / 2; zoneG.add(g);
        const c = WALLC[i % WALLC.length], w = 3.2, d = 2.6, wh = () => 0.8 + rnd() * 2.2;
        box(g, -w, 0, -d, w, 0.06, d, '#c8955c');
        const seg = (x0, z0, x1, z1, h) => {
          box(g, x0, 0, z0, x1, h, z1, c); if (h > 1.4) box(g, x0, h - 0.12, z0, x1, h, z1, '#ffffff');
          const pts = [[x0, z0], [x1, z1]].map(([a, b]) => { const r = g.rotation.y, cx = Math.cos(r), sx = Math.sin(r); return [x + a * cx + b * sx, z - a * sx + b * cx]; });
          solid(Math.min(pts[0][0], pts[1][0]), Math.min(pts[0][1], pts[1][1]), Math.max(pts[0][0], pts[1][0]), Math.max(pts[0][1], pts[1][1]), h);
        };
        seg(-w, -d - 0.1, -w + 2.2, -d + 0.1, wh()); seg(0.4, -d - 0.1, w, -d + 0.1, wh());
        seg(-w - 0.1, -d, -w + 0.1, 0.6, wh()); seg(w - 0.1, -1.2, w + 0.1, d, wh()); seg(-w, d - 0.1, -1.4, d + 0.1, wh() * 0.6);
        for (let k = 0; k < 6; k++) { const s = 0.15 + rnd() * 0.3, rx = (rnd() - 0.5) * 2 * w, rz = (rnd() - 0.5) * 2 * d; const m = box(g, rx - s, 0, rz - s, rx + s, s * 1.2, rz + s, rnd() < 0.5 ? c : '#b0a090'); m.rotation.y = rnd() * 3; }
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.2, 4), lam(['#e85d5d', '#4a7bd0', '#f08a24'][i % 3])); roof.position.set(1.4, 0.45, 0.8); roof.rotation.set(0.9, 0.7, 0.4); roof.castShadow = true; g.add(roof);
      });
      for (const [x, z, r] of [[9, 8, 2.2], [-11, -6, 2.6], [5, -15, 1.8], [-6, 16, 2.0], [19, -4, 1.7]]) crater(x, z, r);
      for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = 7 + rnd() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d; if (ruins.some(([rx, rz]) => Math.hypot(rx - x, rz - z) < 5) || !clearOK(x, z, 6)) continue; tree(x, z, 0.9); }
      car(4.5, 9, 0.4, '#ff8a5a'); car(-8, -18, 1.9, '#6d9fd0'); car(17, 6, 2.6, '#f2d04a');
    },
    park() {
      // 산책길(원), 연못, 꽃밭, 벤치, 놀이터, 나무 숲
      const path = new THREE.Mesh(new THREE.RingGeometry(9, 11, 40), lam('#e8d6a8')); path.rotation.x = -Math.PI / 2; path.position.y = 0.02; path.receiveShadow = true; zoneG.add(path);
      box(zoneG, -1, 0, 0, 1, 0.025, 30, '#e8d6a8');
      const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), new THREE.MeshStandardMaterial({ color: '#5ab8f0', roughness: 0.2, metalness: 0.1 })); pond.rotation.x = -Math.PI / 2; pond.position.set(-16, 0.03, -10); zoneG.add(pond);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.3, 5, 20), lam('#c9c2b0')); rim.rotation.x = -Math.PI / 2; rim.position.set(-16, 0.1, -10); zoneG.add(rim); circ(-16, -10, 4.2);
      for (let k = 0; k < 4; k++) { const lily = new THREE.Mesh(new THREE.CircleGeometry(0.4, 8), lam('#5bb348')); lily.rotation.x = -Math.PI / 2; lily.position.set(-16 + Math.cos(k * 1.7) * 2.5, 0.05, -10 + Math.sin(k * 1.7) * 2.5); zoneG.add(lily); }
      const FL = ['#ff7a8a', '#ffd84a', '#c39bd3', '#ffffff', '#ff9a3c'];
      for (const [x, z] of [[6, -6], [-6, 6], [6, 6], [-6, -6]]) { box(zoneG, x - 1.6, 0, z - 1.6, x + 1.6, 0.25, z + 1.6, '#8a5a34'); for (let k = 0; k < 9; k++) cube(zoneG, x * 10 - 12 + (k % 3) * 10, 2.5, z * 10 - 12 + Math.floor(k / 3) * 10, 3, 3, 3, FL[k % 5]); solid(x - 1.6, z - 1.6, x + 1.6, z + 1.6); }
      for (const [x, z, r] of [[0, 12.5, 0], [12.5, 0, Math.PI / 2], [-12.5, 0, Math.PI / 2], [0, -12.5, 0]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; zoneG.add(g); cube(g, -8, 4, -2.5, 16, 1, 5, '#c77b45'); cube(g, -8, 5, 2, 16, 4, 1, '#c77b45'); for (const a of [-7, 6]) cube(g, a, 0, -2, 1, 4, 4, '#3a3a3a'); rotBox(x, z, r, 0.8, 0.3); }
      // 놀이터: 미끄럼틀 + 그네
      const pg = new THREE.Group(); pg.position.set(16, 0, 14); zoneG.add(pg);
      cube(pg, -10, 0, -10, 20, 18, 20, '#ff5a5a'); cube(pg, -10, 18, -10, 20, 2, 20, '#ffc83d'); for (let k = 0; k < 10; k++) cube(pg, 10 + k * 3, 16 - k * 1.8, -6, 3, 1.2, 12, '#4aa8ff');
      solid(15, 13, 17, 15); solid(17, 13, 19.5, 15);
      const sw = new THREE.Group(); sw.position.set(-14, 0, 15); zoneG.add(sw); for (const a of [-16, 15]) cube(sw, a, 0, -1, 1.2, 24, 2, '#6b757e'); cube(sw, -16, 24, -1, 32, 1.2, 2, '#6b757e'); for (const a of [-9, 4]) { cube(sw, a, 8, -1, 0.4, 16, 0.4, '#bdc3c7'); cube(sw, a + 4, 8, -1, 0.4, 16, 0.4, '#bdc3c7'); cube(sw, a, 7, -2, 4.4, 1, 4, '#ffc83d'); }
      solid(-15.7, 14.8, -15.5, 15.2); solid(-12.5, 14.8, -12.3, 15.2);
      anchors = [[-16, -10], [16, 14], [-14, 15], [6, -6], [-6, 6], [20, -12], [-22, 4], [4, 22], [10, -20], [-8, -22]];
      for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, d = 13 + rnd() * 15, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x + 16, z + 10) < 6 || Math.hypot(x - 16, z - 14) < 4 || Math.hypot(x + 14, z - 15) < 4 || !clearOK(x, z, 12)) continue; tree(x, z, 0.9 + rnd() * 0.4); }
      crater(4, -17, 1.8);
    },
    mart() {
      // 주차장 + 지붕 날아간 마트 (진열대 골목)
      box(zoneG, -26, 0, -26, 26, 0.02, 26, '#b9bcb4');
      for (let k = -5; k <= 5; k++) { box(zoneG, k * 4 - 0.08, 0.025, 12, k * 4 + 0.08, 0.03, 20, '#ffffff'); }
      car(-10, 16, 0, '#ff8a5a'); car(6, 15.5, 0.1, '#6d9fd0'); car(14, 17, 3.1, '#f2d04a'); car(-18, 15, 0.2, '#c39bd3');
      const M = { x0: -18, x1: 18, z0: -24, z1: -4 };
      box(zoneG, M.x0, 0, M.z0, M.x1, 0.06, M.z1, '#e8eef3');
      for (let x = M.x0; x < M.x1; x += 2) for (let z = M.z0; z < M.z1; z += 2) if (((x + z) / 2) % 2 === 0) box(zoneG, x, 0.061, z, x + 2, 0.065, z + 2, '#d0dbe4');
      const W = (x0, z0, x1, z1, h) => { box(zoneG, x0, 0, z0, x1, h, z1, '#f4f1e8'); box(zoneG, x0, h - 0.4, z0, x1, h, z1, '#ffc83d'); solid(x0, z0, x1, z1, h); };
      W(M.x0, M.z0 - 0.2, M.x1, M.z0, 3.2); W(M.x0 - 0.2, M.z0, M.x0, M.z1, 2.6); W(M.x1, M.z0, M.x1 + 0.2, M.z1 - 6, 2.0);
      W(M.x0, M.z1, -3, M.z1 + 0.2, 2.4); W(3, M.z1, 10, M.z1 + 0.2, 1.4);
      // 간판
      const sign = new THREE.Group(); sign.position.set(0, 3.2, M.z0 - 0.1); zoneG.add(sign); cube(sign, -60, 0, 0, 120, 14, 2, '#d0402a'); for (let k = 0; k < 8; k++) cube(sign, -48 + k * 12, 3, 2, 8, 8, 0.6, '#ffffff');
      const GOODS = ['#c0392b', '#f1c40f', '#2ecc71', '#3498db', '#e67e22', '#9b59b6', '#ecf0f1'];
      for (let r = 0; r < 4; r++) for (const sx of [-1, 1]) {
        const z = -20 + r * 4, x0 = sx < 0 ? -15 : 3, x1 = sx < 0 ? -3 : 15;
        if (r === 2 && sx > 0) continue; // 무너진 칸
        box(zoneG, x0, 0, z - 0.45, x1, 1.6, z + 0.45, '#8a9aa8'); for (const y of [0.55, 1.1, 1.6]) box(zoneG, x0, y - 0.05, z - 0.5, x1, y, z + 0.5, '#5a6a78');
        for (let k = 0; k < (x1 - x0) * 2; k++) if (rnd() < 0.7) box(zoneG, x0 + k * 0.5 + 0.05, 0.62 + Math.floor(rnd() * 2) * 0.55, z - 0.4 + rnd() * 0.3, x0 + k * 0.5 + 0.4, 0.95 + Math.floor(rnd() * 2) * 0.55, z + 0.3, GOODS[k % GOODS.length]);
        solid(x0, z - 0.45, x1, z + 0.45, 1.7);
      }
      for (const x of [-12, -6]) { box(zoneG, x, 0, -7.5, x + 3, 1, -6.5, '#3a3f44'); box(zoneG, x + 2, 1, -7.4, x + 2.8, 1.5, -6.9, '#1b2430'); solid(x, -7.5, x + 3, -6.5); }
      for (let k = 0; k < 5; k++) { const g = new THREE.Group(); g.position.set(8 + k * 1.1, 0, -7); zoneG.add(g); cube(g, -4, 2, -3, 8, 6, 6, '#bdc3c7'); cube(g, -4, 0, -3, 1, 2, 1, '#2b2b2b'); }
      anchors = [[-9, -20], [9, -20], [-9, -16], [9, -16], [-9, -12], [-9, -8], [9, -8], [8, -12], [0, -14], [-10, 16], [10, 16]];
      crater(-20, 6, 2.2); crater(12, 4, 1.6);
      for (const [x, z] of [[-24, -14], [24, -10], [22, 8], [-24, 22], [2, 26]]) tree(x, z, 1);
    },
  };

  // ── 떨어진 아이템 (노란 빛기둥)
  const lootG = new THREE.Group(); scene.add(lootG);
  const loot = [];
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffc83d', transparent: true, opacity: 0.5, depthWrite: false });
  function addLoot(id, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); lootG.add(g);
    const m = makeItem(id); m.rotation.y = Math.random() * 6.28; g.add(m);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), beamMat); b.position.y = 1.1; g.add(b);
    const it = { id, x, z, g, state: 'ground', ph: Math.random() * 6 }; loot.push(it); return it;
  }
  const pickLoot = () => { const L = ZONES[zone].loot; return L[Math.floor(Math.random() * L.length)]; };
  function freePos(minD = 4) {
    for (let k = 0; k < 120; k++) {
      let x, z;
      if (Math.random() < 0.7) { const [rx, rz] = anchors[Math.floor(Math.random() * anchors.length)]; x = rx + (Math.random() - 0.5) * 6; z = rz + (Math.random() - 0.5) * 5; }
      else { const a = Math.random() * 6.28, d = minD + Math.random() * (OUT.r - minD - 1.5); x = Math.cos(a) * d; z = Math.sin(a) * d; }
      if (Math.hypot(x, z) > minD && Math.hypot(x, z) < OUT.r - 1 && !blocked(x, z, 0.45)) return [x, z];
    }
    return [6, 6];
  }

  // ── 적: 건우대전쟁의 Doge·Snache
  const foes = [], foeG = new THREE.Group(); scene.add(foeG);
  const hpBg = new THREE.SpriteMaterial({ color: '#1b1b1b', depthWrite: false }), hpFg = new THREE.SpriteMaterial({ color: '#ff4a5a', depthWrite: false });
  function addFoe(kind, x, z, day) {
    const m = buildEnemy(kind), F = FOE[kind]; m.root.position.set(x, 0, z); foeG.add(m.root);
    const bg = new THREE.Sprite(hpBg), fg = new THREE.Sprite(hpFg); bg.scale.set(0.72, 0.09, 1); fg.scale.set(0.68, 0.06, 1); bg.position.y = fg.position.y = m.height + 0.3; fg.position.z = 0.001; m.root.add(bg, fg);
    m.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const max = F.hp + day * 6;
    const a = { kind, F, m, g: m.root, bg, fg, x, z, face: Math.random() * 6.28, hp: max, max, tx: x, tz: z, wait: 0, atk: 0, flash: 0, alert: 0, dead: 0, t: Math.random() * 6, speed: F.speed + Math.min(1, day * 0.1), dmg: F.dmg + day };
    foes.push(a); return a;
  }
  const pickFoe = () => { const w = ZONES[zone].foes, tot = Object.values(w).reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; } return 'doge'; };

  function blocked(x, z, r) {
    if (Math.hypot(x, z) > OUT.r - r) return true;
    if (Math.hypot(x, z) < 0.7 + r) return true; // 해치
    for (const b of solids) {
      if (b.c) { if (Math.hypot(x - b.x, z - b.z) < b.r + r) return true; continue; }
      const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
    }
    return false;
  }
  function kill(a, onKill) { a.dead = 0.001; onKill?.(a); if (Math.random() < 0.5) addLoot(pickLoot(), a.x, a.z); }

  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 200);
  let day = 1, spawnT = 0;
  return {
    scene, camera, spots, blocked, loot, foes, freePos, ZONES,
    get zone() { return zone; },
    camOk: q => q.y > 0.25 && Math.hypot(q.x, q.z) < OUT.r + 4 && !solids.some(b => b.h > q.y - 0.1 && (b.c ? Math.hypot(q.x - b.x, q.z - b.z) < b.r + 0.2 : q.x > b.x0 - 0.2 && q.x < b.x1 + 0.2 && q.z > b.z0 - 0.2 && q.z < b.z1 + 0.2)),
    reset(d, z = 'town') { // 하루 한 번 탐사: 지역을 짓고 아이템·적을 뿌려요
      day = d; zone = z; spawnT = 0; seed = { town: 7, park: 31, mart: 97 }[z];
      zoneG.clear(); solids = []; anchors = [];
      BUILD[z](); groundMat.color.set(ZONES[z].ground);
      lootG.clear(); loot.length = 0; foeG.clear(); foes.length = 0;
      for (let i = 0; i < 18; i++) { const [x, y] = freePos(3); addLoot(pickLoot(), x, y); }
      if (Math.random() < 0.5) { const [x, y] = freePos(8); addLoot(WEAPONS[Math.floor(Math.random() * WEAPONS.length)], x, y); }
      for (let i = 0; i < 3 + Math.min(6, d); i++) { const [x, y] = freePos(11); addFoe(pickFoe(), x, y, d); }
    },
    take(it) { it.state = 'held'; it.g.removeFromParent(); },
    drop(id, x, z) { return addLoot(id, x, z); },
    // 정면 부채꼴 공격
    hit(x, z, face, dmg, range, onKill) {
      let hits = 0;
      for (const a of foes) {
        if (a.dead) continue;
        const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz); if (d > range) continue;
        let ang = Math.atan2(dx, dz) - face; ang = Math.atan2(Math.sin(ang), Math.cos(ang)); if (Math.abs(ang) > 1.05 && d > 0.7) continue;
        hits++; a.hp -= dmg; a.flash = 0.18; a.alert = 6;
        const kx = d > 0.01 ? dx / d : 0, kz = d > 0.01 ? dz / d : 1; for (let k = 0; k < 6; k++) { const nx = a.x + kx * 0.12, nz = a.z + kz * 0.12; if (!blocked(nx, nz, 0.35)) { a.x = nx; a.z = nz; } }
        if (a.hp <= 0) kill(a, onKill);
      }
      return hits;
    },
    // 적 움직임: 가까우면 쫓아와 물고, 멀면 어슬렁
    tick(dt, P, onHit, others = [], onKill) {
      spawnT += dt;
      if (spawnT > 20 && foes.filter(a => !a.dead).length < 4 + day) { spawnT = 0; const r = Math.random() * 6.28, x = Math.cos(r) * (OUT.r - 2), z = Math.sin(r) * (OUT.r - 2); if (!blocked(x, z, 0.5)) addFoe(pickFoe(), x, z, day).alert = 8; }
      for (const a of foes) {
        if (a.dead) { a.dead += dt; a.g.scale.setScalar(Math.max(0.01, 1 - a.dead * 3)); a.g.position.y = a.dead * 2; a.g.rotation.y += dt * 12; if (a.dead > 0.4) a.g.visible = false; continue; }
        const dp = Math.hypot(P.x - a.x, P.z - a.z); a.alert = Math.max(0, a.alert - dt);
        let tx = a.tx, tz = a.tz, sp = 0.9;
        const near = Math.hypot(P.x, P.z) > 1.6; // 해치 근처는 안전: 쫓지도 물지도 않아요
        if ((dp < 9 || a.alert > 0) && near) { tx = P.x; tz = P.z; sp = a.speed; }
        else if (Math.hypot(a.tx - a.x, a.tz - a.z) < 0.3) { a.wait -= dt; if (a.wait <= 0) { const r = Math.random() * 6.28, d = 2 + Math.random() * 5; a.tx = a.x + Math.cos(r) * d; a.tz = a.z + Math.sin(r) * d; a.wait = 1 + Math.random() * 2; } }
        const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); let moving = false;
        if (d > (sp > 1 ? a.F.reach * 0.75 : 0.1)) {
          let mx = dx / d * sp * dt, mz = dz / d * sp * dt;
          for (const o of foes) if (o !== a && !o.dead) { const ox = a.x - o.x, oz = a.z - o.z, od = Math.hypot(ox, oz); if (od < 0.9 && od > 0.01) { mx += ox / od * dt; mz += oz / od * dt; } }
          if (!blocked(a.x + mx, a.z, 0.35)) { a.x += mx; moving = true; } if (!blocked(a.x, a.z + mz, 0.35)) { a.z += mz; moving = true; }
          if (!moving) { a.tx = a.x; a.tz = a.z; }
        }
        if (d > 0.05) { let r = Math.atan2(dx, dz) - a.face; r = Math.atan2(Math.sin(r), Math.cos(r)); a.face += r * Math.min(1, dt * 8); }
        a.atk = Math.max(0, a.atk - dt);
        if (dp < a.F.reach && a.atk <= 0 && P.y < 0.6 && near) { a.atk = a.F.cd; a.swingT = 0.3; onHit(a.dmg, a); }
        for (const b of others) if (Math.hypot(b.x - a.x, b.z - a.z) < 1.4) { b.hitT = (b.hitT || 0) - dt; if (b.hitT <= 0) { b.hitT = 1.2; a.hp -= 14; a.flash = 0.15; if (a.hp <= 0) { kill(a, onKill); break; } } }
        if (a.dead) continue;
        a.t += dt; a.swingT = Math.max(0, (a.swingT || 0) - dt);
        a.g.position.set(a.x, 0, a.z); a.g.rotation.y = a.face; a.m.animate(a.t, moving, a.swingT > 0);
        a.flash = Math.max(0, a.flash - dt); a.m.parts.body.scale.setScalar(a.flash > 0 ? 1.15 : 1);
        const k = Math.max(0, a.hp / a.max); a.fg.scale.x = 0.68 * k; a.fg.position.x = -0.34 * (1 - k);
        a.fg.visible = a.bg.visible = a.hp < a.max;
      }
    },
    update(t, dt = 0.016) {
      ufo.position.x = Math.sin(t * 0.12) * 20; ufo.position.y = 22 + Math.sin(t * 0.9) * 0.6; disc.rotation.y = t * 0.8;
      clouds.rotation.y = t * 0.01;
      zoneG.children.forEach(o => { if (o.userData.goo) o.material.emissiveIntensity = 0.5 + Math.sin(t * 3 + o.position.x) * 0.25; });
      homeBeam.material.opacity = 0.16 + Math.sin(t * 3) * 0.06;
      for (const it of loot) if (it.state === 'ground') { it.ph += dt * 2; it.g.children[0].position.y = 0.08 + Math.sin(it.ph) * 0.06; it.g.children[0].rotation.y += dt * 0.8; }
    },
  };
}
