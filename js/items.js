// GUNWOO IS RESIDENT 3D — 생존 아이템 (집 안에서 챙겨 벙커에 던져 넣는 것들)
import * as THREE from 'three';
import { cube } from './voxel.js';

export const ITEMS = {
  can:     { name: '통조림',   emoji: '🥫', build: g => { cube(g, -1, 0, -1, 2, 3, 2, '#c0392b'); cube(g, -1.1, 1, -1.1, 2.2, 1, 2.2, '#f1c40f'); cube(g, -1, 3, -1, 2, 0.3, 2, '#bdc3c7'); } },
  water:   { name: '물병',     emoji: '💧', build: g => { cube(g, -1, 0, -1, 2, 4, 2, '#8fd8ff'); cube(g, -0.6, 4, -0.6, 1.2, 1, 1.2, '#2e86de'); } },
  medkit:  { name: '구급상자', emoji: '🩹', build: g => { cube(g, -2, 0, -1.5, 4, 3, 3, '#ffffff'); cube(g, -0.4, 0.6, 1.5, 0.8, 1.8, 0.2, '#e74c3c'); cube(g, -0.9, 1.1, 1.5, 1.8, 0.8, 0.2, '#e74c3c'); } },
  flash:   { name: '손전등',   emoji: '🔦', build: g => { cube(g, -0.7, 0, -2, 1.4, 1.4, 4, '#f1c40f'); cube(g, -0.9, -0.2, 2, 1.8, 1.8, 0.6, '#2c3e50'); cube(g, -0.6, 0.1, 2.6, 1.2, 1.2, 0.2, '#fff6c0', '#ffe680'); } },
  battery: { name: '배터리',   emoji: '🔋', build: g => { cube(g, -0.7, 0, -0.7, 1.4, 3, 1.4, '#2ecc71'); cube(g, -0.7, 2.2, -0.7, 1.4, 0.8, 1.4, '#1b2430'); cube(g, -0.3, 3, -0.3, 0.6, 0.4, 0.6, '#bdc3c7'); } },
  plank:   { name: '나무판자', emoji: '🪵', build: g => { cube(g, -4, 0, -1, 8, 0.8, 2, '#b07a48'); cube(g, -3, 0.8, -0.2, 0.4, 0.1, 0.4, '#555'); } },
  tools:   { name: '공구상자', emoji: '🧰', build: g => { cube(g, -2.5, 0, -1.5, 5, 2.6, 3, '#e74c3c'); cube(g, -1.2, 2.6, -0.3, 2.4, 0.8, 0.6, '#2c3e50'); } },
  radio:   { name: '라디오',   emoji: '📻', build: g => { cube(g, -2, 0, -1, 4, 2.8, 2, '#7f8c8d'); cube(g, -1.6, 0.5, 1, 1.6, 1.6, 0.2, '#2c3e50'); cube(g, 1.6, 2.8, -0.2, 0.3, 3, 0.3, '#bdc3c7'); } },
  blanket: { name: '담요',     emoji: '🧣', build: g => { cube(g, -2.5, 0, -2, 5, 1.4, 4, '#9b59b6'); cube(g, -2.5, 1.4, -2, 5, 0.3, 1, '#c39bd3'); } },
  gas:     { name: '가스통',   emoji: '🛢️', build: g => { cube(g, -1.4, 0, -1.4, 2.8, 4, 2.8, '#e67e22'); cube(g, -0.5, 4, -0.5, 1, 0.8, 1, '#7f8c8d'); } },
  bread:   { name: '빵',       emoji: '🍞', build: g => { cube(g, -1.8, 0, -1, 3.6, 1.6, 2, '#e0a050'); cube(g, -1.6, 1.6, -0.8, 3.2, 0.4, 1.6, '#c57d2c'); } },
  ration:  { name: '비상식량', emoji: '🍲', build: g => { cube(g, -2, 0, -1.5, 4, 2.4, 3, '#3e5a3a'); cube(g, -2.1, 0.8, -1.6, 4.2, 0.8, 3.2, '#e8c12a'); } },
  rope:    { name: '밧줄',     emoji: '🪢', build: g => { for (let i = 0; i < 4; i++) cube(g, -1.6 + (i % 2) * 0.2, i * 0.5, -1.6, 3.2, 0.5, 3.2, i % 2 ? '#c8a46a' : '#b08a52'); } },
};
export const ITEM_IDS = Object.keys(ITEMS).filter(id => id !== 'ration'); // 비상식량은 벙커에서 제작
// 벙커에서 쓰는 효과: hp 회복, ct 오염도 변화, fuel 발전기 연료(%), food 밤마다 먹는 식량
export const USE = {
  can: { verb: '먹기', hp: 30, food: true }, bread: { verb: '먹기', hp: 20, food: true }, ration: { verb: '먹기', hp: 80, food: true },
  water: { verb: '마시기', ct: -30, hp: 5 }, medkit: { verb: '치료하기', hp: 60, ct: -15 },
  gas: { verb: '발전기에 넣기', fuel: 60 }, battery: { verb: '발전기에 넣기', fuel: 25 },
};
export function makeItem(id) {
  const g = new THREE.Group(); ITEMS[id].build(g); g.userData.itemId = id;
  g.scale.setScalar(1.25); return g;
}
