// LANTERN TIDE engine: a complete turn-based card duel across three sea lanes.
// You are the tide-keeper of Gullharbor. Mara Vane, the Storm Cartographer,
// has redrawn your coast wrong on purpose, and tonight the sea believes her.
// Win lanes to light lanterns and crack her hull; lose lanes and she cracks yours.
import { CARDS, RELICS, RIVAL_CARDS, byId, rivalById } from "./cards.js";

export const LANES = [
  { id:"harbor",     name:"HARBOR",     prize:"win: +2 lanterns",        x:330 },
  { id:"reef",       name:"THE REEF",   prize:"win: 3 hull damage",      x:640 },
  { id:"lighthouse", name:"LIGHTHOUSE", prize:"win: +1 lantern, +1 oil", x:950 },
];
export const MAX_TIDE = 8;      // tides (rounds) in one duel
export const START_HULL = 18;

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let uid = 1;
const inst = (def, owner) => ({ uid: uid++, def, owner, bonus: 0, born: 0 });

export function newGame(seed = 7) {
  const rng = mulberry(seed);
  const deck = [];
  for (const c of CARDS) { deck.push(inst(c, "you")); if (c.cost <= 2) deck.push(inst(c, "you")); }
  shuffle(deck, rng);
  const rdeck = [];
  for (const c of RIVAL_CARDS) { rdeck.push(inst(c, "rival")); rdeck.push(inst(c, "rival")); }
  shuffle(rdeck, rng);
  const s = {
    rng, screen: "title", tide: 1, phase: "play",
    you:   { hull: START_HULL, lanterns: 0, oil: 4, oilNext: 0, hand: [], deck, discard: [] },
    rival: { hull: START_HULL, lanterns: 0, hand: [], deck: rdeck, discard: [] },
    lanes: LANES.map(() => ({ yours: [], theirs: [], tide: 0, flash: 0, winner: null })),
    selected: -1, intent: [], banner: "", bannerSub: "", log: [],
    draft: null, stats: { played: 0, lanesWon: 0, lanesLost: 0, biggest: 0 },
    fx: [], floats: [], shake: 0, time: 0, frozen: false, help: false, muted: false,
    lastResult: null,
  };
  draw(s, "you", 5); draw(s, "rival", 5);
  planIntent(s);
  return s;
}

function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }

export function draw(s, who, n) {
  const p = s[who];
  for (let i = 0; i < n; i++) {
    if (!p.deck.length) { p.deck = p.discard.splice(0); shuffle(p.deck, s.rng); }
    if (p.deck.length && p.hand.length < 7) p.hand.push(p.deck.pop());
  }
}

// Lane totals: card power + bonuses + the tide itself. Positive tide is your
// sea rising; negative tide is Mara's chart pulling the water her way.
export function laneTotals(s, i) {
  const L = s.lanes[i];
  const mine = L.yours.reduce((a, c) => a + c.def.power + c.bonus, 0) + Math.max(0, L.tide);
  const theirs = L.theirs.reduce((a, c) => a + c.def.power + c.bonus, 0) + Math.max(0, -L.tide);
  return { mine, theirs };
}

// Mara telegraphs her plays face-up: every intent card is outlined in her hand
// with a red arrow to its lane, so every tide is a readable puzzle.
export function planIntent(s) {
  s.intent = [];
  const plays = s.tide >= 5 ? 3 : 2;
  const hand = [...s.rival.hand].sort((a, b) => b.def.power - a.def.power);
  for (let k = 0; k < Math.min(plays, hand.length); k++) {
    const card = hand[k];
    // She attacks the lane she is closest to winning, or the Reef for damage.
    let best = 0, bestScore = -1e9;
    for (let i = 0; i < 3; i++) {
      const t = laneTotals(s, i);
      const planned = s.intent.filter(x => x.lane === i).length * 2.5; // she concentrates force
      const score = (t.theirs + planned + card.def.power - t.mine) + (i === 1 ? 1.5 : i === 0 ? 2.5 : 1) + s.rng() * 1.2;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    s.intent.push({ uid: card.uid, lane: best });
  }
}

function applyEffect(s, card, laneIdx, who) {
  const L = s.lanes[laneIdx], me = s[who], foe = who === "you" ? s.rival : s.you;
  const dir = who === "you" ? 1 : -1;
  switch (card.def.effect) {
    case "draw": if (who === "you") draw(s, "you", 1); break;
    case "oil": if (who === "you") me.oilNext += 1; break;
    case "shield": card.bonus += 2; break;
    case "tide": L.tide = Math.max(-3, Math.min(3, L.tide + dir)); break;
    case "splash": foe.hull -= 2; float(s, LANES[laneIdx].x, who === "you" ? 150 : 470, "-2 hull", "#ff8a80"); break;
    case "mend": me.hull = Math.min(START_HULL, me.hull + 3); float(s, LANES[laneIdx].x, 470, "+3 hull", "#a5d6a7"); break;
    case "echo": { const friends = (who === "you" ? L.yours : L.theirs).length - 1; if (friends > 0) card.bonus += 2; break; }
    case "spread": for (const j of [laneIdx - 1, laneIdx + 1]) if (s.lanes[j]) {
      const side = who === "you" ? s.lanes[j].yours : s.lanes[j].theirs;
      if (side.length) side[side.length - 1].bonus += 1; else { const ghost = inst(byId["gull-scout"], who); ghost.def = { ...ghost.def, name:"Gull gust", power:1, cost:0, text:"" }; ghost.ghost = true; side.push(ghost); }
    } break;
  }
}

export function playCard(s, handIdx, laneIdx) {
  if (s.screen !== "play" || s.phase !== "play") return false;
  const card = s.you.hand[handIdx];
  if (!card || card.def.cost > s.you.oil) return false;
  s.you.hand.splice(handIdx, 1);
  s.you.oil -= card.def.cost;
  card.born = s.time;
  s.lanes[laneIdx].yours.push(card);
  applyEffect(s, card, laneIdx, "you");
  s.stats.played++;
  s.stats.biggest = Math.max(s.stats.biggest, card.def.power + card.bonus);
  s.selected = -1;
  splash(s, LANES[laneIdx].x, 400, card.def.suit);
  checkEnd(s);
  return true;
}

export function endTide(s) {
  if (s.screen !== "play" || s.phase !== "play") return;
  s.phase = "resolve";
  // Mara plays her telegraphed cards.
  for (const it of s.intent) {
    const i = s.rival.hand.findIndex(c => c.uid === it.uid);
    if (i < 0) continue;
    const card = s.rival.hand.splice(i, 1)[0];
    card.born = s.time;
    s.lanes[it.lane].theirs.push(card);
    applyEffect(s, card, it.lane, "rival");
    splash(s, LANES[it.lane].x, 250, card.def.suit);
  }
  s.intent = [];
  // Resolve every lane that was contested this tide.
  const results = [];
  for (let i = 0; i < 3; i++) {
    const L = s.lanes[i], t = laneTotals(s, i);
    if (!L.yours.length && !L.theirs.length) { L.winner = null; continue; }
    if (t.mine > t.theirs) {
      L.winner = "you"; s.stats.lanesWon++;
      if (i === 0) { s.you.lanterns += 2; float(s, LANES[i].x, 330, "+2 lanterns", "#ffd54f"); }
      if (i === 1) { s.rival.hull -= 3; float(s, LANES[i].x, 330, "REEF! -3 hull", "#ff8a80"); s.shake = 8; }
      if (i === 2) { s.you.lanterns += 1; s.you.oilNext += 1; float(s, LANES[i].x, 330, "+1 lantern +1 oil", "#ffd54f"); }
      results.push(`${LANES[i].name} yours ${t.mine}-${t.theirs}`);
    } else if (t.theirs > t.mine) {
      L.winner = "rival"; s.stats.lanesLost++;
      if (i === 0) { s.rival.lanterns += 2; float(s, LANES[i].x, 330, "Mara +2 lanterns", "#ef9a9a"); }
      if (i === 1) { s.you.hull -= 3; float(s, LANES[i].x, 330, "REEF! -3 your hull", "#ff8a80"); s.shake = 10; }
      if (i === 2) { s.rival.lanterns += 1; float(s, LANES[i].x, 330, "Mara +1 lantern", "#ef9a9a"); }
      results.push(`${LANES[i].name} Mara's ${t.theirs}-${t.mine}`);
    } else { L.winner = "tie"; results.push(`${LANES[i].name} tied ${t.mine}-${t.theirs}`); }
    L.flash = 1;
  }
  s.banner = results.length ? results.join("  ·  ") : "A quiet tide. The sea waits.";
  s.log.push(`Tide ${s.tide}: ${s.banner}`);
  if (checkEnd(s)) return;
  // Cards wash away; the tide marks stay. That is the whole game: the sea remembers.
  for (const L of s.lanes) { s.you.discard.push(...L.yours.splice(0)); s.rival.discard.push(...L.theirs.splice(0)); }
  if (s.tide >= MAX_TIDE) { finishByLanterns(s); return; }
  const draftTide = [2, 4, 6].includes(s.tide);
  s.tide++;
  s.you.oil = 4 + s.you.oilNext; s.you.oilNext = 0;
  draw(s, "you", Math.max(0, 5 - s.you.hand.length));
  draw(s, "rival", Math.max(0, 5 - s.rival.hand.length));
  planIntent(s);
  s.phase = "play"; s.selected = -1;
  if (draftTide) {
    const pool = [...RELICS]; shuffle(pool, s.rng);
    s.draft = pool.slice(0, 3).map(d => inst(d, "you"));
    s.screen = "draft";
  }
}

function checkEnd(s) {
  if (s.rival.hull <= 0 || s.you.lanterns >= 10) { s.screen = "win"; s.lastResult = "win"; return true; }
  if (s.you.hull <= 0 || s.rival.lanterns >= 10) { s.screen = "lose"; s.lastResult = "lose"; return true; }
  return false;
}
function finishByLanterns(s) {
  const win = s.you.lanterns > s.rival.lanterns || (s.you.lanterns === s.rival.lanterns && s.you.hull >= s.rival.hull);
  s.screen = win ? "win" : "lose"; s.lastResult = s.screen;
}

export function pickDraft(s, i) {
  if (s.screen !== "draft" || !s.draft || !s.draft[i]) return;
  s.you.hand.push(s.draft[i]);
  s.banner = `${s.draft[i].def.name} joins your hand.`;
  s.draft = null; s.screen = "play";
}

export function float(s, x, y, text, color) { s.floats.push({ x, y, text, color, born: s.time }); }
export function splash(s, x, y, suit) {
  const colors = { lantern:"#ffd54f", anchor:"#4db6ac", gull:"#ce93d8", wave:"#64b5f6" };
  for (let i = 0; i < 26; i++) {
    const a = s.rng() * Math.PI * 2, v = 40 + s.rng() * 160;
    s.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, born: s.time, life: 0.7 + s.rng() * 0.5, color: colors[suit] || "#fff", r: 2 + s.rng() * 3 });
  }
}

export { byId, rivalById };
