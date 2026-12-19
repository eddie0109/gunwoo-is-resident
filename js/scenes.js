// GUNWOO IS RESIDENT 3D — 장면: 시작 화면 / 캐릭터 선택 / 로비(벙커)
// 서버·데이터베이스 없이 브라우저 안에서만 동작하는 1단계 화면입니다.
import * as THREE from 'three';
import { V, cube, mat, buildCharacter } from './voxel.js';
import { CHARS } from './data.js';

// ── 공용: 콘크리트·철판 질감 (캔버스로 만든 작은 도트 텍스처)
function pixelTexture(base, speck, size = 32, lines = false) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < size * 6; i++) { g.fillStyle = speck[(rnd() * speck.length) | 0]; g.fillRect((rnd() * size) | 0, (rnd() * size) | 0, 1, 1); }
  if (lines) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, size, 1); g.fillRect(0, 0, 1, size); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texMat(tex, rx, ry, color = '#ffffff') { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, color, roughness: 0.95 }); }
const CONCRETE = () => pixelTexture('#3a3d40', ['#34373a', '#404447', '#2f3235', '#45494c'], 32, true);
const METAL = () => pixelTexture('#4d5358', ['#454b50', '#575d62', '#3f4449'], 16, false);

// 벙커 문 (복셀): 중심 x, 벽면 z, 앞쪽이 +z. lamp: 'red' | 'green'
function bunkerDoor(parent, x, z, lamp = 'red') {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const F = '#2a2d31', D = '#5b6167', D2 = '#4a5055', Y = '#e8c12a', K = '#16181b';
  cube(g, -14, 0, 0, 3, 26, 3, F); cube(g, 11, 0, 0, 3, 26, 3, F); cube(g, -14, 26, 0, 28, 3, 3, F); // 문틀
  const door = new THREE.Group(); g.add(door);
  cube(door, -11, 0, 0.6, 22, 26, 1.6, D);
  for (let i = 0; i < 11; i++) cube(door, -11 + i * 2, 0, 2.1, 1, 3, 0.3, i % 2 ? K : Y); // 노랑·검정 경고 줄무늬
  for (const y of [6, 13, 20]) cube(door, -10, y, 2.1, 20, 0.6, 0.3, D2);                 // 보강판
  const wheel = new THREE.Group(); wheel.position.set(0, 13 * V, 2.4 * V); door.add(wheel);    // 둥근 손잡이
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cube(wheel, Math.cos(a) * 4 - 0.5, Math.sin(a) * 4 - 0.5, 0, 1, 1, 1, '#8a9096'); }
  cube(wheel, -4, -0.4, 0, 8, 0.8, 0.8, '#8a9096'); cube(wheel, -0.4, -4, 0, 0.8, 8, 0.8, '#8a9096');
  const col = lamp === 'green' ? '#5dff7a' : '#ff3b2f';
  const lampMesh = cube(g, -1.5, 30, 1, 3, 2, 2, col, col);
  const light = new THREE.PointLight(lamp === 'green' ? 0x5dff7a : 0xff3b2f, 2.5, 6, 2); light.position.set(0, 31 * V, 0.6); g.add(light);
  return { group: g, door, wheel, lampMesh, light };
}

// ════════ 시작 화면 ════════
export function makeStartScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07080a'); scene.fog = new THREE.FogExp2('#07080a', 0.11);
  scene.add(new THREE.HemisphereLight(0x8090a0, 0x101010, 0.35));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), texMat(CONCRETE(), 20, 20)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), texMat(CONCRETE(), 18, 6, '#9aa0a6')); wall.position.set(0, 5, -3); scene.add(wall);
  const d = bunkerDoor(scene, 0, -3, 'red');
  const spot = new THREE.SpotLight(0xffb060, 40, 14, Math.PI / 5, 0.5, 1.6); spot.position.set(0, 6, 2); spot.target.position.set(0, 1, -2); spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024); scene.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0x4ab0a0, 0.6); rim.position.set(-4, 3, 4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff2dc, 0.9); fill.position.set(3, 2, 8); fill.target.position.set(3.5, 0.8, 0); scene.add(fill, fill.target); // 캐릭터 정면 조명
  const SPOT = { dorag: [2.3, 0.3], gtong: [3.7, 0.4], junchi: [5.2, 0.5], energy: [6.6, -0.3] }; // 로고 오른쪽에 모여 서서 정면을 봐요
  const chars = CHARS.map(c => { const ch = buildCharacter(c.id), [x, z] = SPOT[c.id]; ch.root.position.set(x, 0, z); ch.root.rotation.y = -x * 0.03; scene.add(ch.root); return ch; });
  // 떠다니는 먼지
  const n = 260, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 10; pos[i * 3 + 1] = Math.random() * 5; pos[i * 3 + 2] = (Math.random() - 0.5) * 6; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xd8c8a0, size: 0.035, transparent: true, opacity: 0.55 })); scene.add(dust);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
  return {
    scene, camera,
    update(t, dt) {
      const flick = Math.random() < 0.04 ? 0.25 : 1;
      spot.intensity = 40 * flick * (0.9 + Math.sin(t * 9) * 0.05);
      d.light.intensity = 1.5 + Math.max(0, Math.sin(t * 3.2)) * 2.5; d.lampMesh.visible = Math.sin(t * 3.2) > -0.3;
      d.wheel.rotation.z = Math.sin(t * 0.4) * 0.05;
      chars.forEach((c, i) => c.animate(t + i * 0.7, 'idle'));
      const p = dg.attributes.position.array; for (let i = 0; i < n; i++) { p[i * 3 + 1] -= dt * 0.08; p[i * 3] += Math.sin(t + i) * dt * 0.03; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 5; } dg.attributes.position.needsUpdate = true;
      camera.position.set(2.7 + Math.sin(t * 0.12) * 0.3, 1.3 + Math.sin(t * 0.2) * 0.08, 7.6); camera.lookAt(2.7, 1.05, -1);
    },
  };
}

// ════════ 캐릭터 선택 ════════
export function makeSelectScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0c0e'); scene.fog = new THREE.Fog('#0b0c0e', 8, 18);
  scene.add(new THREE.HemisphereLight(0x9aa4b0, 0x141414, 0.45));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), texMat(CONCRETE(), 26, 26, '#8a9096')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const slots = CHARS.map((c, i) => {
    const x = -3.3 + i * 2.2, g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    cube(g, -6, 0, -6, 12, 2, 12, '#2a2d31'); cube(g, -5.5, 2, -5.5, 11, 0.5, 11, '#3a3f44');
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 32), new THREE.MeshBasicMaterial({ color: 0xb6ff3a, transparent: true, opacity: 0 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.26; g.add(ring);
    const ch = buildCharacter(c.id); ch.root.position.y = 0.25; g.add(ch.root);
    const spot = new THREE.SpotLight(0xfff0d0, 0, 8, Math.PI / 9, 0.6, 1.4); spot.position.set(x, 5.5, 1.2); spot.target = ch.root; spot.castShadow = true; scene.add(spot);
    return { g, ring, ch, spot, x };
  });
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  let sel = 0;
  return {
    scene, camera, slots,
    setSelected(i) { sel = i; },
    pick(ray) { // 3D 캐릭터 클릭 → 번호
      let best = -1, bd = 1e9; slots.forEach((s, i) => { const p = new THREE.Vector3(s.x, 0.8, 0), d = ray.distanceToPoint(p); if (d < 0.9 && d < bd) { bd = d; best = i; } }); return best;
    },
    update(t) {
      slots.forEach((s, i) => {
        const on = i === sel;
        s.spot.intensity += ((on ? 60 : 8) - s.spot.intensity) * 0.15;
        s.ring.material.opacity += ((on ? 0.9 : 0) - s.ring.material.opacity) * 0.15;
        const sc = on ? 1.25 : 1; s.ch.root.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.15);
        s.ch.root.rotation.y = on ? Math.sin(t * 0.7) * 0.22 : Math.sin(t * 0.6 + i) * 0.25; // 정면(원작 모습)을 보여 주며 살짝 흔들기
        s.ch.animate(t + i, on && Math.sin(t * 1.3) > 0.6 ? 'walk' : 'idle');
      });
      const tx = slots[sel].x * 0.35;
      camera.position.set(tx, 1.45, 6.6); camera.lookAt(tx, 1.0, 0); // 눈높이에서 정면으로
    },
  };
}

// ════════ 로비: 벙커 내부 ════════
// 바닥 x −8~8, z −5~5, 천장 높이 3.6. 문은 북쪽 벽(z=−5) 가운데.
export const ROOM = { x0: -8, x1: 8, z0: -5, z1: 5, h: 3.6 };
export function makeLobbyScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050506'); scene.fog = new THREE.Fog('#050506', 10, 26);
  scene.add(new THREE.HemisphereLight(0xffd2a0, 0x1a1410, 0.3));
  const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), texMat(CONCRETE(), W, D, '#a7a39a')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), texMat(METAL(), W / 2, D / 2, '#6a6e72')); ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM.h; scene.add(ceil);
  const wallMat = texMat(CONCRETE(), W, ROOM.h * 1.5, '#b0aaa0');
  const walls = [
    [W, 0, -5, 0], [W, 0, 5, Math.PI], [D, -8, 0, Math.PI / 2], [D, 8, 0, -Math.PI / 2],
  ].map(([w, x, z, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, ROOM.h), wallMat); m.position.set(x, ROOM.h / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; });
  // 바닥 경고선 (문 앞)
  cube(scene, -20, 0.05, -47, 40, 0.1, 2, '#e8c12a');
  const door = bunkerDoor(scene, 0, ROOM.z0, 'red');
  // 천장 등 + 파이프
  const lamps = [[-4, 0], [4, 0]].map(([x, z]) => {
    cube(scene, x * 10 - 4, ROOM.h * 10 - 1, z * 10 - 2, 8, 1, 4, '#fff1c8', '#ffd890');
    const l = new THREE.PointLight(0xffc27a, 9, 12, 1.6); l.position.set(x, ROOM.h - 0.4, z); l.castShadow = true; l.shadow.mapSize.set(512, 512); scene.add(l); return l;
  });
  for (const z of [-30, 30]) cube(scene, -80, ROOM.h * 10 - 3, z, 160, 1.4, 1.4, '#59616a');
  for (const x of [-60, 60]) cube(scene, x, 0, -49.5, 1.4, ROOM.h * 10, 1.4, '#59616a');

  const solids = [], spots = [];  // 충돌 상자(xz), 상호작용 지점
  const solid = (x0, z0, x1, z1) => solids.push({ x0, z0, x1, z1 });
  // 발전기 (서쪽 북쪽 구석)
  const gen = new THREE.Group(); gen.position.set(-6.2, 0, -3.6); scene.add(gen);
  cube(gen, -10, 0, -6, 20, 12, 12, '#3f4a3a'); cube(gen, -9, 12, -5, 18, 2, 10, '#2c342a');
  for (let i = 0; i < 5; i++) cube(gen, -8 + i * 3.4, 3, 6.1, 2, 7, 0.4, '#1d231c');
  const genLamp = cube(gen, 6, 9, 6.1, 2, 2, 0.5, '#ffd23a', '#ffb000');
  cube(gen, 10, 2, -2, 4, 3, 3, '#59616a'); cube(gen, 13, 2, -2, 3, 18, 3, '#59616a');
  solid(-7.3, -4.4, -5.1, -2.8); spots.push({ id: 'generator', x: -6.2, z: -2.3, label: '⚡ 발전기 살펴보기' });
  // 제작·수리대 (동쪽 북쪽)
  const bench = new THREE.Group(); bench.position.set(5.8, 0, -3.8); scene.add(bench);
  cube(bench, -14, 8, -6, 28, 1.5, 12, '#7a5532'); for (const [x, z] of [[-13, -5], [12, -5], [-13, 4], [12, 4]]) cube(bench, x, 0, z, 1.5, 8, 1.5, '#4d3620');
  cube(bench, -9, 9.5, -2, 5, 1, 3, '#9ca3af'); cube(bench, -2, 9.5, -3, 2, 3, 2, '#b83a2a'); cube(bench, 3, 9.5, -1, 7, 0.8, 1.2, '#7a8496'); cube(bench, 6, 9.5, -4, 2, 2, 2, '#d8c070');
  solid(4.3, -4.5, 7.3, -3.1); spots.push({ id: 'bench', x: 5.8, z: -2.5, label: '🛠 제작·수리대 사용하기' });
  // 침대 (서쪽 남쪽)
  const bed = new THREE.Group(); bed.position.set(-6.3, 0, 3.4); scene.add(bed);
  cube(bed, -10, 0, -6, 20, 4, 12, '#4a4f55'); cube(bed, -9.5, 4, -5.5, 19, 2, 11, '#7c8a6a'); cube(bed, -9, 6, -5, 5, 1.5, 10, '#d8d2c0');
  cube(bed, -10, 4, -6, 1, 8, 12, '#3a3f44');
  solid(-7.3, 2.8, -5.3, 4.6); spots.push({ id: 'bed', x: -6.3, z: 2.2, label: '🛏 휴식하기 (마나 회복)' });
  // 지도 걸이 (동쪽 벽)
  const map = new THREE.Group(); map.position.set(ROOM.x1, 0, 1.6); map.rotation.y = -Math.PI / 2; scene.add(map);
  cube(map, -9, 10, 0, 18, 12, 0.6, '#6b4a2a'); cube(map, -8, 11, 0.6, 16, 10, 0.3, '#a8835a');
  cube(map, -1, 21, 0.9, 2, 2, 0.5, '#c0392b');
  spots.push({ id: 'map', x: 7.0, z: 1.6, label: '🗺 지도 걸이 보기' });
  // 문 앞 상호작용
  spots.push({ id: 'door', x: 0, z: -3.9, label: '🚪 벙커 문 열기' });
  // 잡동사니: 선반·통·상자
  const shelf = new THREE.Group(); shelf.position.set(2.6, 0, 4.6); scene.add(shelf);
  cube(shelf, -12, 0, -3, 24, 20, 1, '#3a3f44'); for (const y of [0, 7, 14]) cube(shelf, -12, y, -3, 24, 0.8, 6, '#5a5f64');
  const goods = ['#c0392b', '#e8c12a', '#4a90d0', '#7dbf5a', '#d0d0d0'];
  for (let i = 0; i < 9; i++) cube(shelf, -11 + (i % 5) * 4.6, 0.8 + Math.floor(i / 5) * 7, -1.5, 2.6, 3.4, 2.6, goods[i % 5]);
  solid(1.4, 4.2, 3.8, 5);
  for (const [x, z, c] of [[7.1, 4.1, '#7a3b2e'], [6.3, 4.4, '#3e5a3a'], [-2.8, 4.3, '#5a5f64']]) { const b = new THREE.Group(); b.position.set(x, 0, z); scene.add(b); cube(b, -3, 0, -3, 6, 9, 6, c); cube(b, -3.3, 2, -3.3, 6.6, 0.6, 6.6, '#2a2d31'); cube(b, -3.3, 7, -3.3, 6.6, 0.6, 6.6, '#2a2d31'); solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35); }
  for (const [x, z] of [[1.6, -4.3], [2.4, -4.4], [-2.2, -4.3]]) { const b = new THREE.Group(); b.position.set(x, 0, z); scene.add(b); cube(b, -3.5, 0, -3.5, 7, 6, 7, '#8a6a3a'); cube(b, -3.5, 2.6, -3.6, 7, 0.8, 7.2, '#5e4826'); solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35); }

  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 80);
  return {
    scene, camera, solids, spots, door, lamps, genLamp,
    doorOpen: 0, doorY: 0,
    update(t, dt = 0.016) {
      lamps.forEach((l, i) => { l.intensity = 9 * (Math.random() < 0.015 ? 0.3 : 1) * (0.95 + Math.sin(t * 7 + i) * 0.04); });
      // 출발하면 문이 잠깐 위로 열렸다가 다시 닫혀요
      if (this.doorOpen > 0) this.doorOpen -= dt;
      const want = this.doorOpen > 0 ? 2.3 : 0; this.doorY += (want - this.doorY) * Math.min(1, dt * 2.5);
      door.door.position.y = this.doorY; door.wheel.rotation.z = this.doorY * 3;
      const open = this.doorY > 0.05; door.light.color.set(open ? 0x5dff7a : 0xff3b2f); door.lampMesh.material = mat(open ? '#5dff7a' : '#ff3b2f', open ? '#5dff7a' : '#ff3b2f');
      door.light.intensity = 1.2 + Math.max(0, Math.sin(t * 2.6)) * 1.8;
      genLamp.material.emissiveIntensity = Math.sin(t * 5) > 0 ? 1.2 : 0.2;
    },
  };
}
