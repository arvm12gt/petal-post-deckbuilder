// Petal Post — shared canvas UI pieces: cards, panels, buttons, the top bar,
// the Sunroute ribbon that stays visible in battle, and intent bubbles.
import { drawIcon, INK, CREAM } from './art.js';
import { resolveCard, RELIC_BY_ID, POTION_BY_ID } from './cards.js';
import { intentText, intentDamage } from './engine.js';

export const W = 1280, H = 720;
export const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
const hsl = (h, s, l, a=1) => `hsla(${h},${s}%,${l}%,${a})`;

export function roundRect(ctx, x, y, w, h, r, fill, stroke=null, lineWidth=3) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}
export function text(ctx, str, x, y, size=20, color=INK, align='center', weight=800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
export function wrapText(ctx, str, x, y, maxWidth, size=17, color=INK, lineHeight=22, weight=600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, 'center', weight));
  return lines.length;
}

const TYPE_STYLE = {
  attack: { label:'ATTACK', col:'#e23b3b' },
  skill:  { label:'SKILL',  col:'#0e9bb5' },
  power:  { label:'POWER',  col:'#8b5cf6' },
};
const RARITY_COL = { starter:'#94a3b8', common:'#64748b', uncommon:'#0ea5e9', rare:'#f59e0b', curse:'#475569' };

/** One playable card, centred at (x,y). opts: scale, hover, selected, dim, key. */
export function drawCard(ctx, inst, x, y, opts={}) {
  const card = resolveCard(inst);
  const s = opts.scale || 1;
  const w = 148 * s, h = 208 * s;
  ctx.save(); ctx.translate(x, y); ctx.rotate(opts.rot || 0);
  ctx.shadowColor = opts.selected ? 'rgba(255,180,0,.95)' : 'rgba(36,52,71,.35)';
  ctx.shadowBlur = opts.selected ? 30 : 12;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, -w/2, -h/2, w, h, 14*s, CREAM, opts.selected ? '#ffb400' : INK, opts.selected ? 5 : 3);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // art window
  const grad = ctx.createLinearGradient(0, -h/2, 0, -h/2 + 92*s);
  grad.addColorStop(0, hsl(card.hue, 90, 78));
  grad.addColorStop(1, hsl(card.hue, 85, 60));
  roundRect(ctx, -w/2 + 8*s, -h/2 + 30*s, w - 16*s, 74*s, 10*s, grad, 'rgba(36,52,71,.35)', 2);
  drawIcon(ctx, card.icon, 0, -h/2 + 67*s, 30*s, card.hue);
  // name banner
  roundRect(ctx, -w/2 + 6*s, -h/2 + 5*s, w - 12*s, 24*s, 8*s, hsl(card.hue, 70, 34));
  text(ctx, card.name, 2*s, -h/2 + 18*s, Math.min(15.5*s, (w-40*s) / Math.max(6, card.name.length) * 1.66), '#fff');
  // cost sun
  ctx.beginPath(); ctx.arc(-w/2 + 4*s, -h/2 + 4*s, 19*s, 0, Math.PI*2);
  ctx.fillStyle = opts.dim ? '#cbd5e1' : '#ffd94d'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, card.unplayable ? '✕' : String(card.cost), -w/2 + 4*s, -h/2 + 5*s, 21*s, opts.dim ? '#e23b3b' : INK);
  // type + rarity
  const ts = TYPE_STYLE[card.type];
  roundRect(ctx, -42*s, -h/2 + 108*s, 84*s, 19*s, 9*s, ts.col);
  text(ctx, ts.label, 0, -h/2 + 118*s, 12.5*s, '#fff');
  ctx.beginPath(); ctx.arc(w/2 - 14*s, -h/2 + 118*s, 6*s, 0, Math.PI*2);
  ctx.fillStyle = RARITY_COL[card.rarity]; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  // rules text (long text sets smaller so it always fits the card)
  const long = card.text.length > 52;
  wrapText(ctx, card.text, 0, -h/2 + (long ? 138 : 144)*s, w - 22*s,
    (long ? 13.8 : 15.5)*s, INK, (long ? 16.5 : 19)*s, 650);
  if (card.exhaust) text(ctx, 'EXHAUST', 0, h/2 - 13*s, 11.5*s, '#b45309');
  if (opts.key) {
    roundRect(ctx, -w/2 + 26*s, h/2 - 24*s, 20*s, 20*s, 6*s, INK);
    text(ctx, String(opts.key), -w/2 + 36*s, h/2 - 13*s, 13*s, '#fff');
  }
  if (opts.dim) roundRect(ctx, -w/2, -h/2, w, h, 14*s, 'rgba(100,116,139,.42)');
  ctx.restore();
  return { x: x - w/2, y: y - h/2, w, h };
}

export function drawButton(ctx, x, y, w, h, label, opts={}) {
  const col = opts.col || '#ff7a59';
  ctx.save();
  ctx.shadowColor = 'rgba(36,52,71,.35)'; ctx.shadowBlur = opts.hover ? 18 : 8; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, h/2, opts.disabled ? '#cbd5e1' : col, INK, 3);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (!opts.disabled) roundRect(ctx, x+4, y+4, w-8, h/2-4, h/4, 'rgba(255,255,255,.28)');
  text(ctx, label, x + w/2, y + h/2 + 1, opts.size || 21, opts.disabled ? '#64748b' : (opts.textCol || '#fff'));
  ctx.restore();
  return { x, y, w, h };
}

export function drawPanel(ctx, x, y, w, h, title=null) {
  ctx.save();
  ctx.shadowColor = 'rgba(36,52,71,.3)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 22, 'rgba(255,248,235,.97)', INK, 3.5);
  ctx.restore();
  if (title) {
    roundRect(ctx, x + w/2 - Math.max(150, title.length * 11), y - 24, Math.max(300, title.length * 22), 48, 24, '#0e7490', INK, 3);
    text(ctx, title, x + w/2, y + 1, 26, '#fff');
  }
}

/** HP / gold / deck / relics / potions bar across the top. Returns hitboxes. */
export function drawTopBar(ctx, run, mouse, hits) {
  roundRect(ctx, 10, 8, W - 20, 44, 22, 'rgba(255,248,235,.94)', 'rgba(36,52,71,.5)', 2.5);
  drawIcon(ctx, 'heart', 42, 30, 17);
  const hpW = 170;
  roundRect(ctx, 66, 19, hpW, 22, 11, '#e2e8f0', 'rgba(36,52,71,.4)', 2);
  const frac = Math.max(0, run.hp / run.maxhp);
  if (frac > 0) roundRect(ctx, 68, 21, (hpW - 4) * frac, 18, 9, frac > 0.35 ? '#f43f5e' : '#dc2626');
  text(ctx, `${run.hp} / ${run.maxhp}`, 66 + hpW/2, 31, 16, frac > 0.55 ? '#fff' : INK);
  drawIcon(ctx, 'coin', 272, 30, 16);
  text(ctx, String(run.gold), 296, 31, 19, INK, 'left');
  text(ctx, run.row >= 0 ? `ROOM ${Math.min(run.row + 1, 9)} / 9` : 'SUNROUTE', 356, 31, 16, '#0e7490', 'left');
  // relics
  let rx = 478;
  text(ctx, 'RELICS', rx, 31, 13, '#64748b', 'left');
  rx += 66;
  for (const id of run.relics) {
    const r = RELIC_BY_ID[id];
    const hov = mouse.x > rx - 17 && mouse.x < rx + 17 && mouse.y > 13 && mouse.y < 47;
    ctx.beginPath(); ctx.arc(rx, 30, hov ? 19 : 16, 0, Math.PI*2);
    ctx.fillStyle = hsl(r.hue, 85, 88); ctx.fill();
    ctx.strokeStyle = hsl(r.hue, 65, 42); ctx.lineWidth = 2.5; ctx.stroke();
    drawIcon(ctx, r.icon, rx, 30, 13, r.hue);
    if (hov) hits.tooltip = { title: r.name, body: r.text, x: rx, y: 58 };
    rx += 40;
  }
  // potions (clickable)
  let px = 966;
  text(ctx, 'POTIONS', px - 26, 31, 13, '#64748b', 'right');
  run.potions.forEach((id, i) => {
    const hov = mouse.x > px - 17 && mouse.x < px + 17 && mouse.y > 13 && mouse.y < 47;
    ctx.beginPath(); ctx.arc(px, 30, hov && id ? 19 : 16, 0, Math.PI*2);
    ctx.fillStyle = id ? hsl(POTION_BY_ID[id].hue, 85, 88) : 'rgba(148,163,184,.25)';
    ctx.fill();
    ctx.strokeStyle = id ? hsl(POTION_BY_ID[id].hue, 65, 42) : '#94a3b8';
    ctx.lineWidth = 2.5; ctx.stroke();
    if (id) {
      drawIcon(ctx, POTION_BY_ID[id].icon, px, 30, 13, POTION_BY_ID[id].hue);
      hits.push({ x: px-18, y: 12, w: 36, h: 36, action: 'potion', arg: i });
      if (hov) hits.tooltip = { title: POTION_BY_ID[id].name + '  (click to use)', body: POTION_BY_ID[id].text, x: px, y: 58 };
    }
    px += 40;
  });
  // deck + help buttons
  const deckHov = mouse.x > 1096 && mouse.x < 1196 && mouse.y > 14 && mouse.y < 46;
  roundRect(ctx, 1096, 15, 100, 30, 15, deckHov ? '#0e7490' : '#e0f2fe', INK, 2.5);
  drawIcon(ctx, 'letter', 1118, 30, 12, 210);
  text(ctx, `DECK ${run.deck.length}`, 1160, 31, 15, deckHov ? '#fff' : INK);
  hits.push({ x: 1096, y: 15, w: 100, h: 30, action: 'deck' });
  const helpHov = mouse.x > 1208 && mouse.x < 1240 && mouse.y > 14 && mouse.y < 46;
  ctx.beginPath(); ctx.arc(1224, 30, 16, 0, Math.PI*2);
  ctx.fillStyle = helpHov ? '#ff7a59' : '#ffe4d6'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '?', 1224, 31, 19, helpHov ? '#fff' : INK);
  hits.push({ x: 1208, y: 14, w: 32, h: 32, action: 'help' });
}

const NODE_ICON = { battle:['sword',355], elite:['skull',270], boss:['skull',0],
                    shop:['shop',160], rest:['rest',24], event:['question',280] };
export const NODE_LABEL = { battle:'Battle', elite:'ELITE', boss:'BOSS', shop:'Shop', rest:'Rest', event:'Event' };

/** The whole route as a ribbon — visible even mid-battle. */
export function drawRouteRibbon(ctx, run, t) {
  roundRect(ctx, 10, 58, W - 20, 46, 16, 'rgba(14,80,100,.82)', 'rgba(255,255,255,.35)', 2);
  text(ctx, 'SUNROUTE', 66, 81, 14, '#a5f3fc');
  const x0 = 140, x1 = 1216;
  const nodeXY = node => {
    const colCount = run.route[node.row].length;
    const yOff = colCount === 1 ? 0 : (node.col / (colCount - 1) - 0.5) * 19;
    return [x0 + (x1 - x0) * node.row / 8, 81 + yOff];
  };
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2.5;
  for (const row of run.route) for (const node of row) {
    const [ax, ay] = nodeXY(node);
    for (const nextId of node.next) {
      const target = run.route[node.row + 1].find(n => n.id === nextId);
      const [bx, by] = nodeXY(target);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
  }
  for (const row of run.route) for (const node of row) {
    const [nx, ny] = nodeXY(node);
    const current = run.atNode === node.id;
    const r = node.kind === 'boss' ? 16 : 11.5;
    if (current) {
      ctx.beginPath(); ctx.arc(nx, ny, r + 5 + Math.sin(t * 5) * 2, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,217,77,.55)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI*2);
    ctx.fillStyle = node.done ? '#57c46e' : current ? '#ffd94d' : '#fff8eb';
    ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    const [icon, hue] = NODE_ICON[node.kind];
    drawIcon(ctx, icon, nx, ny, node.kind === 'boss' ? 11 : 8.5, hue);
    if (node.done) text(ctx, '✓', nx + r - 2, ny - r + 2, 14, '#16a34a');
  }
  text(ctx, 'THE LONG GREY', 1216, 66, 11, '#fecdd3');
}

/** Intent bubble above a foe: what it will do next, big and readable. */
export function drawIntent(ctx, foe, x, y, t) {
  if (!foe.alive || !foe.intent) return;
  const label = intentText(foe);
  const kind = foe.intent.kind;
  const col = kind === 'attack' ? '#dc2626' : kind === 'block' ? '#2563eb'
            : kind === 'charge' ? '#d97706' : '#7c3aed';
  const icon = kind === 'attack' ? 'sword' : kind === 'block' ? 'shield'
             : kind === 'sap' ? 'drop' : kind === 'heal' ? 'heart'
             : kind === 'summon' ? 'cloud' : kind === 'charge' ? 'sun' : 'moon';
  const bob = Math.sin(t * 3 + x) * 3;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.shadowColor = 'rgba(36,52,71,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const w = Math.max(104, label.length * 12.5 + 52);
  roundRect(ctx, -w/2, -24, w, 48, 24, '#fff', col, 4);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  poly(ctx, [[-10, 22], [10, 22], [0, 38]], '#fff');
  drawIcon(ctx, icon, -w/2 + 27, 0, 17, kind === 'attack' ? 355 : 220);
  text(ctx, label, 16, 1, 21, col);
  ctx.restore();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

/** Status chips under a combatant: Block, Sun, Sap, Exposed, Drowsy, Thorns. */
export function drawStatusChips(ctx, chips, x, y) {
  const shown = chips.filter(c => c.v > 0);
  if (!shown.length) return;
  const wEach = 76;
  let cx = x - shown.length * wEach / 2 + wEach/2;
  for (const chip of shown) {
    roundRect(ctx, cx - 35, y - 14, 70, 28, 14, chip.bg, 'rgba(36,52,71,.45)', 2);
    drawIcon(ctx, chip.icon, cx - 20, y, 11, chip.hue);
    text(ctx, `${chip.label} ${chip.v}`, cx + 8, y + 1, 13.5, INK);
    cx += wEach;
  }
}

export function drawTooltip(ctx, tip) {
  if (!tip) return;
  ctx.font = `650 15px ${FONT}`;
  const w = Math.min(340, Math.max(200, ctx.measureText(tip.body).width + 36));
  const x = Math.max(12, Math.min(W - w - 12, tip.x - w/2));
  roundRect(ctx, x, tip.y, w, 74, 14, 'rgba(36,52,71,.96)', '#ffd94d', 2.5);
  text(ctx, tip.title, x + w/2, tip.y + 20, 16, '#ffd94d');
  wrapText(ctx, tip.body, x + w/2, tip.y + 44, w - 28, 14.5, '#fff', 18, 600);
}

export function drawPile(ctx, x, y, count, label, hue) {
  for (let i = 2; i >= 0; i--) {
    roundRect(ctx, x - 34 + i * 3, y - 48 - i * 3, 68, 96, 9,
      i === 0 ? hsl(hue, 80, 62) : hsl(hue, 60, 48), INK, 2.5);
  }
  drawIcon(ctx, 'sun', x + 6, y - 6, 22, 42);
  ctx.beginPath(); ctx.arc(x + 40, y - 52, 17, 0, Math.PI*2);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, String(count), x + 40, y - 51, 17);
  text(ctx, label, x, y + 62, 14, '#fff');
}
