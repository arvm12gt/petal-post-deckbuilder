// Petal Post — the storm-and-wilt foes of the Sunroute, and roadside events.
// Each foe has a weighted move list; the chosen move is shown as its intent
// before it acts, so every turn is a planning problem, not a dice roll.
// Move kinds: attack {v,hits} · block {v} · buff {sun} · sap {v} · drowsy {v}
//             summon {foe} · heal {v} · charge (next attack is doubled)
export const FOES = [
  { id:'rain-imp', name:'Rain Imp', art:'imp', hue:212, hp:[20,26], moves:[
    { w:5, kind:'attack', v:6 }, { w:2, kind:'attack', v:4, hits:2 }, { w:2, kind:'sap', v:3 } ] },
  { id:'wilt-sprout', name:'Wilt Sprout', art:'sprout', hue:95, hp:[24,30], moves:[
    { w:4, kind:'attack', v:5 }, { w:3, kind:'block', v:8 }, { w:2, kind:'buff', sun:2 } ] },
  { id:'gust-bat', name:'Gust Bat', art:'bat', hue:262, hp:[18,23], moves:[
    { w:5, kind:'attack', v:5, hits:2 }, { w:2, kind:'drowsy', v:1 }, { w:2, kind:'attack', v:7 } ] },
  { id:'hail-hermit', name:'Hail Hermit', art:'hermit', hue:190, hp:[32,40], moves:[
    { w:4, kind:'block', v:11 }, { w:4, kind:'attack', v:9 }, { w:1, kind:'charge' } ] },
  { id:'mud-golem', name:'Mud Golem', art:'golem', hue:28, hp:[42,52], moves:[
    { w:5, kind:'attack', v:10 }, { w:2, kind:'sap', v:4 }, { w:2, kind:'block', v:9 } ] },
  { id:'thorn-imp', name:'Thorn Imp', art:'imp', hue:130, hp:[27,34], moves:[
    { w:4, kind:'attack', v:8 }, { w:3, kind:'sap', v:5 }, { w:2, kind:'attack', v:6, hits:2 } ] },
  { id:'fog-cat', name:'Fog Cat', art:'cat', hue:225, hp:[29,36], moves:[
    { w:4, kind:'attack', v:6, hits:2 }, { w:2, kind:'drowsy', v:2 }, { w:2, kind:'block', v:10 } ] },
  { id:'bramble-boar', name:'Bramble Boar', art:'boar', hue:110, hp:[46,56], moves:[
    { w:3, kind:'charge' }, { w:5, kind:'attack', v:11 }, { w:2, kind:'buff', sun:2 } ] },
  { id:'cloud-shepherd', name:'Cloud Shepherd', art:'shepherd', hue:240, hp:[54,62], elite:true, moves:[
    { w:3, kind:'summon', foe:'rain-imp' }, { w:4, kind:'attack', v:9, hits:2 },
    { w:2, kind:'buff', sun:2 }, { w:2, kind:'block', v:14 } ] },
  { id:'frost-postmaster', name:'Frost Postmaster', art:'postmaster', hue:200, hp:[64,74], elite:true, moves:[
    { w:4, kind:'attack', v:11 }, { w:3, kind:'sap', v:6 }, { w:2, kind:'charge' },
    { w:2, kind:'heal', v:10 } ] },
  { id:'long-grey', name:'The Long Grey', art:'grey', hue:230, hp:[128,138], boss:true, moves:[
    { w:3, kind:'attack', v:9, hits:2 }, { w:2, kind:'summon', foe:'gust-bat' },
    { w:3, kind:'attack', v:15 }, { w:2, kind:'block', v:14 },
    { w:2, kind:'sap', v:4 }, { w:1, kind:'buff', sun:2 } ] },
];
export const FOE_BY_ID = Object.fromEntries(FOES.map(f => [f.id, f]));

/** Encounter table by route row (0 = first rooms, 8 = the boss). */
export function encounterForRow(row, kind, rng) {
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['long-grey'];
  if (kind === 'elite') return [pick(['cloud-shepherd','frost-postmaster'])];
  if (row <= 1) return [pick([['rain-imp'],['wilt-sprout'],['rain-imp','gust-bat'],['wilt-sprout','rain-imp']])].flat();
  if (row <= 3) return pick([
    ['thorn-imp','rain-imp'], ['hail-hermit'], ['gust-bat','gust-bat'], ['mud-golem'],
    ['fog-cat','rain-imp'], ['wilt-sprout','thorn-imp'] ]);
  if (row <= 5) return pick([
    ['mud-golem','rain-imp'], ['bramble-boar'], ['fog-cat','thorn-imp'],
    ['hail-hermit','gust-bat'], ['thorn-imp','thorn-imp'], ['bramble-boar','rain-imp'] ]);
  return pick([
    ['bramble-boar','fog-cat'], ['mud-golem','thorn-imp'], ['hail-hermit','fog-cat'],
    ['bramble-boar','gust-bat'], ['mud-golem','mud-golem'] ]);
}

/** Roadside events: a choice, a cost, a consequence. fx uses engine op names. */
export const EVENTS = [
  { id:'sunken-mailbox', title:'The Sunken Mailbox', art:'letter', hue:210,
    body:'A brass mailbox bubbles in a roadside pond. Something inside is still dry, and still addressed to you.',
    choices:[
      { label:'Wade in and open it', sub:'Gain a random relic. Lose 6 HP.', fx:[['relic',1],['hurt',6]] },
      { label:'Fish with a stick', sub:'Gain 40 gold.', fx:[['gold',40]] },
      { label:'Walk on', sub:'Nothing happens.', fx:[] } ] },
  { id:'bee-tea-party', title:'A Bee Tea Party', art:'bee', hue:52,
    body:'The bees of Marigold Hill insist you sit. Their tea tastes of thunder and honey.',
    choices:[
      { label:'Drink deep', sub:'Heal 16 HP.', fx:[['heal',16]] },
      { label:'Trade stories', sub:'Upgrade a random card.', fx:[['upgradeRandom',1]] },
      { label:'Buy their honey', sub:'Pay 35 gold. Gain 2 random potions.', fx:[['payGold',35],['potions',2]] } ] },
  { id:'sleeping-giant', title:'The Sleeping Giant', art:'cloud', hue:230,
    body:'A hill that snores. Letters flutter in its hair like moths. One envelope glows.',
    choices:[
      { label:'Take the glowing letter', sub:'Gain a random rare card. Lose 8 HP.', fx:[['rareCard',1],['hurt',8]] },
      { label:'Nap in the shade', sub:'Heal 10 HP. +4 Max HP.', fx:[['heal',10],['maxhp',4]] },
      { label:'Tiptoe past', sub:'Gain 25 gold.', fx:[['gold',25]] } ] },
  { id:'paper-boat', title:'Paper Boat Regatta', art:'plane', hue:195,
    body:'Village children race paper boats down the canal. The champion challenges your satchel to a duel of folds.',
    choices:[
      { label:'Race for glory', sub:'50%: gain 70 gold. 50%: lose 30 gold.', fx:[['gamble',70]] },
      { label:'Teach them the Sun Jab fold', sub:'Remove a card from your deck.', fx:[['removeCard',1]] },
      { label:'Cheer and eat plums', sub:'Heal 8 HP.', fx:[['heal',8]] } ] },
  { id:'old-post-office', title:'The Old Post Office', art:'parcel', hue:30,
    body:'Vines hold the roof up. Inside, a sorting machine still sorts, patient as geology.',
    choices:[
      { label:'Feed it your deck', sub:'Upgrade 2 random cards.', fx:[['upgradeRandom',2]] },
      { label:'Empty the till', sub:'Gain 55 gold. Gain a Wilt Sprout curse card.', fx:[['gold',55],['curse',1]] },
      { label:'Rest on the counter', sub:'Heal 14 HP.', fx:[['heal',14]] } ] },
  { id:'rainbow-bridge', title:'The Rainbow Bridge', art:'rainbow', hue:280,
    body:'The toll-keeper is a very small frog with a very large ledger. "One memory, or one coin purse."',
    choices:[
      { label:'Pay the purse', sub:'Pay 45 gold. Gain a random relic.', fx:[['payGold',45],['relic',1]] },
      { label:'Pay a memory', sub:'Remove a card. Heal 12 HP.', fx:[['removeCard',1],['heal',12]] },
      { label:'Swim under', sub:'Lose 5 HP. Gain 30 gold.', fx:[['hurt',5],['gold',30]] } ] },
];
