// Pasukan Senja — Emberfall Tactics. Turn-based grid tactics:
// move + attack with forecast, terrain, counterattacks, enemy AI phase,
// 3-map campaign. Keyboard + mouse.
'use strict';
var W = 1280, H = 800, GW = 10, GH = 8;
var canvas, ctx, state;
var NAMES = { knight: 'Arka', archer: 'Sinta', mage: 'Bara', healer: 'Laras', lancer: 'Raka' };

function makeUnit(cls, side, x, y, i) {
  var c = CLASSES[cls];
  var p = iso(x, y);
  return { cls: cls, side: side, x: x, y: y, px: p.x, py: p.y - 6,
    hp: c.hp, maxhp: c.hp, acted: false, face: side === 'hero' ? 1 : -1,
    seed: i * 1.7 + x, flash: 0, swing: 0, name: NAMES[cls] || c.name,
    tx: null, ty: null, path: null };
}
function newGame(mapIdx) {
  var m = MAPS[mapIdx]; setGrid(m.grid);
  state = {
    screen: 'title', mapIdx: mapIdx, map: m, turn: 1, phase: 'player',
    units: [], sel: null, reach: null, targets: [], hover: null,
    banner: null, bannerT: 0, floaters: [], particles: [], log: [],
    busy: false, forecast: null, cursor: { x: 1, y: 6 }, shake: 0,
    kills: 0, started: false, braziers: (m.braziers || []).map(function (b) { return { x: b[0], y: b[1], lit: false }; })
  };
  m.heroes.forEach(function (h, i) { state.units.push(makeUnit(h[0], 'hero', h[1], h[2], i)); });
  m.foes.forEach(function (f, i) { state.units.push(makeUnit(f[0], 'foe', f[1], f[2], i + 9)); });
}
function tileAt(x, y) {
  if (x < 0 || y < 0 || x >= GW || y >= GH) return null;
  return state.map.grid[y][x];
}
function unitAt(x, y) {
  for (var i = 0; i < state.units.length; i++) {
    var u = state.units[i];
    if (u.hp > 0 && u.x === x && u.y === y) return u;
  }
  return null;
}
function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function rangeOf(u) {
  var r = CLASSES[u.cls].rng.slice();
  var t = TERRAIN[tileAt(u.x, u.y)];
  if (t && t.rangeBonus && r[1] > 1) r[1] += t.rangeBonus;
  return r;
}
// Dijkstra movement range with terrain costs; returns map key->cost + parents
function computeReach(u) {
  var mov = CLASSES[u.cls].mov;
  var cost = {}, parent = {}, key = function (x, y) { return x + ',' + y; };
  cost[key(u.x, u.y)] = 0;
  var frontier = [[u.x, u.y, 0]];
  while (frontier.length) {
    frontier.sort(function (a, b) { return a[2] - b[2]; });
    var cur = frontier.shift();
    if (cur[2] > cost[key(cur[0], cur[1])]) continue;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var nx = cur[0] + d[0], ny = cur[1] + d[1];
      var ch = tileAt(nx, ny); if (!ch) return;
      var occ = unitAt(nx, ny);
      if (occ && occ.side !== u.side) return;
      var nc = cur[2] + TERRAIN[ch].cost;
      if (nc > mov) return;
      if (cost[key(nx, ny)] === undefined || nc < cost[key(nx, ny)]) {
        cost[key(nx, ny)] = nc; parent[key(nx, ny)] = [cur[0], cur[1]];
        frontier.push([nx, ny, nc]);
      }
    });
  }
  return { cost: cost, parent: parent };
}
function pathTo(reach, x, y) {
  var path = [], k = x + ',' + y;
  while (reach.parent[k]) { path.unshift([x, y]); var p = reach.parent[k]; x = p[0]; y = p[1]; k = x + ',' + y; }
  return path;
}
function lightAt(x, y) {
  var best = 0;
  state.units.forEach(function (u) {
    if (u.hp <= 0 || u.side !== 'hero') return;
    var r = (u.cls === 'mage' || u.cls === 'healer') ? 2 : 1;
    var d = Math.abs(u.x - x) + Math.abs(u.y - y);
    if (d <= r) best = Math.max(best, r - d + 1);
  });
  (state.braziers || []).forEach(function (b) {
    if (!b.lit) return;
    var d = Math.abs(b.x - x) + Math.abs(b.y - y);
    if (d <= 2) best = Math.max(best, 3 - d);
  });
  return best; // 0 dark, 1 dim, 2+ bright
}
function forecast(atk, def) {
  var a = CLASSES[atk.cls], d = CLASSES[def.cls];
  var atkLight = lightAt(atk.x, atk.y), defLight = lightAt(def.x, def.y);
  var terr = TERRAIN[tileAt(def.x, def.y)] || { def: 0 };
  var defVal = d.def + (terr.def || 0);
  if (atk.cls === 'mage' || atk.cls === 'darkmage') defVal = Math.floor(defVal / 2);
  var dmg = Math.max(1, a.atk - defVal
    + (atk.side === 'hero' && atkLight >= 2 ? 2 : 0)
    + (atk.side === 'foe' && atkLight === 0 ? 2 : 0)
    - (def.side === 'foe' && defLight >= 2 ? 1 : 0));
  var hit = Math.max(30, Math.min(100, a.hit - (terr.avoid || 0) + (atk.side === 'hero' && atkLight >= 2 ? 10 : 0) - (atk.side === 'hero' && atkLight === 0 ? 15 : 0)));
  var out = { dmg: dmg, hit: hit, crit: a.crit, counter: null };
  var dr = rangeOf(def), dd = dist(atk, def);
  if (def.hp - dmg > 0 && dd >= dr[0] && dd <= dr[1] && !CLASSES[def.cls].heal) {
    var terrA = TERRAIN[tileAt(atk.x, atk.y)] || { def: 0 };
    var defA = a.def + (terrA.def || 0);
    if (def.cls === 'mage' || def.cls === 'darkmage') defA = Math.floor(defA / 2);
    out.counter = { dmg: Math.max(1, d.atk - defA + (def.side === 'foe' && defLight === 0 ? 2 : 0)),
      hit: Math.max(30, Math.min(100, d.hit - (terrA.avoid || 0))), crit: d.crit };
  }
  return out;
}
function addFloater(x, y, text, color, big) {
  state.floaters.push({ x: x, y: y, text: text, color: color, t: 0, big: !!big });
}
function burst(x, y, color, n) {
  for (var i = 0; i < (n || 16); i++) {
    var a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
    state.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      t: 0, life: 0.55 + Math.random() * 0.4, color: color, r: 2 + Math.random() * 3.4 });
  }
}
function logMsg(s) { state.log.unshift(s); state.log = state.log.slice(0, 4); }
function showBanner(text, sub, color) {
  state.banner = { text: text, sub: sub || '', color: color || '#ffd94d' };
  state.bannerT = 0; Sfx.banner();
}

function doAttack(atk, def, done) {
  state.busy = true;
  atk.face = def.x >= atk.x ? 1 : -1;
  atk.swing = 0.001;
  var w = CLASSES[atk.cls].weapon;
  if (w === 'bow') Sfx.bow(); else if (w === 'staff') Sfx.magic(); else Sfx.sword();
  setTimeout(function () {
    var f = forecast(atk, def);
    var roll = Math.random() * 100;
    if (roll > f.hit) {
      addFloater(def.px, def.py - 92, 'MISS!', '#cfd8e3', false); Sfx.miss();
      logMsg(atk.name + ' menyerang ' + CLASSES[def.cls].name + ' — meleset!');
    } else {
      var crit = Math.random() * 100 < f.crit;
      var dmg = crit ? f.dmg * 2 : f.dmg;
      def.hp -= dmg; def.flash = 1;
      addFloater(def.px, def.py - 96, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffd94d' : '#ff7a5e', crit);
      burst(def.px, def.py - 40, crit ? '#ffd94d' : '#ff9a7a', crit ? 30 : 16);
      if (crit) { Sfx.crit(); state.shake = 7; } else Sfx.hurt();
      logMsg(atk.name + ' memukul ' + CLASSES[def.cls].name + ' sebesar ' + dmg + (crit ? ' (KRITIKAL!)' : '') + '.');
    }
    setTimeout(function () {
      if (def.hp <= 0) {
        burst(def.px, def.py - 34, def.side === 'hero' ? '#9fd0ff' : '#ffb02e', 34);
        addFloater(def.px, def.py - 110, 'KO!', '#ffffff', true);
        Sfx.die(); logMsg(CLASSES[def.cls].name + ' tumbang!');
        if (def.side === 'foe') state.kills++;
        state.busy = false; if (done) done(); checkEnd(); return;
      }
      var f2 = forecast(atk, def);
      if (f2.counter) {
        def.face = atk.x >= def.x ? 1 : -1; def.swing = 0.001; Sfx.sword();
        setTimeout(function () {
          if (Math.random() * 100 <= f2.counter.hit) {
            var c2 = Math.random() * 100 < f2.counter.crit;
            var d2 = c2 ? f2.counter.dmg * 2 : f2.counter.dmg;
            atk.hp -= d2; atk.flash = 1;
            addFloater(atk.px, atk.py - 96, '-' + d2, '#ff7a5e', c2);
            burst(atk.px, atk.py - 40, '#ff9a7a', 14); Sfx.hurt();
            logMsg(CLASSES[def.cls].name + ' membalas sebesar ' + d2 + '.');
            if (atk.hp <= 0) {
              burst(atk.px, atk.py - 34, '#9fd0ff', 30);
              addFloater(atk.px, atk.py - 110, 'KO!', '#ffffff', true); Sfx.die();
              logMsg(atk.name + ' tumbang oleh serangan balasan!');
            }
          } else {
            addFloater(atk.px, atk.py - 92, 'MISS!', '#cfd8e3', false); Sfx.miss();
          }
          state.busy = false; if (done) done(); checkEnd();
        }, 420);
      } else { state.busy = false; if (done) done(); checkEnd(); }
    }, 460);
  }, 300);
}
function doHeal(healer, ally, done) {
  state.busy = true; healer.swing = 0.001; Sfx.heal();
  setTimeout(function () {
    var amt = Math.min(CLASSES.healer.heal, ally.maxhp - ally.hp);
    ally.hp += amt;
    addFloater(ally.px, ally.py - 96, '+' + amt + ' HP', '#7ee2a8', true);
    burst(ally.px, ally.py - 40, '#7ee2a8', 22);
    logMsg(healer.name + ' menyembuhkan ' + ally.name + ' +' + amt + ' HP.');
    state.busy = false; if (done) done();
  }, 380);
}
function animateMove(u, path, done) {
  if (!path.length) { if (done) done(); return; }
  state.busy = true; Sfx.move();
  var i = 0;
  function step() {
    if (i >= path.length) { state.busy = false; if (done) done(); return; }
    var t = path[i++]; u.x = t[0]; u.y = t[1];
    var p = iso(t[0], t[1]); u.tx = p.x; u.ty = p.y - 6;
    setTimeout(step, 150);
  }
  step();
}
function selectUnit(u) {
  state.sel = u; state.reach = computeReach(u);
  state.targets = [];
  Sfx.select();
}
function targetsFrom(u, x, y) {
  var r = rangeOf(u), out = [];
  state.units.forEach(function (v) {
    if (v.hp <= 0 || v === u) return;
    var d = Math.abs(v.x - x) + Math.abs(v.y - y);
    if (CLASSES[u.cls].heal) {
      if (v.side === u.side && d >= 1 && d <= r[1] && v.hp < v.maxhp) out.push(v);
    } else if (v.side !== u.side && d >= r[0] && d <= r[1]) out.push(v);
  });
  return out;
}
function finishUnit(u) {
  (state.braziers || []).forEach(function (b) {
    if (!b.lit && Math.abs(b.x - u.x) + Math.abs(b.y - u.y) <= 1) {
      b.lit = true;
      var p = iso(b.x, b.y);
      burst(p.x, p.y - 30, '#ffb347', 30);
      addFloater(p.x, p.y - 84, 'API UNGGUN MENYALA!', '#ffd94d', true);
      logMsg(u.name + ' menyalakan api unggun! Cahaya menguatkan pasukan.');
      Sfx.magic();
    }
  });
  u.acted = true; state.sel = null; state.reach = null; state.targets = [];
  state.forecast = null;
  var left = state.units.some(function (v) { return v.side === 'hero' && v.hp > 0 && !v.acted; });
  if (!left && state.phase === 'player') setTimeout(enemyPhase, 650);
}
function checkEnd() {
  if (state.screen !== 'play') return;
  var foes = state.units.some(function (v) { return v.side === 'foe' && v.hp > 0; });
  var heroes = state.units.some(function (v) { return v.side === 'hero' && v.hp > 0; });
  if (!foes) {
    state.screen = state.mapIdx >= MAPS.length - 1 ? 'campaign-win' : 'win';
    showBanner('MENANG!', state.map.name + ' selesai', '#7ee2a8'); Sfx.win();
  } else if (!heroes) {
    state.screen = 'lose';
    showBanner('KALAH', 'Pasukan senja tumbang…', '#ff5e4d'); Sfx.lose();
  }
}
function enemyPhase() {
  if (state.screen !== 'play') return;
  state.phase = 'enemy'; state.sel = null; state.reach = null; state.targets = [];
  showBanner('FASE MUSUH', 'Giliran ' + state.turn, '#ff5e4d');
  var foes = state.units.filter(function (v) { return v.side === 'foe' && v.hp > 0; });
  var i = 0;
  function next() {
    if (state.screen !== 'play') return;
    if (i >= foes.length) { playerPhase(); return; }
    var u = foes[i++];
    if (u.hp <= 0) { next(); return; }
    aiAct(u, function () { setTimeout(next, 260); });
  }
  setTimeout(next, 900);
}
function aiAct(u, done) {
  var heroes = state.units.filter(function (v) { return v.side === 'hero' && v.hp > 0; });
  if (!heroes.length) { done(); return; }
  var reach = computeReach(u);
  var best = null;
  Object.keys(reach.cost).forEach(function (k) {
    var xy = k.split(',').map(Number);
    if (unitAt(xy[0], xy[1]) && !(xy[0] === u.x && xy[1] === u.y)) return;
    heroes.forEach(function (h) {
      var d = Math.abs(h.x - xy[0]) + Math.abs(h.y - xy[1]);
      var r = rangeOf(u);
      var terr = TERRAIN[tileAt(xy[0], xy[1])];
      var score = -d * 2 + (terr.def || 0) * 3;
      if (d >= r[0] && d <= r[1]) {
        var f = forecastFrom(u, xy[0], xy[1], h);
        score += 60 + f.dmg * 4 + (f.dmg >= h.hp ? 120 : 0) - (f.counter ? f.counter.dmg * 2 : 0);
      }
      if (!best || score > best.score) best = { x: xy[0], y: xy[1], score: score, target: (d >= r[0] && d <= r[1]) ? h : null };
    });
  });
  if (!best) { done(); return; }
  var path = pathTo(reach, best.x, best.y);
  animateMove(u, path, function () {
    var t = targetsFrom(u, u.x, u.y);
    if (t.length) {
      t.sort(function (a, b) { return a.hp - b.hp; });
      doAttack(u, t[0], done);
    } else done();
  });
}
function forecastFrom(u, x, y, def) {
  var ox = u.x, oy = u.y; u.x = x; u.y = y;
  var f = forecast(u, def); u.x = ox; u.y = oy; return f;
}
function playerPhase() {
  state.phase = 'player'; state.turn++;
  state.units.forEach(function (v) {
    v.acted = false;
    if (v.hp > 0) {
      var t = TERRAIN[tileAt(v.x, v.y)];
      if (t && t.healTile && v.side === 'hero' && v.hp < v.maxhp) {
        var amt = Math.min(t.healTile, v.maxhp - v.hp);
        v.hp += amt; addFloater(v.px, v.py - 92, '+' + amt, '#7ee2a8', false);
      }
    }
  });
  showBanner('FASE PEMAIN', 'Giliran ' + state.turn + ' — ' + state.map.objective, '#ffd94d');
  logMsg('— Giliran ' + state.turn + ' —');
}
function endTurn() {
  if (state.phase !== 'player' || state.busy || state.screen !== 'play') return;
  state.units.forEach(function (v) { if (v.side === 'hero') v.acted = true; });
  state.sel = null; state.reach = null; state.targets = [];
  enemyPhase();
}

// ---------- input ----------
function screenToTile(mx, my) {
  var best = null, bd = 1e9;
  for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) {
    var p = iso(x, y);
    var d = Math.abs(mx - p.x) / (TW / 2) + Math.abs(my - p.y) / (TH / 2);
    if (d < bd) { bd = d; best = { x: x, y: y }; }
  }
  return bd < 1.15 ? best : null;
}
function onClick(mx, my) {
  if (state.screen === 'title') { state.screen = 'play'; state.started = true; showBanner('FASE PEMAIN', state.map.objective, '#ffd94d'); Sfx.banner(); return; }
  if (state.screen === 'win') { newGame(state.mapIdx + 1); state.screen = 'play'; showBanner(state.map.name, state.map.objective, '#ffd94d'); return; }
  if (state.screen === 'lose' || state.screen === 'campaign-win') { newGame(0); state.screen = 'title'; return; }
  if (state.busy || state.phase !== 'player') return;
  if (mx > 1075 && my > 712 && mx < 1252 && my < 768) { endTurn(); return; }
  var t = screenToTile(mx, my); if (!t) return;
  state.cursor = t;
  var clicked = unitAt(t.x, t.y);
  var sel = state.sel;
  if (sel && state.targets.indexOf(clicked) >= 0) {
    var u = sel; state.forecast = null;
    if (CLASSES[u.cls].heal) doHeal(u, clicked, function () { finishUnit(u); });
    else doAttack(u, clicked, function () { finishUnit(u); });
    state.sel = null; state.reach = null; state.targets = [];
    return;
  }
  if (sel && state.reach && state.reach.cost[t.x + ',' + t.y] !== undefined
      && !unitAt(t.x, t.y)) {
    var path = pathTo(state.reach, t.x, t.y);
    var u2 = sel;
    state.reach = null;
    animateMove(u2, path, function () {
      state.targets = targetsFrom(u2, u2.x, u2.y);
      if (!state.targets.length) finishUnit(u2);
      else logMsg(u2.name + ': pilih target serangan (klik musuh) atau klik unit untuk menunggu.');
    });
    return;
  }
  if (sel && clicked === sel) { // wait / or attack from current tile
    state.targets = targetsFrom(sel, sel.x, sel.y);
    if (!state.targets.length) finishUnit(sel);
    return;
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) selectUnit(clicked);
  else if (clicked) { state.sel = clicked; state.reach = null; state.targets = []; Sfx.select(); }
}
function onHover(mx, my) {
  var t = screenToTile(mx, my);
  state.hover = t;
  state.forecast = null;
  if (t && state.sel && state.phase === 'player') {
    var v = unitAt(t.x, t.y);
    if (v && state.targets.indexOf(v) >= 0 && !CLASSES[state.sel.cls].heal)
      state.forecast = { atk: state.sel, def: v, f: forecast(state.sel, v) };
  }
}

// ---------- HUD ----------
function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(16,20,30,' + (alpha || 0.82) + ')';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, s, x, y, size, color, align, weight) {
  ctx.font = (weight || '700') + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(s, x + 1.5, y + 1.5);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function drawPortrait(ctx, u, cx, cy, r) {
  var c = CLASSES[u.cls];
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  var g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, shade(c.cloak, 1.35)); g.addColorStop(1, shade(c.cloak, 0.6));
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = c.skin;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * 0.52, 0, 7); ctx.fill();
  ctx.fillStyle = shade(c.cloak, 0.85);
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.12, r * 0.58, Math.PI, 0); ctx.fill();
  ctx.fillStyle = c.trim; ctx.fillRect(cx - r * 0.58, cy - r * 0.2, r * 1.16, r * 0.14);
  ctx.fillStyle = '#2c2320';
  ctx.beginPath(); ctx.arc(cx - r * 0.2, cy + r * 0.1, r * 0.07, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.2, cy + r * 0.1, r * 0.07, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = u.side === 'hero' ? '#ffd94d' : '#ff5e4d'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
}
function drawHUD(ctx, time) {
  // top bar: title, turn, objective, turn-order strip
  panel(ctx, 14, 10, 1252, 56, 0.8);
  text(ctx, 'PASUKAN SENJA', 30, 34, 25, '#ffd94d', 'left', '800');
  text(ctx, state.map.name, 30, 60, 15, '#e8dcc0', 'left', '600');
  text(ctx, 'GILIRAN ' + state.turn, 640, 32, 22, '#ffffff', 'center', '800');
  text(ctx, state.phase === 'player' ? 'Fase Pemain' : 'Fase Musuh', 640, 58, 15,
    state.phase === 'player' ? '#7ee2a8' : '#ff8a7a', 'center', '700');
  text(ctx, state.map.objective, 1250, 32, 16, '#ffe9b0', 'right', '700');
  var foesLeft = state.units.filter(function (v) { return v.side === 'foe' && v.hp > 0; }).length;
  var litCount = (state.braziers || []).filter(function (b) { return b.lit; }).length;
  text(ctx, 'Musuh tersisa: ' + foesLeft + '   Api unggun: ' + litCount + '/' + (state.braziers || []).length,
    1250, 58, 15, '#e8dcc0', 'right', '600');
  // turn order strip (heroes then foes, acted dimmed)
  var order = state.units.filter(function (v) { return v.hp > 0; })
    .sort(function (a, b) { return (a.side === b.side) ? 0 : (a.side === 'hero' ? -1 : 1); });
  var sx = 640 - order.length * 17;
  order.forEach(function (u, i) {
    ctx.save();
    if (u.side === 'hero' && u.acted) ctx.globalAlpha = 0.38;
    drawPortrait(ctx, u, sx + i * 34 + 15, 86, 14);
    ctx.restore();
  });
  // selected unit panel
  var sel = state.sel;
  if (sel) {
    var c = CLASSES[sel.cls];
    panel(ctx, 14, 612, 330, 174, 0.88);
    drawPortrait(ctx, sel, 62, 652, 34);
    text(ctx, sel.name, 108, 628, 23, '#ffffff', 'left', '800');
    text(ctx, c.name + (sel.side === 'hero' ? '' : ' (musuh)'), 108, 654, 15, '#ffd94d', 'left', '700');
    var frac = Math.max(0, sel.hp / sel.maxhp);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 108, 668, 210, 13, 6); ctx.fill();
    ctx.fillStyle = frac < 0.32 ? '#ffb02e' : '#57d977';
    roundRect(ctx, 108, 668, 210 * frac, 13, 6); ctx.fill();
    text(ctx, 'HP ' + Math.max(0, sel.hp) + '/' + sel.maxhp, 213, 675, 13, '#ffffff', 'center', '800');
    var r = rangeOf(sel);
    text(ctx, 'ATK ' + c.atk + '   DEF ' + c.def + '   MOV ' + c.mov +
      '   RNG ' + r[0] + (r[1] > r[0] ? '-' + r[1] : ''), 30, 706, 16, '#e8dcc0', 'left', '700');
    text(ctx, 'HIT ' + c.hit + '%   CRIT ' + c.crit + '%' +
      (c.heal ? '   HEAL ' + c.heal : ''), 30, 730, 16, '#e8dcc0', 'left', '700');
    text(ctx, c.desc, 30, 758, 14, '#b9c4d4', 'left', 'italic 600');
    var terr = TERRAIN[tileAt(sel.x, sel.y)];
    if (terr) text(ctx, 'Medan: ' + terr.name + (terr.def ? '  DEF +' + terr.def : ''),
      338, 654, 13, '#9fd0ff', 'right', '700');
  }
  // forecast panel
  if (state.forecast) {
    var f = state.forecast;
    panel(ctx, 470, 630, 340, 156, 0.92);
    text(ctx, 'RAMALAN SERANGAN', 640, 640, 17, '#ffd94d', 'center', '800');
    var fl = lightAt(f.atk.x, f.atk.y);
    text(ctx, fl >= 2 ? '☀ Di cahaya: ATK+2 HIT+10' : (fl === 0 ? '☾ Di gelap: HIT-15' : 'Cahaya redup'),
      640, 660, 13.5, fl >= 2 ? '#ffd94d' : '#9fb4d8', 'center', '700');
    drawPortrait(ctx, f.atk, 545, 700, 24);
    drawPortrait(ctx, f.def, 735, 700, 24);
    text(ctx, 'VS', 640, 700, 20, '#ffffff', 'center', '800');
    text(ctx, f.atk.name, 545, 728, 14, '#ffffff', 'center', '700');
    text(ctx, CLASSES[f.def.cls].name, 735, 728, 14, '#ffffff', 'center', '700');
    text(ctx, 'DMG ' + f.f.dmg + '   HIT ' + f.f.hit + '%   CRIT ' + f.f.crit + '%',
      640, 752, 16, '#7ee2a8', 'center', '800');
    text(ctx, f.f.counter ? ('Balasan: DMG ' + f.f.counter.dmg + '  HIT ' + f.f.counter.hit + '%')
      : 'Tanpa serangan balasan', 640, 772, 14, '#ff9a7a', 'center', '700');
  }
  // log
  panel(ctx, 884, 612, 382, 92, 0.72);
  state.log.slice(0, 4).forEach(function (s, i) {
    text(ctx, s, 900, 622 + i * 22, 14.5, i === 0 ? '#ffffff' : '#c4cdd9', 'left', '600');
  });
  // end turn button
  var canEnd = state.phase === 'player' && !state.busy && state.screen === 'play';
  var bg = ctx.createLinearGradient(0, 712, 0, 768);
  bg.addColorStop(0, canEnd ? '#e4572e' : '#6b5a52');
  bg.addColorStop(1, canEnd ? '#b23a1d' : '#4d403a');
  ctx.fillStyle = bg;
  roundRect(ctx, 1075, 712, 177, 56, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,160,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'AKHIRI GILIRAN', 1163, 740, 18, '#ffffff', 'center', '800');
  text(ctx, 'Klik unit → petak biru → musuh merah • nyalakan api unggun!', 640, 790, 13,
    'rgba(255,240,210,0.85)', 'center', '600');
}
function drawBanner(ctx) {
  if (!state.banner || state.bannerT > 2.2) return;
  var t = state.bannerT;
  var a = t < 0.25 ? t / 0.25 : (t > 1.8 ? Math.max(0, (2.2 - t) / 0.4) : 1);
  ctx.save(); ctx.globalAlpha = a;
  var g = ctx.createLinearGradient(0, 300, 0, 420);
  g.addColorStop(0, 'rgba(14,18,28,0)');
  g.addColorStop(0.3, 'rgba(14,18,28,0.82)');
  g.addColorStop(0.7, 'rgba(14,18,28,0.82)');
  g.addColorStop(1, 'rgba(14,18,28,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 300, W, 120);
  ctx.strokeStyle = state.banner.color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(240, 332); ctx.lineTo(1040, 332); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(240, 392); ctx.lineTo(1040, 392); ctx.stroke();
  text(ctx, state.banner.text, 640, 356, 44, state.banner.color, 'center', '800');
  if (state.banner.sub) text(ctx, state.banner.sub, 640, 386, 17, '#f2e8d2', 'center', '600');
  ctx.restore();
}
function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(10,14,24,0.45)'; ctx.fillRect(0, 0, W, H);
  var g = ctx.createLinearGradient(0, 210, 0, 330);
  g.addColorStop(0, '#ffe9b0'); g.addColorStop(0.55, '#ffb347'); g.addColorStop(1, '#e4572e');
  ctx.font = '800 84px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText('PASUKAN SENJA', 643, 268);
  ctx.fillStyle = g; ctx.fillText('PASUKAN SENJA', 640, 264);
  text(ctx, '— EMBERFALL TACTICS —', 640, 326, 24, '#f2e8d2', 'center', '700');
  text(ctx, 'Pimpin 5 pahlawan melawan pasukan bara dalam 3 bab pertempuran taktik.',
    640, 392, 19, '#ffffff', 'center', '600');
  text(ctx, 'Gelap menguatkan musuh — bertarunglah di cahaya lentera dan nyalakan api unggun!',
    640, 424, 17, '#d9e2ee', 'center', '600');
  var pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'KLIK UNTUK MULAI', 640, 510, 30, '#ffd94d', 'center', '800');
  ctx.restore();
  text(ctx, 'Klik unit • petak biru = gerak • musuh merah = serang • ramalan kerusakan tampil sebelum menyerang',
    640, 580, 15, '#c4cdd9', 'center', '600');
}
function drawEnd(ctx) {
  ctx.fillStyle = 'rgba(10,14,24,0.55)'; ctx.fillRect(0, 0, W, H);
  var win = state.screen !== 'lose';
  text(ctx, state.screen === 'campaign-win' ? 'SENJA SELAMAT!' : (win ? 'MENANG!' : 'KALAH'),
    640, 320, 64, win ? '#7ee2a8' : '#ff5e4d', 'center', '800');
  text(ctx, state.screen === 'campaign-win'
    ? 'Panglima Bara tumbang. Padang senja kembali damai.'
    : (win ? state.map.name + ' selesai dalam ' + state.turn + ' giliran.'
           : 'Pasukan senja tumbang di ' + state.map.name + '.'),
    640, 384, 20, '#ffffff', 'center', '600');
  text(ctx, 'Musuh dikalahkan: ' + state.kills, 640, 426, 18, '#ffe9b0', 'center', '700');
  text(ctx, win && state.screen === 'win' ? 'KLIK UNTUK BAB BERIKUTNYA' : 'KLIK UNTUK MAIN LAGI',
    640, 500, 26, '#ffd94d', 'center', '800');
}

function draw(time) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    state.shake *= 0.82; if (state.shake < 0.4) state.shake = 0;
  }
  drawBackdrop(ctx, W, H, time);
  drawGroundPlane(ctx, W, H, time, state.mapIdx);
  drawSceneryBack(ctx, W, H, time, state.mapIdx);
  drawApron(ctx, time);
  // tiles + overlays + props + units in painter order
  var sel = state.sel;
  for (var s = 0; s <= GW + GH - 2; s++) {
    for (var x = 0; x < GW; x++) {
      var y = s - x; if (y < 0 || y >= GH) continue;
      var ch = state.map.grid[y][x];
      drawTile(ctx, ch, x, y, time);
      var p = iso(x, y);
      if (sel && state.reach && state.reach.cost[x + ',' + y] !== undefined
          && sel.side === 'hero' && state.phase === 'player') {
        diamond(ctx, p.x, p.y, TW - 6, TH - 4);
        ctx.fillStyle = 'rgba(64,156,255,0.42)'; ctx.fill();
        ctx.strokeStyle = 'rgba(150,210,255,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      if (state.hover && state.hover.x === x && state.hover.y === y && state.screen === 'play') {
        diamond(ctx, p.x, p.y, TW - 4, TH - 3);
        ctx.strokeStyle = 'rgba(255,240,190,0.95)'; ctx.lineWidth = 2.4; ctx.stroke();
      }
      if (sel && sel.x === x && sel.y === y) {
        var pulse = 1 + Math.sin(time * 5) * 0.05;
        diamond(ctx, p.x, p.y, (TW - 2) * pulse, (TH - 2) * pulse);
        ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
      }
      drawProp(ctx, ch, x, y);
    }
    // units on this diagonal
    state.units.filter(function (u) { return u.hp > 0 && u.x + u.y === s; })
      .forEach(function (u) {
        if (state.targets.indexOf(u) >= 0) {
          var p2 = iso(u.x, u.y);
          diamond(ctx, p2.x, p2.y, TW - 6, TH - 4);
          ctx.fillStyle = CLASSES[sel.cls].heal ? 'rgba(80,220,140,0.45)' : 'rgba(255,70,50,0.45)';
          ctx.fill();
          ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 2; ctx.stroke();
          // bouncing marker
          var my = u.py - 104 + Math.sin(time * 6) * 5;
          ctx.fillStyle = '#ff4d3d';
          ctx.beginPath(); ctx.moveTo(u.px - 9, my - 14); ctx.lineTo(u.px + 9, my - 14);
          ctx.lineTo(u.px, my); ctx.closePath(); ctx.fill();
        }
        drawUnit(ctx, u, time);
      });
  }
  drawBoardBase(ctx, time);
  // darkness + lantern light pools (signature mechanic, visible)
  ctx.fillStyle = 'rgba(16,10,48,0.19)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  state.units.forEach(function (u) {
    if (u.hp <= 0 || u.side !== 'hero') return;
    var r = (u.cls === 'mage' || u.cls === 'healer') ? 190 : 130;
    var lg = ctx.createRadialGradient(u.px, u.py - 26, 8, u.px, u.py - 26, r);
    lg.addColorStop(0, 'rgba(255,200,90,0.31)');
    lg.addColorStop(0.55, 'rgba(255,160,70,0.11)');
    lg.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(u.px, u.py - 16, r, r * 0.58, 0, 0, 7); ctx.fill();
  });
  (state.braziers || []).forEach(function (b) {
    var p = iso(b.x, b.y);
    if (b.lit) {
      var flick = 1 + Math.sin(time * 9 + b.x * 3) * 0.06;
      var lg2 = ctx.createRadialGradient(p.x, p.y - 30, 8, p.x, p.y - 30, 215 * flick);
      lg2.addColorStop(0, 'rgba(255,210,100,0.46)');
      lg2.addColorStop(0.55, 'rgba(255,160,70,0.14)');
      lg2.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = lg2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 18, 215 * flick, 125 * flick, 0, 0, 7); ctx.fill();
    }
  });
  ctx.restore();
  // braziers themselves
  (state.braziers || []).forEach(function (b) {
    var p = iso(b.x, b.y);
    ctx.fillStyle = 'rgba(15,20,16,0.4)';
    ctx.beginPath(); ctx.ellipse(p.x + 6, p.y + 4, 18, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3828'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - 10, p.y + 2); ctx.lineTo(p.x, p.y - 22);
    ctx.moveTo(p.x + 10, p.y + 2); ctx.lineTo(p.x, p.y - 22);
    ctx.moveTo(p.x, p.y + 4); ctx.lineTo(p.x, p.y - 22); ctx.stroke();
    ctx.fillStyle = '#3d3d46';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 24, 15, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a5a64';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 26, 15, 5.5, 0, 0, 7); ctx.fill();
    if (b.lit) {
      for (var fi = 0; fi < 3; fi++) {
        var fh = 26 - fi * 6 + Math.sin(time * 11 + fi * 2.4 + b.x) * 4;
        ctx.fillStyle = ['rgba(255,120,40,0.85)', 'rgba(255,180,70,0.9)', 'rgba(255,230,160,0.95)'][fi];
        ctx.beginPath();
        ctx.moveTo(p.x - 9 + fi * 3, p.y - 27);
        ctx.quadraticCurveTo(p.x - 4 + fi * 2, p.y - 27 - fh * 0.6, p.x + Math.sin(time * 7 + fi) * 3, p.y - 27 - fh);
        ctx.quadraticCurveTo(p.x + 5 - fi * 2, p.y - 27 - fh * 0.6, p.x + 9 - fi * 3, p.y - 27);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#2e2620';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 27, 10, 3.6, 0, 0, 7); ctx.fill();
      text(ctx, 'api unggun', p.x, p.y - 46, 12.5, 'rgba(255,220,160,0.9)', 'center', '700');
    }
  });
  // particles
  state.particles.forEach(function (pt) {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
    ctx.restore();
  });
  drawSceneryFront(ctx, W, H, time, state.mapIdx);
  // floaters
  state.floaters.forEach(function (f) {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    text(ctx, f.text, f.x, f.y - f.t * 46, f.big ? 34 : 24, f.color, 'center', '800');
    ctx.restore();
  });
  ctx.restore();
  // vignette
  var vg = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,8,18,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (state.screen === 'title') drawTitle(ctx, time);
  else {
    drawHUD(ctx, time);
    if (state.screen !== 'play') drawEnd(ctx);
  }
  drawBanner(ctx);
}

var lastT = 0;
function frame(ts) {
  var time = ts / 1000;
  var dt = Math.min(0.05, time - (lastT || time)); lastT = time;
  state.bannerT += dt;
  state.units.forEach(function (u) {
    if (u.tx !== null && u.tx !== undefined) {
      u.px = lerp(u.px, u.tx, Math.min(1, dt * 14));
      u.py = lerp(u.py, u.ty, Math.min(1, dt * 14));
      if (Math.abs(u.px - u.tx) < 1.5 && Math.abs(u.py - u.ty) < 1.5) { u.px = u.tx; u.py = u.ty; u.tx = null; }
    }
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    if (u.swing > 0) { u.swing += dt * 2.6; if (u.swing >= 1) u.swing = 0; }
  });
  state.floaters = state.floaters.filter(function (f) { f.t += dt; return f.t < 1.25; });
  state.particles = state.particles.filter(function (pt) {
    pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 320 * dt;
    return pt.t < pt.life;
  });
  draw(time);
  requestAnimationFrame(frame);
}

// deterministic poses for screenshots: ?pose=1..4
function applyPose(n) {
  state.screen = 'play'; state.started = true;
  if (n === 1) { // cover: knight selected mid-battle, targets + forecast
    newGame(0); state.screen = 'play'; state.turn = 3;
    var knight = state.units[0];
    knight.x = 6; knight.y = 3; var p = iso(6, 3); knight.px = p.x; knight.py = p.y - 6;
    var brute = state.units[5]; brute.x = 7; brute.y = 3;
    var pb = iso(7, 3); brute.px = pb.x; brute.py = pb.y - 6; brute.hp = 26;
    var wolf = state.units[7]; wolf.hp = 14;
    state.units[1].acted = true;
    selectUnit(knight);
    state.targets = targetsFrom(knight, knight.x, knight.y);
    state.forecast = { atk: knight, def: brute, f: forecast(knight, brute) };
    addFloater(brute.px, brute.py - 110, 'CRIT -14', '#ffd94d', true); state.floaters[state.floaters.length-1].t = -0.55;
    burst(brute.px, brute.py - 44, '#ffd94d', 22);
    state.particles.forEach(function (pt) { pt.t = 0.12; });
    logMsg('Arka memukul Raksasa sebesar 14 (KRITIKAL!).');
    logMsg('Sinta memukul Serigala Bara sebesar 8.');
    state.braziers[0].lit = true;
    state.hover = { x: 7, y: 3 };
  } else if (n === 2) { // archer move range on map 2 river
    newGame(1); state.screen = 'play'; state.turn = 2;
    var archer = state.units[1];
    archer.x = 4; archer.y = 3; var p2 = iso(4, 3); archer.px = p2.x; archer.py = p2.y - 6;
    selectUnit(archer);
    logMsg('Sinta di atas jembatan: jangkauan panah 2-3 petak.');
  } else if (n === 3) { // enemy phase banner, mage attack
    newGame(0); state.screen = 'play'; state.turn = 4; state.phase = 'enemy';
    var mage = state.units[2]; mage.hp = 15;
    var dm = state.units[8]; dm.x = 4; dm.y = 5;
    var pd = iso(4, 5); dm.px = pd.x; dm.py = pd.y - 6; dm.swing = 0.45;
    addFloater(mage.px, mage.py - 104, '-9', '#ff7a5e', true); state.floaters[state.floaters.length-1].t = -0.55;
    burst(mage.px, mage.py - 42, '#c77dff', 24);
    state.particles.forEach(function (pt) { pt.t = 0.1; });
    showBanner('FASE MUSUH', 'Giliran 4', '#ff5e4d'); state.bannerT = 0.6;
    logMsg('Penyihir Gelap memukul Bara sebesar 9.');
  } else if (n === 4) { // final map, healer selected, victory near
    newGame(2); state.screen = 'play'; state.turn = 6; state.kills = 6;
    state.units.forEach(function (u, i) { if (u.side === 'foe' && i > 7) u.hp = 0; });
    var healer = state.units[3];
    state.units[0].hp = 13;
    healer.x = 4; healer.y = 6; var ph = iso(4, 6); healer.px = ph.x; healer.py = ph.y - 6;
    selectUnit(healer);
    state.targets = targetsFrom(healer, healer.x, healer.y);
    logMsg('Laras siap menyembuhkan Arka.');
    state.braziers[0].lit = true; state.braziers[1].lit = true;
    logMsg('Panglima Bara masih bertahan di benteng!');
  }
  state.bannerT = n === 3 ? 0.6 : 99;
  if (n !== 3) state.banner = null;
}

function init() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  newGame(0);
  var pose = new URLSearchParams(location.search).get('pose');
  if (pose) applyPose(parseInt(pose, 10));
  canvas.addEventListener('click', function (e) {
    var r = canvas.getBoundingClientRect();
    onClick((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
  });
  canvas.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect();
    onHover((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      if (state.screen !== 'play') onClick(640, 400);
      else if (e.key === ' ') endTurn();
    }
    if (e.key === 'Escape') { state.sel = null; state.reach = null; state.targets = []; }
    var dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (dirs[e.key] && state.screen === 'play') {
      state.cursor.x = Math.max(0, Math.min(GW - 1, state.cursor.x + dirs[e.key][0]));
      state.cursor.y = Math.max(0, Math.min(GH - 1, state.cursor.y + dirs[e.key][1]));
      state.hover = state.cursor;
      e.preventDefault();
    }
    if (e.key === 'Enter' && state.screen === 'play') {
      var p = iso(state.cursor.x, state.cursor.y); onClick(p.x, p.y);
    }
  });
  requestAnimationFrame(frame);
}
window.addEventListener('DOMContentLoaded', init);
