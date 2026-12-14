// Pasukan Senja — classes, terrain and campaign maps.
'use strict';
var CLASSES = {
  knight: { name: 'Kesatria', hp: 34, atk: 11, def: 6, mov: 4, rng: [1, 1], hit: 90, crit: 10,
    cloak: '#1f6fd6', armor: '#c8d2dc', trim: '#f2c14e', skin: '#e8b48c', weapon: 'sword', desc: 'Perisai baja, garis depan.' },
  archer: { name: 'Pemanah', hp: 24, atk: 10, def: 3, mov: 5, rng: [2, 3], hit: 85, crit: 20,
    cloak: '#1f9d4d', armor: '#8a6b45', trim: '#d9e6a3', skin: '#d99e6f', weapon: 'bow', desc: 'Panah jauh, kritikal tinggi.' },
  mage: { name: 'Penyihir', hp: 22, atk: 13, def: 2, mov: 4, rng: [1, 2], hit: 80, crit: 15,
    cloak: '#8b2fc9', armor: '#4a2d73', trim: '#ffb347', skin: '#f0c8a0', weapon: 'staff', desc: 'Api senja, abaikan separuh pertahanan.' },
  healer: { name: 'Tabib', hp: 24, atk: 6, def: 3, mov: 5, rng: [1, 2], hit: 95, crit: 0, heal: 14,
    cloak: '#fff3d6', armor: '#cbb98a', trim: '#e4572e', skin: '#e8b48c', weapon: 'rod', desc: 'Menyembuhkan kawan di dekatnya.' },
  lancer: { name: 'Penombak', hp: 30, atk: 12, def: 4, mov: 6, rng: [1, 1], hit: 88, crit: 12,
    cloak: '#d92b1f', armor: '#b9c4cc', trim: '#ffe9b0', skin: '#c98a5a', weapon: 'lance', desc: 'Cepat, tombak menembus zirah.' },
  brute: { name: 'Raksasa', hp: 40, atk: 13, def: 5, mov: 3, rng: [1, 1], hit: 75, crit: 5,
    cloak: '#6b3a26', armor: '#6e6259', trim: '#c0392b', skin: '#9a7a5c', weapon: 'club', desc: 'Musuh besar, pukulan berat.' },
  goblin: { name: 'Pemburu Bayang', hp: 22, atk: 9, def: 2, mov: 6, rng: [2, 2], hit: 82, crit: 18,
    cloak: '#4d7c0f', armor: '#5c4a33', trim: '#b8d94e', skin: '#8fae6b', weapon: 'bow', desc: 'Cepat dan licik.' },
  darkmage: { name: 'Penyihir Gelap', hp: 24, atk: 12, def: 2, mov: 4, rng: [1, 2], hit: 82, crit: 12,
    cloak: '#3b1470', armor: '#453a52', trim: '#9b59d0', skin: '#cdb4d6', weapon: 'staff', desc: 'Sihir ungu dari reruntuhan.' },
  wolf: { name: 'Serigala Bara', hp: 26, atk: 11, def: 3, mov: 7, rng: [1, 1], hit: 92, crit: 15,
    cloak: '#7a4a21', armor: '#7a6248', trim: '#ff8c42', skin: '#8a6b4a', weapon: 'fang', desc: 'Menerkam dari jauh.' },
  warlord: { name: 'Panglima Bara', hp: 48, atk: 15, def: 7, mov: 4, rng: [1, 1], hit: 88, crit: 15,
    cloak: '#8f1414', armor: '#3d3d46', trim: '#ffcf5c', skin: '#d99e6f', weapon: 'axe', desc: 'Pemimpin pasukan bara.' }
};
// terrain: . grass  F forest  H hill  R river  S stone/ruin  B bridge  V village
var TERRAIN = {
  '.': { name: 'Padang', def: 0, cost: 1 },
  'F': { name: 'Hutan', def: 2, cost: 2, avoid: 15 },
  'H': { name: 'Bukit', def: 1, cost: 2, rangeBonus: 1 },
  'R': { name: 'Sungai', def: 0, cost: 99 },
  'B': { name: 'Jembatan', def: 0, cost: 1 },
  'S': { name: 'Reruntuhan', def: 3, cost: 1, avoid: 10 },
  'V': { name: 'Desa', def: 2, cost: 1, healTile: 4 }
};
var MAPS = [
  { name: 'Bab 1 — Padang Senja', objective: 'Kalahkan semua musuh!',
    grid: [
      '..........',
      '.FF....FF.',
      '.FF..HH...',
      '....HH..S.',
      '..F....SS.',
      '..F..FF...',
      '.....FF.V.',
      '..........'
    ],
    heroes: [['knight', 1, 6], ['archer', 0, 5], ['mage', 1, 7], ['healer', 0, 7], ['lancer', 2, 6]],
    braziers: [[5, 4], [2, 2]],
    foes: [['brute', 8, 1], ['goblin', 9, 3], ['wolf', 7, 5], ['darkmage', 8, 6], ['goblin', 6, 0], ['brute', 9, 6]] },
  { name: 'Bab 2 — Sungai Bara', objective: 'Seberangi sungai, kalahkan semua musuh!',
    grid: [
      '....RR....',
      '.FF.RR.FF.',
      '....RR....',
      '.H..BB..H.',
      '.H..RR..S.',
      '....RR.SS.',
      '.FF.RR....',
      '....RR.V..'
    ],
    heroes: [['knight', 1, 6], ['archer', 0, 4], ['mage', 1, 7], ['healer', 0, 7], ['lancer', 2, 5]],
    braziers: [[4, 4], [7, 5]],
    foes: [['brute', 7, 2], ['goblin', 9, 1], ['darkmage', 8, 4], ['wolf', 6, 6], ['wolf', 9, 6], ['brute', 8, 7], ['goblin', 7, 0]] },
  { name: 'Bab 3 — Benteng Terakhir', objective: 'Kalahkan Panglima Bara!',
    grid: [
      '..SS..SS..',
      '.S......S.',
      '..FFHHFF..',
      '...HHHH...',
      '.F......F.',
      '.F..SS..F.',
      '....SS....',
      '..........'
    ],
    heroes: [['knight', 3, 7], ['archer', 1, 6], ['mage', 6, 7], ['healer', 5, 7], ['lancer', 8, 6]],
    braziers: [[4, 5], [5, 3]],
    foes: [['warlord', 4, 1], ['brute', 3, 2], ['brute', 6, 2], ['darkmage', 2, 1], ['darkmage', 7, 1],
           ['goblin', 1, 3], ['goblin', 8, 3], ['wolf', 0, 5], ['wolf', 9, 5]] }
];
