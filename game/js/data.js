// data.js — every species, spot, gear tier and quest in Lanterntide.
// One clear job: the game's content tables. No logic lives here.

// shape: body silhouette family drawn by scene.js drawFish()
// pattern: markings painted over the body. spots/times: where & when it bites.
export const SPECIES = [
  { id:'minnow',  name:'Pale Minnow',    shape:'slim',  pattern:'stripe', body:'#cfe3d8', belly:'#f4fbf2', fin:'#8fb8a4', accent:'#5d8a72',
    kg:[0.1,0.5],  value:6,   rarity:0, strength:0.35, speed:0.7, jump:0.05, spots:['pond','river'], times:['dawn','morning','noon','dusk'] },
  { id:'perch',   name:'Amber Perch',    shape:'deep',  pattern:'bars',   body:'#e8a94e', belly:'#ffe6b8', fin:'#c46a2d', accent:'#8a4a1d',
    kg:[0.4,1.6],  value:16,  rarity:0, strength:0.55, speed:0.8, jump:0.1,  spots:['pond','cove'], times:['morning','noon','dusk'] },
  { id:'trout',   name:'Brook Trout',    shape:'slim',  pattern:'spots',  body:'#7fae8e', belly:'#f2e3c2', fin:'#d98a5a', accent:'#b8452e',
    kg:[0.5,2.4],  value:28,  rarity:1, strength:0.8,  speed:1.15, jump:0.45, spots:['river','pond'], times:['dawn','morning','dusk'] },
  { id:'catfish', name:'Mudwhisker',     shape:'broad', pattern:'plain',  body:'#6b6f8a', belly:'#c9cbdd', fin:'#4c4f68', accent:'#33364d',
    kg:[1.2,5.5],  value:34,  rarity:1, strength:1.15, speed:0.55, jump:0.02, spots:['pond','river'], times:['dusk','night'] },
  { id:'koi',     name:'Ember Koi',      shape:'deep',  pattern:'blotch', body:'#f6f0e2', belly:'#ffffff', fin:'#f2b04e', accent:'#e4572e',
    kg:[0.8,3.2],  value:65,  rarity:2, strength:0.85, speed:0.9, jump:0.25, spots:['pond'], times:['dawn','noon','dusk'] },
  { id:'bass',    name:'Stone Bass',     shape:'deep',  pattern:'stripe', body:'#5f7d5a', belly:'#e6eed2', fin:'#42573e', accent:'#2e4029',
    kg:[0.9,4.0],  value:42,  rarity:1, strength:1.05, speed:0.95, jump:0.3, spots:['cove','river'], times:['morning','noon','dusk'] },
  { id:'mackerel',name:'Silver Mackerel',shape:'slim',  pattern:'bars',   body:'#9fc6d8', belly:'#eef7fa', fin:'#5d8aa3', accent:'#33566b',
    kg:[0.4,1.8],  value:24,  rarity:0, strength:0.7,  speed:1.4, jump:0.2, spots:['cove','pier'], times:['morning','noon'] },
  { id:'ray',     name:'Dusk Ray',       shape:'ray',   pattern:'spots',  body:'#7a6a9e', belly:'#d9d2ee', fin:'#5c4f82', accent:'#efe9ff',
    kg:[2.0,8.0],  value:80,  rarity:2, strength:1.4,  speed:0.6, jump:0.0, spots:['cove','pier'], times:['dusk','night'] },
  { id:'eel',     name:'Glass Eel',      shape:'eel',   pattern:'plain',  body:'#a8d8c8', belly:'#eafff4', fin:'#6fb39a', accent:'#3f7d66',
    kg:[0.3,1.4],  value:55,  rarity:2, strength:0.75, speed:1.25, jump:0.15, spots:['river','pier'], times:['night','dawn'] },
  { id:'salmon',  name:'Copper Salmon',  shape:'slim',  pattern:'spots',  body:'#d98a6a', belly:'#ffe9d6', fin:'#a85a3e', accent:'#7c3b24',
    kg:[1.5,6.5],  value:72,  rarity:2, strength:1.3,  speed:1.2, jump:0.6, spots:['river','cove'], times:['dawn','morning'] },
  { id:'lantern', name:'Lanternfish',    shape:'deep',  pattern:'glow',   body:'#2e4a6b', belly:'#7fb2d9', fin:'#1d3350', accent:'#ffd76a',
    kg:[0.6,2.6],  value:110, rarity:3, strength:1.0,  speed:1.0, jump:0.35, spots:['pier','cove'], times:['night'] },
  { id:'king',    name:'Old King Carp',  shape:'broad', pattern:'scales', body:'#c99a3f', belly:'#f7e3ae', fin:'#9a7226', accent:'#6e5218',
    kg:[4.0,12.0], value:180, rarity:3, strength:1.7,  speed:0.75, jump:0.12, spots:['pond','river'], times:['dawn','dusk','night'] },
];

export const RARITY = [
  { label:'Common',   color:'#bfe3c8', weight:100 },
  { label:'Uncommon', color:'#8fd0ff', weight:46 },
  { label:'Rare',     color:'#d9a7ff', weight:16 },
  { label:'Legendary',color:'#ffd76a', weight:4.5 },
];

// Each spot repaints the world (scene.js) and re-pools the species.
export const SPOTS = [
  { id:'pond',  name:'Willow Pond',    blurb:'Still water. Koi at noon, the Old King at dawn.',
    hill:'#3d6b57', hillFar:'#6f9a7e', tree:'#2c5240', water:['#2e7d86','#174e5e'], sand:'#8a7a52' },
  { id:'river', name:'Mistfall River', blurb:'Cold fast water. Jumping trout, night eels.',
    hill:'#44607a', hillFar:'#7d9bb3', tree:'#2e4a5e', water:['#2a6d8f','#123f5c'], sand:'#6f7a72' },
  { id:'cove',  name:'Emberfin Cove',  blurb:'Salt water, long casts, room to run.',
    hill:'#7a5a4a', hillFar:'#b08a6a', tree:'#5e4636', water:['#1f7d8c','#0d4258'], sand:'#c2a878' },
  { id:'pier',  name:'Moonlit Pier',   blurb:'Deep water. Lanternfish glow after dark.',
    hill:'#3a3f66', hillFar:'#666e9e', tree:'#2a2e4e', water:['#1c5d7d','#0a2e4a'], sand:'#5a5e72' },
];

// The day clock runs 06:00 → 22:00. phaseAt() in fishing.js maps hour → phase.
export const PHASES = {
  dawn:    { label:'Dawn',    sky:['#f7c08a','#f9e3b8','#bfe0e8'], sun:'#ffdf9e', sunY:0.30, glow:0.55 },
  morning: { label:'Morning', sky:['#7ec3e8','#bfe6f2','#eaf7ee'], sun:'#fff3b0', sunY:0.16, glow:0.35 },
  noon:    { label:'Midday',  sky:['#4ea8e0','#9fd8f0','#e2f6f0'], sun:'#ffffff', sunY:0.08, glow:0.25 },
  dusk:    { label:'Dusk',    sky:['#e87a5a','#f7b267','#f9dcb0'], sun:'#ffb35c', sunY:0.34, glow:0.8 },
  night:   { label:'Night',   sky:['#101c3a','#1d2f55','#2c4a6e'], sun:'#f4f1de', sunY:0.14, glow:0.5 },
};

// Gear tiers. Rod stretches the cast and steadies tension; line raises the
// snap limit; lure speeds bites and tilts the pool toward rarer fish.
export const GEAR = {
  rod: [
    { name:'Bamboo Rod',    cost:0,   cast:0.72, control:1.0,  note:'Grandad\u2019s. Bends like a reed.' },
    { name:'Willow Rod',    cost:90,  cast:0.85, control:1.18, note:'Longer cast, calmer hands.' },
    { name:'Carbon Rod',    cost:240, cast:1.0,  control:1.4,  note:'Reaches the deep water.' },
    { name:'Lantern Rod',   cost:520, cast:1.12, control:1.65, note:'The tip glows. Fish notice.' },
  ],
  line: [
    { name:'Cotton Line',   cost:0,   snap:100, note:'Honest, until it isn\u2019t.' },
    { name:'Braided Line',  cost:80,  snap:125, note:'Holds through a hard run.' },
    { name:'Spider Silk',   cost:220, snap:155, note:'Nearly invisible, nearly unbreakable.' },
  ],
  lure: [
    { name:'Bread Crumb',   cost:0,   bite:1.0,  rare:1.0,  note:'The classics work.' },
    { name:'Copper Spoon',  cost:70,  bite:1.35, rare:1.3,  note:'Flashes like a small fish.' },
    { name:'Glow Grub',     cost:200, bite:1.6,  rare:1.9,  note:'Rare fish come to look.' },
    { name:'Moon Moth',     cost:420, bite:1.9,  rare:2.6,  note:'It hums. Legends turn.' },
  ],
};

// Three fresh quests each day; finishing one pays coins on the spot.
export const QUEST_POOL = [
  { id:'catch3',  text:'Land 3 fish today',        goal:3,   reward:40,  metric:'catches' },
  { id:'catch6',  text:'Land 6 fish today',        goal:6,   reward:90,  metric:'catches' },
  { id:'rare1',   text:'Land a Rare or better',    goal:1,   reward:80,  metric:'rare' },
  { id:'worth200',text:'Creel worth 200',    goal:200, reward:70,  metric:'worth' },
  { id:'worth450',text:'Creel worth 450',    goal:450, reward:150, metric:'worth' },
  { id:'heavy',   text:'Land a fish over 3 kg',    goal:1,   reward:75,  metric:'heavy' },
  { id:'spots2',  text:'Fish at 2 spots',goal:2,   reward:50,  metric:'spots' },
  { id:'perfect', text:'Hook a bite perfectly',    goal:1,   reward:60,  metric:'perfect' },
];

export const HELP_LINES = [
  ['Aim',        'Move the mouse, or ← →. Farther casts reach deeper, rarer water.'],
  ['Cast',       'Hold SPACE / mouse to charge, release to cast. Watch the power bar.'],
  ['Wait',       'Shadows circle the bobber. Small dips are nibbles — striking scares them.'],
  ['Hook',       'On the big splash and “!”, press SPACE fast. The centre of the ring is perfect.'],
  ['Fight',      'Hold to reel, release to let it run. Keep tension in the green band.'],
  ['Read it',    'A running or jumping fish spikes tension — let go. A tired fish begs to be reeled.'],
  ['Panels',     'M map & spots · B shop · L log & collection · H help · P pause'],
];
