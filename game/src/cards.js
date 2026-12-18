// LANTERN TIDE card catalog. Four original suits, each with its own verb:
//   lantern = light and oil (draw / energy), anchor = hold (shield / mend),
//   gull    = swift (echo / spread),         wave   = tide (push the sea itself).
// Every card shows a readable oil cost (top-left drop) and power (bottom shield).
export const SUITS = {
  lantern: { name: "Lantern", color: "#f6b73c", dark: "#8a5410", paper: "#fff3d6" },
  anchor:  { name: "Anchor",  color: "#2ec4b6", dark: "#0e6b62", paper: "#dcf7f2" },
  gull:    { name: "Gull",    color: "#b388ff", dark: "#5e35b1", paper: "#efe6ff" },
  wave:    { name: "Wave",    color: "#42a5f5", dark: "#14508c", paper: "#e1f0ff" },
};

// effect kinds the engine understands: draw, oil, shield, tide, splash, mend, echo, spread, none
export const CARDS = [
  { id:"kindled-wick",   name:"Kindled Wick",    suit:"lantern", cost:1, power:2, effect:"draw",   text:"Draw 1 card." },
  { id:"harbor-lamp",    name:"Harbor Lamp",     suit:"lantern", cost:2, power:4, effect:"oil",    text:"+1 oil next tide." },
  { id:"first-light",    name:"First Light",     suit:"lantern", cost:3, power:6, effect:"draw",   text:"Draw 1 card." },
  { id:"oil-bearer",     name:"Oil Bearer",      suit:"lantern", cost:1, power:1, effect:"oil",    text:"+1 oil next tide." },
  { id:"beacon-heart",   name:"Beacon Heart",    suit:"lantern", cost:3, power:5, effect:"mend",   text:"Mend 3 hull." },
  { id:"iron-anchor",    name:"Iron Anchor",     suit:"anchor",  cost:2, power:5, effect:"shield", text:"Shield: +2 here." },
  { id:"reef-chain",     name:"Reef Chain",      suit:"anchor",  cost:1, power:3, effect:"shield", text:"Shield: +2 here." },
  { id:"barnacle-wall",  name:"Barnacle Wall",   suit:"anchor",  cost:3, power:7, effect:"none",   text:"It does not move." },
  { id:"tide-knot",      name:"Tide Knot",       suit:"anchor",  cost:1, power:2, effect:"tide",   text:"Push tide +1 here." },
  { id:"gull-scout",     name:"Gull Scout",      suit:"gull",    cost:1, power:2, effect:"echo",   text:"+2 if a friend is here." },
  { id:"storm-gull",     name:"Storm Gull",      suit:"gull",    cost:2, power:4, effect:"spread", text:"+1 to each neighbor lane." },
  { id:"white-wing",     name:"White Wing",      suit:"gull",    cost:2, power:3, effect:"draw",   text:"Draw 1 card." },
  { id:"gull-parliament",name:"Gull Parliament", suit:"gull",    cost:3, power:5, effect:"spread", text:"+1 to each neighbor lane." },
  { id:"rising-swell",   name:"Rising Swell",    suit:"wave",    cost:2, power:4, effect:"tide",   text:"Push tide +1 here." },
  { id:"undertow",       name:"Undertow",        suit:"wave",    cost:2, power:3, effect:"splash", text:"Splash: 2 rival hull." },
  { id:"moon-tide",      name:"Moon Tide",       suit:"wave",    cost:3, power:6, effect:"tide",   text:"Push tide +1 here." },
  { id:"salt-slap",      name:"Salt Slap",       suit:"wave",    cost:1, power:2, effect:"splash", text:"Splash: 2 rival hull." },
  { id:"glass-breaker",  name:"Glass Breaker",   suit:"wave",    cost:3, power:8, effect:"none",   text:"The sea, standing up." },
];

// Rare relic cards offered in the draft after tides 2, 4 and 6.
export const RELICS = [
  { id:"dawn-lens",      name:"Dawn Lens",       suit:"lantern", cost:2, power:5, effect:"draw",   text:"Draw 1. It sees morning.", rare:true },
  { id:"admiral-anchor", name:"Admiral Anchor",  suit:"anchor",  cost:3, power:8, effect:"shield", text:"Shield: +2 here.", rare:true },
  { id:"gull-king",      name:"The Gull King",   suit:"gull",    cost:3, power:6, effect:"spread", text:"+1 to each neighbor lane.", rare:true },
  { id:"ninth-wave",     name:"The Ninth Wave",  suit:"wave",    cost:3, power:7, effect:"tide",   text:"Push tide +1 here.", rare:true },
  { id:"widows-lamp",    name:"Widow's Lamp",    suit:"lantern", cost:1, power:3, effect:"mend",   text:"Mend 3 hull.", rare:true },
  { id:"cartographers-error", name:"Cartographer's Error", suit:"gull", cost:1, power:4, effect:"echo", text:"+2 if a friend is here.", rare:true },
];

export const byId = Object.fromEntries([...CARDS, ...RELICS].map(c => [c.id, c]));

// The rival, Mara Vane the Storm Cartographer, sails a darker mirror deck:
// same suits, stormier names, readable cost and power like yours.
export const RIVAL_CARDS = [
  { id:"r-false-light", name:"False Light",    suit:"lantern", cost:1, power:4, effect:"none",   text:"A lamp where no rock is." },
  { id:"r-ink-lamp",    name:"Ink Lamp",       suit:"lantern", cost:2, power:5, effect:"none",   text:"It charts your fear." },
  { id:"r-drowned-bell",name:"Drowned Bell",   suit:"anchor",  cost:2, power:6, effect:"shield", text:"Shield: +2 here." },
  { id:"r-rust-chain",  name:"Rust Chain",     suit:"anchor",  cost:1, power:4, effect:"none",   text:"It holds the wreck down." },
  { id:"r-black-gull",  name:"Black Gull",     suit:"gull",    cost:2, power:5, effect:"spread", text:"+1 to each neighbor lane." },
  { id:"r-gull-thief",  name:"Gull Thief",     suit:"gull",    cost:1, power:3, effect:"echo",   text:"+2 if a friend is here." },
  { id:"r-riptide",     name:"Riptide",        suit:"wave",    cost:2, power:5, effect:"tide",   text:"Push tide -1 here." },
  { id:"r-cold-swell",  name:"Cold Swell",     suit:"wave",    cost:3, power:8, effect:"none",   text:"The chart said calm." },
  { id:"r-salt-hex",    name:"Salt Hex",       suit:"wave",    cost:1, power:3, effect:"splash", text:"Splash: 2 your hull." },
  { id:"r-storm-lens",  name:"Storm Lens",     suit:"lantern", cost:3, power:7, effect:"none",   text:"She sees your harbor." },
];
export const rivalById = Object.fromEntries(RIVAL_CARDS.map(c => [c.id, c]));
