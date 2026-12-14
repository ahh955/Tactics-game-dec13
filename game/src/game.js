// Rimba Raksasa — game logic + HUD
"use strict";
const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
let G = null, uid = 1;
const $ = id => document.getElementById(id);
function mkUnit(cls, side, x, y) {
  const c = CLASSES[cls];
  return { id: uid++, cls, side, x, y, hp: c.hp, maxhp: c.hp, rage: side === "hero" ? 40 : 20, acted: false, moved: false, px: undefined, py: undefined };
}
function newGame(mapIdx) {
  const m = MAPS[mapIdx];
  G = {
    map: mapIdx, title: m.title, objective: m.objective, grid: m.grid.map(r => r.split("")),
    units: [], turn: 1, phase: "player", selected: null, reach: {}, targets: [],
    forecast: null, banner: null, floaters: [], log: [], cursor: { x: 1, y: 5 },
    over: null, anim: null, shake: 0, started: performance.now()
  };
  m.heroes.forEach(h => G.units.push(mkUnit(h[0], "hero", h[1], h[2])));
  m.foes.forEach(f => G.units.push(mkUnit(f[0], "foe", f[1], f[2])));
  log(m.objective);
  banner("GILIRANMU", "#38bdf8");
}
function log(s) { G.log.unshift(s); if (G.log.length > 5) G.log.pop(); }
function banner(text, color) { G.banner = { text, color, until: performance.now() + 1500 }; }
function unitAt(x, y) { return G.units.find(u => u.hp > 0 && u.x === x && u.y === y); }
function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function terrainAt(x, y) { return TERRAIN[G.grid[y][x]]; }
function reachTiles(u) {
  const c = CLASSES[u.cls], out = {}, q = [[u.x, u.y, 0]];
  out[u.x + "," + u.y] = 0;
  while (q.length) {
    const [x, y, cost] = q.shift();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => {
      const nx = x + d[0], ny = y + d[1];
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return;
      const tc = terrainAt(nx, ny).cost;
      if (tc >= 99) return;
      const occ = unitAt(nx, ny);
      if (occ && occ.side !== u.side) return;
      const nc = cost + tc, k = nx + "," + ny;
      if (nc <= c.mov && (out[k] === undefined || nc < out[k])) { out[k] = nc; q.push([nx, ny, nc]); }
    });
  }
  Object.keys(out).forEach(k => {
    const [x, y] = k.split(",").map(Number), occ = unitAt(x, y);
    if (occ && occ !== u) delete out[k];
  });
  return out;
}
function rangeOf(u, x, y) {
  const c = CLASSES[u.cls], bonus = terrainAt(x === undefined ? u.x : x, y === undefined ? u.y : y).range || 0;
  return [c.rng[0], c.rng[1] + (c.rng[1] > 1 ? bonus : 0)];
}
function targetsFrom(u, x, y) {
  const r = rangeOf(u, x, y);
  return G.units.filter(v => v.hp > 0 && v.side !== u.side &&
    Math.abs(v.x - x) + Math.abs(v.y - y) >= r[0] && Math.abs(v.x - x) + Math.abs(v.y - y) <= r[1]);
}
function healTargets(u, x, y) {
  if (!CLASSES[u.cls].heal) return [];
  return G.units.filter(v => v.hp > 0 && v.side === u.side && v.hp < v.maxhp &&
    Math.abs(v.x - x) + Math.abs(v.y - y) <= 2);
}
function forecastCalc(att, def) {
  const a = CLASSES[att.cls], d = CLASSES[def.cls], terr = terrainAt(def.x, def.y);
  const rampage = att.rage >= 100;
  let dmg = Math.max(1, a.atk - d.def - terr.def + (rampage ? 6 : 0));
  let hit = Math.max(30, Math.min(100, a.hit - terr.avo));
  const r = rangeOf(def), dd = dist(att, def);
  const canCounter = dd >= r[0] && dd <= r[1];
  let cdmg = 0, chit = 0;
  if (canCounter) {
    const at = terrainAt(att.x, att.y);
    cdmg = Math.max(1, d.atk - a.def - at.def);
    chit = Math.max(30, Math.min(100, d.hit - at.avo));
  }
  return { dmg, hit, crit: a.crit + (rampage ? 15 : 0), cdmg, chit, ccrit: d.crit, canCounter, rampage };
}
function floater(x, y, text, color, big) {
  const p = iso(x, y);
  G.floaters.push({ x: p.x, y: p.y - 158, text, color, big: !!big, t0: performance.now() });
}
function strike(att, def) {
  const f = forecastCalc(att, def);
  const roll = Math.random() * 100;
  if (roll > f.hit) {
    floater(def.x, def.y, "MISS", "#e2e8f0"); SFX.miss(); log(CLASSES[att.cls].name + " meleset!");
    att.rage = Math.min(100, att.rage + 15);
    return;
  }
  const crit = Math.random() * 100 < f.crit;
  const dmg = crit ? Math.round(f.dmg * 1.7) : f.dmg;
  def.hp -= dmg;
  def.rage = Math.min(100, def.rage + 30);
  att.rage = f.rampage ? 0 : Math.min(100, att.rage + 25);
  floater(def.x, def.y, (crit ? "CRIT " : "") + "-" + dmg, crit ? "#fde047" : "#fff", crit);
  if (crit || f.rampage) { SFX.crit(); G.shake = 9; } else SFX.hit();
  if (f.rampage) {
    banner("AMUKAN RAKSASA!", "#f97316"); SFX.roar();
    G.units.filter(v => v.hp > 0 && v.side !== att.side && v !== def && dist(v, def) === 1)
      .forEach(v => { v.hp -= 5; floater(v.x, v.y, "-5", "#fb923c"); });
  }
  log(CLASSES[att.cls].name + " menghantam " + CLASSES[def.cls].name + " -" + dmg);
  if (def.hp <= 0) { floater(def.x, def.y, "TUMBANG!", "#facc15", true); log(CLASSES[def.cls].name + " tumbang!"); }
}
function checkEnd() {
  const heroes = G.units.filter(u => u.side === "hero" && u.hp > 0);
  const foes = G.units.filter(u => u.side === "foe" && u.hp > 0);
  if (!foes.length) {
    if (G.map >= MAPS.length - 1) { G.over = "campaign"; banner("RIMBA BEBAS!", "#facc15"); SFX.win(); }
    else { G.over = "win"; banner("MENANG!", "#4ade80"); SFX.win(); }
    return true;
  }
  if (!heroes.length) { G.over = "lose"; banner("KALAH...", "#ef4444"); SFX.lose(); return true; }
  return false;
}
function select(u) {
  G.selected = u; G.forecast = null;
  G.reach = u && !u.acted ? reachTiles(u) : {};
  G.targets = u && !u.acted ? targetsFrom(u, u.x, u.y) : [];
  if (u) SFX.select();
}
function afterAction(u) {
  u.acted = true; G.selected = null; G.reach = {}; G.targets = []; G.forecast = null;
  if (!checkEnd() && G.units.filter(h => h.side === "hero" && h.hp > 0).every(h => h.acted)) endTurn();
}
function doAttack(att, def) {
  const f = forecastCalc(att, def);
  strike(att, def);
  if (def.hp > 0 && f.canCounter) {
    setTimeout(() => { if (att.hp > 0 && def.hp > 0) { strike(def, att); checkEnd(); } }, 420);
  }
  setTimeout(() => checkEnd(), 500);
  afterAction(att);
}
function doHeal(u, v) {
  const amt = Math.min(CLASSES[u.cls].heal, v.maxhp - v.hp);
  v.hp += amt; floater(v.x, v.y, "+" + amt, "#4ade80", true); SFX.heal();
  log(CLASSES[u.cls].name + " menyembuhkan " + CLASSES[v.cls].name + " +" + amt);
  afterAction(u);
}
function moveUnit(u, x, y, cb) {
  const from = iso(u.x, u.y), to = iso(x, y);
  u.x = x; u.y = y; u.moved = true; SFX.move();
  G.anim = { u, fx: from.x, fy: from.y, tx: to.x, ty: to.y, t0: performance.now(), cb };
}
function endTurn() {
  if (G.over) return;
  G.phase = "enemy"; G.selected = null; G.reach = {}; G.targets = []; G.forecast = null;
  banner("FASE MUSUH", "#ef4444"); SFX.banner();
  const foes = G.units.filter(u => u.side === "foe" && u.hp > 0);
  let i = 0;
  const step = () => {
    if (G.over) return;
    if (i >= foes.length) {
      G.turn++; G.phase = "player";
      G.units.forEach(u => { u.acted = false; u.moved = false; });
      G.units.filter(u => u.hp > 0 && terrainAt(u.x, u.y).heal)
        .forEach(u => { u.hp = Math.min(u.maxhp, u.hp + terrainAt(u.x, u.y).heal); floater(u.x, u.y, "+8", "#4ade80"); });
      banner("GILIRAN " + G.turn, "#38bdf8"); SFX.banner();
      return;
    }
    const foe = foes[i++];
    if (foe.hp <= 0) { step(); return; }
    const reach = reachTiles(foe);
    let best = null;
    Object.keys(reach).forEach(k => {
      const [x, y] = k.split(",").map(Number);
      const ts = targetsFrom(foe, x, y);
      ts.forEach(v => {
        const f = forecastCalc(Object.assign({}, foe, { x, y }), v);
        let score = f.dmg * f.hit / 100 + (v.hp <= f.dmg ? 60 : 0) - f.cdmg * 0.4 + terrainAt(x, y).def * 2;
        if (!best || score > best.score) best = { x, y, target: v, score };
      });
      if (!ts.length) {
        const heroes = G.units.filter(h => h.side === "hero" && h.hp > 0);
        const dmin = Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y)));
        const score = -dmin * 3 + terrainAt(x, y).def;
        if (!best || score > best.score) best = { x, y, target: null, score };
      }
    });
    if (!best) { step(); return; }
    moveUnit(foe, best.x, best.y, () => {
      if (best.target && best.target.hp > 0) {
        const f = forecastCalc(foe, best.target);
        strike(foe, best.target);
        if (best.target.hp > 0 && f.canCounter) setTimeout(() => { if (foe.hp > 0) strike(best.target, foe); checkEnd(); }, 380);
      }
      setTimeout(() => { if (!checkEnd()) step(); }, 560);
    });
  };
  setTimeout(step, 900);
}
function clickTile(x, y) {
  audioInit();
  if (G.over) {
    if (G.over === "win") newGame(G.map + 1);
    else newGame(G.over === "campaign" ? 0 : G.map);
    return;
  }
  if (G.phase !== "player" || G.anim) return;
  G.cursor = { x, y };
  const u = unitAt(x, y), sel = G.selected;
  if (G.forecast) {
    if (u === G.forecast.def) { doAttack(sel, u); return; }
    G.forecast = null;
  }
  if (sel && u && u.side === "foe" && G.targets.includes(u)) {
    G.forecast = { att: sel, def: u, f: forecastCalc(sel, u) };
    SFX.select(); return;
  }
  if (sel && u && u.side === "hero" && u !== sel && healTargets(sel, sel.x, sel.y).includes(u)) { doHeal(sel, u); return; }
  if (u && u.side === "hero" && !u.acted) { select(u); return; }
  if (sel && G.reach[x + "," + y] !== undefined && !u) {
    const hero = sel;
    moveUnit(hero, x, y, () => {
      G.reach = {};
      G.targets = targetsFrom(hero, hero.x, hero.y);
      const heals = healTargets(hero, hero.x, hero.y);
      if (!G.targets.length && !heals.length) afterAction(hero);
      else { G.selected = hero; log("Pilih target merah, atau klik hero lagi untuk menunggu."); }
    });
    G.selected = null; G.reach = {};
    return;
  }
  if (sel && u === sel) { afterAction(sel); return; }
  select(null);
}
function tileFromMouse(mx, my) {
  let best = null, bd = 1e9;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const p = iso(x, y), d = Math.abs(mx - p.x) / (TW / 2) + Math.abs(my - p.y) / (TH / 2);
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return bd < 1.6 ? best : null;
}
cv.addEventListener("click", e => {
  const r = cv.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 800 / r.height;
  if (mx > 1080 && my > 700 && G.phase === "player" && !G.over) { audioInit(); endTurn(); return; }
  const t = tileFromMouse(mx, my);
  if (t) clickTile(t.x, t.y);
});
window.addEventListener("keydown", e => {
  audioInit();
  const k = e.key.toLowerCase();
  if (k === " " || k === "spacebar") { e.preventDefault(); if (G.phase === "player" && !G.over) endTurn(); }
  else if (k === "escape") { G.forecast = null; select(null); }
  else if (k === "enter") clickTile(G.cursor.x, G.cursor.y);
  else if (k === "arrowleft" || k === "a") G.cursor.x = Math.max(0, G.cursor.x - 1);
  else if (k === "arrowright" || k === "d") G.cursor.x = Math.min(GW - 1, G.cursor.x + 1);
  else if (k === "arrowup" || k === "w") G.cursor.y = Math.max(0, G.cursor.y - 1);
  else if (k === "arrowdown" || k === "s") G.cursor.y = Math.min(GH - 1, G.cursor.y + 1);
});

function panel(x, y, w, h) {
  ctx.fillStyle = "rgba(6,40,28,0.88)"; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2; rr(x, y, w, h, 12); ctx.stroke();
}
function drawHUD(t) {
  // top bar
  ctx.fillStyle = "rgba(6,40,28,0.92)"; ctx.fillRect(0, 0, 1280, 54);
  ctx.fillStyle = "#fbbf24"; ctx.font = "bold 25px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("🦣 RIMBA RAKSASA", 18, 37);
  ctx.fillStyle = "#fff"; ctx.font = "bold 17px sans-serif";
  ctx.fillText(G.title + "   •   Giliran " + G.turn, 330, 36);
  const heroes = G.units.filter(u => u.side === "hero" && u.hp > 0).length;
  const foes = G.units.filter(u => u.side === "foe" && u.hp > 0).length;
  ctx.textAlign = "right";
  ctx.fillStyle = "#7dd3fc"; ctx.fillText("Pasukanmu " + heroes, 1060, 36);
  ctx.fillStyle = "#fca5a5"; ctx.fillText("Musuh " + foes, 1258, 36);
  // turn order strip
  const order = G.units.filter(u => u.hp > 0).sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === "hero" ? -1 : 1));
  order.forEach((u, i) => {
    const x = 640 - order.length * 27 + i * 54, y = 82;
    ctx.fillStyle = u.side === "hero" ? "#0369a1" : "#991b1b";
    ctx.beginPath(); ctx.arc(x, y, 23, 0, 7); ctx.fill();
    ctx.strokeStyle = G.selected === u ? "#fde047" : "#fbbf24"; ctx.lineWidth = G.selected === u ? 4 : 2;
    ctx.beginPath(); ctx.arc(x, y, 23, 0, 7); ctx.stroke();
    ctx.font = "21px sans-serif"; ctx.textAlign = "center";
    const icon = { elephant: "🐘", tiger: "🐯", rhino: "🦏", eagle: "🦅", deer: "🦌", gorilla: "🦍", panther: "🐆", boar: "🐗", wolf: "🐺", mammoth: "🦣" };
    ctx.fillText(icon[CLASSES[u.cls].beast] || "⚔", x, y + 7);
    ctx.fillStyle = "#22c55e"; ctx.fillRect(x - 18, y + 26, 36 * Math.max(0, u.hp / u.maxhp), 4);
  });
  // objective + log bottom-left
  panel(14, 648, 430, 138);
  ctx.textAlign = "left"; ctx.fillStyle = "#fbbf24"; ctx.font = "bold 16px sans-serif";
  ctx.fillText("🎯 " + G.objective, 28, 674);
  ctx.fillStyle = "#e7e5e4"; ctx.font = "14.5px sans-serif";
  G.log.slice(0, 4).forEach((s, i) => ctx.fillText(s, 28, 700 + i * 21));
  // selected unit panel bottom-center
  const sel = G.selected || unitAt(G.cursor.x, G.cursor.y);
  if (sel) {
    const c = CLASSES[sel.cls];
    panel(458, 648, 430, 138);
    ctx.fillStyle = sel.side === "hero" ? "#7dd3fc" : "#fca5a5";
    ctx.font = "bold 21px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(c.name, 476, 680);
    ctx.fillStyle = "#fff"; ctx.font = "15.5px sans-serif";
    ctx.fillText("HP " + sel.hp + "/" + sel.maxhp + "   ATK " + c.atk + "   DEF " + c.def +
      "   GERAK " + c.mov + "   JARAK " + c.rng[0] + "-" + c.rng[1], 476, 706);
    ctx.fillStyle = "#fdba74";
    ctx.fillText("🔥 Amarah " + sel.rage + "/100" + (sel.rage >= 100 ? " — AMUKAN SIAP!" : " (penuh = amukan)"), 476, 732);
    ctx.fillStyle = "#d6d3d1"; ctx.font = "14px sans-serif";
    const terr = terrainAt(sel.x, sel.y);
    ctx.fillText(c.desc + " • Di " + terr.name + " (DEF+" + terr.def + ", hindar+" + terr.avo + "%)", 476, 758);
  } else {
    panel(458, 648, 430, 138);
    ctx.fillStyle = "#fff"; ctx.font = "bold 18px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("Klik pasukanmu untuk bergerak", 476, 690);
    ctx.font = "15px sans-serif"; ctx.fillStyle = "#d6d3d1";
    ctx.fillText("Petak biru = gerak • merah = target • Space = akhiri giliran", 476, 720);
    ctx.fillText("Isi amarah raksasa untuk AMUKAN +6 damage!", 476, 748);
  }
  // end turn button
  const btn = G.phase === "player" && !G.over;
  ctx.fillStyle = btn ? "#dc2626" : "#57534e"; rr(1092, 706, 172, 66, 14); ctx.fill();
  ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.4; rr(1092, 706, 172, 66, 14); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 21px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(btn ? "AKHIRI ▶" : "MUSUH…", 1178, 747);
  // forecast panel
  if (G.forecast) {
    const { att, def, f } = G.forecast, a = CLASSES[att.cls], d = CLASSES[def.cls];
    panel(838, 150, 408, 252);
    ctx.fillStyle = "#fbbf24"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("⚔ RAMALAN SERANGAN", 1042, 184);
    ctx.fillStyle = "#7dd3fc"; ctx.font = "bold 18px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(a.name, 862, 220);
    ctx.fillStyle = "#fff"; ctx.font = "16.5px sans-serif";
    ctx.fillText("HP " + att.hp + "   DMG " + f.dmg + "   HIT " + f.hit + "%   CRIT " + f.crit + "%", 862, 248);
    if (f.rampage) { ctx.fillStyle = "#fb923c"; ctx.font = "bold 16px sans-serif"; ctx.fillText("🔥 AMUKAN! +6 DMG + percikan", 862, 274); }
    ctx.fillStyle = "#fca5a5"; ctx.font = "bold 18px sans-serif";
    ctx.fillText(d.name, 862, 308);
    ctx.fillStyle = "#fff"; ctx.font = "16.5px sans-serif";
    ctx.fillText("HP " + def.hp + (f.canCounter ? "   BALAS DMG " + f.cdmg + "  HIT " + f.chit + "%" : "   tidak bisa membalas"), 862, 336);
    ctx.fillStyle = def.hp <= f.dmg ? "#4ade80" : "#fde68a"; ctx.font = "bold 17px sans-serif";
    ctx.fillText(def.hp <= f.dmg ? "☠ Serangan ini MENUMBANGKAN musuh!" : "Klik musuh lagi = serang • Esc batal", 862, 372);
  }
  // banner
  if (G.banner && performance.now() < G.banner.until) {
    const a = Math.min(1, (G.banner.until - performance.now()) / 400);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 330, 1280, 92);
    ctx.fillStyle = G.banner.color; ctx.font = "bold 58px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(G.banner.text, 640, 396);
    ctx.restore();
  }
  if (G.over) {
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = "#fbbf24"; ctx.font = "bold 64px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(G.over === "campaign" ? "🏆 RIMBA BEBAS!" : G.over === "win" ? "🏆 MENANG!" : "💀 KALAH", 640, 380);
    ctx.fillStyle = "#fff"; ctx.font = "22px sans-serif";
    ctx.fillText(G.over === "win" ? "Klik untuk bab berikutnya" : "Klik untuk bermain lagi", 640, 430);
  }
}
function draw(t) {
  ctx.save();
  if (G.shake > 0) { ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake); G.shake *= 0.86; if (G.shake < 0.4) G.shake = 0; }
  drawBackdrop(t);
  drawApron();
  // tiles + highlights + units sorted by x+y
  for (let s = 0; s <= GW + GH - 2; s++) {
    for (let x = 0; x < GW; x++) {
      const y = s - x;
      if (y < 0 || y >= GH) continue;
      drawTile(x, y, t);
      const p = iso(x, y);
      if (G.reach[x + "," + y] !== undefined) {
        ctx.fillStyle = "rgba(59,130,246,0.34)"; diamond(p.x, p.y, TW - 8, TH - 6); ctx.fill();
        ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2; diamond(p.x, p.y, TW - 8, TH - 6); ctx.stroke();
      }
      if (G.cursor.x === x && G.cursor.y === y && G.phase === "player") {
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.6; diamond(p.x, p.y, TW - 4, TH - 4); ctx.stroke();
      }
    }
    G.units.filter(u => u.hp > 0 && u.x + u.y === s).forEach(u => drawUnit(u, t));
  }
  // target markers
  G.targets.forEach(v => {
    const p = iso(v.x, v.y);
    ctx.fillStyle = "rgba(239,68,68,0.45)"; diamond(p.x, p.y, TW - 8, TH - 6); ctx.fill();
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3; diamond(p.x, p.y, TW - 8, TH - 6); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 26px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🎯", p.x, p.y - 162 + Math.sin(t / 160) * 5);
  });
  drawScenery(t);
  // floaters
  const now = performance.now();
  G.floaters = G.floaters.filter(f => now - f.t0 < 1500);
  G.floaters.forEach(f => {
    const k = (now - f.t0) / 1500;
    ctx.save(); ctx.globalAlpha = 1 - k * k;
    ctx.font = "bold " + (f.big ? 44 : 30) + "px sans-serif"; ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.lineWidth = 6;
    ctx.strokeText(f.text, f.x, f.y - k * 64);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - k * 64);
    ctx.restore();
  });
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(640, 400, 420, 640, 400, 900);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1280, 800);
  drawHUD(t);
}
function frame(t) {
  if (G.anim) {
    const a = G.anim, k = Math.min(1, (performance.now() - a.t0) / 380);
    a.u.px = a.fx + (a.tx - a.fx) * k;
    a.u.py = a.fy + (a.ty - a.fy) * k - Math.sin(k * Math.PI) * 16;
    if (k >= 1) { a.u.px = undefined; a.u.py = undefined; G.anim = null; if (a.cb) a.cb(); }
  }
  draw(t);
  requestAnimationFrame(frame);
}
newGame(0);
requestAnimationFrame(frame);
// test hooks
window.__game = () => G;
window.__click = clickTile;
window.__pose = function (name) {
  if (name === "forecast") {
    newGame(0);
    const tiger = G.units[1], foe = G.units.find(u => u.cls === "hunter");
    tiger.x = 4; tiger.y = 4; tiger.rage = 100; foe.x = 5; foe.y = 4;
    select(tiger);
    G.forecast = { att: tiger, def: foe, f: forecastCalc(tiger, foe) };
    floater(foe.x, foe.y, "CRIT -21", "#fde047", true);
    G.banner = null;
  } else if (name === "river") {
    newGame(1);
    const eagle = G.units[3]; select(eagle);
    G.banner = null;
  } else if (name === "enemy") {
    newGame(0);
    G.phase = "enemy"; banner("FASE MUSUH", "#ef4444");
    const brute = G.units.find(u => u.cls === "brute");
    floater(1, 5, "-11", "#fff", true);
    brute.x = 3; brute.y = 4;
  } else if (name === "temple") {
    newGame(2);
    const shaman = G.units[4], ele = G.units[0];
    ele.hp = 18; select(shaman);
    floater(ele.x, ele.y, "+14", "#4ade80", true);
    G.banner = null;
  }
};
