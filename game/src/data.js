// Rimba Raksasa — data: classes, maps, palette
"use strict";
const TW = 132, TH = 66, OX = 640, OY = 122, GW = 10, GH = 7;
// terrain: . grass  f jungle  r ruin  h hill  w river  b bridge  v shrine  s stone
const TERRAIN = {
  ".": { name: "Padang", def: 0, avo: 0, cost: 1, elev: 0 },
  f: { name: "Rimba", def: 2, avo: 20, cost: 2, elev: 12 },
  r: { name: "Reruntuhan", def: 3, avo: 15, cost: 2, elev: 20 },
  h: { name: "Bukit", def: 1, avo: 10, cost: 2, elev: 34, range: 1 },
  w: { name: "Sungai", def: 0, avo: 0, cost: 99, elev: -20 },
  b: { name: "Jembatan", def: 0, avo: 0, cost: 1, elev: 8 },
  v: { name: "Kuil", def: 2, avo: 10, cost: 1, elev: 10, heal: 8 },
  s: { name: "Batu Kuil", def: 1, avo: 0, cost: 1, elev: 6 }
};
const CLASSES = {
  elephant: { name: "Gajah Perang", beast: "elephant", hp: 46, atk: 15, def: 6, mov: 4, rng: [1, 1], hit: 85, crit: 5, color: "#2563eb", cloak: "#f59e0b", desc: "Tembok hidup, tusukan gading" },
  tiger: { name: "Harimau Tombak", beast: "tiger", hp: 34, atk: 14, def: 3, mov: 6, rng: [1, 1], hit: 92, crit: 18, color: "#ea580c", cloak: "#dc2626", desc: "Cepat, kritikal tinggi" },
  rhino: { name: "Badak Penabrak", beast: "rhino", hp: 42, atk: 16, def: 5, mov: 5, rng: [1, 1], hit: 80, crit: 10, color: "#7c3aed", cloak: "#facc15", desc: "Tabrakan menghancurkan" },
  eagle: { name: "Elang Pemanah", beast: "eagle", hp: 28, atk: 12, def: 2, mov: 5, rng: [2, 3], hit: 90, crit: 12, color: "#0891b2", cloak: "#e0f2fe", desc: "Panah dari ketinggian" },
  shaman: { name: "Dukun Rimba", beast: "deer", hp: 26, atk: 11, def: 2, mov: 5, rng: [1, 2], hit: 88, crit: 8, color: "#059669", cloak: "#fef3c7", heal: 14, desc: "Sihir daun + penyembuh" },
  brute: { name: "Raksasa Abu", beast: "gorilla", hp: 44, atk: 14, def: 4, mov: 4, rng: [1, 1], hit: 78, crit: 6, color: "#991b1b", cloak: "#450a0a", desc: "Pukulan membara" },
  hunter: { name: "Pemburu Bayang", beast: "panther", hp: 30, atk: 13, def: 2, mov: 6, rng: [1, 1], hit: 90, crit: 15, color: "#581c87", cloak: "#1e1b4b", desc: "Serang dari gelap" },
  pyromancer: { name: "Penyihir Api", beast: "boar", hp: 26, atk: 13, def: 1, mov: 4, rng: [1, 2], hit: 84, crit: 10, color: "#b91c1c", cloak: "#7f1d1d", desc: "Bola api jarak jauh" },
  wolf: { name: "Serigala Abu", beast: "wolf", hp: 28, atk: 11, def: 2, mov: 7, rng: [1, 1], hit: 88, crit: 12, color: "#374151", cloak: "#111827", desc: "Sangat cepat" },
  warlord: { name: "Panglima Abu", beast: "mammoth", hp: 58, atk: 17, def: 6, mov: 4, rng: [1, 1], hit: 86, crit: 10, color: "#7f1d1d", cloak: "#fbbf24", desc: "Mammoth perang raksasa" }
};
const MAPS = [
  {
    title: "Bab 1 — Gerbang Rimba", objective: "Kalahkan semua pasukan Abu!",
    grid: [
      "..f....f..",
      ".f..rr...f",
      "...f..h...",
      "..v....f..",
      ".f..rr....",
      "...f...f..",
      "..f....v.."
    ],
    heroes: [["elephant", 1, 5], ["tiger", 2, 6], ["rhino", 0, 4], ["eagle", 1, 3], ["shaman", 0, 6]],
    foes: [["wolf", 8, 1], ["hunter", 9, 3], ["brute", 8, 4], ["pyromancer", 9, 5], ["wolf", 7, 6], ["hunter", 8, 2]]
  },
  {
    title: "Bab 2 — Sungai Zamrud", objective: "Seberangi sungai, hancurkan penjaga jembatan!",
    grid: [
      "...fwf....",
      ".f..w..f..",
      "..f.w.r...",
      "....b.....",
      ".r..w..h..",
      "..f.w...f.",
      "....wf.v.."
    ],
    heroes: [["elephant", 1, 4], ["tiger", 2, 3], ["rhino", 0, 5], ["eagle", 1, 2], ["shaman", 0, 3]],
    foes: [["brute", 6, 3], ["pyromancer", 8, 2], ["hunter", 7, 4], ["wolf", 9, 5], ["brute", 8, 6], ["hunter", 9, 1], ["wolf", 6, 0]]
  },
  {
    title: "Bab 3 — Kuil Raksasa", objective: "Tumbangkan Panglima Abu di kuil!",
    grid: [
      ".f..ss..f.",
      "..f.sr.f..",
      ".h..ss..h.",
      "...fvvf...",
      ".r..ss..r.",
      "..f....f..",
      ".f..v...f."
    ],
    heroes: [["elephant", 2, 6], ["tiger", 3, 5], ["rhino", 1, 5], ["eagle", 2, 4], ["shaman", 1, 6]],
    foes: [["warlord", 7, 2], ["brute", 6, 4], ["pyromancer", 8, 1], ["hunter", 8, 4], ["wolf", 6, 0], ["brute", 9, 3], ["hunter", 5, 1], ["wolf", 9, 6], ["pyromancer", 7, 5]]
  }
];
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
