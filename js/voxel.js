// GUNWOO IS RESIDENT 3D — 복셀 캐릭터
// 「건우대전쟁」 원본 도트 그리드(FISH·CAN·DORA·ORB)와 팔레트를 픽셀 하나하나 그대로 옮겨서,
// 정면(+z)에서 보면 원작 스프라이트와 똑같이 보이게 만들고, 두께는 가장자리에서 안쪽으로 갈수록 둥글게 부풀렸습니다.
import * as THREE from 'three';

export const V = 0.1; // 소품용 복셀 크기(미터)
const MATS = new Map();
export function mat(color, emissive, ei = 0.9) {
  const key = color + '|' + (emissive || '') + '|' + ei;
  if (!MATS.has(key)) {
    MATS.set(key, new THREE.MeshStandardMaterial({
      color, roughness: 0.82, metalness: 0.05, flatShading: true,
      emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
      emissiveIntensity: emissive ? ei : 0,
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

// ── 건우대전쟁 원본 (js/02-sprites.js 그대로)
const PAL = { K: '#1b2430', B: '#5f7f99', S: '#c5d3de', L: '#eef3f7', E: '#ffffff', P: '#101010' };
const FISH = ["......KKKKKKKK", "....KKBBBBBBBBKK", "K..KBBBBBBBBBBBBKK", "KK.KBBBBBBBBBBBBBBKK", "KKKKSSSSSSSSSSSSSSEPKK", "KKKKSSSSSSSSSSSSSSSSSK", ".KKKLLLLLLLLLLLLLLLLKK", "..K.KLLLLLLLLLLLLLLKK", "....KKLLLLLLLLLLKK", "......KKKKKKKKKK"];
const CAN = ["....KK....", ".KKKKKKKK.", "KSSSSSSSSK", ".KBEPBEPK.", ".KBBBBBBK.", ".KBLBLBLK.", ".KBBBBBBK.", ".KBLBLBLK.", "..KKKKKK.."];
const DORA = ["...KKKK...", "..KCCCCK..", ".KCCACCCK.", ".KCEPCEPK.", ".KCCCCCCK.", "..KCKKCK..", ".KCCACCCK.", "KCCCCCACCK", "KCACCCCCCK", ".KCCCCACK.", ".KCCACCCK.", "..KCCCCK..", "..KCCKCK..", "..KK..KK.."];
const ORB = ["....KKKK....", "..KKCCCCKK..", ".KCCAACCCCK.", ".KCAAACCCCK.", "KCCAACCCCCCK", "KCCCCCCACCCK", "KCCCCCCAACCK", "KCCCCCCCCCCK", ".KCCCCCCCCK.", ".KKCCCCCCKK.", "..KKCCCCKK..", "....KKKK...."];
function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = c => Math.max(0, Math.min(255, Math.round(p < 0 ? c * (1 + p) : c + (255 - c) * p)));
  return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
}
const cp = (col, acc) => ({ C: col, A: acc, D: shade(col, -0.3), H: shade(col, 0.35) });

// 도트 그리드 → 복셀 모델
// px: 도트 한 칸 크기(m), cap: 최대 반두께(칸), part(i,j): 그 칸이 속한 관절 이름, pivots: 관절 회전 중심(그리드 좌표)
function fromGrid(grid, pal, { px, cap = 3, part = () => 'body', pivots = {}, glow = null, lift = 0 }) {
  const n = grid.length, w = Math.max(...grid.map(r => r.length));
  const at = (i, j) => (j >= 0 && j < n && i >= 0 && i < (grid[j] || '').length) ? grid[j][i] : '.';
  // 가장자리까지 거리(유클리드) → 둥근 두께
  const empties = [];
  for (let j = -1; j <= n; j++) for (let i = -1; i <= w; i++) if (at(i, j) === '.') empties.push([i, j]);
  const inflate = (i, j) => {
    let d = 1e9; for (const [a, b] of empties) d = Math.min(d, Math.hypot(a - i, b - j));
    d -= 0.5; return d >= cap ? cap : Math.sqrt(cap * cap - (cap - d) * (cap - d));
  };
  // 검은 테두리(K)는 옆 칸만큼 두껍게 → 비스듬히 봐도 원작처럼 외곽선이 보여요
  const H = grid.map((r, j) => [...r].map((c, i) => c === '.' ? 0 : inflate(i, j)));
  const half = (i, j) => {
    if (at(i, j) !== 'K') return H[j][i];
    let m = H[j][i];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = at(i + a, j + b); if (c !== '.' && c !== 'K') m = Math.max(m, H[j + b][i + a] + 0.15); }
    return m;
  };
  const root = new THREE.Group(), parts = {};
  const gx = i => (i - w / 2) * px, gy = j => (n - j) * px + lift;
  const getPart = name => {
    if (parts[name]) return parts[name];
    const g = new THREE.Group(), pv = pivots[name];
    if (pv) g.position.set(gx(pv[0]), gy(pv[1]), 0); // body는 원점
    g.userData.base = g.position.clone();
    (name === 'body' ? root : getPart('body')).add(g); parts[name] = g; return g;
  };
  getPart('body');
  for (let j = 0; j < n; j++) {
    let i = 0;
    while (i < w) {
      const ch = at(i, j); if (ch === '.') { i++; continue; }
      const hz = Math.round(half(i, j) * 4) / 4, pn = part(i, j);
      let k = i + 1; // 같은 색·같은 두께·같은 관절이면 가로로 합치기
      while (k < w && at(k, j) === ch && part(k, j) === pn && Math.round(half(k, j) * 4) / 4 === hz) k++;
      const g = getPart(pn), col = pal[ch] || PAL[ch] || '#888';
      const em = glow && glow[ch];
      const m = new THREE.Mesh(BOX, em ? mat(col, em, 0.55) : mat(col, ch === 'K' || ch === 'P' ? null : col, 0.16)); // 살짝 스스로 빛나서 원작 색이 어둠 속에서도 보여요
      m.scale.set((k - i) * px, px, hz * 2 * px);
      m.position.set(gx((i + k) / 2) - g.userData.base.x, gy(j + 0.5) - g.userData.base.y, 0);
      m.castShadow = true; m.receiveShadow = true; g.add(m);
      i = k;
    }
  }
  return { root, parts, height: n * px + lift, width: w * px };
}

// ── 준치 (원본 FISH, 오른쪽을 보는 은빛 물고기). 꼬리를 살랑살랑, 걸을 땐 통통 튀어요.
function buildJunchi() {
  const c = fromGrid(FISH, {}, {
    px: 0.075, cap: 3.2,
    part: (i) => i <= 3 ? 'tail' : 'body',
    pivots: { tail: [4, 5] },
  });
  return c;
}
// ── 건우통 (원본 CAN). 뚜껑이 들썩이고 뒤뚱뒤뚱 걸어요.
function buildGtong() {
  return fromGrid(CAN, {}, {
    px: 0.14, cap: 3.6,
    part: (i, j) => j <= 2 ? 'lid' : 'body',
    pivots: { lid: [9, 3] },
  });
}
// ── 도라지 과자맨 (원본 DORA, 색 #e0562a / #ff9a3c). 팔다리를 흔들며 걸어요.
function buildDorag() {
  return fromGrid(DORA, cp('#e0562a', '#ff9a3c'), {
    px: 0.13, cap: 2.6,
    part: (i, j) => j >= 12 ? (i < 5 ? 'legL' : 'legR') : (j === 7 || j === 8) ? (i <= 1 ? 'armL' : i >= 8 ? 'armR' : 'body') : 'body',
    pivots: { legL: [3.5, 12], legR: [6.5, 12], armL: [1, 7], armR: [9, 7] },
  });
}
// ── 에너지원 (원본 ORB, 색 #46a8ff / #d5f0ff, 빛남·공중 부양)
function buildEnergy() {
  const c = fromGrid(ORB, cp('#46a8ff', '#d5f0ff'), {
    px: 0.11, cap: 5.5, lift: 0.35,
    glow: { C: '#1d6fd6', A: '#bfe6ff', H: '#7fc4ff' },
  });
  const body = c.parts.body, cy = 0.35 + 6 * 0.11;
  const orbit = new THREE.Group(); orbit.position.y = cy; body.add(orbit);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2, m = new THREE.Mesh(BOX, mat('#d5f0ff', '#9fd8ff'));
    m.scale.setScalar(0.08); m.position.set(Math.cos(a) * 0.9, (i % 2 ? 0.1 : -0.1), Math.sin(a) * 0.9); orbit.add(m);
  }
  const light = new THREE.PointLight(0x46a8ff, 1.6, 4.5, 2); light.position.y = cy; body.add(light);
  c.parts.orbit = orbit; c.parts.light = light; c.float = true;
  return c;
}
const BUILDERS = { junchi: buildJunchi, gtong: buildGtong, energy: buildEnergy, dorag: buildDorag };

// 캐릭터 만들기: { root, parts, height, animate(t, state, k) }
// state: 'idle' | 'walk' | 'swing', k: 0~1 (휘두르기 진행)
export function buildCharacter(id) {
  const c = (BUILDERS[id] || buildDorag)();
  c.id = id;
  c.animate = (t, state, k = 0) => animateChar(c, t, state, k);
  return c;
}
function animateChar(c, t, state, k) {
  const p = c.parts, b = p.body, walk = state === 'walk', sw = state === 'swing' ? Math.sin(Math.min(1, k) * Math.PI) : 0;
  const ph = t * (walk ? 10 : 2.2), s = Math.sin(ph);
  b.position.set(0, 0, 0); b.rotation.set(0, 0, 0);
  if (c.id === 'junchi') {
    b.position.y = walk ? Math.abs(s) * 0.12 : Math.sin(t * 2) * 0.015;
    b.rotation.z = walk ? Math.cos(ph) * 0.08 : 0;
    p.tail.rotation.y = Math.sin(t * (walk ? 14 : 4)) * (walk ? 0.6 : 0.3);
    b.position.z = sw * 0.25; b.rotation.x = -sw * 0.3;
  } else if (c.id === 'gtong') {
    b.rotation.z = walk ? s * 0.1 : Math.sin(t * 1.6) * 0.02;
    b.position.y = walk ? Math.abs(s) * 0.05 : 0;
    const lid = p.lid; lid.position.y = lid.userData.base.y + (walk ? Math.max(0, s) * 0.06 : 0) + sw * 0.15;
    lid.rotation.z = -((walk ? Math.max(0, s) * 0.25 : 0) + sw * 0.7);
    b.rotation.x = sw * 0.25;
  } else if (c.id === 'energy') {
    b.position.y = Math.sin(t * 2.4) * 0.08 + (walk ? 0.05 : 0);
    b.rotation.x = walk ? 0.12 : 0;
    p.orbit.rotation.y = t * (walk ? 4 : 1.8);
    b.scale.setScalar(1 + Math.sin(t * 4) * 0.03 + sw * 0.22);
    p.light.intensity = 1.4 + Math.sin(t * 5) * 0.3 + sw * 2.5;
  } else {
    b.position.y = walk ? Math.abs(s) * 0.05 : Math.sin(t * 2) * 0.01;
    p.legL.rotation.x = walk ? s * 0.7 : 0; p.legR.rotation.x = walk ? -s * 0.7 : 0;
    p.armL.rotation.x = walk ? -s * 0.4 : 0; p.armR.rotation.x = walk ? s * 0.4 : 0;
    p.armR.rotation.z = 0;
    if (sw) { p.armR.rotation.x = -2.4 * sw; b.rotation.x = sw * 0.15; }
  }
}
