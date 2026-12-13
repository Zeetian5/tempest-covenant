// All drawing for Tempest Covenant: the sky-arena duel field with monster
// zones, back rows, Life Point plates and phase pills; large readable
// cards with level stars, attribute orbs and code-drawn covenant beasts;
// the branching island map; reward drafts, market, shrine and omens.
// Every interactive element registers a hit region as it is drawn.

import { ATTRIBUTES, cardText } from './cards.js';
import { PHASES, effectiveAtk } from './duel.js';
import { NODE_KINDS, RELICS } from './run.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const INK = '#12263f';
const PAPER = '#fdf6e3';
const GOLD = '#f2b63c';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function plate(ctx, x, y, w, h, fill, stroke = GOLD, r = 12) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size, color = PAPER, align = 'left', weight = 'bold', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function wrapText(ctx, str, x, y, maxW, size, color, lineH, align = 'left') {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, yy, size, color, align, 'normal');
      line = word; yy += lineH;
    } else line = trial;
  }
  if (line) text(ctx, line, x, yy, size, color, align, 'normal');
  return yy;
}

// ---------- creature art (original silhouettes drawn in code) ----------
export function drawCreature(ctx, cx, cy, s, kind, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const dark = 'rgba(10,25,45,0.55)';
  const body = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  const wing = (dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.1, -s * 0.1);
    ctx.quadraticCurveTo(dir * s * 0.85, -s * 0.75, dir * s * 0.95, -s * 0.05);
    ctx.quadraticCurveTo(dir * s * 0.5, s * 0.05, dir * s * 0.15, s * 0.25);
    ctx.closePath(); ctx.fill();
  };
  const eye = (x, y) => { ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(x, y, s * 0.055, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = color; };
  switch (kind) {
    case 'dragon': case 'griffin': case 'sovereign': {
      wing(-1); wing(1); body(0, s * 0.15, s * 0.34, s * 0.42);
      body(0, -s * 0.38, s * 0.2, s * 0.22);
      ctx.beginPath(); ctx.moveTo(-s * 0.16, -s * 0.52); ctx.lineTo(-s * 0.3, -s * 0.85); ctx.lineTo(-s * 0.02, -s * 0.6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.52); ctx.lineTo(s * 0.3, -s * 0.85); ctx.lineTo(s * 0.02, -s * 0.6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.quadraticCurveTo(s * 0.5, s * 0.75, s * 0.75, s * 0.45); ctx.lineTo(s * 0.45, s * 0.62); ctx.quadraticCurveTo(s * 0.2, s * 0.72, 0, s * 0.62); ctx.closePath(); ctx.fill();
      eye(-s * 0.08, -s * 0.42); eye(s * 0.08, -s * 0.42);
      break;
    }
    case 'serpent': case 'leviathan': case 'whale': case 'fish': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.25);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.55, s * 0.35, -s * 0.3);
      ctx.quadraticCurveTo(s * 0.9, -s * 0.1, s * 0.8, s * 0.3);
      ctx.quadraticCurveTo(s * 0.2, s * 0.6, -s * 0.4, s * 0.5);
      ctx.quadraticCurveTo(-s * 0.8, s * 0.45, -s * 0.85, s * 0.25);
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(-s * 0.8, s * 0.25); ctx.lineTo(-s * 1.0, -s * 0.15); ctx.lineTo(-s * 0.62, s * 0.05); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.lineTo(s * 0.18, -s * 0.78); ctx.lineTo(s * 0.34, -s * 0.34); ctx.closePath(); ctx.fill();
      eye(s * 0.55, -s * 0.12);
      ctx.strokeStyle = dark; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(s * 0.62, s * 0.12, s * 0.16, 0.2, 1.6); ctx.stroke();
      break;
    }
    case 'golem': case 'titan': {
      rr(ctx, -s * 0.42, -s * 0.15, s * 0.84, s * 0.75, s * 0.12); ctx.fill();
      rr(ctx, -s * 0.26, -s * 0.62, s * 0.52, s * 0.5, s * 0.1); ctx.fill();
      rr(ctx, -s * 0.78, -s * 0.05, s * 0.3, s * 0.62, s * 0.12); ctx.fill();
      rr(ctx, s * 0.48, -s * 0.05, s * 0.3, s * 0.62, s * 0.12); ctx.fill();
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, s * 0.18, s * 0.14, 0, Math.PI * 2); ctx.fill();
      eye(-s * 0.12, -s * 0.38); eye(s * 0.12, -s * 0.38);
      break;
    }
    case 'knight': case 'rider': {
      body(0, s * 0.28, s * 0.3, s * 0.45);
      body(0, -s * 0.38, s * 0.2, s * 0.24);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.62); ctx.quadraticCurveTo(s * 0.4, -s * 0.85, s * 0.55, -s * 0.5); ctx.quadraticCurveTo(s * 0.25, -s * 0.55, 0, -s * 0.45); ctx.closePath(); ctx.fill();
      ctx.lineWidth = s * 0.09; ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.35); ctx.lineTo(s * 0.85, -s * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.85, -s * 0.55); ctx.lineTo(s * 0.62, -s * 0.52); ctx.lineTo(s * 0.8, -s * 0.3); ctx.closePath(); ctx.fill();
      eye(0, -s * 0.4);
      break;
    }
    case 'bird': case 'moth': case 'sprite': {
      wing(-1); wing(1); body(0, s * 0.1, s * 0.24, s * 0.38);
      body(0, -s * 0.36, s * 0.17, s * 0.18);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.36); ctx.lineTo(s * 0.42, -s * 0.28); ctx.lineTo(s * 0.14, -s * 0.2); ctx.closePath(); ctx.fill();
      eye(s * 0.05, -s * 0.4);
      break;
    }
    case 'turtle': {
      ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.62, Math.PI, 0); ctx.closePath(); ctx.fill();
      body(s * 0.68, s * 0.05, s * 0.18, s * 0.16);
      ctx.strokeStyle = dark; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.4, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.62, s * 0.25); ctx.lineTo(s * 0.62, s * 0.25); ctx.stroke();
      eye(s * 0.72, 0);
      break;
    }
    case 'rune': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.85); ctx.lineTo(s * 0.55, 0); ctx.lineTo(0, s * 0.85); ctx.lineTo(-s * 0.55, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = s * 0.07;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.68, Math.sin(a) * s * 0.68);
        ctx.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92);
        ctx.stroke();
      }
      break;
    }
    case 'snare': {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.62, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.62, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.08 + i * 0.14);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.62, s * 0.25 + Math.sin(a) * s * 0.62);
        ctx.lineTo(Math.cos(a) * s * 0.4, s * 0.25 + Math.sin(a) * s * 0.4);
        ctx.stroke();
        const b = Math.PI * (0.08 + i * 0.14);
        ctx.beginPath();
        ctx.moveTo(Math.cos(b) * s * 0.62, s * 0.25 + Math.sin(b) * s * 0.62);
        ctx.lineTo(Math.cos(b) * s * 0.4, s * 0.25 + Math.sin(b) * s * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.13, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'stag': case 'ram': case 'mare': case 'panther': case 'fox': case 'bear': default: {
      body(-s * 0.08, s * 0.12, s * 0.55, s * 0.34);
      body(s * 0.52, -s * 0.28, s * 0.24, s * 0.26);
      ctx.lineWidth = s * 0.13;
      for (const lx of [-0.42, -0.18, 0.22, 0.42]) {
        ctx.beginPath(); ctx.moveTo(s * lx, s * 0.38); ctx.lineTo(s * lx, s * 0.78); ctx.stroke();
      }
      ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(-s * 0.6, s * 0.02); ctx.quadraticCurveTo(-s * 0.95, -s * 0.3, -s * 0.82, -s * 0.62); ctx.stroke();
      if (kind === 'stag' || kind === 'ram') {
        ctx.lineWidth = s * 0.07;
        for (const d of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(s * 0.52 + d * s * 0.1, -s * 0.48);
          ctx.quadraticCurveTo(s * 0.52 + d * s * 0.42, -s * 0.85, s * 0.52 + d * s * 0.2, -s * 1.0); ctx.stroke();
        }
      } else {
        ctx.beginPath(); ctx.moveTo(s * 0.38, -s * 0.48); ctx.lineTo(s * 0.44, -s * 0.78); ctx.lineTo(s * 0.58, -s * 0.52); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.58, -s * 0.5); ctx.lineTo(s * 0.72, -s * 0.76); ctx.lineTo(s * 0.78, -s * 0.44); ctx.closePath(); ctx.fill();
      }
      eye(s * 0.58, -s * 0.32);
      break;
    }
  }
  ctx.restore();
}

// ---------- cards ----------
const FRAME = { monster: ['#e8a34c', '#b96a1e'], spell: ['#2fae8f', '#177a63'], trap: ['#c04a8a', '#8a2a5e'] };
const RARITY = { common: '#cfd8e3', uncommon: '#57c8f2', rare: GOLD };

export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const [light, deep] = FRAME[card.type];
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  if (opts.glow) { ctx.shadowColor = GOLD; ctx.shadowBlur = 22; }
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, light); grad.addColorStop(1, deep);
  rr(ctx, x, y, w, h, w * 0.07);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.selected ? '#fff' : '#5a3a10';
  ctx.lineWidth = opts.selected ? 4 : 2; ctx.stroke();
  rr(ctx, x + w * 0.045, y + h * 0.035, w * 0.91, h * 0.93, w * 0.05);
  ctx.strokeStyle = 'rgba(255,244,200,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();

  if (opts.faceDown) {
    rr(ctx, x + w * 0.12, y + h * 0.1, w * 0.76, h * 0.8, w * 0.06);
    ctx.fillStyle = '#1d3a6e'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, w * 0.24, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
      const px = Math.cos(a) * w * 0.24, py = Math.sin(a) * w * 0.24;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  // Name plate + attribute orb + cost
  const nameSize = Math.max(10, w * 0.105);
  plate(ctx, x + w * 0.15, y + h * 0.04, w * 0.79, h * 0.105, 'rgba(253,246,227,0.95)', 'rgba(90,58,16,0.6)', 6);
  let fitSize = nameSize;
  ctx.font = `bold ${fitSize}px Georgia, serif`;
  while (ctx.measureText(card.name).width > w * 0.6 && fitSize > 8) { fitSize -= 0.5; ctx.font = `bold ${fitSize}px Georgia, serif`; }
  text(ctx, card.name, x + w * 0.185, y + h * 0.093, fitSize, INK);
  ctx.beginPath(); ctx.arc(x + w * 0.885, y + h * 0.093, w * 0.062, 0, Math.PI * 2);
  ctx.fillStyle = ATTRIBUTES[card.attr] || GOLD; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, card.attr[0], x + w * 0.885, y + h * 0.095, w * 0.075, '#fff', 'center');

  // Level stars or type line
  if (card.type === 'monster') {
    const starR = w * 0.042;
    for (let i = 0; i < card.level; i++) {
      const sx = x + w * 0.92 - i * starR * 2.25, sy = y + h * 0.185;
      ctx.beginPath(); ctx.arc(sx, sy, starR, 0, Math.PI * 2);
      ctx.fillStyle = '#e83c3c'; ctx.fill();
      text(ctx, '★', sx, sy + 0.5, starR * 1.5, GOLD, 'center');
    }
    text(ctx, card.attr, x + w * 0.09, y + h * 0.185, w * 0.08, '#fff8e6');
  } else {
    text(ctx, card.type === 'spell' ? '✦ RITE SPELL' : '✧ SNARE TRAP', x + w * 0.09, y + h * 0.185, w * 0.085, '#fff8e6');
  }
  // Aether cost orb, top-left corner
  ctx.beginPath(); ctx.arc(x + w * 0.075, y + h * 0.055, w * 0.075, 0, Math.PI * 2);
  ctx.fillStyle = '#19c8e8'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.cost), x + w * 0.075, y + h * 0.057, w * 0.1, '#08324a', 'center');

  // Art window
  const ax = x + w * 0.08, ay = y + h * 0.23, aw = w * 0.84, ah = h * 0.4;
  const sky = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  const tint = ATTRIBUTES[card.attr] || GOLD;
  sky.addColorStop(0, '#bfe9ff'); sky.addColorStop(0.55, tint); sky.addColorStop(1, '#173a5e');
  rr(ctx, ax, ay, aw, ah, 6); ctx.fillStyle = sky; ctx.fill();
  ctx.save(); rr(ctx, ax, ay, aw, ah, 6); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, cr] of [[0.2, 0.25, 0.16], [0.75, 0.18, 0.13], [0.55, 0.8, 0.2]]) {
    ctx.beginPath(); ctx.ellipse(ax + aw * cx, ay + ah * cy, aw * cr, ah * cr * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,180,0.9)';
  ctx.beginPath(); ctx.arc(ax + aw * 0.82, ay + ah * 0.2, aw * 0.09, 0, Math.PI * 2); ctx.fill();
  drawCreature(ctx, ax + aw / 2, ay + ah * 0.56, Math.min(aw, ah) * 0.42, card.kind, 'rgba(16,34,58,0.94)');
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 6); ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 2; ctx.stroke();

  // Text box
  const tx = x + w * 0.08, ty = y + h * 0.655, tw = w * 0.84, th = h * 0.215;
  plate(ctx, tx, ty, tw, th, 'rgba(253,246,227,0.96)', 'rgba(90,58,16,0.55)', 6);
  wrapText(ctx, cardText(card), tx + w * 0.045, ty + h * 0.045, tw - w * 0.09, Math.max(9, w * 0.082), INK, h * 0.062);

  // ATK / DEF plate or rarity
  if (card.type === 'monster') {
    const atk = opts.atkNow ?? card.atkNow ?? card.atk;
    plate(ctx, x + w * 0.08, y + h * 0.885, w * 0.84, h * 0.085, 'rgba(18,38,63,0.92)', GOLD, 6);
    text(ctx, `ATK ${atk}`, x + w * 0.12, y + h * 0.928, w * 0.088, '#ffd76e');
    text(ctx, `DEF ${card.def}`, x + w * 0.88, y + h * 0.928, w * 0.088, '#a8dcff', 'right');
  } else {
    text(ctx, card.rarity.toUpperCase(), x + w / 2, y + h * 0.925, w * 0.09, RARITY[card.rarity], 'center');
  }
  if (opts.dim) { rr(ctx, x, y, w, h, w * 0.07); ctx.fillStyle = 'rgba(10,20,40,0.45)'; ctx.fill(); }
  ctx.restore();
}

// ---------- backdrop ----------
function drawSky(ctx, time, hueShift = 0) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#7ec8f2'); grad.addColorStop(0.45, '#cdeffd');
  grad.addColorStop(0.75, '#fdf3d8'); grad.addColorStop(1, '#f7d9a8');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,244,190,0.95)';
  ctx.beginPath(); ctx.arc(1150, 92, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const clouds = [[140, 90, 90], [420, 60, 70], [760, 110, 100], [1020, 70, 64], [240, 700, 110], [980, 720, 120], [620, 750, 90]];
  for (const [cx, cy, r] of clouds) {
    const drift = Math.sin(time * 0.00012 + cx) * 14;
    for (const [ox, oy, orr] of [[0, 0, 1], [-0.7, 0.15, 0.7], [0.7, 0.12, 0.75]]) {
      ctx.beginPath(); ctx.ellipse(cx + drift + ox * r, cy + oy * r, r * orr, r * 0.36 * orr, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Floating islands at the edges
  for (const [ix, iy, iw] of [[70, 430, 130], [1210, 400, 140], [90, 640, 100], [1190, 620, 110]]) {
    ctx.fillStyle = '#5e8f5a';
    ctx.beginPath(); ctx.ellipse(ix, iy, iw / 2, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath(); ctx.moveTo(ix - iw / 2 + 8, iy + 6); ctx.lineTo(ix + iw / 2 - 8, iy + 6); ctx.lineTo(ix, iy + 62); ctx.closePath(); ctx.fill();
  }
}

function button(ctx, game, x, y, w, h, label, action, opts = {}) {
  plate(ctx, x, y, w, h, opts.fill || '#173a5e', opts.stroke || GOLD, 12);
  text(ctx, label, x + w / 2, y + h / 2, opts.size || 19, opts.color || PAPER, 'center');
  if (!opts.disabled) game.hits.push({ x, y, w, h, action, data: opts.data });
  else { rr(ctx, x, y, w, h, 12); ctx.fillStyle = 'rgba(20,30,50,0.45)'; ctx.fill(); }
}

function lpPlate(ctx, x, y, name, sub, lp, hue, alignRight = false) {
  plate(ctx, x, y, 330, 58, 'rgba(18,38,63,0.92)', hue, 14);
  ctx.beginPath(); ctx.arc(x + 32, y + 29, 21, 0, Math.PI * 2);
  ctx.fillStyle = hue; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, name[0], x + 32, y + 30, 24, '#fff', 'center');
  text(ctx, name, x + 62, y + 20, 19, PAPER);
  text(ctx, sub, x + 62, y + 42, 13, '#bcd8f2', 'left', 'normal');
  text(ctx, String(lp), x + 316, y + 30, 32, lp <= 2000 ? '#ff8a7a' : '#ffd76e', 'right');
  text(ctx, 'LP', x + 316, y + 50, 11, '#bcd8f2', 'right');
}

// ---------- duel screen ----------
const ZONE_W = 112, ZONE_H = 150;
function zoneX(i) { return 640 + (i - 2) * (ZONE_W + 26) - ZONE_W / 2; }

function drawZoneRow(ctx, game, side, y, isFoe) {
  const duel = game.duel;
  for (let i = 0; i < 5; i++) {
    const x = zoneX(i);
    rr(ctx, x - 5, y - 5, ZONE_W + 10, ZONE_H + 10, 14);
    ctx.fillStyle = isFoe ? 'rgba(190,60,80,0.16)' : 'rgba(30,130,190,0.16)'; ctx.fill();
    ctx.strokeStyle = isFoe ? 'rgba(220,90,110,0.8)' : 'rgba(60,170,230,0.85)';
    ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
    const beast = side.monsters[i];
    if (beast) {
      const selected = game.selectedAttacker === beast.uid;
      drawCard(ctx, x, y, ZONE_W, ZONE_H, beast, {
        atkNow: effectiveAtk(duel, side, beast),
        selected, glow: selected,
        dim: !isFoe && beast.attacked && duel.phase === 'Battle',
      });
      game.hits.push({ x, y, w: ZONE_W, h: ZONE_H, action: isFoe ? 'targetBeast' : 'ownBeast', data: beast.uid });
    } else {
      text(ctx, '◇', x + ZONE_W / 2, y + ZONE_H / 2, 30, 'rgba(18,38,63,0.35)', 'center');
    }
  }
}

function drawBackRow(ctx, game, side, y, isFoe) {
  for (let i = 0; i < 5; i++) {
    const x = zoneX(i) + ZONE_W / 2 - 26;
    rr(ctx, x, y, 52, 38, 8);
    ctx.fillStyle = 'rgba(18,38,63,0.25)'; ctx.fill();
    ctx.strokeStyle = 'rgba(18,38,63,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    const card = side.backRow[i];
    if (card) drawCard(ctx, x + 11, y - 4, 30, 46, card, { faceDown: card.faceDown });
  }
  plate(ctx, zoneX(0) - 104, y + 4, 92, 30, 'rgba(18,38,63,0.85)', 'rgba(242,182,60,0.6)', 8); text(ctx, isFoe ? 'set cards' : 'your snares', zoneX(0) - 58, y + 20, 13, PAPER, 'center', 'normal');
}

function drawPile(ctx, x, y, label, count, color) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x + i * 3, y - i * 3, 62, 88, 8);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x + 31, y + 40, 17, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '✦', x + 31, y + 41, 20, GOLD, 'center');
  plate(ctx, x - 6, y + 92, 80, 24, 'rgba(18,38,63,0.9)', GOLD, 8);
  text(ctx, `${label} ${count}`, x + 34, y + 104, 14, PAPER, 'center');
}

export function drawDuel(ctx, game, time) {
  const duel = game.duel;
  drawSky(ctx, time);
  // Arena floor
  ctx.fillStyle = 'rgba(23,58,94,0.88)';
  ctx.beginPath(); ctx.ellipse(640, 430, 560, 330, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(242,182,60,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(640, 430, 470, 265, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(127,232,255,0.16)'; ctx.lineWidth = 2;
  for (const [rx, ry] of [[380, 205], [290, 150]]) { ctx.beginPath(); ctx.ellipse(640, 430, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); }
  text(ctx, '✦', 640, 430, 44, 'rgba(242,182,60,0.28)', 'center');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    text(ctx, '✧', 640 + Math.cos(a) * 525, 430 + Math.sin(a) * 300, 15, 'rgba(242,182,60,0.5)', 'center');
  }

  // Top bar: opponent plate, phases, intent
  lpPlate(ctx, 18, 14, duel.foeName, duel.foeTitle, duel.foe.lp, duel.foeHue);
  plate(ctx, 372, 14, 536, 58, 'rgba(18,38,63,0.92)', GOLD, 14);
  PHASES.forEach((phase, i) => {
    const px = 392 + i * 104;
    const active = duel.phase === phase;
    if (active) { rr(ctx, px - 6, 24, 96, 38, 10); ctx.fillStyle = GOLD; ctx.fill(); }
    text(ctx, phase, px + 42, 44, 17, active ? INK : '#bcd8f2', 'center');
  });
  plate(ctx, 932, 14, 330, 58, 'rgba(18,38,63,0.92)', '#e83c6e', 14);
  text(ctx, `TURN ${duel.turn} · INTENT`, 948, 32, 13, '#ffb3c2');
  wrapText(ctx, duel.intent, 948, 52, 300, 14, PAPER, 16);

  drawBackRow(ctx, game, duel.foe, 84, true);
  drawZoneRow(ctx, game, duel.foe, 130, true);

  // Center strip: aether, log, field label
  plate(ctx, 330, 292, 620, 44, 'rgba(253,246,227,0.94)', GOLD, 12);
  text(ctx, 'AETHER', 352, 314, 15, INK);
  for (let i = 0; i < Math.max(duel.player.aetherMax, duel.player.aether); i++) {
    ctx.beginPath(); ctx.arc(438 + i * 34, 314, 13, 0, Math.PI * 2);
    ctx.fillStyle = i < duel.player.aether ? '#19c8e8' : 'rgba(18,38,63,0.2)'; ctx.fill();
    ctx.strokeStyle = '#0b4a66'; ctx.lineWidth = 2; ctx.stroke();
    if (i < duel.player.aether) text(ctx, '✦', 438 + i * 34, 315, 15, '#fff', 'center');
  }
  const lastLog = duel.log[duel.log.length - 1] || '';
  text(ctx, lastLog, 716, 314, 15, INK, 'center', 'normal');
  // (log centred may collide with aether at 5 orbs; shift handled by short logs)

  drawZoneRow(ctx, game, duel.player, 348, false);
  drawBackRow(ctx, game, duel.player, 508, false);

  // Summon pillar effect
  if (duel.summonFx && duel.summonFx.t < 1) {
    const fx = duel.summonFx;
    const zx = zoneX(fx.zone) + ZONE_W / 2;
    const zy = (fx.side === 'foe' ? 130 : 348) + ZONE_H / 2;
    const grad = ctx.createLinearGradient(zx, zy - 190, zx, zy + 80);
    grad.addColorStop(0, 'rgba(255,240,170,0)');
    grad.addColorStop(0.6, `rgba(255,225,120,${0.75 * (1 - fx.t)})`);
    grad.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(zx - 42, zy - 190, 84, 270);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + fx.t * 9;
      ctx.fillStyle = 'rgba(255,230,150,0.95)';
      ctx.beginPath();
      ctx.arc(zx + Math.cos(a) * 46, zy + 60 - fx.t * 190 + (i % 4) * 18, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bottom: player plate, piles, hand, buttons
  lpPlate(ctx, 18, 560, 'You', `Deck ${game.run.deck.length} cards · ${game.run.relics.length} relics`, duel.player.lp, '#19c8e8');
  drawPile(ctx, 36, 640, 'Deck', duel.player.deck.length, '#1d3a6e');
  drawPile(ctx, 132, 640, 'Grave', duel.player.grave.length, '#4a3560');
  drawPile(ctx, 1130, 120, 'Deck', duel.foe.deck.length, '#6e1d2e');
  text(ctx, `Foe hand ${duel.foe.hand.length}`, 1161, 248, 14, 'rgba(18,38,63,0.85)', 'center');

  const hand = duel.player.hand;
  const cardW = 146, cardH = 196;
  const spread = Math.min(126, hand.length > 1 ? 660 / (hand.length - 1) : 0);
  const startX = 640 - ((hand.length - 1) * spread) / 2 - cardW / 2;
  hand.forEach((card, i) => {
    const hover = game.hoverHand === i;
    const x = startX + i * spread;
    const y = 584 - (hover ? 34 : 0) + Math.abs(i - (hand.length - 1) / 2) * 7;
    const angle = (i - (hand.length - 1) / 2) * 0.045;
    const playable = duel.phase === 'Main' && duel.player.aether >= card.cost;
    drawCard(ctx, x, y, cardW, cardH, card, { angle, glow: hover, selected: game.selectedHand === i, dim: !playable });
    game.hits.push({ x, y, w: cardW, h: cardH, action: 'handCard', data: i });
    ctx.beginPath(); ctx.arc(x + cardW - 13, y + 13, 11, 0, Math.PI * 2); ctx.fillStyle = 'rgba(18,38,63,0.9)'; ctx.fill(); text(ctx, String(i + 1), x + cardW - 13, y + 14, 13, '#fff', 'center');
  });

  if (duel.phase === 'Main') {
    button(ctx, game, 1052, 560, 200, 56, '⚔ Battle Phase', 'toBattle', { fill: '#b93a4a' });
  } else if (duel.phase === 'Battle') {
    plate(ctx, 1052, 560, 200, 56, 'rgba(185,58,74,0.92)', GOLD, 12);
    text(ctx, game.selectedAttacker ? 'Pick a target!' : 'Click a beast to attack', 1152, 588, 16, PAPER, 'center');
  }
  button(ctx, game, 1052, 628, 200, 56, 'End Turn ⏭', 'endTurn', { fill: '#173a5e' });
  button(ctx, game, 1052, 696, 96, 44, 'Deck', 'viewDeck', { size: 16 });
  button(ctx, game, 1156, 696, 96, 44, 'Help', 'help', { size: 16 });

  if (game.message) {
    plate(ctx, 340, 548, 600, 40, 'rgba(18,38,63,0.94)', GOLD, 12);
    text(ctx, game.message, 640, 569, 17, '#ffd76e', 'center');
  }
  if (duel.over) {
    ctx.fillStyle = 'rgba(10,22,42,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    plate(ctx, 340, 270, 600, 240, 'rgba(18,38,63,0.97)', GOLD, 20);
    text(ctx, duel.over === 'win' ? '✦ DUEL WON ✦' : 'DUEL LOST', 640, 340, 52, duel.over === 'win' ? '#ffd76e' : '#ff8a7a', 'center');
    text(ctx, duel.over === 'win' ? `${duel.foeName} bows to the covenant.` : 'The storm scatters your deck…', 640, 392, 20, PAPER, 'center', 'normal');
    button(ctx, game, 490, 428, 300, 58, duel.over === 'win' ? 'Claim Rewards' : 'Continue', 'duelDone', { fill: '#177a63' });
  }
}

// ---------- map screen ----------
export function drawMap(ctx, game, time) {
  drawSky(ctx, time);
  const run = game.run;
  plate(ctx, 18, 14, 1244, 64, 'rgba(18,38,63,0.92)', GOLD, 16);
  text(ctx, 'TEMPEST COVENANT', 40, 38, 30, '#ffd76e');
  text(ctx, 'Climb the sky islands — draft your deck, duel the Sovereign', 40, 64, 15, '#bcd8f2', 'left', 'normal');
  text(ctx, `♥ ${run.lp} LP`, 900, 38, 24, '#ff9d9d', 'center');
  text(ctx, `◉ ${run.gold} gold`, 1040, 38, 24, '#ffd76e', 'center');
  text(ctx, `Deck ${run.deck.length}`, 1180, 38, 24, PAPER, 'center');
  if (run.relics.length) {
    text(ctx, run.relics.map((id) => RELICS.find((r) => r.id === id)?.name).join(' · '), 1040, 64, 14, '#a8dcff', 'center', 'normal');
  }

  const reachable = new Set(game.reachable.map((n) => `${n.floor}:${n.index}`));
  const pos = (node) => {
    const row = run.map[node.floor];
    const x = 110 + node.floor * 96;
    const y = 428 + (node.index - (row.length - 1) / 2) * 112;
    return { x, y };
  };
  // Edges
  for (const row of run.map) for (const node of row) {
    const a = pos(node);
    for (const ni of node.next) {
      const b = pos(run.map[node.floor + 1][ni]);
      const lit = node.visited || (run.at && run.at.floor === node.floor && run.at.index === node.index);
      ctx.strokeStyle = lit ? 'rgba(242,182,60,0.95)' : 'rgba(18,38,63,0.4)';
      ctx.lineWidth = lit ? 4 : 2;
      ctx.setLineDash(lit ? [] : [6, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 18, b.x, b.y);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const row of run.map) for (const node of row) {
    const { x, y } = pos(node);
    const kind = NODE_KINDS[node.kind];
    const isReach = reachable.has(`${node.floor}:${node.index}`);
    const isHere = run.at && run.at.floor === node.floor && run.at.index === node.index;
    // island
    ctx.fillStyle = '#5e8f5a';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 40, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath(); ctx.moveTo(x - 34, y + 20); ctx.lineTo(x + 34, y + 20); ctx.lineTo(x, y + 58); ctx.closePath(); ctx.fill();
    const r = node.kind === 'boss' ? 34 : 27;
    if (isReach) { ctx.beginPath(); ctx.arc(x, y, r + 9 + Math.sin(time * 0.006) * 3, 0, Math.PI * 2); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited ? '#8fa3b8' : kind.color; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, node.visited ? '✓' : kind.glyph, x, y + 1, r * 0.95, '#fff', 'center');
    if (isHere) text(ctx, 'YOU', x, y - r - 16, 15, INK, 'center');
    if (isReach) {
      text(ctx, kind.label, x, y + 74, 14, INK, 'center');
      game.hits.push({ x: x - 42, y: y - 42, w: 84, h: 100, action: 'mapNode', data: node });
    }
  }
  // Legend
  plate(ctx, 18, 648, 812, 52, 'rgba(18,38,63,0.9)', GOLD, 12);
  Object.values(NODE_KINDS).forEach((kind, i) => {
    const x = 46 + i * 112;
    ctx.beginPath(); ctx.arc(x, 674, 14, 0, Math.PI * 2); ctx.fillStyle = kind.color; ctx.fill();
    text(ctx, kind.glyph, x, 675, 15, '#fff', 'center');
    text(ctx, kind.label, x + 20, 675, 13, PAPER);
  });
  button(ctx, game, 1052, 640, 200, 52, 'View Deck', 'viewDeck');
  text(ctx, game.message || 'Choose a glowing island to travel.', 640, 730, 19, INK, 'center');
}

// ---------- reward / shop / rest / event ----------
export function drawReward(ctx, game, time) {
  drawSky(ctx, time);
  plate(ctx, 240, 60, 800, 92, 'rgba(18,38,63,0.94)', GOLD, 18);
  text(ctx, '✦ VICTORY — DRAFT A CARD ✦', 640, 96, 36, '#ffd76e', 'center');
  text(ctx, game.rewardNote || 'Add one card to your deck for the duels ahead.', 640, 130, 18, PAPER, 'center', 'normal');
  const cards = game.rewardCards;
  const w = 230, h = 322, gap = 36;
  const total = cards.length * w + (cards.length - 1) * gap;
  cards.forEach((card, i) => {
    const x = 640 - total / 2 + i * (w + gap);
    const hover = game.hoverReward === i;
    drawCard(ctx, x, 196 - (hover ? 16 : 0), w, h, card, { glow: hover });
    game.hits.push({ x, y: 180, w, h: h + 30, action: 'rewardCard', data: i });
  });
  button(ctx, game, 490, 576, 300, 56, 'Skip — take 40 gold', 'skipReward', { fill: '#5a4a7a' });
  text(ctx, `Deck ${game.run.deck.length} cards · ♥ ${game.run.lp} LP · ◉ ${game.run.gold} gold`, 640, 676, 19, INK, 'center');
}

export function drawChoiceScreen(ctx, game, time) {
  drawSky(ctx, time);
  const c = game.choice;
  plate(ctx, 290, 110, 700, 120, 'rgba(18,38,63,0.95)', GOLD, 18);
  text(ctx, c.title, 640, 152, 36, '#ffd76e', 'center');
  wrapText(ctx, c.text, 640, 192, 620, 18, PAPER, 24, 'center');
  c.options.forEach((opt, i) => {
    const y = 280 + i * 96;
    plate(ctx, 340, y, 600, 78, 'rgba(253,246,227,0.96)', GOLD, 14);
    wrapText(ctx, opt.label, 640, y + 30, 540, 20, INK, 25, 'center');
    if (opt.sub) text(ctx, opt.sub, 640, y + 58, 15, '#5a6a7a', 'center', 'normal');
    game.hits.push({ x: 340, y, w: 600, h: 78, action: 'choice', data: i });
  });
  if (c.cards) {
    c.cards.forEach((card, i) => {
      const x = 640 + (i - (c.cards.length - 1) / 2) * 190 - 82;
      drawCard(ctx, x, 520, 164, 220, card, {});
    });
  }
  text(ctx, `♥ ${game.run.lp} LP · ◉ ${game.run.gold} gold · Deck ${game.run.deck.length}`, 640, 764, 18, INK, 'center');
}

export function drawTitle(ctx, game, time) {
  drawSky(ctx, time);
  // Hero beasts flanking the title
  drawCreature(ctx, 250, 430, 150, 'dragon', 'rgba(18,38,63,0.9)');
  drawCreature(ctx, 1030, 430, 150, 'griffin', 'rgba(122,74,18,0.92)');
  plate(ctx, 290, 120, 700, 210, 'rgba(18,38,63,0.94)', GOLD, 22);
  text(ctx, 'TEMPEST', 640, 190, 74, '#ffd76e', 'center');
  text(ctx, 'COVENANT', 640, 262, 74, PAPER, 'center');
  text(ctx, 'Summon storm beasts · Set snares · Duel the Sovereign', 640, 362, 21, INK, 'center');
  wrapText(ctx, 'A roguelike deckbuilder of covenant duels: climb 12 sky islands, draft beasts, rites and snares into your deck, and bring the Eclipse Sovereign’s Life Points to zero.',
    640, 402, 640, 18, INK, 25, 'center');
  button(ctx, game, 465, 500, 350, 68, '▶  Begin the Climb', 'startRun', { fill: '#177a63', size: 26 });
  button(ctx, game, 515, 588, 250, 52, 'How to Duel', 'help', { size: 19 });
  text(ctx, 'Keyboard + mouse · 1–9 play cards · B battle · E end turn · M mute', 640, 700, 16, 'rgba(18,38,63,0.8)', 'center', 'normal');
}

export function drawEnd(ctx, game, time) {
  drawSky(ctx, time);
  const won = game.screen === 'victory';
  drawCreature(ctx, 640, 300, 130, won ? 'griffin' : 'sovereign', 'rgba(18,38,63,0.9)');
  plate(ctx, 320, 420, 640, 190, 'rgba(18,38,63,0.95)', GOLD, 20);
  text(ctx, won ? '✦ THE SKY IS YOURS ✦' : 'THE COVENANT BREAKS', 640, 478, 42, won ? '#ffd76e' : '#ff8a7a', 'center');
  text(ctx, `Duels won ${game.run.wins} · Deck ${game.run.deck.length} cards · Relics ${game.run.relics.length} · Gold ${game.run.gold}`,
    640, 528, 19, PAPER, 'center', 'normal');
  button(ctx, game, 490, 552, 300, 54, 'New Run', 'startRun', { fill: '#177a63', size: 22 });
}

export function drawDeckOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(10,22,42,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  plate(ctx, 90, 50, 1100, 700, 'rgba(18,38,63,0.98)', GOLD, 20);
  text(ctx, `YOUR DECK — ${game.run.deck.length} cards`, 640, 92, 30, '#ffd76e', 'center');
  const counts = {};
  for (const id of game.run.deck) counts[id] = (counts[id] || 0) + 1;
  const ids = Object.keys(counts);
  ids.forEach((id, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 130 + col * 178, y = 126 + row * 252;
    if (y > 520) return;
    const card = { ...game.cardById(id), atkNow: (game.cardById(id).atk || 0) + (game.run.upgrades[id] || 0) };
    drawCard(ctx, x, y, 158, 212, card, {});
    if (counts[id] > 1) {
      ctx.beginPath(); ctx.arc(x + 146, y + 12, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#e83c6e'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, `×${counts[id]}`, x + 146, y + 13, 16, '#fff', 'center');
    }
  });
  button(ctx, game, 540, 678, 200, 50, 'Close', 'closeOverlay');
}

export function drawHelpOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(10,22,42,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  plate(ctx, 240, 70, 800, 660, 'rgba(18,38,63,0.98)', GOLD, 20);
  text(ctx, 'HOW TO DUEL', 640, 116, 36, '#ffd76e', 'center');
  const lines = [
    'Each turn you gain Aether (the energy counter) and draw a card.',
    'Click a beast in hand to summon it. Level 5–6 beasts need 1 tribute,',
    'level 7+ need 2 — your weakest beasts are offered automatically.',
    'Click a Rite spell to cast it. Click a Snare to set it face-down;',
    'snares spring when the opponent declares an attack.',
    'Press Battle Phase, click your beast, then click an enemy beast —',
    'or the opponent directly when their field is empty.',
    'Higher ATK destroys the weaker beast and deals the difference',
    'as Life Point damage. Reduce the duelist to 0 LP to win.',
    'Win duels to draft cards, earn gold and relics, and climb the',
    'islands to the Eclipse Sovereign. Your LP carries between duels —',
    'heal at shrines and markets, or the climb ends early.',
    '',
    'Keys: 1–9 play card · B battle · E end turn · D deck · M mute',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 168 + i * 32, 19, PAPER, 'center', 'normal'));
  button(ctx, game, 540, 656, 200, 50, 'Close', 'closeOverlay');
}

export function drawGame(ctx, game, time = 0) {
  game.hits = [];
  if (game.screen === 'title') drawTitle(ctx, game, time);
  else if (game.screen === 'map') drawMap(ctx, game, time);
  else if (game.screen === 'duel') drawDuel(ctx, game, time);
  else if (game.screen === 'reward') drawReward(ctx, game, time);
  else if (game.screen === 'choice') drawChoiceScreen(ctx, game, time);
  else if (game.screen === 'victory' || game.screen === 'gameover') drawEnd(ctx, game, time);
  if (game.overlay === 'deck') drawDeckOverlay(ctx, game);
  if (game.overlay === 'help') drawHelpOverlay(ctx, game);
}
