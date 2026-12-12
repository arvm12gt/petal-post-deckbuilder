// Petal Post balance check: a greedy bot plays full runs through the exact
// engine the browser game uses. Run: node tools/simulate.mjs [runs]
import { newRun, startCombat, playCard, endTurn, battleRewards, shopStock,
         gainRelic, gainPotion, heal, hurt, intentDamage, hasRelic } from '../game/src/engine.js';
import { resolveCard, CARD_BY_ID } from '../game/src/cards.js';
import { EVENTS } from '../game/src/foes.js';

const RUNS = parseInt(process.argv[2] || '2000', 10);

function cardScore(combat, inst) {
  const card = resolveCard(inst);
  if (card.unplayable) return -99;
  const foes = combat.enemies.filter(e => e.alive);
  const incoming = foes.reduce((s, e) => s + intentDamage(e), 0);
  let score = 0;
  for (const [op, v, extra] of card.fx) {
    switch (op) {
      case 'dmg': score += (v + combat.sun) * (extra || 1); break;
      case 'dmgAll': score += (v + combat.sun) * (extra || 1) * foes.length * 0.9; break;
      case 'dmgRandom': score += (v + combat.sun) * (extra || 1) * 0.9; break;
      case 'dmgIfIntent': score += v * 0.8; break;
      case 'dmgPerSap': score += Math.max(...foes.map(f => f.sap), 0) * v; break;
      case 'block': score += v * (incoming > combat.block ? 1.25 : 0.3); break;
      case 'blockIfIntent': score += (incoming + v) * 0.8; break;
      case 'draw': score += v * 4.5; break;
      case 'energy': score += v * 4; break;
      case 'heal': score += v * (combat.run.hp < combat.run.maxhp * 0.8 ? 0.9 : 0.15); break;
      case 'healHalfDealt': score += 5; break;
      case 'sap': score += v * 1.05; break;
      case 'sapAll': score += v * foes.length * 1.05; break;
      case 'exposed': case 'exposedAll': score += 6; break;
      case 'drowsy': score += 5; break;
      case 'sun': score += 8; break;
      case 'thorns': score += v * 2.2; break;
      case 'power': score += 9; break;
      case 'gold': score += v * 0.12; break;
      case 'onKill': score += 3; break;
    }
  }
  return score / (card.cost + 0.35);
}

function botCombat(run, node) {
  const combat = startCombat(run, node);
  let guard = 0;
  while (!combat.done && guard++ < 80) {
    combat.events.length = 0;
    // Drink a healing potion when desperate.
    if (run.hp < run.maxhp * 0.3) {
      const slot = run.potions.indexOf('dew-flask');
      if (slot >= 0) { run.potions[slot] = null; heal(run, 14); }
    }
    let played = true, plays = 0;
    while (played && !combat.done && plays++ < 30) {
      played = false;
      let best = -1, bestScore = 2.2;
      combat.hand.forEach((inst, i) => {
        const card = resolveCard(inst);
        if (card.cost > combat.energy || card.unplayable) return;
        const s = cardScore(combat, inst);
        if (s > bestScore) { bestScore = s; best = i; }
      });
      if (best >= 0) {
        const foes = combat.enemies.filter(e => e.alive);
        // Focus the foe closest to death, unless it is about to hit hardest.
        let target = 0, bestKey = -Infinity;
        foes.forEach((f, i) => {
          const key = intentDamage(f) * 1.6 - f.hp * 0.55 + f.sap * 2;
          if (key > bestKey) { bestKey = key; target = i; }
        });
        played = playCard(combat, best, target);
      }
    }
    if (!combat.done) endTurn(combat);
  }
  return combat.victory;
}

function botPickReward(run, reward) {
  let best = null, bestScore = 7;
  for (const id of reward.cards) {
    const fake = { enemies: [{ alive:true, hp:30, sap:0, intent:{kind:'attack',v:8} }],
                   block: 0, sun: 0, run };
    const s = cardScore(fake, { id, up:false }) + ({ rare:5, uncommon:2.5, common:0 }[CARD_BY_ID[id].rarity] || 0);
    if (s > bestScore) { bestScore = s; best = id; }
  }
  if (best) run.deck.push({ id: best, up:false });
}

function botRun(seed) {
  const run = newRun(seed);
  let node = null;
  for (let step = 0; step < 12 && !run.over && !run.won; step++) {
    const options = !node ? run.route[0]
      : node.next.map(id => run.route[node.row + 1].find(n => n.id === id));
    const hpFrac = run.hp / run.maxhp;
    const scoreNode = n => {
      switch (n.kind) {
        case 'rest': return hpFrac < 0.55 ? 30 : 4;
        case 'elite': return hpFrac > 0.78 && n.row >= 3 ? 16 : -8;
        case 'shop': return run.gold > 110 ? 14 : 3;
        case 'event': return 9;
        case 'boss': return 99;
        default: return 10;
      }
    };
    node = options.sort((a, b) => scoreNode(b) - scoreNode(a))[0];
    run.atNode = node.id; run.row = node.row; run.stats.rooms++;
    if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
      const won = botCombat(run, node);
      if (!won) break;
      if (node.kind === 'boss') { run.won = true; break; }
      const reward = battleRewards(run, node);
      if (reward.relic) gainRelic(run, reward.relic);
      if (reward.potion) gainPotion(run, reward.potion);
      botPickReward(run, reward);
    } else if (node.kind === 'shop') {
      const shop = shopStock(run);
      for (const item of shop.relics) {
        if (run.gold >= item.price + 20) { run.gold -= item.price; gainRelic(run, item.id); }
      }
      const starter = run.deck.findIndex(c => CARD_BY_ID[c.id].rarity === 'starter' && !c.up);
      if (starter >= 0 && run.gold >= shop.removePrice + 30) {
        run.gold -= shop.removePrice; run.deck.splice(starter, 1);
      }
      botPickReward(run, { cards: shop.cards.filter(c => run.gold >= c.price).map(c => c.id) });
    } else if (node.kind === 'rest') {
      if (run.hp < run.maxhp * 0.62) {
        heal(run, Math.round(run.maxhp * 0.3 * (hasRelic(run,'picnic-blanket') ? 1.5 : 1)));
      } else {
        const cands = run.deck.filter(c => !c.up && CARD_BY_ID[c.id].up);
        if (cands.length) cands[Math.floor(run.rng() * cands.length)].up = true;
        else heal(run, Math.round(run.maxhp * 0.3));
      }
    } else if (node.kind === 'event') {
      const ev = EVENTS[Math.floor(run.rng() * EVENTS.length)];
      // Bot takes the first choice it can afford, skipping curses.
      const choice = ev.choices.find(c =>
        !c.fx.some(([op, v]) => (op === 'payGold' && run.gold < v) || op === 'curse' || op === 'gamble'))
        || ev.choices[ev.choices.length - 1];
      for (const [op, v] of choice.fx) {
        if (op === 'gold') run.gold += v;
        else if (op === 'payGold') run.gold -= v;
        else if (op === 'heal') heal(run, v);
        else if (op === 'hurt') hurt(run, v);
        else if (op === 'maxhp') { run.maxhp += v; heal(run, v); }
        else if (op === 'relic') gainRelic(run, null);
        else if (op === 'upgradeRandom') {
          const cands = run.deck.filter(c => !c.up && CARD_BY_ID[c.id].up);
          if (cands.length) cands[0].up = true;
        }
      }
    }
    node.done = true;
  }
  return run;
}

let wins = 0, rooms = 0, hpLeft = 0, battles = 0, deckSize = 0;
const deathRow = {};
for (let i = 0; i < RUNS; i++) {
  const run = botRun(100000 + i * 7919);
  if (run.won) { wins++; hpLeft += run.hp; }
  else deathRow[run.row] = (deathRow[run.row] || 0) + 1;
  rooms += run.stats.rooms; battles += run.stats.battles; deckSize += run.deck.length;
}
console.log(`Petal Post Monte Carlo — greedy bot, ${RUNS} full runs`);
console.log(`  win rate:        ${(100 * wins / RUNS).toFixed(1)}%  (${wins}/${RUNS})`);
console.log(`  avg rooms:       ${(rooms / RUNS).toFixed(2)} / 9`);
console.log(`  avg battles won: ${(battles / RUNS).toFixed(2)}`);
console.log(`  avg deck size:   ${(deckSize / RUNS).toFixed(1)} cards`);
console.log(`  avg HP on win:   ${wins ? (hpLeft / wins).toFixed(1) : '—'}`);
console.log(`  deaths by row:   ${JSON.stringify(deathRow)}`);
