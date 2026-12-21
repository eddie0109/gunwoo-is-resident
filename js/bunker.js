// GUNWOO IS RESIDENT 3D — 벙커 내부 (외계인 습격 뒤 대피하는 곳)
// 바닥 x −8~8, z −5~5, 천장 높이 3.6. 철문은 북쪽 벽(z=−5) 가운데, 천장 해치로 들어와요.
import * as THREE from 'three';
import { V, cube, mat } from './voxel.js';
import { makeItem } from './items.js';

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

export const ROOM = { x0: -8, x1: 8, z0: -5, z1: 5, h: 3.6 };
export function makeBunkerScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a2622'); scene.fog = new THREE.Fog('#2a2622', 14, 30);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x7a6e5c, 1.05); scene.add(hemi);
  const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), texMat(CONCRETE(), W, D, '#d2cabb')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), texMat(METAL(), W / 2, D / 2, '#6a6e72')); ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM.h; scene.add(ceil);
  const wallMat = texMat(CONCRETE(), W, ROOM.h * 1.5, '#efe4cf');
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
  solid(-7.3, -4.4, -5.1, -2.8); spots.push({ id: 'generator', x: -6.2, z: -2.3, label: '⚡ 발전기 (연료 넣기)' });
  // 제작·수리대 (동쪽 북쪽)
  const bench = new THREE.Group(); bench.position.set(5.8, 0, -3.8); scene.add(bench);
  cube(bench, -14, 8, -6, 28, 1.5, 12, '#7a5532'); for (const [x, z] of [[-13, -5], [12, -5], [-13, 4], [12, 4]]) cube(bench, x, 0, z, 1.5, 8, 1.5, '#4d3620');
  cube(bench, -9, 9.5, -2, 5, 1, 3, '#9ca3af'); cube(bench, -2, 9.5, -3, 2, 3, 2, '#b83a2a'); cube(bench, 3, 9.5, -1, 7, 0.8, 1.2, '#7a8496'); cube(bench, 6, 9.5, -4, 2, 2, 2, '#d8c070');
  solid(4.3, -4.5, 7.3, -3.1); spots.push({ id: 'workbench', x: 5.8, z: -2.5, label: '🛠 제작대 (조합하기)' });
  // 침대 (서쪽 남쪽)
  const bed = new THREE.Group(); bed.position.set(-6.3, 0, 3.4); scene.add(bed);
  cube(bed, -10, 0, -6, 20, 4, 12, '#4a4f55'); cube(bed, -9.5, 4, -5.5, 19, 2, 11, '#7c8a6a'); cube(bed, -9, 6, -5, 5, 1.5, 10, '#d8d2c0');
  cube(bed, -10, 4, -6, 1, 8, 12, '#3a3f44');
  solid(-7.3, 2.8, -5.3, 4.6); spots.push({ id: 'bed', x: -6.3, z: 2.2, label: '🛏 잠자기 (다음 날로)' });
  // 지도 걸이 (동쪽 벽)
  const map = new THREE.Group(); map.position.set(ROOM.x1, 0, 1.6); map.rotation.y = -Math.PI / 2; scene.add(map);
  cube(map, -9, 10, 0, 18, 12, 0.6, '#6b4a2a'); cube(map, -8, 11, 0.6, 16, 10, 0.3, '#a8835a');
  cube(map, -1, 21, 0.9, 2, 2, 0.5, '#c0392b');
  spots.push({ id: 'map', x: 7.0, z: 1.6, label: '🗺 생존 일지 보기' });
  // 문 앞 상호작용
  spots.push({ id: 'door', x: 0, z: -3.9, label: '🚪 벙커 문 상태 보기' });
  // 잡동사니: 선반·통·상자
  const shelf = new THREE.Group(); shelf.position.set(2.6, 0, 4.6); scene.add(shelf);
  cube(shelf, -12, 0, -3, 24, 20, 1, '#3a3f44'); for (const y of [0, 7, 14]) cube(shelf, -12, y, -3, 24, 0.8, 6, '#5a5f64');
  const goods = ['#c0392b', '#e8c12a', '#4a90d0', '#7dbf5a', '#d0d0d0'];
  for (let i = 0; i < 9; i++) cube(shelf, -11 + (i % 5) * 4.6, 0.8 + Math.floor(i / 5) * 7, -1.5, 2.6, 3.4, 2.6, goods[i % 5]);
  solid(1.4, 4.2, 3.8, 5);
  for (const [x, z, c] of [[7.1, 4.1, '#7a3b2e'], [6.3, 4.4, '#3e5a3a'], [-2.8, 4.3, '#5a5f64']]) { const b = new THREE.Group(); b.position.set(x, 0, z); scene.add(b); cube(b, -3, 0, -3, 6, 9, 6, c); cube(b, -3.3, 2, -3.3, 6.6, 0.6, 6.6, '#2a2d31'); cube(b, -3.3, 7, -3.3, 6.6, 0.6, 6.6, '#2a2d31'); solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35); }
  for (const [x, z] of [[1.6, -4.3], [2.4, -4.4], [-2.2, -4.3]]) { const b = new THREE.Group(); b.position.set(x, 0, z); scene.add(b); cube(b, -3.5, 0, -3.5, 7, 6, 7, '#8a6a3a'); cube(b, -3.5, 2.6, -3.6, 7, 0.8, 7.2, '#5e4826'); solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35); }

  // 🌱 텃밭 상자 (남쪽 벽) — 밤마다 자라요
  const garden = new THREE.Group(); garden.position.set(-0.5, 0, 4.45); scene.add(garden);
  cube(garden, -13, 0, -4, 26, 5, 8, '#6b4424'); cube(garden, -12.5, 5, -3.5, 25, 0.5, 7, '#4a3020');
  const growLamp = cube(garden, -12, 24, -2, 24, 1, 3, '#ff7ad9', '#ff5ac8'); cube(garden, -12, 5, -0.5, 0.6, 19, 0.6, '#59616a'); cube(garden, 11.4, 5, -0.5, 0.6, 19, 0.6, '#59616a');
  const sprouts = []; for (let i = 0; i < 5; i++) { const sp = new THREE.Group(); sp.position.set((-10 + i * 5) * V, 0.55, 0); garden.add(sp); cube(sp, -0.4, 0, -0.4, 0.8, 4, 0.8, '#3f9a3a'); cube(sp, -2, 3, -1, 4, 1.4, 2, '#5bd04a'); cube(sp, -1.2, 4.4, -1.2, 2.4, 2.4, 2.4, '#7fe060'); cube(sp, -1, 6.8, -1, 2, 2, 2, '#ff6a4a'); sp.visible = false; sprouts.push(sp); }
  for (const m of [growLamp]) m.material = m.material.clone();
  solid(-1.9, 4.0, 0.9, 5); spots.push({ id: 'garden', x: -0.5, z: 3.5, label: '🌱 텃밭 돌보기' });
  // 📡 무전 송신기 (동쪽 벽, 지도 북쪽)
  const radio = new THREE.Group(); radio.position.set(7.3, 0, -1.2); radio.rotation.y = -Math.PI / 2; scene.add(radio);
  cube(radio, -6, 0, -4, 12, 8, 7, '#5a4a3a'); cube(radio, -5, 8, -3, 10, 6, 5, '#59616a'); cube(radio, -4, 9, 2, 5, 4, 0.3, '#1b2430');
  const radioLamp = cube(radio, 2, 11, 2, 1.4, 1.4, 0.4, '#5dff7a', '#5dff7a'); cube(radio, 3.6, 9, 2, 1.2, 1.2, 0.5, '#e8c12a');
  cube(radio, 3, 14, -1, 0.6, 14, 0.6, '#bdc3c7');
  radioLamp.material = radioLamp.material.clone();
  solid(6.6, -1.9, 8, -0.5); spots.push({ id: 'radio', x: 6.2, z: -1.2, label: '📡 무전 송신기 (보급 요청)' });
  // 🎯 훈련용 샌드백 (가운데 북쪽) — 휘둘러서 맞히면 힘이 세져요
  const dummy = new THREE.Group(); dummy.position.set(-2.6, 0, -1.4); scene.add(dummy);
  cube(dummy, -4, 0, -4, 8, 1, 8, '#3a3f44'); const bag = new THREE.Group(); bag.position.y = 0.1; dummy.add(bag);
  cube(bag, -0.5, 0, -0.5, 1, 6, 1, '#59616a'); cube(bag, -3, 6, -3, 6, 12, 6, '#c0392b'); cube(bag, -3.2, 10, -3.2, 6.4, 1, 6.4, '#e8c12a'); cube(bag, -2, 18, -2, 4, 4, 4, '#ffd9a8');
  cube(bag, -1.2, 19.5, 2, 0.8, 0.8, 0.2, '#1b2430'); cube(bag, 0.4, 19.5, 2, 0.8, 0.8, 0.2, '#1b2430');
  solid(-3, -1.8, -2.2, -1); spots.push({ id: 'dummy', x: -2.6, z: -0.3, r: 1.5, label: '🎯 샌드백 — 클릭(공격)으로 훈련' });
  // 🕹 건우 오락기 (서쪽 벽 가운데)
  const arcade = new THREE.Group(); arcade.position.set(-7.55, 0, -0.4); arcade.rotation.y = Math.PI / 2; scene.add(arcade);
  cube(arcade, -4, 0, -3.5, 8, 16, 7, '#2a4a8a'); cube(arcade, -4, 16, -3.5, 8, 3, 5, '#ffc83d', '#ffb000'); cube(arcade, -3.4, 9, 3.4, 6.8, 5.5, 0.3, '#0b1a2e');
  const screenM = cube(arcade, -3, 9.4, 3.6, 6, 4.7, 0.1, '#7dff5a', '#3dff6a'); cube(arcade, -4, 6, 3.5, 8, 2.4, 2.5, '#1b2430'); cube(arcade, -2, 8.4, 4.8, 0.8, 1.6, 0.8, '#e0402a'); cube(arcade, 1, 8.4, 4.8, 1, 0.6, 1, '#ffc83d');
  screenM.material = screenM.material.clone();
  solid(-8, -1.1, -7.1, 0.3); spots.push({ id: 'arcade', x: -6.6, z: -0.4, label: '🕹 건우 오락기 (외계인 잡기)' });

  // 천장 해치 + 사다리 (여기로 뛰어 들어왔어요)
  const HX = -35; // 해치·사다리 x(복셀) — 서쪽으로 비켜 둠
  cube(scene, HX - 8, ROOM.h * 10 - 0.6, 15, 16, 0.6, 16, '#59616a'); cube(scene, HX - 6, ROOM.h * 10 - 0.9, 17, 12, 0.4, 12, '#2a2d31');
  for (const x of [-5, 4]) cube(scene, HX + x, 0, 23, 1, ROOM.h * 10, 1, '#8a9096');
  for (let y = 3; y < ROOM.h * 10; y += 4) cube(scene, HX - 5, y, 23, 10, 0.6, 0.6, '#8a9096');
  spots.push({ id: 'hatch', x: HX / 10, z: 1.5, label: '🪜 해치 — 바깥 탐사 나가기' });
  // 저장한 아이템이 놓이는 자리 (동쪽 바닥)
  const stash = new THREE.Group(); scene.add(stash);
  function showItems(list) {
    stash.clear();
    list.forEach((id, i) => { const it = makeItem(id); it.position.set(2.2 + (i % 6) * 0.55, 0.02, 1.2 + Math.floor(i / 6) * 0.55); it.rotation.y = (i * 1.7) % 6.28; stash.add(it); });
    const n = Math.max(1, Math.ceil(list.length / 6));
    spots.forEach((s, k) => { if (s.id === 'stash') spots.splice(k, 1); });
    if (list.length) spots.push({ id: 'stash', x: 2.2 + 1.4, z: 1.2 + n * 0.55 + 0.4, r: 1.6, label: `📦 보관함 열기 (${list.length}개)` });
  }
  function blocked(x, z, r) {
    if (x < ROOM.x0 + r || x > ROOM.x1 - r || z < ROOM.z0 + 0.45 + r || z > ROOM.z1 - r) return true;
    for (const b of solids) { const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true; }
    return false;
  }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 80);
  return {
    scene, camera, solids, spots, door, lamps, genLamp, blocked, showItems,
    dummy: { x: -2.6, z: -1.4 }, hitT: 0,
    setGarden(stage) { sprouts.forEach((sp, i) => { sp.visible = stage > 0; const k = [0, 0.35, 0.7, 1][stage] || 0; sp.scale.set(k, k, k); sp.children[3].visible = stage >= 3; }); },
    hitDummy() { this.hitT = 1; },
    powerK: 1, flashT: 0,
    setPower(p) { this.powerK = p <= 0 ? 0.1 : p < 15 ? (Math.random() < 0.1 ? 0.2 : 0.8) : 1; },
    flash() { this.flashT = 1; },
    camOk: p => !(p.x < ROOM.x0 + 0.15 || p.x > ROOM.x1 - 0.15 || p.z < ROOM.z0 + 0.15 || p.z > ROOM.z1 - 0.15 || p.y > ROOM.h - 0.1 || p.y < 0.15),
    doorOpen: 0, doorY: 0,
    update(t, dt = 0.016) {
      if (this.flashT > 0) this.flashT -= dt;
      lamps.forEach((l, i) => { l.intensity = 14 * this.powerK * (1 + this.flashT * 0.8) * (Math.random() < 0.015 ? 0.3 : 1) * (0.95 + Math.sin(t * 7 + i) * 0.04); });
      // 출발하면 문이 잠깐 위로 열렸다가 다시 닫혀요
      if (this.doorOpen > 0) this.doorOpen -= dt;
      const want = this.doorOpen > 0 ? 2.3 : 0; this.doorY += (want - this.doorY) * Math.min(1, dt * 2.5);
      door.door.position.y = this.doorY; door.wheel.rotation.z = this.doorY * 3;
      const open = this.doorY > 0.05; door.light.color.set(open ? 0x5dff7a : 0xff3b2f); door.lampMesh.material = mat(open ? '#5dff7a' : '#ff3b2f', open ? '#5dff7a' : '#ff3b2f');
      door.light.intensity = 1.2 + Math.max(0, Math.sin(t * 2.6)) * 1.8;
      genLamp.material.emissiveIntensity = Math.sin(t * 5) > 0 ? 1.2 : 0.2;
      radioLamp.material.emissiveIntensity = Math.sin(t * 3) > 0 ? 1.4 : 0.1; screenM.material.emissiveIntensity = 0.6 + Math.sin(t * 9) * 0.3;
      growLamp.material.emissiveIntensity = 0.8 + Math.sin(t * 1.5) * 0.2;
      if (this.hitT > 0) this.hitT = Math.max(0, this.hitT - dt * 1.6);
      bag.rotation.x = Math.sin(t * 18) * 0.35 * this.hitT; bag.rotation.z = Math.cos(t * 13) * 0.2 * this.hitT;
    },
  };
}
