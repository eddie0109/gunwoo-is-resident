// GUNWOO IS RESIDENT 3D — 복셀(큐브 조합) 캐릭터
// 「건우대전쟁」 도트 원화의 색을 그대로 3D 상자로 옮겼습니다. 1복셀 = V미터. 캐릭터는 +z 방향(앞)을 봅니다.
import * as THREE from 'three';

export const V = 0.1;
const MATS = new Map();
export function mat(color, emissive) {
  const key = color + '|' + (emissive || '');
  if (!MATS.has(key)) {
    MATS.set(key, new THREE.MeshStandardMaterial({
      color, roughness: 0.82, metalness: 0.05, flatShading: true,
      emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
      emissiveIntensity: emissive ? 0.9 : 0,
    }));
  }
  return MATS.get(key);
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
// (x,y,z) = 상자의 최소 모서리(복셀 단위), w/h/d = 크기
export function cube(parent, x, y, z, w, h, d, color, emissive) {
  const m = new THREE.Mesh(BOX, mat(color, emissive));
  m.scale.set(w * V, h * V, d * V);
  m.position.set((x + w / 2) * V, (y + h / 2) * V, (z + d / 2) * V);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
// 관절: 회전 중심이 (x,y,z)인 빈 그룹
function joint(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x * V, y * V, z * V);
  parent.add(g);
  return g;
}
function eye(parent, x, y, z, side) {
  cube(parent, x, y, z, 2, 2, 1, '#ffffff');
  cube(parent, x + (side > 0 ? 1 : 0), y, z + 0.6, 1, 1, 0.6, '#101010');
}

// ── 준치: 은빛 물고기. 짧은 다리로 서서 걷고, 꼬리를 흔듭니다.
function buildJunchi() {
  const root = new THREE.Group(), body = joint(root, 0, 4, 0);
  const B = '#5f7f99', S = '#c5d3de', L = '#eef3f7', K = '#2e4256', F = '#43617c';
  cube(body, -3, 0, -7, 6, 2, 13, L);            // 배
  cube(body, -3.5, 2, -7, 7, 3, 14, S);          // 옆
  cube(body, -3, 5, -6, 6, 2, 12, B);            // 등
  cube(body, -2, 7, -4, 4, 1, 8, B);
  cube(body, -2.5, 1, 7, 5, 5, 2, S);            // 머리 앞
  cube(body, -2, 2, 9, 4, 3, 1, L);              // 주둥이
  cube(body, -1.5, 1.5, 9.6, 3, 0.6, 0.6, K);    // 입
  // 눈: 머리 양옆 (흰자 + 검은 눈동자)
  cube(body, -3.9, 3.2, 4.6, 0.6, 2.2, 2.2, '#ffffff'); cube(body, -4.2, 3.8, 5.4, 0.4, 1.1, 1.1, '#101010');
  cube(body, 3.3, 3.2, 4.6, 0.6, 2.2, 2.2, '#ffffff'); cube(body, 3.8, 3.8, 5.4, 0.4, 1.1, 1.1, '#101010');
  for (let i = 0; i < 4; i++) cube(body, -0.5, 8, -3 + i * 2, 1, 1 + (i % 2), 1, F); // 등가시
  const tail = joint(body, 0, 3.5, -7);
  cube(tail, -0.5, -1, -3, 1, 2, 3, S);
  cube(tail, -0.5, 0, -6, 1, 4, 3, F);
  cube(tail, -0.5, -4, -6, 1, 4, 3, F);
  cube(body, -4, 2, 1, 1, 2, 3, F); cube(body, 3, 2, 1, 1, 2, 3, F); // 옆지느러미
  const legL = joint(root, -1.6, 4, 0), legR = joint(root, 1.6, 4, 0);
  for (const [lg] of [[legL], [legR]]) { cube(lg, -0.8, -4, -0.8, 1.6, 4, 1.6, K); cube(lg, -1, -4, -1, 2, 1, 3, K); }
  return { root, parts: { body, tail, legL, legR }, height: 1.0 };
}
// ── 건우통: 휴지통 몸통 + 뚜껑 + 큰 눈. 뒤뚱뒤뚱 걷습니다.
function buildGtong() {
  const root = new THREE.Group(), body = joint(root, 0, 2, 0);
  const B = '#5f7f99', S = '#c5d3de', L = '#eef3f7', K = '#1b2430';
  cube(body, -4, 0, -4, 8, 1, 8, K);
  cube(body, -4.5, 1, -4.5, 9, 11, 9, B);
  for (const x of [-3, -1, 1, 3]) { cube(body, x - 0.5, 2, 4.4, 1, 8, 0.3, L); cube(body, x - 0.5, 2, -4.7, 1, 8, 0.3, L); }
  for (const z of [-2, 0, 2]) { cube(body, 4.4, 2, z - 0.5, 0.3, 8, 1, L); cube(body, -4.7, 2, z - 0.5, 0.3, 8, 1, L); }
  const lid = joint(body, 0, 12, 0);
  cube(lid, -5.5, 0, -5.5, 11, 1.5, 11, S);
  cube(lid, -2, 1.5, -1, 4, 1, 2, K);
  // 눈 (뚜껑 아래 앞면)
  cube(body, -3.5, 7, 4.5, 3, 3, 0.6, '#ffffff'); cube(body, -2.2, 7.6, 5, 1.4, 1.6, 0.4, '#101010');
  cube(body, 0.5, 7, 4.5, 3, 3, 0.6, '#ffffff'); cube(body, 1.8, 7.6, 5, 1.4, 1.6, 0.4, '#101010');
  const legL = joint(root, -2, 2, 0), legR = joint(root, 2, 2, 0);
  for (const lg of [legL, legR]) { cube(lg, -1.2, -2, -1.2, 2.4, 2, 2.4, K); cube(lg, -1.4, -2, -1.2, 2.8, 0.8, 3.4, K); }
  return { root, parts: { body, lid, legL, legR }, height: 1.5 };
}
// ── 에너지원: 빛나는 파란 에너지 구체. 떠다니며 주변에 불꽃이 돕니다.
function buildEnergy() {
  const root = new THREE.Group(), body = joint(root, 0, 9, 0);
  const C = '#46a8ff', A = '#d5f0ff', D = '#2f7fd1';
  const R = 5;
  for (let x = -R; x < R; x++) for (let y = -R; y < R; y++) for (let z = -R; z < R; z++) {
    const cx = x + 0.5, cy = y + 0.5, cz = z + 0.5, d = Math.hypot(cx, cy, cz);
    if (d > R || d < R - 1.6) continue;
    const hi = cx < -1 && cy > 1 && cz > 0, lo = cy < -2.5;
    cube(body, x, y, z, 1, 1, 1, hi ? A : lo ? D : C, hi ? '#bfe6ff' : '#1d6fd6');
  }
  cube(body, -2.6, 0.2, 4.4, 2, 2, 0.7, '#ffffff'); cube(body, -1.8, 0.6, 4.9, 1, 1.2, 0.4, '#0b1a33');
  cube(body, 0.6, 0.2, 4.4, 2, 2, 0.7, '#ffffff'); cube(body, 1.4, 0.6, 4.9, 1, 1.2, 0.4, '#0b1a33');
  const orbit = joint(body, 0, 0, 0);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; cube(orbit, Math.cos(a) * 7.5 - 0.5, (i % 2 ? 1 : -1), Math.sin(a) * 7.5 - 0.5, 1, 1, 1, A, '#9fd8ff'); }
  const light = new THREE.PointLight(0x46a8ff, 1.6, 4.5, 2); light.position.set(0, 0, 0); body.add(light);
  return { root, parts: { body, orbit, light }, height: 1.4, float: true };
}
// ── 도라지 과자맨: 도라지 과자 사람. 팔다리를 흔들며 걷습니다.
function buildDorag() {
  const root = new THREE.Group(), body = joint(root, 0, 6, 0);
  const C = '#e0562a', A = '#ff9a3c', D = '#a8391a', W = '#fff0d0';
  cube(body, -3, 0, -2, 6, 7, 4, C);
  for (const [x, y] of [[-2, 5], [1, 4], [-1, 2], [2, 1]]) cube(body, x, y, 1.9, 1, 1, 0.3, A); // 과자 점
  cube(body, -3, 3, 1.9, 6, 0.6, 0.3, W);           // 설탕 띠
  const head = joint(body, 0, 7, 0);
  cube(head, -3.5, 0, -3, 7, 6, 6, C);
  cube(head, -3, 6, -2.5, 6, 1, 5, A);
  for (const [x, y] of [[-3, 4], [2, 5], [2, 1]]) cube(head, x, y, 2.9, 1, 1, 0.3, A);
  eye(head, -2.6, 2.5, 3, -1); eye(head, 0.6, 2.5, 3, 1);
  cube(head, -1, 1, 3, 2, 0.7, 0.4, D);
  const armL = joint(body, -3.5, 6.5, 0), armR = joint(body, 3.5, 6.5, 0);
  cube(armL, -1.5, -6, -1, 2, 6, 2, C); cube(armL, -1.5, -7, -1, 2, 1, 2, A);
  cube(armR, -0.5, -6, -1, 2, 6, 2, C); cube(armR, -0.5, -7, -1, 2, 1, 2, A);
  const legL = joint(root, -1.5, 6, 0), legR = joint(root, 1.5, 6, 0);
  cube(legL, -1, -6, -1, 2, 6, 2, D); cube(legR, -1, -6, -1, 2, 6, 2, D);
  return { root, parts: { body, head, armL, armR, legL, legR }, height: 1.9 };
}
const BUILDERS = { junchi: buildJunchi, gtong: buildGtong, energy: buildEnergy, dorag: buildDorag };

// 캐릭터 만들기: { root, parts, height, float, animate(t, state, k) }
// state: 'idle' | 'walk' | 'swing', k: 0~1 (휘두르기 진행)
export function buildCharacter(id) {
  const c = (BUILDERS[id] || buildDorag)();
  c.id = id;
  c.animate = (t, state, k = 0) => animateChar(c, t, state, k);
  return c;
}
function animateChar(c, t, state, k) {
  const p = c.parts, walk = state === 'walk', sw = state === 'swing' ? Math.sin(Math.min(1, k) * Math.PI) : 0;
  const ph = t * (walk ? 10 : 2.2), s = Math.sin(ph);
  if (c.id === 'junchi') {
    p.body.position.y = 4 * V + (walk ? Math.abs(s) * 0.05 : Math.sin(t * 2) * 0.015);
    p.tail.rotation.y = Math.sin(t * (walk ? 14 : 4)) * (walk ? 0.55 : 0.25);
    p.legL.rotation.x = walk ? s * 0.7 : 0; p.legR.rotation.x = walk ? -s * 0.7 : 0;
    p.body.rotation.x = -sw * 0.35; p.body.position.z = sw * 0.12;
  } else if (c.id === 'gtong') {
    p.body.rotation.z = walk ? s * 0.12 : Math.sin(t * 1.6) * 0.02;
    p.body.position.y = 2 * V + (walk ? Math.abs(s) * 0.04 : 0);
    p.lid.position.y = 12 * V + (walk ? Math.max(0, s) * 0.06 : 0) + sw * 0.18;
    p.lid.rotation.x = -sw * 0.5;
    p.legL.rotation.x = walk ? s * 0.6 : 0; p.legR.rotation.x = walk ? -s * 0.6 : 0;
    p.body.rotation.x = sw * 0.25;
  } else if (c.id === 'energy') {
    p.body.position.y = 9 * V + Math.sin(t * 2.4) * 0.08 + (walk ? 0.05 : 0);
    p.orbit.rotation.y = t * (walk ? 4 : 1.8);
    p.body.rotation.x = walk ? 0.15 : 0;
    const pulse = 1 + Math.sin(t * 4) * 0.04 + sw * 0.25;
    p.body.scale.setScalar(pulse);
    p.light.intensity = 1.4 + Math.sin(t * 5) * 0.3 + sw * 2.5;
  } else {
    p.body.position.y = 6 * V + (walk ? Math.abs(s) * 0.05 : Math.sin(t * 2) * 0.01);
    p.legL.rotation.x = walk ? s * 0.8 : 0; p.legR.rotation.x = walk ? -s * 0.8 : 0;
    p.armL.rotation.x = walk ? -s * 0.8 : Math.sin(t * 2) * 0.05;
    p.armR.rotation.x = walk ? s * 0.8 : -Math.sin(t * 2) * 0.05;
    if (sw) { p.armR.rotation.x = -2.6 * sw; p.armR.rotation.z = -0.4 * sw; } else p.armR.rotation.z = 0;
    p.head.rotation.y = walk ? 0 : Math.sin(t * 0.7) * 0.15;
  }
}
