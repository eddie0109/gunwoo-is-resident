// GUNWOO IS RESIDENT 3D — 벙커 생존 (서버 없이 이 브라우저 안에서만)
// 보관함(먹기·마시기·치료) · 발전기(연료) · 제작대(조합) · 침대(하룻밤 → 식량 소비·외계인 야간 습격) · 지도(목표: 7일 버티기)
import { ITEMS, USE } from './items.js';

const $ = id => document.getElementById(id);
const GOAL_DAYS = 7;
const RECIPES = [
  { id: 'barricade', name: '🛡 문 보강', need: { plank: 2 }, tool: 'tools', desc: '나무판자로 벙커 문을 막아요. 문 내구도 +35 (공구상자가 있어야 해요)' },
  { id: 'ration', name: '🍲 비상식량', need: { can: 1, bread: 1 }, desc: '통조림과 빵으로 든든한 한 끼. HP +80, 밤 식량 1인분' },
  { id: 'bedroll', name: '🛏 침낭', need: { blanket: 1, rope: 1 }, once: true, desc: '푹 자요. 자고 나면 HP·마나가 가득 차요' },
  { id: 'walkie', name: '📡 무전기', need: { radio: 1, battery: 1 }, once: true, desc: '외계인 접근을 미리 들어요. 야간 습격 피해 절반' },
  { id: 'lantern', name: '🏮 충전 랜턴', need: { flash: 1, battery: 1 }, once: true, desc: '불을 아껴 써요. 발전기 전력이 30% 느리게 닳아요' },
];
const RADIO = ['…치직… 북쪽 숲에 외계인 둥지가… 치직…', '…생존자 여러분, 7일만 버티면 구조대가… 치직…', '…밤에는 문을 단단히… 치직…', '…오염된 물은 마시지 마세요… 치직…'];

export function createSurvival({ toast, P, bunker, crew, onWin }) {
  const S = { day: 1, power: 80, door: 100, stash: [], crafted: {}, over: false, explored: false };
  const count = id => S.stash.filter(x => x === id).length;
  const take = (id, n = 1) => { for (let k = 0; k < n; k++) { const i = S.stash.indexOf(id); if (i >= 0) S.stash.splice(i, 1); } };
  const refresh = () => { bunker.showItems(S.stash); renderBar(); };
  function renderBar() {
    $('bbDay').textContent = `${S.day}일차`; $('bbGoal').textContent = `/ ${GOAL_DAYS}일`;
    $('bbPow').textContent = Math.round(S.power) + '%'; $('bbPow').parentElement.classList.toggle('bad', S.power < 20);
    $('bbDoor').textContent = Math.round(S.door); $('bbDoor').parentElement.classList.toggle('bad', S.door < 30);
    $('bbFood').textContent = S.stash.filter(id => USE[id]?.food).length;
  }
  // ── 공용 모달
  function modal(title, html, bind) { $('bmTitle').textContent = title; $('bmBody').innerHTML = html; $('bm').classList.remove('hide'); bind?.(); }
  const close = () => $('bm').classList.add('hide');
  $('bmClose').onclick = close;

  // ── 보관함
  function openStash() {
    const ids = [...new Set(S.stash)];
    const rows = ids.map(id => {
      const u = USE[id], fx = u ? [u.hp && `HP +${u.hp}`, u.ct && `오염도 ${u.ct}`, u.fuel && `전력 +${u.fuel}%`].filter(Boolean).join(' · ') : '제작 재료';
      return `<div class="brow"><span class="bico">${ITEMS[id].emoji}</span><span class="bname">${ITEMS[id].name} <b>×${count(id)}</b><small>${fx}</small></span>${u ? `<button data-use="${id}">${u.verb}</button>` : ''}</div>`;
    }).join('') || '<p class="fnote">보관함이 비어 있어요.</p>';
    modal(`📦 보관함 (${S.stash.length}개)`, rows, () => $('bmBody').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { useItem(b.dataset.use); openStash(); }));
  }
  function useItem(id) {
    const u = USE[id]; if (!u || !count(id)) return;
    if (u.fuel) { if (S.power >= 100) { toast('전력이 이미 가득해요'); return; } S.power = Math.min(100, S.power + u.fuel); toast(`⚡ 발전기 전력 ${Math.round(S.power)}%`); }
    else {
      if (u.hp && P.hp >= P.def.hp && !u.ct) { toast('HP가 이미 가득해요'); return; }
      if (u.hp) P.hp = Math.min(P.def.hp, P.hp + u.hp); if (u.ct) P.ct = Math.max(0, P.ct + u.ct);
      toast(`${ITEMS[id].emoji} ${ITEMS[id].name} 사용! ` + [u.hp && `HP +${u.hp}`, u.ct && `오염도 ${u.ct}`].filter(Boolean).join(' · '));
    }
    take(id); refresh();
  }
  // ── 발전기
  function openGenerator() {
    const fuels = ['gas', 'battery'].filter(id => count(id));
    modal('⚡ 발전기', `<div class="gauge2"><i style="width:${S.power}%"></i><b>${Math.round(S.power)}%</b></div>
      <p class="fnote">전력이 0이 되면 불이 꺼지고 오염도가 빠르게 올라요.${S.crafted.lantern ? ' (충전 랜턴으로 30% 절약 중)' : ''}</p>` +
      (fuels.length ? fuels.map(id => `<div class="brow"><span class="bico">${ITEMS[id].emoji}</span><span class="bname">${ITEMS[id].name} <b>×${count(id)}</b><small>전력 +${USE[id].fuel}%</small></span><button data-use="${id}">넣기</button></div>`).join('') : '<p class="fnote">넣을 연료(가스통·배터리)가 없어요.</p>'),
      () => $('bmBody').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { useItem(b.dataset.use); openGenerator(); }));
  }
  // ── 제작대
  function canCraft(r) { if (r.once && S.crafted[r.id]) return false; if (r.tool && !count(r.tool)) return false; return Object.entries(r.need).every(([id, n]) => count(id) >= n); }
  function openCraft() {
    modal('🛠 제작대', RECIPES.map(r => {
      const need = Object.entries(r.need).map(([id, n]) => `<span class="${count(id) >= n ? 'ok' : 'no'}">${ITEMS[id].emoji}${ITEMS[id].name} ${count(id)}/${n}</span>`).join(' ') + (r.tool ? ` <span class="${count(r.tool) ? 'ok' : 'no'}">${ITEMS[r.tool].emoji}필요</span>` : '');
      const done = r.once && S.crafted[r.id];
      return `<div class="brow"><span class="bname">${r.name}${done ? ' <b>✔ 완성</b>' : ''}<small>${r.desc}</small><small class="need">${need}</small></span><button data-craft="${r.id}" ${canCraft(r) ? '' : 'disabled'}>${done ? '완성' : '만들기'}</button></div>`;
    }).join(''), () => $('bmBody').querySelectorAll('[data-craft]').forEach(b => b.onclick = () => { craft(b.dataset.craft); openCraft(); }));
  }
  function craft(id) {
    const r = RECIPES.find(x => x.id === id); if (!r || !canCraft(r)) return;
    for (const [k, n] of Object.entries(r.need)) take(k, n);
    if (id === 'barricade') { S.door = Math.min(150, S.door + 35); toast(`🛡 문을 보강했어요 (내구도 ${Math.round(S.door)})`); }
    else if (id === 'ration') { S.stash.push('ration'); toast('🍲 비상식량을 만들었어요'); }
    else { S.crafted[id] = true; toast(`${r.name} 완성!`); }
    refresh();
  }
  // ── 지도 / 무전
  function openMap() {
    modal('🗺 생존 일지', `<p><b>${S.day}일차</b> — 목표: <b>${GOAL_DAYS}일</b> 동안 버티면 구조대가 와요.</p>
      <ul class="blist"><li>밤마다 한 사람당 식량 1개를 먹어요 (파티 ${crew()}명). 모자라면 HP가 깎여요.</li><li>밤에 외계인이 문을 공격해요. 문이 부서지면 아이템을 빼앗겨요.</li><li>발전기 전력이 떨어지면 오염도가 올라가요. 물을 마시면 내려가요.</li><li>🪜 해치로 올라가면 하루 한 번 바깥을 <b>탐사</b>할 수 있어요 (90초). 외계인을 조심하세요!</li></ul>
      ${S.crafted.walkie ? `<p class="fnote">📡 ${RADIO[S.day % RADIO.length]}</p>` : '<p class="fnote">무전기를 만들면 바깥 소식을 들을 수 있어요.</p>'}`);
  }
  // ── 하룻밤 자기
  function sleep() {
    modal('🛏 잠자기', `<p>${S.day}일차 밤을 보낼까요?</p><p class="fnote">식량 ${crew()}개를 먹고, 발전기 전력 25%를 써요. 밤에 외계인이 문을 공격할 수 있어요.</p><button id="bmSleep" class="primary">잠자기</button>`, () => $('bmSleep').onclick = night);
  }
  function night() {
    const log = [];
    // 식량
    const need = crew(); let ate = 0;
    for (let k = 0; k < need; k++) { const f = ['ration', 'can', 'bread'].find(id => count(id)); if (!f) break; take(f); ate++; }
    if (ate >= need) log.push(`🍽 식량 ${ate}개를 나눠 먹었어요`);
    else { const dmg = 25 * (need - ate); P.hp = Math.max(1, P.hp - dmg); log.push(`😵 식량이 ${need - ate}개 모자랐어요 — HP -${dmg}`); }
    // 전력
    const use = 25 * (S.crafted.lantern ? 0.7 : 1); S.power = Math.max(0, S.power - use); log.push(`⚡ 전력 -${Math.round(use)}% (남은 전력 ${Math.round(S.power)}%)`);
    if (S.power <= 0) { P.ct = Math.min(100, P.ct + 25); log.push('🌑 밤새 불이 꺼져 오염도 +25'); }
    // 외계인 습격
    if (Math.random() < 0.35 + S.day * 0.08) {
      let dmg = 15 + Math.floor(Math.random() * 25) + S.day * 3; if (S.crafted.walkie) dmg = Math.round(dmg / 2);
      S.door -= dmg; log.push(`👽 외계인이 문을 두드렸어요! 문 내구도 -${dmg}${S.crafted.walkie ? ' (무전기로 미리 대비)' : ''}`);
      if (S.door <= 0) {
        const lost = Math.ceil(S.stash.length * 0.3); for (let k = 0; k < lost; k++) S.stash.splice(Math.floor(Math.random() * S.stash.length), 1);
        S.door = 30; P.hp = Math.max(1, P.hp - 30); log.push(`💥 문이 뚫렸어요! 아이템 ${lost}개를 빼앗기고 HP -30. 문을 겨우 다시 막았어요`);
      }
    } else log.push('🌙 조용한 밤이었어요');
    // 회복
    if (S.crafted.bedroll) { P.hp = P.def.hp; P.mp = P.def.mana; log.push('🛏 침낭에서 푹 자서 HP·마나가 가득 찼어요'); }
    else { P.hp = Math.min(P.def.hp, P.hp + 30); P.mp = P.def.mana; log.push('💤 HP +30, 마나 회복'); }
    S.day++; S.explored = false;
    refresh();
    if (S.day > GOAL_DAYS) { win(); return; }
    modal(`☀ ${S.day}일차 아침`, `<ul class="blist">${log.map(l => `<li>${l}</li>`).join('')}</ul>`);
    bunker.flash?.();
  }
  function win() { S.over = true; modal('🚁 구조 신호!', `<p><b>${GOAL_DAYS}일</b>을 버텨 냈어요! 무전기에서 구조대 목소리가 들려요.</p><button id="bmWin" class="primary">로비로 돌아가기</button>`, () => $('bmWin').onclick = () => { close(); onWin?.(); }); }

  return {
    S, openStash, openGenerator, openCraft, openMap, sleep, close,
    start(stash) { Object.assign(S, { day: 1, power: 80, door: 100, stash: [...stash], crafted: {}, over: false, explored: false }); refresh(); },
    modal, refresh,
    addLoot(ids) { S.stash.push(...ids); S.explored = true; refresh(); },
    // 해치: 하루 한 번 바깥 탐사
    hatch(onGo) {
      if (S.explored) { modal('🪜 해치', '<p>오늘은 이미 밖에 다녀왔어요.</p><p class="fnote">밤에 자고 나면 내일 다시 나갈 수 있어요.</p>'); return; }
      modal('🪜 바깥 탐사', `<p>해치를 열고 무너진 동네를 뒤져 볼까요?</p><ul class="blist"><li>⏱ <b>90초</b> 안에 해치로 돌아와 <kbd>E</kbd>를 누르면 챙긴 아이템이 모두 보관함에 들어가요.</li><li>☣ 밖은 오염돼 있어 오염도가 계속 올라요.</li><li>👽 외계인이 쫓아와요. <b>좌클릭</b>으로 휘둘러 물리쳐요 (마나 10).</li><li>💀 쓰러지거나 시간이 다 되면 들고 있던 것을 잃어요.</li></ul><button id="bmGo" class="primary">탐사 나가기</button>`, () => $('bmGo').onclick = () => { close(); onGo(); });
    },
    door() { toast(`🚪 벙커 문 내구도 ${Math.round(S.door)} — 밤마다 외계인이 두드려요. 제작대에서 보강할 수 있어요`); },
    update(dt) { // 깨어 있는 동안: 전력이 천천히 닳고, 전력이 없으면 오염도가 올라요
      if (S.over) return;
      S.power = Math.max(0, S.power - dt * 0.25 * (S.crafted.lantern ? 0.7 : 1));
      if (S.power <= 0) P.ct = Math.min(100, P.ct + dt * 1.5); else P.ct = Math.max(0, P.ct - dt * 0.6);
      if (P.ct >= 100) P.hp = Math.max(1, P.hp - dt * 3);
      bunker.setPower?.(S.power);
      renderBar();
    },
  };
}
