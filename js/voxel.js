// GUNWOO IS RESIDENT 3D — 복셀 캐릭터
// 「건우대전쟁」 원본 도트(FISH·CAN·DORA·ORB)와 팔레트로 만든 3D 모델.
// 원작 그림이 보이는 면(준치는 옆, 나머지는 앞)은 도트 그대로, 나머지 방향(옆·위·아래·뒤)은
// 그 도트를 몸통 모양(구·원통·쿠키·물고기)에 감싸듯 자연스럽게 이었습니다. 검은 외곽선은 3D 윤곽선으로 그려요.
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

// 도트 그리드에서 "바깥 외곽선(K)"만 걷어내고 그 자리를 가장 가까운 몸 색으로 채움.
// (입·목처럼 안쪽에 있는 K 무늬는 남겨요. 외곽선은 3D 윤곽선이 대신 그려요.)
function strip(grid) {
  const n = grid.length, w = Math.max(...grid.map(r => r.length));
  const at = (i, j) => (j >= 0 && j < n && i >= 0 && i < w) ? (grid[j][i] || '.') : '.';
  const out = grid.map(r => [...r.padEnd(w, '.')]);
  const edge = (i, j) => at(i, j) === 'K' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b) === '.');
  const q = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) if (!'.KEP'.includes(at(i, j))) q.push([i, j]); // 눈 색으로 외곽선을 채우면 검게 번져요
  const seen = new Set(q.map(([i, j]) => i + ',' + j));
  while (q.length) { // 몸 색에서 퍼져 나가며 외곽선 칸을 채움
    const [i, j] = q.shift();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + a, y = j + b, k = x + ',' + y;
      if (seen.has(k) || at(x, y) !== 'K') continue;
      seen.add(k); if (edge(x, y)) out[y][x] = out[j][i]; else continue; q.push([x, y]);
    }
  }
  return { n, w, get: (i, j) => (j >= 0 && j < n && i >= 0 && i < w) ? out[j][i] : '.', raw: at };
}

// ── 복셀 덩어리 → 메시 (부위별로 나눠 관절 애니메이션) + 뒤집힌 외곽선 껍질
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function voxelModel({ px, box: [x0, x1, y0, y1, z0, z1], fill, part = () => 'body', pivots = {}, lift = 0, outline = 0.3, emissive = null, ei = 0.4 }) {
  const occ = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) {
    const c = fill(x, y, z); if (c) occ.set(key(x, y, z), { c, p: part(x, y, z) });
  }
  const byPart = new Map();
  for (const [k, v] of occ) { if (!byPart.has(v.p)) byPart.set(v.p, []); byPart.get(v.p).push([...k.split(',').map(Number), v.c]); }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.78, metalness: 0.02, emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0), emissiveIntensity: emissive ? ei : 0 });
  const hullMat = new THREE.MeshBasicMaterial({ color: PAL.K, side: THREE.BackSide });
  const root = new THREE.Group(), parts = {}, col = new THREE.Color();
  const names = [...byPart.keys()].sort((a, b) => (a === 'body' ? -1 : b === 'body' ? 1 : 0));
  if (!names.includes('body')) names.unshift('body');
  for (const name of names) {
    const g = new THREE.Group(), pv = pivots[name] || [0, 0, 0];
    if (name !== 'body') { g.position.set(pv[0] * px, pv[1] * px + lift, pv[2] * px); parts.body.add(g); } else root.add(g);
    g.userData.base = g.position.clone(); parts[name] = g;
    const vox = byPart.get(name) || []; if (!vox.length) continue;
    const pos = [], cols = [], hv = new Map(), hidx = [];
    const ox = name === 'body' ? 0 : pv[0], oy = name === 'body' ? 0 : pv[1], oz = name === 'body' ? 0 : pv[2];
    for (const [x, y, z, c] of vox) {
      col.setStyle(c);
      for (const d of DIRS) {
        const nb = occ.get(key(x + d[0], y + d[1], z + d[2]));
        if (nb && nb.p === name) continue; // 같은 부위끼리 맞닿은 면은 생략
        const a = d.findIndex(v => v !== 0), u = (a + 1) % 3, v = (a + 2) % 3, base = [x, y, z]; if (d[a] > 0) base[a] += 1;
        let cs = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([du, dv]) => { const p = base.slice(); p[u] += du; p[v] += dv; return p; });
        const e1 = [0, 1, 2].map(i => cs[1][i] - cs[0][i]), e2 = [0, 1, 2].map(i => cs[2][i] - cs[0][i]);
        const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
        if (nx * d[0] + ny * d[1] + nz * d[2] < 0) cs = cs.reverse();
        for (const t of [0, 1, 2, 0, 2, 3]) { const p = cs[t]; pos.push((p[0] - ox) * px, (p[1] - oy) * px + (name === 'body' ? lift : 0), (p[2] - oz) * px); cols.push(col.r, col.g, col.b); }
        const ids = cs.map(p => { const k = p.join(','); if (!hv.has(k)) hv.set(k, { p, n: [0, 0, 0], i: hv.size }); const h = hv.get(k); h.n[0] += d[0]; h.n[1] += d[1]; h.n[2] += d[2]; return h.i; });
        hidx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    if (outline > 0) { // 꼭짓점을 바깥 방향으로 조금 밀어낸 검은 껍질(뒷면만 그림) = 만화 같은 외곽선
      const hp = new Float32Array(hv.size * 3);
      for (const h of hv.values()) {
        const l = Math.hypot(...h.n) || 1;
        hp[h.i * 3] = (h.p[0] + h.n[0] / l * outline - ox) * px; hp[h.i * 3 + 1] = (h.p[1] + h.n[1] / l * outline - oy) * px + (name === 'body' ? lift : 0); hp[h.i * 3 + 2] = (h.p[2] + h.n[2] / l * outline - oz) * px;
      }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setIndex(hidx);
      g.add(new THREE.Mesh(hg, hullMat));
    }
  }
  let ymax = 0; for (const k of occ.keys()) ymax = Math.max(ymax, +k.split(',')[1] + 1);
  return { root, parts, height: ymax * px + lift };
}

// ── 준치: 원작 FISH는 옆모습 → 옆에서 보면 원작 그대로, 위·앞·뒤로는 둥근 물고기 몸통으로 이어져요. 앞(+z)이 머리.
function buildJunchi() {
  const G = strip(FISH), FIN = '#43617c';
  const ext = []; // 열마다 몸 위·아래 끝
  for (let i = 0; i < G.w; i++) { let t = -1, b = -1; for (let j = 0; j < G.n; j++) if (G.raw(i, j) !== '.') { if (t < 0) t = j; b = j; } ext.push([t, b]); }
  return voxelModel({
    px: 0.085, box: [-4, 4, 0, G.n, -11, 11],
    fill(x, y, z) {
      const i = z + 11, j = G.n - 1 - y; if (i < 0 || i >= G.w) return null;
      const c = G.get(i, j); if (c === '.') return null;
      const [t, b] = ext[i], yc = (t + b) / 2, hh = (b - t) / 2 + 0.5;
      const W = i <= 3 ? 0.5 : Math.min(3.4, hh * 0.78), r = Math.abs(j - yc) / (hh + 0.4);
      const half = Math.max(0.5, W * Math.sqrt(Math.max(0, 1 - r * r)));
      if (Math.abs(x + 0.5) > half) return null;
      if (i <= 3) return FIN;
      if ((c === 'E' || c === 'P') && Math.abs(x + 0.5) < half - 1.2) return PAL.S; // 눈은 몸 겉면에만
      if (c === 'K') return PAL.S;                                              // 남은 안쪽 선도 몸 색으로
      return PAL[c] || FIN;
    },
    part: (x, y, z) => z + 11 <= 3 ? 'tail' : 'body',
    pivots: { tail: [0, 5, -7] },
  });
}
// ── 건우통: 원작 CAN을 2배 해상도로 — 모서리가 둥근 쓰레기통 몸통, 밝은 뚜껑 테두리, 어두운 둥근 뚜껑과 손잡이.
//    앞에서 보면 원작처럼 눈 두 쌍과 3×2 물방울 무늬, 옆·뒤에도 같은 무늬가 이어져요.
function buildGtong() {
  const SL = '#33465a', SL2 = '#41566c', DOT = '#e3ecf3', BD = '#56748d';
  const rr = (x, z, hx, hz, r) => { const cx = x + 0.5, cz = z + 0.5, dx = Math.max(0, Math.abs(cx) - (hx - r)), dz = Math.max(0, Math.abs(cz) - (hz - r)); return dx * dx + dz * dz <= r * r; };
  const row = y => CAN[8 - (y >> 1)];                 // 높이 → 원작 도트 줄
  const col = (r, u) => r[Math.floor(u / 2) + 5];     // 면 위 가로 위치 → 원작 도트 칸
  return voxelModel({
    px: 0.064, box: [-11, 11, 0, 19, -9, 9], outline: 0.45,
    fill(x, y, z) {
      if (y < 2) return rr(x, z, 6, 4.5, 1.5) ? SL : null;                       // 바닥 받침
      if (y < 12) {                                                               // 몸통
        const eye = z === 6 && y >= 10 && x >= -4 && x < 6 && !(x >= 0 && x < 2); // 눈은 앞으로 볼록
        if (!rr(x, z, 8, 6.5, 2.2) && !eye) return null;
        const r = row(y);
        if (z >= 5 && y >= 10) { const c = col(r, x); if (c === 'E') return PAL.E; if (c === 'P') return PAL.P; }
        let u = null;                                                             // 겉면의 가로 위치
        if (z >= 5) u = x; else if (z <= -7) u = -1 - x; else if (x >= 7) u = -1 - z; else if (x <= -8) u = z;
        if (u !== null && y < 10 && col(r, u) === 'L') return DOT;
        return (y === 2 || y === 9) ? BD : '#6a8ca8';
      }
      if (y < 14) return rr(x, z, 10, 8, 2.5) ? (y === 12 ? '#aebfcd' : PAL.S) : null; // 뚜껑 테두리
      if (y < 15) return rr(x, z, 9, 7, 2.5) ? SL2 : null;                       // 둥근 뚜껑
      if (y < 16) return rr(x, z, 7.5, 5.5, 2.5) ? SL : null;
      if (y < 18) return (x >= -3 && x < 3 && z >= -1 && z < 1 && (y === 17 || x < -1 || x >= 1)) ? SL : null; // 손잡이(아치)
      return null;
    },
    part: (x, y) => y >= 12 ? 'lid' : 'body',
    pivots: { lid: [0, 12, -8] },
  });
}
// ── 도라지 과자맨: 얼굴은 동그란 공 모양(앞에서 보면 원작 얼굴 그대로), 몸은 도톰한 과자. 뒤통수에는 얼굴이 없어요.
function buildDorag() {
  const pal = cp('#e0562a', '#ff9a3c'), G = strip(DORA), cap = 2.4;
  const empties = []; for (let j = -1; j <= G.n; j++) for (let i = -1; i <= G.w; i++) if (G.raw(i, j) === '.') empties.push([i, j]);
  const half = (i, j) => { let d = 1e9; for (const [a, b] of empties) d = Math.min(d, Math.hypot(a - i, b - j)); d -= 0.5; return d >= cap ? cap : Math.sqrt(cap * cap - (cap - d) * (cap - d)); };
  const H = []; for (let j = 0; j < G.n; j++) { H.push([]); for (let i = 0; i < G.w; i++) H[j].push(G.raw(i, j) === '.' ? 0 : Math.max(1, half(i, j))); }
  const HC = { y: 11.4, r: 3.9 }; // 머리 공: 중심 높이·반지름(칸)
  const dots = (x, y, z) => ((x * 73 + y * 151 + z * 37) & 15) === 3;   // 과자 알갱이
  return voxelModel({
    px: 0.13, box: [-5, 5, 0, G.n + 1, -4, 4],
    fill(x, y, z) {
      const cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
      if (cy > 8.6) { // 머리
        if (Math.hypot(cx, cy - HC.y, cz * 1.05) > HC.r) return null;
        if (cz > 1.2) { const c = G.get(x + 5, G.n - 1 - y); if (c === 'E' || c === 'P' || c === 'A') return pal[c] || PAL[c]; }
        return dots(x, y, z) ? pal.A : pal.C;
      }
      const i = x + 5, j = G.n - 1 - y, c0 = G.get(i, j); if (c0 === '.') return null;
      if (Math.abs(cz) > H[j][i]) return null;
      let c = c0; if (z < 0 && (c === 'E' || c === 'P' || c === 'K')) c = 'C';
      return pal[c] || PAL[c];
    },
    part(x, y) { const i = x + 5, j = G.n - 1 - y; return y + 0.5 > 8.6 ? 'head' : j >= 12 ? (i < 5 ? 'legL' : 'legR') : (j === 7 || j === 8) ? (i <= 1 ? 'armL' : i >= 8 ? 'armR' : 'body') : 'body'; },
    pivots: { head: [0, 8.6, 0], legL: [-1.5, 2, 0], legR: [1.5, 2, 0], armL: [-4, 7, 0], armR: [4, 7, 0] },
  });
}
// ── 에너지원: 도트 그림을 공에 감싼 것처럼 — 어느 쪽에서 봐도 둥근 구, 앞에서 보면 원작 ORB 그대로. 떠다니며 빛나요.
function buildEnergy() {
  const pal = cp('#46a8ff', '#d5f0ff'), G = strip(ORB), lift = 0.32;
  const c = voxelModel({
    px: 0.11, box: [-6, 6, 0, 12, -6, 6], lift, emissive: '#2f8fff', ei: 0.45,
    fill(x, y, z) {
      const cx = x + 0.5, cy = y + 0.5 - 6, cz = z + 0.5;
      if (Math.hypot(cx, cy, cz) > 6) return null;
      let k = G.get(x + 6, 11 - y); if (k === '.') k = 'C';
      if (cz < 0 && k === 'A') k = cy > 2 ? 'H' : 'C'; // 뒤쪽: 하이라이트 대신 위는 밝게
      if (cy < -3.2) k = 'D';                         // 아랫부분은 살짝 어둡게
      return pal[k] || pal.C;
    },
  });
  const body = c.parts.body, cy = lift + 6 * 0.11;
  const orbit = new THREE.Group(); orbit.position.y = cy; body.add(orbit);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2, m = new THREE.Mesh(BOX, mat('#d5f0ff', '#9fd8ff'));
    m.scale.setScalar(0.08); m.position.set(Math.cos(a) * 0.95, (i % 2 ? 0.1 : -0.1), Math.sin(a) * 0.95); orbit.add(m);
  }
  const light = new THREE.PointLight(0x46a8ff, 1.2, 4, 2); light.position.y = cy; body.add(light);
  c.parts.orbit = orbit; c.parts.light = light; c.float = true;
  return c;
}
// ── 건우대전쟁 적: Doge·Snache (원작 06b-enemy-art의 도트, 오른쪽=앞(+z)을 봐요). 옆에서 보면 원작 그대로.
export const ENEMY_GRID = {
  doge: ["..........KK..", ".........KAK..", "....KKKKKKAAK.", "...KHHCCCCCCK.", "..KHCCCCCEPCKK", "..KCCCCCCCCCWK", "KKKCCCCCCCCKPK", "KCKCCCCCCCCCK.", ".KCCCCDDCCCK..", "..KCCCCCCCCK..", "..KCDKKKKDCK..", "..KKK....KKK.."],
  snache: ["..........KKKK..", ".........KCCEPK.", "........KCCCCCWK", "........KCCKKKKR", "..KKKK..KCCK...R", ".KCHHCK.KCCK....", "KCCAACCKKCCK....", "KCCKKCCCCCK.....", "KDCK.KDDDK......", ".KK...KKK......."],
};
export const ENEMY_COL = { doge: ['#e8e0c8', '#b08a4a'], snache: ['#6aa84f', '#e6e29a'] };
const XPAL = { W: '#ffffff', R: '#e0402a', Y: '#ffd84a' };
function sideModel(grid, { px, maxW, ratio, col, acc, legRows = 99, part, pivots }) {
  const pal = { ...cp(col, acc), ...XPAL, E: PAL.E, P: PAL.P }, G = strip(grid), mid = Math.floor(G.w / 2);
  const ext = []; for (let i = 0; i < G.w; i++) { let t = -1, b = -1; for (let j = 0; j < G.n; j++) if (G.raw(i, j) !== '.') { if (t < 0) t = j; b = j; } ext.push([t, b]); }
  return voxelModel({
    px, box: [-5, 5, 0, G.n, -mid, G.w - mid], outline: 0.35,
    fill(x, y, z) {
      const i = z + mid, j = G.n - 1 - y, c = G.get(i, j); if (c === '.') return null;
      const ax = Math.abs(x + 0.5);
      if (j >= legRows) { if (ax < 0.6 || ax > 2.2) return null; return c === 'K' ? pal.D : pal[c] || pal.C; } // 다리: 좌우 두 개씩
      const [t, b] = ext[i], yc = (t + b) / 2, hh = (b - t) / 2 + 0.5, r = Math.abs(j - yc) / (hh + 0.4);
      const half = Math.max(0.5, Math.min(maxW, hh * ratio) * Math.sqrt(Math.max(0, 1 - r * r)));
      if (ax > half) return null;
      if ((c === 'E' || c === 'P') && ax < half - 1.1) return pal.C;  // 눈은 겉면에만
      if (c === 'K') return pal.D;
      return pal[c] || pal.C;
    },
    part: part ? (x, y, z) => part(z + mid, G.n - 1 - y) : undefined, pivots,
  });
}
export function buildEnemy(id) {
  const [col, acc] = ENEMY_COL[id];
  let c;
  if (id === 'doge') c = sideModel(ENEMY_GRID.doge, { px: 0.085, maxW: 3.2, ratio: 0.75, col, acc, legRows: 10,
    part: (i, j) => j >= 10 ? (i >= 7 ? 'legF' : 'legB') : 'body', pivots: { legF: [0, 2, 3], legB: [0, 2, -4] } });
  else c = sideModel(ENEMY_GRID.snache, { px: 0.08, maxW: 2.2, ratio: 0.8, col, acc,
    part: (i, j) => (i >= 8 && j <= 4) ? 'head' : 'body', pivots: { head: [0, 5, 2] } });
  c.id = id;
  c.animate = (t, moving, atk) => {
    const p = c.parts, b = p.body, s = Math.sin(t * (moving ? 12 : 3));
    if (id === 'doge') {
      b.position.y = moving ? Math.abs(s) * 0.05 : 0; b.rotation.x = atk ? -0.35 : moving ? s * 0.05 : 0;
      p.legF.rotation.x = moving ? s * 0.6 : 0; p.legB.rotation.x = moving ? -s * 0.6 : 0;
    } else {
      b.rotation.y = moving ? Math.sin(t * 9) * 0.25 : Math.sin(t * 2) * 0.08; b.position.y = 0;
      p.head.rotation.x = atk ? 0.5 : Math.sin(t * 2.5) * 0.08; p.head.position.z = p.head.userData.base.z + (atk ? 0.18 : 0);
    }
  };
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
    b.position.y = walk ? Math.abs(s) * 0.14 : Math.sin(t * 2) * 0.02;
    b.rotation.x = walk ? -Math.cos(ph) * 0.12 : 0;
    p.tail.rotation.y = Math.sin(t * (walk ? 14 : 4)) * (walk ? 0.6 : 0.3);
    b.position.z = sw * 0.3; b.rotation.x += sw * 0.25;
  } else if (c.id === 'gtong') {
    b.rotation.z = walk ? s * 0.1 : Math.sin(t * 1.6) * 0.02;
    b.position.y = walk ? Math.abs(s) * 0.05 : 0;
    const lid = p.lid; lid.position.y = lid.userData.base.y + (walk ? Math.max(0, s) * 0.05 : 0);
    lid.rotation.x = -((walk ? Math.max(0, s) * 0.08 : 0) + sw * 0.9); // 뒤쪽 경첩으로 뚜껑이 열려요
    b.rotation.x = sw * 0.2;
  } else if (c.id === 'energy') {
    b.position.y = Math.sin(t * 2.4) * 0.08 + (walk ? 0.05 : 0);
    b.rotation.x = walk ? 0.12 : 0;
    b.rotation.y = walk ? 0 : Math.sin(t * 0.8) * 0.15;
    p.orbit.rotation.y = t * (walk ? 4 : 1.8);
    b.scale.setScalar(1 + Math.sin(t * 4) * 0.03 + sw * 0.22);
    p.light.intensity = 1.0 + Math.sin(t * 5) * 0.25 + sw * 2.5;
  } else {
    b.position.y = walk ? Math.abs(s) * 0.05 : Math.sin(t * 2) * 0.01;
    p.legL.rotation.x = walk ? s * 0.7 : 0; p.legR.rotation.x = walk ? -s * 0.7 : 0;
    p.armL.rotation.x = walk ? -s * 0.5 : 0; p.armR.rotation.x = walk ? s * 0.5 : 0;
    p.head.rotation.z = walk ? s * 0.08 : Math.sin(t * 1.2) * 0.04; p.head.rotation.y = walk ? 0 : Math.sin(t * 0.7) * 0.15;
    if (sw) { p.armR.rotation.x = -2.4 * sw; b.rotation.x = sw * 0.15; }
  }
}
