// LANTERN TIDE - entry point: input (mouse + keyboard), sound, shot staging.
import { newGame, playCard, endTide, pickDraft, splash, float } from "./engine.js";
import { byId, rivalById } from "./cards.js";
import { drawPlay, drawTitle, drawDraft, drawEnd, W, H } from "./render.js";

const canvas = document.getElementById("game");
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
let s = newGame(seed);
const ui = { hoverCard: -1, hoverLane: -1 };

// ---------- tiny WebAudio synth: splashes, chimes, thuds. No audio files. ----------
let audio = null;
function tone(freq, dur, type = "sine", gain = 0.12, slide = 0) {
  if (s.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch { /* sound is decoration */ }
}
const sfx = {
  pick: () => tone(660, 0.09, "triangle", 0.08),
  play: () => { tone(320, 0.22, "sine", 0.14, -180); tone(880, 0.16, "triangle", 0.07); },
  end:  () => { tone(196, 0.4, "sine", 0.16, -60); tone(392, 0.3, "triangle", 0.08); },
  draft:() => { tone(523, 0.18, "triangle", 0.1); setTimeout(() => tone(784, 0.24, "triangle", 0.1), 110); },
  win:  () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.12), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, "sine", 0.12), i * 170)),
};

function announce() {
  status.textContent = s.screen === "title" ? "Lantern Tide title screen. Press Enter to start."
    : s.screen === "win" ? "You win. The coast is yours again."
    : s.screen === "lose" ? "You lose. The chart was wrong."
    : s.screen === "draft" ? "Choose a relic card, keys 1 to 3."
    : `Tide ${s.tide}. Your hull ${s.you.hull}, lanterns ${s.you.lanterns}, oil ${s.you.oil}. Mara hull ${s.rival.hull}, lanterns ${s.rival.lanterns}. ${s.banner}`;
}

function start() { const keepMuted = s.muted; s = newGame(seed + Math.floor(Math.random() * 100000)); s.muted = keepMuted; s.screen = "play"; s.banner = "Tide 1 - Mara's red card shows where she will strike."; announce(); }

function act(hit) {
  if (!hit) return;
  if (s.help) { s.help = false; return; }
  if (hit.kind === "start" || hit.kind === "restart") { sfx.draft(); start(); }
  else if (hit.kind === "card") { s.selected = s.selected === hit.index ? -1 : hit.index; sfx.pick(); }
  else if (hit.kind === "lane") {
    if (s.selected >= 0 && playCard(s, s.selected, hit.lane)) { sfx.play(); if (s.screen === "win") sfx.win(); }
    else if (s.selected >= 0) tone(140, 0.15, "square", 0.06);
  }
  else if (hit.kind === "end") {
    const before = s.screen; endTide(s); sfx.end();
    if (s.screen === "win") sfx.win(); else if (s.screen === "lose") sfx.lose(); else if (s.screen === "draft") sfx.draft();
    void before;
  }
  else if (hit.kind === "draft") { pickDraft(s, hit.index); sfx.draft(); }
  announce();
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener("pointermove", e => {
  const p = toGame(e); ui.hoverCard = -1; ui.hoverLane = -1;
  for (const hit of [...(s.hits || [])].reverse()) {
    if (p.x >= hit.x && p.x <= hit.x + hit.w && p.y >= hit.y && p.y <= hit.y + hit.h) {
      if (hit.kind === "card" || hit.kind === "draft") ui.hoverCard = hit.index;
      if (hit.kind === "lane") ui.hoverLane = hit.lane;
      break;
    }
  }
});
canvas.addEventListener("pointerdown", e => {
  const p = toGame(e);
  for (const hit of [...(s.hits || [])].reverse()) {
    if (p.x >= hit.x && p.x <= hit.x + hit.w && p.y >= hit.y && p.y <= hit.y + hit.h) { act(hit); return; }
  }
  if (s.help) s.help = false;
});
window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (k === "m") { s.muted = !s.muted; return; }
  if (k === "h") { s.help = !s.help; return; }
  if (s.help) { s.help = false; return; }
  if (k === "r" && s.screen !== "play") { start(); return; }
  if (s.screen === "title" && (k === "enter" || k === " ")) { sfx.draft(); start(); return; }
  if (s.screen === "draft" && ["1", "2", "3"].includes(k)) { pickDraft(s, Number(k) - 1); sfx.draft(); announce(); return; }
  if (s.screen !== "play") return;
  if (["1", "2", "3", "4", "5", "6", "7"].includes(k)) { const i = Number(k) - 1; if (s.you.hand[i]) { s.selected = i; sfx.pick(); } }
  else if (["q", "w", "e"].includes(k)) { const lane = "qwe".indexOf(k); if (s.selected >= 0 && playCard(s, s.selected, lane)) { sfx.play(); announce(); } }
  else if (k === "enter" || k === " ") { e.preventDefault(); act({ kind: "end" }); }
});

// ---------- deterministic screenshot staging (?shot=cover|title|win|lose) ----------
function staged(id, bonus = 0, rival = false) {
  return { uid: Math.floor(Math.random() * 1e9), def: rival ? rivalById[id] : byId[id], bonus, born: 0 };
}
function stageShot(name) {
  s.frozen = true; s.time = 4.2;
  if (name === "title") { s.screen = "title"; return; }
  s.screen = "play"; s.tide = 4;
  s.you.hull = 13; s.you.lanterns = 5; s.you.oil = 3;
  s.rival.hull = 9; s.rival.lanterns = 3;
  s.lanes[0].yours = [staged("harbor-lamp"), staged("gull-scout", 2)];
  s.lanes[0].theirs = [staged("r-ink-lamp", 0, true)];
  s.lanes[0].tide = 1;
  s.lanes[1].yours = [staged("ninth-wave"), staged("iron-anchor", 2)];
  s.lanes[1].theirs = [staged("r-cold-swell", 0, true), staged("r-rust-chain", 0, true)];
  s.lanes[1].tide = 2;
  s.lanes[2].yours = [staged("beacon-heart")];
  s.lanes[2].theirs = [staged("r-drowned-bell", 2, true)];
  s.lanes[2].tide = -1;
  s.you.hand = [staged("glass-breaker"), staged("kindled-wick"), staged("storm-gull"), staged("undertow"), staged("reef-chain")];
  s.rival.hand = [staged("r-riptide", 0, true), staged("r-black-gull", 0, true), staged("r-false-light", 0, true), staged("r-salt-hex", 0, true), staged("r-storm-lens", 0, true)];
  s.intent = [{ uid: s.rival.hand[0].uid, lane: 1 }, { uid: s.rival.hand[1].uid, lane: 2 }];
  s.selected = 0;
  s.banner = "THE NINTH WAVE BREAKS OVER THE REEF - your tide +2. Glass Breaker is ready.";
  splash(s, 640, 392, "wave"); splash(s, 640, 392, "lantern");
  if (name === "win" || name === "lose") {
    s.screen = name; s.tide = 7; s.selected = -1; s.banner = ""; s.fx = []; s.floats = [];
    if (name === "win") { s.you.lanterns = 10; s.rival.lanterns = 4; s.you.hull = 11; s.rival.hull = 0; s.stats = { played: 21, lanesWon: 13, lanesLost: 5, biggest: 9 }; }
    else { s.you.lanterns = 3; s.rival.lanterns = 10; s.you.hull = 0; s.rival.hull = 8; s.stats = { played: 18, lanesWon: 6, lanesLost: 12, biggest: 8 }; }
  }
}
const shot = params.get("shot");
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!s.frozen) {
    s.time += dt;
    s.shake = Math.max(0, s.shake - dt * 26);
    s.fx = s.fx.filter(p => s.time - p.born < p.life);
    s.floats = s.floats.filter(f => s.time - f.born < 2);
  }
  if (s.screen === "title") drawTitle(ctx, s, ui);
  else if (s.screen === "draft") drawDraft(ctx, s, ui);
  else if (s.screen === "win") drawEnd(ctx, s, ui, true);
  else if (s.screen === "lose") drawEnd(ctx, s, ui, false);
  else drawPlay(ctx, s, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
window.__game = { get state() { return s; }, act, start };
