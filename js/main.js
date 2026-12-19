// GUNWOO IS RESIDENT 3D — 화면 흐름: 시작 → 로비(분수 광장, 파티) ⇄ 캐릭터 선택
// 서버·데이터베이스 없이 동작합니다. 닉네임과 마지막 캐릭터만 이 브라우저(localStorage)에 기억해요.
import * as THREE from 'three';
import { CHARS, charById } from './data.js';
import { buildCharacter } from './voxel.js';
import { createParty } from './party.js';
import { makeStartScene, makeSelectScene, makeLobbyScene, PLAZA } from './scenes.js';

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
    const prev = cur; cur = name;
    for (const s of ['start', 'select', 'lobby']) $('scr-' + s).classList.toggle('hide', s !== name);
    if (name === 'select') buildSelect();
    if (name === 'lobby') enterLobby(prev === 'select');
    if (name !== 'lobby' && document.pointerLockElement) document.exitPointerLock();
    $('fade').classList.remove('on');
  }, 300);
}

// ════════ 시작 화면 ════════
$('nick').value = store.get('gir_nick', '');
$('btnStart').onclick = () => {
  const n = $('nick').value.trim().slice(0, 12);
  if (!n) { toast('닉네임을 입력해 주세요'); $('nick').focus(); return; }
  store.set('gir_nick', n); go('lobby');
};
$('nick').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnStart').click(); });
$('btnHow').onclick = () => $('how').classList.remove('hide');
$('howClose').onclick = () => $('how').classList.add('hide');

// ════════ 캐릭터 선택 ════════
let selIdx = 0;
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
  selIdx = Math.max(0, CHARS.findIndex(c => c.id === store.get('gir_char', 'junchi')));
  const box = $('cards'); box.innerHTML = '';
  CHARS.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'card';
    b.innerHTML = `<span class="dot" style="background:${c.color}"></span><b>${c.name}</b><small>${c.role}</small>`;
    b.onclick = () => { selIdx = i; renderInfo(); }; box.appendChild(b);
  });
  renderInfo();
}
$('selBack').onclick = () => go('lobby');
$('selGo').onclick = () => { store.set('gir_char', CHARS[selIdx].id); go('lobby'); };
let selDrag = null, selMoved = 0;
canvas.addEventListener('pointerdown', e => { if (cur === 'select') { selDrag = e.clientX; selMoved = 0; } });
addEventListener('pointermove', e => { if (cur === 'select' && selDrag !== null) { scenes.select.spin((e.clientX - selDrag) * 0.012); selMoved += Math.abs(e.clientX - selDrag); selDrag = e.clientX; } });
addEventListener('pointerup', () => { selDrag = null; });
canvas.addEventListener('click', e => {
  if (cur !== 'select' || selMoved > 6) return;
  const r = canvas.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(m, scenes.select.camera);
  const i = scenes.select.pick(rc.ray); if (i >= 0) { selIdx = i; renderInfo(); }
});

// ════════ 로비 (분수 광장) ════════
const L = scenes.lobby;
const P = { x: 0, z: 1.5, face: Math.PI, ch: null, def: null, hp: 0, mp: 0, ct: 0, swing: 0, resting: false, ready: false, moving: false };
const cam = { yaw: 0, pitch: 0.38, dist: 4.2 };
let arc = null;
// 머리 위 이름표 (캔버스 글자 → 스프라이트)
function nameTag(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(250, g.measureText(text).width + 28);
  g.fillStyle = 'rgba(10,11,12,.72)'; g.fillRect(128 - w / 2, 10, w, 44);
  g.fillStyle = color; g.fillRect(128 - w / 2, 10, 5, 44);
  g.fillStyle = '#f2f4f0'; g.fillText(text, 131, 33);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(1.1, 0.275, 1); return sp;
}
function setChar(o, charId, nick) { // o: {ch, tag} 를 캐릭터/이름에 맞게 다시 만듦
  if (o.ch) L.scene.remove(o.ch.root);
  o.ch = buildCharacter(charId); L.scene.add(o.ch.root);
  const d = charById(charId); o.tag = nameTag(nick, d.color); o.tag.position.y = o.ch.height + 0.3; o.ch.root.add(o.tag);
  o.charId = charId; o.nick = nick;
}
function enterLobby(keep) {
  const id = store.get('gir_char', 'junchi'), nick = store.get('gir_nick', '주민');
  P.def = charById(id); setChar(P, id, nick);
  if (!keep) { P.x = 0; P.z = 7; P.face = Math.PI; P.ct = 0; cam.yaw = 0; cam.pitch = 0.38; cam.dist = 4.2; }
  P.hp = P.def.hp; P.mp = Math.min(P.mp || P.def.mana, P.def.mana); P.resting = false;
  party.refresh(); syncBots(party.state); updateHud();
  toast(keep ? P.def.name + '(으)로 바꿨어요' : P.def.name + '(으)로 광장에 왔어요! 오른쪽에서 파티를 만들어 보세요');
}
// ── 파티 (연습용 봇이 로비를 돌아다녀요)
const party = createParty({
  me: () => ({ nick: store.get('gir_nick', '주민'), charId: store.get('gir_char', 'junchi') }),
  toast,
  onChange: (st, why) => { if (why === 'char') go('select'); else syncBots(st); },
  onDepart: () => { toast('🚀 게이트가 열렸어요! 탐사 지역은 서버를 연결하는 다음 단계에서 열려요'); L.openGate(3.5); },
});
const bots = new Map(); // id → {ch, tag, x, z, face, tx, tz, wait, moving}
function freeSpot() { for (let k = 0; k < 40; k++) { const a = Math.random() * Math.PI * 2, d = 3.6 + Math.random() * (PLAZA.r - 5), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!blocked(x, z, 0.6)) return [x, z]; } return [0, 6]; }
function syncBots(st) {
  const want = new Map((st ? st.members : []).filter(m => !m.me).map(m => [m.id, m]));
  for (const [id, b] of bots) if (!want.has(id)) { L.scene.remove(b.ch.root); bots.delete(id); }
  for (const [id, m] of want) {
    let b = bots.get(id);
    if (!b) { const [x, z] = freeSpot(); b = { x, z, face: Math.random() * 6.28, tx: x, tz: z, wait: Math.random() * 2 }; bots.set(id, b); }
    if (b.charId !== m.charId || b.nick !== m.nick) setChar(b, m.charId, m.nick);
  }
}
function updateBots(t, dt) {
  let i = 0;
  for (const b of bots.values()) {
    i++;
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
    b.moving = false;
    if (b.wait > 0) b.wait -= dt;
    else if (d < 0.15) { b.wait = 1.5 + Math.random() * 4; [b.tx, b.tz] = freeSpot(); }
    else {
      const sp = Math.min(d, charById(b.charId).speed * 0.55 * dt), nx = b.x + dx / d * sp, nz = b.z + dz / d * sp;
      if (blocked(nx, nz, 0.32) || Math.hypot(nx - P.x, nz - P.z) < 0.7) { b.wait = 0.6; [b.tx, b.tz] = freeSpot(); }
      else { b.x = nx; b.z = nz; b.moving = true; let a = Math.atan2(dx, dz) - b.face; a = Math.atan2(Math.sin(a), Math.cos(a)); b.face += a * Math.min(1, dt * 8); }
    }
    b.ch.root.position.set(b.x, 0, b.z); b.ch.root.rotation.y = b.face;
    b.ch.animate(t + i * 1.7, b.moving ? 'walk' : 'idle');
  }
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
    if (e.code === 'Escape') go('lobby');
  }
  if (cur === 'lobby') {
    if (e.code === 'KeyE') interact();
    if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); $('chatIn').focus(); }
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
canvas.addEventListener('wheel', e => { if (cur !== 'lobby') return; e.preventDefault(); cam.dist = Math.max(0, Math.min(12, cam.dist + Math.sign(e.deltaY) * 0.45)); }, { passive: false });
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
$('mTitle').onclick = () => { toggleMenu(false); party.reset(); syncBots(null); party.render(); go('start'); };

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
function nearest() { let best = null, bd = 1e9; for (const s of L.spots) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < (s.r || 1.4) && d < bd) { bd = d; best = s; } } return best; }
const FORTUNE = ['오늘은 운이 좋아요! 🍀', '동전이 퐁당! 소원이 이루어질지도…', '분수 요정이 웃었어요 ✨', '파티원과 함께라면 끝까지 갈 수 있어요', '마나를 아껴 쓰면 좋은 일이 생겨요', '준치가 행운을 빌어 줬어요 🐟'];
function interact() {
  const s = nearest(); if (!s) return;
  if (s.id === 'bench') { P.resting = !P.resting; toast(P.resting ? '🪑 벤치에서 쉬는 중… 마나가 빠르게 차요 (움직이면 일어나요)' : '휴식을 멈췄어요'); }
  else if (s.id === 'fountain') toast('🪙 ' + FORTUNE[Math.floor(Math.random() * FORTUNE.length)]);
  else if (s.id === 'gate') { if (party.state && !party.amLeader()) party.toggleReady(); else party.depart(); }
  else if (s.id === 'board') party.openFinder();
  else if (s.id === 'booth') go('select');
}
const blocked = (x, z, r) => L.blocked(x, z, r);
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
    const hitBot = (x, z) => [...bots.values()].some(b => Math.hypot(b.x - x, b.z - z) < 0.6);
    if (!blocked(P.x + mx * sp, P.z, r) && !hitBot(P.x + mx * sp, P.z)) P.x += mx * sp; if (!blocked(P.x, P.z + mz * sp, r) && !hitBot(P.x, P.z + mz * sp)) P.z += mz * sp;
    const target = Math.atan2(mx, mz); let d = target - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 12);
    if (P.resting) { P.resting = false; toast('일어났어요'); }
  }
  // 1인칭일 때는 바라보는 방향 = 카메라 방향
  const first = cam.dist < 1;
  if (first) P.face = cam.yaw + Math.PI;
  // 마나: 시간 자동 회복(캐릭터별) + 휴식(초당 15)
  P.mp = Math.min(P.def.mana, P.mp + (P.def.manaRegen + (P.resting ? 15 : 0)) * dt);
  P.ct = Math.max(0, P.ct - 4 * dt); // 로비(광장)에서는 오염도가 줄어듦
  if (P.swing > 0) P.swing -= dt;
  if (arc && arc.visible) { arc.material.opacity -= dt * 1.6; arc.position.set(P.x, 0.06, P.z); if (arc.material.opacity <= 0) arc.visible = false; }
  // 캐릭터 모션
  updateBots(t, dt);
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
    for (let k = 0; k < 20 && (p.y < 0.2 || Math.hypot(p.x, p.z) < 3.0 && p.y < 3.2); k++) { d *= 0.85; p = head.clone().add(off()); } // 땅·분수 속으로 안 들어가게
    camera.position.copy(p); camera.lookAt(head);
  }
  $('crosshair').classList.toggle('hide', !(first && document.pointerLockElement === canvas));
  // 상호작용 안내
  const s = nearest();
  $('prompt').classList.toggle('hide', !s); if (s) $('prompt').innerHTML = `<kbd>E</kbd> ${s.label}`;
  $('status').classList.toggle('hide', !P.resting); if (P.resting) $('status').textContent = '🪑 휴식 중 — 마나 회복 +' + (P.def.manaRegen + 15) + '/초';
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
window.__gir = { go, P, cam, scenes, party, bots }; // 테스트·디버그용
