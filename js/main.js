// GUNWOO IS RESIDENT 3D — 화면 흐름: 시작 → 캐릭터 선택 → 로비(벙커)
// 서버·데이터베이스 없이 동작합니다. 닉네임과 마지막 캐릭터만 이 브라우저(localStorage)에 기억해요.
import * as THREE from 'three';
import { CHARS, charById } from './data.js';
import { buildCharacter } from './voxel.js';
import { makeStartScene, makeSelectScene, makeLobbyScene, ROOM } from './scenes.js';

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

// ── 렌더러 (화면 하나를 세 장면이 번갈아 씀)
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scenes = { start: makeStartScene(), select: makeSelectScene(), lobby: makeLobbyScene() };
let cur = 'start';
function resize() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false);
  for (const s of Object.values(scenes)) { s.camera.aspect = w / h; s.camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize); resize();

let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), 2600); }
function go(name) { // 화면 전환 (짧은 페이드)
  $('fade').classList.add('on');
  setTimeout(() => {
    cur = name;
    for (const s of ['start', 'select', 'lobby']) $('scr-' + s).classList.toggle('hide', s !== name);
    if (name === 'select') buildSelect();
    if (name === 'lobby') enterLobby();
    if (name !== 'lobby' && document.pointerLockElement) document.exitPointerLock();
    $('fade').classList.remove('on');
  }, 300);
}

// ════════ 시작 화면 ════════
$('nick').value = store.get('gir_nick', '');
$('btnStart').onclick = () => {
  const n = $('nick').value.trim().slice(0, 12);
  if (!n) { toast('닉네임을 입력해 주세요'); $('nick').focus(); return; }
  store.set('gir_nick', n); go('select');
};
$('nick').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnStart').click(); });
$('btnHow').onclick = () => $('how').classList.remove('hide');
$('howClose').onclick = () => $('how').classList.add('hide');

// ════════ 캐릭터 선택 ════════
let selIdx = Math.max(0, CHARS.findIndex(c => c.id === store.get('gir_char', 'dorag')));
const MAX = { hp: 250, inv: 10, dmg: 2, speed: 5.2, regen: 4 };
function statRow(label, value, ratio, text) { return `<div class="stat"><span>${label}</span><div class="bar2"><i style="width:${Math.round(ratio * 100)}%"></i></div><b>${text ?? value}</b></div>`; }
function renderInfo() {
  const c = CHARS[selIdx];
  $('selInfo').innerHTML = `<div class="en">${c.en}</div><h2>${c.name}</h2><span class="role">${c.role}</span><p>${c.trait}</p>` +
    statRow('HP', c.hp, c.hp / MAX.hp) + statRow('마나', c.mana, 1) + statRow('이동속도', c.speedLabel, c.speed / MAX.speed, c.speedLabel) +
    statRow('인벤토리', c.inv, c.inv / MAX.inv, c.inv + '칸') + statRow('데미지 배율', c.dmg, c.dmg / MAX.dmg, '×' + c.dmg) +
    statRow('마나 자동 회복', c.manaRegen, c.manaRegen / MAX.regen, c.manaRegen + '/초');
  [...$('cards').children].forEach((b, i) => b.classList.toggle('on', i === selIdx));
  scenes.select.setSelected(selIdx);
}
function buildSelect() {
  const box = $('cards'); box.innerHTML = '';
  CHARS.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'card';
    b.innerHTML = `<span class="dot" style="background:${c.color}"></span><b>${c.name}</b><small>${c.role}</small>`;
    b.onclick = () => { selIdx = i; renderInfo(); }; box.appendChild(b);
  });
  renderInfo();
}
$('selBack').onclick = () => go('start');
$('selGo').onclick = () => { store.set('gir_char', CHARS[selIdx].id); go('lobby'); };
canvas.addEventListener('click', e => {
  if (cur !== 'select') return;
  const r = canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(m, scenes.select.camera);
  const i = scenes.select.pick(rc.ray); if (i >= 0) { selIdx = i; renderInfo(); }
});

// ════════ 로비 (벙커) ════════
const L = scenes.lobby;
const P = { x: 0, z: 1.5, face: Math.PI, ch: null, def: null, hp: 0, mp: 0, ct: 0, swing: 0, resting: false, ready: false, moving: false };
const cam = { yaw: 0, pitch: 0.38, dist: 4.2 };
let arc = null;
function enterLobby() {
  if (P.ch) L.scene.remove(P.ch.root);
  P.def = charById(store.get('gir_char', 'dorag'));
  P.ch = buildCharacter(P.def.id); L.scene.add(P.ch.root);
  P.x = 0; P.z = 1.5; P.face = Math.PI; P.hp = P.def.hp; P.mp = P.def.mana; P.ct = 0; P.ready = false; P.resting = false;
  cam.yaw = 0; cam.pitch = 0.38; cam.dist = 4.2;
  renderTeam(); updateHud();
  toast(P.def.name + '(으)로 벙커에 들어왔어요. 화면을 클릭하면 마우스로 시점을 돌릴 수 있어요.');
}
function renderTeam() {
  const nick = store.get('gir_nick', '주민');
  $('team').innerHTML = `<b class="h">TEAM 1 / 4</b>` +
    `<div class="slot me"><span class="dot" style="background:${P.def.color}"></span><span>${nick}<br><small style="color:var(--dim)">${P.def.name}</small></span><span class="st ${P.ready ? 'ready' : ''}">${P.ready ? '준비 완료' : '대기 중'}</span></div>` +
    [1, 2, 3].map(() => `<div class="slot"><span class="dot" style="background:#2a2d31"></span><span>빈 자리</span><span class="st">초대 대기</span></div>`).join('') +
    `<div class="row"><button id="btnReady" class="${P.ready ? '' : 'primary'}">${P.ready ? '준비 취소' : '준비 완료'}</button><button id="btnChar">캐릭터 변경</button></div>` +
    `<div class="note">친구 초대(방 코드)와 탐사 출발은 서버를 연결하는 다음 단계에서 열려요.</div>`;
  $('btnReady').onclick = () => { P.ready = !P.ready; renderTeam(); toast(P.ready ? '준비 완료! (혼자라서 출발은 다음 단계에서)' : '준비를 취소했어요'); };
  $('btnChar').onclick = () => go('select');
}
function updateHud() {
  const set = (id, v, max, txt) => { $(id).querySelector('i').style.height = Math.max(0, Math.min(100, v / max * 100)) + '%'; $(id).querySelector('b').textContent = txt; };
  set('gHp', P.hp, P.def.hp, Math.round(P.hp)); set('gMp', P.mp, P.def.mana, Math.floor(P.mp)); set('gCt', P.ct, 100, Math.round(P.ct) + '%');
}

// 입력
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.code);
  if (cur === 'select') {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { selIdx = (selIdx + 1) % CHARS.length; renderInfo(); }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { selIdx = (selIdx + CHARS.length - 1) % CHARS.length; renderInfo(); }
    if (e.code === 'Enter') $('selGo').click();
    if (e.code === 'Escape') go('start');
  }
  if (cur === 'lobby') {
    if (e.code === 'KeyE') interact();
    if (e.code === 'Escape' && !document.pointerLockElement) toggleMenu();
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let dragging = false;
canvas.addEventListener('mousedown', e => {
  if (cur !== 'lobby') return;
  if (e.button === 0) { if (document.pointerLockElement === canvas) swing(); else canvas.requestPointerLock?.(); }
  if (e.button === 2) dragging = true;
});
addEventListener('mouseup', () => { dragging = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (cur !== 'lobby') return;
  if (document.pointerLockElement === canvas || dragging) { cam.yaw -= e.movementX * 0.0032; cam.pitch = Math.max(-0.5, Math.min(1.2, cam.pitch + e.movementY * 0.0028)); }
});
canvas.addEventListener('wheel', e => { if (cur !== 'lobby') return; e.preventDefault(); cam.dist = Math.max(0, Math.min(9, cam.dist + Math.sign(e.deltaY) * 0.45)); }, { passive: false });
// 터치: 한 손가락 드래그로 시점 회전 (모바일 조작은 다음 단계)
let tp = null;
canvas.addEventListener('touchstart', e => { if (cur === 'lobby') tp = e.touches[0]; }, { passive: true });
canvas.addEventListener('touchmove', e => { if (cur !== 'lobby' || !tp) return; const t = e.touches[0]; cam.yaw -= (t.clientX - tp.clientX) * 0.006; cam.pitch = Math.max(-0.5, Math.min(1.2, cam.pitch + (t.clientY - tp.clientY) * 0.005)); tp = t; }, { passive: true });
document.addEventListener('pointerlockchange', () => { $('crosshair').classList.toggle('hide', !(document.pointerLockElement === canvas && cam.dist < 1)); });

// 메뉴
function toggleMenu(force) { const m = $('menu'), open = force ?? m.classList.contains('hide'); m.classList.toggle('hide', !open); }
$('lobbyMenu').onclick = () => toggleMenu(true);
$('mResume').onclick = () => toggleMenu(false);
$('mChar').onclick = () => { toggleMenu(false); go('select'); };
$('mTitle').onclick = () => { toggleMenu(false); go('start'); };

// 정면 부채꼴 휘두르기 (마나 10)
function swing() {
  if (P.swing > 0) return;
  if (P.mp < 10) { toast('마나가 부족해요! 침대에서 쉬거나 잠깐 기다리세요.'); return; }
  P.mp -= 10; P.swing = 0.38; P.resting = false;
  if (!arc) {
    arc = new THREE.Mesh(new THREE.RingGeometry(0.35, 1.7, 24, 1, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: 0xb6ff3a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    arc.rotation.x = -Math.PI / 2; L.scene.add(arc);
  }
  arc.visible = true; arc.position.set(P.x, 0.06, P.z); arc.rotation.z = P.face - Math.PI / 2; arc.material.opacity = 0.55;
}
// 상호작용 (E)
function nearest() { let best = null, bd = 1.4; for (const s of L.spots) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < bd) { bd = d; best = s; } } return best; }
function interact() {
  const s = nearest(); if (!s) return;
  if (s.id === 'bed') { P.resting = !P.resting; toast(P.resting ? '🛏 휴식 중… 마나가 빠르게 차요 (움직이면 일어나요)' : '휴식을 멈췄어요'); }
  else if (s.id === 'door') toast('🔒 문이 잠겨 있어요 — 탐사 출발은 서버를 연결하는 다음 단계에서 열려요');
  else if (s.id === 'generator') toast('⚡ 발전기가 겨우 돌아가고 있어요. 수리는 다음 단계에서 할 수 있어요');
  else if (s.id === 'bench') toast('🛠 제작·수리대 — 도구와 엔딩 장치 제작은 다음 단계에서 열려요');
  else if (s.id === 'map') toast('🗺 지도 걸이가 비어 있어요. 지도를 찾아 오면 탐사 구역을 고를 수 있어요');
}
// 이동 충돌: 원(반지름 r) vs 방 경계·가구 상자
function blocked(x, z, r) {
  if (x < ROOM.x0 + r || x > ROOM.x1 - r || z < ROOM.z0 + 0.45 + r || z > ROOM.z1 - r) return true;
  for (const b of L.solids) { const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true; }
  return false;
}
function updateLobby(t, dt) {
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fx; mz += fz; } if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fx; mz -= fz; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += rx; mz += rz; } if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= rx; mz -= rz; }
  const len = Math.hypot(mx, mz), menuOpen = !$('menu').classList.contains('hide');
  P.moving = len > 0 && !menuOpen;
  if (P.moving) {
    mx /= len; mz /= len;
    const sp = P.def.speed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.55 : 1) * dt, r = 0.32;
    if (!blocked(P.x + mx * sp, P.z, r)) P.x += mx * sp; if (!blocked(P.x, P.z + mz * sp, r)) P.z += mz * sp;
    const target = Math.atan2(mx, mz); let d = target - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 12);
    if (P.resting) { P.resting = false; toast('일어났어요'); }
  }
  // 1인칭일 때는 바라보는 방향 = 카메라 방향
  const first = cam.dist < 1;
  if (first) P.face = cam.yaw + Math.PI;
  // 마나: 시간 자동 회복(캐릭터별) + 휴식(초당 15)
  P.mp = Math.min(P.def.mana, P.mp + (P.def.manaRegen + (P.resting ? 15 : 0)) * dt);
  P.ct = Math.max(0, P.ct - 4 * dt); // 벙커 안에서는 오염도가 줄어듦
  if (P.swing > 0) P.swing -= dt;
  if (arc && arc.visible) { arc.material.opacity -= dt * 1.6; arc.position.set(P.x, 0.06, P.z); if (arc.material.opacity <= 0) arc.visible = false; }
  // 캐릭터 모션
  const ch = P.ch; ch.root.position.set(P.x, 0, P.z); ch.root.rotation.y = P.face; ch.root.visible = !first;
  ch.animate(t, P.swing > 0 ? 'swing' : P.moving ? 'walk' : 'idle', P.swing > 0 ? 1 - P.swing / 0.38 : 0);
  // 카메라: 3인칭 궤도 (벽 밖으로 나가면 당겨옴) / 1인칭
  const head = new THREE.Vector3(P.x, ch.height * 0.85, P.z), camera = L.camera;
  if (first) {
    camera.position.copy(head);
    camera.lookAt(head.x - Math.sin(cam.yaw) * Math.cos(cam.pitch - 0.38), head.y - Math.sin(cam.pitch - 0.38), head.z - Math.cos(cam.yaw) * Math.cos(cam.pitch - 0.38));
  } else {
    let d = cam.dist; const off = () => new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, Math.sin(cam.pitch) * d + 0.3, Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
    let p = head.clone().add(off());
    for (let k = 0; k < 20 && (p.x < ROOM.x0 + 0.15 || p.x > ROOM.x1 - 0.15 || p.z < ROOM.z0 + 0.15 || p.z > ROOM.z1 - 0.15 || p.y > ROOM.h - 0.1 || p.y < 0.15); k++) { d *= 0.85; p = head.clone().add(off()); }
    camera.position.copy(p); camera.lookAt(head);
  }
  $('crosshair').classList.toggle('hide', !(first && document.pointerLockElement === canvas));
  // 상호작용 안내
  const s = nearest();
  $('prompt').classList.toggle('hide', !s); if (s) $('prompt').innerHTML = `<kbd>E</kbd> ${s.label}`;
  $('status').classList.toggle('hide', !P.resting); if (P.resting) $('status').textContent = '🛏 휴식 중 — 마나 회복 +' + (P.def.manaRegen + 15) + '/초';
  updateHud();
}

// ── 메인 루프
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  const s = scenes[cur];
  if (cur === 'lobby') { s.update(t, dt); updateLobby(t, dt); } else s.update(t, dt);
  renderer.render(s.scene, s.camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__gir = { go, P, cam, scenes }; // 테스트·디버그용
