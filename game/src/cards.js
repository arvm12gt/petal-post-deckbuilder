// Petal Post — the card library, relics and potions.
// Every card is data: a cost, a type, readable text and a list of effects the
// combat engine interprets. Effects are [op, value, extra?] tuples:
//   dmg / dmgAll / dmgRandom  damage (extra = hits)      block   gain Block
//   draw / energy / heal      resources                   sap     Sap (damage each turn)
//   exposed / drowsy          take +50% / deal -25%       sun     +damage on attacks
//   thorns                    attackers take damage       gold    gain gold
//   sapAll / exposedAll       apply to every enemy        blockIfIntent  Block if a foe attacks
//   dmgPerSap                 damage = Sap on target x value
export const CARDS = [
  // ---- starter deck ----
  { id:'sun-jab', name:'Sun Jab', cost:1, type:'attack', rarity:'starter', icon:'sun', hue:38,
    text:'Deal 6 damage.', fx:[['dmg',6]], up:{ text:'Deal 9 damage.', fx:[['dmg',9]] } },
  { id:'petal-guard', name:'Petal Guard', cost:1, type:'skill', rarity:'starter', icon:'petal', hue:340,
    text:'Gain 5 Block.', fx:[['block',5]], up:{ text:'Gain 8 Block.', fx:[['block',8]] } },
  { id:'gust-step', name:'Gust Step', cost:1, type:'attack', rarity:'starter', icon:'wind', hue:190,
    text:'Deal 4 damage. Draw 1 card.', fx:[['dmg',4],['draw',1]], up:{ text:'Deal 6 damage. Draw 1 card.', fx:[['dmg',6],['draw',1]] } },
  { id:'morning-bloom', name:'Morning Bloom', cost:1, type:'skill', rarity:'starter', icon:'bloom', hue:95,
    text:'Gain 4 Block. Heal 2 HP.', fx:[['block',4],['heal',2]], up:{ text:'Gain 6 Block. Heal 3 HP.', fx:[['block',6],['heal',3]] } },

  // ---- common attacks ----
  { id:'paper-plane', name:'Paper Plane', cost:0, type:'attack', rarity:'common', icon:'plane', hue:210,
    text:'Deal 3 damage. Draw 1 card.', fx:[['dmg',3],['draw',1]], up:{ text:'Deal 5 damage. Draw 1 card.', fx:[['dmg',5],['draw',1]] } },
  { id:'double-post', name:'Double Post', cost:1, type:'attack', rarity:'common', icon:'letter', hue:25,
    text:'Deal 4 damage twice.', fx:[['dmg',4,2]], up:{ text:'Deal 6 damage twice.', fx:[['dmg',6,2]] } },
  { id:'thorn-mail', name:'Thorn Mail', cost:1, type:'attack', rarity:'common', icon:'thorn', hue:130,
    text:'Deal 5 damage. Apply 3 Sap.', fx:[['dmg',5],['sap',3]], up:{ text:'Deal 7 damage. Apply 4 Sap.', fx:[['dmg',7],['sap',4]] } },
  { id:'kite-dive', name:'Kite Dive', cost:2, type:'attack', rarity:'common', icon:'kite', hue:265,
    text:'Deal 13 damage.', fx:[['dmg',13]], up:{ text:'Deal 17 damage.', fx:[['dmg',17]] } },
  { id:'stampede', name:'Stampede of Stamps', cost:1, type:'attack', rarity:'common', icon:'stamp', hue:0,
    text:'Deal 4 damage to ALL enemies.', fx:[['dmgAll',4]], up:{ text:'Deal 6 damage to ALL enemies.', fx:[['dmgAll',6]] } },
  { id:'return-to-sender', name:'Return to Sender', cost:1, type:'attack', rarity:'common', icon:'letter', hue:45,
    text:'Deal 5 damage. If the target intends to attack, deal 5 more.', fx:[['dmg',5],['dmgIfIntent',5]],
    up:{ text:'Deal 7 damage. If the target intends to attack, deal 7 more.', fx:[['dmg',7],['dmgIfIntent',7]] } },
  { id:'bee-express', name:'Bee Express', cost:1, type:'attack', rarity:'common', icon:'bee', hue:52,
    text:'Deal 2 damage 3 times to random enemies.', fx:[['dmgRandom',2,3]], up:{ text:'Deal 3 damage 3 times to random enemies.', fx:[['dmgRandom',3,3]] } },

  // ---- common skills ----
  { id:'umbrella', name:'Big Umbrella', cost:1, type:'skill', rarity:'common', icon:'umbrella', hue:200,
    text:'Gain 8 Block.', fx:[['block',8]], up:{ text:'Gain 11 Block.', fx:[['block',11]] } },
  { id:'rain-check', name:'Rain Check', cost:0, type:'skill', rarity:'common', icon:'cloud', hue:215,
    text:'Gain 3 Block. Draw 1 card.', fx:[['block',3],['draw',1]], up:{ text:'Gain 5 Block. Draw 1 card.', fx:[['block',5],['draw',1]] } },
  { id:'dew-flask-card', name:'Sip of Dew', cost:0, type:'skill', rarity:'common', icon:'drop', hue:175,
    text:'Heal 4 HP. Exhaust.', fx:[['heal',4]], exhaust:true, up:{ text:'Heal 7 HP. Exhaust.', fx:[['heal',7]] } },
  { id:'lullaby', name:'Lullaby Postcard', cost:1, type:'skill', rarity:'common', icon:'moon', hue:250,
    text:'Apply 2 Drowsy. Gain 4 Block.', fx:[['drowsy',2],['block',4]], up:{ text:'Apply 3 Drowsy. Gain 6 Block.', fx:[['drowsy',3],['block',6]] } },
  { id:'spotlight', name:'Spotlight', cost:1, type:'skill', rarity:'common', icon:'sun', hue:48,
    text:'Apply 2 Exposed.', fx:[['exposed',2]], up:{ cost:0, text:'Apply 2 Exposed.', fx:[['exposed',2]] } },
  { id:'sap-tap', name:'Sap Tap', cost:1, type:'skill', rarity:'common', icon:'drop', hue:110,
    text:'Apply 6 Sap.', fx:[['sap',6]], up:{ text:'Apply 9 Sap.', fx:[['sap',9]] } },
  { id:'quick-sort', name:'Quick Sort', cost:0, type:'skill', rarity:'common', icon:'letter', hue:160,
    text:'Draw 2 cards. Exhaust.', fx:[['draw',2]], exhaust:true, up:{ text:'Draw 3 cards. Exhaust.', fx:[['draw',3]] } },
  { id:'tailwind', name:'Tailwind', cost:0, type:'skill', rarity:'common', icon:'wind', hue:185,
    text:'Gain 1 Energy. Exhaust.', fx:[['energy',1]], exhaust:true, up:{ text:'Gain 2 Energy. Exhaust.', fx:[['energy',2]] } },

  // ---- uncommon ----
  { id:'solar-flare', name:'Solar Flare', cost:2, type:'attack', rarity:'uncommon', icon:'sun', hue:18,
    text:'Deal 10 damage to ALL enemies. Apply 1 Exposed to ALL.', fx:[['dmgAll',10],['exposedAll',1]],
    up:{ text:'Deal 13 damage to ALL enemies. Apply 1 Exposed to ALL.', fx:[['dmgAll',13],['exposedAll',1]] } },
  { id:'bramble-wall', name:'Bramble Wall', cost:2, type:'skill', rarity:'uncommon', icon:'thorn', hue:125,
    text:'Gain 10 Block and 3 Thorns.', fx:[['block',10],['thorns',3]], up:{ text:'Gain 13 Block and 4 Thorns.', fx:[['block',13],['thorns',4]] } },
  { id:'sunbath', name:'Sunbath', cost:1, type:'power', rarity:'uncommon', icon:'sun', hue:42,
    text:'Gain 2 Sun. (Attacks deal +2 damage.)', fx:[['sun',2]], up:{ text:'Gain 3 Sun. (Attacks deal +3 damage.)', fx:[['sun',3]] } },
  { id:'greenhouse', name:'Pocket Greenhouse', cost:2, type:'power', rarity:'uncommon', icon:'bloom', hue:100,
    text:'At the start of your turn, gain 4 Block.', fx:[['power','greenhouse',4]], up:{ text:'At the start of your turn, gain 6 Block.', fx:[['power','greenhouse',6]] } },
  { id:'pollination', name:'Pollination', cost:1, type:'skill', rarity:'uncommon', icon:'bee', hue:58,
    text:'Apply 3 Sap to ALL enemies. Draw 1 card.', fx:[['sapAll',3],['draw',1]], up:{ text:'Apply 5 Sap to ALL enemies. Draw 1 card.', fx:[['sapAll',5],['draw',1]] } },
  { id:'express-lane', name:'Express Lane', cost:1, type:'skill', rarity:'uncommon', icon:'plane', hue:205,
    text:'Draw 2 cards. Gain 1 Energy.', fx:[['draw',2],['energy',1]], up:{ cost:0, text:'Draw 2 cards. Gain 1 Energy.', fx:[['draw',2],['energy',1]] } },
  { id:'heavy-parcel', name:'Heavy Parcel', cost:3, type:'attack', rarity:'uncommon', icon:'parcel', hue:30,
    text:'Deal 24 damage.', fx:[['dmg',24]], up:{ text:'Deal 30 damage.', fx:[['dmg',30]] } },
  { id:'mirror-lake', name:'Mirror Lake', cost:1, type:'skill', rarity:'uncommon', icon:'drop', hue:195,
    text:'Gain Block equal to the strongest enemy attack intent +4.', fx:[['blockIfIntent',4]],
    up:{ text:'Gain Block equal to the strongest enemy attack intent +7.', fx:[['blockIfIntent',7]] } },
  { id:'pruning-shears', name:'Pruning Shears', cost:1, type:'attack', rarity:'uncommon', icon:'thorn', hue:145,
    text:'Deal damage equal to 3x the Sap on the target.', fx:[['dmgPerSap',3]], up:{ text:'Deal damage equal to 4x the Sap on the target.', fx:[['dmgPerSap',4]] } },
  { id:'golden-stamp', name:'Golden Stamp', cost:1, type:'skill', rarity:'uncommon', icon:'stamp', hue:50,
    text:'Gain 18 gold. Draw 1 card. Exhaust.', fx:[['gold',18],['draw',1]], exhaust:true,
    up:{ text:'Gain 28 gold. Draw 1 card. Exhaust.', fx:[['gold',28],['draw',1]] } },
  { id:'second-wind', name:'Second Wind', cost:2, type:'skill', rarity:'uncommon', icon:'wind', hue:170,
    text:'Heal 8 HP. Gain 6 Block.', fx:[['heal',8],['block',6]], up:{ text:'Heal 11 HP. Gain 8 Block.', fx:[['heal',11],['block',8]] } },
  { id:'hail-return', name:'Hail Return', cost:2, type:'attack', rarity:'uncommon', icon:'cloud', hue:220,
    text:'Deal 5 damage twice to ALL enemies.', fx:[['dmgAll',5,2]], up:{ text:'Deal 7 damage twice to ALL enemies.', fx:[['dmgAll',7,2]] } },

  // ---- rare ----
  { id:'dawn-delivery', name:'Dawn Delivery', cost:2, type:'attack', rarity:'rare', icon:'sun', hue:32,
    text:'Deal 16 damage. Heal HP equal to half the damage dealt.', fx:[['dmg',16],['healHalfDealt',1]],
    up:{ text:'Deal 20 damage. Heal HP equal to half the damage dealt.', fx:[['dmg',20],['healHalfDealt',1]] } },
  { id:'full-bloom', name:'Full Bloom', cost:3, type:'power', rarity:'rare', icon:'bloom', hue:330,
    text:'Gain 3 Sun. At the start of your turn, draw 1 extra card.', fx:[['sun',3],['power','fullbloom',1]],
    up:{ cost:2, text:'Gain 3 Sun. At the start of your turn, draw 1 extra card.', fx:[['sun',3],['power','fullbloom',1]] } },
  { id:'rainbow-route', name:'Rainbow Route', cost:1, type:'skill', rarity:'rare', icon:'rainbow', hue:280,
    text:'Gain 2 Energy. Draw 2 cards. Exhaust.', fx:[['energy',2],['draw',2]], exhaust:true,
    up:{ text:'Gain 2 Energy. Draw 3 cards. Exhaust.', fx:[['energy',2],['draw',3]] } },
  { id:'storm-in-a-jar', name:'Storm in a Jar', cost:2, type:'attack', rarity:'rare', icon:'cloud', hue:240,
    text:'Deal 3 damage 6 times to random enemies.', fx:[['dmgRandom',3,6]], up:{ text:'Deal 4 damage 6 times to random enemies.', fx:[['dmgRandom',4,6]] } },
  { id:'evergreen', name:'Evergreen Heart', cost:2, type:'power', rarity:'rare', icon:'bloom', hue:140,
    text:'At the end of your turn, heal 3 HP and gain 3 Block.', fx:[['power','evergreen',3]],
    up:{ text:'At the end of your turn, heal 4 HP and gain 4 Block.', fx:[['power','evergreen',4]] } },
  { id:'final-postmark', name:'Final Postmark', cost:3, type:'attack', rarity:'rare', icon:'stamp', hue:355,
    text:'Deal 18 damage. If this defeats the target, gain 1 Energy and draw 2 cards.',
    fx:[['dmg',18],['onKill',1]], up:{ text:'Deal 24 damage. If this defeats the target, gain 1 Energy and draw 2 cards.', fx:[['dmg',24],['onKill',1]] } },
];

CARDS.push({ id:'wilted-letter', name:'Wilted Letter', cost:0, type:'skill', rarity:'curse', icon:'cloud', hue:230,
  text:'Unplayable. At the end of your turn, lose 2 HP.', fx:[], unplayable:true });

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

/** A card in a deck: { id, up } — resolve it to the effective definition. */
export function resolveCard(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.up || !base.up) return { ...base, up:false };
  return { ...base, ...base.up, up:true, name: base.name + '+' };
}

export const STARTER_DECK = [
  'sun-jab','sun-jab','sun-jab','sun-jab',
  'petal-guard','petal-guard','petal-guard','petal-guard',
  'gust-step','morning-bloom',
];

export const RELICS = [
  { id:'brass-compass', name:'Brass Compass', icon:'compass', hue:42, text:'Draw 1 extra card on the first turn of each battle.' },
  { id:'paper-umbrella', name:'Paper Umbrella', icon:'umbrella', hue:200, text:'Start each battle with 8 Block.' },
  { id:'sun-jar', name:'Sun Jar', icon:'sun', hue:38, text:'Gain 1 extra Energy on the first turn of each battle.' },
  { id:'thorn-satchel', name:'Thorn Satchel', icon:'thorn', hue:130, text:'Start each battle with 2 Thorns.' },
  { id:'warm-scarf', name:'Warm Scarf', icon:'scarf', hue:355, text:'Heal 6 HP after every battle.' },
  { id:'big-satchel', name:'Big Satchel', icon:'parcel', hue:30, text:'+1 potion slot. Gain a random potion now.' },
  { id:'golden-bell', name:'Golden Bell', icon:'bell', hue:50, text:'Enemies drop 40% more gold.' },
  { id:'dew-pendant', name:'Dew Pendant', icon:'drop', hue:175, text:'Sap you apply is +2 stronger.' },
  { id:'tall-boots', name:'Tall Boots', icon:'boot', hue:25, text:'+12 Max HP. Heal 12 HP now.' },
  { id:'mirror-badge', name:'Mirror Badge', icon:'mirror', hue:210, text:'Keep half your Block at the start of your turn (rounded down).' },
  { id:'extra-pocket', name:'Extra Pocket', icon:'letter', hue:160, text:'Card rewards offer 4 cards instead of 3.' },
  { id:'storm-kite', name:'Storm Kite', icon:'kite', hue:265, text:'Start each battle with 1 Sun.' },
  { id:'picnic-blanket', name:'Picnic Blanket', icon:'petal', hue:340, text:'Resting heals 50% more. Shops are 20% cheaper.' },
  { id:'lucky-postmark', name:'Lucky Postmark', icon:'stamp', hue:95, text:'Elites heal you 15 HP when defeated. +30 gold now.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

export const POTIONS = [
  { id:'dew-flask', name:'Dew Flask', icon:'drop', hue:175, text:'Heal 14 HP.' },
  { id:'sun-tonic', name:'Sun Tonic', icon:'sun', hue:42, text:'Gain 2 Energy (in battle).' },
  { id:'thorn-brew', name:'Thorn Brew', icon:'thorn', hue:130, text:'Apply 8 Sap to ALL enemies.' },
  { id:'gale-bottle', name:'Gale Bottle', icon:'wind', hue:190, text:'Deal 12 damage to ALL enemies.' },
  { id:'petal-shield', name:'Petal Shield', icon:'petal', hue:340, text:'Gain 14 Block (in battle).' },
  { id:'rainbow-ink', name:'Rainbow Ink', icon:'rainbow', hue:280, text:'Draw 3 cards (in battle).' },
];
export const POTION_BY_ID = Object.fromEntries(POTIONS.map(p => [p.id, p]));

/** Weighted card-reward pool by rarity (starter cards never offered). */
export function rewardPool(rng, count, elite=false) {
  const byRarity = { common:[], uncommon:[], rare:[] };
  for (const c of CARDS) if (byRarity[c.rarity]) byRarity[c.rarity].push(c.id);
  const picks = [];
  let guard = 0;
  while (picks.length < count && guard++ < 200) {
    const roll = rng();
    const rarity = elite
      ? (roll < 0.25 ? 'rare' : roll < 0.75 ? 'uncommon' : 'common')
      : (roll < 0.08 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common');
    const id = byRarity[rarity][Math.floor(rng() * byRarity[rarity].length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}
