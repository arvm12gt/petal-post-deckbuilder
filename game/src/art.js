// Petal Post — all art is drawn with canvas shapes at runtime: a bright sky-
// garden palette, big readable silhouettes, no image files, no network.
export const INK = '#243447';
export const CREAM = '#fff6e5';
const hsl = (h, s, l, a=1) => `hsla(${h},${s}%,${l}%,${a})`;

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot=0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function eye(ctx, x, y, r, happy=false) {
  if (happy) {
    ctx.strokeStyle = INK; ctx.lineWidth = r * 0.55; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y + r * 0.4, r, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  } else {
    circle(ctx, x, y, r, INK);
    circle(ctx, x + r * 0.35, y - r * 0.35, r * 0.38, '#fff');
  }
}
function cheek(ctx, x, y, r) { ellipse(ctx, x, y, r, r * 0.62, 'rgba(255,120,130,.55)'); }

/** Small pictogram icons used on cards, relics, potions, intents and rooms. */
export function drawIcon(ctx, name, x, y, s, hue=40) {
  ctx.save(); ctx.translate(x, y);
  const main = hsl(hue, 82, 52), dark = hsl(hue, 70, 36), light = hsl(hue, 95, 74);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (name) {
    case 'sun': {
      ctx.strokeStyle = main; ctx.lineWidth = s * 0.14;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52);
        ctx.lineTo(Math.cos(a) * s * 0.78, Math.sin(a) * s * 0.78);
        ctx.stroke();
      }
      circle(ctx, 0, 0, s * 0.44, hsl(45, 100, 58));
      circle(ctx, 0, 0, s * 0.44, null);
      eye(ctx, -s*0.15, -s*0.05, s*0.055); eye(ctx, s*0.15, -s*0.05, s*0.055);
      ctx.strokeStyle = INK; ctx.lineWidth = s * 0.07;
      ctx.beginPath(); ctx.arc(0, s*0.05, s*0.17, 0.2, Math.PI - 0.2); ctx.stroke();
      break; }
    case 'petal': case 'bloom': {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ellipse(ctx, Math.cos(a)*s*0.36, Math.sin(a)*s*0.36, s*0.34, s*0.2, i%2 ? light : main, a);
      }
      circle(ctx, 0, 0, s*0.24, hsl(48,100,60));
      break; }
    case 'wind': {
      ctx.strokeStyle = main; ctx.lineWidth = s * 0.16;
      for (const [dy, len] of [[-0.3,0.75],[0,0.95],[0.3,0.6]]) {
        ctx.beginPath();
        ctx.moveTo(-s*len/2, s*dy);
        ctx.quadraticCurveTo(s*len*0.2, s*dy - s*0.18, s*len/2, s*dy);
        ctx.stroke();
      }
      break; }
    case 'plane': {
      poly(ctx, [[-s*0.7,s*0.45],[s*0.75,-s*0.55],[s*0.05,s*0.65],[-s*0.08,s*0.12]], '#ffffff');
      poly(ctx, [[-s*0.08,s*0.12],[s*0.75,-s*0.55],[-s*0.7,s*0.45]], light);
      ctx.strokeStyle = dark; ctx.lineWidth = s*0.06;
      ctx.beginPath(); ctx.moveTo(-s*0.7,s*0.45); ctx.lineTo(s*0.75,-s*0.55); ctx.lineTo(s*0.05,s*0.65); ctx.stroke();
      break; }
    case 'letter': {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = dark; ctx.lineWidth = s*0.07;
      ctx.beginPath(); ctx.roundRect(-s*0.68, -s*0.45, s*1.36, s*0.9, s*0.1); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s*0.68,-s*0.42); ctx.lineTo(0,s*0.12); ctx.lineTo(s*0.68,-s*0.42); ctx.stroke();
      circle(ctx, 0, s*0.12, s*0.15, main);
      break; }
    case 'thorn': {
      ctx.strokeStyle = hsl(130,55,34); ctx.lineWidth = s*0.13;
      ctx.beginPath(); ctx.moveTo(0,s*0.75); ctx.quadraticCurveTo(s*0.15,0,0,-s*0.75); ctx.stroke();
      for (const [dx,dy] of [[-1,-0.35],[1,-0.05],[-1,0.28],[1,0.55]]) {
        poly(ctx, [[0,s*dy],[dx*s*0.5,s*(dy-0.22)],[dx*s*0.12,s*(dy+0.12)]], main);
      }
      break; }
    case 'kite': {
      poly(ctx, [[0,-s*0.75],[s*0.55,0],[0,s*0.75],[-s*0.55,0]], main);
      poly(ctx, [[0,-s*0.75],[s*0.55,0],[0,0]], light);
      ctx.strokeStyle = dark; ctx.lineWidth = s*0.06;
      ctx.beginPath(); ctx.moveTo(0,s*0.75); ctx.quadraticCurveTo(s*0.3,s*1.0,-s*0.1,s*1.15); ctx.stroke();
      break; }
    case 'stamp': {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = dark; ctx.lineWidth = s*0.06;
      ctx.setLineDash([s*0.12, s*0.09]);
      ctx.strokeRect(-s*0.55, -s*0.68, s*1.1, s*1.36);
      ctx.setLineDash([]);
      ctx.fillStyle = light; ctx.fillRect(-s*0.42, -s*0.55, s*0.84, s*1.1);
      drawIcon(ctx, 'sun', 0, -s*0.08, s*0.42, 42);
      break; }
    case 'bee': {
      ellipse(ctx, -s*0.28, -s*0.42, s*0.34, s*0.18, 'rgba(190,230,255,.9)', -0.6);
      ellipse(ctx, s*0.28, -s*0.42, s*0.34, s*0.18, 'rgba(190,230,255,.9)', 0.6);
      ellipse(ctx, 0, s*0.08, s*0.52, s*0.42, hsl(48,100,58));
      ctx.fillStyle = INK;
      ctx.fillRect(-s*0.3, -s*0.28, s*0.16, s*0.72);
      ctx.fillRect(s*0.05, -s*0.32, s*0.16, s*0.8);
      eye(ctx, s*0.36, -s*0.02, s*0.07);
      break; }
    case 'umbrella': {
      ctx.beginPath(); ctx.arc(0, s*0.12, s*0.72, Math.PI, 0);
      ctx.fillStyle = main; ctx.fill();
      ctx.beginPath(); ctx.arc(0, s*0.12, s*0.72, Math.PI, 0);
      ctx.strokeStyle = dark; ctx.lineWidth = s*0.07; ctx.stroke();
      for (const dx of [-0.72,-0.36,0,0.36,0.72]) circle(ctx, dx*s, s*0.12, s*0.09, light);
      ctx.strokeStyle = INK; ctx.lineWidth = s*0.1;
      ctx.beginPath(); ctx.moveTo(0,-s*0.6); ctx.lineTo(0,s*0.62);
      ctx.arc(s*0.16, s*0.62, s*0.16, Math.PI, 0, true); ctx.stroke();
      break; }
    case 'cloud': {
      ellipse(ctx, -s*0.32, s*0.16, s*0.42, s*0.3, light);
      ellipse(ctx, s*0.3, s*0.16, s*0.44, s*0.32, light);
      ellipse(ctx, 0, -s*0.12, s*0.48, s*0.4, hsl(hue,80,82));
      ctx.strokeStyle = main; ctx.lineWidth = s*0.11;
      for (const dx of [-0.4,0,0.4]) {
        ctx.beginPath(); ctx.moveTo(dx*s, s*0.5); ctx.lineTo((dx-0.12)*s, s*0.78); ctx.stroke();
      }
      break; }
    case 'drop': {
      ctx.beginPath();
      ctx.moveTo(0,-s*0.72);
      ctx.quadraticCurveTo(s*0.55,-s*0.05,s*0.42,s*0.35);
      ctx.quadraticCurveTo(s*0.3,s*0.72,0,s*0.72);
      ctx.quadraticCurveTo(-s*0.3,s*0.72,-s*0.42,s*0.35);
      ctx.quadraticCurveTo(-s*0.55,-s*0.05,0,-s*0.72);
      ctx.fillStyle = main; ctx.fill();
      ellipse(ctx, -s*0.16, s*0.28, s*0.11, s*0.2, 'rgba(255,255,255,.75)', 0.3);
      break; }
    case 'moon': {
      ctx.beginPath(); ctx.arc(0,0,s*0.62,0,Math.PI*2); ctx.fillStyle = hsl(48,95,66); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(s*0.34,-s*0.2,s*0.52,0,Math.PI*2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      break; }
    case 'parcel': {
      ctx.fillStyle = hsl(32,62,62); ctx.strokeStyle = dark; ctx.lineWidth = s*0.07;
      ctx.beginPath(); ctx.roundRect(-s*0.62,-s*0.5,s*1.24,s*1.0,s*0.08); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = hsl(355,75,55); ctx.lineWidth = s*0.14;
      ctx.beginPath(); ctx.moveTo(0,-s*0.5); ctx.lineTo(0,s*0.5);
      ctx.moveTo(-s*0.62,0); ctx.lineTo(s*0.62,0); ctx.stroke();
      break; }
    case 'rainbow': {
      const cols = [0,38,55,120,205,270];
      cols.forEach((h,i) => {
        ctx.beginPath(); ctx.arc(0,s*0.55,s*(0.78-i*0.11),Math.PI,0);
        ctx.strokeStyle = hsl(h,88,58); ctx.lineWidth = s*0.11; ctx.stroke();
      });
      ellipse(ctx,-s*0.72,s*0.55,s*0.3,s*0.2,'#fff');
      ellipse(ctx,s*0.72,s*0.55,s*0.3,s*0.2,'#fff');
      break; }
    case 'compass': {
      circle(ctx,0,0,s*0.66,'#fff');
      ctx.strokeStyle = dark; ctx.lineWidth = s*0.1;
      ctx.beginPath(); ctx.arc(0,0,s*0.66,0,Math.PI*2); ctx.stroke();
      poly(ctx,[[0,-s*0.52],[s*0.14,0],[0,s*0.52],[-s*0.14,0]], hsl(355,80,55));
      poly(ctx,[[0,s*0.52],[s*0.14,0],[-s*0.14,0]], hsl(210,70,55));
      circle(ctx,0,0,s*0.1,INK);
      break; }
    case 'scarf': {
      ctx.strokeStyle = main; ctx.lineWidth = s*0.34;
      ctx.beginPath(); ctx.arc(0,-s*0.12,s*0.42,Math.PI*0.05,Math.PI*0.95); ctx.stroke();
      ctx.fillStyle = main;
      ctx.beginPath(); ctx.roundRect(s*0.18,-s*0.05,s*0.3,s*0.8,s*0.12); ctx.fill();
      ctx.fillStyle = light; ctx.fillRect(s*0.18,s*0.55,s*0.3,s*0.14);
      break; }
    case 'bell': {
      ctx.beginPath();
      ctx.moveTo(-s*0.5,s*0.4); ctx.quadraticCurveTo(-s*0.5,-s*0.5,0,-s*0.55);
      ctx.quadraticCurveTo(s*0.5,-s*0.5,s*0.5,s*0.4); ctx.closePath();
      ctx.fillStyle = hsl(46,100,58); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(-s*0.58,s*0.38,s*1.16,s*0.16);
      circle(ctx,0,s*0.72,s*0.16,dark);
      break; }
    case 'boot': {
      poly(ctx,[[-s*0.3,-s*0.7],[s*0.28,-s*0.7],[s*0.28,s*0.25],[s*0.68,s*0.5],[s*0.68,s*0.72],[-s*0.3,s*0.72]], main);
      ctx.fillStyle = dark; ctx.fillRect(-s*0.3,s*0.55,s*0.98,s*0.17);
      ctx.fillStyle = light; ctx.fillRect(-s*0.3,-s*0.7,s*0.58,s*0.2);
      break; }
    case 'mirror': {
      ellipse(ctx,0,-s*0.12,s*0.48,s*0.6, hsl(200,90,86));
      ctx.strokeStyle = dark; ctx.lineWidth = s*0.11;
      ctx.beginPath(); ctx.ellipse(0,-s*0.12,s*0.48,s*0.6,0,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = s*0.1;
      ctx.beginPath(); ctx.moveTo(-s*0.22,s*0.2); ctx.lineTo(s*0.12,-s*0.42); ctx.stroke();
      ctx.fillStyle = dark; ctx.fillRect(-s*0.09,s*0.48,s*0.18,s*0.3);
      break; }
    case 'sword': {
      ctx.save(); ctx.rotate(-0.7);
      poly(ctx,[[-s*0.11,-s*0.75],[s*0.11,-s*0.75],[s*0.07,s*0.25],[-s*0.07,s*0.25]], hsl(210,25,82));
      ctx.fillStyle = hsl(42,90,50); ctx.fillRect(-s*0.36,s*0.25,s*0.72,s*0.14);
      ctx.fillStyle = INK; ctx.fillRect(-s*0.08,s*0.39,s*0.16,s*0.36);
      ctx.restore();
      break; }
    case 'shield': {
      ctx.beginPath();
      ctx.moveTo(0,-s*0.72); ctx.lineTo(s*0.55,-s*0.45); ctx.lineTo(s*0.55,s*0.05);
      ctx.quadraticCurveTo(s*0.55,s*0.55,0,s*0.78);
      ctx.quadraticCurveTo(-s*0.55,s*0.55,-s*0.55,s*0.05);
      ctx.lineTo(-s*0.55,-s*0.45); ctx.closePath();
      ctx.fillStyle = main; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = s*0.08; ctx.stroke();
      drawIcon(ctx,'sun',0,-s*0.02,s*0.4,42);
      break; }
    case 'heart': {
      ctx.beginPath();
      ctx.moveTo(0,s*0.68);
      ctx.bezierCurveTo(-s*0.95,s*0.05,-s*0.55,-s*0.72,0,-s*0.28);
      ctx.bezierCurveTo(s*0.55,-s*0.72,s*0.95,s*0.05,0,s*0.68);
      ctx.fillStyle = hsl(350,88,58); ctx.fill();
      ellipse(ctx,-s*0.3,-s*0.22,s*0.16,s*0.1,'rgba(255,255,255,.7)',-0.5);
      break; }
    case 'coin': {
      circle(ctx,0,0,s*0.62,hsl(46,100,56));
      ctx.strokeStyle = hsl(38,90,40); ctx.lineWidth = s*0.09;
      ctx.beginPath(); ctx.arc(0,0,s*0.62,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0,0,s*0.42,0,Math.PI*2); ctx.stroke();
      drawIcon(ctx,'sun',0,0,s*0.34,42);
      break; }
    case 'skull': {
      circle(ctx,0,-s*0.1,s*0.55,'#fff');
      ctx.fillStyle = '#fff'; ctx.fillRect(-s*0.3,s*0.2,s*0.6,s*0.42);
      circle(ctx,-s*0.22,-s*0.12,s*0.15,INK); circle(ctx,s*0.22,-s*0.12,s*0.15,INK);
      poly(ctx,[[0,s*0.08],[-s*0.09,s*0.3],[s*0.09,s*0.3]],INK);
      break; }
    case 'shop': {
      poly(ctx,[[-s*0.7,-s*0.25],[s*0.7,-s*0.25],[s*0.5,-s*0.72],[-s*0.5,-s*0.72]], main);
      for (let i=0;i<4;i++) circle(ctx,(-0.52+i*0.35)*s,-s*0.25,s*0.18, i%2? '#fff': light);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = dark; ctx.lineWidth = s*0.07;
      ctx.strokeRect(-s*0.52,-s*0.1,s*1.04,s*0.82); ctx.fillRect(-s*0.52,-s*0.1,s*1.04,s*0.82);
      ctx.fillStyle = dark; ctx.fillRect(-s*0.16,s*0.18,s*0.32,s*0.54);
      break; }
    case 'rest': {
      ctx.strokeStyle = hsl(28,60,36); ctx.lineWidth = s*0.16;
      ctx.beginPath(); ctx.moveTo(-s*0.55,s*0.62); ctx.lineTo(s*0.55,s*0.42);
      ctx.moveTo(-s*0.55,s*0.42); ctx.lineTo(s*0.55,s*0.62); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0,-s*0.75);
      ctx.quadraticCurveTo(s*0.55,-s*0.1,s*0.36,s*0.3);
      ctx.quadraticCurveTo(s*0.2,s*0.58,0,s*0.58);
      ctx.quadraticCurveTo(-s*0.2,s*0.58,-s*0.36,s*0.3);
      ctx.quadraticCurveTo(-s*0.55,-s*0.1,0,-s*0.75);
      ctx.fillStyle = hsl(24,95,55); ctx.fill();
      ellipse(ctx,0,s*0.22,s*0.18,s*0.28,hsl(48,100,62));
      break; }
    case 'question': {
      ctx.fillStyle = main; ctx.font = `900 ${s*1.5}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, s*0.05);
      break; }
    default: circle(ctx, 0, 0, s*0.5, main);
  }
  ctx.restore();
}

/** The sky-garden backdrop: sun, drifting islands, flower hills, the route. */
export function drawBackdrop(ctx, w, h, t=0, mood=0) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, mood ? '#8fb7e8' : '#7fd4f2');
  sky.addColorStop(0.45, mood ? '#c9d9ee' : '#c8f2e4');
  sky.addColorStop(1, '#fff3d6');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // sun with rays
  const sx = w * 0.86, sy = h * 0.16;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.02);
  ctx.fillStyle = 'rgba(255,205,70,.5)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    poly(ctx, [[0,-14],[150,-34],[168,0],[150,34],[0,14]], 'rgba(255,205,70,.35)');
  }
  ctx.restore();
  circle(ctx, sx, sy, 58, '#ffd94d');
  circle(ctx, sx, sy, 58, null);
  eye(ctx, sx-18, sy-8, 5); eye(ctx, sx+18, sy-8, 5);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(sx, sy+4, 22, 0.25, Math.PI-0.25); ctx.stroke();
  cheek(ctx, sx-34, sy+10, 10); cheek(ctx, sx+34, sy+10, 10);
  // clouds + floating islands (deterministic positions)
  const puffs = [[90,86,1],[330,60,0.7],[560,110,0.85],[760,64,0.6],[1120,150,0.75],[180,190,0.55],[980,90,0.5]];
  for (const [cx, cy, s] of puffs) {
    const dx = Math.sin(t * 0.11 + cx) * 9;
    ellipse(ctx, cx+dx, cy, 62*s, 26*s, 'rgba(255,255,255,.92)');
    ellipse(ctx, cx+dx-38*s, cy+8*s, 40*s, 20*s, 'rgba(255,255,255,.92)');
    ellipse(ctx, cx+dx+40*s, cy+8*s, 44*s, 21*s, 'rgba(255,255,255,.92)');
  }
  const isles = [[150,300,1],[1080,320,0.8],[640,240,0.55]];
  for (const [cx, cy, s] of isles) {
    const bob = Math.sin(t * 0.6 + cx) * 5;
    poly(ctx, [[cx-86*s,cy+bob],[cx+86*s,cy+bob],[cx+30*s,cy+58*s+bob],[cx-24*s,cy+72*s+bob]], '#b08968');
    ellipse(ctx, cx, cy+bob, 92*s, 24*s, '#5ec96e');
    ellipse(ctx, cx-30*s, cy-6*s+bob, 46*s, 16*s, '#7ede8a');
    // tiny tree + house
    ctx.fillStyle = '#8a5a3b'; ctx.fillRect(cx+34*s, cy-44*s+bob, 9*s, 40*s);
    circle(ctx, cx+38*s, cy-58*s+bob, 27*s, '#3fae5a');
    circle(ctx, cx+20*s, cy-46*s+bob, 18*s, '#57c46e');
    ctx.fillStyle = '#fff6e5'; ctx.fillRect(cx-52*s, cy-34*s+bob, 42*s, 32*s);
    poly(ctx, [[cx-58*s,cy-34*s+bob],[cx-4*s,cy-34*s+bob],[cx-31*s,cy-56*s+bob]], '#ff7a66');
  }
  // rolling flower hills
  const hill = (base, amp, col, phase) => {
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 32) {
      ctx.lineTo(x, base + Math.sin(x * 0.006 + phase) * amp + Math.sin(x * 0.017 + phase*2) * amp * 0.35);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  };
  hill(h*0.74, 26, '#8fe3a0', 1.2);
  hill(h*0.84, 22, '#57c46e', 4.0);
  // flower speckles on the near hill
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const cols = ['#ff8fab','#ffd94d','#ffffff','#c39bff','#ff7a66'];
  for (let i = 0; i < 130; i++) {
    const x = rnd() * w, y = h*0.84 + rnd() * h*0.15;
    circle(ctx, x, y, 2.6 + rnd()*2.4, cols[i % cols.length]);
  }
}

/** Pip, the sun courier: a cat in a post cap with a satchel of letters. */
export function drawCourier(ctx, x, y, s, t=0, mood='idle') {
  const bob = Math.sin(t * 2.2) * 4 * s;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ellipse(ctx, 0, 118, 74, 16, 'rgba(36,52,71,.22)');
  // tail
  ctx.strokeStyle = '#f59e4c'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-52, 84);
  ctx.quadraticCurveTo(-104, 70 + Math.sin(t*3)*8, -96, 6); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-97, 16); ctx.quadraticCurveTo(-98, 4, -94, -4); ctx.stroke();
  // legs + boots
  ctx.fillStyle = '#2e7f86';
  ctx.beginPath(); ctx.roundRect(-44, 66, 30, 46, 12); ctx.fill();
  ctx.beginPath(); ctx.roundRect(16, 66, 30, 46, 12); ctx.fill();
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.roundRect(-50, 104, 40, 17, 8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(12, 104, 40, 17, 8); ctx.fill();
  // coat body
  ctx.beginPath();
  ctx.moveTo(-58, 82); ctx.quadraticCurveTo(-64, -6, -34, -34);
  ctx.lineTo(38, -34); ctx.quadraticCurveTo(64, -4, 56, 82);
  ctx.quadraticCurveTo(0, 98, -58, 82); ctx.closePath();
  ctx.fillStyle = '#14b8a6'; ctx.fill();
  ctx.strokeStyle = 'rgba(36,52,71,.25)'; ctx.lineWidth = 3; ctx.stroke();
  // coat trim + buttons
  ctx.fillStyle = '#fff6e5';
  poly(ctx, [[-16,-34],[16,-34],[0,34]], '#fff6e5');
  for (const by of [-8, 14, 36]) circle(ctx, 0, by, 5, '#ffd94d');
  // satchel with letters
  ctx.save(); ctx.rotate(0.1);
  ctx.fillStyle = '#b08968';
  ctx.beginPath(); ctx.roundRect(-86, 22, 62, 52, 10); ctx.fill();
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.roundRect(-86, 22, 62, 22, 10); ctx.fill();
  ctx.restore();
  drawIcon(ctx, 'letter', -58, 8, 20, 210);
  drawIcon(ctx, 'letter', -38, -2, 16, 340);
  // arm holding a glowing letter
  ctx.strokeStyle = '#14b8a6'; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(48, -12); ctx.quadraticCurveTo(84, 8, 92, -30); ctx.stroke();
  circle(ctx, 94, -34, 14, '#ffb066');
  ctx.save(); ctx.translate(112, -52); ctx.rotate(-0.22 + Math.sin(t*2.2)*0.05);
  ctx.shadowColor = 'rgba(255,210,80,.95)'; ctx.shadowBlur = 26;
  drawIcon(ctx, 'letter', 0, 0, 34, 42);
  ctx.restore();
  // scarf
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath(); ctx.roundRect(-40, -48, 82, 24, 12); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-58, -34, 24, 52, 10); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(-58, 4, 24, 9);
  // head
  poly(ctx, [[-52,-92],[-38,-138],[-12,-104]], '#f59e4c');
  poly(ctx, [[52,-92],[38,-138],[12,-104]], '#f59e4c');
  poly(ctx, [[-44,-98],[-37,-124],[-20,-104]], '#ffc4cc');
  poly(ctx, [[44,-98],[37,-124],[20,-104]], '#ffc4cc');
  circle(ctx, 0, -78, 56, '#ffb066');
  ellipse(ctx, 0, -58, 34, 24, '#fff1dd');
  // stripes
  ctx.strokeStyle = '#e07f2e'; ctx.lineWidth = 6;
  for (const dx of [-22, 0, 22]) {
    ctx.beginPath(); ctx.moveTo(dx, -130); ctx.lineTo(dx, -114); ctx.stroke();
  }
  eye(ctx, -21, -82, 6.5, mood === 'happy');
  eye(ctx, 21, -82, 6.5, mood === 'happy');
  poly(ctx, [[-6,-66],[6,-66],[0,-58]], '#ff5d73');
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(-6, -56, 7, 0.1, Math.PI*0.85); ctx.stroke();
  ctx.beginPath(); ctx.arc(6, -56, 7, Math.PI*0.15, Math.PI-0.1); ctx.stroke();
  cheek(ctx, -38, -62, 11); cheek(ctx, 38, -62, 11);
  // post cap
  ctx.beginPath(); ctx.arc(0, -104, 52, Math.PI*1.02, Math.PI*1.98);
  ctx.quadraticCurveTo(0, -128, -52, -104); ctx.closePath();
  ctx.fillStyle = '#0e7490'; ctx.fill();
  ellipse(ctx, 0, -102, 62, 13, '#155e75');
  drawIcon(ctx, 'sun', 0, -122, 15, 42);
  ctx.restore();
}

/** A foe, by art key. s scales a roughly 150px-tall creature. */
export function drawFoe(ctx, art, hue, x, y, s, t=0, flash=0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(ctx, 0, 82, 62, 13, 'rgba(36,52,71,.22)');
  const bob = Math.sin(t * 2.6 + x * 0.01) * 5;
  ctx.translate(0, bob);
  const body = hsl(hue, 62, 62), dark = hsl(hue, 58, 40), light = hsl(hue, 85, 80);
  if (art === 'imp') {
    poly(ctx, [[-34,-58],[-58,-96],[-12,-72]], dark);
    poly(ctx, [[34,-58],[58,-96],[12,-72]], dark);
    ellipse(ctx, 0, 6, 54, 66, body);
    ellipse(ctx, 0, 30, 34, 40, light);
    ctx.strokeStyle = dark; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-48,-6); ctx.quadraticCurveTo(-78,10,-72,38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48,-6); ctx.quadraticCurveTo(78,-16,84,-44); ctx.stroke();
    drawIcon(ctx, 'umbrella', 88, -62, 30, hue);
    eye(ctx, -19, -26, 7); eye(ctx, 19, -26, 7);
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -2, 15, Math.PI*1.15, Math.PI*1.85); ctx.stroke();
    poly(ctx, [[-12,2],[-5,2],[-8,13]], '#fff');
    poly(ctx, [[5,2],[12,2],[8,13]], '#fff');
    cheek(ctx, -34, -8, 10); cheek(ctx, 34, -8, 10);
    drawIcon(ctx, 'drop', -30, -78, 15, 210);
    drawIcon(ctx, 'drop', 26, -88, 12, 210);
  } else if (art === 'sprout') {
    ctx.strokeStyle = hsl(120,45,36); ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 74); ctx.quadraticCurveTo(6, 10, 0, -34); ctx.stroke();
    ellipse(ctx, -34, 30, 34, 15, hsl(120,55,48), -0.6);
    ellipse(ctx, 36, 6, 34, 15, hsl(120,55,48), 0.6);
    circle(ctx, 0, -52, 40, hsl(hue,60,58));
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      ellipse(ctx, Math.cos(a)*42, -52 + Math.sin(a)*42, 20, 12, i%2 ? light : hsl(hue,75,66), a);
    }
    circle(ctx, 0, -52, 30, hsl(48,90,66));
    eye(ctx, -11, -58, 5.5); eye(ctx, 11, -58, 5.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(0, -42, 10, Math.PI*1.1, Math.PI*1.9); ctx.stroke();
    poly(ctx, [[-30,74],[30,74],[20,44],[-20,44]], hsl(24,62,52));
  } else if (art === 'bat') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir*18, -16);
      ctx.quadraticCurveTo(dir*88, -64, dir*104, -6);
      ctx.quadraticCurveTo(dir*78, 4, dir*70, 30);
      ctx.quadraticCurveTo(dir*44, 10, dir*30, 34);
      ctx.closePath(); ctx.fillStyle = dark; ctx.fill();
    }
    ellipse(ctx, 0, 4, 40, 48, body);
    ellipse(ctx, 0, 22, 24, 30, light);
    poly(ctx, [[-30,-34],[-22,-72],[-4,-44]], body);
    poly(ctx, [[30,-34],[22,-72],[4,-44]], body);
    eye(ctx, -14, -16, 6.5); eye(ctx, 14, -16, 6.5);
    poly(ctx, [[-10,2],[-3,2],[-6,15]], '#fff');
    poly(ctx, [[3,2],[10,2],[6,15]], '#fff');
    cheek(ctx, -26, 0, 9); cheek(ctx, 26, 0, 9);
  } else if (art === 'hermit') {
    circle(ctx, -6, -12, 62, hsl(hue,70,72));
    ctx.strokeStyle = dark; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(-6,-12,44,0.4,5.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(-6,-12,26,0.4,5.4); ctx.stroke();
    for (const [dx,dy] of [[-44,-52],[6,-70],[44,-40]]) drawIcon(ctx,'drop',dx,dy,15,200);
    ellipse(ctx, 44, 34, 34, 28, hsl(18,85,66));
    ctx.strokeStyle = hsl(18,80,52); ctx.lineWidth = 9; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(34,10); ctx.lineTo(28,-24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(54,10); ctx.lineTo(58,-24); ctx.stroke();
    eye(ctx, 28, -30, 7); eye(ctx, 58, -30, 7);
    circle(ctx, 82, 22, 20, hsl(18,85,60));
    poly(ctx, [[82,22],[106,8],[100,34]], hsl(18,85,52));
    for (const dx of [16, 40, 62]) {
      ctx.strokeStyle = hsl(18,80,52); ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(dx, 56); ctx.lineTo(dx-8, 80); ctx.stroke();
    }
  } else if (art === 'golem') {
    ctx.fillStyle = hsl(28,42,46);
    ctx.beginPath(); ctx.roundRect(-58,-38,116,112,26); ctx.fill();
    ctx.fillStyle = hsl(28,48,56);
    ctx.beginPath(); ctx.roundRect(-46,-96,92,72,22); ctx.fill();
    ctx.fillStyle = hsl(120,50,44);
    ellipse(ctx,-30,-92,30,15,hsl(120,50,44));
    ellipse(ctx,26,-98,24,12,hsl(120,55,50));
    drawIcon(ctx,'bloom',-34,-104,16,340);
    ctx.strokeStyle = hsl(28,42,40); ctx.lineWidth = 24; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-56,-14); ctx.quadraticCurveTo(-88,22,-80,58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56,-14); ctx.quadraticCurveTo(88,22,80,58); ctx.stroke();
    circle(ctx,-80,64,19,hsl(28,42,42)); circle(ctx,80,64,19,hsl(28,42,42));
    eye(ctx,-18,-66,6.5); eye(ctx,18,-66,6.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-14,-42); ctx.lineTo(14,-42); ctx.stroke();
    cheek(ctx,-34,-48,10); cheek(ctx,34,-48,10);
    drawIcon(ctx,'letter',0,16,26,42);
  } else if (art === 'cat') {
    poly(ctx,[[-44,-52],[-34,-96],[-8,-64]], body);
    poly(ctx,[[44,-52],[34,-96],[8,-64]], body);
    ellipse(ctx,0,18,52,58,body);
    circle(ctx,0,-40,48,body);
    ellipse(ctx,0,-24,28,19,light);
    for (const [dx,dy,s2] of [[-52,26,26],[54,2,30],[0,-96,24]]) {
      ellipse(ctx,dx,dy,s2,s2*0.55,'rgba(255,255,255,.75)');
    }
    eye(ctx,-17,-46,6.5); eye(ctx,17,-46,6.5);
    poly(ctx,[[-5,-32],[5,-32],[0,-25]],'#ff8fab');
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    for (const dir of [-1,1]) for (const dy of [-30,-22]) {
      ctx.beginPath(); ctx.moveTo(dir*26,dy); ctx.lineTo(dir*56,dy-4); ctx.stroke();
    }
    ctx.strokeStyle = body; ctx.lineWidth = 15; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(48,58); ctx.quadraticCurveTo(92,48,88,-4); ctx.stroke();
  } else if (art === 'boar') {
    ellipse(ctx,0,8,72,56,body);
    circle(ctx,-58,-8,38,body);
    ellipse(ctx,-88,2,20,16,hsl(340,70,74));
    circle(ctx,-94,-2,4,INK); circle(ctx,-82,-2,4,INK);
    eye(ctx,-52,-24,6.5);
    poly(ctx,[[-70,16],[-56,20],[-66,-8]],'#fff');
    poly(ctx,[[-38,-40],[-30,-70],[-14,-42]],dark);
    for (let i=0;i<6;i++) {
      const bx = -34 + i*20;
      poly(ctx,[[bx,-38],[bx+10,-78-Math.sin(i)*8],[bx+18,-36]], hsl(120,50,40));
    }
    drawIcon(ctx,'bloom',30,-52,15,340);
    ctx.fillStyle = dark;
    for (const dx of [-44,-14,26,52]) { ctx.beginPath(); ctx.roundRect(dx,52,15,30,6); ctx.fill(); }
    ctx.strokeStyle = dark; ctx.lineWidth = 8; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(70,-6); ctx.quadraticCurveTo(94,-20,88,-44); ctx.stroke();
  } else if (art === 'shepherd' || art === 'postmaster' || art === 'grey') {
    const big = art === 'grey';
    const cloudCol = big ? hsl(228,26,52) : hsl(hue,55,72);
    const cloudDark = big ? hsl(228,28,38) : hsl(hue,50,54);
    ellipse(ctx,-42,6,48,38,cloudCol);
    ellipse(ctx,42,6,50,40,cloudCol);
    ellipse(ctx,0,-28,58,48,cloudCol);
    ellipse(ctx,0,26,62,34,cloudDark);
    eye(ctx,-20,-34,7.5); eye(ctx,20,-34,7.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineCap='round';
    if (big) { ctx.beginPath(); ctx.arc(0,2,17,Math.PI*1.12,Math.PI*1.88); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(0,-16,13,0.2,Math.PI-0.2); ctx.stroke(); }
    cheek(ctx,-38,-16,11); cheek(ctx,38,-16,11);
    if (art === 'shepherd') {
      ctx.strokeStyle = hsl(28,60,36); ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(74,64); ctx.lineTo(84,-66);
      ctx.arc(66,-66,18,0,Math.PI*1.4); ctx.stroke();
      drawIcon(ctx,'bell',58,-44,17,46);
      drawIcon(ctx,'cloud',-78,44,26,225);
      drawIcon(ctx,'cloud',80,52,22,225);
    } else if (art === 'postmaster') {
      ctx.beginPath(); ctx.arc(0,-62,46,Math.PI*1.02,Math.PI*1.98);
      ctx.quadraticCurveTo(0,-84,-46,-62); ctx.closePath();
      ctx.fillStyle = hsl(210,65,42); ctx.fill();
      ellipse(ctx,0,-60,56,11,hsl(210,65,34));
      drawIcon(ctx,'stamp',0,-80,15,200);
      drawIcon(ctx,'letter',-82,30,28,210);
      drawIcon(ctx,'letter',84,40,24,340);
      for (const [dx,dy] of [[-56,66],[0,76],[56,66]]) drawIcon(ctx,'drop',dx,dy,14,200);
    } else {
      drawIcon(ctx,'umbrella',86,-52,40,228);
      for (const [dx,dy] of [[-62,70],[-24,82],[18,78],[58,68]]) drawIcon(ctx,'drop',dx,dy,16,215);
      ctx.strokeStyle = hsl(48,100,58); ctx.lineWidth = 7; ctx.lineJoin='round';
      ctx.beginPath(); ctx.moveTo(-8,44); ctx.lineTo(8,66); ctx.lineTo(-4,66); ctx.lineTo(12,92); ctx.stroke();
    }
  }
  if (flash > 0) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255,70,60,${Math.min(0.55, flash)})`;
    ctx.fillRect(-130, -150, 260, 260);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}
