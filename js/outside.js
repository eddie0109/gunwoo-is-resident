// GUNWOO IS RESIDENT 3D — 벙커 밖 탐사: 외계인 습격 뒤 무너진 동네
// 해치로 올라오면 90초 동안 폐허를 뒤져 아이템을 챙겨요. 밖은 오염돼 있고 외계인이 돌아다녀요.
// 해치로 돌아와 E를 누르면 챙긴 것이 모두 벙커 보관함으로 들어가요.
import * as THREE from 'three';
import { cube, mat } from './voxel.js';
import { makeItem, ITEM_IDS } from './items.js';

export const OUT = { r: 30 };
// 폐허에서 잘 나오는 것 (식량·연료가 조금 더 자주)
const LOOT = [...ITEM_IDS, 'can', 'can', 'bread', 'water', 'battery', 'gas', 'plank', 'medkit'];

export function makeOutsideScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3a2b48'); scene.fog = new THREE.Fog('#4a3552', 16, 58);
  scene.add(new THREE.HemisphereLight(0xc9a6d8, 0x4a4030, 1.15));
  const sun = new THREE.DirectionalLight(0xffb36b, 1.9); sun.position.set(-14, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 70 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);
  const lam = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true });
  const box = (parent, x0, y0, z0, x1, y1, z1, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), lam(c)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const solids = [], spots = [];
  const solid = (x0, z0, x1, z1) => solids.push({ x0, z0, x1, z1 });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // 늘 같은 동네 모양

  // ── 땅: 시든 풀 + 재 얼룩 + 갈라진 길
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), lam('#6d7550')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  box(scene, -1.6, 0, -40, 1.6, 0.02, 40, '#55524c'); box(scene, -40, 0, -1.6, 40, 0.021, 1.6, '#55524c');
  for (let i = 0; i < 18; i++) { const z = -38 + i * 4.4; box(scene, -0.12, 0.022, z, 0.12, 0.03, z + 2, '#c9b25a'); box(scene, z, 0.023, -0.12, z + 2, 0.031, 0.12, '#c9b25a'); }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = 4 + rnd() * 30, s = 0.8 + rnd() * 2.2; const m = new THREE.Mesh(new THREE.CircleGeometry(s, 7), lam(rnd() < 0.5 ? '#45443f' : '#5b5a49')); m.rotation.x = -Math.PI / 2; m.position.set(Math.cos(a) * d, 0.012 + i * 0.0003, Math.sin(a) * d); m.receiveShadow = true; scene.add(m); }
  // 운석 구덩이 (초록 오염물이 빛나요)
  const goo = [];
  for (const [x, z, r] of [[9, 8, 2.2], [-11, -6, 2.6], [5, -15, 1.8], [-6, 16, 2.0], [19, -4, 1.7]]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45, 5, 12), lam('#4a4237')); rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.1, z); rim.castShadow = rim.receiveShadow = true; scene.add(rim);
    const g = new THREE.Mesh(new THREE.CircleGeometry(r - 0.2, 12), new THREE.MeshStandardMaterial({ color: '#7dff5a', emissive: '#3fd12a', emissiveIntensity: 0.9, roughness: 0.4 })); g.rotation.x = -Math.PI / 2; g.position.set(x, 0.05, z); scene.add(g); goo.push(g);
    solids.push({ c: true, x, z, r: r - 0.3 });
  }

  // ── 무너진 집들: 벽 일부만 남고, 잔해가 흩어져 있어요
  const WALLC = ['#d9c3a0', '#a9bcd0', '#d8a9b5', '#b9d0a8', '#c9b3d9'];
  const ruins = [[-12, 7], [12, -9], [-14, -14], [14, 12], [0, -22], [-22, 2], [22, 2], [-5, 24], [8, 22], [-20, 18], [20, -18]];
  ruins.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (i % 4) * Math.PI / 2; scene.add(g);
    const c = WALLC[i % WALLC.length], w = 3.2, d = 2.6, wh = () => 0.8 + rnd() * 2.2;
    box(g, -w, 0, -d, w, 0.06, d, '#8a6a46'); // 바닥 마루
    // 벽 조각 (월드 좌표 충돌상자는 회전에 맞춰 계산)
    const seg = (x0, z0, x1, z1, h) => {
      box(g, x0, 0, z0, x1, h, z1, c);
      if (h > 1.4) box(g, x0, h - 0.12, z0, x1, h, z1, '#6b5a4a');
      const pts = [[x0, z0], [x1, z1]].map(([a, b]) => { const r = g.rotation.y, cx = Math.cos(r), sx = Math.sin(r); return [x + a * cx + b * sx, z - a * sx + b * cx]; });
      solid(Math.min(pts[0][0], pts[1][0]), Math.min(pts[0][1], pts[1][1]), Math.max(pts[0][0], pts[1][0]), Math.max(pts[0][1], pts[1][1]));
    };
    seg(-w, -d - 0.1, -w + 2.2, -d + 0.1, wh()); seg(0.4, -d - 0.1, w, -d + 0.1, wh());
    seg(-w - 0.1, -d, -w + 0.1, 0.6, wh()); seg(w - 0.1, -1.2, w + 0.1, d, wh());
    seg(-w, d - 0.1, -1.4, d + 0.1, wh() * 0.6);
    for (let k = 0; k < 7; k++) { const s = 0.15 + rnd() * 0.35, rx = (rnd() - 0.5) * 2 * w, rz = (rnd() - 0.5) * 2 * d; const m = box(g, rx - s, 0, rz - s, rx + s, s * 1.2, rz + s, rnd() < 0.5 ? c : '#7a6a5a'); m.rotation.y = rnd() * 3; }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.2, 4), lam(['#b84a4a', '#3f63a8', '#c4701f'][i % 3])); roof.position.set(1.4, 0.45, 0.8); roof.rotation.set(0.9, 0.7, 0.4); roof.castShadow = true; g.add(roof);
  });
  // 불탄 나무, 뒤집힌 차
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.28, d = 7 + rnd() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (ruins.some(([rx, rz]) => Math.hypot(rx - x, rz - z) < 5) || Math.abs(x) < 2.2 || Math.abs(z) < 2.2) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    cube(g, -1.5, 0, -1.5, 3, 16 + rnd() * 8, 3, '#2e241c'); cube(g, -6, 12, -0.8, 6, 1.4, 1.4, '#2e241c'); cube(g, 1, 15, -0.7, 5, 1.2, 1.2, '#2e241c');
    if (rnd() < 0.5) cube(g, -4, 18, -4, 8, 4, 8, '#3d3a2c');
    solids.push({ c: true, x, z, r: 0.25 });
  }
  for (const [x, z, r] of [[4.5, 9, 0.4], [-8, -18, 1.9], [17, 6, 2.6]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; scene.add(g);
    cube(g, -9, 3, -4.5, 18, 6, 9, '#6d8fb0'); cube(g, -5, 9, -4, 10, 4, 8, '#4c6a88'); cube(g, -4.5, 9.5, -4.2, 9, 3, 8.4, '#9fc3e0');
    for (const [a, b] of [[-7, -5.5], [5, -5.5], [-7, 4.5], [5, 4.5]]) cube(g, a, 0, b, 3, 3, 1, '#1b1b1b');
    const c = Math.cos(r), s = Math.sin(r), hx = Math.abs(0.9 * c) + Math.abs(0.45 * s), hz = Math.abs(0.9 * s) + Math.abs(0.45 * c);
    solid(x - hx, z - hz, x + hx, z + hz);
  }
  // 오염 구역 경계: 빨간 경고 기둥
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * Math.PI * 2, x = Math.cos(a) * (OUT.r + 0.6), z = Math.sin(a) * (OUT.r + 0.6);
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    cube(g, -1, 0, -1, 2, 12, 2, '#3a3a3a'); cube(g, -1.2, 12, -1.2, 2.4, 1.4, 2.4, '#ff4a3a', '#ff2a1a');
    cube(g, -1.1, 4, -1.1, 2.2, 1.6, 2.2, '#f2c230'); cube(g, -1.1, 8, -1.1, 2.2, 1.6, 2.2, '#f2c230');
  }

  // ── 벙커 해치 (나가는 곳·돌아오는 곳)
  const hatch = new THREE.Group(); scene.add(hatch);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.22, 16), lam('#59616a')); ring.position.y = 0.11; ring.castShadow = ring.receiveShadow = true; hatch.add(ring);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.23, 16), new THREE.MeshBasicMaterial({ color: '#07080a' })); hole.position.y = 0.115; hatch.add(hole);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16), lam('#8a9096')); lid.position.set(-1.1, 0.8, 0); lid.rotation.z = 1.4; lid.castShadow = true; hatch.add(lid);
  for (const z of [-0.45, 0.45]) cube(hatch, -0.5, 2.2, z * 10 - 0.5, 1, 6, 1, '#8a9096');
  const homeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#b6ff3a', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); homeBeam.position.y = 4.5; hatch.add(homeBeam);
  solids.push({ c: true, x: 0, z: 0, r: 0.7 });
  spots.push({ id: 'hatch', x: 0, z: 0, r: 1.9, label: '🕳 벙커로 돌아가기' });

  // ── 하늘의 UFO (가끔 초록 빛을 내려요)
  const ufo = new THREE.Group(); ufo.position.set(0, 16, -26); scene.add(ufo);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#9aa4b4', metalness: 0.5, roughness: 0.35, flatShading: true })); ufo.add(disc);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7dff9a', emissive: '#2fd16a', emissiveIntensity: 0.7, transparent: true, opacity: 0.85 })); dome.position.y = 0.4; ufo.add(dome);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffe14a' : '#ff5a8a' })); l.position.set(Math.cos(a) * 4, -0.2, Math.sin(a) * 4); ufo.add(l); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.4, 16, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#7dff5a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = -8.4; ufo.add(beam);

  // ── 떨어진 아이템 (빛기둥으로 멀리서도 보여요)
  const lootG = new THREE.Group(); scene.add(lootG);
  const loot = [];
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.35, depthWrite: false });
  function addLoot(id, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); lootG.add(g);
    const m = makeItem(id); m.rotation.y = Math.random() * 6.28; g.add(m);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), beamMat); b.position.y = 1.1; g.add(b);
    const it = { id, x, z, g, state: 'ground', ph: Math.random() * 6 }; loot.push(it); return it;
  }
  function freePos(minD = 4) {
    for (let k = 0; k < 80; k++) {
      let x, z;
      if (rnd() < 0.65) { const [rx, rz] = ruins[Math.floor(Math.random() * ruins.length)]; x = rx + (Math.random() - 0.5) * 6; z = rz + (Math.random() - 0.5) * 5; }
      else { const a = Math.random() * 6.28, d = minD + Math.random() * (OUT.r - minD - 1.5); x = Math.cos(a) * d; z = Math.sin(a) * d; }
      if (Math.hypot(x, z) > minD && Math.hypot(x, z) < OUT.r - 1 && !blocked(x, z, 0.45)) return [x, z];
    }
    return [6, 6];
  }

  // ── 외계인: 초록 몸, 큰 머리, 까만 눈, 빛나는 더듬이
  const aliens = [], alienG = new THREE.Group(); scene.add(alienG);
  const hpBg = new THREE.SpriteMaterial({ color: '#1b1b1b', depthWrite: false }), hpFg = new THREE.SpriteMaterial({ color: '#ff4a5a', depthWrite: false });
  function buildAlien() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    cube(body, -2.5, 3, -2, 5, 5, 4, '#6fd35e'); cube(body, -2.5, 3, 2, 5, 1, 0.3, '#56b347');
    const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-0.13, 0.3, 0); legR.position.set(0.13, 0.3, 0); body.add(legL, legR);
    cube(legL, -0.8, -3, -0.8, 1.6, 3, 1.6, '#4fa842'); cube(legR, -0.8, -3, -0.8, 1.6, 3, 1.6, '#4fa842');
    const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.3, 0.75, 0); armR.position.set(0.3, 0.75, 0); body.add(armL, armR);
    cube(armL, -1.4, -4, -0.7, 1.4, 4, 1.4, '#6fd35e'); cube(armR, 0, -4, -0.7, 1.4, 4, 1.4, '#6fd35e');
    const head = new THREE.Group(); head.position.y = 0.8; body.add(head);
    cube(head, -4, 0, -3.5, 8, 6, 7, '#8cea7a'); cube(head, -3.5, 6, -3, 7, 0.8, 6, '#8cea7a');
    cube(head, -3.4, 1.6, 3.5, 2.6, 3, 0.4, '#101010'); cube(head, 0.8, 1.6, 3.5, 2.6, 3, 0.4, '#101010');
    cube(head, -2.6, 3.4, 3.8, 0.8, 0.8, 0.2, '#ffffff'); cube(head, 1.6, 3.4, 3.8, 0.8, 0.8, 0.2, '#ffffff');
    cube(head, -0.3, 6.8, -0.3, 0.6, 3, 0.6, '#4fa842'); cube(head, -0.8, 9.8, -0.8, 1.6, 1.6, 1.6, '#ff5af0', '#ff2ad8');
    const bg = new THREE.Sprite(hpBg), fg = new THREE.Sprite(hpFg); bg.scale.set(0.72, 0.09, 1); fg.scale.set(0.68, 0.06, 1); bg.position.y = fg.position.y = 1.5; fg.position.z = 0.001; g.add(bg, fg);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    body.scale.setScalar(0.85);
    return { g, body, head, legL, legR, armL, armR, fg, bg };
  }
  function addAlien(x, z, day) {
    const m = buildAlien(); m.g.position.set(x, 0, z); alienG.add(m.g);
    const max = 40 + day * 6;
    const a = { ...m, x, z, face: Math.random() * 6.28, hp: max, max, tx: x, tz: z, wait: 0, atk: 0, flash: 0, alert: 0, dead: 0, ph: Math.random() * 6, speed: 2.0 + Math.min(1.2, day * 0.12) };
    aliens.push(a); return a;
  }

  function blocked(x, z, r) {
    if (Math.hypot(x, z) > OUT.r - r) return true;
    for (const b of solids) {
      if (b.c) { if (Math.hypot(x - b.x, z - b.z) < b.r + r) return true; continue; }
      const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
    }
    return false;
  }

  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 160);
  let day = 1, spawnT = 0;
  const api = {
    scene, camera, solids, spots, blocked, loot, aliens, freePos,
    camOk: q => q.y > 0.25 && Math.hypot(q.x, q.z) < OUT.r + 4,
    reset(d) { // 하루 한 번 탐사: 아이템·외계인을 새로 뿌려요
      day = d; spawnT = 0;
      lootG.clear(); loot.length = 0; alienG.clear(); aliens.length = 0;
      for (let i = 0; i < 16; i++) { const [x, z] = freePos(3); addLoot(LOOT[Math.floor(Math.random() * LOOT.length)], x, z); }
      for (let i = 0; i < 3 + Math.min(6, d); i++) { const [x, z] = freePos(11); addAlien(x, z, d); }
    },
    take(it) { it.state = 'held'; it.g.removeFromParent(); },
    // 정면 부채꼴 공격: 맞은 외계인 수와 쓰러뜨린 수
    hit(x, z, face, dmg, onKill) {
      let hits = 0;
      for (const a of aliens) {
        if (a.dead) continue;
        const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz); if (d > 2.0) continue;
        let ang = Math.atan2(dx, dz) - face; ang = Math.atan2(Math.sin(ang), Math.cos(ang)); if (Math.abs(ang) > 1.05 && d > 0.7) continue;
        hits++; a.hp -= dmg; a.flash = 0.18; a.alert = 6;
        const kx = d > 0.01 ? dx / d : 0, kz = d > 0.01 ? dz / d : 1; for (let k = 0; k < 6; k++) { const nx = a.x + kx * 0.12, nz = a.z + kz * 0.12; if (!blocked(nx, nz, 0.35)) { a.x = nx; a.z = nz; } }
        if (a.hp <= 0) { a.dead = 0.001; onKill?.(a); if (Math.random() < 0.45) { const [lx, lz] = [a.x, a.z]; addLoot(LOOT[Math.floor(Math.random() * LOOT.length)], lx, lz); } }
      }
      return hits;
    },
    // 외계인 움직임: 가까우면 쫓아와 때리고, 멀면 어슬렁
    tick(dt, P, onHit, others = []) {
      spawnT += dt;
      if (spawnT > 16 && aliens.filter(a => !a.dead).length < 4 + day) { spawnT = 0; const a = Math.random() * 6.28; const x = Math.cos(a) * (OUT.r - 2), z = Math.sin(a) * (OUT.r - 2); if (!blocked(x, z, 0.5)) addAlien(x, z, day).alert = 8; }
      for (const a of aliens) {
        if (a.dead) { a.dead += dt; a.g.scale.setScalar(Math.max(0.01, 1 - a.dead * 3)); a.g.position.y = a.dead * 2; a.g.rotation.y += dt * 12; if (a.dead > 0.4) a.g.visible = false; continue; }
        const dp = Math.hypot(P.x - a.x, P.z - a.z); a.alert = Math.max(0, a.alert - dt);
        let tx = a.tx, tz = a.tz, sp = 0.9;
        if (dp < 9 || a.alert > 0) { tx = P.x; tz = P.z; sp = a.speed; }
        else if (Math.hypot(a.tx - a.x, a.tz - a.z) < 0.3) { a.wait -= dt; if (a.wait <= 0) { const r = Math.random() * 6.28, d = 2 + Math.random() * 5; a.tx = a.x + Math.cos(r) * d; a.tz = a.z + Math.sin(r) * d; a.wait = 1 + Math.random() * 2; } }
        const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); let moving = false;
        if (d > (sp > 1 ? 0.75 : 0.1)) {
          let mx = dx / d * sp * dt, mz = dz / d * sp * dt;
          for (const o of aliens) if (o !== a && !o.dead) { const ox = a.x - o.x, oz = a.z - o.z, od = Math.hypot(ox, oz); if (od < 0.8 && od > 0.01) { mx += ox / od * dt; mz += oz / od * dt; } }
          if (!blocked(a.x + mx, a.z, 0.35)) { a.x += mx; moving = true; } if (!blocked(a.x, a.z + mz, 0.35)) { a.z += mz; moving = true; }
          if (!moving) { a.tx = a.x; a.tz = a.z; }
          let r = Math.atan2(dx, dz) - a.face; r = Math.atan2(Math.sin(r), Math.cos(r)); a.face += r * Math.min(1, dt * 8);
        }
        a.atk = Math.max(0, a.atk - dt);
        if (dp < 0.95 && a.atk <= 0 && P.y < 0.6) { a.atk = 1.1; a.swingT = 0.3; onHit(8 + day * 1.5, a); }
        // 동료 봇도 근처 외계인을 때려요
        for (const b of others) if (Math.hypot(b.x - a.x, b.z - a.z) < 1.4) { b.hitT = (b.hitT || 0) - dt; if (b.hitT <= 0) { b.hitT = 1.2; a.hp -= 14; a.flash = 0.15; if (a.hp <= 0) { a.dead = 0.001; if (Math.random() < 0.45) addLoot(LOOT[Math.floor(Math.random() * LOOT.length)], a.x, a.z); } } }
        // 모습
        a.ph += dt * (moving ? 11 : 2.5); const s = Math.sin(a.ph);
        a.g.position.set(a.x, moving ? Math.abs(s) * 0.06 : 0, a.z); a.g.rotation.y = a.face;
        a.legL.rotation.x = moving ? s * 0.7 : 0; a.legR.rotation.x = moving ? -s * 0.7 : 0;
        a.swingT = Math.max(0, (a.swingT || 0) - dt);
        a.armL.rotation.x = a.swingT > 0 ? -1.6 : moving ? -s * 0.6 : 0; a.armR.rotation.x = a.swingT > 0 ? -1.6 : moving ? s * 0.6 : 0;
        a.head.rotation.z = Math.sin(a.ph * 0.5) * 0.08;
        a.flash = Math.max(0, a.flash - dt); a.body.scale.setScalar(a.flash > 0 ? 0.98 : 0.85);
        a.fg.scale.x = 0.68 * Math.max(0, a.hp / a.max); a.fg.position.x = -0.34 * (1 - Math.max(0, a.hp / a.max));
        a.fg.visible = a.bg.visible = a.hp < a.max;
      }
    },
    update(t, dt = 0.016) {
      ufo.position.x = Math.sin(t * 0.15) * 14; ufo.position.y = 16 + Math.sin(t * 0.9) * 0.5; disc.rotation.y = t * 0.8;
      const on = (t % 14) > 10; beam.material.opacity += ((on ? 0.22 : 0) - beam.material.opacity) * Math.min(1, dt * 3);
      for (const g of goo) g.material.emissiveIntensity = 0.7 + Math.sin(t * 3 + g.position.x) * 0.3;
      homeBeam.material.opacity = 0.12 + Math.sin(t * 3) * 0.05;
      for (const it of loot) if (it.state === 'ground') { it.ph += dt * 2; it.g.children[0].position.y = 0.08 + Math.sin(it.ph) * 0.06; it.g.children[0].rotation.y += dt * 0.8; }
    },
  };
  return api;
}
