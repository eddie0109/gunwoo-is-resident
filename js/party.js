// GUNWOO IS RESIDENT 3D — 로비 파티 시스템 (서버 없이 이 브라우저 안에서만 흉내 내는 버전)
// 파티 만들기 · 코드로 참가 · 공개 파티 찾기 · 준비/출발 · 강퇴 · 채팅.
// 다른 플레이어는 연습용 봇이에요. 서버를 붙이면 이 모듈의 상태를 웹소켓 메시지로 바꾸면 됩니다.
import { CHARS, charById } from './data.js';

const $ = id => document.getElementById(id);
const BOT_NAMES = ['민준', '서연', '하준', '지우', '도윤', '하은', '건우팬', '준치러버', '통통이', '과자왕', '에너지충전', '광장지기'];
const BOT_LINES = ['ㅎㅇ', '준비 ㄱㄱ', '오늘은 끝까지 살아남자', '마나 아껴 써요', '분수 예쁘다', '동전 던져 봤어?', '지도 먼저 찾자', '나 탱커할게', '오염도 조심!', 'ㅋㅋㅋ', '벚꽃 핀 거 봐'];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const code6 = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createParty({ me, onChange, toast, onDepart }) {
  // me: () => ({ nick, charId })
  let party = null, timers = [], countdown = null, finderList = [];
  const later = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearAll = () => { timers.forEach(clearTimeout); timers = []; stopCountdown(); };
  const usedNames = () => new Set(party ? party.members.map(m => m.nick) : []);
  function makeBot(extra = {}) {
    const used = usedNames(); used.add(me().nick);
    const nick = rnd(BOT_NAMES.filter(n => !used.has(n)).concat(['주민' + Math.floor(Math.random() * 900 + 100)]));
    return { id: 'b' + Math.random().toString(36).slice(2, 8), nick, charId: rnd(CHARS).id, ready: false, bot: true, ...extra };
  }
  const meMember = () => party && party.members.find(m => m.me);
  const leader = () => party && party.members.find(m => m.id === party.leaderId);
  const amLeader = () => party && party.leaderId === 'me';

  // ── 채팅 / 시스템 메시지
  const log = [];
  function say(from, text, sys) {
    log.push({ from, text, sys }); if (log.length > 40) log.shift();
    const box = $('chatLog'); if (!box) return;
    box.innerHTML = log.map(l => l.sys ? `<div class="sys">${esc(l.text)}</div>` : `<div><b>${esc(l.from)}</b> ${esc(l.text)}</div>`).join('');
    box.scrollTop = box.scrollHeight;
  }
  function botChatter() {
    if (!party) return;
    const bots = party.members.filter(m => m.bot);
    if (bots.length && Math.random() < 0.6) say(rnd(bots).nick, rnd(BOT_LINES));
    later(9000 + Math.random() * 12000, botChatter);
  }
  function botsGetReady() {
    if (!party) return;
    party.members.filter(m => m.bot && !m.ready).forEach(m => later(1200 + Math.random() * 4000, () => {
      if (!party || !party.members.includes(m)) return;
      m.ready = true; say('', `${m.nick}님이 준비를 마쳤어요`, true); changed(); maybeLeaderBotDeparts();
    }));
  }
  function maybeLeaderBotDeparts() { // 방장이 봇이면 모두 준비됐을 때 알아서 출발
    if (!party || amLeader() || !allReady()) return;
    later(900, () => { if (party && !amLeader() && allReady()) startCountdown(); });
  }
  const allReady = () => party && party.members.length > 0 && party.members.every(m => m.ready || (m.id === party.leaderId && m.me));
  function changed() { if (party) { const mm = meMember(); const c = me(); mm.nick = c.nick; mm.charId = c.charId; } render(); onChange(party); }

  // ── 동작
  function create() {
    clearAll();
    party = { code: code6(), leaderId: 'me', open: true, members: [{ id: 'me', me: true, ...me(), ready: false }] };
    log.length = 0; say('', `파티를 만들었어요. 초대 코드: ${party.code}`, true);
    changed(); later(10000, botChatter);
  }
  function joinParty(p) { // p: {code, leaderBot, others}
    clearAll();
    const lead = p.leader || makeBot();
    party = { code: p.code, leaderId: lead.id, open: true, members: [] };
    party.members.push(lead);
    for (let i = 0; i < (p.others ?? 1); i++) party.members.push(makeBot());
    party.members.push({ id: 'me', me: true, ...me(), ready: false });
    log.length = 0; say('', `${lead.nick}님의 파티(${party.code})에 들어왔어요`, true);
    later(800, () => party && say(lead.nick, '어서와요!'));
    party.members.filter(m => m.bot && m !== lead).forEach(m => { m.ready = Math.random() < 0.5; });
    changed(); botsGetReady(); later(7000, botChatter);
  }
  function joinByCode(code) {
    code = (code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) { toast('초대 코드는 영문·숫자 6자리예요'); return false; }
    if (party && party.code === code) { toast('이미 이 파티에 있어요'); return false; }
    joinParty({ code, others: Math.floor(Math.random() * 2) }); // 서버가 없어서 연습용 봇 파티로 들어가요
    toast('서버 연결 전이라 연습용 파티로 들어갔어요');
    return true;
  }
  function leave() {
    if (!party) return;
    clearAll(); party = null; log.length = 0; say('', '파티를 나왔어요. 지금은 혼자예요.', true);
    render(); onChange(null);
  }
  function addBot() {
    if (!party || !amLeader()) return;
    if (party.members.length >= 4) { toast('파티는 최대 4명이에요'); return; }
    const b = makeBot(); party.members.push(b);
    say('', `${b.nick}님이 파티에 들어왔어요`, true); later(700, () => party && party.members.includes(b) && say(b.nick, rnd(['ㅎㅇㅎㅇ', '안녕하세요!', '잘 부탁해요'])));
    stopCountdown(); changed(); botsGetReady();
  }
  function kick(id) {
    if (!party || !amLeader() || id === 'me') return;
    const m = party.members.find(x => x.id === id); if (!m) return;
    party.members = party.members.filter(x => x !== m); say('', `${m.nick}님을 내보냈어요`, true);
    stopCountdown(); changed();
  }
  function toggleReady() {
    if (!party) { toast('먼저 파티를 만들거나 참가하세요'); return; }
    const mm = meMember(); mm.ready = !mm.ready;
    if (!mm.ready) stopCountdown();
    say('', mm.ready ? '준비 완료!' : '준비를 취소했어요', true); changed(); maybeLeaderBotDeparts();
  }
  function depart() {
    if (!party) { onDepart?.(); return; } // 혼자 바로 시작
    if (!amLeader()) { toast('시작은 방장만 할 수 있어요'); return; }
    if (!allReady()) { const w = party.members.filter(m => !m.me && !m.ready).map(m => m.nick); toast(`아직 준비 안 된 사람: ${w.join(', ')}`); return; }
    if (countdown) { stopCountdown(); say('', '시작을 취소했어요', true); render(); return; }
    startCountdown();
  }
  function startCountdown() {
    let n = 5; say('', `${n}초 뒤 출발해요…`, true);
    countdown = setInterval(() => {
      n--; if (!party) return stopCountdown();
      if (n > 0) { say('', `${n}…`, true); render(); return; }
      stopCountdown(); say('', '🚀 출발! 모두 우리 집으로', true);
      party.members.forEach(m => { if (!m.me) m.ready = false; }); meMember().ready = false;
      changed(); onDepart?.(); botsGetReady();
    }, 1000);
    render();
  }
  function stopCountdown() { if (countdown) { clearInterval(countdown); countdown = null; } }
  function toggleOpen() { if (party && amLeader()) { party.open = !party.open; say('', party.open ? '파티를 공개로 바꿨어요' : '파티를 비공개로 바꿨어요(코드로만 참가)', true); changed(); } }
  function chat(text) {
    text = text.trim().slice(0, 80); if (!text) return;
    say(me().nick, text);
    if (party && party.members.some(m => m.bot) && Math.random() < 0.5) later(1200 + Math.random() * 2000, () => { const b = party && rnd(party.members.filter(m => m.bot)); if (b) say(b.nick, rnd(BOT_LINES)); });
  }

  // ── 공개 파티 찾기 (연습용 목록)
  function refreshFinder() {
    finderList = Array.from({ length: 4 + Math.floor(Math.random() * 3) }, () => {
      const lead = makeBot(); const others = Math.floor(Math.random() * 3);
      return { code: code6(), leader: lead, others, count: 1 + others };
    });
    renderFinder();
  }
  function renderFinder() {
    $('finderList').innerHTML = finderList.map((p, i) => {
      const full = p.count >= 4, c = charById(p.leader.charId);
      return `<div class="fitem"><span class="dot" style="background:${c.color}"></span><span><b>${esc(p.leader.nick)}의 파티</b><small>방장 ${c.name} · ${p.code}</small></span><span class="cnt">${p.count}/4</span><button data-i="${i}" ${full ? 'disabled' : ''}>${full ? '가득 참' : '참가'}</button></div>`;
    }).join('');
    $('finderList').querySelectorAll('button[data-i]').forEach(b => b.onclick = () => {
      const p = finderList[+b.dataset.i]; $('finder').classList.add('hide'); joinParty(p);
    });
  }

  // ── 패널 그리기
  function slotHtml(m) {
    const c = charById(m.charId), isLead = party && m.id === party.leaderId;
    const st = m.me && isLead ? '<span class="st ready">방장</span>' : `<span class="st ${m.ready ? 'ready' : ''}">${m.ready ? '준비 완료' : '대기 중'}</span>`;
    const kickBtn = amLeader() && !m.me ? `<button class="x" data-kick="${m.id}" title="내보내기">✕</button>` : '';
    return `<div class="slot ${m.me ? 'me' : 'filled'}"><span class="dot" style="background:${c.color}"></span><span class="nm">${isLead ? '👑 ' : ''}${esc(m.nick)}${m.me ? ' <small>(나)</small>' : ''}<br><small>${c.name}${m.bot ? ' · 봇' : ''}</small></span>${st}${kickBtn}</div>`;
  }
  function render() {
    const el = $('team'); if (!el) return;
    if (!party) {
      const c = me(), ch = charById(c.charId);
      el.innerHTML = `<b class="h">PARTY</b>
        <div class="slot me"><span class="dot" style="background:${ch.color}"></span><span class="nm">${esc(c.nick)} <small>(나)</small><br><small>${ch.name}</small></span><span class="st">솔로</span></div>
        <div class="pcol"><button id="pSolo" class="primary">▶ 혼자 시작하기</button><button id="pCreate">＋ 파티 만들기</button><button id="pFind">🔍 공개 파티 찾기</button>
        <div class="joinrow"><input id="pCode" maxlength="6" placeholder="초대 코드 6자리" autocomplete="off"><button id="pJoin">참가</button></div>
        <button id="pChar">캐릭터 변경</button></div>
        <div class="note">최대 4명. 서버 연결 전이라 다른 사람은 연습용 봇으로 들어와요.</div>`;
      $('pCreate').onclick = create; $('pSolo').onclick = depart;
      $('pFind').onclick = () => { $('finder').classList.remove('hide'); refreshFinder(); };
      $('pJoin').onclick = () => { if (joinByCode($('pCode').value)) $('pCode').value = ''; };
      $('pCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('pJoin').click(); });
    } else {
      const lead = amLeader(), n = party.members.length, mm = meMember();
      const empties = Array.from({ length: 4 - n }, () => lead ? `<button class="slot empty add" data-add>＋ 봇 초대 <small>(연습)</small></button>` : `<div class="slot empty"><span class="dot"></span><span>빈 자리</span><span class="st">초대 대기</span></div>`).join('');
      el.innerHTML = `<b class="h">PARTY ${n} / 4</b>
        <div class="code">초대 코드 <b id="pCodeShow">${party.code}</b><button id="pCopy" title="코드 복사">복사</button>${lead ? `<button id="pOpen">${party.open ? '공개' : '비공개'}</button>` : `<span class="tag2">${party.open ? '공개' : '비공개'}</span>`}</div>
        ${party.members.map(slotHtml).join('')}${empties}
        <div class="row">${lead ? `<button id="pGo" class="primary ${allReady() ? '' : 'dim'}">${countdown ? '시작 취소' : '시작하기'}</button>` : `<button id="pReady" class="${mm.ready ? '' : 'primary'}">${mm.ready ? '준비 취소' : '준비 완료'}</button>`}<button id="pChar">캐릭터</button><button id="pLeave">나가기</button></div>
        <div class="note">${lead ? '모두 준비하면 시작할 수 있어요.' : '방장이 시작하면 함께 가요.'} 북쪽 게이트에서 <kbd>E</kbd>로도 시작해요.</div>`;
      $('pCopy').onclick = () => { navigator.clipboard?.writeText(party.code).then(() => toast('초대 코드를 복사했어요: ' + party.code), () => toast('코드: ' + party.code)); };
      if (lead) { $('pGo').onclick = depart; $('pOpen').onclick = toggleOpen; } else $('pReady').onclick = toggleReady;
      $('pLeave').onclick = leave;
      el.querySelectorAll('[data-add]').forEach(b => b.onclick = addBot);
      el.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => kick(b.dataset.kick));
    }
    $('pChar').onclick = () => onChange(party, 'char');
  }
  $('finderClose').onclick = () => $('finder').classList.add('hide');
  $('finderRefresh').onclick = refreshFinder;
  $('chatIn').addEventListener('keydown', e => {
    if (e.key === 'Enter') { chat(e.target.value); e.target.value = ''; e.target.blur(); }
    if (e.key === 'Escape') e.target.blur();
    e.stopPropagation();
  });

  return {
    get state() { return party; }, render, refresh: changed, create, leave, depart, toggleReady, joinByCode, addBot, kick, chat,
    amLeader, say, openFinder() { $('finder').classList.remove('hide'); refreshFinder(); }, reset() { clearAll(); party = null; log.length = 0; },
  };
}
