// Rimba Raksasa — painterly jungle renderer
"use strict";
function iso(x, y) {
  const t = G && G.grid[y] ? TERRAIN[G.grid[y][x]] : TERRAIN["."];
  return { x: OX + (x - y) * TW / 2, y: OY + (x + y) * TH / 2 - (t ? t.elev : 0) };
}
function diamond(cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function seeded(x, y, n) { const r = mulberry(x * 131 + y * 17 + n * 7919); return r(); }

function drawBackdrop(t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 520);
  sky.addColorStop(0, "#0ea5e9"); sky.addColorStop(0.35, "#38bdf8");
  sky.addColorStop(0.62, "#fde68a"); sky.addColorStop(0.85, "#f59e0b");
  sky.addColorStop(1, "#b45309");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 800);
  // sun + god rays
  const sg = ctx.createRadialGradient(1020, 120, 10, 1020, 120, 340);
  sg.addColorStop(0, "rgba(255,250,200,0.95)"); sg.addColorStop(0.25, "rgba(253,224,71,0.55)");
  sg.addColorStop(1, "rgba(253,224,71,0)");
  ctx.fillStyle = sg; ctx.fillRect(600, 0, 680, 520);
  ctx.fillStyle = "#fff7cc"; ctx.beginPath(); ctx.arc(1020, 120, 44, 0, 7); ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = "#fffbeb";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(1020, 120);
    ctx.lineTo(180 + i * 260, 800); ctx.lineTo(320 + i * 260, 800); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // clouds
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  [[180, 80, 90], [420, 55, 70], [760, 70, 80], [1150, 190, 65]].forEach(c => {
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(c[0] + i * c[2] * 0.5 - c[2] * 0.7, c[1] + (i % 2) * 8, c[2] * 0.55, c[2] * 0.24, 0, 0, 7); ctx.fill(); }
  });
  // volcano left with smoke
  ctx.fillStyle = "#57534e";
  ctx.beginPath(); ctx.moveTo(-40, 470); ctx.lineTo(150, 190); ctx.lineTo(210, 175); ctx.lineTo(380, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#78716c";
  ctx.beginPath(); ctx.moveTo(150, 190); ctx.lineTo(210, 175); ctx.lineTo(300, 470); ctx.lineTo(180, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.ellipse(180, 182, 34, 10, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(185, 190); ctx.quadraticCurveTo(215, 300, 195, 430); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 5; i++) {
    const yy = 160 - i * 26 - (t / 40 + i * 13) % 26;
    ctx.beginPath(); ctx.ellipse(180 + i * 14, yy, 22 + i * 9, 13 + i * 4, 0, 0, 7); ctx.fill();
  }
  // giant temple right
  ctx.fillStyle = "#44403c";
  ctx.beginPath(); ctx.moveTo(950, 480); ctx.lineTo(1020, 300); ctx.lineTo(1060, 300); ctx.lineTo(1090, 230);
  ctx.lineTo(1130, 230); ctx.lineTo(1160, 300); ctx.lineTo(1210, 300); ctx.lineTo(1300, 480); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(1110, 215, 17, 0, 7); ctx.fill();
  ctx.fillStyle = "#fde68a";
  [[1045, 350], [1110, 330], [1175, 350], [1110, 400]].forEach(p => ctx.fillRect(p[0] - 7, p[1], 14, 24));
  // jungle hills layers
  const hill = (base, amp, col, seed) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 800);
    for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, base - Math.abs(Math.sin(x / 170 + seed)) * amp - seeded(x, seed, 1) * 22);
    ctx.lineTo(1280, 800); ctx.closePath(); ctx.fill();
  };
  hill(500, 90, "#065f46", 2); hill(545, 70, "#047857", 5);
  // ground plane to bottom edge (grounded, no floating)
  const gp = ctx.createLinearGradient(0, 500, 0, 800);
  gp.addColorStop(0, "#16a34a"); gp.addColorStop(0.5, "#15803d"); gp.addColorStop(1, "#14532d");
  ctx.fillStyle = gp; ctx.fillRect(0, 520, 1280, 280);
  // field patches + dirt path
  ctx.fillStyle = "rgba(250,204,21,0.13)";
  [[120, 640, 260, 60], [900, 680, 320, 70], [480, 740, 300, 55]].forEach(p => {
    ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2] / 2, p[3] / 2, 0, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = "#a16207"; ctx.lineWidth = 34; ctx.lineCap = "round"; ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.moveTo(640, 800); ctx.quadraticCurveTo(600, 700, 660, 610); ctx.stroke();
  ctx.globalAlpha = 1;
  // waterfall right into pond
  ctx.fillStyle = "rgba(125,211,252,0.85)";
  ctx.fillRect(1196, 430, 34, 190);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 6; i++) ctx.fillRect(1200 + i * 5, 430 + ((t / 3 + i * 47) % 180), 3, 26);
  ctx.fillStyle = "#0284c7"; ctx.beginPath(); ctx.ellipse(1210, 640, 110, 34, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(1210, 640, 30 + i * 26 + (t / 30) % 12, 9 + i * 7, 0, 0, 7); ctx.stroke(); }
  // birds
  ctx.strokeStyle = "#1c1917"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    const bx = (i * 230 + t / 22) % 1400 - 60, by = 90 + i * 22 + Math.sin(t / 300 + i) * 8, f = Math.sin(t / 90 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 13, by + f); ctx.quadraticCurveTo(bx, by - 5, bx + 2, by);
    ctx.quadraticCurveTo(bx + 8, by - 5, bx + 20, by + f); ctx.stroke();
  }
}

function drawTree(x, y, s, dark) {
  ctx.fillStyle = "#713f12"; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
  const cols = dark ? ["#064e3b", "#065f46", "#047857"] : ["#15803d", "#16a34a", "#22c55e"];
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x + (i - 1) * 13 * s, y - (38 + i * 13) * s, (30 - i * 5) * s, (22 - i * 3) * s, 0, 0, 7); ctx.fill();
  });
  ctx.fillStyle = "rgba(250,204,21,0.5)";
  ctx.beginPath(); ctx.ellipse(x - 12 * s, y - 52 * s, 13 * s, 8 * s, -0.5, 0, 7); ctx.fill();
}
function drawScenery(t) {
  // jungle framing both sides + back
  const spots = [[60, 560, 1.5], [130, 520, 1.2], [40, 650, 1.9], [180, 600, 1.1], [1120, 540, 1.3],
    [1240, 580, 1.6], [1060, 600, 1.0], [90, 740, 2.2], [1190, 740, 2.1], [300, 505, 0.9], [980, 500, 0.9]];
  spots.forEach((p, i) => drawTree(p[0], p[1], p[2], i % 2 === 0));
  // banners at board corners
  [[150, 470, "#dc2626"], [1130, 470, "#2563eb"]].forEach(b => {
    ctx.fillStyle = "#713f12"; ctx.fillRect(b[0] - 3, b[1] - 120, 6, 125);
    ctx.fillStyle = b[2];
    ctx.beginPath(); ctx.moveTo(b[0] + 3, b[1] - 118);
    ctx.quadraticCurveTo(b[0] + 46, b[1] - 104 + Math.sin(t / 200) * 5, b[0] + 3, b[1] - 82);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(b[0], b[1] - 126, 7, 0, 7); ctx.fill();
  });
  // torches front
  [[330, 700], [950, 700]].forEach((p, i) => {
    ctx.fillStyle = "#57534e"; ctx.fillRect(p[0] - 5, p[1] - 60, 10, 62);
    const fl = Math.sin(t / 70 + i * 3) * 4;
    const g = ctx.createRadialGradient(p[0], p[1] - 74, 2, p[0], p[1] - 74, 52);
    g.addColorStop(0, "rgba(254,240,138,0.95)"); g.addColorStop(0.4, "rgba(249,115,22,0.6)"); g.addColorStop(1, "rgba(249,115,22,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1] - 74, 52, 0, 7); ctx.fill();
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.ellipse(p[0] + fl / 2, p[1] - 76, 9, 17 + fl, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.ellipse(p[0] + fl / 2, p[1] - 70, 4.5, 9, 0, 0, 7); ctx.fill();
  });
  // grass tufts + flowers front
  for (let i = 0; i < 70; i++) {
    const x = seeded(i, 3, 1) * 1280, y = 640 + seeded(i, 4, 2) * 155;
    ctx.strokeStyle = i % 3 ? "#22c55e" : "#4ade80"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 13); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 15); ctx.stroke();
    if (i % 6 === 0) { ctx.fillStyle = ["#f472b6", "#facc15", "#fb923c"][i % 3]; ctx.beginPath(); ctx.arc(x, y - 15, 3.4, 0, 7); ctx.fill(); }
  }
  // fireflies / embers
  for (let i = 0; i < 26; i++) {
    const x = (seeded(i, 8, 1) * 1280 + Math.sin(t / 700 + i) * 26), y = 430 + seeded(i, 9, 2) * 300 + Math.cos(t / 500 + i * 2) * 14;
    ctx.fillStyle = "rgba(253,224,71," + (0.35 + 0.4 * Math.abs(Math.sin(t / 300 + i))) + ")";
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
  }
}

function tileColors(ch, x, y) {
  const v = seeded(x, y, 5) * 0.16;
  switch (ch) {
    case "f": return ["#166534", "#14532d"];
    case "r": return ["#a8a29e", "#78716c"];
    case "h": return ["#65a30d", "#4d7c0f"];
    case "w": return ["#06b6d4", "#0284c7"];
    case "b": return ["#b45309", "#92400e"];
    case "v": return ["#f59e0b", "#d97706"];
    case "s": return ["#d6d3d1", "#a8a29e"];
    default: return [v > 0.08 ? "#22c55e" : "#16a34a", "#15803d"];
  }
}
function drawTile(x, y, t) {
  const ch = G.grid[y][x], p = iso(x, y), cols = tileColors(ch, x, y);
  const depth = 22 + Math.max(0, TERRAIN[ch].elev);
  // cast shadow
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  diamond(p.x + 10, p.y + depth + 8, TW, TH); ctx.fill();
  // side faces with strata
  ctx.fillStyle = "#713f12";
  ctx.beginPath(); ctx.moveTo(p.x - TW / 2, p.y); ctx.lineTo(p.x, p.y + TH / 2);
  ctx.lineTo(p.x, p.y + TH / 2 + depth); ctx.lineTo(p.x - TW / 2, p.y + depth); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#854d0e";
  ctx.beginPath(); ctx.moveTo(p.x + TW / 2, p.y); ctx.lineTo(p.x, p.y + TH / 2);
  ctx.lineTo(p.x, p.y + TH / 2 + depth); ctx.lineTo(p.x + TW / 2, p.y + depth); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2;
  [0.4, 0.7].forEach(f => {
    ctx.beginPath(); ctx.moveTo(p.x - TW / 2, p.y + depth * f); ctx.lineTo(p.x, p.y + TH / 2 + depth * f);
    ctx.lineTo(p.x + TW / 2, p.y + depth * f); ctx.stroke();
  });
  // top
  const g = ctx.createLinearGradient(p.x, p.y - TH / 2, p.x, p.y + TH / 2);
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  ctx.fillStyle = g; diamond(p.x, p.y, TW - 2, TH - 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(p.x - TW / 2 + 2, p.y); ctx.lineTo(p.x, p.y - TH / 2 + 2); ctx.lineTo(p.x + TW / 2 - 2, p.y); ctx.stroke();
  // texture / props
  if (ch === "w") {
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const yy = p.y - 12 + i * 12, off = Math.sin(t / 240 + x + i) * 8;
      ctx.beginPath(); ctx.moveTo(p.x - 34 + off, yy); ctx.quadraticCurveTo(p.x + off, yy - 6, p.x + 34 + off, yy); ctx.stroke();
    }
  } else if (ch === "b") {
    ctx.strokeStyle = "#451a03"; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p.x + i * 22 - 14, p.y - 8); ctx.lineTo(p.x + i * 22 + 14, p.y + 8); ctx.stroke(); }
    ctx.fillStyle = "#713f12"; ctx.fillRect(p.x - 58, p.y - 22, 7, 26); ctx.fillRect(p.x + 51, p.y - 22, 7, 26);
  } else if (ch === "f") {
    drawTree(p.x - 26, p.y + 8, 0.85, false); drawTree(p.x + 24, p.y + 12, 0.7, true);
  } else if (ch === "r" || ch === "s") {
    ctx.fillStyle = "#e7e5e4"; ctx.fillRect(p.x - 30, p.y - 44, 13, 46); ctx.fillRect(p.x + 18, p.y - 34, 13, 36);
    ctx.fillStyle = "#a8a29e"; ctx.fillRect(p.x - 34, p.y - 50, 21, 9); ctx.fillRect(p.x + 14, p.y - 40, 21, 9);
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x - 24, p.y - 44); ctx.quadraticCurveTo(p.x - 34, p.y - 18, p.x - 26, p.y + 2); ctx.stroke();
  } else if (ch === "h") {
    ctx.fillStyle = "#78716c";
    ctx.beginPath(); ctx.moveTo(p.x - 30, p.y + 8); ctx.lineTo(p.x - 6, p.y - 26); ctx.lineTo(p.x + 22, p.y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a8a29e";
    ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - 26); ctx.lineTo(p.x + 22, p.y + 8); ctx.lineTo(p.x + 2, p.y + 8); ctx.closePath(); ctx.fill();
  } else if (ch === "v") {
    ctx.fillStyle = "#fef3c7"; ctx.fillRect(p.x - 16, p.y - 30, 32, 32);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.moveTo(p.x - 24, p.y - 30); ctx.lineTo(p.x, p.y - 52); ctx.lineTo(p.x + 24, p.y - 30); ctx.closePath(); ctx.fill();
    const gl = ctx.createRadialGradient(p.x, p.y - 14, 2, p.x, p.y - 14, 44);
    gl.addColorStop(0, "rgba(254,240,138,0.8)"); gl.addColorStop(1, "rgba(254,240,138,0)");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p.x, p.y - 14, 44, 0, 7); ctx.fill();
  } else {
    ctx.strokeStyle = "rgba(20,83,45,0.55)"; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const gx = p.x - 36 + seeded(x * 9 + i, y, 3) * 72, gy = p.y - 8 + seeded(x, y * 7 + i, 4) * 20;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 11); ctx.stroke();
    }
    if (seeded(x, y, 9) > 0.72) { ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.arc(p.x + 18, p.y + 4, 3.6, 0, 7); ctx.fill(); }
  }
}
function drawApron() {
  // terrain ring continuing board plane outward (grounded)
  for (let s = -4; s <= GW + GH + 2; s++) {
    for (let x = -4; x < GW + 4; x++) {
      const y = s - x;
      if (y < -4 || y >= GH + 4) continue;
      if (x >= 0 && x < GW && y >= 0 && y < GH) continue;
      const d = Math.max(-x, x - GW + 1, -y, y - GH + 1);
      if (d > 3) continue;
      const px = OX + (x - y) * TW / 2, py = OY + (x + y) * TH / 2;
      if (py < 400 || py > 800) continue;
      ctx.globalAlpha = 0.85 - d * 0.22;
      ctx.fillStyle = (x + y) % 2 ? "#16a34a" : "#15803d";
      diamond(px, py, TW - 2, TH - 2); ctx.fill();
      ctx.globalAlpha = 1;
      if (seeded(x + 40, y + 40, 7) > 0.86) drawTree(px, py + 10, 0.75, d % 2 === 0);
    }
  }
}

// ---- big beast units ----
function beastBody(kind, foe, t, bob) {
  const skins = {
    elephant: ["#94a3b8", "#64748b"], tiger: ["#fb923c", "#ea580c"], rhino: ["#a8a29e", "#78716c"],
    eagle: ["#f8fafc", "#cbd5e1"], deer: ["#d97706", "#b45309"], gorilla: ["#44403c", "#292524"],
    panther: ["#312e81", "#1e1b4b"], boar: ["#92400e", "#78350f"], wolf: ["#6b7280", "#374151"],
    mammoth: ["#92400e", "#713f12"]
  };
  const c = skins[kind] || skins.wolf;
  const legSwing = Math.sin(t / 160) * 3;
  // legs
  ctx.fillStyle = c[1];
  [[-26, 0], [-10, legSwing], [16, -legSwing], [30, 0]].forEach(l => {
    ctx.fillRect(l[0] - 6, -26 + bob, 12, 28);
    ctx.fillRect(l[0] - 8, -2 + bob, 16, 6);
  });
  // body
  const bg = ctx.createLinearGradient(0, -78 + bob, 0, -18 + bob);
  bg.addColorStop(0, c[0]); bg.addColorStop(1, c[1]);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, -48 + bob, 46, 30, 0, 0, 7); ctx.fill();
  // rim light
  ctx.strokeStyle = "rgba(254,240,138,0.85)"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(0, -48 + bob, 46, 30, 0, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  // tail
  ctx.strokeStyle = c[1]; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-44, -58 + bob);
  ctx.quadraticCurveTo(-62, -44 + bob, -58, -22 + bob + Math.sin(t / 200) * 5); ctx.stroke();
  // head
  ctx.fillStyle = c[0];
  ctx.beginPath(); ctx.ellipse(46, -62 + bob, 24, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = foe ? "#ef4444" : "#111827";
  ctx.beginPath(); ctx.arc(54, -68 + bob, 3.6, 0, 7); ctx.fill();
  if (kind === "elephant" || kind === "mammoth") {
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.ellipse(30, -64 + bob, 17, 22, 0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = c[0]; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(64, -58 + bob); ctx.quadraticCurveTo(80, -34 + bob, 70, -12 + bob); ctx.stroke();
    ctx.strokeStyle = "#fffbeb"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(60, -48 + bob); ctx.quadraticCurveTo(82, -40 + bob, 90, -52 + bob); ctx.stroke();
    if (kind === "mammoth") { ctx.strokeStyle = "#713f12"; ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 16, -76 + bob); ctx.lineTo(-34 + i * 16, -34 + bob); ctx.stroke(); } }
  } else if (kind === "tiger" || kind === "panther" || kind === "wolf") {
    ctx.fillStyle = c[1];
    ctx.beginPath(); ctx.moveTo(32, -78 + bob); ctx.lineTo(38, -94 + bob); ctx.lineTo(46, -79 + bob); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(50, -80 + bob); ctx.lineTo(58, -95 + bob); ctx.lineTo(63, -78 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff7ed"; ctx.beginPath(); ctx.ellipse(60, -54 + bob, 13, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(58, -50 + bob); ctx.lineTo(62, -50 + bob); ctx.lineTo(60, -40 + bob); ctx.closePath(); ctx.fill();
    if (kind === "tiger") { ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-28 + i * 18, -74 + bob); ctx.quadraticCurveTo(-22 + i * 18, -52 + bob, -28 + i * 18, -30 + bob); ctx.stroke(); } }
  } else if (kind === "rhino") {
    ctx.fillStyle = "#e7e5e4";
    ctx.beginPath(); ctx.moveTo(58, -66 + bob); ctx.lineTo(88, -84 + bob); ctx.lineTo(66, -52 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.ellipse(28, -66 + bob, 13, 17, 0.4, 0, 7); ctx.fill();
  } else if (kind === "eagle") {
    const flap = Math.sin(t / 130) * 16;
    ctx.fillStyle = "#92400e";
    ctx.beginPath(); ctx.moveTo(-6, -66 + bob); ctx.quadraticCurveTo(-70, -108 + bob - flap, -96, -70 + bob - flap);
    ctx.quadraticCurveTo(-50, -58 + bob, -6, -44 + bob); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -66 + bob); ctx.quadraticCurveTo(66, -112 + bob - flap, 94, -76 + bob - flap);
    ctx.quadraticCurveTo(48, -56 + bob, 14, -44 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.moveTo(64, -64 + bob); ctx.lineTo(86, -56 + bob); ctx.lineTo(64, -48 + bob); ctx.closePath(); ctx.fill();
  } else if (kind === "deer") {
    ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 4.6;
    [[38, -1], [52, 1]].forEach(a => {
      ctx.beginPath(); ctx.moveTo(a[0], -78 + bob); ctx.quadraticCurveTo(a[0] + a[1] * 10, -102 + bob, a[0] + a[1] * 22, -112 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a[0] + a[1] * 8, -96 + bob); ctx.lineTo(a[0] + a[1] * 20, -100 + bob); ctx.stroke();
    });
    ctx.fillStyle = "#fff7ed";
    [[-20, -56], [2, -44], [18, -60]].forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1] + bob, 4.4, 0, 7); ctx.fill(); });
  } else if (kind === "gorilla") {
    ctx.fillStyle = c[1];
    ctx.beginPath(); ctx.ellipse(-34, -44 + bob, 15, 30, 0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(40, -42 + bob, 15, 30, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#d6d3d1"; ctx.beginPath(); ctx.ellipse(50, -56 + bob, 13, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-20, -72 + bob); ctx.quadraticCurveTo(4, -58 + bob, 24, -74 + bob); ctx.stroke();
  } else if (kind === "boar") {
    ctx.fillStyle = "#fffbeb";
    ctx.beginPath(); ctx.moveTo(58, -50 + bob); ctx.quadraticCurveTo(76, -58 + bob, 74, -70 + bob);
    ctx.quadraticCurveTo(64, -60 + bob, 56, -58 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f9a8d4"; ctx.beginPath(); ctx.ellipse(66, -58 + bob, 9, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#451a03"; ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 15, -74 + bob); ctx.lineTo(-18 + i * 15, -90 + bob); ctx.stroke(); }
  }
}
function drawRider(u, bob) {
  const cl = CLASSES[u.cls];
  // saddle blanket
  ctx.fillStyle = cl.color; rr(-24, -84 + bob, 48, 26, 6); ctx.fill();
  ctx.fillStyle = "#fbbf24"; ctx.fillRect(-24, -62 + bob, 48, 5);
  // legs + torso armor
  ctx.fillStyle = "#334155"; ctx.fillRect(-13, -84 + bob, 10, 30); ctx.fillRect(5, -84 + bob, 10, 30);
  const tg = ctx.createLinearGradient(0, -128 + bob, 0, -82 + bob);
  tg.addColorStop(0, "#e2e8f0"); tg.addColorStop(1, "#64748b");
  ctx.fillStyle = tg; rr(-15, -128 + bob, 30, 48, 9); ctx.fill();
  ctx.fillStyle = cl.color; rr(-15, -104 + bob, 30, 12, 4); ctx.fill();
  // cloak flowing
  ctx.fillStyle = cl.cloak;
  ctx.beginPath(); ctx.moveTo(-13, -124 + bob);
  ctx.quadraticCurveTo(-44, -100 + bob, -38, -62 + bob);
  ctx.quadraticCurveTo(-22, -78 + bob, -11, -84 + bob); ctx.closePath(); ctx.fill();
  // head + helm plume
  ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(1, -140 + bob, 13, 0, 7); ctx.fill();
  ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(1, -137 + bob, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = cl.cloak;
  ctx.beginPath(); ctx.moveTo(-4, -152 + bob); ctx.quadraticCurveTo(-30, -162 + bob, -40, -142 + bob);
  ctx.quadraticCurveTo(-20, -146 + bob, -2, -144 + bob); ctx.closePath(); ctx.fill();
  // weapon by class
  ctx.strokeStyle = "#e7e5e4"; ctx.lineWidth = 4.6; ctx.lineCap = "round";
  if (u.cls === "eagle") {
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(30, -112 + bob, 24, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(38, -134 + bob); ctx.lineTo(38, -90 + bob); ctx.stroke();
  } else if (u.cls === "shaman" || u.cls === "pyromancer") {
    ctx.strokeStyle = "#713f12"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(24, -150 + bob); ctx.lineTo(18, -78 + bob); ctx.stroke();
    const gl = ctx.createRadialGradient(25, -156 + bob, 2, 25, -156 + bob, 30);
    const col = u.cls === "shaman" ? "74,222,128" : "249,115,22";
    gl.addColorStop(0, "rgba(" + col + ",0.95)"); gl.addColorStop(1, "rgba(" + col + ",0)");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(25, -156 + bob, 30, 0, 7); ctx.fill();
    ctx.fillStyle = u.cls === "shaman" ? "#22c55e" : "#f97316";
    ctx.beginPath(); ctx.arc(25, -156 + bob, 8, 0, 7); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(18, -118 + bob); ctx.lineTo(58, -158 + bob); ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.moveTo(58, -158 + bob); ctx.lineTo(72, -172 + bob); ctx.lineTo(64, -148 + bob); ctx.closePath(); ctx.fill();
    // shield
    ctx.fillStyle = cl.color;
    ctx.beginPath(); ctx.moveTo(-24, -122 + bob); ctx.lineTo(-6, -122 + bob); ctx.lineTo(-8, -88 + bob);
    ctx.lineTo(-15, -78 + bob); ctx.lineTo(-22, -88 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(-15, -104 + bob, 5, 0, 7); ctx.fill();
  }
  // arm
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(10, -120 + bob); ctx.lineTo(26, -106 + bob); ctx.stroke();
}
function drawUnit(u, t) {
  const p = iso(u.x, u.y);
  const dx = (u.px !== undefined ? u.px : p.x), dy = (u.py !== undefined ? u.py : p.y);
  const bob = Math.sin(t / 320 + u.id * 1.7) * 2.4;
  const done = u.side === "hero" && u.acted && G.phase === "player";
  ctx.save(); ctx.translate(dx, dy + 14);
  // long shadow
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath(); ctx.ellipse(16, 8, 62, 17, 0, 0, 7); ctx.fill();
  // team ring
  ctx.strokeStyle = u.side === "hero" ? "#38bdf8" : "#ef4444"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 6, 56, 17, 0, 0, 7); ctx.stroke();
  if (u.rage >= 100) {
    const g = ctx.createRadialGradient(0, -70, 8, 0, -70, 105);
    g.addColorStop(0, "rgba(253,224,71,0.5)"); g.addColorStop(1, "rgba(249,115,22,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -70, 105, 0, 7); ctx.fill();
  }
  if (done) ctx.globalAlpha = 0.55;
  const flip = u.side === "foe" ? -1 : 1;
  ctx.scale(flip * 0.84, 0.84);
  beastBody(CLASSES[u.cls].beast, u.side === "foe", t + u.id * 300, bob);
  drawRider(u, bob);
  ctx.restore();
  // HP + rage bars
  const bw = 74, bx = dx - bw / 2, by = dy - 148;
  ctx.fillStyle = "rgba(0,0,0,0.65)"; rr(bx - 2, by - 2, bw + 4, 17, 5); ctx.fill();
  ctx.fillStyle = "#450a0a"; ctx.fillRect(bx, by, bw, 8);
  const frac = Math.max(0, u.hp / u.maxhp);
  ctx.fillStyle = frac > 0.5 ? "#22c55e" : frac > 0.25 ? "#facc15" : "#ef4444";
  ctx.fillRect(bx, by, bw * frac, 8);
  ctx.fillStyle = "#7c2d12"; ctx.fillRect(bx, by + 9, bw, 4);
  ctx.fillStyle = "#f97316"; ctx.fillRect(bx, by + 9, bw * Math.min(1, u.rage / 100), 4);
  ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(u.hp + "/" + u.maxhp, dx, by - 6);
  if (G.selected === u) {
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3.4;
    const pu = 1 + Math.sin(t / 150) * 0.06;
    ctx.beginPath(); ctx.ellipse(dx, dy + 20, 64 * pu, 20 * pu, 0, 0, 7); ctx.stroke();
  }
}
