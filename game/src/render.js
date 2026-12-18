// LANTERN TIDE renderer: a painted night sea, three floating lane-docks,
// big readable cards, face-up rival hand with telegraphed intent arrows.
import { SUITS } from "./cards.js";
import { LANES, MAX_TIDE, START_HULL, laneTotals } from "./engine.js";

export const W = 1280, H = 720;
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', Verdana, sans-serif";

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, t, x, y, font, color, align = "center") { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(t, x, y); }
function wrap(c, t, x, y, maxW, lh, font, color) {
  c.font = font; const words = t.split(" "); let line = "", yy = y;
  for (const w of words) { const test = line ? line + " " + w : w; if (c.measureText(test).width > maxW && line) { text(c, line, x, yy, font, color); line = w; yy += lh; } else line = test; }
  if (line) text(c, line, x, yy, font, color);
  return yy;
}

export function drawBackground(c, s, mode = "night") {
  const dawn = mode === "win", storm = mode === "lose";
  const sky = c.createLinearGradient(0, 0, 0, H);
  if (dawn) { sky.addColorStop(0, "#2b4a7a"); sky.addColorStop(0.55, "#e8875a"); sky.addColorStop(1, "#f7c873"); }
  else if (storm) { sky.addColorStop(0, "#10141f"); sky.addColorStop(0.6, "#24303f"); sky.addColorStop(1, "#31424f"); }
  else { sky.addColorStop(0, "#071426"); sky.addColorStop(0.55, "#0d2b47"); sky.addColorStop(1, "#14506b"); }
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  // stars
  if (!dawn) for (let i = 0; i < 110; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 330, tw = 0.35 + 0.65 * Math.abs(Math.sin(s.time * 1.3 + i));
    c.globalAlpha = tw * (storm ? 0.25 : 0.9); c.fillStyle = "#eaf4ff"; c.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  c.globalAlpha = 1;
  // moon / dawn sun
  const mx = 1120, my = dawn ? 300 : 92;
  const glow = c.createRadialGradient(mx, my, 8, mx, my, 150);
  glow.addColorStop(0, dawn ? "rgba(255,214,140,0.95)" : "rgba(230,242,255,0.9)"); glow.addColorStop(1, "rgba(230,242,255,0)");
  c.fillStyle = glow; c.fillRect(mx - 160, my - 160, 320, 320);
  c.fillStyle = dawn ? "#ffd98c" : "#eef5ff"; c.beginPath(); c.arc(mx, my, dawn ? 44 : 34, 0, 7); c.fill();
  if (!dawn) { c.fillStyle = "rgba(180,200,225,0.5)"; for (const [dx, dy, r] of [[-10,-6,7],[12,10,5],[4,-16,4]]) { c.beginPath(); c.arc(mx+dx, my+dy, r, 0, 7); c.fill(); } }
  // clouds
  c.fillStyle = storm ? "rgba(16,22,32,0.85)" : dawn ? "rgba(70,70,110,0.35)" : "rgba(20,44,72,0.55)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + s.time * (6 + i * 2)) % (W + 300)) - 150, cy = 46 + i * 34;
    for (const [dx, dy, r] of [[0,0,44],[42,6,34],[-44,8,30],[14,-14,30]]) { c.beginPath(); c.arc(cx + dx, cy + dy, r, 0, 7); c.fill(); }
  }
  // distant islands + lighthouse silhouette (right)
  c.fillStyle = dawn ? "rgba(43,54,84,0.85)" : "rgba(6,20,36,0.9)";
  c.beginPath(); c.moveTo(0, 470); c.quadraticCurveTo(180, 410, 360, 462); c.quadraticCurveTo(560, 420, 760, 466); c.quadraticCurveTo(980, 430, W, 470); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  drawLighthouse(c, s, 1196, 470, dawn, storm);
  drawLighthouse(c, s, 62, 486, dawn, storm, 0.62);
  // sea with animated wave crests
  const sea = c.createLinearGradient(0, 455, 0, H);
  sea.addColorStop(0, dawn ? "rgba(38,92,120,0.92)" : "rgba(10,52,82,0.94)"); sea.addColorStop(1, dawn ? "#173f5c" : "#062238");
  c.fillStyle = sea; c.fillRect(0, 455, W, H - 455);
  for (let row = 0; row < 7; row++) {
    const y = 478 + row * 36; c.strokeStyle = `rgba(150,215,255,${0.10 + row * 0.035})`; c.lineWidth = 2.4; c.beginPath();
    for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x * 0.018 + s.time * 1.7 + row * 1.4) * (3 + row); x === 0 ? c.moveTo(x, yy) : c.lineTo(x, yy); }
    c.stroke();
  }
  // moon glitter path
  c.fillStyle = dawn ? "rgba(255,205,120,0.20)" : "rgba(205,232,255,0.16)";
  for (let i = 0; i < 26; i++) { const y = 466 + i * 10, wdt = 14 + i * 3.4, x = mx - wdt / 2 + Math.sin(s.time * 2 + i * 2.1) * 12; c.fillRect(x, y, wdt, 2.6); }
  if (storm) { // rain
    c.strokeStyle = "rgba(190,220,245,0.35)"; c.lineWidth = 1.4; c.beginPath();
    for (let i = 0; i < 130; i++) { const x = (i * 61.7 + s.time * 260) % W, y = (i * 83.3 + s.time * 520) % H; c.moveTo(x, y); c.lineTo(x - 7, y + 17); }
    c.stroke();
  }
}

function drawLighthouse(c, s, x, baseY, dawn, storm, scale = 1) {
  c.save(); c.translate(x, baseY); c.scale(scale, scale);
  // beam
  if (!storm) {
    const ang = Math.sin(s.time * 0.45) * 0.5 - 0.25;
    const beam = c.createLinearGradient(0, -196, -430, -196);
    beam.addColorStop(0, dawn ? "rgba(255,230,170,0.35)" : "rgba(255,238,180,0.42)"); beam.addColorStop(1, "rgba(255,238,180,0)");
    c.save(); c.translate(0, -196); c.rotate(ang); c.fillStyle = beam;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-440, -52); c.lineTo(-440, 52); c.closePath(); c.fill(); c.restore();
  }
  c.fillStyle = "#0a1c30"; c.beginPath(); c.moveTo(-58, 0); c.quadraticCurveTo(0, -26, 58, 0); c.lineTo(70, 14); c.lineTo(-70, 14); c.fill();
  for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#c8433c" : "#f2ead8"; const w0 = 30 - i * 2.6, w1 = 30 - (i + 1) * 2.6, y0 = -i * 36, y1 = -(i + 1) * 36;
    c.beginPath(); c.moveTo(-w0, y0); c.lineTo(w0, y0); c.lineTo(w1, y1); c.lineTo(-w1, y1); c.fill(); }
  c.fillStyle = "#12283f"; c.fillRect(-17, -206, 34, 28);
  c.fillStyle = storm ? "#5a6a72" : "#ffe082"; c.fillRect(-11, -201, 22, 18);
  c.fillStyle = "#0a1c30"; c.beginPath(); c.moveTo(-22, -206); c.lineTo(0, -230); c.lineTo(22, -206); c.fill();
  c.restore();
}

export function suitIcon(c, suit, x, y, r, color) {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = Math.max(2, r * 0.13); c.lineCap = "round"; c.lineJoin = "round";
  if (suit === "lantern") {
    c.beginPath(); c.arc(0, -r * 0.92, r * 0.24, Math.PI, 0); c.stroke();
    rr(c, -r * 0.52, -r * 0.72, r * 1.04, r * 1.34, r * 0.2); c.stroke();
    c.beginPath(); c.moveTo(-r * 0.52, -r * 0.72); c.lineTo(r * 0.52, -r * 0.72); c.moveTo(-r * 0.52, r * 0.62); c.lineTo(r * 0.52, r * 0.62); c.stroke();
    const fl = c.createRadialGradient(0, 0, 1, 0, 0, r * 0.55); fl.addColorStop(0, "#fff8e1"); fl.addColorStop(0.5, "#ffd54f"); fl.addColorStop(1, "rgba(255,143,0,0)");
    c.fillStyle = fl; c.beginPath(); c.ellipse(0, -r * 0.02, r * 0.34, r * 0.52, 0, 0, 7); c.fill();
  } else if (suit === "anchor") {
    c.beginPath(); c.arc(0, -r * 0.72, r * 0.24, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(0, -r * 0.48); c.lineTo(0, r * 0.78); c.moveTo(-r * 0.55, -r * 0.28); c.lineTo(r * 0.55, -r * 0.28); c.stroke();
    c.beginPath(); c.arc(0, r * 0.08, r * 0.72, Math.PI * 0.12, Math.PI * 0.88); c.stroke();
    for (const sgn of [-1, 1]) { c.beginPath(); c.moveTo(sgn * r * 0.7, r * 0.3); c.lineTo(sgn * r * 0.94, r * 0.06); c.lineTo(sgn * r * 0.52, r * 0.02); c.closePath(); c.fill(); }
  } else if (suit === "gull") {
    c.beginPath(); c.moveTo(-r * 0.95, r * 0.1); c.quadraticCurveTo(-r * 0.45, -r * 0.75, 0, -r * 0.08);
    c.quadraticCurveTo(r * 0.45, -r * 0.75, r * 0.95, r * 0.1); c.stroke();
    c.beginPath(); c.ellipse(0, r * 0.24, r * 0.34, r * 0.2, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(r * 0.34, r * 0.02, r * 0.17, 0, 7); c.fill();
    c.beginPath(); c.moveTo(r * 0.48, r * 0.02); c.lineTo(r * 0.78, r * 0.12); c.lineTo(r * 0.46, r * 0.16); c.closePath(); c.fillStyle = "#ffb300"; c.fill();
  } else { // wave
    for (const [dy, sc] of [[-r * 0.42, 1], [r * 0.05, 0.82], [r * 0.5, 0.62]]) {
      c.beginPath(); c.moveTo(-r * sc, dy);
      c.bezierCurveTo(-r * 0.5 * sc, dy - r * 0.62, r * 0.05 * sc, dy - r * 0.62, r * 0.42 * sc, dy - r * 0.1);
      c.bezierCurveTo(r * 0.62 * sc, dy + r * 0.18, r * 0.85 * sc, dy + r * 0.1, r * sc, dy + r * 0.02); c.stroke();
    }
    c.beginPath(); c.arc(r * 0.42, -r * 0.62, r * 0.16, 0, 7); c.fill();
  }
  c.restore();
}

export function drawCard(c, card, x, y, w, h, opts = {}) {
  const d = card.def, suit = SUITS[d.suit];
  c.save(); c.translate(x + w / 2, y + h / 2); if (opts.tilt) c.rotate(opts.tilt); c.translate(-w / 2, -h / 2);
  if (opts.glow) { c.shadowColor = opts.glow; c.shadowBlur = 26; }
  c.shadowOffsetY = opts.flat ? 0 : 5; if (!opts.glow) c.shadowColor = "rgba(0,0,0,0.45)"; c.shadowBlur = opts.glow ? 26 : 10;
  const grad = c.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, "#fffdf6"); grad.addColorStop(0.55, suit.paper); grad.addColorStop(1, suit.color + "55");
  rr(c, 0, 0, w, h, w * 0.09); c.fillStyle = grad; c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  rr(c, 0, 0, w, h, w * 0.09); c.lineWidth = d.rare ? 4 : 2.6; c.strokeStyle = d.rare ? "#d4a017" : suit.dark; c.stroke();
  rr(c, 4, 4, w - 8, h - 8, w * 0.07); c.lineWidth = 1; c.strokeStyle = suit.color; c.stroke();
  // art window
  const ah = h * 0.42;
  rr(c, 8, h * 0.20, w - 16, ah, 8);
  const ag = c.createLinearGradient(0, h * 0.2, 0, h * 0.62);
  ag.addColorStop(0, "#123a5e"); ag.addColorStop(1, suit.dark); c.fillStyle = ag; c.fill();
  c.save(); rr(c, 8, h * 0.20, w - 16, ah, 8); c.clip();
  c.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i < 9; i++) c.fillRect(12 + (i * 37) % (w - 24), h * 0.23 + (i * 23) % (ah * 0.5), 1.8, 1.8);
  c.strokeStyle = "rgba(160,220,255,0.55)"; c.lineWidth = 2; c.beginPath();
  for (let px = 6; px < w - 6; px += 6) { const py = h * 0.20 + ah - 9 + Math.sin(px * 0.14) * 3; px === 6 ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke();
  suitIcon(c, d.suit, w / 2, h * 0.20 + ah / 2, Math.min(w, h) * 0.21, suit.color);
  c.restore();
  // name
  const nameSize = w < 80 ? 8.5 : Math.max(11, Math.min(16, w * 0.125));
  wrap(c, d.name.toUpperCase(), w / 2 + 9, h * 0.085, w - 46, nameSize + 2, `bold ${nameSize}px ${SERIF}`, "#17304a");
  // cost drop (top-left) and power shield (bottom-right): the two numbers that matter
  c.beginPath(); c.arc(15, 15, 13, 0, 7); c.fillStyle = "#1565c0"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#bbdefb"; c.stroke();
  text(c, String(d.cost), 15, 16, `bold 16px ${SANS}`, "#ffffff");
  text(c, "oil", 15, 34, `8px ${SANS}`, "#1565c0");
  const pw = d.power + (card.bonus || 0);
  c.beginPath(); c.moveTo(w - 16, h - 30); c.lineTo(w - 4, h - 24); c.lineTo(w - 4, h - 12); c.quadraticCurveTo(w - 4, h - 3, w - 16, h - 1); c.quadraticCurveTo(w - 28, h - 3, w - 28, h - 12); c.lineTo(w - 28, h - 24); c.closePath();
  c.fillStyle = card.bonus ? "#2e7d32" : "#37474f"; c.fill(); c.strokeStyle = "#eceff1"; c.lineWidth = 1.6; c.stroke();
  text(c, String(pw), w - 16, h - 15, `bold 16px ${SANS}`, "#ffffff");
  // suit + rules text
  text(c, suit.name.toUpperCase() + (d.rare ? "  ★ RELIC" : ""), w / 2, h * 0.665, `bold ${Math.max(8, w * 0.075)}px ${SANS}`, suit.dark);
  if (h > 105) wrap(c, d.text, w / 2 - 7, h * 0.75, w - 44, 12.5, `${Math.max(10, w * 0.09)}px ${SANS}`, "#33475c");
  if (opts.dim) { rr(c, 0, 0, w, h, w * 0.09); c.fillStyle = "rgba(10,20,36,0.52)"; c.fill(); }
  if (opts.intent) { rr(c, -3, -3, w + 6, h + 6, w * 0.1); c.lineWidth = 3.4; c.strokeStyle = "#ff5252"; c.stroke(); }
  c.restore();
}

function portrait(c, who, x, y, r) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0, r, 0, 7); const g = c.createRadialGradient(-r * 0.3, -r * 0.4, 4, 0, 0, r);
  g.addColorStop(0, who === "you" ? "#2a5a7b" : "#4a2c4f"); g.addColorStop(1, "#0b2036"); c.fillStyle = g; c.fill();
  c.lineWidth = 3; c.strokeStyle = who === "you" ? "#ffd54f" : "#ef9a9a"; c.stroke();
  c.clip();
  // shoulders / coat
  c.fillStyle = who === "you" ? "#f6b73c" : "#5e35b1";
  c.beginPath(); c.ellipse(0, r * 1.05, r * 0.78, r * 0.62, 0, 0, 7); c.fill();
  // face
  c.fillStyle = "#f2c49b"; c.beginPath(); c.arc(0, -r * 0.12, r * 0.42, 0, 7); c.fill();
  if (who === "you") { // keeper's sou'wester hat + beard + lantern
    c.fillStyle = "#f9a825"; c.beginPath(); c.ellipse(0, -r * 0.42, r * 0.62, r * 0.2, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(0, -r * 0.44, r * 0.4, Math.PI, 0); c.fill();
    c.fillStyle = "#e8e3d8"; c.beginPath(); c.ellipse(0, r * 0.22, r * 0.34, r * 0.3, 0, 0, Math.PI); c.fill();
    suitIcon(c, "lantern", r * 0.62, r * 0.55, r * 0.3, "#ffd54f");
  } else { // Mara: ink-dark hair, chart hat, compass
    c.fillStyle = "#1c1428"; c.beginPath(); c.arc(0, -r * 0.3, r * 0.48, Math.PI * 0.95, Math.PI * 2.05); c.fill();
    c.fillRect(-r * 0.5, -r * 0.34, r * 0.2, r * 0.85); c.fillRect(r * 0.3, -r * 0.34, r * 0.2, r * 0.85);
    c.strokeStyle = "#ffd54f"; c.lineWidth = 2.4; c.beginPath(); c.arc(r * 0.6, r * 0.55, r * 0.24, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(r * 0.6, r * 0.55); c.lineTo(r * 0.72, r * 0.4); c.moveTo(r * 0.6, r * 0.55); c.lineTo(r * 0.5, r * 0.68); c.stroke();
  }
  c.fillStyle = "#263238"; c.beginPath(); c.arc(-r * 0.15, -r * 0.14, r * 0.045, 0, 7); c.arc(r * 0.15, -r * 0.14, r * 0.045, 0, 7); c.fill();
  c.strokeStyle = "#8d5a3b"; c.lineWidth = 2; c.beginPath(); c.arc(0, r * 0.02, r * 0.14, who === "you" ? 0.2 : 3.3, who === "you" ? Math.PI - 0.2 : Math.PI * 2 - 0.3); c.stroke();
  c.restore();
}

function hullBar(c, x, y, w, hull, label, color) {
  text(c, label, x, y - 13, `bold 12px ${SANS}`, "#cfe6f7", "left");
  rr(c, x, y - 6, w, 13, 6); c.fillStyle = "rgba(0,0,0,0.5)"; c.fill();
  rr(c, x + 1, y - 5, Math.max(0, (w - 2) * hull / START_HULL), 11, 5); c.fillStyle = color; c.fill();
  text(c, `${Math.max(0, hull)} / ${START_HULL}`, x + w / 2, y + 1, `bold 11px ${SANS}`, "#ffffff");
}
function lanternRow(c, x, y, n, label) {
  text(c, label, x, y, `bold 12px ${SANS}`, "#cfe6f7", "left");
  for (let i = 0; i < 10; i++) suitIcon(c, "lantern", x + 76 + i * 15, y, 6.5, i < n ? "#ffd54f" : "rgba(255,255,255,0.22)");
  text(c, String(n), x + 76 + 10 * 15 + 6, y, `bold 14px ${SANS}`, "#ffd54f", "left");
}

export function drawPlay(c, s, ui) {
  drawBackground(c, s);
  s.hits = [];
  const shakeX = s.shake > 0 ? Math.sin(s.time * 70) * s.shake * 0.5 : 0;
  c.save(); c.translate(shakeX, 0);

  // ---- rival rail (top-left) + her face-up hand (top-center) ----
  portrait(c, "rival", 64, 62, 44);
  text(c, "MARA VANE", 64, 122, `bold 15px ${SERIF}`, "#ffcdd2");
  text(c, "Storm Cartographer", 64, 140, `11px ${SANS}`, "#b0c4de");
  hullBar(c, 122, 44, 150, s.rival.hull, "HER HULL", "#ef5350");
  lanternRow(c, 122, 78, s.rival.lanterns, "LAMPS");
  text(c, `deck ${s.rival.deck.length}`, 122, 104, `11px ${SANS}`, "#90a9c4", "left");

  const rh = s.rival.hand, rw = 96, rhh = 128, rStart = 640 - (rh.length * (rw + 10) - 10) / 2;
  text(c, "HER HAND - FACE UP. RED = SHE PLAYS IT THIS TIDE", 640, 16, `bold 12px ${SANS}`, "#ffcdd2");
  rh.forEach((card, i) => {
    const intent = s.intent.find(it => it.uid === card.uid);
    const x = rStart + i * (rw + 10), y = 26;
    drawCard(c, card, x, y, rw, rhh, { intent: !!intent, tilt: (i - (rh.length - 1) / 2) * 0.03 });
    if (intent) {
      const tx = LANES[intent.lane].x;
      c.strokeStyle = "#ff5252"; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath();
      c.moveTo(x + rw / 2, y + rhh + 4); c.quadraticCurveTo((x + rw / 2 + tx) / 2, 196, tx, 208); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#ff5252"; c.beginPath(); c.moveTo(tx, 222); c.lineTo(tx - 9, 204); c.lineTo(tx + 9, 204); c.fill();
    }
  });

  // ---- tide counter (top-right) ----
  rr(c, 1078, 8, 188, 112, 14); c.fillStyle = "rgba(5,20,38,0.72)"; c.fill(); c.strokeStyle = "rgba(255,213,79,0.5)"; c.lineWidth = 1.4; c.stroke();
  text(c, `TIDE ${s.tide} / ${MAX_TIDE}`, 1168, 34, `bold 22px ${SERIF}`, "#ffffff");
  for (let i = 0; i < MAX_TIDE; i++) { c.beginPath(); c.arc(1108 + i * 17, 60, 6, 0, 7); c.fillStyle = i < s.tide ? "#ffd54f" : "rgba(255,255,255,0.25)"; c.fill(); }
  text(c, "first to 10 lanterns,", 1168, 86, `12px ${SANS}`, "#b0c4de");
  text(c, "or crack her hull", 1168, 104, `12px ${SANS}`, "#b0c4de");

  // ---- three lanes ----
  LANES.forEach((lane, i) => {
    const L = s.lanes[i], t = laneTotals(s, i), x = lane.x - 140, y = 168, w = 280, h = 344;
    const targeted = ui.hoverLane === i && s.selected >= 0;
    rr(c, x, y, w, h, 16);
    const lg = c.createLinearGradient(0, y, 0, y + h);
    lg.addColorStop(0, "rgba(16,42,70,0.88)"); lg.addColorStop(1, "rgba(8,30,54,0.92)");
    c.fillStyle = lg; c.fill();
    c.lineWidth = targeted ? 4 : 2; c.strokeStyle = targeted ? "#ffd54f" : (L.winner === "you" ? "#ffd54f" : L.winner === "rival" ? "#ef5350" : "rgba(140,190,230,0.5)"); c.stroke();
    // dock planks at lane foot
    c.fillStyle = "rgba(101,67,33,0.85)"; for (let p = 0; p < 7; p++) c.fillRect(x + 8 + p * 39, y + h - 16, 34, 9);
    text(c, lane.name, lane.x, y + 24, `bold 21px ${SERIF}`, "#ffffff");
    text(c, lane.prize, lane.x, y + 46, `12px ${SANS}`, "#ffd54f");
    // her played cards
    drawPlayed(c, L.theirs, lane.x, y + 54);
    // totals + tide gauge in the middle: the readable heart of the lane
    const midY = y + 158;
    c.beginPath(); c.arc(lane.x - 52, midY, 27, 0, 7); c.fillStyle = t.theirs > t.mine ? "#c62828" : "rgba(0,0,0,0.45)"; c.fill();
    c.lineWidth = 2; c.strokeStyle = "#ef9a9a"; c.stroke();
    text(c, String(t.theirs), lane.x - 52, midY + 1, `bold 26px ${SANS}`, "#ffffff");
    text(c, "vs", lane.x, midY, `italic bold 17px ${SERIF}`, "#b0c4de");
    c.beginPath(); c.arc(lane.x + 52, midY, 27, 0, 7); c.fillStyle = t.mine > t.theirs ? "#2e7d32" : "rgba(0,0,0,0.45)"; c.fill();
    c.strokeStyle = "#a5d6a7"; c.stroke();
    text(c, String(t.mine), lane.x + 52, midY + 1, `bold 26px ${SANS}`, "#ffffff");
    // tide gauge -3..+3
    for (let k = -3; k <= 3; k++) {
      const gx = lane.x + k * 26, gy = midY + 40;
      c.beginPath(); c.arc(gx, gy, k === 0 ? 5 : 7, 0, 7);
      c.fillStyle = (L.tide > 0 && k > 0 && k <= L.tide) ? "#42a5f5" : (L.tide < 0 && k < 0 && k >= L.tide) ? "#ef5350" : "rgba(255,255,255,0.18)";
      c.fill();
    }
    text(c, L.tide === 0 ? "tide even" : L.tide > 0 ? `your tide +${L.tide}` : `her tide ${L.tide}`, lane.x, midY + 60, `bold 12px ${SANS}`, L.tide > 0 ? "#90caf9" : L.tide < 0 ? "#ef9a9a" : "#90a9c4");
    drawPlayed(c, L.yours, lane.x, y + 238);
    s.hits.push({ kind: "lane", lane: i, x, y, w, h });
  });

  // ---- your rail (bottom-left) ----
  portrait(c, "you", 64, 592, 46);
  text(c, "TIDE-KEEPER", 64, 652, `bold 13px ${SERIF}`, "#ffe082");
  hullBar(c, 122, 566, 150, s.you.hull, "YOUR HULL", "#66bb6a");
  lanternRow(c, 122, 600, s.you.lanterns, "LAMPS");
  text(c, "OIL", 122, 634, `bold 12px ${SANS}`, "#cfe6f7", "left");
  for (let i = 0; i < Math.max(4, s.you.oil); i++) {
    c.beginPath(); c.arc(168 + i * 24, 634, 10, 0, 7);
    c.fillStyle = i < s.you.oil ? "#42a5f5" : "rgba(255,255,255,0.15)"; c.fill();
    c.strokeStyle = "#bbdefb"; c.lineWidth = 1.6; c.stroke();
    if (i < s.you.oil) text(c, "◆", 168 + i * 24, 635, `10px ${SANS}`, "#e3f2fd");
  }
  text(c, `deck ${s.you.deck.length} · discard ${s.you.discard.length}`, 122, 664, `11px ${SANS}`, "#90a9c4", "left");
  text(c, "LANTERN TIDE", 122, 532, `bold 18px ${SERIF}`, "#ffd54f", "left");

  // ---- your hand (bottom-center) ----
  const hand = s.you.hand, cw = 122, ch = 162, startX = 640 - (hand.length * (cw + 12) - 12) / 2;
  hand.forEach((card, i) => {
    const sel = s.selected === i, afford = card.def.cost <= s.you.oil;
    const lift = sel ? 12 : (ui.hoverCard === i ? 8 : 0);
    const x = startX + i * (cw + 12), y = 548 - lift;
    drawCard(c, card, x, y, cw, ch, { dim: !afford, glow: sel ? "#ffd54f" : (afford ? "rgba(255,213,79,0.35)" : null), tilt: sel ? 0 : (i - (hand.length - 1) / 2) * 0.022 });
    text(c, String(i + 1), x + cw / 2, y + ch + 4, `bold 11px ${SANS}`, "rgba(255,255,255,0.65)");
    s.hits.push({ kind: "card", index: i, x, y, w: cw, h: ch });
  });

  // ---- END TIDE button + hint (right rail) ----
  const bx = 1046, by = 556, bw = 208, bh = 62;
  const canEnd = s.phase === "play";
  rr(c, bx, by, bw, bh, 14);
  const bg2 = c.createLinearGradient(0, by, 0, by + bh); bg2.addColorStop(0, canEnd ? "#ffb300" : "#546e7a"); bg2.addColorStop(1, canEnd ? "#e65100" : "#37474f");
  c.fillStyle = bg2; c.fill(); c.lineWidth = 2.4; c.strokeStyle = "#ffe082"; c.stroke();
  text(c, "END TIDE  ⏎", bx + bw / 2, by + 24, `bold 23px ${SERIF}`, "#ffffff");
  text(c, "Mara plays, lanes resolve", bx + bw / 2, by + 46, `11px ${SANS}`, "#fff3e0");
  s.hits.push({ kind: "end", x: bx, y: by, w: bw, h: bh });
  text(c, s.selected >= 0 ? "Now click a lane (or Q / W / E)" : "Click a card, then a lane", 1150, 644, `bold 13px ${SANS}`, "#ffe082");
  text(c, "1-5 pick · H help · M sound", 1150, 666, `11px ${SANS}`, "#90a9c4");

  // banner: last resolution, readable at a glance
  if (s.banner) {
    rr(c, 330, 508, 620, 24, 12); c.fillStyle = "rgba(4,18,34,0.82)"; c.fill();
    c.strokeStyle = "rgba(255,213,79,0.55)"; c.lineWidth = 1.4; c.stroke();
    text(c, s.banner, 640, 521, `bold 14px ${SANS}`, "#ffe082");
  }
  c.restore();
  drawFx(c, s);
  if (s.help) drawHelp(c);
}

function drawPlayed(c, cards, cx, y) {
  if (!cards.length) { text(c, "· open water ·", cx, y + 40, `italic 13px ${SERIF}`, "rgba(176,196,222,0.55)"); return; }
  const w = 62, h = 82, start = cx - (cards.length * (w + 8) - 8) / 2;
  cards.forEach((card, i) => drawCard(c, card, start + i * (w + 8), y, w, h, { tilt: (i - (cards.length - 1) / 2) * 0.04 }));
}

function drawFx(c, s) {
  for (const p of s.fx) {
    const age = s.time - p.born; if (age > p.life) continue;
    c.globalAlpha = 1 - age / p.life; c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x + p.vx * age, p.y + p.vy * age + 190 * age * age, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of s.floats) {
    const age = s.time - f.born; if (age > 1.9) continue;
    c.globalAlpha = Math.min(1, (1.9 - age) / 0.7);
    text(c, f.text, f.x, f.y - age * 34, `bold 21px ${SERIF}`, f.color);
  }
  c.globalAlpha = 1;
}

function drawHelp(c) {
  rr(c, 290, 96, 700, 500, 20); c.fillStyle = "rgba(5,20,38,0.96)"; c.fill();
  c.lineWidth = 2.4; c.strokeStyle = "#ffd54f"; c.stroke();
  text(c, "HOW THE TIDE WORKS", 640, 140, `bold 30px ${SERIF}`, "#ffd54f");
  const lines = [
    "Mara Vane redrew your coast wrong, and the sea believes her.",
    "Each tide: spend oil to play cards into the Harbor, the Reef",
    "and the Lighthouse. Her hand is face up - red cards are the",
    "ones she will play, arrows show where. Out-plan her.",
    "",
    "Win a lane (your total beats hers) for its prize:",
    "Harbor +2 lanterns · Reef 3 hull damage · Lighthouse lantern + oil.",
    "First to 10 lanterns, or crack her hull to 0. After 8 tides,",
    "most lanterns wins. The tide gauge in each lane is permanent:",
    "Wave and Anchor cards push it, and it adds power every tide.",
    "",
    "Lantern = draw/oil · Anchor = shield · Gull = echo/spread · Wave = tide/splash",
    "Draft a relic card after tides 2, 4 and 6. Keys: 1-5, Q/W/E, Enter, H, M, R.",
  ];
  lines.forEach((l, i) => text(c, l, 640, 186 + i * 27, `16px ${SANS}`, "#e3f0fb"));
  text(c, "press H or click to close", 640, 566, `italic 13px ${SERIF}`, "#90a9c4");
}

export function drawTitle(c, s, ui) {
  drawBackground(c, s);
  s.hits = [];
  // hero fan of cards
  const fan = ["moon-tide", "beacon-heart", "glass-breaker", "gull-parliament", "barnacle-wall"];
  fan.forEach((id, i) => {
    const card = { def: s.you.deck.find(d => d.def.id === id)?.def || s.you.hand[0].def, bonus: 0 };
    drawCard(c, card, 640 - 78 + (i - 2) * 118, 356 + Math.abs(i - 2) * 16, 156, 208, { tilt: (i - 2) * 0.13, glow: i === 2 ? "rgba(255,213,79,0.7)" : null });
  });
  portrait(c, "you", 196, 452, 74); portrait(c, "rival", 1084, 452, 74);
  text(c, "YOU, TIDE-KEEPER", 196, 548, `bold 16px ${SERIF}`, "#ffe082");
  text(c, "MARA VANE", 1084, 548, `bold 16px ${SERIF}`, "#ffcdd2");
  text(c, "Storm Cartographer", 1084, 570, `12px ${SANS}`, "#b0c4de");
  // title block
  c.shadowColor = "rgba(0,0,0,0.7)"; c.shadowBlur = 18;
  text(c, "LANTERN TIDE", 640, 108, `bold 92px ${SERIF}`, "#ffd54f");
  c.shadowBlur = 0;
  text(c, "THE CARDS THAT MOVE THE SEA", 640, 168, `bold 24px ${SANS}`, "#e3f0fb");
  text(c, "She redrew your coast wrong. Tonight, the sea believes her.", 640, 206, `italic 20px ${SERIF}`, "#b0c4de");
  text(c, "Win the Harbor, the Reef and the Lighthouse across 8 tides. Her hand is face up - out-plan her.", 640, 238, `15px ${SANS}`, "#90a9c4");
  // start button
  const bx = 490, by = 606, bw = 300, bh = 66;
  rr(c, bx, by, bw, bh, 16);
  const g = c.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, "#ffb300"); g.addColorStop(1, "#e65100");
  c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = "#ffe082"; c.stroke();
  text(c, "LIGHT THE LAMPS  ⏎", 640, by + 34, `bold 26px ${SERIF}`, "#ffffff");
  s.hits.push({ kind: "start", x: bx, y: by, w: bw, h: bh });
  text(c, "mouse + keyboard · 1-5 pick a card · Q/W/E play it · Enter ends the tide · H help", 640, 696, `13px ${SANS}`, "#90a9c4");
  drawFx(c, s);
  if (s.help) drawHelp(c);
}

export function drawDraft(c, s, ui) {
  drawPlay(c, s, ui);
  c.fillStyle = "rgba(3,12,24,0.78)"; c.fillRect(0, 0, W, H);
  s.hits = [];
  text(c, "THE TIDE GIVES BACK", 640, 92, `bold 44px ${SERIF}`, "#ffd54f");
  text(c, `Tide ${s.tide} begins. Choose one relic card for your hand - the others wash away.`, 640, 136, `16px ${SANS}`, "#e3f0fb");
  s.draft.forEach((card, i) => {
    const x = 640 - 110 + (i - 1) * 270, y = 196 + (ui.hoverCard === i ? -14 : 0);
    drawCard(c, card, x, y, 220, 294, { glow: ui.hoverCard === i ? "#ffd54f" : "rgba(255,213,79,0.4)" });
    text(c, `press ${i + 1}`, x + 110, y + 322, `bold 14px ${SANS}`, "#ffe082");
    s.hits.push({ kind: "draft", index: i, x, y, w: 220, h: 294 });
  });
}

export function drawEnd(c, s, ui, win) {
  drawBackground(c, s, win ? "win" : "lose");
  s.hits = [];
  portrait(c, win ? "you" : "rival", 640, 232, 78);
  c.shadowColor = "rgba(0,0,0,0.65)"; c.shadowBlur = 16;
  text(c, win ? "THE COAST IS YOURS AGAIN" : "THE CHART WAS WRONG", 640, 96, `bold 58px ${SERIF}`, win ? "#ffe082" : "#ef9a9a");
  c.shadowBlur = 0;
  text(c, win ? "Dawn finds every lamp lit and Mara's ink running off the page."
             : "Mara folds your harbor into her map. The lamps go out one by one.",
       640, 142, `italic 19px ${SERIF}`, "#e3f0fb");
  // score table: both totals, readable in one frame
  rr(c, 390, 336, 500, 196, 18); c.fillStyle = "rgba(5,20,38,0.88)"; c.fill();
  c.lineWidth = 2.2; c.strokeStyle = win ? "#ffd54f" : "#ef9a9a"; c.stroke();
  const rows = [
    ["", "YOU", "MARA"],
    ["Lanterns lit", s.you.lanterns, s.rival.lanterns],
    ["Hull remaining", Math.max(0, s.you.hull), Math.max(0, s.rival.hull)],
    ["Lanes won", s.stats.lanesWon, s.stats.lanesLost],
    ["Cards played", s.stats.played, "-"],
    ["Biggest card", s.stats.biggest + " power", "-"],
  ];
  rows.forEach((r, i) => {
    const y = 368 + i * 30;
    text(c, r[0], 430, y, `${i === 0 ? "bold " : ""}16px ${SANS}`, "#b0c4de", "left");
    text(c, String(r[1]), 720, y, `bold 17px ${SANS}`, "#ffe082");
    text(c, String(r[2]), 820, y, `bold 17px ${SANS}`, "#ffcdd2");
  });
  const bx = 490, by = 566, bw = 300, bh = 62;
  rr(c, bx, by, bw, bh, 16);
  const g = c.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, "#ffb300"); g.addColorStop(1, "#e65100");
  c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = "#ffe082"; c.stroke();
  text(c, "SAIL AGAIN  (R)", 640, by + 32, `bold 25px ${SERIF}`, "#ffffff");
  s.hits.push({ kind: "restart", x: bx, y: by, w: bw, h: bh });
  drawFx(c, s);
}
