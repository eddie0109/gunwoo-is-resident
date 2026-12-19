// GUNWOO IS RESIDENT 3D — 캐릭터 데이터 (기획서 v1.0 5.1 확정 수치)
// speed: 이동속도 m/s (준치 빠름 / 건우통 느림 / 에너지원·도라지 과자맨 보통 — 실제 m/s 값은 ⚙️ 구현 기본값)
// manaRegen: 시간 자동 회복 초당 (⚙️ 기본값 2, 에너지원만 4 — 에너지원 고유 특성 ✅)
export const CHARS = [
  {
    id: 'junchi', name: '준치', en: 'JUNCHI',
    hp: 100, mana: 100, speedLabel: '빠름', speed: 5.2, inv: 6, dmg: 2.0, manaRegen: 2,
    color: '#8fb3d1', role: '유리대포 딜러',
    trait: '화력 최고 · 체력 최저. 한 대 때리고 빠지는 치고 빠지기형.',
  },
  {
    id: 'gtong', name: '건우통', en: 'GUNWOO-TONG',
    hp: 250, mana: 100, speedLabel: '느림', speed: 3.0, inv: 10, dmg: 0.75, manaRegen: 2,
    color: '#c5d3de', role: '탱커 겸 짐꾼',
    trait: '체력·인벤토리 최고 · 화력 최저. 오래 버티고 아이템을 10개까지 날라요.',
  },
  {
    id: 'energy', name: '에너지원', en: 'ENERGY-ONE',
    hp: 120, mana: 100, speedLabel: '보통', speed: 4.0, inv: 5, dmg: 1.5, manaRegen: 4,
    color: '#46a8ff', role: '마나 연타형',
    trait: '인벤토리 최소(5칸) · 시간 자동 마나 회복이 가장 빨라 계속 때릴 수 있어요.',
  },
  {
    id: 'dorag', name: '도라지 과자맨', en: 'DORAJI COOKIE',
    hp: 150, mana: 100, speedLabel: '보통', speed: 4.0, inv: 6, dmg: 1.75, manaRegen: 2,
    color: '#e0562a', role: '균형형 딜러',
    trait: '화력 2위 · 체력 2위. 어느 상황에서나 무난한 처음 잡기 좋은 캐릭터.',
  },
];
export const charById = id => CHARS.find(c => c.id === id) || CHARS[3];
