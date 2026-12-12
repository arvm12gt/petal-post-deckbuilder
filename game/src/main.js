// Petal Post — Sunroute Deckbuilder. A complete roguelike deckbuilder:
// choose rooms on the Sunroute map, fight storm-and-wilt foes whose intents
// are shown before they act, draft cards, buy relics, rest, gamble at
// roadside events, and deliver the dawn letter past The Long Grey.
// Mouse: click cards, foes, rooms and buttons. Keys: 1-9 play a card,
// E end turn, D deck, H help, Esc back.
import { drawBackdrop, drawCourier, drawFoe, drawIcon, INK, CREAM } from './art.js';
import { W, H, drawCard, drawButton, drawPanel, drawTopBar, drawRouteRibbon,
         drawIntent, drawStatusChips, drawTooltip, drawPile, roundRect, text,
         wrapText, NODE_LABEL } from './ui.js';
import { resolveCard, CARD_BY_ID, RELIC_BY_ID, POTION_BY_ID, rewardPool } from './cards.js';
import { EVENTS } from './foes.js';
import { newRun, startCombat, spawnFoe, rollIntent, playCard, endTurn, usePotion, battleRewards,
         shopStock, cardNeedsTarget, hasRelic, gainRelic, randomRelic,
         gainPotion, heal, hurt, intentDamage, makeRng } from './engine.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const G = {
  screen: 'title', run: null, combat: null, reward: null, shop: null,
  event: null, eventMsg: null, restMode: null, pickMode: null,
  overlay: null, overlayReturn: null,
  mouse: { x: -99, y: -99 }, hits: [], cardRects: [], foeRects: [],
  hoverCard: -1, selectedCard: -1, floaters: [], particles: [],
  foeFlash: new Map(), shake: 0, banner: null, bannerT: 0,
  message: '', t: 0, seed: 20261213, foeLunge: new Map(),
};

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas); fitCanvas();

// ---------------------------------------------------------------- flow ----
function startRun(seed) {
  G.run = newRun(seed);
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.screen = 'map';
  G.message = 'The dawn letter must reach the far shore. Choose your first room.';
  G.banner = 'THE SUNROUTE'; G.bannerT = 1.6;
}

function nodeById(id) {
  for (const row of G.run.route) for (const n of row) if (n.id === id) return n;
  return null;
}
function reachableNodes() {
  const run = G.run;
  if (!run.atNode) return run.route[0];
  const cur = nodeById(run.atNode);
  return cur.next.map(nodeById).filter(Boolean);
}

function enterNode(node) {
  const run = G.run;
  run.atNode = node.id; run.row = node.row; run.stats.rooms++;
  G.selectedCard = -1;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    G.combat = startCombat(run, node);
    G.screen = 'combat';
    G.banner = node.kind === 'boss' ? 'THE LONG GREY'
      : node.kind === 'elite' ? 'ELITE — ' + G.combat.enemies[0].name.toUpperCase()
      : G.combat.enemies.map(e => e.name).join(' + ').toUpperCase();
    G.bannerT = 1.7;
    G.message = 'Read the intents, then play your hand. Click a card; 1-9 works too.';
    drainEvents();
  } else if (node.kind === 'shop') {
    G.shop = shopStock(run); G.screen = 'shop';
    G.message = 'The Marigold Market. Everything is priced in honest gold.';
  } else if (node.kind === 'rest') {
    G.restMode = null; G.screen = 'rest';
    G.message = 'A picnic hill above the clouds. The kettle is already on.';
  } else if (node.kind === 'event') {
    G.event = EVENTS[Math.floor(run.rng() * EVENTS.length)];
    G.eventMsg = null; G.screen = 'event';
  }
}

function finishNode() {
  const node = nodeById(G.run.atNode);
  if (node) node.done = true;
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  if (G.run.over) { G.screen = 'defeat'; sfx.lose(); return; }
  if (G.run.won) { G.screen = 'victory'; sfx.win(); return; }
  G.screen = 'map';
  G.message = 'Choose the next room on the Sunroute.';
}

function combatWon() {
  const run = G.run, node = G.combat.node;
  if (node.kind === 'boss') {
    run.won = true; run.stats.battles++;
    finishNode(); return;
  }
  G.reward = battleRewards(run, node);
  if (G.reward.relic) gainRelic(run, G.reward.relic);
  if (G.reward.potion && !gainPotion(run, G.reward.potion)) G.reward.potionFull = true;
  G.screen = 'reward';
  sfx.win(); sfx.coin();
}

function applyEventFx(fx) {
  const run = G.run;
  const notes = [];
  for (const [op, v] of fx) {
    switch (op) {
      case 'gold': run.gold += v; notes.push(`+${v} gold`); break;
      case 'payGold':
        if (run.gold < v) { notes.push('You cannot afford it. The frog sighs.'); return notes.join(' '); }
        run.gold -= v; notes.push(`-${v} gold`); break;
      case 'heal': heal(run, v); notes.push(`healed ${v} HP`); break;
      case 'hurt': hurt(run, v); notes.push(`lost ${v} HP`); break;
      case 'maxhp': run.maxhp += v; heal(run, v); notes.push(`+${v} Max HP`); break;
      case 'relic': { const id = gainRelic(run, randomRelic(run));
        notes.push(id ? `gained ${RELIC_BY_ID[id].name}` : 'no relic left to gain'); break; }
      case 'potions': for (let i = 0; i < v; i++) gainPotion(run, ['dew-flask','gale-bottle','sun-tonic','thorn-brew'][Math.floor(run.rng()*4)]);
        notes.push('gained potions'); break;
      case 'rareCard': { const id = rewardPool(run.rng, 6).find(c => CARD_BY_ID[c].rarity === 'rare') || 'rainbow-route';
        run.deck.push({ id, up:false }); notes.push(`added ${CARD_BY_ID[id].name} to your deck`); break; }
      case 'curse': run.deck.push({ id:'wilted-letter', up:false }); notes.push('a Wilted Letter joined your deck'); break;
      case 'upgradeRandom': {
        const cands = run.deck.filter(c => !c.up && CARD_BY_ID[c.id].up);
        for (let i = 0; i < v && cands.length; i++) {
          const c = cands.splice(Math.floor(run.rng() * cands.length), 1)[0];
          c.up = true; notes.push(`upgraded ${CARD_BY_ID[c.id].name}`);
        } break; }
      case 'gamble':
        if (run.rng() < 0.5) { run.gold += v; notes.push(`your boat won! +${v} gold`); }
        else { const lost = Math.min(30, run.gold); run.gold -= lost; notes.push(`your boat sank. -${lost} gold`); }
        break;
      case 'removeCard': G.pickMode = 'remove'; break;
    }
  }
  return notes.length ? 'You ' + notes.join(', ') + '.' : 'Nothing happens. The road goes on.';
}

// ------------------------------------------------------------- effects ----
function foePos(i, count, boss=false) {
  if (boss) return [905, 400];
  const xs = count === 1 ? [880] : count === 2 ? [745, 1025] : [640, 855, 1070];
  return [xs[i] || 880, 402];
}
function addFloater(x, y, str, col='#dc2626', size=30) {
  G.floaters.push({ x, y, str, col, size, life: 1.15, vy: -56 });
}
function burst(x, y, hue, n=16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 170;
    G.particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 60,
      life: 0.7 + Math.random() * 0.5, hue, r: 3 + Math.random() * 5 });
  }
}
function drainEvents() {
  if (!G.combat) return;
  const combat = G.combat;
  for (const ev of combat.events.splice(0)) {
    const idx = combat.enemies.indexOf(ev.foe);
    const [fx, fy] = idx >= 0 ? foePos(idx, combat.enemies.length, ev.foe.def.boss) : [880, 400];
    switch (ev.type) {
      case 'hit':
        if (ev.v > 0) { addFloater(fx + (Math.random()*40-20), fy - 130, `-${ev.v}`); G.foeFlash.set(ev.foe, 0.5); burst(fx, fy - 60, 45, 8); sfx.hit(); }
        else if (ev.blocked > 0) addFloater(fx, fy - 130, 'BLOCKED', '#2563eb', 20);
        break;
      case 'sapTick': addFloater(fx, fy - 140, `SAP -${ev.v}`, '#65a30d', 22); break;
      case 'foeDown': burst(fx, fy - 60, ev.foe.def.hue, 34); addFloater(fx, fy - 160, 'DELIVERED!', '#16a34a', 26); break;
      case 'playerHit':
        if (ev.v > 0) { addFloater(255, 300, `-${ev.v}`); G.shake = Math.min(10, 3 + ev.v * 0.4); sfx.hurt(); }
        else if (ev.blocked > 0) addFloater(255, 300, 'BLOCKED', '#2563eb', 20);
        break;
      case 'heal': if (ev.v > 0) { addFloater(255, 285, `+${ev.v} HP`, '#16a34a', 24); sfx.heal(); } break;
      case 'block': addFloater(255, 330, `+${ev.v} BLOCK`, '#2563eb', 21); sfx.block(); break;
      case 'foeAct': G.foeLunge.set(ev.foe, 0.45); break;
      case 'summon': addFloater(fx, fy - 170, 'SUMMONED!', '#7c3aed', 24); burst(fx, fy - 60, 260, 20); break;
      case 'victory': break;
    }
  }
}

function tryPlayCard(handIndex, targetIndex=null) {
  const combat = G.combat;
  if (!combat || combat.done) return;
  const inst = combat.hand[handIndex];
  if (!inst) return;
  const card = resolveCard(inst);
  if (card.unplayable) { G.message = 'A Wilted Letter cannot be played. It wilts for 2 HP at end of turn.'; return; }
  if (card.cost > combat.energy) { G.message = `Not enough Energy for ${card.name} (needs ${card.cost}).`; return; }
  const alive = combat.enemies.filter(e => e.alive);
  if (cardNeedsTarget(card) && alive.length > 1 && targetIndex === null) {
    G.selectedCard = handIndex;
    G.message = `${card.name}: choose a target.`;
    sfx.click();
    return;
  }
  const aliveIdx = targetIndex === null ? 0
    : alive.indexOf(combat.enemies[targetIndex]);
  if (playCard(combat, handIndex, Math.max(0, aliveIdx))) {
    G.selectedCard = -1; G.hoverCard = -1;
    sfx.play();
    burst(640, 470, card.hue, 12);
    drainEvents();
    if (combat.done && combat.victory) setTimeout(combatWon, SHOT ? 0 : 650);
  }
}

function doEndTurn() {
  const combat = G.combat;
  if (!combat || combat.done) return;
  G.selectedCard = -1;
  endTurn(combat);
  drainEvents();
  if (combat.done && combat.victory) { setTimeout(combatWon, 650); return; }
  if (combat.done) { setTimeout(finishNode, 800); return; }
  G.banner = `TURN ${combat.turn}`; G.bannerT = 0.9;
  sfx.turn();
  const incoming = combat.enemies.filter(e => e.alive).reduce((s, e) => s + intentDamage(e), 0);
  G.message = incoming > 0
    ? `Incoming damage next turn: ${incoming}. Your Block is ${combat.block}.`
    : 'No attacks incoming. A free turn to build your plan.';
}

// ------------------------------------------------------------- render ----
function button(x, y, w, h, label, action, arg=null, opts={}) {
  const hov = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  drawButton(ctx, x, y, w, h, label, { ...opts, hover: hov });
  if (!opts.disabled) G.hits.push({ x, y, w, h, action, arg });
}

function renderTitle() {
  drawBackdrop(ctx, W, H, G.t);
  drawCourier(ctx, 300, 430, 1.55, G.t, 'happy');
  drawFoe(ctx, 'imp', 212, 1030, 470, 1.05, G.t);
  drawFoe(ctx, 'sprout', 95, 1145, 520, 0.8, G.t + 2);
  drawFoe(ctx, 'bat', 262, 930, 300, 0.75, G.t + 4);
  // logo
  ctx.save(); ctx.translate(640, 150); ctx.rotate(-0.02);
  ctx.shadowColor = 'rgba(36,52,71,.35)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 7;
  text(ctx, 'PETAL POST', 0, 0, 104, '#0e7490');
  ctx.shadowOffsetY = 0;
  text(ctx, 'PETAL POST', 0, -4, 104, '#fff8eb');
  ctx.restore();
  roundRect(ctx, 415, 205, 450, 46, 23, '#ff5d73', INK, 3);
  text(ctx, 'SUNROUTE DECKBUILDER', 640, 229, 27, '#fff');
  drawPanel(ctx, 430, 285, 420, 238);
  wrapText(ctx, 'Deliver the dawn letter across 9 rooms of sky-garden. Draft cards, read enemy intents, and out-plan The Long Grey.',
    640, 322, 372, 19, INK, 26, 650);
  const rows = [
    ['sword', 355, 'Intents are shown before foes act'],
    ['letter', 210, '36 cards · 14 relics · 6 potions'],
    ['compass', 42, 'A new route and deck every run'],
  ];
  rows.forEach(([icon, hue, label], i) => {
    drawIcon(ctx, icon, 478, 392 + i * 42, 17, hue);
    text(ctx, label, 508, 393 + i * 42, 18.5, INK, 'left', 700);
  });
  button(490, 545, 300, 66, '▶  START THE RUN', 'start', null, { size: 27, col: '#16a34a' });
  button(535, 628, 210, 46, 'HOW TO PLAY', 'help', null, { size: 18, col: '#0e7490' });
  text(ctx, 'Mouse + keyboard · 1-9 play cards · E end turn · D deck · H help', 640, 700, 16, '#33566b', 'center', 700);
}

function renderMap() {
  const run = G.run;
  drawBackdrop(ctx, W, H, G.t);
  drawTopBar(ctx, run, G.mouse, G.hits);
  text(ctx, 'CHOOSE THE NEXT ROOM', 640, 92, 34, '#0e4a5e');
  text(ctx, G.message, 640, 122, 18, '#33566b', 'center', 650);
  const reachable = reachableNodes();
  const pos = node => {
    const count = run.route[node.row].length;
    const y = count === 1 ? 390 : 215 + (node.col / (count - 1)) * 350;
    return [95 + node.row * 136, y];
  };
  // edges
  for (const row of run.route) for (const node of row) {
    const [ax, ay] = pos(node);
    for (const nextId of node.next) {
      const target = nodeById(nextId);
      const [bx, by] = pos(target);
      const hot = run.atNode === node.id && reachable.includes(target);
      ctx.strokeStyle = hot ? '#ff8a00' : 'rgba(36,52,71,.4)';
      ctx.lineWidth = hot ? 6 : 3.5;
      ctx.setLineDash(hot ? [] : [8, 8]);
      ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 18, bx, by); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of run.route) for (const node of row) {
    const [nx, ny] = pos(node);
    const isReachable = reachable.includes(node);
    const isCurrent = run.atNode === node.id;
    const r = node.kind === 'boss' ? 52 : node.kind === 'elite' ? 44 : 40;
    if (isReachable) {
      ctx.beginPath(); ctx.arc(nx, ny, r + 10 + Math.sin(G.t * 5) * 3, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,170,0,.5)'; ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(36,52,71,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI*2);
    ctx.fillStyle = node.done ? '#a7e8b0' : isCurrent ? '#ffd94d'
      : node.kind === 'boss' ? '#ffe1e1' : node.kind === 'elite' ? '#ede9fe' : '#fff8eb';
    ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = isReachable ? 5 : 3; ctx.stroke();
    ctx.restore();
    const icons = { battle:['sword',355], elite:['skull',270], boss:['skull',0],
                    shop:['shop',160], rest:['rest',24], event:['question',280] };
    drawIcon(ctx, icons[node.kind][0], nx, ny - 6, node.kind === 'boss' ? 30 : 24, icons[node.kind][1]);
    text(ctx, NODE_LABEL[node.kind], nx, ny + r - 13, 14.5,
      node.kind === 'boss' ? '#dc2626' : node.kind === 'elite' ? '#7c3aed' : INK);
    if (node.done) text(ctx, '✓', nx + r - 4, ny - r + 6, 24, '#16a34a');
    if (isCurrent) drawCourier(ctx, nx, ny + r + 40, 0.36, G.t);
    if (isReachable) G.hits.push({ x: nx - r, y: ny - r, w: r*2, h: r*2, action: 'node', arg: node });
  }
  // legend
  roundRect(ctx, 140, 648, 1000, 52, 26, 'rgba(255,248,235,.94)', 'rgba(36,52,71,.4)', 2.5);
  const legend = [['sword',355,'Battle: draft a card'],['skull',270,'Elite: win a relic'],
    ['shop',160,'Shop'],['rest',24,'Rest: heal or upgrade'],['question',280,'Event'],['skull',0,'Boss: The Long Grey']];
  let lx = 185;
  for (const [icon, hue, label] of legend) {
    drawIcon(ctx, icon, lx, 674, 14, hue);
    text(ctx, label, lx + 20, 675, 15.5, INK, 'left', 700);
    lx += 24 + ctx.measureText(label).width + 20;
  }
}

function renderCombat() {
  const run = G.run, combat = G.combat;
  drawBackdrop(ctx, W, H, G.t, combat.node.kind === 'boss' ? 1 : 0);
  drawTopBar(ctx, run, G.mouse, G.hits);
  drawRouteRibbon(ctx, run, G.t);
  // battlefield ground
  ctx.beginPath(); ctx.ellipse(640, 438, 590, 50, 0, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(255,246,229,.55)'; ctx.fill();
  ctx.strokeStyle = 'rgba(36,52,71,.18)'; ctx.lineWidth = 3; ctx.stroke();
  if (G.message) {
    roundRect(ctx, 250, 114, 780, 34, 17, 'rgba(36,52,71,.78)');
    ctx.beginPath(); ctx.arc(282, 131, 15, 0, Math.PI*2);
    ctx.fillStyle = '#ffd94d'; ctx.fill();
    text(ctx, String(combat.turn), 282, 132, 16, INK);
    text(ctx, G.message, 668, 132, 16.5, '#fff8eb', 'center', 650);
  }
  // player
  drawCourier(ctx, 255, 330, 1.12, G.t, run.hp < 20 ? 'idle' : 'happy');
  if (combat.block > 0) {
    ctx.beginPath(); ctx.arc(255, 332, 94, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(96,180,255,.20)'; ctx.fill();
    ctx.strokeStyle = 'rgba(37,99,235,.75)'; ctx.lineWidth = 5;
    ctx.setLineDash([16, 10]); ctx.stroke(); ctx.setLineDash([]);
  }
  text(ctx, 'PIP · SUN COURIER', 255, 464, 16, '#0e4a5e');
  drawStatusChips(ctx, [
    { icon:'shield', hue:215, label:'BLOCK', v:combat.block, bg:'#dbeafe' },
    { icon:'sun', hue:42, label:'SUN', v:combat.sun, bg:'#fef3c7' },
    { icon:'thorn', hue:130, label:'THORN', v:combat.thorns, bg:'#dcfce7' },
    { icon:'drop', hue:150, label:'SAP', v:combat.playerSap || 0, bg:'#ecfccb' },
  ] , 255, 490);
  // enemies
  G.foeRects = [];
  combat.enemies.forEach((foe, i) => {
    if (!foe.alive) return;
    const [fx, fy] = foePos(i, combat.enemies.length, foe.def.boss);
    const lunge = G.foeLunge.get(foe) || 0;
    const dx = lunge > 0 ? -Math.sin((0.45 - lunge) / 0.45 * Math.PI) * 46 : 0;
    const scale = foe.def.boss ? 1.32 : foe.def.elite ? 1.18 : 1.0;
    if (G.selectedCard >= 0) {
      ctx.beginPath(); ctx.arc(fx, fy - 55, 104 * scale + Math.sin(G.t*6)*4, 0, Math.PI*2);
      ctx.strokeStyle = '#ff8a00'; ctx.lineWidth = 6; ctx.setLineDash([14, 9]); ctx.stroke(); ctx.setLineDash([]);
    }
    drawFoe(ctx, foe.def.art, foe.def.hue, fx + dx, fy - 62 * scale, scale, G.t + i * 1.7, G.foeFlash.get(foe) || 0);
    drawIntent(ctx, foe, fx, fy - 62 * scale - 128 * scale, G.t + i);
    // name + HP bar
    text(ctx, foe.name.toUpperCase(), fx, fy + 34, foe.def.boss ? 21 : 17,
      foe.def.boss ? '#b91c1c' : foe.def.elite ? '#6d28d9' : '#0e4a5e');
    const bw = foe.def.boss ? 250 : 176;
    roundRect(ctx, fx - bw/2, fy + 46, bw, 24, 12, 'rgba(36,52,71,.75)', INK, 2.5);
    const frac = Math.max(0, foe.hp / foe.maxhp);
    if (frac > 0) roundRect(ctx, fx - bw/2 + 3, fy + 49, (bw - 6) * frac, 18, 9,
      frac > 0.4 ? '#22c55e' : frac > 0.18 ? '#f59e0b' : '#ef4444');
    text(ctx, `${foe.hp} / ${foe.maxhp}`, fx, fy + 59, 16, '#fff');
    if (foe.block > 0) {
      ctx.beginPath(); ctx.arc(fx - bw/2 - 4, fy + 58, 20, 0, Math.PI*2);
      ctx.fillStyle = '#dbeafe'; ctx.fill(); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3; ctx.stroke();
      drawIcon(ctx, 'shield', fx - bw/2 - 4, fy + 50, 10, 215);
      text(ctx, String(foe.block), fx - bw/2 - 4, fy + 66, 14, '#1d4ed8');
    }
    drawStatusChips(ctx, [
      { icon:'drop', hue:110, label:'SAP', v:foe.sap, bg:'#ecfccb' },
      { icon:'sun', hue:18, label:'EXPOSED', v:foe.exposed, bg:'#ffe4d6' },
      { icon:'moon', hue:250, label:'DROWSY', v:foe.drowsy, bg:'#ede9fe' },
      { icon:'sun', hue:42, label:'SUN', v:foe.sun, bg:'#fef3c7' },
    ], fx, fy + 88);
    G.foeRects.push({ x: fx - 95*scale, y: fy - 175*scale, w: 190*scale, h: 250*scale, index: i });
  });
  // energy sun
  const ex = 88, ey = 562;
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(G.t * 0.25);
  ctx.fillStyle = 'rgba(255,190,40,.75)';
  for (let i = 0; i < 10; i++) {
    ctx.rotate(Math.PI / 5);
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(13, -62); ctx.lineTo(26, -40); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(ex, ey, 44, 0, Math.PI*2);
  ctx.fillStyle = '#ffd94d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, `${combat.energy}/${combat.maxEnergy}`, ex, ey - 6, 30, INK);
  text(ctx, 'ENERGY', ex, ey + 20, 14, '#92400e');
  drawPile(ctx, 88, 652, combat.drawPile.length, 'DRAW PILE', 205);
  drawPile(ctx, 1192, 652, combat.discardPile.length, 'DISCARD', 340);
  if (combat.exhaustPile.length) text(ctx, `EXHAUSTED ${combat.exhaustPile.length}`, 1098, 596, 12.5, '#7c2d12');
  // end turn
  const incoming = combat.enemies.filter(e => e.alive).reduce((s, e) => s + intentDamage(e), 0);
  button(1060, 512, 200, 56, 'END TURN  ⏎', 'endTurn', null,
    { size: 23, col: incoming > combat.block + run.hp * 0.4 ? '#dc2626' : '#ff7a59' });
  if (incoming > 0) text(ctx, `incoming ${incoming} dmg`, 1160, 576, 15,
    incoming > combat.block ? '#b91c1c' : '#15803d', 'center', 800);
  // hand
  G.cardRects = [];
  const n = combat.hand.length;
  const spacing = n <= 5 ? 142 : 132;
  combat.hand.forEach((inst, i) => {
    const card = resolveCard(inst);
    const cx = 640 + (i - (n - 1) / 2) * spacing;
    const hov = G.hoverCard === i, sel = G.selectedCard === i;
    const cy = 606 - (hov || sel ? 54 : 0) + Math.abs(i - (n-1)/2) * 7;
    const rot = (i - (n - 1) / 2) * 0.045;
    const rect = drawCard(ctx, inst, cx, cy, {
      scale: hov || sel ? 1.14 : 1, rot: hov || sel ? 0 : rot,
      selected: sel, dim: card.cost > combat.energy || card.unplayable, key: i + 1,
    });
    G.cardRects.push({ ...rect, index: i });
  });
}

function renderReward() {
  const run = G.run, reward = G.reward;
  drawBackdrop(ctx, W, H, G.t);
  drawTopBar(ctx, run, G.mouse, G.hits);
  drawRouteRibbon(ctx, run, G.t);
  drawCourier(ctx, 190, 420, 1.15, G.t, 'happy');
  drawPanel(ctx, 300, 150, 760, 470, 'DELIVERED!  CHOOSE A CARD');
  let ly = 212;
  drawIcon(ctx, 'coin', 470, ly, 18); text(ctx, `+${reward.gold} gold`, 500, ly + 1, 21, INK, 'left');
  if (reward.relic) {
    const r = RELIC_BY_ID[reward.relic];
    drawIcon(ctx, r.icon, 640, ly, 18, r.hue);
    text(ctx, `Relic: ${r.name}`, 670, ly + 1, 21, '#6d28d9', 'left');
  }
  if (reward.potion) {
    const p = POTION_BY_ID[reward.potion];
    text(ctx, reward.potionFull ? `Potion ${p.name} left behind (slots full)` : `+ Potion: ${p.name}`,
      680, ly + 40, 19, '#0e7490');
  }
  const cards = reward.cards;
  cards.forEach((id, i) => {
    const cx = 680 + (i - (cards.length - 1) / 2) * 188;
    const hov = Math.abs(G.mouse.x - cx) < 82 && Math.abs(G.mouse.y - 425) < 118;
    drawCard(ctx, { id, up:false }, cx, hov ? 408 : 425, { scale: hov ? 1.1 : 1.02, selected: hov });
    G.hits.push({ x: cx - 82, y: 307, w: 164, h: 236, action: 'rewardCard', arg: id });
  });
  button(590, 580, 180, 48, 'SKIP CARD', 'rewardSkip', null, { col: '#64748b', size: 19 });
  text(ctx, 'A thinner deck draws its best cards more often. Skipping is a real choice.',
    680, 655, 16, '#33566b', 'center', 650);
}

function renderShop() {
  const run = G.run, shop = G.shop;
  drawBackdrop(ctx, W, H, G.t);
  drawTopBar(ctx, run, G.mouse, G.hits);
  drawRouteRibbon(ctx, run, G.t);
  text(ctx, 'MARIGOLD MARKET', 640, 140, 36, '#0e4a5e');
  text(ctx, G.message, 640, 172, 18, '#33566b', 'center', 650);
  shop.cards.forEach((item, i) => {
    const cx = 240 + i * 200;
    const hov = !item.sold && Math.abs(G.mouse.x - cx) < 78 && Math.abs(G.mouse.y - 330) < 112;
    drawCard(ctx, { id: item.id, up:false }, cx, hov ? 318 : 330, { scale: hov ? 1.06 : 0.98, selected: hov, dim: item.sold });
    if (item.sold) text(ctx, 'SOLD', cx, 330, 30, '#dc2626');
    else {
      drawIcon(ctx, 'coin', cx - 26, 462, 14);
      text(ctx, String(item.price), cx + 4, 463, 20, run.gold >= item.price ? INK : '#dc2626', 'left');
      G.hits.push({ x: cx - 78, y: 218, w: 156, h: 224, action: 'buyCard', arg: i });
    }
  });
  // relics + potions + removal row
  let bx = 150;
  const shelf = (icon, hue, title, sub, price, action, arg, sold) => {
    roundRect(ctx, bx, 510, 300, 104, 18, sold ? 'rgba(226,232,240,.9)' : 'rgba(255,248,235,.97)', INK, 3);
    drawIcon(ctx, icon, bx + 46, 552, 28, hue);
    text(ctx, title, bx + 88, 538, 19, INK, 'left');
    wrapText(ctx, sub, bx + 190, 566, 205, 14.5, '#475569', 18, 600);
    if (sold) text(ctx, 'SOLD', bx + 150, 562, 24, '#dc2626');
    else {
      drawIcon(ctx, 'coin', bx + 240, 596, 13);
      text(ctx, String(price), bx + 262, 597, 19, run.gold >= price ? INK : '#dc2626', 'left');
      G.hits.push({ x: bx, y: 510, w: 300, h: 104, action, arg });
    }
    bx += 322;
  };
  shop.relics.forEach((item, i) => {
    const r = RELIC_BY_ID[item.id];
    shelf(r.icon, r.hue, r.name, r.text, item.price, 'buyRelic', i, item.sold);
  });
  shop.potions.slice(0, 1).forEach((item, i) => {
    const p = POTION_BY_ID[item.id];
    shelf(p.icon, p.hue, p.name, p.text, item.price, 'buyPotion', i, item.sold);
  });
  shelf('thorn', 130, 'Card Removal', 'The gardener prunes one card from your deck forever.',
    shop.removePrice, 'buyRemove', null, shop.removeUsed);
  button(1070, 648, 170, 50, 'LEAVE  →', 'leave', null, { col: '#16a34a', size: 20 });
}

function renderRest() {
  const run = G.run;
  drawBackdrop(ctx, W, H, G.t);
  drawTopBar(ctx, run, G.mouse, G.hits);
  drawRouteRibbon(ctx, run, G.t);
  drawCourier(ctx, 300, 430, 1.3, G.t, 'happy');
  drawIcon(ctx, 'rest', 470, 540, 44, 24);
  text(ctx, 'PICNIC HILL', 760, 170, 38, '#0e4a5e');
  text(ctx, G.message, 760, 208, 19, '#33566b', 'center', 650);
  const healAmt = Math.round(run.maxhp * 0.3 * (hasRelic(run, 'picnic-blanket') ? 1.5 : 1));
  const option = (x, icon, hue, title, sub, action) => {
    const hov = G.mouse.x > x && G.mouse.x < x + 330 && G.mouse.y > 270 && G.mouse.y < 500;
    roundRect(ctx, x, 270, 330, 230, 24, hov ? '#fff3d6' : 'rgba(255,248,235,.97)', hov ? '#ff8a00' : INK, hov ? 5 : 3.5);
    drawIcon(ctx, icon, x + 165, 345, 46, hue);
    text(ctx, title, x + 165, 425, 27, INK);
    wrapText(ctx, sub, x + 165, 460, 290, 17, '#475569', 22, 600);
    G.hits.push({ x, y: 270, w: 330, h: 230, action });
  };
  option(470, 'heart', 350, 'REST & EAT', `Heal ${healAmt} HP (30% of max).`, 'restHeal');
  option(830, 'sun', 42, 'UPGRADE A CARD', 'Forge one card into its stronger + form.', 'restUpgrade');
  text(ctx, `HP ${run.hp} / ${run.maxhp} · Deck ${run.deck.length} cards`, 760, 560, 19, '#33566b', 'center', 700);
}

function renderEvent() {
  const run = G.run, ev = G.event;
  drawBackdrop(ctx, W, H, G.t);
  drawTopBar(ctx, run, G.mouse, G.hits);
  drawRouteRibbon(ctx, run, G.t);
  drawPanel(ctx, 290, 150, 700, 480, ev.title.toUpperCase());
  drawIcon(ctx, ev.art, 640, 252, 52, ev.hue);
  wrapText(ctx, ev.body, 640, 330, 600, 20, INK, 28, 600);
  if (G.eventMsg) {
    roundRect(ctx, 390, 400, 500, 64, 18, '#dcfce7', '#16a34a', 3);
    wrapText(ctx, G.eventMsg, 640, 424, 460, 18, '#14532d', 23, 700);
    button(545, 510, 190, 54, 'WALK ON  →', 'leave', null, { col: '#16a34a', size: 20 });
  } else {
    ev.choices.forEach((choice, i) => {
      const y = 408 + i * 72;
      const hov = G.mouse.x > 390 && G.mouse.x < 890 && G.mouse.y > y && G.mouse.y < y + 60;
      roundRect(ctx, 390, y, 500, 60, 30, hov ? '#ffe4d6' : '#fff', hov ? '#ff8a00' : INK, hov ? 4 : 3);
      text(ctx, choice.label, 640, y + 20, 20, INK);
      text(ctx, choice.sub, 640, y + 43, 15.5, '#64748b', 'center', 650);
      G.hits.push({ x: 390, y, w: 500, h: 60, action: 'eventChoice', arg: i });
    });
  }
}

function renderPickCard() {
  const run = G.run;
  drawBackdrop(ctx, W, H, G.t);
  drawTopBar(ctx, run, G.mouse, G.hits);
  const titles = { upgrade: 'UPGRADE WHICH CARD?', remove: 'REMOVE WHICH CARD?' };
  text(ctx, titles[G.pickMode], 640, 96, 34, '#0e4a5e');
  const deck = run.deck;
  const cols = Math.min(8, deck.length);
  deck.forEach((inst, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const cx = 640 + (col - (cols - 1) / 2) * 150;
    const cy = 250 + row * 222;
    const disabled = G.pickMode === 'upgrade' && (inst.up || !CARD_BY_ID[inst.id].up);
    const hov = !disabled && Math.abs(G.mouse.x - cx) < 70 && Math.abs(G.mouse.y - cy) < 100;
    drawCard(ctx, inst, cx, hov ? cy - 12 : cy, { scale: 0.94, selected: hov, dim: disabled });
    if (!disabled) G.hits.push({ x: cx - 70, y: cy - 100, w: 140, h: 200, action: 'pickCard', arg: i });
  });
}

function renderEnd(victory) {
  const run = G.run;
  drawBackdrop(ctx, W, H, G.t, victory ? 0 : 1);
  if (victory) {
    drawCourier(ctx, 330, 420, 1.6, G.t, 'happy');
    drawIcon(ctx, 'rainbow', 950, 300, 90, 280);
    drawIcon(ctx, 'sun', 950, 470, 60, 42);
  } else {
    drawFoe(ctx, 'grey', 230, 950, 400, 1.7, G.t);
    drawCourier(ctx, 330, 470, 1.2, G.t);
  }
  text(ctx, victory ? 'DAWN DELIVERED!' : 'THE LETTER GOT WET…', 640, 130, 58,
    victory ? '#15803d' : '#b91c1c');
  text(ctx, victory
    ? 'The Long Grey breaks into ordinary rain. Somewhere, a kettle sings.'
    : 'The Sunroute keeps your satchel. The next courier starts at sunrise.',
    640, 182, 20, '#33566b', 'center', 650);
  drawPanel(ctx, 440, 230, 400, 300, 'RUN REPORT');
  const s = run.stats;
  const lines = [
    ['Rooms visited', `${s.rooms} / 9`], ['Battles won', s.battles],
    ['Elites beaten', s.elites], ['Cards played', s.cardsPlayed],
    ['Damage dealt', s.damageDealt], ['Gold earned', s.goldEarned],
    ['Deck size', run.deck.length], ['Relics', run.relics.length],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, 490, 282 + i * 30, 18, '#475569', 'left', 650);
    text(ctx, String(v), 790, 282 + i * 30, 19, INK, 'right');
  });
  button(500, 565, 280, 60, '↻  NEW RUN', 'start', null, { size: 24, col: '#16a34a' });
}

function renderDeckOverlay() {
  const run = G.run;
  ctx.fillStyle = 'rgba(20,40,60,.72)'; ctx.fillRect(0, 0, W, H);
  drawPanel(ctx, 90, 60, 1100, 600, `YOUR DECK — ${run.deck.length} CARDS`);
  const counts = new Map();
  for (const inst of run.deck) {
    const key = inst.id + (inst.up ? '+' : '');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const entries = [...counts.entries()];
  const cols = Math.min(7, entries.length);
  entries.forEach(([key, count], i) => {
    const up = key.endsWith('+');
    const id = up ? key.slice(0, -1) : key;
    const col = i % cols, row = Math.floor(i / cols);
    const cx = 640 + (col - (cols - 1) / 2) * 152;
    const cy = 235 + row * 215;
    drawCard(ctx, { id, up }, cx, cy, { scale: 0.92 });
    if (count > 1) {
      ctx.beginPath(); ctx.arc(cx + 62, cy - 92, 19, 0, Math.PI*2);
      ctx.fillStyle = '#ff5d73'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, `×${count}`, cx + 62, cy - 91, 17, '#fff');
    }
  });
  button(565, 668, 150, 44, 'CLOSE', 'closeOverlay', null, { col: '#64748b', size: 18 });
}

function renderHelpOverlay() {
  ctx.fillStyle = 'rgba(20,40,60,.72)'; ctx.fillRect(0, 0, W, H);
  drawPanel(ctx, 240, 70, 800, 580, 'HOW TO PLAY');
  const lines = [
    ['The route', 'Pick rooms left to right: battles draft cards, elites drop relics, shops sell, picnic hills heal or upgrade, events gamble. Room 9 is The Long Grey.'],
    ['Combat', 'You have 3 Energy and draw 5 cards each turn. Click a card (or press 1-9); targeted cards then ask for a foe. E or the button ends your turn.'],
    ['Intents', 'The bubble above each foe is exactly what it will do next: ATK damage, BLOCK, SAP (damage over time), buffs and summons. Plan around it.'],
    ['Keywords', 'Block absorbs damage for one turn. Sap ticks down each turn. Exposed = +50% damage taken. Drowsy = -25% damage dealt. Sun = +damage on your attacks. Thorns hurt attackers. Exhaust removes a card for the battle.'],
    ['Deckbuilding', 'Drafting is optional — a thin deck is a strong deck. Remove starter cards at shops, upgrade your best cards at rest stops, and build around relics.'],
    ['Potions', 'Click a potion in the top bar to use it, in or out of battle.'],
  ];
  let y = 140;
  for (const [title, body] of lines) {
    text(ctx, title, 300, y, 20, '#0e7490', 'left');
    const used = wrapText(ctx, body, 640, y + 28, 700, 17, INK, 23, 600);
    y += 34 + used * 23 + 14;
  }
  button(565, 662, 150, 44, 'CLOSE', 'closeOverlay', null, { col: '#64748b', size: 18 });
}

function render() {
  G.hits = [];
  ctx.save();
  if (G.shake > 0.2) ctx.translate((Math.random()-0.5) * G.shake, (Math.random()-0.5) * G.shake);
  switch (G.screen) {
    case 'title': renderTitle(); break;
    case 'map': renderMap(); break;
    case 'combat': renderCombat(); break;
    case 'reward': renderReward(); break;
    case 'shop': renderShop(); break;
    case 'rest': renderRest(); break;
    case 'event': renderEvent(); break;
    case 'pick': renderPickCard(); break;
    case 'victory': renderEnd(true); break;
    case 'defeat': renderEnd(false); break;
  }
  ctx.restore();
  // particles + floaters
  for (const p of G.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
    ctx.fillStyle = `hsla(${p.hue},90%,60%,${Math.min(1, p.life)})`; ctx.fill();
  }
  for (const f of G.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowBlur = 8;
    text(ctx, f.str, f.x, f.y, f.size, f.col);
    ctx.restore();
  }
  if (G.bannerT > 0 && G.banner) {
    const a = Math.min(1, G.bannerT * 2);
    ctx.save(); ctx.globalAlpha = a;
    roundRect(ctx, 340, 300, 600, 76, 38, 'rgba(36,52,71,.88)', '#ffd94d', 3.5);
    text(ctx, G.banner, 640, 339, 40, '#ffd94d');
    ctx.restore();
  }
  if (G.overlay === 'deck') renderDeckOverlay();
  if (G.overlay === 'help') renderHelpOverlay();
  if (G.hits.tooltip && !G.overlay) drawTooltip(ctx, G.hits.tooltip);
}

// -------------------------------------------------------------- input ----
function toGameCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * W,
           y: (e.clientY - rect.top) / rect.height * H };
}
canvas.addEventListener('mousemove', e => {
  G.mouse = toGameCoords(e);
  G.hoverCard = -1;
  if (G.screen === 'combat' && !G.overlay) {
    // Topmost (last drawn) card wins the hover.
    for (let i = G.cardRects.length - 1; i >= 0; i--) {
      const r = G.cardRects[i];
      if (G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + r.h) {
        G.hoverCard = r.index; break;
      }
    }
  }
  canvas.style.cursor = G.hoverCard >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('click', e => {
  ensureAudio();
  G.mouse = toGameCoords(e);
  if (G.overlay) {
    const hit = [...G.hits].reverse().find(h =>
      G.mouse.x >= h.x && G.mouse.x <= h.x + h.w && G.mouse.y >= h.y && G.mouse.y <= h.y + h.h);
    if (hit?.action === 'closeOverlay') { G.overlay = null; sfx.click(); }
    else G.overlay = null;
    return;
  }
  if (G.screen === 'combat') {
    if (G.selectedCard >= 0) {
      const foe = G.foeRects.find(r =>
        G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + r.h);
      if (foe) { tryPlayCard(G.selectedCard, foe.index); return; }
    }
    for (let i = G.cardRects.length - 1; i >= 0; i--) {
      const r = G.cardRects[i];
      if (G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + r.h) {
        tryPlayCard(r.index); return;
      }
    }
  }
  const hit = [...G.hits].reverse().find(h =>
    G.mouse.x >= h.x && G.mouse.x <= h.x + h.w && G.mouse.y >= h.y && G.mouse.y <= h.y + h.h);
  if (hit) doAction(hit.action, hit.arg);
});

function doAction(action, arg) {
  const run = G.run;
  sfx.click();
  switch (action) {
    case 'start': startRun((Date.now() % 100000000) + 7); break;
    case 'help': G.overlay = 'help'; break;
    case 'deck': if (run) G.overlay = 'deck'; break;
    case 'closeOverlay': G.overlay = null; break;
    case 'node': enterNode(arg); break;
    case 'endTurn': doEndTurn(); break;
    case 'potion': {
      const id = run.potions[arg];
      if (id && usePotion(G.screen === 'combat' ? G.combat : null, run, arg)) {
        sfx.potion(); drainEvents();
        G.message = `Used ${POTION_BY_ID[id].name}.`;
        if (G.combat?.done && G.combat.victory) setTimeout(combatWon, 650);
      }
      break; }
    case 'rewardCard':
      run.deck.push({ id: arg, up:false });
      G.message = `${CARD_BY_ID[arg].name} added to your deck.`;
      finishNode(); break;
    case 'rewardSkip': finishNode(); break;
    case 'leave': finishNode(); break;
    case 'buyCard': { const item = G.shop.cards[arg];
      if (run.gold >= item.price) { run.gold -= item.price; item.sold = true;
        run.deck.push({ id: item.id, up:false }); sfx.coin();
        G.message = `Bought ${CARD_BY_ID[item.id].name}.`; }
      else G.message = 'Not enough gold for that card.'; break; }
    case 'buyRelic': { const item = G.shop.relics[arg];
      if (run.gold >= item.price) { run.gold -= item.price; item.sold = true;
        gainRelic(run, item.id); sfx.coin();
        G.message = `Relic gained: ${RELIC_BY_ID[item.id].name}.`; }
      else G.message = 'Not enough gold for that relic.'; break; }
    case 'buyPotion': { const item = G.shop.potions[arg];
      if (run.gold < item.price) G.message = 'Not enough gold for that potion.';
      else if (!gainPotion(run, item.id)) G.message = 'Your potion slots are full.';
      else { run.gold -= item.price; item.sold = true; sfx.coin();
        G.message = `Bought ${POTION_BY_ID[item.id].name}.`; } break; }
    case 'buyRemove':
      if (run.gold < G.shop.removePrice) G.message = 'Not enough gold for card removal.';
      else { run.gold -= G.shop.removePrice; G.shop.removeUsed = true;
        G.pickMode = 'remove'; G.pickReturn = 'shop'; G.screen = 'pick'; } break;
    case 'restHeal': {
      const amt = Math.round(run.maxhp * 0.3 * (hasRelic(run,'picnic-blanket') ? 1.5 : 1));
      heal(run, amt); sfx.heal(); finishNode(); break; }
    case 'restUpgrade': G.pickMode = 'upgrade'; G.pickReturn = 'rest'; G.screen = 'pick'; break;
    case 'eventChoice': {
      G.eventMsg = applyEventFx(G.event.choices[arg].fx);
      if (G.pickMode === 'remove') { G.pickReturn = 'event'; G.screen = 'pick'; }
      if (run.over) setTimeout(finishNode, 900);
      break; }
    case 'pickCard': {
      const inst = run.deck[arg];
      if (G.pickMode === 'upgrade') { inst.up = true; G.message = `${CARD_BY_ID[inst.id].name} upgraded!`; }
      else { run.deck.splice(arg, 1); G.message = `${CARD_BY_ID[inst.id].name} removed from your deck.`; }
      G.pickMode = null;
      if (G.pickReturn === 'shop') G.screen = 'shop';
      else if (G.pickReturn === 'event') G.screen = 'event';
      else finishNode();
      break; }
  }
}

addEventListener('keydown', e => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (G.overlay) { if (k === 'escape' || k === 'd' || k === 'h') G.overlay = null; return; }
  if (k === 'h') { G.overlay = 'help'; return; }
  if (k === 'd' && G.run) { G.overlay = 'deck'; return; }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startRun((Date.now() % 100000000) + 7); return; }
  if (G.screen !== 'combat') return;
  if (k === 'escape') { G.selectedCard = -1; return; }
  if (k === 'e' || k === 'enter' || k === ' ') { e.preventDefault(); doEndTurn(); return; }
  const n = parseInt(k, 10);
  if (n >= 1 && n <= 9) tryPlayCard(n - 1);
});

// --------------------------------------------------------------- loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) {
    G.t += dt;
    G.bannerT = Math.max(0, G.bannerT - dt);
    G.shake *= Math.pow(0.001, dt);
    for (const f of G.floaters) { f.y += f.vy * dt; f.life -= dt; }
    G.floaters = G.floaters.filter(f => f.life > 0);
    for (const p of G.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
    }
    G.particles = G.particles.filter(p => p.life > 0);
    for (const [foe, v] of G.foeFlash) { if (v - dt <= 0) G.foeFlash.delete(foe); else G.foeFlash.set(foe, v - dt); }
    for (const [foe, v] of G.foeLunge) { if (v - dt <= 0) G.foeLunge.delete(foe); else G.foeLunge.set(foe, v - dt); }
  }
  render();
  requestAnimationFrame(frame);
}

// ------------------------------------------------- screenshot staging ----
// ?shot=battle|map|reward|boss stages a real mid-run state of the game's own
// code (seeded, frozen clock) so screenshots are honest renders.
function stageShot(name) {
  G.t = 2.35;
  startRun(20261213);
  const run = G.run;
  run.hp = 54; run.gold = 137;
  run.relics = ['brass-compass', 'sun-jar', 'thorn-satchel', 'dew-pendant', 'warm-scarf'];
  run.potions = ['gale-bottle', 'dew-flask'];
  run.deck.push(
    { id:'solar-flare', up:false }, { id:'double-post', up:true },
    { id:'sap-tap', up:false }, { id:'umbrella', up:true },
    { id:'paper-plane', up:false }, { id:'sunbath', up:false },
    { id:'pollination', up:false }, { id:'kite-dive', up:false });
  // Mark the first three rows travelled.
  for (let r = 0; r < 3; r++) run.route[r][0].done = true;
  run.atNode = run.route[2][0].id; run.row = 2;
  if (name === 'map') { G.screen = 'map'; G.bannerT = 0;
    G.message = 'Elite for a relic, or the safe road? The Long Grey waits at room 9.'; return; }
  if (name === 'reward') {
    run.atNode = run.route[3].find(n => n.kind === 'elite')?.id || run.route[3][0].id;
    run.row = 3;
    G.reward = { gold: 58, cards: ['dawn-delivery', 'pollination', 'express-lane'],
                 relic: 'mirror-badge', potion: 'sun-tonic' };
    gainRelic(run, 'mirror-badge');
    G.screen = 'reward'; G.bannerT = 0; return;
  }
  const node = name === 'boss'
    ? run.route[8][0]
    : (run.route[5].find(n => n.kind === 'battle') || run.route[5][0]);
  for (let r = 3; r < node.row; r++) run.route[r][0].done = true;
  enterNode(node);
  const combat = G.combat;
  combat.turn = name === 'boss' ? 4 : 3;
  combat.block = 9; combat.sun = 1; combat.thorns = 2;
  combat.energy = 3;
  combat.hand = (name === 'boss'
    ? ['dawn-delivery','umbrella','rainbow-route','double-post','sap-tap','paper-plane']
    : ['solar-flare','double-post','umbrella','sap-tap','paper-plane','sunbath']
  ).map(id => ({ id, up: id === 'double-post' || id === 'umbrella' }));
  combat.discardPile = [{ id:'sun-jab', up:false }, { id:'petal-guard', up:false }, { id:'gust-step', up:false }];
  combat.exhaustPile = [{ id:'tailwind', up:false }];
  if (name === 'battle') {
    combat.enemies = ['mud-golem','thorn-imp','gust-bat'].map(id => spawnFoe(run, id, 1.18));
    combat.enemies[0].intent = { kind:'attack', v:10 };
    combat.enemies[1].intent = { kind:'sap', v:5 };
    combat.enemies[2].intent = { kind:'attack', v:5, hits:2 };
    combat.enemies[0].sap = 4; combat.enemies[0].exposed = 1;
    combat.enemies[0].hp = Math.round(combat.enemies[0].maxhp * 0.62);
    combat.enemies[1].hp = Math.round(combat.enemies[1].maxhp * 0.8);
    combat.enemies[2].drowsy = 1; combat.enemies[2].block = 6;
  } else if (combat.enemies[0]) {
    combat.enemies[0].sap = 4; combat.enemies[0].exposed = 1;
    combat.enemies[0].hp = Math.round(combat.enemies[0].maxhp * 0.72);
    combat.enemies[0].intent = { kind:'attack', v:9, hits:2 };
  }
  G.bannerT = 0;
  G.message = name === 'boss'
    ? 'The Long Grey: ATK 9×2 incoming. Block 9 is up.'
    : 'Intents: ATK 10 + SAP 5 + ATK 3×2 incoming — Solar Flare clears the board.';
  addFloater(name === 'boss' ? 800 : 560, 282, '-12', '#dc2626', 34);
  burst(name === 'boss' ? 905 : 640, 330, 45, 18);
  G.floaters.forEach(f => f.life = 1.1);
}

if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);
