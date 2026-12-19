// GUNWOO IS RESIDENT 3D — 화면 흐름: 시작 → 로비(분수 광장, 파티) ⇄ 캐릭터 선택
//   → 시작하기 → 우리 집(60초 아이템 챙기기) → 외계인 습격 컷씬 → 벙커
// 서버·데이터베이스 없이 동작합니다. 닉네임과 마지막 캐릭터만 이 브라우저(localStorage)에 기억해요.
import * as THREE from 'three';
import { CHARS, charById } from './data.js';
import { buildCharacter } from './voxel.js';
import { createParty } from './party.js';
import { makeStartScene, makeSelectScene, makeLobbyScene, PLAZA } from './scenes.js';
import { makeHouseScene, HATCH } from './house.js';
import { makeBunkerScene, ROOM } from './bunker.js';
import { ITEMS } from './items.js';
import { createSurvival } from './survival.js';
import { makeOutsideScene, OUT } from './outside.js';

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

// ── 렌더러 (화면 하나를 세 장면이 번갈아 씀)
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scenes = { start: makeStartScene(), select: makeSelectScene(), lobby: makeLobbyScene(), house: makeHouseScene(), bunker: makeBunkerScene(), outside: makeOutsideScene() };
scenes.cut = scenes.house; // 컷씬은 집 장면을 그대로 씀
const PLAY = ['lobby', 'house', 'cut', 'bunker', 'outside']; // 3D 안을 돌아다니는 화면들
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
    const play = PLAY.includes(name);
    $('scr-start').classList.toggle('hide', name !== 'start'); $('scr-select').classList.toggle('hide', name !== 'select'); $('scr-lobby').classList.toggle('hide', !play);
    $('scr-lobby').dataset.mode = name;
    $('playTitle').textContent = { lobby: 'PLAZA · LOBBY', house: 'HOME · 60초 준비', cut: '', bunker: 'BUNKER', outside: 'OUTSIDE · 탐사' }[name] || '';
    if (name === 'select') buildSelect();
    if (name === 'lobby') enterLobby(prev === 'select');
    if (name === 'house') enterHouse();
    if (name === 'cut') enterCut();
    if (name === 'bunker') enterBunker(prev);
    if (name === 'outside') enterOutside();
    if ((!play || name === 'cut') && document.pointerLockElement) document.exitPointerLock();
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

// ════════ 3D 안을 돌아다니는 공통 부분 (로비·집·벙커) ════════
const L = scenes.lobby, HS = scenes.house, BK = scenes.bunker, OS = scenes.outside;
const P = { x: 0, z: 7, y: 0, vy: 0, face: Math.PI, ch: null, def: null, hp: 0, mp: 0, ct: 0, swing: 0, resting: false, moving: false, inv: [] };
const cam = { yaw: 0, pitch: 0.38, dist: 4.2 };
const W = () => scenes[cur === 'cut' ? 'house' : cur]; // 지금 돌아다니는 세계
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
  if (o.ch) o.ch.root.removeFromParent();
  o.ch = buildCharacter(charId); W().scene.add(o.ch.root);
  const d = charById(charId); o.tag = nameTag(nick, d.color); o.tag.position.y = o.ch.height + 0.3; o.ch.root.add(o.tag);
  o.charId = charId; o.nick = nick;
}
function moveCharsTo(world) { if (P.ch) world.scene.add(P.ch.root); for (const b of bots.values()) world.scene.add(b.ch.root); }
function freeSpot() {
  for (let k = 0; k < 60; k++) {
    let x, z;
    if (cur === 'outside') { const a = Math.random() * 6.28, d = 1.5 + Math.random() * 3; x = P.x + Math.cos(a) * d; z = P.z + Math.sin(a) * d; }
    else if (cur === 'bunker') { x = ROOM.x0 + 1 + Math.random() * (ROOM.x1 - ROOM.x0 - 2); z = ROOM.z0 + 1.2 + Math.random() * (ROOM.z1 - ROOM.z0 - 2); }
    else { const a = Math.random() * Math.PI * 2, d = 3.6 + Math.random() * (PLAZA.r - 5); x = Math.cos(a) * d; z = Math.sin(a) * d; }
    if (!W().blocked(x, z, 0.6)) return [x, z];
  }
  return [0, cur === 'bunker' ? 0 : 6];
}

// ════════ 로비 (분수 광장) ════════
function enterLobby(keep) {
  const id = store.get('gir_char', 'junchi'), nick = store.get('gir_nick', '주민');
  P.def = charById(id); setChar(P, id, nick); moveCharsTo(L);
  if (!keep) { P.x = 0; P.z = 7; P.face = Math.PI; cam.yaw = 0; cam.pitch = 0.38; cam.dist = 4.2; }
  P.y = 0; P.vy = 0; P.ct = 0; P.inv = []; P.hp = P.def.hp; P.mp = P.def.mana; P.resting = false;
  party.refresh(); syncBots(party.state);
  for (const b of bots.values()) { [b.x, b.z] = freeSpot(); b.tx = b.x; b.tz = b.z; }
  toast(keep ? P.def.name + '(으)로 바꿨어요' : P.def.name + '(으)로 광장에 왔어요! 오른쪽에서 파티를 만들거나 바로 시작해 보세요');
}
// ── 파티 (연습용 봇이 함께 다녀요)
const party = createParty({
  me: () => ({ nick: store.get('gir_nick', '주민'), charId: store.get('gir_char', 'junchi') }),
  toast,
  onChange: (st, why) => { if (why === 'char') go('select'); else syncBots(st); },
  onDepart: () => { L.openGate(2); toast('🚀 출발! 우리 집으로 가요'); setTimeout(() => go('house'), 700); },
});
const bots = new Map(); // id → {ch, tag, x, z, face, tx, tz, wait, moving, inv, ...}
function syncBots(st) {
  const want = new Map((st ? st.members : []).filter(m => !m.me).map(m => [m.id, m]));
  for (const [id, b] of bots) if (!want.has(id)) { b.ch.root.removeFromParent(); bots.delete(id); }
  for (const [id, m] of want) {
    let b = bots.get(id);
    if (!b) { const [x, z] = freeSpot(); b = { x, z, y: 0, face: Math.random() * 6.28, tx: x, tz: z, wait: Math.random() * 2, inv: [] }; bots.set(id, b); }
    if (b.charId !== m.charId || b.nick !== m.nick) setChar(b, m.charId, m.nick);
  }
}
// 봇 한 걸음 (막히면 비켜 가기)
function botStep(b, tx, tz, dt, speedMul = 0.55) {
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz); if (d < 0.05) return true;
  const sp = Math.min(d, charById(b.charId).speed * speedMul * dt);
  let nx = b.x + dx / d * sp, nz = b.z + dz / d * sp, moved = false;
  const ok = (x, z) => !W().blocked(x, z, 0.3) && Math.hypot(x - P.x, z - P.z) > 0.6;
  if (ok(nx, nz)) { b.x = nx; b.z = nz; moved = true; }
  else if (ok(nx, b.z)) { b.x = nx; moved = true; } else if (ok(b.x, nz)) { b.z = nz; moved = true; }
  if (moved) { b.moving = true; let a = Math.atan2(dx, dz) - b.face; a = Math.atan2(Math.sin(a), Math.cos(a)); b.face += a * Math.min(1, dt * 8); b.stuck = 0; }
  else b.stuck = (b.stuck || 0) + dt;
  return d < 0.2;
}
function updateBots(t, dt) {
  let i = 0;
  for (const b of bots.values()) {
    i++; b.moving = false;
    if (cur === 'house') houseBot(b, t, dt);
    else if (cur === 'outside') outsideBot(b, t, dt);
    else if (b.wait > 0) b.wait -= dt;
    else if (botStep(b, b.tx, b.tz, dt) || (b.stuck || 0) > 0.6) { b.wait = 1.5 + Math.random() * 4; [b.tx, b.tz] = freeSpot(); b.stuck = 0; }
    b.ch.root.position.set(b.x, b.y || 0, b.z); b.ch.root.rotation.y = b.face;
    b.ch.animate(t + i * 1.7, b.moving ? 'walk' : 'idle');
  }
}
function updateHud() {
  const set = (id, v, max, txt) => { $(id).querySelector('i').style.height = Math.max(0, Math.min(100, v / max * 100)) + '%'; $(id).querySelector('b').textContent = txt; };
  set('gHp', P.hp, P.def.hp, Math.round(P.hp)); set('gMp', P.mp, P.def.mana, Math.floor(P.mp)); set('gCt', P.ct, 100, Math.round(P.ct) + '%');
}

// ════════ 우리 집: 60초 동안 아이템 챙겨 벙커 해치에 던져 넣기 ════════
const PREP_TIME = 60;
let prepLeft = 0;
function enterHouse() {
  HS.reset(); moveCharsTo(HS);
  P.x = 0; P.z = 4.6; P.y = 0; P.vy = 0; P.face = Math.PI; P.inv = []; P.resting = false; P.hp = P.def.hp; P.mp = P.def.mana; P.ct = 0;
  cam.yaw = 0; cam.pitch = 0.45; cam.dist = 5;
  let k = 0; for (const b of bots.values()) { k++; b.x = (k - 2) * 1.2; b.z = 6.2; b.y = 0; b.face = Math.PI; b.inv = []; b.task = null; b.think = 0.5 + k * 0.4; }
  prepLeft = PREP_TIME; renderInv();
  $('timerLbl').textContent = '🕳 벙커에 넣은 아이템';
  HS.onStash = (it, ok) => { if (ok) { $('stashN').textContent = HS.stashed.length; pop('+1 ' + ITEMS[it.id].emoji); } };
  $('stashN').textContent = '0';
  toast('⏱ 60초! 집 안 아이템을 챙겨 마당의 벙커 해치에 던져 넣으세요');
}
function renderInv() {
  const n = P.def.inv;
  $('inv').innerHTML = Array.from({ length: n }, (_, i) => { const it = P.inv[i]; return `<span class="slot2 ${it ? 'on' : ''}" title="${it ? ITEMS[it.id].name : ''}">${it ? ITEMS[it.id].emoji : ''}</span>`; }).join('') + `<b>${P.inv.length}/${n}</b>`;
}
function pop(text) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; $('scr-lobby').appendChild(d); setTimeout(() => d.remove(), 900); }
function nearestItem(x, z, r = 1.3) {
  let best = null, bd = r;
  for (const it of HS.items) { if (it.state !== 'ground') continue; const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } }
  return best;
}
const nearHatch = (x, z) => Math.hypot(x - HATCH.x, z - HATCH.z) < 1.9;
function houseInteract() {
  if (nearHatch(P.x, P.z) && P.inv.length) { dumpAll(P, P.inv); renderInv(); return; }
  const it = nearestItem(P.x, P.z);
  if (!it) { if (nearHatch(P.x, P.z)) toast('손에 든 아이템이 없어요. 집 안에서 챙겨 오세요!'); return; }
  if (P.inv.length >= P.def.inv) { toast(`가방이 꽉 찼어요 (${P.def.inv}칸) — 해치에 넣거나 Q로 던지세요`); return; }
  it.state = 'held'; it.mesh.visible = false; it.by = 'me'; P.inv.push(it); renderInv();
}
function dumpAll(who, list) { // 해치 앞: 들고 있는 것 모두 퐁당
  list.splice(0).forEach((it, i) => setTimeout(() => HS.throwTo(it, who.x, 1.0 + i * 0.05, who.z, HATCH.x + (Math.random() - 0.5) * 0.4, HATCH.z + (Math.random() - 0.5) * 0.4, 0.55), i * 110));
}
function throwOne() { // Q·좌클릭: 바라보는 쪽으로 포물선 던지기
  const it = P.inv.pop(); if (!it) { toast('던질 아이템이 없어요'); return; }
  const dx = Math.sin(P.face), dz = Math.cos(P.face);
  HS.throwItem(it, P.x + dx * 0.4, 1.1 + P.y, P.z + dz * 0.4, dx * 5.2, 4.6, dz * 5.2); renderInv();
}
function houseBot(b, t, dt) { // 봇: 가까운 아이템 → 줍기 → 해치로 → 퐁당
  const cap = Math.min(3, charById(b.charId).inv);
  if (b.think > 0) { b.think -= dt; return; }
  if (!b.task || (b.task.item && b.task.item.state !== 'ground')) {
    if (b.inv.length >= cap || (b.inv.length && !HS.items.some(it => it.state === 'ground'))) b.task = { hatch: true };
    else {
      const free = HS.items.filter(it => it.state === 'ground' && ![...bots.values()].some(o => o !== b && o.task && o.task.item === it));
      free.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
      b.task = free[0] ? { item: free[0] } : null;
      if (!b.task) return;
    }
  }
  const tx = b.task.hatch ? HATCH.x : b.task.item.x, tz = b.task.hatch ? HATCH.z + 1.3 : b.task.item.z;
  const [wx, wz] = HS.waypoint(b.x, b.z, tx, tz);
  botStep(b, wx, wz, dt, 0.8);
  if ((b.stuck || 0) > 0.7) { b.x += (Math.random() - 0.5) * 0.3; b.z += (Math.random() - 0.5) * 0.3; if (W().blocked(b.x, b.z, 0.3)) { b.x -= 0; } b.stuck = 0; b.task = null; }
  if (b.task && b.task.hatch && nearHatch(b.x, b.z) && Math.hypot(b.x - HATCH.x, b.z - HATCH.z) < 1.6) { dumpAll(b, b.inv); b.task = null; b.think = 0.3; }
  else if (b.task && b.task.item && Math.hypot(b.task.item.x - b.x, b.task.item.z - b.z) < 1.3) { const it = b.task.item; it.state = 'held'; it.mesh.visible = false; b.inv.push(it); b.task = null; b.think = 0.25; }
}
$('btnEvac').onclick = () => { if (cur === 'house') prepLeft = 0; };

// ════════ 외계인 습격 컷씬 ════════
let cutT = 0, cutShown = '';
function enterCut() {
  // 모두 해치로 뛰어듦: 들고 있던 아이템은 바깥에 떨어져요
  for (const it of P.inv) { it.state = 'ground'; it.x = P.x; it.z = P.z; it.y = 0; it.mesh.visible = true; it.mesh.position.set(P.x, 0, P.z); }
  P.inv = [];
  for (const b of bots.values()) { for (const it of b.inv) { it.state = 'ground'; it.x = b.x; it.z = b.z; it.y = 0; it.mesh.visible = true; it.mesh.position.set(b.x, 0, b.z); } b.inv = []; b.ch.root.visible = false; }
  P.ch.root.visible = false;
  HS.startCutscene(); cutT = 0; cutShown = '';
  for (const it of HS.items) if (it.state === 'flying' && Math.hypot(it.x - HATCH.x, it.z - HATCH.z) < 3) { it.state = 'stashed'; it.mesh.visible = false; HS.stashed.push(it.id); }
}
function cutText(html, cls = '') { if (cutShown === html) return; cutShown = html; $('cutText').className = cls; $('cutText').innerHTML = html; }
function updateCut(t, dt) {
  HS.update(t, dt); cutT = HS.cutUpdate(dt, HS.camera);
  const n = HS.stashed.length;
  if (cutT < 1.6) cutText('🕳 모두 벙커로 뛰어들었어요!<small>해치가 닫혀요…</small>');
  else if (cutT < 3.8) cutText('⚠ 외계인 습격!', 'alert');
  else if (cutT < 9.5) cutText('');
  else cutText(`벙커 안에 넣은 것만 무사했어요<small>${n ? `저장한 아이템 ${n}개` : '아무것도 챙기지 못했어요…'}</small>`);
  if (cutT > 12.5) go('bunker');
}
$('btnSkip').onclick = () => { if (cur === 'cut') go('bunker'); };

// ════════ 벙커 ════════
function enterBunker(prev) {
  moveCharsTo(BK); P.ch.root.visible = true; for (const b of bots.values()) b.ch.root.visible = true;
  if (prev === 'outside') { // 탐사에서 돌아옴: 사다리 아래에 내려와요
    P.x = 0; P.z = 1.6; P.y = 0; P.vy = 0; P.face = Math.PI; cam.yaw = 0; cam.pitch = 0.35; cam.dist = 3.6;
    for (const b of bots.values()) { [b.x, b.z] = freeSpot(); b.tx = b.x; b.tz = b.z; b.y = 0; b.wait = 1; b.inv = []; }
    surv.refresh(); return;
  }
  surv.start(HS.stashed);
  P.x = 0; P.z = 1.6; P.y = 0; P.vy = 0; P.face = Math.PI; cam.yaw = 0; cam.pitch = 0.35; cam.dist = 3.6;
  for (const b of bots.values()) { [b.x, b.z] = freeSpot(); b.tx = b.x; b.tz = b.z; b.y = 0; b.wait = 1; }
  P.ct = 18; // 밖의 오염이 조금 묻었어요
  showSummary();
}
const surv = createSurvival({ toast, P, bunker: BK, crew: () => 1 + bots.size, onWin: () => go('lobby') });
function showSummary() {
  const list = HS.stashed, counts = {};
  list.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  $('sumList').innerHTML = list.length ? Object.entries(counts).map(([id, c]) => `<span class="sitem">${ITEMS[id].emoji} ${ITEMS[id].name} <b>×${c}</b></span>`).join('') : '<p class="fnote">아무것도 챙기지 못했어요. 다음엔 더 빨리 움직여 봐요!</p>';
  $('sumTitle').textContent = `벙커에 무사히 도착! 저장한 아이템 ${list.length}개`;
  $('sumNext').innerHTML = '이제 벙커에서 <b>7일</b>을 버텨야 해요. 보관함 📦·발전기 ⚡·제작대 🛠·침대 🛏를 <kbd>E</kbd>로 써 보세요.';
  $('summary').classList.remove('hide');
}
$('sumClose').onclick = () => $('summary').classList.add('hide');

// ════════ 벙커 밖 탐사 ════════
const EXPLORE_TIME = 90;
let exploreLeft = 0, exploreWarned = false, exploreOver = false, hurtT = 0;
function enterOutside() {
  OS.reset(surv.S.day); moveCharsTo(OS);
  P.x = 0; P.z = 1.8; P.y = 0; P.vy = 0; P.face = Math.PI; P.inv = []; P.resting = false;
  cam.yaw = 0; cam.pitch = 0.42; cam.dist = 4.8;
  let k = 0; for (const b of bots.values()) { k++; const a = k * 2.1; b.x = Math.cos(a) * 1.8; b.z = Math.sin(a) * 1.8; b.y = 0; b.inv = []; b.task = null; b.think = 0.6 + k * 0.3; b.ch.root.visible = true; }
  exploreLeft = EXPLORE_TIME; exploreWarned = false; exploreOver = false;
  $('timerLbl').textContent = '🎒 챙긴 아이템'; $('stashN').textContent = '0'; renderInv();
  toast('🌆 바깥이에요! 빛기둥이 있는 곳에 아이템이 있어요. 90초 안에 해치로 돌아오세요');
}
const lootCount = () => P.inv.length + [...bots.values()].reduce((n, b) => n + b.inv.length, 0);
function nearestLoot(x, z, r = 1.3) { let best = null, bd = r; for (const it of OS.loot) { if (it.state !== 'ground') continue; const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } } return best; }
function outsideInteract() {
  if (Math.hypot(P.x, P.z) < 1.9) return finishExplore('home');
  const it = nearestLoot(P.x, P.z); if (!it) return;
  if (P.inv.length >= P.def.inv) { toast(`가방이 꽉 찼어요 (${P.def.inv}칸) — 해치로 돌아가 내려놓으세요`); return; }
  OS.take(it); P.inv.push(it); renderInv(); $('stashN').textContent = lootCount(); pop('+1 ' + ITEMS[it.id].emoji);
}
function finishExplore(why) { // home: 무사 귀환 · time: 시간 초과 · down: 쓰러짐
  if (exploreOver) return; exploreOver = true;
  const mine = P.inv.map(it => it.id), theirs = [...bots.values()].flatMap(b => b.inv.map(it => it.id));
  let got = [...mine, ...theirs], lost = 0;
  if (why === 'time') { const keep = Math.ceil(got.length / 2); lost = got.length - keep; got = got.sort(() => Math.random() - 0.5).slice(0, keep); }
  if (why === 'down') { lost = mine.length; got = theirs; P.hp = Math.round(P.def.hp * 0.3); }
  P.inv = []; for (const b of bots.values()) b.inv = [];
  surv.addLoot(got); go('bunker');
  const counts = {}; got.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  const list = got.length ? Object.entries(counts).map(([id, c]) => `<span class="sitem">${ITEMS[id].emoji} ${ITEMS[id].name} <b>×${c}</b></span>`).join('') : '<p class="fnote">가져온 게 없어요…</p>';
  const head = { home: '🕳 무사히 돌아왔어요!', time: '🛸 UFO에 쫓겨 허겁지겁 돌아왔어요', down: '💀 쓰러져서 동료들이 끌고 왔어요' }[why];
  const note = why === 'time' && lost ? `<p class="fnote">도망치다 아이템 ${lost}개를 떨어뜨렸어요.</p>` : why === 'down' ? `<p class="fnote">들고 있던 아이템 ${lost}개를 잃었어요. HP ${P.hp}</p>` : '';
  setTimeout(() => surv.modal('🎒 탐사 결과', `<p><b>${head}</b></p><div class="sumlist">${list}</div>${note}<p class="fnote">보관함에 ${got.length}개가 들어갔어요. 오늘 밤 잘 버텨 봐요!</p>`), 400);
}
function hurt(dmg) {
  P.hp = Math.max(0, P.hp - dmg); pop('-' + Math.round(dmg) + ' 💥');
  $('hurt').classList.add('on'); clearTimeout(hurtT); hurtT = setTimeout(() => $('hurt').classList.remove('on'), 120);
  if (P.hp <= 0) finishExplore('down');
}
function updateOutside(dt) {
  if (exploreOver) return;
  OS.tick(dt, P, dmg => hurt(dmg), [...bots.values()]);
  exploreLeft -= dt;
  P.ct = Math.min(100, P.ct + dt * 0.55); if (P.ct >= 100) { P.hp -= dt * 4; if (P.hp <= 0) finishExplore('down'); }
  const s = Math.max(0, Math.ceil(exploreLeft)); $('timerN').textContent = s; $('timer').classList.toggle('hurry', s <= 15);
  if (!exploreWarned && exploreLeft < 15) { exploreWarned = true; toast('🛸 UFO가 다가와요! 서둘러 해치로 돌아가세요'); }
  if (exploreLeft <= 0) finishExplore('time');
}
function outsideBot(b, t, dt) { // 봇: 근처 아이템 줍기 → 가득 차면 플레이어 곁으로
  if (b.think > 0) { b.think -= dt; return; }
  const cap = Math.min(3, charById(b.charId).inv);
  if (!b.task || (b.task.item && b.task.item.state !== 'ground')) {
    b.task = null;
    if (b.inv.length < cap) {
      const free = OS.loot.filter(it => it.state === 'ground' && Math.hypot(it.x - b.x, it.z - b.z) < 22 && Math.hypot(it.x - P.x, it.z - P.z) > 1.2 && ![...bots.values()].some(o => o !== b && o.task && o.task.item === it));
      free.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
      if (free[0]) b.task = { item: free[0] };
    }
  }
  if (b.task) {
    botStep(b, b.task.item.x, b.task.item.z, dt, 0.75);
    if ((b.stuck || 0) > 1) { b.task = null; b.stuck = 0; b.think = 0.5; }
    else if (Math.hypot(b.task.item.x - b.x, b.task.item.z - b.z) < 1.1) { OS.take(b.task.item); b.inv.push(b.task.item); b.task = null; b.think = 0.3; $('stashN').textContent = lootCount(); }
  } else if (Math.hypot(P.x - b.x, P.z - b.z) > 3) { botStep(b, P.x, P.z, dt, 0.8); if ((b.stuck || 0) > 1) { b.stuck = 0; b.think = 0.4; } }
}

// ════════ 입력 ════════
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
  if (PLAY.includes(cur) && cur !== 'cut') {
    if (e.code === 'KeyE') interact();
    if (e.code === 'Space') { e.preventDefault(); jump(); }
    if (e.code === 'KeyQ' && cur === 'house') throwOne();
    if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); $('chatIn').focus(); }
    if (e.code === 'Escape' && !$('bm').classList.contains('hide')) { surv.close(); return; }
    if (e.code === 'Escape' && !document.pointerLockElement) toggleMenu();
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function jump() { if (P.y > 0.001) return; P.vy = P.def.id === 'gtong' ? 5.4 : 6.4; P.resting = false; }
let dragging = false;
const canLook = () => PLAY.includes(cur) && cur !== 'cut';
canvas.addEventListener('mousedown', e => {
  if (!canLook()) return;
  if (e.button === 0) { if (document.pointerLockElement === canvas) { if (cur === 'house') throwOne(); else swing(); } else canvas.requestPointerLock?.(); }
  if (e.button === 2) dragging = true;
});
addEventListener('mouseup', () => { dragging = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (!canLook()) return;
  if (document.pointerLockElement === canvas || dragging) { cam.yaw -= e.movementX * 0.0032; cam.pitch = Math.max(-0.5, Math.min(1.2, cam.pitch + e.movementY * 0.0028)); }
});
canvas.addEventListener('wheel', e => { if (!canLook()) return; e.preventDefault(); cam.dist = Math.max(0, Math.min(12, cam.dist + Math.sign(e.deltaY) * 0.45)); }, { passive: false });
// 터치: 한 손가락 드래그로 시점 회전 (모바일 조작은 다음 단계)
let tp = null;
canvas.addEventListener('touchstart', e => { if (canLook()) tp = e.touches[0]; }, { passive: true });
canvas.addEventListener('touchmove', e => { if (!canLook() || !tp) return; const t = e.touches[0]; cam.yaw -= (t.clientX - tp.clientX) * 0.006; cam.pitch = Math.max(-0.5, Math.min(1.2, cam.pitch + (t.clientY - tp.clientY) * 0.005)); tp = t; }, { passive: true });

// 메뉴
function toggleMenu(force) { const m = $('menu'), open = force ?? m.classList.contains('hide'); m.classList.toggle('hide', !open); $('mChar').classList.toggle('hide', cur !== 'lobby'); $('mLobby').classList.toggle('hide', cur === 'lobby'); }
$('lobbyMenu').onclick = () => toggleMenu(true);
$('mResume').onclick = () => toggleMenu(false);
$('mChar').onclick = () => { toggleMenu(false); go('select'); };
$('mLobby').onclick = () => { toggleMenu(false); $('summary').classList.add('hide'); surv.close(); go('lobby'); };
$('mTitle').onclick = () => { toggleMenu(false); party.reset(); syncBots(null); party.render(); go('start'); };

// 정면 부채꼴 휘두르기 (마나 10)
function swing() {
  if (P.swing > 0) return;
  if (P.mp < 10) { if (cur !== 'lobby') toast('마나가 부족해요! 잠깐 쉬었다 하세요.'); return; }
  P.mp -= 10; P.swing = 0.38; P.resting = false;
  if (!arc) arc = new THREE.Mesh(new THREE.RingGeometry(0.35, 1.7, 24, 1, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: 0xb6ff3a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  W().scene.add(arc); arc.rotation.set(-Math.PI / 2, 0, P.face - Math.PI / 2);
  arc.visible = true; arc.position.set(P.x, 0.06 + P.y, P.z); arc.material.opacity = 0.55;
  if (cur === 'outside') { const dmg = Math.round(20 * P.def.dmg), n = OS.hit(P.x, P.z, P.face, dmg, () => pop('👽 처치!')); if (n) pop('-' + dmg); }
}
// 상호작용 (E)
function nearest() { let best = null, bd = 1e9; for (const s of W().spots) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < (s.r || 1.4) && d < bd) { bd = d; best = s; } } return best; }
const FORTUNE = ['오늘은 운이 좋아요! 🍀', '동전이 퐁당! 소원이 이루어질지도…', '분수 요정이 웃었어요 ✨', '파티원과 함께라면 끝까지 갈 수 있어요', '마나를 아껴 쓰면 좋은 일이 생겨요', '준치가 행운을 빌어 줬어요 🐟'];
function interact() {
  if (cur === 'house') return houseInteract();
  if (cur === 'outside') return outsideInteract();
  const s = nearest(); if (!s) return;
  if (cur === 'bunker') {
    if (s.id === 'stash') return surv.openStash();
    if (s.id === 'generator') return surv.openGenerator();
    if (s.id === 'workbench') return surv.openCraft();
    if (s.id === 'bed') return surv.sleep();
    if (s.id === 'map') return surv.openMap();
    if (s.id === 'door') return surv.door();
    if (s.id === 'hatch') return surv.hatch(() => { if (document.pointerLockElement) document.exitPointerLock(); go('outside'); });
  }
  if (s.id === 'bench' || s.id === 'bed') { P.resting = !P.resting; toast(P.resting ? '💤 쉬는 중… 마나가 빠르게 차요 (움직이면 일어나요)' : '휴식을 멈췄어요'); }
  else if (s.id === 'fountain') toast('🪙 ' + FORTUNE[Math.floor(Math.random() * FORTUNE.length)]);
  else if (s.id === 'gate') { if (party.state && !party.amLeader()) party.toggleReady(); else party.depart(); }
  else if (s.id === 'board') party.openFinder();
  else if (s.id === 'booth') go('select');
  else if (s.id === 'stash') showSummary();
  else if (s.id === 'hatch' || s.id === 'door') toast('🔒 밖은 아직 외계인 천지예요 — 탐사는 다음 단계에서 열려요');
  else if (s.id === 'generator') toast('⚡ 발전기가 겨우 돌아가고 있어요. 수리는 다음 단계에서 할 수 있어요');
  else if (s.id === 'workbench') toast('🛠 제작·수리대 — 제작은 다음 단계에서 열려요');
  else if (s.id === 'map') toast('🗺 지도 걸이가 비어 있어요. 지도를 찾아 오면 탐사 구역을 고를 수 있어요');
}

// ════════ 매 프레임: 이동·점프·카메라 ════════
function updatePlay(t, dt) {
  const world = W();
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fx; mz += fz; } if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fx; mz -= fz; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += rx; mz += rz; } if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= rx; mz -= rz; }
  const len = Math.hypot(mx, mz), menuOpen = !$('menu').classList.contains('hide') || !$('bm').classList.contains('hide');
  P.moving = len > 0 && !menuOpen;
  if (P.moving) {
    mx /= len; mz /= len;
    const sp = P.def.speed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.55 : 1) * dt, r = 0.32;
    const hitBot = (x, z) => [...bots.values()].some(b => b.ch.root.visible && Math.hypot(b.x - x, b.z - z) < 0.6);
    if (!world.blocked(P.x + mx * sp, P.z, r) && !hitBot(P.x + mx * sp, P.z)) P.x += mx * sp; if (!world.blocked(P.x, P.z + mz * sp, r) && !hitBot(P.x, P.z + mz * sp)) P.z += mz * sp;
    const target = Math.atan2(mx, mz); let d = target - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 12);
    if (P.resting) { P.resting = false; toast('일어났어요'); }
  }
  // 점프 (중력)
  if (P.y > 0 || P.vy > 0) { P.vy -= 18 * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; } }
  const first = cam.dist < 1;
  if (first) P.face = cam.yaw + Math.PI;
  P.mp = Math.min(P.def.mana, P.mp + (P.def.manaRegen + (P.resting ? 15 : 0)) * dt);
  if (cur === 'bunker') surv.update(dt); else if (cur === 'outside') updateOutside(dt); else P.ct = Math.max(0, P.ct - 4 * dt);
  if (P.swing > 0) P.swing -= dt;
  if (arc && arc.visible) { arc.material.opacity -= dt * 1.6; arc.position.set(P.x, 0.06 + P.y, P.z); if (arc.material.opacity <= 0) arc.visible = false; }
  updateBots(t, dt);
  const ch = P.ch; ch.root.position.set(P.x, P.y, P.z); ch.root.rotation.y = P.face; ch.root.visible = !first;
  ch.animate(t, P.swing > 0 ? 'swing' : P.y > 0 ? 'walk' : P.moving ? 'walk' : 'idle', P.swing > 0 ? 1 - P.swing / 0.38 : 0);
  // 카메라: 3인칭 궤도 / 1인칭
  const head = new THREE.Vector3(P.x, ch.height * 0.85 + P.y * 0.6, P.z), camera = world.camera;
  if (first) {
    camera.position.copy(head);
    camera.lookAt(head.x - Math.sin(cam.yaw) * Math.cos(cam.pitch - 0.38), head.y - Math.sin(cam.pitch - 0.38), head.z - Math.cos(cam.yaw) * Math.cos(cam.pitch - 0.38));
  } else {
    let d = cam.dist; const off = () => new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, Math.sin(cam.pitch) * d + 0.3, Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
    let p = head.clone().add(off());
    const ok = world.camOk || (q => !(q.y < 0.2 || Math.hypot(q.x, q.z) < 3.0 && q.y < 3.2)); // 로비: 땅·분수 속으로 안 들어가게
    for (let k = 0; k < 20 && !ok(p); k++) { d *= 0.85; p = head.clone().add(off()); }
    camera.position.copy(p); camera.lookAt(head);
  }
  $('crosshair').classList.toggle('hide', !(first && document.pointerLockElement === canvas));
  // 안내 문구
  let tip = null;
  if (cur === 'house') {
    if (nearHatch(P.x, P.z) && P.inv.length) tip = `<kbd>E</kbd> 🕳 들고 있는 ${P.inv.length}개 모두 벙커에 던져 넣기`;
    else { const it = nearestItem(P.x, P.z); if (it) tip = `<kbd>E</kbd> ${ITEMS[it.id].emoji} ${ITEMS[it.id].name} 줍기 <small>(${P.inv.length}/${P.def.inv})</small>`; else if (nearHatch(P.x, P.z)) tip = '🕳 벙커 해치 — 아이템을 챙겨 와서 E'; }
  } else if (cur === 'outside') {
    if (Math.hypot(P.x, P.z) < 1.9) tip = `<kbd>E</kbd> 🕳 벙커로 돌아가기 <small>(챙긴 아이템 ${lootCount()}개)</small>`;
    else { const it = nearestLoot(P.x, P.z); if (it) tip = `<kbd>E</kbd> ${ITEMS[it.id].emoji} ${ITEMS[it.id].name} 줍기 <small>(${P.inv.length}/${P.def.inv})</small>`; }
  } else { const s = nearest(); if (s) tip = `<kbd>E</kbd> ${s.label}`; }
  $('prompt').classList.toggle('hide', !tip); if (tip) $('prompt').innerHTML = tip;
  $('status').classList.toggle('hide', !P.resting); if (P.resting) $('status').textContent = '💤 휴식 중 — 마나 회복 +' + (P.def.manaRegen + 15) + '/초';
  if (cur === 'house') {
    prepLeft -= dt; const s = Math.max(0, Math.ceil(prepLeft));
    $('timerN').textContent = s; $('timer').classList.toggle('hurry', s <= 10);
    if (prepLeft <= 0) go('cut');
  }
  if (cur !== 'lobby') updateHud();
}

// ── 메인 루프
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  const s = scenes[cur];
  if (cur === 'cut') updateCut(t, dt);
  else { s.update(t, dt); if (PLAY.includes(cur) && P.ch) updatePlay(t, dt); }
  renderer.render(s.scene, s.camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__gir = { go, P, cam, scenes, party, bots, surv, setExplore(v) { exploreLeft = v; }, get cur() { return cur; }, setPrep(v) { prepLeft = v; } }; // 테스트·디버그용
