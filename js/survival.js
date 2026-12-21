// GUNWOO IS RESIDENT 3D — 벙커 생존 (서버 없이 이 브라우저 안에서만)
// 보관함(먹기·마시기·치료) · 발전기(연료) · 제작대(조합) · 침대(하룻밤 → 식량 소비·외계인 야간 습격) · 지도(목표: 7일 버티기)
import { ITEMS, USE, ITEM_IDS } from './items.js';
import { ZONES } from './outside.js';

const $ = id => document.getElementById(id);
const GOAL_DAYS = 7;
const RECIPES = [
  { id: 'barricade', name: '🛡 문 보강', need: { plank: 2 }, tool: 'tools', desc: '나무판자로 벙커 문을 막아요. 문 내구도 +35 (공구상자가 있어야 해요)' },
  { id: 'ration', name: '🍲 비상식량', need: { can: 1, bread: 1 }, desc: '통조림과 빵으로 든든한 한 끼. HP +80, 밤 식량 1인분' },
  { id: 'bedroll', name: '🛏 침낭', need: { blanket: 1, rope: 1 }, once: true, desc: '푹 자요. 자고 나면 HP·마나가 가득 차요' },
  { id: 'walkie', name: '📡 무전기', need: { radio: 1, battery: 1 }, once: true, desc: '외계인 접근을 미리 들어요. 야간 습격 피해 절반' },
  { id: 'purifier', name: '💧 정수 필터', need: { battery: 1, rope: 1 }, tool: 'tools', once: true, desc: '벙커 물을 걸러요. 매일 아침 물병 +1' },
  { id: 'lantern', name: '🏮 충전 랜턴', need: { flash: 1, battery: 1 }, once: true, desc: '불을 아껴 써요. 발전기 전력이 30% 느리게 닳아요' },
];
const RADIO = ['…치직… 북쪽 숲에 외계인 둥지가… 치직…', '…생존자 여러분, 7일만 버티면 구조대가… 치직…', '…밤에는 문을 단단히… 치직…', '…오염된 물은 마시지 마세요… 치직…'];

export function createSurvival({ toast, P, bunker, crew, onWin, onBag }) {
  const FRESH = () => ({ day: 1, power: 80, door: 100, stash: [], crafted: {}, over: false, explored: false, garden: 0, drop: 0, radio: { day: 0, tries: 3, f: 50 }, train: { lv: 0, hits: 0 }, arcadeDay: 0, best: 0 });
  const S = FRESH();
  // 보관함(S.stash) + 내 가방(P.bag) 둘 다 셉니다. 쓸 때는 보관함 것부터.
  const cntS = id => S.stash.filter(x => x === id).length, cntB = id => P.bag.filter(x => x === id).length;
  const count = id => cntS(id) + cntB(id);
  const take = (id, n = 1, from) => { for (let k = 0; k < n; k++) { const a = from === 'bag' ? P.bag : from === 'stash' ? S.stash : (S.stash.includes(id) ? S.stash : P.bag), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); } };
  const refresh = () => { bunker.showItems(S.stash); renderBar(); onBag?.(); };
  function renderBar() {
    $('bbDay').textContent = `${S.day}일차`; $('bbGoal').textContent = `/ ${GOAL_DAYS}일`;
    $('bbTrain').textContent = 'Lv.' + S.train.lv;
    $('bbPow').textContent = Math.round(S.power) + '%'; $('bbPow').parentElement.classList.toggle('bad', S.power < 20);
    $('bbDoor').textContent = Math.round(S.door); $('bbDoor').parentElement.classList.toggle('bad', S.door < 30);
    $('bbFood').textContent = [...S.stash, ...P.bag].filter(id => USE[id]?.food).length;
  }
  // ── 공용 모달
  function modal(title, html, bind) { $('bmTitle').textContent = title; $('bmBody').innerHTML = html; $('bm').classList.remove('hide'); bind?.(); }
  const close = () => { game = null; $('bm').classList.add('hide'); };
  $('bmClose').onclick = close;

  // ── 보관함 + 내 가방
  const fxOf = id => { const u = USE[id], w = ITEMS[id].weapon; return w ? `무기 · 데미지 ×${w.mul}` : id === 'map' ? '탐사 지역을 고를 수 있어요' : u ? [u.hp && `HP +${u.hp}`, u.ct && `오염도 ${u.ct}`, u.fuel && `전력 +${u.fuel}%`].filter(Boolean).join(' · ') : '제작 재료'; };
  function rows(list, from) {
    return [...new Set(list)].map(id => {
      const n = list.filter(x => x === id).length, u = USE[id], w = ITEMS[id].weapon;
      const btns = (u ? `<button data-use="${id}" data-from="${from}">${u.verb}</button>` : '') + (w && from === 'bag' ? `<button data-eq="${id}">장착</button>` : '') +
        (from === 'stash' ? `<button data-mv="${id}" data-from="stash">🎒 챙기기</button>` : `<button data-mv="${id}" data-from="bag">📦 보관</button>`);
      return `<div class="brow"><span class="bico">${ITEMS[id].emoji}</span><span class="bname">${ITEMS[id].name} <b>×${n}</b><small>${fxOf(id)}</small></span>${btns}</div>`;
    }).join('');
  }
  function openStash() {
    const wp = P.weapon ? `<div class="brow eq"><span class="bico">${ITEMS[P.weapon].emoji}</span><span class="bname">장착 중: ${ITEMS[P.weapon].name}<small>휘두르기 데미지 ×${ITEMS[P.weapon].weapon.mul}</small></span><button data-uneq="1">해제</button></div>` : '<p class="fnote">🗡 장착한 무기가 없어요. 가방에 무기가 있으면 장착하세요.</p>';
    modal(`📦 보관함 ${S.stash.length}개 · 🎒 가방 ${P.bag.length}/${P.def.inv}`,
      `<h4 class="bh">🗡 무기</h4>${wp}<h4 class="bh">🎒 내 가방 <small>(밤에 문이 뚫려도 가방은 안전해요)</small></h4>${rows(P.bag, 'bag') || '<p class="fnote">가방이 비어 있어요.</p>'}<h4 class="bh">📦 벙커 보관함</h4>${rows(S.stash, 'stash') || '<p class="fnote">보관함이 비어 있어요.</p>'}`,
      () => {
        const q = sel => $('bmBody').querySelectorAll(sel);
        q('[data-use]').forEach(b => b.onclick = () => { useItem(b.dataset.use, b.dataset.from); openStash(); });
        q('[data-mv]').forEach(b => b.onclick = () => {
          const id = b.dataset.mv;
          if (b.dataset.from === 'stash') { if (P.bag.length >= P.def.inv) { toast(`가방이 꽉 찼어요 (${P.def.inv}칸)`); return; } take(id, 1, 'stash'); P.bag.push(id); }
          else { take(id, 1, 'bag'); S.stash.push(id); }
          refresh(); openStash();
        });
        q('[data-eq]').forEach(b => b.onclick = () => { const id = b.dataset.eq; take(id, 1, 'bag'); if (P.weapon) P.bag.push(P.weapon); P.weapon = id; toast(`${ITEMS[id].emoji} ${ITEMS[id].name} 장착!`); refresh(); openStash(); });
        q('[data-uneq]').forEach(b => b.onclick = () => { if (P.bag.length >= P.def.inv) S.stash.push(P.weapon); else P.bag.push(P.weapon); P.weapon = null; refresh(); openStash(); });
      });
  }
  function useItem(id, from) {
    const u = USE[id]; if (!u || !(from === 'bag' ? cntB(id) : from === 'stash' ? cntS(id) : count(id))) return false;
    if (u.fuel) { if (P.where !== 'bunker') { toast('발전기는 벙커 안에 있어요'); return false; } if (S.power >= 100) { toast('전력이 이미 가득해요'); return false; } S.power = Math.min(100, S.power + u.fuel); toast(`⚡ 발전기 전력 ${Math.round(S.power)}%`); }
    else {
      if (u.hp && P.hp >= P.def.hp && !u.ct) { toast('HP가 이미 가득해요'); return false; }
      if (u.hp) P.hp = Math.min(P.def.hp, P.hp + u.hp); if (u.ct) P.ct = Math.max(0, P.ct + u.ct);
      toast(`${ITEMS[id].emoji} ${ITEMS[id].name} 사용! ` + [u.hp && `HP +${u.hp}`, u.ct && `오염도 ${u.ct}`].filter(Boolean).join(' · '));
    }
    take(id, 1, from); refresh(); return true;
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
      <ul class="blist"><li>밤마다 한 사람당 식량 1개를 먹어요 (파티 ${crew()}명). 모자라면 HP가 깎여요.</li><li>밤에 외계인이 문을 공격해요. 문이 부서지면 아이템을 빼앗겨요.</li><li>발전기 전력이 떨어지면 오염도가 올라가요. 물을 마시면 내려가요.</li><li>🌱 텃밭 · 📡 무전 보급 요청 · 🎯 샌드백 훈련 · 🕹 오락기로 하루를 보내 보세요.</li><li>🪜 해치로 올라가면 하루 한 번 바깥을 <b>탐사</b>할 수 있어요. Doge·Snache를 조심하세요!</li></ul>
      <p>🗺 지도: ${count('map') ? '<b>있음</b> — 탐사 지역을 고를 수 있어요 (' + Object.values(ZONES).map(z => z.name).join(' · ') + ')' : '없음 — 무너진 동네만 갈 수 있어요'}</p>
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
        S.door = 30; P.hp = Math.max(1, P.hp - 30); log.push(`💥 문이 뚫렸어요! 보관함 아이템 ${lost}개를 빼앗기고 HP -30 (가방은 무사). 문을 겨우 다시 막았어요`);
      }
    } else log.push('🌙 조용한 밤이었어요');
    // 회복
    if (S.crafted.bedroll) { P.hp = P.def.hp; P.mp = P.def.mana; log.push('🛏 침낭에서 푹 자서 HP·마나가 가득 찼어요'); }
    else { P.hp = Math.min(P.def.hp, P.hp + 30); P.mp = P.def.mana; log.push('💤 HP +30, 마나 회복'); }
    // 아침 일거리
    if (S.garden > 0 && S.garden < 3) { S.garden++; log.push(S.garden >= 3 ? '🌱 텃밭 채소가 다 자랐어요! 수확하세요' : '🌱 텃밭 새싹이 쑥 자랐어요'); }
    if (S.crafted.purifier) { S.stash.push('water'); log.push('💧 정수 필터가 물병 1개를 걸러 냈어요'); }
    if (S.drop) { const got = []; for (let k = 0; k < S.drop; k++) got.push(DROP[Math.floor(Math.random() * DROP.length)]); S.stash.push(...got); S.drop = 0; log.push(`🪂 보급 상자가 해치 위로 떨어졌어요! ${got.map(id => ITEMS[id].emoji).join(' ')} 보관함으로`); }
    S.day++; S.explored = false;
    bunker.setGarden?.(S.garden);
    refresh();
    if (S.day > GOAL_DAYS) { win(); return; }
    modal(`☀ ${S.day}일차 아침`, `<ul class="blist">${log.map(l => `<li>${l}</li>`).join('')}</ul>`);
    bunker.flash?.();
  }
  // ── 🌱 텃밭
  function openGarden() {
    const st = ['🟫 빈 텃밭', '🌱 새싹 (1/3)', '🌿 자라는 중 (2/3)', '🥬 수확할 때!'][S.garden];
    const body = S.garden === 0 ? `<p>물병 1개로 씨앗을 심으면 밤마다 자라서 <b>3일째 아침</b>에 채소 2개를 거둘 수 있어요.</p><button id="bmG" class="primary" ${count('water') ? '' : 'disabled'}>💧 물 주고 심기 (물 ${count('water')}개)</button>`
      : S.garden < 3 ? `<p>잘 자라고 있어요. 자고 일어나면 더 자라요.</p>` : `<p>채소가 탐스럽게 열렸어요!</p><button id="bmG" class="primary">🥬 수확하기 (+2)</button>`;
    modal('🌱 벙커 텃밭', `<p><b>${st}</b></p>${body}<p class="fnote">🥬 텃밭 채소: HP +25, 밤 식량으로도 먹어요.</p>`, () => { const b = $('bmG'); if (b) b.onclick = () => {
      if (S.garden === 0) { take('water'); S.garden = 1; toast('🌱 씨앗을 심었어요!'); } else { S.stash.push('veg', 'veg'); S.garden = 0; toast('🥬 채소 2개 수확! 보관함에 넣었어요'); }
      bunker.setGarden?.(S.garden); refresh(); openGarden(); }; });
  }
  // ── 📡 무전 송신기: 주파수를 맞히면 다음 날 아침 보급 상자
  const DROP = ['can', 'water', 'bread', 'battery', 'medkit', 'gas', 'plank', 'rope'];
  function openRadio() {
    const R = S.radio; if (R.day !== S.day) Object.assign(R, { day: S.day, tries: 3, f: 8 + Math.floor(Math.random() * 85), hint: '', done: false });
    if (S.drop) { modal('📡 무전 송신기', '<p>✅ 보급 요청 완료! <b>내일 아침</b> 보급 상자가 떨어져요.</p>'); return; }
    if (R.tries <= 0) { modal('📡 무전 송신기', '<p>오늘은 배터리가 다 됐어요… 치직. 내일 다시 시도하세요.</p>'); return; }
    modal('📡 무전 송신기', `<p>구조 본부 주파수를 찾아 <b>보급 상자</b>를 요청하세요! 남은 시도 <b>${R.tries}</b>번</p>
      <div class="freq"><input id="fq" type="range" min="0" max="100" value="50"><b id="fqV">50.0 MHz</b></div>
      <p id="fqH" class="fnote">${R.hint || '다이얼을 돌려 주파수를 맞추고 송신하세요. 오차 ±5 안이면 성공!'}</p>
      <button id="fqGo" class="primary">📡 송신!</button>`, () => {
      $('fq').oninput = () => $('fqV').textContent = (+$('fq').value).toFixed(1) + ' MHz';
      $('fqGo').onclick = () => {
        const d = +$('fq').value - R.f; R.tries--;
        if (Math.abs(d) <= 5) { S.drop = S.crafted.walkie ? 4 : 3; toast('📡 "…여기는 구조 본부! 내일 아침 보급품을 떨어뜨리겠다!"'); openRadio(); return; }
        R.hint = `${Math.abs(d) <= 15 ? '🔥 아주 가까워요!' : Math.abs(d) <= 30 ? '📶 신호가 잡혀요' : '…치지직… 멀어요'} 주파수를 더 <b>${d < 0 ? '높게 ▲' : '낮게 ▼'}</b> 맞춰 보세요.`;
        openRadio();
      };
    });
  }
  // ── 🎯 샌드백 훈련: 맞힐수록 바깥에서 데미지가 세져요 (최대 Lv.5)
  function trainHit() {
    const T = S.train; if (T.lv >= 5) { toast('💪 이미 최고 레벨이에요! (데미지 +50%)'); return; }
    T.hits++; const need = 5 + T.lv * 3;
    if (T.hits >= need) { T.hits = 0; T.lv++; toast(`💪 훈련 레벨 업! Lv.${T.lv} — 바깥 공격 데미지 +${T.lv * 10}%`); } else toast(`🎯 퍽! 훈련 ${T.hits}/${need}`);
    renderBar();
  }
  // ── 🕹 건우 오락기: 20초 외계인 잡기
  let game = null;
  function openArcade() {
    modal('🕹 건우 오락기 — 외계인 잡기', `<p>튀어나오는 <b>👽 🐶 🐍</b>를 눌러 잡으세요! <b>🗑 건우통</b>은 누르면 안 돼요 (−2). 10점 이상이면 하루 한 번 상품!</p>
      <div class="whack-top"><span>⏱ <b id="wT">20</b></span><span>점수 <b id="wS">0</b></span><span>최고 <b>${S.best}</b></span></div>
      <button id="wGo" class="primary">▶ 시작</button>
      <div class="whack" id="wG">${Array.from({ length: 9 }, (_, i) => `<button data-c="${i}"></button>`).join('')}</div>`, () => {
      const cells = [...$('wG').children];
      cells.forEach(c => c.onpointerdown = e => { e.preventDefault(); if (!game || !c.dataset.k) return; const bad = c.dataset.k === '🗑'; game.score += bad ? -2 : 1; c.dataset.k = ''; c.textContent = bad ? '💢' : '💥'; c.className = bad ? 'bad' : 'hit'; $('wS').textContent = game.score; });
      $('wGo').onclick = () => {
        if (game) return; $('wGo').disabled = true; game = { score: 0, left: 20 };
        const tick = setInterval(() => { if (!game) return clearInterval(tick); game.left--; $('wT') && ($('wT').textContent = game.left); if (game.left <= 0) end(); }, 1000);
        const pop = () => { if (!game || !$('wG')) return; const c = cells[Math.floor(Math.random() * 9)]; if (c.dataset.k) return; const k = Math.random() < 0.18 ? '🗑' : ['👽', '🐶', '🐍'][Math.floor(Math.random() * 3)]; c.dataset.k = k; c.textContent = k; c.className = 'up'; setTimeout(() => { if (c.dataset.k === k) { c.dataset.k = ''; c.textContent = ''; c.className = ''; } }, Math.max(520, 1100 - (20 - game.left) * 25)); };
        const spawn = setInterval(() => { if (!game) return clearInterval(spawn); pop(); if (game.left < 12) pop(); }, 560);
        const end = () => {
          const sc = game.score; game = null; clearInterval(tick); clearInterval(spawn); S.best = Math.max(S.best, sc);
          let msg = `<p>🏁 점수 <b>${sc}</b>점!</p>`;
          if (sc >= 10 && S.arcadeDay !== S.day) { S.arcadeDay = S.day; const id = DROP[Math.floor(Math.random() * DROP.length)]; S.stash.push(id); refresh(); msg += `<p>🎁 상품: <b>${ITEMS[id].emoji} ${ITEMS[id].name}</b> — 보관함에 넣었어요!</p>`; }
          else if (sc >= 10) msg += '<p class="fnote">오늘 상품은 이미 받았어요. 내일 또 도전!</p>';
          else msg += '<p class="fnote">10점 이상이면 상품을 받아요.</p>';
          P.ct = Math.max(0, P.ct - 5);
          modal('🕹 게임 끝!', msg + '<p class="fnote">😊 기분 전환 — 오염도 −5</p><button id="wAgain" class="primary">다시 하기</button>', () => $('wAgain').onclick = openArcade);
        };
      };
    });
  }
  function win() { S.over = true; modal('🚁 구조 신호!', `<p><b>${GOAL_DAYS}일</b>을 버텨 냈어요! 무전기에서 구조대 목소리가 들려요.</p><button id="bmWin" class="primary">로비로 돌아가기</button>`, () => $('bmWin').onclick = () => { close(); onWin?.(); }); }

  return {
    S, openStash, openGenerator, openCraft, openMap, sleep, close, openGarden, openRadio, openArcade, trainHit,
    get dmgMul() { return 1 + S.train.lv * 0.1; },
    start(stash) { Object.assign(S, FRESH(), { stash: [...stash] }); bunker.setGarden?.(0); refresh(); },
    modal, refresh,
    addLoot(ids) { S.stash.push(...ids); refresh(); },
    useItem, count,
    // 해치: 하루 한 번 바깥 탐사
    hatch(onGo) {
      if (S.explored) { modal('🪜 해치', '<p>오늘은 이미 밖에 다녀왔어요.</p><p class="fnote">밤에 자고 나면 내일 다시 나갈 수 있어요.</p>'); return; }
      const map = count('map') > 0;
      const zb = Object.entries(ZONES).map(([k, z]) => { const ok = map || k === 'town'; return `<div class="brow zone"><span class="bname">${z.name}<small>${z.desc}</small></span><button data-zone="${k}" class="${ok ? 'primary' : ''}" ${ok ? '' : 'disabled'}>${ok ? '출발' : '🔒 지도 필요'}</button></div>`; }).join('');
      modal('🪜 바깥 탐사', `<p>어디로 가 볼까요? ${map ? '🗺 지도가 있어서 지역을 고를 수 있어요!' : '<small class="fnote">지도가 있으면 다른 지역도 갈 수 있어요.</small>'}</p>${zb}
        <ul class="blist"><li>시간 제한은 없어요. 해치로 돌아와 <kbd>E</kbd>를 누르면 벙커로 들어가요 — 챙긴 건 가방에 그대로!</li><li>☣ 밖은 오염돼 있어 오염도가 천천히 올라요. 가방의 물·음식은 숫자키 <kbd>1</kbd>~<kbd>9</kbd>로 바로 써요.</li><li>🐶 Doge · 🐍 Snache 가 쫓아와요. <b>좌클릭</b>으로 휘둘러요 (마나 10, 무기를 들면 더 세게).</li><li>💀 쓰러지면 가방에 든 것을 잃어요.</li></ul>`,
        () => $('bmBody').querySelectorAll('[data-zone]').forEach(b => b.onclick = () => { S.explored = true; close(); onGo(b.dataset.zone); }));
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
