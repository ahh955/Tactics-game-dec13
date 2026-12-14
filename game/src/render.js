// Painterly isometric rendering: sunset battlefield, textured terrain,
// detailed units with soft shadows and rim light.
'use strict';
var TW = 116, TH = 58, OX = 612, OY = 90;
function iso(x, y) { return { x: OX + (x - y) * TW / 2, y: OY + (x + y) * TH / 2 - elevAt(x, y) }; }
function seeded(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function lerp(a, b, t) { return a + (b - a) * t; }
function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function diamond(ctx, cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function drawBackdrop(ctx, W, H, time) {
  var sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1c2f6e'); sky.addColorStop(0.32, '#6a3f9e');
  sky.addColorStop(0.55, '#d94f6d'); sky.addColorStop(0.74, '#f2762e');
  sky.addColorStop(0.9, '#ffb347'); sky.addColorStop(1, '#ffcf7a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun + glow
  var sx = 1050, sy = 150;
  var glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 340);
  glow.addColorStop(0, 'rgba(255,224,150,0.95)');
  glow.addColorStop(0.25, 'rgba(255,150,60,0.5)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 340, sy - 340, 680, 680);
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath(); ctx.arc(sx, sy, 42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,243,200,0.9)';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,190,150,0.5)';
  for (var i = 0; i < 7; i++) {
    var cx = ((seeded(i * 3) * 1400 + time * (4 + i)) % 1500) - 100;
    var cy = 40 + seeded(i * 7) * 150;
    for (var j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(cx + j * 38 - 55, cy + Math.sin(j * 2.1) * 6, 52 - j * 7, 13 - j, 0, 0, 7);
      ctx.fill();
    }
  }
  // mountain layers with haze
  var layers = [
    { base: 330, amp: 150, col: 'rgba(86,62,150,0.6)', seed: 11 },
    { base: 400, amp: 120, col: 'rgba(54,58,122,0.78)', seed: 23 },
    { base: 470, amp: 90, col: 'rgba(24,74,82,0.92)', seed: 37 }
  ];
  layers.forEach(function (L) {
    ctx.fillStyle = L.col; ctx.beginPath(); ctx.moveTo(0, H);
    for (var x = 0; x <= W; x += 40) {
      var y = L.base - Math.abs(Math.sin(x * 0.004 + L.seed)) * L.amp
        - seeded(Math.floor(x / 40) + L.seed) * 36;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  });
  // birds
  ctx.strokeStyle = 'rgba(40,35,55,0.8)'; ctx.lineWidth = 2;
  for (var b = 0; b < 6; b++) {
    var bx = ((seeded(b * 13) * 1300 + time * 22) % 1400) - 60;
    var by = 90 + seeded(b * 17) * 110 + Math.sin(time * 2 + b) * 5;
    var flap = Math.sin(time * 9 + b * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap); ctx.stroke();
  }
  // ground haze
  var hz = ctx.createLinearGradient(0, 430, 0, 620);
  hz.addColorStop(0, 'rgba(242,166,90,0)');
  hz.addColorStop(1, 'rgba(242,166,90,0.20)');
  ctx.fillStyle = hz; ctx.fillRect(0, 430, W, 190);
}

function tileColors(ch, x, y) {
  var v = seeded(x * 31 + y * 57);
  if (ch === 'R') return ['#2fb3e0', '#1f7fb0'];
  if (ch === 'B') return ['#c08d4e', '#96682f'];
  if (ch === 'S') return ['#b4b4c4', '#83839a'];
  if (ch === 'H') return [v > 0.5 ? '#9ccb52' : '#8fc24a', '#679a34'];
  if (ch === 'F') return ['#4f9c3e', '#35702a'];
  if (ch === 'V') return ['#cda95e', '#a37f3a'];
  return [v > 0.5 ? '#92c44e' : '#85ba44', '#619636'];
}

function drawTile(ctx, ch, x, y, time) {
  var p = iso(x, y);
  var cols = tileColors(ch, x, y);
  var elev = elevAt(x, y);
  var depth = Math.max(10, 20 + elev);
  // cast shadow onto lower ground (sun from upper right)
  ctx.fillStyle = 'rgba(16,24,14,' + Math.min(0.2, 0.06 + Math.max(0, elev) * 0.005) + ')';
  diamond(ctx, p.x - 8 - Math.max(0, elev) * 0.35, p.y + depth * 0.6, TW * 0.98, TH * 0.98);
  ctx.fill();
  // slab sides with rock strata (front edges; painter order covers backs)
  var sideL = ch === 'R' ? '#3c5a52' : '#66503a';
  var sideR = ch === 'R' ? '#2f4740' : '#4e3b29';
  ctx.fillStyle = sideL;
  ctx.beginPath();
  ctx.moveTo(p.x - TW / 2, p.y); ctx.lineTo(p.x, p.y + TH / 2);
  ctx.lineTo(p.x, p.y + TH / 2 + depth); ctx.lineTo(p.x - TW / 2, p.y + depth);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = sideR;
  ctx.beginPath();
  ctx.moveTo(p.x + TW / 2, p.y); ctx.lineTo(p.x, p.y + TH / 2);
  ctx.lineTo(p.x, p.y + TH / 2 + depth); ctx.lineTo(p.x + TW / 2, p.y + depth);
  ctx.closePath(); ctx.fill();
  // strata bands + ambient occlusion toward the base
  for (var sb = 1; sb <= 3; sb++) {
    var so = depth * sb / 4;
    ctx.strokeStyle = 'rgba(0,0,0,' + (0.1 + sb * 0.06) + ')'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x - TW / 2, p.y + so); ctx.lineTo(p.x, p.y + TH / 2 + so);
    ctx.lineTo(p.x + TW / 2, p.y + so); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,200,145,0.1)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x - TW / 2, p.y + so + 2.4); ctx.lineTo(p.x, p.y + TH / 2 + so + 2.4);
    ctx.lineTo(p.x + TW / 2, p.y + so + 2.4); ctx.stroke();
  }
  var ao = ctx.createLinearGradient(0, p.y, 0, p.y + TH / 2 + depth);
  ao.addColorStop(0, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = ao;
  ctx.beginPath();
  ctx.moveTo(p.x - TW / 2, p.y); ctx.lineTo(p.x, p.y + TH / 2); ctx.lineTo(p.x + TW / 2, p.y);
  ctx.lineTo(p.x + TW / 2, p.y + depth); ctx.lineTo(p.x, p.y + TH / 2 + depth);
  ctx.lineTo(p.x - TW / 2, p.y + depth); ctx.closePath(); ctx.fill();
  // sunlit top edge highlight
  ctx.strokeStyle = 'rgba(255,214,160,0.5)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - TH / 2); ctx.lineTo(p.x + TW / 2, p.y); ctx.stroke();
  // top
  var g = ctx.createLinearGradient(p.x, p.y - TH / 2, p.x, p.y + TH / 2);
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  diamond(ctx, p.x, p.y, TW, TH); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,25,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  // texture speckles / grass blades
  for (var i = 0; i < 9; i++) {
    var r1 = seeded(x * 91 + y * 47 + i * 13), r2 = seeded(x * 53 + y * 71 + i * 29);
    var gx = p.x + (r1 - 0.5) * TW * 0.72;
    var gy = p.y + (r2 - 0.5) * TH * 0.66;
    if (ch === 'R') {
      ctx.strokeStyle = 'rgba(190,230,250,' + (0.25 + 0.3 * Math.abs(Math.sin(time * 2 + i + x))) + ')';
      ctx.lineWidth = 1.6; ctx.beginPath();
      ctx.moveTo(gx - 7, gy); ctx.quadraticCurveTo(gx, gy - 2.5, gx + 7, gy); ctx.stroke();
    } else if (ch === 'S' || ch === 'B') {
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(gx, gy, 5, 2);
    } else {
      ctx.strokeStyle = 'rgba(46,80,34,0.55)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 1.5, gy - 5, gx + 3.5, gy - 7); ctx.stroke();
      if (r1 > 0.82) { ctx.fillStyle = '#f6d365'; ctx.beginPath(); ctx.arc(gx + 4, gy - 6, 1.8, 0, 7); ctx.fill(); }
    }
  }
  if (ch === 'H') { // hill mound shading
    ctx.fillStyle = 'rgba(255,230,170,0.16)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 30, 11, 0, 0, 7); ctx.fill();
  }
  if (ch === 'B') { // planks
    ctx.strokeStyle = 'rgba(70,50,30,0.6)'; ctx.lineWidth = 2;
    for (var k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(p.x + k * 13 - 20, p.y - 10 + Math.abs(k) * 2);
      ctx.lineTo(p.x + k * 13 + 20, p.y + 10 - Math.abs(k) * 2); ctx.stroke();
    }
  }
}

function drawTree(ctx, cx, cy, s, seed) {
  ctx.fillStyle = 'rgba(16,26,14,0.42)';
  ctx.beginPath(); ctx.ellipse(cx - 22 * s, cy + 6, 34 * s, 8 * s, 0.18, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(16,26,14,0.3)';
  ctx.beginPath(); ctx.ellipse(cx - 44 * s, cy + 11, 24 * s, 6 * s, 0.18, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4030';
  ctx.beginPath();
  ctx.moveTo(cx - 3.4 * s, cy); ctx.lineTo(cx - 1.6 * s, cy - 26 * s);
  ctx.lineTo(cx + 1.6 * s, cy - 26 * s); ctx.lineTo(cx + 3.4 * s, cy);
  ctx.closePath(); ctx.fill();
  var greens = ['#1e6b34', '#27853f', '#33a34c', '#4cc25e'];
  for (var i = 0; i < 4; i++) {
    var w = (30 - i * 5.5) * s, yy = cy - (24 + i * 15) * s;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, yy);
    ctx.quadraticCurveTo(cx - w * 0.2, yy - 13 * s, cx, yy - 24 * s);
    ctx.quadraticCurveTo(cx + w * 0.2, yy - 13 * s, cx + w / 2, yy);
    ctx.quadraticCurveTo(cx, yy + 6 * s, cx - w / 2, yy);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,180,90,0.85)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(cx + 3 * s, cy - 84 * s);
  ctx.quadraticCurveTo(cx + 12 * s, cy - 60 * s, cx + 14 * s, cy - 34 * s); ctx.stroke();
}

function drawProp(ctx, ch, x, y) {
  var p = iso(x, y);
  if (ch === 'F') {
    drawTree(ctx, p.x - 22, p.y + 4, 0.94, x);
    drawTree(ctx, p.x + 18, p.y - 2, 1.14, y);
    drawTree(ctx, p.x + 2, p.y + 11, 0.72, x + y);
  } else if (ch === 'S') {
    // broken stone pillars
    [[-22, 34], [14, 48], [30, 24]].forEach(function (c, i) {
      var cx = p.x + c[0], h = c[1];
      ctx.fillStyle = 'rgba(20,25,30,0.3)';
      ctx.beginPath(); ctx.ellipse(cx + 8, p.y + 6, 13, 4.5, 0, 0, 7); ctx.fill();
      var g = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
      g.addColorStop(0, '#9a9aa2'); g.addColorStop(0.55, '#c4c4ca'); g.addColorStop(1, '#77777f');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 7, p.y + 4 - h, 14, h);
      ctx.fillStyle = '#d5d5da'; ctx.fillRect(cx - 9, p.y + 2 - h, 18, 5);
      ctx.strokeStyle = 'rgba(60,60,70,0.55)'; ctx.lineWidth = 1;
      for (var k = 1; k < 4; k++) {
        ctx.beginPath(); ctx.moveTo(cx - 7, p.y + 4 - h * k / 4);
        ctx.lineTo(cx + 7, p.y + 4 - h * k / 4); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(90,130,70,0.75)';
      ctx.beginPath(); ctx.ellipse(cx - 5, p.y - h + 4, 6, 3, 0.4, 0, 7); ctx.fill();
    });
  } else if (ch === 'V') {
    // village house
    var hx = p.x, hy = p.y + 6;
    ctx.fillStyle = 'rgba(20,30,18,0.35)';
    ctx.beginPath(); ctx.ellipse(hx + 12, hy + 2, 30, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e6d7b8'; ctx.fillRect(hx - 24, hy - 34, 48, 34);
    ctx.fillStyle = '#c9b489'; ctx.fillRect(hx + 8, hy - 34, 16, 34);
    ctx.fillStyle = '#8a4b32';
    ctx.beginPath();
    ctx.moveTo(hx - 30, hy - 32); ctx.lineTo(hx, hy - 56); ctx.lineTo(hx + 30, hy - 32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a35a3c';
    ctx.beginPath();
    ctx.moveTo(hx, hy - 56); ctx.lineTo(hx + 30, hy - 32); ctx.lineTo(hx, hy - 32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a4030'; ctx.fillRect(hx - 6, hy - 22, 12, 22);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(hx - 19, hy - 26, 9, 9); ctx.fillRect(hx + 12, hy - 26, 9, 9);
    ctx.strokeStyle = 'rgba(90,64,48,0.8)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(hx - 19, hy - 26, 9, 9); ctx.strokeRect(hx + 12, hy - 26, 9, 9);
  } else if (ch === 'H') {
    ctx.fillStyle = 'rgba(120,120,125,0.9)';
    ctx.beginPath(); ctx.ellipse(p.x - 24, p.y + 4, 10, 6, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(160,160,165,0.9)';
    ctx.beginPath(); ctx.ellipse(p.x + 26, p.y + 8, 8, 5, -0.2, 0, 7); ctx.fill();
  }
}

function drawUnit(ctx, u, time) {
  var c = CLASSES[u.cls];
  var px = u.px, py = u.py;
  var bob = Math.sin(time * 2.4 + u.seed) * 1.6;
  var done = u.side === 'hero' && u.acted;
  ctx.save();
  if (done) ctx.globalAlpha = 0.62;
  // shadow
  ctx.fillStyle = 'rgba(14,22,12,0.4)';
  ctx.beginPath(); ctx.ellipse(px - 20, py + 7, 34, 8.5, 0.16, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(14,22,12,0.28)';
  ctx.beginPath(); ctx.ellipse(px - 44, py + 12, 22, 6, 0.16, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(18,26,16,0.45)';
  ctx.beginPath(); ctx.ellipse(px + 4, py + 3, 20, 7, 0, 0, 7); ctx.fill();
  var big = ((u.cls === 'brute' || u.cls === 'warlord') ? 1.22 : 1) * 1.16;
  ctx.translate(px, py + bob); ctx.scale(u.face * big, big);
  var hurt = u.flash > 0;
  var cloak = hurt ? '#ff6b5e' : c.cloak;
  // cloak / robe body
  var bg = ctx.createLinearGradient(-14, -46, 14, 0);
  bg.addColorStop(0, shade(cloak, 1.25)); bg.addColorStop(0.55, cloak);
  bg.addColorStop(1, shade(cloak, 0.62));
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-15, -26, -8, -42);
  ctx.lineTo(8, -42); ctx.quadraticCurveTo(15, -26, 13, 0);
  ctx.quadraticCurveTo(0, 4, -13, 0); ctx.fill();
  // chest armor / sash
  ctx.fillStyle = hurt ? '#ffd0c8' : c.armor;
  ctx.beginPath();
  ctx.moveTo(-8, -42); ctx.lineTo(8, -42); ctx.lineTo(6, -24); ctx.lineTo(-6, -24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.trim; ctx.fillRect(-7, -26, 14, 3.4);
  ctx.beginPath(); ctx.arc(0, -34, 3.4, 0, 7); ctx.fill();
  // belt + skirt plates
  ctx.fillStyle = shade(c.cloak, 0.7);
  for (var i = -1; i <= 1; i++) ctx.fillRect(i * 7 - 3, -21, 6, 9);
  // arms
  ctx.strokeStyle = shade(cloak, 0.92); ctx.lineWidth = 6.4; ctx.lineCap = 'round';
  var swing = u.swing > 0 ? Math.sin(u.swing * Math.PI) * 26 : 0;
  ctx.beginPath(); ctx.moveTo(7, -39);
  ctx.lineTo(15 + swing * 0.5, -27 - swing * 0.55); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -39); ctx.lineTo(-14, -26); ctx.stroke();
  ctx.fillStyle = c.skin;
  ctx.beginPath(); ctx.arc(15 + swing * 0.5, -27 - swing * 0.55, 3.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-14, -26, 3.6, 0, 7); ctx.fill();
  // weapon in right hand
  var hx = 15 + swing * 0.5, hy = -27 - swing * 0.55;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.5 - swing * 0.045);
  if (c.weapon === 'sword' || c.weapon === 'axe') {
    ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-1.6, -3, 3.2, 10);
    ctx.fillStyle = c.trim; ctx.fillRect(-5, -5, 10, 3);
    var sg = ctx.createLinearGradient(0, -34, 0, -4);
    sg.addColorStop(0, '#f4f8fc'); sg.addColorStop(1, '#9fb2c2');
    ctx.fillStyle = sg;
    if (c.weapon === 'sword') {
      ctx.beginPath(); ctx.moveTo(-2.6, -5); ctx.lineTo(0, -36); ctx.lineTo(2.6, -5); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillRect(-1.6, -34, 3.2, 30);
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(16, -28, 13, -14);
      ctx.quadraticCurveTo(6, -20, 0, -18); ctx.closePath(); ctx.fill();
    }
  } else if (c.weapon === 'lance') {
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(14, -38); ctx.stroke();
    ctx.fillStyle = '#e8f0f6';
    ctx.beginPath(); ctx.moveTo(11, -34); ctx.lineTo(18, -46); ctx.lineTo(17, -31); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.beginPath(); ctx.moveTo(12, -32); ctx.lineTo(24, -27); ctx.lineTo(13, -24); ctx.closePath(); ctx.fill();
  } else if (c.weapon === 'bow') {
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(4, -8, 19, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = 1.1;
    var bowTop = { x: 4 + 19 * Math.cos(-1.25), y: -8 + 19 * Math.sin(-1.25) };
    var bowBot = { x: 4 + 19 * Math.cos(1.25), y: -8 + 19 * Math.sin(1.25) };
    ctx.beginPath(); ctx.moveTo(bowTop.x, bowTop.y); ctx.lineTo(bowBot.x, bowBot.y); ctx.stroke();
  } else if (c.weapon === 'staff' || c.weapon === 'rod') {
    ctx.strokeStyle = '#5f4630'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(3, -36); ctx.stroke();
    var orbCol = c.weapon === 'staff' ? (u.side === 'hero' ? '#ffb347' : '#c77dff') : '#7ee2a8';
    var og = ctx.createRadialGradient(3, -40, 1, 3, -40, 13);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, orbCol); og.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(3, -40, 13, 0, 7); ctx.fill();
    ctx.fillStyle = orbCol; ctx.beginPath(); ctx.arc(3, -40, 4.6, 0, 7); ctx.fill();
  } else if (c.weapon === 'club') {
    ctx.fillStyle = '#6e5238';
    ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(3, 4); ctx.lineTo(7, -30);
    ctx.quadraticCurveTo(0, -36, -7, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6b4a'; ctx.beginPath(); ctx.arc(-2, -20, 2.4, 0, 7); ctx.arc(3, -12, 2, 0, 7); ctx.fill();
  } else if (c.weapon === 'fang') {
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(13, -8); ctx.lineTo(2, -13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(11, 6); ctx.lineTo(1, 9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // shield for knight / warlord
  if (u.cls === 'knight' || u.cls === 'warlord') {
    var shg = ctx.createLinearGradient(-22, -40, -8, -12);
    shg.addColorStop(0, shade(c.armor, 1.2)); shg.addColorStop(1, shade(c.armor, 0.7));
    ctx.fillStyle = shg;
    ctx.beginPath();
    ctx.moveTo(-21, -40); ctx.lineTo(-8, -40); ctx.lineTo(-8, -24);
    ctx.quadraticCurveTo(-14, -14, -21, -24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c.trim; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = c.trim; ctx.beginPath(); ctx.arc(-14.5, -30, 3.6, 0, 7); ctx.fill();
  }
  // head
  ctx.fillStyle = hurt ? '#ffd9d2' : c.skin;
  ctx.beginPath(); ctx.arc(0, -50, 8.6, 0, 7); ctx.fill();
  // face
  ctx.fillStyle = '#2c2320';
  ctx.beginPath(); ctx.arc(3.4, -50.5, 1.25, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,35,0.8)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(3, -45.5); ctx.lineTo(6.4, -45.8); ctx.stroke();
  // headgear per class
  if (u.cls === 'knight' || u.cls === 'lancer' || u.cls === 'warlord') {
    var hg = ctx.createLinearGradient(-9, -60, 9, -46);
    hg.addColorStop(0, shade(c.armor, 1.3)); hg.addColorStop(1, shade(c.armor, 0.75));
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(0, -52, 9.4, Math.PI, 0); ctx.lineTo(9.4, -47); ctx.lineTo(-9.4, -47);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.trim; ctx.fillRect(-9.4, -49, 18.8, 2.6);
    if (u.cls !== 'lancer') { // plume
      ctx.strokeStyle = u.cls === 'warlord' ? '#c0392b' : '#e4572e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2, -60);
      ctx.quadraticCurveTo(-13, -66, -17, -54); ctx.stroke();
    }
  } else if (u.cls === 'archer' || u.cls === 'goblin' || u.cls === 'darkmage' || u.cls === 'mage') {
    ctx.fillStyle = shade(cloak, 0.88);
    ctx.beginPath();
    ctx.moveTo(-9.5, -44); ctx.quadraticCurveTo(-10, -62, 0, -63);
    ctx.quadraticCurveTo(10, -62, 9.5, -44);
    ctx.quadraticCurveTo(4, -56, -2, -56.5);
    ctx.quadraticCurveTo(-8, -56, -9.5, -44); ctx.fill();
    if (u.cls === 'mage' || u.cls === 'darkmage') {
      ctx.fillStyle = c.trim; ctx.beginPath(); ctx.arc(0, -60, 2.2, 0, 7); ctx.fill();
    }
    if (u.cls === 'goblin') { // ears
      ctx.fillStyle = c.skin;
      ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(-17, -56); ctx.lineTo(-8, -47); ctx.closePath(); ctx.fill();
    }
  } else if (u.cls === 'healer') {
    ctx.fillStyle = '#7a4a2e';
    ctx.beginPath(); ctx.arc(0, -53, 9, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-9, -54, 4, 14);
    ctx.fillStyle = c.trim; ctx.fillRect(-9, -58.5, 18, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(-1.2, -58.2, 2.4, 2.4);
  } else if (u.cls === 'brute') {
    ctx.fillStyle = '#3a2e26';
    ctx.beginPath(); ctx.arc(0, -54, 9.2, Math.PI, 0); ctx.fill();
    ctx.fillRect(-9.2, -55, 3.4, 10);
  } else if (u.cls === 'wolf') {
    ctx.fillStyle = shade(c.cloak, 1.05);
    ctx.beginPath(); ctx.moveTo(-7, -57); ctx.lineTo(-4, -67); ctx.lineTo(0, -58); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(6, -67); ctx.lineTo(9, -56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath(); ctx.ellipse(6, -46, 5.5, 3.6, 0, 0, 7); ctx.fill();
  }
  // rim light (sunset from right)
  ctx.strokeStyle = 'rgba(255,190,120,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(8.5, -56);
  ctx.quadraticCurveTo(14, -34, 12.5, -8); ctx.stroke();
  ctx.restore();
  // team banner dot + HP bar
  var bw = 46, bx = px - bw / 2, by = py - 80 * big + bob;
  ctx.fillStyle = 'rgba(12,16,22,0.78)';
  roundRect(ctx, bx - 2, by - 2, bw + 4, 9, 4); ctx.fill();
  var frac = Math.max(0, u.hp / u.maxhp);
  ctx.fillStyle = u.side === 'hero' ? '#57d977' : '#ff5e4d';
  if (frac < 0.32) ctx.fillStyle = '#ffb02e';
  roundRect(ctx, bx, by, bw * frac, 5, 2.5); ctx.fill();
  ctx.fillStyle = u.side === 'hero' ? '#ffd94d' : '#ff4d4d';
  ctx.beginPath(); ctx.arc(bx - 7, by + 2.5, 4, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------- elevation: the field is dimensional, not flat ----------
var CURGRID = null;
function setGrid(g) { CURGRID = g; }
function elevAt(x, y) {
  if (!CURGRID || !CURGRID[y]) return 0;
  var ch = CURGRID[y][x];
  if (ch === 'H') return 30;
  if (ch === 'S') return 18;
  if (ch === 'F') return 11;
  if (ch === 'V') return 9;
  if (ch === 'B') return 7;
  if (ch === 'R') return -18;
  var v = seeded(x * 17 + y * 41);
  return v > 0.72 ? 10 : (v > 0.4 ? 5 : 0);
}
function isoBase(x, y) { return { x: OX + (x - y) * TW / 2, y: OY + (x + y) * TH / 2 }; }

// ---------- scenery around the arena ----------
function pineSil(ctx, cx, cy, s, col) {
  ctx.fillStyle = col;
  ctx.fillRect(cx - 2 * s, cy - 14 * s, 4 * s, 14 * s);
  for (var i = 0; i < 4; i++) {
    var w = (34 - i * 6.5) * s, yy = cy - (12 + i * 16) * s;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, yy); ctx.lineTo(cx, yy - 26 * s); ctx.lineTo(cx + w / 2, yy);
    ctx.quadraticCurveTo(cx, yy + 5 * s, cx - w / 2, yy); ctx.fill();
  }
}
function houseSil(ctx, cx, cy, s, wall, roof, time, seed) {
  ctx.fillStyle = 'rgba(15,20,16,0.4)';
  ctx.beginPath(); ctx.ellipse(cx + 10 * s, cy + 2, 34 * s, 8 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(cx - 26 * s, cy - 36 * s, 52 * s, 36 * s);
  ctx.fillStyle = shade(wall, 0.78); ctx.fillRect(cx + 10 * s, cy - 36 * s, 16 * s, 36 * s);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(cx - 33 * s, cy - 34 * s); ctx.lineTo(cx, cy - 62 * s); ctx.lineTo(cx + 33 * s, cy - 34 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(roof, 1.18);
  ctx.beginPath();
  ctx.moveTo(cx, cy - 62 * s); ctx.lineTo(cx + 33 * s, cy - 34 * s); ctx.lineTo(cx, cy - 34 * s);
  ctx.closePath(); ctx.fill();
  // chimney + smoke
  ctx.fillStyle = '#6e5a4a'; ctx.fillRect(cx + 13 * s, cy - 58 * s, 7 * s, 16 * s);
  for (var i = 0; i < 3; i++) {
    var t = (time * 0.14 + i / 3 + seed) % 1;
    ctx.fillStyle = 'rgba(235,225,220,' + (0.34 * (1 - t)) + ')';
    ctx.beginPath();
    ctx.arc(cx + 16 * s + t * 22 * s, cy - 62 * s - t * 34 * s, (4 + t * 9) * s, 0, 7); ctx.fill();
  }
  // lit windows flicker
  var fl = 0.85 + Math.sin(time * 7 + seed * 9) * 0.15;
  ctx.fillStyle = 'rgba(255,205,110,' + fl + ')';
  ctx.fillRect(cx - 19 * s, cy - 27 * s, 9 * s, 10 * s);
  ctx.fillRect(cx + 11 * s, cy - 27 * s, 9 * s, 10 * s);
  ctx.strokeStyle = 'rgba(80,55,35,0.9)'; ctx.lineWidth = 1.4 * s;
  ctx.strokeRect(cx - 19 * s, cy - 27 * s, 9 * s, 10 * s);
  ctx.strokeRect(cx + 11 * s, cy - 27 * s, 9 * s, 10 * s);
  ctx.fillStyle = '#4c3626'; ctx.fillRect(cx - 5 * s, cy - 22 * s, 11 * s, 22 * s);
}
function torchPost(ctx, cx, cy, s, time, seed) {
  ctx.strokeStyle = '#4a3524'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 44 * s); ctx.stroke();
  ctx.fillStyle = '#33333c';
  ctx.beginPath(); ctx.ellipse(cx, cy - 46 * s, 8 * s, 4 * s, 0, 0, 7); ctx.fill();
  var fl = 1 + Math.sin(time * 10 + seed * 7) * 0.14;
  var g = ctx.createRadialGradient(cx, cy - 54 * s, 2, cx, cy - 54 * s, 52 * s * fl);
  g.addColorStop(0, 'rgba(255,214,140,0.75)');
  g.addColorStop(0.4, 'rgba(255,160,70,0.28)');
  g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy - 54 * s, 52 * s * fl, 0, 7); ctx.fill();
  for (var i = 0; i < 3; i++) {
    var fh = (22 - i * 5) * s * fl;
    ctx.fillStyle = ['rgba(255,120,40,0.9)', 'rgba(255,180,70,0.92)', 'rgba(255,232,170,0.96)'][i];
    ctx.beginPath();
    ctx.moveTo(cx - (6 - i * 1.6) * s, cy - 47 * s);
    ctx.quadraticCurveTo(cx, cy - 47 * s - fh, cx + Math.sin(time * 8 + i + seed) * 2.4 * s, cy - 47 * s - fh * 1.25);
    ctx.quadraticCurveTo(cx + (6 - i * 1.6) * s, cy - 47 * s - fh * 0.5, cx + (6 - i * 1.6) * s, cy - 47 * s);
    ctx.closePath(); ctx.fill();
  }
}
function bannerPole(ctx, cx, cy, s, col, time, seed) {
  ctx.strokeStyle = '#4a3524'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 96 * s); ctx.stroke();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(cx, cy - 99 * s, 4 * s, 0, 7); ctx.fill();
  var wave = Math.sin(time * 3.2 + seed * 5) * 4 * s;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 96 * s);
  ctx.quadraticCurveTo(cx + 20 * s, cy - 92 * s + wave, cx + 38 * s, cy - 86 * s + wave * 1.6);
  ctx.lineTo(cx + 30 * s, cy - 66 * s + wave);
  ctx.lineTo(cx + 38 * s, cy - 50 * s + wave * 1.4);
  ctx.quadraticCurveTo(cx + 18 * s, cy - 56 * s + wave, cx, cy - 52 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.95)';
  ctx.beginPath(); ctx.arc(cx + 13 * s, cy - 74 * s + wave * 0.7, 6 * s, 0, 7); ctx.fill();
}
function rockCluster(ctx, cx, cy, s, seed) {
  [[0, 0, 30, 20], [-26, 4, 20, 14], [24, 5, 22, 15], [6, -12, 18, 14]].forEach(function (r, i) {
    var g = ctx.createLinearGradient(cx + (r[0] - r[2]) * s, cy, cx + (r[0] + r[2]) * s, cy);
    g.addColorStop(0, '#565660'); g.addColorStop(0.55, '#8b8b94'); g.addColorStop(1, '#45454e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx + (r[0] - r[2]) * s, cy + r[1] * s);
    ctx.lineTo(cx + (r[0] - r[2] * 0.35) * s, cy + (r[1] - r[3]) * s);
    ctx.lineTo(cx + (r[0] + r[2] * 0.45) * s, cy + (r[1] - r[3] * 0.8) * s);
    ctx.lineTo(cx + (r[0] + r[2]) * s, cy + r[1] * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,130,0.4)'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(cx + (r[0] + r[2] * 0.45) * s, cy + (r[1] - r[3] * 0.8) * s);
    ctx.lineTo(cx + r[2] * s + cx * 0, cy + r[1] * s); ctx.stroke();
  });
}
function drawSceneryBack(ctx, W, H, time, mapIdx) {
  // god rays from sun
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (var i = 0; i < 5; i++) {
    var a = 2.25 + i * 0.17 + Math.sin(time * 0.12 + i) * 0.012;
    var g = ctx.createLinearGradient(1050, 150, 1050 + Math.cos(a) * 900, 150 + Math.sin(a) * 900);
    g.addColorStop(0, 'rgba(255,190,110,0.13)'); g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(1050, 150);
    ctx.lineTo(1050 + Math.cos(a - 0.035) * 900, 150 + Math.sin(a - 0.035) * 900);
    ctx.lineTo(1050 + Math.cos(a + 0.035) * 900, 150 + Math.sin(a + 0.035) * 900);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // castle silhouette left horizon
  var cx0 = 118, cy0 = 402;
  ctx.fillStyle = 'rgba(44,46,74,0.92)';
  ctx.fillRect(cx0 - 58, cy0 - 92, 116, 92);
  ctx.fillRect(cx0 - 76, cy0 - 138, 30, 138); ctx.fillRect(cx0 + 46, cy0 - 126, 30, 126);
  ctx.fillRect(cx0 - 16, cy0 - 168, 34, 168);
  [[-76, -138, 30], [46, -126, 30], [-16, -168, 34]].forEach(function (t) {
    ctx.beginPath();
    ctx.moveTo(cx0 + t[0] - 5, cy0 + t[1]); ctx.lineTo(cx0 + t[0] + t[2] / 2, cy0 + t[1] - 34);
    ctx.lineTo(cx0 + t[0] + t[2] + 5, cy0 + t[1]); ctx.closePath(); ctx.fill();
  });
  for (var b = 0; b < 7; b++) ctx.fillRect(cx0 - 56 + b * 17, cy0 - 102, 10, 12);
  ctx.fillStyle = 'rgba(255,205,110,0.95)';
  [[-64, -112], [58, -100], [0, -140], [-30, -64], [26, -58], [-2, -96]].forEach(function (wpos, i) {
    if (Math.sin(time * 2 + i * 3) > -0.85) ctx.fillRect(cx0 + wpos[0], cy0 + wpos[1], 6, 9);
  });
  bannerPole(ctx, cx0 + 1, cy0 - 196, 0.62, '#8e2f35', time, 3);
  // waterfall + river right horizon
  var wx = 1172;
  var wg = ctx.createLinearGradient(wx, 300, wx, 560);
  wg.addColorStop(0, 'rgba(190,225,245,0.85)'); wg.addColorStop(1, 'rgba(110,170,205,0.55)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(wx - 17, 308); ctx.quadraticCurveTo(wx - 8, 430, wx - 30, 548);
  ctx.lineTo(wx + 34, 548); ctx.quadraticCurveTo(wx + 12, 430, wx + 17, 308);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  for (var s2 = 0; s2 < 5; s2++) {
    var off = ((time * 130 + s2 * 53) % 230);
    ctx.beginPath();
    ctx.moveTo(wx - 10 + s2 * 6, 318 + off);
    ctx.lineTo(wx - 13 + s2 * 7, 348 + off); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.5)';
  ctx.beginPath(); ctx.ellipse(wx + 2, 552, 52, 13, 0, 0, 7); ctx.fill();
  rockCluster(ctx, wx - 34, 330, 0.9, 5); rockCluster(ctx, wx + 40, 356, 0.7, 6);
  // village houses in margins
  houseSil(ctx, 96, 512, 1.02, '#e2d0ac', '#7c4430', time, 1);
  houseSil(ctx, 196, 548, 0.78, '#d8c49c', '#6e4a34', time, 2);
  if (mapIdx !== 2) houseSil(ctx, 1146, 640, 0.84, '#e2d0ac', '#7c4430', time, 4);
  // pine forest framing both sides (parallax rows)
  var rows = [
    { col: 'rgba(26,84,66,0.88)', s: 0.72, y: 452 },
    { col: 'rgba(18,74,48,0.96)', s: 0.95, y: 500 },
    { col: '#14532e', s: 1.22, y: 562 }
  ];
  rows.forEach(function (row, ri) {
    for (var i = 0; i < 6; i++) {
      var lx = 8 + i * 44 + seeded(ri * 31 + i * 7) * 22;
      pineSil(ctx, lx, row.y + seeded(i * 13 + ri) * 26, row.s * (0.85 + seeded(i + ri * 9) * 0.4), row.col);
      var rx = 1272 - i * 42 - seeded(ri * 41 + i * 11) * 20;
      if (rx > 1080) pineSil(ctx, rx, row.y - 16 + seeded(i * 17 + ri) * 24, row.s * (0.85 + seeded(i * 3 + ri) * 0.4), row.col);
    }
  });
  // banners flanking the board top corners
  bannerPole(ctx, 252, 392, 0.92, '#24507e', time, 1);
  bannerPole(ctx, 1044, 448, 0.92, '#8e2f35', time, 2);
  // depth fog bands
  [452, 528].forEach(function (fy, i) {
    var fg = ctx.createLinearGradient(0, fy - 26, 0, fy + 30);
    fg.addColorStop(0, 'rgba(250,205,165,0)');
    fg.addColorStop(0.5, 'rgba(250,205,165,' + (0.13 - i * 0.04) + ')');
    fg.addColorStop(1, 'rgba(250,205,165,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, fy - 26, W, 56);
  });
}
// ---------- grounded landscape: board sits IN the terrain ----------
function drawGroundPlane(ctx, W, H, time, mapIdx) {
  // meadow plane from the horizon (behind the board) to the bottom edge
  var horizon = 428;
  var g = ctx.createLinearGradient(0, horizon - 30, 0, H);
  g.addColorStop(0, '#93ad54'); g.addColorStop(0.22, '#6f9c46');
  g.addColorStop(0.55, '#477a38'); g.addColorStop(1, '#26502c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, horizon + 14);
  for (var x = 0; x <= W; x += 64) {
    ctx.lineTo(x, horizon + Math.sin(x * 0.006 + 2) * 13 + seeded(x) * 7);
  }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // warm dusk light wash, stronger toward the sun side
  var wash = ctx.createLinearGradient(0, horizon, W, H);
  wash.addColorStop(0, 'rgba(60,50,90,0.20)');
  wash.addColorStop(0.6, 'rgba(242,166,90,0.05)');
  wash.addColorStop(1, 'rgba(255,150,60,0.24)');
  ctx.fillStyle = wash; ctx.fillRect(0, horizon - 20, W, H - horizon + 20);
  // distant field patches (perspective bands)
  for (var i = 0; i < 26; i++) {
    var px = seeded(i * 31) * W, py = horizon + 16 + seeded(i * 47) * 150;
    var pw = 90 + seeded(i * 13) * 220, ph = 8 + (py - horizon) * 0.09;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(150,140,84,0.20)'
      : (i % 3 === 1 ? 'rgba(52,84,44,0.25)' : 'rgba(120,150,80,0.18)');
    ctx.beginPath(); ctx.ellipse(px, py, pw, ph, 0, 0, 7); ctx.fill();
  }
  // dirt path winding from the board front corner to the bottom edge
  ctx.strokeStyle = 'rgba(146,116,78,0.85)'; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(744, 578);
  ctx.quadraticCurveTo(700, 660, 756, 730);
  ctx.quadraticCurveTo(790, 772, 776, 812);
  ctx.lineWidth = 44; ctx.stroke();
  ctx.strokeStyle = 'rgba(172,140,96,0.8)'; ctx.lineWidth = 30; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,94,62,0.55)'; ctx.lineWidth = 3;
  [-11, 11].forEach(function (o) {
    ctx.beginPath();
    ctx.moveTo(744 + o, 582);
    ctx.quadraticCurveTo(700 + o, 660, 756 + o, 730);
    ctx.quadraticCurveTo(790 + o, 772, 776 + o, 812);
    ctx.stroke();
  });
  // river continuing from the waterfall to the bottom-right corner
  var rg = ctx.createLinearGradient(1150, 540, 1180, H);
  rg.addColorStop(0, 'rgba(120,185,215,0.9)');
  rg.addColorStop(1, 'rgba(58,110,145,0.95)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(1128, 546);
  ctx.quadraticCurveTo(1112, 650, 1052, 812);
  ctx.lineTo(1286, 812);
  ctx.quadraticCurveTo(1236, 660, 1218, 546);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,242,252,0.5)'; ctx.lineWidth = 2.2;
  for (var r = 0; r < 9; r++) {
    var ry = 566 + r * 27 + Math.sin(time * 1.8 + r * 2.2) * 3;
    var rx = 1174 - (ry - 546) * 0.24 + seeded(r * 19) * 44 - 22;
    ctx.beginPath();
    ctx.moveTo(rx - 22, ry); ctx.quadraticCurveTo(rx, ry - 4, rx + 22, ry); ctx.stroke();
  }
  // meadow texture: grass tufts + stones, denser/larger in front
  for (var t = 0; t < 240; t++) {
    var tx = seeded(t * 23 + 5) * W;
    var ty = horizon + 22 + Math.pow(seeded(t * 37 + 9), 1.35) * (H - horizon - 26);
    var sc = 0.5 + (ty - horizon) / (H - horizon) * 1.15;
    if (seeded(t * 41) > 0.86) {
      ctx.fillStyle = 'rgba(140,138,132,0.55)';
      ctx.beginPath(); ctx.ellipse(tx, ty, 5 * sc, 2.6 * sc, 0.2, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(58,96,46,' + (0.35 + sc * 0.3) + ')';
      ctx.lineWidth = 1.5 * sc;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + 2 * sc, ty - 7 * sc, tx + 5 * sc, ty - 11 * sc); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx + 3 * sc, ty);
      ctx.quadraticCurveTo(tx + 2 * sc, ty - 6 * sc, tx - 2 * sc, ty - 10 * sc); ctx.stroke();
    }
  }
}

function drawApron(ctx, time) {
  // iso terrain continuing the board plane outward on every side,
  // fading into the meadow so there is no floating underside
  for (var s = -12; s <= 34; s++) {
    for (var x = -7; x <= 17; x++) {
      var y = s - x;
      if (y < -7 || y > 17) continue;
      if (x >= 0 && x <= 9 && y >= 0 && y <= 7) continue; // the board itself
      var dist = Math.max(-x, x - 9, -y, y - 7, 0);
      if (dist > 5) continue;
      var p = isoBase(x, y);
      if (p.y < 308 || p.y > 872 || p.x < -90 || p.x > 1370) continue;
      var elev = seeded(x * 17 + y * 41) * 5 - dist * 1.1;
      var cy = p.y - elev;
      var alpha = dist <= 2 ? 1 : (dist === 3 ? 0.82 : (dist === 4 ? 0.58 : 0.36));
      ctx.save(); ctx.globalAlpha = alpha;
      // water continues out of a river edge tile
      var cx = Math.max(0, Math.min(9, x)), cyy = Math.max(0, Math.min(7, y));
      var edgeCh = CURGRID && CURGRID[cyy] ? CURGRID[cyy][cx] : '.';
      var isWater = edgeCh === 'R' && (x === cx || y === cyy);
      var v = seeded(x * 31 + y * 57);
      var top, side;
      if (isWater) { top = '#2fb3e0'; side = '#1f7fb0'; }
      else if (v > 0.93) { top = '#8f7c52'; side = '#6f5f3e'; }      // dirt patch
      else if (v > 0.8) { top = '#4f9c3e'; side = '#35702a'; }       // forest floor
      else { top = v > 0.45 ? '#82b44a' : '#76a842'; side = '#548232'; }
      var depth = 8;
      ctx.fillStyle = shade(side, 0.88);
      ctx.beginPath();
      ctx.moveTo(p.x - TW / 2, cy); ctx.lineTo(p.x, cy + TH / 2);
      ctx.lineTo(p.x, cy + TH / 2 + depth); ctx.lineTo(p.x - TW / 2, cy + depth);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(side, 0.76);
      ctx.beginPath();
      ctx.moveTo(p.x + TW / 2, cy); ctx.lineTo(p.x, cy + TH / 2);
      ctx.lineTo(p.x, cy + TH / 2 + depth); ctx.lineTo(p.x + TW / 2, cy + depth);
      ctx.closePath(); ctx.fill();
      var g = ctx.createLinearGradient(p.x, cy - TH / 2, p.x, cy + TH / 2);
      g.addColorStop(0, top); g.addColorStop(1, side);
      diamond(ctx, p.x, cy, TW + 2, TH + 1); ctx.fillStyle = g; ctx.fill();
      // texture
      for (var i = 0; i < 6; i++) {
        var r1 = seeded(x * 91 + y * 47 + i * 13), r2 = seeded(x * 53 + y * 71 + i * 29);
        var gx = p.x + (r1 - 0.5) * TW * 0.7, gy = cy + (r2 - 0.5) * TH * 0.62;
        if (isWater) {
          ctx.strokeStyle = 'rgba(190,230,250,' + (0.22 + 0.28 * Math.abs(Math.sin(time * 2 + i + x))) + ')';
          ctx.lineWidth = 1.5; ctx.beginPath();
          ctx.moveTo(gx - 7, gy); ctx.quadraticCurveTo(gx, gy - 2.5, gx + 7, gy); ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(46,80,34,0.5)'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + 1.5, gy - 5, gx + 3.5, gy - 7); ctx.stroke();
        }
      }
      // scattered pines on the apron, away from the board edge
      if (!isWater && dist >= 2 && seeded(x * 67 + y * 83) > 0.82) {
        drawTree(ctx, p.x, cy + 8, 0.66 + seeded(x + y * 3) * 0.4, x);
      }
      ctx.restore();
    }
  }
}

function drawBoardBase(ctx, time) {
  // dirt path over the apron, from the board front corner off-screen
  ctx.strokeStyle = 'rgba(146,116,78,0.75)'; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(744, 584);
  ctx.quadraticCurveTo(702, 662, 756, 732);
  ctx.quadraticCurveTo(790, 774, 776, 814);
  ctx.lineWidth = 40; ctx.stroke();
  ctx.strokeStyle = 'rgba(172,140,96,0.65)'; ctx.lineWidth = 27; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,94,62,0.45)'; ctx.lineWidth = 3;
  [-10, 10].forEach(function (o) {
    ctx.beginPath();
    ctx.moveTo(744 + o, 588);
    ctx.quadraticCurveTo(702 + o, 662, 756 + o, 732);
    ctx.quadraticCurveTo(790 + o, 774, 776 + o, 814);
    ctx.stroke();
  });
  // talus, grass and dirt where the board's front faces meet the ground
  var edges = [];
  var x, y;
  for (x = 0; x <= 9; x++) edges.push([x, 7]);
  for (y = 0; y <= 6; y++) edges.push([9, y]);
  edges.forEach(function (e, idx) {
    var p = iso(e[0], e[1]);
    var depth = Math.max(10, 20 + elevAt(e[0], e[1]));
    var by = p.y + TH / 2 + depth;
    // soft contact shadow hugging the base (no gap, no hover)
    ctx.fillStyle = 'rgba(18,28,16,0.34)';
    ctx.beginPath(); ctx.ellipse(p.x - 8, by + 5, TW * 0.52, 10, 0, 0, 7); ctx.fill();
    // dirt mound against the face
    ctx.fillStyle = 'rgba(110,88,58,0.75)';
    ctx.beginPath(); ctx.ellipse(p.x, by + 2, TW * 0.42, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(128,104,68,0.7)';
    ctx.beginPath(); ctx.ellipse(p.x - 12, by - 1, TW * 0.3, 6.5, 0, 0, 7); ctx.fill();
    // rocks + grass tufts spilling over the seam
    for (var i = 0; i < 5; i++) {
      var r1 = seeded(idx * 43 + i * 17), r2 = seeded(idx * 29 + i * 11);
      var gx = p.x + (r1 - 0.5) * TW * 0.92, gy = by - 4 + r2 * 12;
      if (r2 > 0.72) {
        ctx.fillStyle = 'rgba(138,136,130,0.9)';
        ctx.beginPath(); ctx.ellipse(gx, gy, 6 + r1 * 6, 3.5 + r2 * 3, r1, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(190,188,182,0.8)';
        ctx.beginPath(); ctx.ellipse(gx - 2, gy - 2, 3.4, 1.8, r1, 0, 7); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(84,140,60,0.92)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx, gy + 4);
        ctx.quadraticCurveTo(gx + 2, gy - 6, gx + 6, gy - 11); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gx + 4, gy + 4);
        ctx.quadraticCurveTo(gx + 3, gy - 5, gx - 2, gy - 9); ctx.stroke();
      }
    }
  });
}
function drawSceneryFront(ctx, W, H, time, mapIdx) {
  // camp props bottom-left margin
  var tx = 128, ty = 668;
  ctx.fillStyle = '#7a5c3e'; // tent
  ctx.beginPath(); ctx.moveTo(tx - 52, ty); ctx.lineTo(tx, ty - 62); ctx.lineTo(tx + 52, ty); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96754e';
  ctx.beginPath(); ctx.moveTo(tx, ty - 62); ctx.lineTo(tx + 52, ty); ctx.lineTo(tx, ty); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath(); ctx.moveTo(tx - 13, ty); ctx.lineTo(tx, ty - 34); ctx.lineTo(tx + 13, ty); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,130,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tx, ty - 62); ctx.lineTo(tx + 52, ty); ctx.stroke();
  // crates + barrels + weapon rack
  [[212, 672], [238, 660]].forEach(function (c, i) {
    ctx.fillStyle = i ? '#8a6a44' : '#77582f'; ctx.fillRect(c[0] - 17, c[1] - 30, 34, 30);
    ctx.strokeStyle = 'rgba(60,40,22,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(c[0] - 17, c[1] - 30, 34, 30);
    ctx.beginPath(); ctx.moveTo(c[0] - 17, c[1] - 30); ctx.lineTo(c[0] + 17, c[1]);
    ctx.moveTo(c[0] + 17, c[1] - 30); ctx.lineTo(c[0] - 17, c[1]); ctx.stroke();
  });
  [[282, 678], [306, 686]].forEach(function (c) {
    var bg2 = ctx.createLinearGradient(c[0] - 14, 0, c[0] + 14, 0);
    bg2.addColorStop(0, '#6e4f30'); bg2.addColorStop(0.5, '#97744a'); bg2.addColorStop(1, '#5d4228');
    ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.ellipse(c[0], c[1] - 17, 14, 18, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(40,28,18,0.85)'; ctx.lineWidth = 2.4;
    [-28, -17, -6].forEach(function (o) {
      ctx.beginPath(); ctx.ellipse(c[0], c[1] + o, 13.4, 4.4, 0, 0, Math.PI); ctx.stroke();
    });
  });
  torchPost(ctx, 352, 690, 1.05, time, 5);
  torchPost(ctx, 884, 702, 1.05, time, 6);
  // cart + well bottom-right margin
  var wx2 = 782, wy2 = 700;
  ctx.fillStyle = '#7d6242'; ctx.fillRect(wx2 - 46, wy2 - 40, 92, 26);
  ctx.fillStyle = '#977a52'; ctx.fillRect(wx2 - 46, wy2 - 40, 92, 7);
  ctx.fillStyle = '#a8895c';
  ctx.beginPath(); ctx.ellipse(wx2 - 22, wy2 - 46, 24, 12, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(wx2 + 18, wy2 - 44, 20, 10, 0, 0, 7); ctx.fill();
  [-30, 30].forEach(function (o) {
    ctx.strokeStyle = '#4c3626'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(wx2 + o, wy2 - 8, 15, 0, 7); ctx.stroke();
    ctx.lineWidth = 2.6;
    for (var sp = 0; sp < 4; sp++) {
      ctx.beginPath(); ctx.moveTo(wx2 + o, wy2 - 8);
      ctx.lineTo(wx2 + o + Math.cos(sp * 1.57) * 14, wy2 - 8 + Math.sin(sp * 1.57) * 14); ctx.stroke();
    }
  });
  rockCluster(ctx, 70, 752, 1.25, 8); rockCluster(ctx, 1216, 758, 1.35, 9);
  // foreground pine framing corners
  pineSil(ctx, -6, 806, 2.1, 'rgba(18,34,26,0.96)');
  pineSil(ctx, 1288, 810, 2.25, 'rgba(18,34,26,0.96)');
  pineSil(ctx, 52, 812, 1.55, 'rgba(24,44,32,0.95)');
  pineSil(ctx, 1232, 814, 1.6, 'rgba(24,44,32,0.95)');
  // grass + flowers foreground strip
  for (var i = 0; i < 90; i++) {
    var gx = seeded(i * 23) * W, gy = 742 + seeded(i * 37) * 56;
    if (gx > 420 && gx < 870 && gy < 786) continue;
    ctx.strokeStyle = 'rgba(74,128,58,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 9, gx + 5, gy - 14); ctx.stroke();
    if (seeded(i * 41) > 0.78) {
      ctx.fillStyle = ['#f6d365', '#f2a0b5', '#ffffff'][i % 3];
      ctx.beginPath(); ctx.arc(gx + 5, gy - 15, 2.4, 0, 7); ctx.fill();
    }
  }
  // rising embers over the battlefield
  for (var e = 0; e < 34; e++) {
    var ex = 180 + seeded(e * 71) * 920 + Math.sin(time * 1.3 + e * 2.7) * 14;
    var ey = 640 - ((time * (26 + seeded(e * 37) * 30) + e * 47) % 430);
    var ea = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.6 + e * 1.9));
    ctx.fillStyle = 'rgba(255,' + (150 + Math.floor(seeded(e * 13) * 70)) + ',60,' + (0.8 * ea) + ')';
    ctx.beginPath(); ctx.arc(ex, ey, 1.6 + seeded(e * 29) * 1.8, 0, 7); ctx.fill();
  }
  // fireflies drifting in margins
  for (var f = 0; f < 22; f++) {
    var fx = seeded(f * 53) * W + Math.sin(time * 0.7 + f * 2.1) * 16;
    var fy = 420 + seeded(f * 61) * 300 + Math.cos(time * 0.9 + f) * 10;
    if (fx > 300 && fx < 980 && fy < 580) continue;
    var tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 + f * 1.7));
    ctx.fillStyle = 'rgba(255,230,150,' + (0.75 * tw) + ')';
    ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, 7); ctx.fill();
  }
}
