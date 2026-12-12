// Petal Post — the run and combat engine. Pure logic, no DOM: the browser UI
// renders it, and tools/simulate.mjs plays thousands of bot runs through the
// exact same functions to balance the game.
import { CARDS, CARD_BY_ID, RELICS, POTIONS, STARTER_DECK, resolveCard, rewardPool } from './cards.js';
import { FOE_BY_ID, encounterForRow } from './foes.js';

/** Deterministic seeded RNG (mulberry32) so runs and screenshots reproduce. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/** The Sunroute: 8 rows of rooms, then the boss. Nodes link to the next row. */
export function generateRoute(rng) {
  const rows = [];
  const kindsByRow = [
    ['battle','battle','battle'],
    ['battle','event','battle'],
    ['battle','shop','battle','event'],
    ['battle','elite','battle'],
    ['event','battle','rest'],
    ['battle','elite','shop'],
    ['battle','battle','rest','event'],
    ['rest','shop','battle'],
  ];
  for (let r = 0; r < kindsByRow.length; r++) {
    const kinds = shuffle(rng, [...kindsByRow[r]]);
    // Keep the first row all battles and guarantee a rest before the boss.
    if (r === 0) kinds.fill('battle');
    if (r === 7) kinds[0] = 'rest';
    rows.push(kinds.map((kind, i) => ({
      id: `r${r}n${i}`, row: r, col: i, kind,
      x: 0.14 + 0.72 * (kinds.length === 1 ? 0.5 : i / (kinds.length - 1)) + (rng() - 0.5) * 0.05,
      next: [], done: false,
    })));
  }
  rows.push([{ id:'boss', row:8, col:0, kind:'boss', x:0.5, next:[], done:false }]);
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const below = rows[r + 1];
      const sorted = [...below].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // Every room must be reachable from somewhere.
    for (const target of rows[r + 1]) {
      if (!rows[r].some(n => n.next.includes(target.id))) {
        const nearest = [...rows[r]].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, hp: 80, maxhp: 80, gold: 75,
    deck: STARTER_DECK.map(id => ({ id, up:false })),
    relics: ['brass-compass'], potions: ['dew-flask', null],
    route: generateRoute(rng), atNode: null, row: -1,
    stats: { battles:0, elites:0, cardsPlayed:0, damageDealt:0, goldEarned:0, rooms:0 },
    over: false, won: false,
  };
}
export const hasRelic = (run, id) => run.relics.includes(id);

export function gainRelic(run, id) {
  if (!id || hasRelic(run, id)) return null;
  run.relics.push(id);
  if (id === 'tall-boots') { run.maxhp += 12; heal(run, 12); }
  if (id === 'big-satchel') { run.potions.push(null); gainPotion(run, pick(run.rng, POTIONS).id); }
  if (id === 'lucky-postmark') run.gold += 30;
  return id;
}
export function randomRelic(run) {
  const pool = RELICS.filter(r => !hasRelic(run, r.id));
  return pool.length ? pick(run.rng, pool).id : null;
}
export function gainPotion(run, id) {
  const slot = run.potions.indexOf(null);
  if (slot < 0) return false;
  run.potions[slot] = id;
  return true;
}
export function heal(run, v) { run.hp = Math.min(run.maxhp, run.hp + v); }
export function hurt(run, v) { run.hp -= v; if (run.hp <= 0) { run.hp = 0; run.over = true; } }

/** Start a battle for a route node. Returns the combat state. */
export function startCombat(run, node) {
  const rng = run.rng;
  const foeIds = encounterForRow(node.row, node.kind, rng);
  const scale = node.kind === 'boss' ? 1 : 1 + node.row * 0.03;
  const enemies = foeIds.map(id => spawnFoe(run, id, scale));
  const combat = {
    run, node, enemies, turn: 0, energy: 0, maxEnergy: 3,
    block: hasRelic(run,'paper-umbrella') ? 8 : 0,
    sun: hasRelic(run,'storm-kite') ? 1 : 0,
    thorns: hasRelic(run,'thorn-satchel') ? 2 : 0,
    drowsy: 0, powers: {}, drawPile: shuffle(rng, run.deck.map(c => ({...c}))),
    hand: [], discardPile: [], exhaustPile: [], events: [], log: [],
    done: false, victory: false, lastDealt: 0,
  };
  for (const e of enemies) rollIntent(run, e);
  beginPlayerTurn(combat, true);
  return combat;
}

export function spawnFoe(run, id, scale=1) {
  const def = FOE_BY_ID[id];
  const hp = Math.round(randInt(run.rng, def.hp[0], def.hp[1]) * scale);
  return { id, def, name: def.name, hp, maxhp: hp, block:0, sap:0, exposed:0,
           drowsy:0, sun:0, thorns:0, charged:false, intent:null, alive:true };
}

export function rollIntent(run, foe) {
  if (!foe.alive) { foe.intent = null; return; }
  const moves = foe.def.moves.filter(m => m.kind !== 'summon' || run._foeCount < 3);
  const total = moves.reduce((s, m) => s + m.w, 0);
  let roll = run.rng() * total;
  for (const m of moves) { roll -= m.w; if (roll <= 0) { foe.intent = {...m}; return; } }
  foe.intent = {...moves[moves.length - 1]};
}

/** What an intent will do, for the bubble above the foe and for planning. */
export function intentText(foe) {
  const m = foe.intent;
  if (!m) return '';
  const atk = v => Math.max(0, Math.floor((v + foe.sun) * (foe.drowsy > 0 ? 0.75 : 1) * (foe.charged ? 2 : 1)));
  switch (m.kind) {
    case 'attack': return m.hits > 1 ? `ATK ${atk(m.v)}×${m.hits}` : `ATK ${atk(m.v)}`;
    case 'block': return `BLOCK ${m.v}`;
    case 'buff': return `+${m.sun} SUN`;
    case 'sap': return `SAP ${m.v}`;
    case 'drowsy': return `DROWSY ${m.v}`;
    case 'summon': return 'SUMMON';
    case 'heal': return `HEAL ${m.v}`;
    case 'charge': return 'CHARGING…';
    default: return m.kind.toUpperCase();
  }
}
export const intentDamage = foe =>
  foe.intent?.kind === 'attack'
    ? Math.max(0, Math.floor((foe.intent.v + foe.sun) * (foe.drowsy > 0 ? 0.75 : 1) * (foe.charged ? 2 : 1))) * (foe.intent.hits || 1)
    : 0;

function drawCards(combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = shuffle(combat.run.rng, combat.discardPile);
      combat.discardPile = [];
      combat.events.push({ type:'reshuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function beginPlayerTurn(combat, first=false) {
  const run = combat.run;
  combat.turn++;
  if (!first) {
    combat.block = hasRelic(run,'mirror-badge') ? Math.floor(combat.block / 2) : 0;
  }
  combat.energy = combat.maxEnergy
    + (first && hasRelic(run,'sun-jar') ? 1 : 0);
  if (combat.powers.greenhouse) combat.block += combat.powers.greenhouse;
  let draw = 5 + (combat.powers.fullbloom || 0);
  if (first && hasRelic(run,'brass-compass')) draw += 1;
  drawCards(combat, draw);
  combat.events.push({ type:'turn', turn: combat.turn });
}

function damageFoe(combat, foe, raw) {
  if (!foe.alive) return 0;
  let v = Math.max(0, Math.floor(raw));
  if (foe.exposed > 0) v = Math.floor(v * 1.5);
  const blocked = Math.min(foe.block, v);
  foe.block -= blocked;
  const dealt = v - blocked;
  foe.hp -= dealt;
  combat.lastDealt += dealt;
  combat.run.stats.damageDealt += dealt;
  combat.events.push({ type:'hit', foe, v: dealt, blocked });
  if (foe.hp <= 0) {
    foe.hp = 0; foe.alive = false; foe.intent = null;
    combat.events.push({ type:'foeDown', foe });
    checkVictory(combat);
  }
  return dealt;
}

function damagePlayer(combat, raw, source) {
  const run = combat.run;
  let v = Math.max(0, Math.floor(raw));
  const blocked = Math.min(combat.block, v);
  combat.block -= blocked;
  const dealt = v - blocked;
  if (dealt > 0) hurt(run, dealt);
  combat.events.push({ type:'playerHit', v: dealt, blocked });
  if (source && source.alive && combat.thorns > 0 && v > 0) {
    damageFoe(combat, source, combat.thorns);
  }
  if (run.over) { combat.done = true; combat.victory = false; }
  return dealt;
}

function checkVictory(combat) {
  if (combat.enemies.every(e => !e.alive)) {
    combat.done = true; combat.victory = true;
    combat.events.push({ type:'victory' });
  }
}

const aliveFoes = combat => combat.enemies.filter(e => e.alive);

/** Can this hand card be played right now? (targetIndex for single-target cards) */
export function cardNeedsTarget(card) {
  return card.fx.some(([op]) => ['dmg','sap','exposed','drowsy','dmgIfIntent','dmgPerSap','onKill'].includes(op));
}

export function playCard(combat, handIndex, targetIndex=0) {
  const run = combat.run;
  const inst = combat.hand[handIndex];
  if (!inst || combat.done) return false;
  const card = resolveCard(inst);
  if (card.unplayable || card.cost > combat.energy) return false;
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  run.stats.cardsPlayed++;
  combat.lastDealt = 0;
  const target = aliveFoes(combat)[targetIndex] || aliveFoes(combat)[0];
  let killedTarget = false;
  const wasAlive = target?.alive;
  for (const [op, v, extra] of card.fx) {
    switch (op) {
      case 'dmg': for (let h = 0; h < (extra || 1); h++) damageFoe(combat, target, v + combat.sun); break;
      case 'dmgAll': for (let h = 0; h < (extra || 1); h++) for (const f of aliveFoes(combat)) damageFoe(combat, f, v + combat.sun); break;
      case 'dmgRandom': for (let h = 0; h < (extra || 1); h++) { const f = pick(run.rng, aliveFoes(combat)); if (f) damageFoe(combat, f, v + combat.sun); } break;
      case 'dmgIfIntent': if (target?.intent?.kind === 'attack') damageFoe(combat, target, v + combat.sun); break;
      case 'dmgPerSap': if (target) damageFoe(combat, target, v * target.sap + combat.sun); break;
      case 'block': combat.block += v; combat.events.push({ type:'block', v }); break;
      case 'blockIfIntent': {
        const strongest = Math.max(0, ...aliveFoes(combat).map(intentDamage));
        combat.block += strongest + v; combat.events.push({ type:'block', v: strongest + v }); break; }
      case 'draw': drawCards(combat, v); break;
      case 'energy': combat.energy += v; break;
      case 'heal': heal(run, v); combat.events.push({ type:'heal', v }); break;
      case 'healHalfDealt': { const h = Math.floor(combat.lastDealt / 2); heal(run, h); combat.events.push({ type:'heal', v:h }); break; }
      case 'sap': if (target) target.sap += v + (hasRelic(run,'dew-pendant') ? 2 : 0); break;
      case 'sapAll': for (const f of aliveFoes(combat)) f.sap += v + (hasRelic(run,'dew-pendant') ? 2 : 0); break;
      case 'exposed': if (target) target.exposed += v; break;
      case 'exposedAll': for (const f of aliveFoes(combat)) f.exposed += v; break;
      case 'drowsy': if (target) target.drowsy += v; break;
      case 'sun': combat.sun += v; break;
      case 'thorns': combat.thorns += v; break;
      case 'gold': run.gold += v; run.stats.goldEarned += v; break;
      case 'power': combat.powers[extra === undefined ? v : v] = (combat.powers[v] || 0) + (extra || 0); break;
      case 'onKill': killedTarget = wasAlive && !target.alive; if (killedTarget) { combat.energy += 1; drawCards(combat, 2); } break;
    }
    if (combat.done) break;
  }
  combat.events.push({ type:'played', card });
  if (card.type === 'power' || card.exhaust) combat.exhaustPile.push(inst);
  else combat.discardPile.push(inst);
  return true;
}

export function usePotion(combat, run, slot) {
  const id = run.potions[slot];
  if (!id) return false;
  run.potions[slot] = null;
  if (!combat) { if (id === 'dew-flask') heal(run, 14); return true; }
  switch (id) {
    case 'dew-flask': heal(run, 14); combat.events.push({ type:'heal', v:14 }); break;
    case 'sun-tonic': combat.energy += 2; break;
    case 'thorn-brew': for (const f of aliveFoes(combat)) f.sap += 8; break;
    case 'gale-bottle': for (const f of aliveFoes(combat)) damageFoe(combat, f, 12); break;
    case 'petal-shield': combat.block += 14; break;
    case 'rainbow-ink': drawCards(combat, 3); break;
  }
  combat.events.push({ type:'potion', id });
  return true;
}

/** End the player's turn: Sap ticks, foes act on their intents, new intents roll. */
export function endTurn(combat) {
  const run = combat.run;
  if (combat.done) return;
  // Wilted letters and end-of-turn powers.
  for (const inst of combat.hand) {
    if (CARD_BY_ID[inst.id]?.unplayable) { hurt(run, 2); combat.events.push({ type:'playerHit', v:2, blocked:0 }); }
  }
  if (combat.powers.evergreen) { heal(run, combat.powers.evergreen); combat.block += combat.powers.evergreen; }
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  if (run.over) { combat.done = true; return; }

  for (const foe of combat.enemies) {
    if (!foe.alive) continue;
    if (foe.sap > 0) {
      foe.hp -= foe.sap;
      combat.events.push({ type:'sapTick', foe, v: foe.sap });
      foe.sap = Math.max(0, foe.sap - 1);
      if (foe.hp <= 0) { foe.hp = 0; foe.alive = false; foe.intent = null; combat.events.push({ type:'foeDown', foe }); }
    }
    if (foe.exposed > 0) foe.exposed--;
    if (foe.drowsy > 0) foe.drowsy--;
  }
  checkVictory(combat);
  if (combat.done) return;

  run._foeCount = aliveFoes(combat).length;
  for (const foe of [...combat.enemies]) {
    if (!foe.alive || combat.done) continue;
    const m = foe.intent;
    foe.block = 0;
    if (!m) continue;
    combat.events.push({ type:'foeAct', foe, move: m });
    switch (m.kind) {
      case 'attack': {
        const per = Math.max(0, Math.floor((m.v + foe.sun) * (foe.drowsy > 0 ? 0.75 : 1) * (foe.charged ? 2 : 1)));
        for (let h = 0; h < (m.hits || 1); h++) { damagePlayer(combat, per, foe); if (combat.done) break; }
        foe.charged = false;
        break; }
      case 'block': foe.block += m.v; break;
      case 'buff': foe.sun += m.sun; break;
      case 'sap': combat.playerSap = (combat.playerSap || 0) + m.v; break;
      case 'drowsy': combat.drowsy += m.v; break;
      case 'heal': foe.hp = Math.min(foe.maxhp, foe.hp + m.v); break;
      case 'charge': foe.charged = true; break;
      case 'summon': {
        if (aliveFoes(combat).length < 3) {
          const minion = spawnFoe(run, m.foe, 1 + combat.node.row * 0.03);
          rollIntent(run, minion);
          combat.enemies.push(minion);
          combat.events.push({ type:'summon', foe: minion });
        }
        break; }
    }
  }
  if (combat.done) return;
  if (combat.playerSap > 0) {
    hurt(run, combat.playerSap);
    combat.events.push({ type:'playerHit', v: combat.playerSap, blocked:0 });
    combat.playerSap = Math.max(0, combat.playerSap - 1);
    if (run.over) { combat.done = true; return; }
  }
  run._foeCount = aliveFoes(combat).length;
  for (const foe of combat.enemies) rollIntent(run, foe);
  beginPlayerTurn(combat);
}

/** Rewards for winning a battle node. */
export function battleRewards(run, node) {
  const rng = run.rng;
  const elite = node.kind === 'elite', boss = node.kind === 'boss';
  let gold = elite ? randInt(rng, 45, 65) : boss ? 100 : randInt(rng, 16, 28) + node.row * 2;
  if (hasRelic(run,'golden-bell')) gold = Math.round(gold * 1.4);
  run.gold += gold; run.stats.goldEarned += gold;
  const rewards = { gold, cards: [], relic: null, potion: null };
  if (!boss) rewards.cards = rewardPool(rng, hasRelic(run,'extra-pocket') ? 4 : 3, elite);
  if (elite) rewards.relic = randomRelic(run);
  if (rng() < (elite ? 0.8 : 0.35)) rewards.potion = pick(rng, POTIONS).id;
  if (hasRelic(run,'warm-scarf')) heal(run, 6);
  if (elite && hasRelic(run,'lucky-postmark')) heal(run, 15);
  run.stats.battles++; if (elite) run.stats.elites++;
  return rewards;
}

export function shopStock(run) {
  const rng = run.rng;
  const discount = hasRelic(run,'picnic-blanket') ? 0.8 : 1;
  const price = base => Math.max(1, Math.round(base * discount));
  const cardPrice = id => price({ common:45, uncommon:75, rare:130 }[CARD_BY_ID[id].rarity] + randInt(rng,-6,6));
  return {
    cards: rewardPool(rng, 5).map(id => ({ id, price: cardPrice(id), sold:false })),
    relics: [randomRelic(run), randomRelic(run)].filter((v,i,a) => v && a.indexOf(v) === i)
      .map(id => ({ id, price: price(randInt(rng, 130, 170)), sold:false })),
    potions: [pick(rng,POTIONS).id, pick(rng,POTIONS).id].map(id => ({ id, price: price(randInt(rng,40,55)), sold:false })),
    removePrice: price(75), removeUsed: false,
  };
}
