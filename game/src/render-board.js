// Board rendering: parchment terrain, translucent overlays that never hide
// the grid, and a distinct flat-vector silhouette per unit class.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, PALETTE, FONT_TINY, FONT_SMALL } from './config.js';
import { CLASSES } from './units.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = PALETTE.cream) {
  ctx.save();
  ctx.shadowColor = 'rgba(60,40,10,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 10); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
}
export function drawParchment(ctx, w, h) {
  ctx.fillStyle = PALETTE.parchment; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(150,110,50,.16)'; ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 46) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 14, h); ctx.stroke(); }
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = PALETTE.teal; ctx.lineWidth = 1.5; ctx.strokeRect(11, 11, w - 22, h - 22);
}

function drawTerrainTile(ctx, ch, x, y, col, row) {
  const colors = { '.': '#edd9a3', '=': '#dfc084', '~': '#0f7183', 'r': '#93c25c', '^': '#eda83c',
    'F': '#b98a5e', 'B': '#edd9a3', '#': '#8d8172', 'G': '#6c639e', 'X': '#ffd94d' };
  ctx.fillStyle = colors[ch] || colors['.'];
  ctx.fillRect(x, y, TILE, TILE);
  if ((col + row) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(x, y, TILE, TILE); }
  else { ctx.fillStyle = 'rgba(120,80,20,.07)'; ctx.fillRect(x, y, TILE, TILE); }
  ctx.save();
  if (ch === '~') {
    const grad = ctx.createLinearGradient(x, y, x, y + TILE);
    grad.addColorStop(0, '#1593a6'); grad.addColorStop(1, '#0a5a6e');
    ctx.fillStyle = grad; ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const wy = y + 15 + i * 17;
      ctx.moveTo(x + 6, wy);
      ctx.quadraticCurveTo(x + 18, wy - 8, x + 31, wy);
      ctx.quadraticCurveTo(x + 44, wy + 8, x + 56, wy);
      ctx.stroke();
    }
  } else if (ch === 'r') {
    ctx.fillStyle = 'rgba(70,130,45,.35)'; ctx.fillRect(x, y + TILE - 16, TILE, 16);
    ctx.lineCap = 'round';
    for (const [dx, lean, colr] of [[10, -6, '#3f7028'], [19, 4, '#558c33'], [28, -4, '#3f7028'],
      [37, 6, '#6aa544'], [46, -5, '#558c33'], [54, 3, '#3f7028']]) {
      ctx.strokeStyle = colr; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(x + dx, y + 58);
      ctx.quadraticCurveTo(x + dx + lean, y + 32, x + dx - lean, y + 8); ctx.stroke();
    }
    ctx.fillStyle = '#7a4a21';
    for (const dx of [15, 33, 50]) { ctx.beginPath(); ctx.ellipse(x + dx, y + 13, 4.5, 10, 0.2, 0, 7); ctx.fill(); }
  } else if (ch === '^') {
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.moveTo(x, y + TILE); ctx.lineTo(x + TILE / 2, y + 4); ctx.lineTo(x + TILE, y + TILE);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7c4d0d'; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const dy of [18, 35]) {
      ctx.beginPath(); ctx.moveTo(x + 10, y + dy + 13); ctx.lineTo(x + 31, y + dy - 7);
      ctx.lineTo(x + 52, y + dy + 13); ctx.stroke();
    }
  } else if (ch === 'F') {
    ctx.fillStyle = '#7d5a3c';
    ctx.fillRect(x + 6, y + 28, 50, 30);
    for (const dx of [6, 23, 40]) ctx.fillRect(x + dx, y + 13, 13, 17);
    ctx.strokeStyle = 'rgba(60,38,18,.65)'; ctx.lineWidth = 2;
    for (const dy of [38, 48]) { ctx.beginPath(); ctx.moveTo(x + 6, y + dy); ctx.lineTo(x + 56, y + dy); ctx.stroke(); }
    for (const dx of [18, 31, 44]) { ctx.beginPath(); ctx.moveTo(x + dx, y + 28); ctx.lineTo(x + dx, y + 58); ctx.stroke(); }
    ctx.fillStyle = '#453016'; ctx.fillRect(x + 25, y + 40, 12, 18);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.moveTo(x + 31, y + 13); ctx.lineTo(x + 31, y + 2); ctx.lineTo(x + 44, y + 7);
    ctx.lineTo(x + 31, y + 12); ctx.closePath(); ctx.fill();
  } else if (ch === 'B') {
    ctx.fillStyle = '#c65a33'; roundRect(ctx, x + 17, y + 10, 28, 42, 7); ctx.fill();
    ctx.strokeStyle = '#6e2f16'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 17, y + 24); ctx.lineTo(x + 45, y + 24);
    ctx.moveTo(x + 17, y + 40); ctx.lineTo(x + 45, y + 40); ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.font = '700 13px Verdana'; ctx.textAlign = 'center';
    ctx.fillText('!', x + 31, y + 37);
  } else if (ch === '#') {
    ctx.fillStyle = '#6f675c';
    for (const [dx, dy, s] of [[12, 34, 20], [32, 22, 24], [24, 42, 16]]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + dy + s); ctx.lineTo(x + dx + s / 2, y + dy);
      ctx.lineTo(x + dx + s, y + dy + s); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'G') {
    ctx.fillStyle = '#453d75'; ctx.fillRect(x + 6, y + 6, 50, 50);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(x + 12, y + 12, 38, 38);
    ctx.fillStyle = '#ffd166'; ctx.font = '700 22px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('GATE', x + 31, y + 39);
  } else if (ch === 'X') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.moveTo(x + 31, y + 8); ctx.lineTo(x + 38, y + 26); ctx.lineTo(x + 56, y + 26);
    ctx.lineTo(x + 42, y + 37); ctx.lineTo(x + 47, y + 54); ctx.lineTo(x + 31, y + 44);
    ctx.lineTo(x + 15, y + 54); ctx.lineTo(x + 20, y + 37); ctx.lineTo(x + 6, y + 26);
    ctx.lineTo(x + 24, y + 26); ctx.closePath(); ctx.fill();
  } else if (ch === '=') { // causeway planks
    ctx.fillStyle = '#c9a05e'; ctx.fillRect(x, y + 8, TILE, TILE - 16);
    ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 2.5;
    for (const dx of [0, 16, 31, 47, 62]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + 8); ctx.lineTo(x + dx, y + TILE - 8); ctx.stroke();
    }
    ctx.strokeStyle = '#6e4f1c'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + TILE, y + 8);
    ctx.moveTo(x, y + TILE - 8); ctx.lineTo(x + TILE, y + TILE - 8); ctx.stroke();
    ctx.fillStyle = '#5f4517';
    for (const dx of [8, 24, 39, 55]) for (const dy of [14, TILE - 14]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 2, 0, 7); ctx.fill();
    }
  } else if (ch === '.') { // worn stone speckle
    ctx.fillStyle = 'rgba(150,115,55,.4)';
    for (const [dx, dy] of [[13, 16], [44, 12], [28, 34], [52, 44], [16, 50]]) {
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 4, 2.4, 0.4, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

// Distinct silhouette per class, drawn centred at (cx, cy) with radius r.
export function drawUnitFigure(ctx, unit, cx, cy, r) {
  const cls = CLASSES[unit.classKey];
  const enemy = unit.side === 'enemy';
  const body = enemy ? '#8c3b2e' : cls.color;
  const dark = enemy ? '#5f271e' : cls.dark;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (enemy) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); } // Covenant faces left
  // drop shadow + bold team base disc: teal ring company, coral ring Covenant
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.92, r * 0.95, r * 0.34, 0, 0, 7);
  ctx.fillStyle = 'rgba(40,26,8,.30)'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.66, r * 0.9, 0, 7);
  ctx.fillStyle = enemy ? 'rgba(228,87,46,.34)' : 'rgba(23,160,150,.32)'; ctx.fill();
  ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = enemy ? PALETTE.coralDark : PALETTE.tealDark; ctx.lineWidth = 4; ctx.stroke();
  const head = (hy, skin = '#f2c79b') => {
    ctx.beginPath(); ctx.arc(cx, hy, r * 0.36, 0, 7);
    ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.arc(cx - r * 0.13, hy - r * 0.02, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.15, hy - r * 0.02, 2, 0, 7); ctx.fill();
  };
  const torso = (w, top, bot) => {
    ctx.beginPath();
    ctx.moveTo(cx - w, bot); ctx.lineTo(cx - w * 0.72, top); ctx.lineTo(cx + w * 0.72, top);
    ctx.lineTo(cx + w, bot); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.20)';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.72, top); ctx.lineTo(cx, top); ctx.lineTo(cx - w * 0.3, bot);
    ctx.lineTo(cx - w, bot); ctx.closePath(); ctx.fill();
  };
  if (unit.classKey === 'bulwark') { // tower shield with wave emblem
    torso(r * 0.6, cy - r * 0.32, cy + r * 0.82); head(cy - r * 0.6);
    ctx.fillStyle = '#5b6b73'; roundRect(ctx, cx - r * 0.28, cy - r * 0.98, r * 0.56, r * 0.34, r * 0.16); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = dark; roundRect(ctx, cx - r * 1.12, cy - r * 0.62, r * 1.0, r * 1.62, r * 0.3); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 4;
    roundRect(ctx, cx - r * 1.0, cy - r * 0.5, r * 0.76, r * 1.38, r * 0.22); ctx.stroke();
    ctx.strokeStyle = '#7fd1c8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.86, cy + r * 0.18);
    ctx.quadraticCurveTo(cx - r * 0.62, cy - r * 0.06, cx - r * 0.38, cy + r * 0.18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.86, cy + r * 0.44);
    ctx.quadraticCurveTo(cx - r * 0.62, cy + r * 0.2, cx - r * 0.38, cy + r * 0.44); ctx.stroke();
  } else if (unit.classKey === 'lancer') { // long diagonal spear + pennant
    torso(r * 0.44, cy - r * 0.3, cy + r * 0.82); head(cy - r * 0.58);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy - r * 0.78); ctx.lineTo(cx, cy - r * 1.18);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.78); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = '#6e4a1f'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.85, cy + r * 0.9); ctx.lineTo(cx + r * 1.12, cy - r * 1.02); ctx.stroke();
    ctx.fillStyle = '#eef3f6';
    ctx.beginPath(); ctx.moveTo(cx + r * 1.42, cy - r * 1.3); ctx.lineTo(cx + r * 0.98, cy - r * 1.1);
    ctx.lineTo(cx + r * 1.08, cy - r * 0.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = enemy ? PALETTE.rust : PALETTE.coral;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.72, cy - r * 0.68); ctx.lineTo(cx + r * 1.18, cy - r * 0.52);
    ctx.lineTo(cx + r * 0.6, cy - r * 0.36); ctx.closePath(); ctx.fill();
  } else if (unit.classKey === 'tidecaller') { // hooded robe + glowing wave staff
    ctx.beginPath(); ctx.moveTo(cx - r * 0.68, cy + r * 0.88); ctx.lineTo(cx, cy - r * 1.05);
    ctx.lineTo(cx + r * 0.68, cy + r * 0.88); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy + r * 0.62);
    ctx.quadraticCurveTo(cx - r * 0.25, cy + r * 0.42, cx, cy + r * 0.62);
    ctx.quadraticCurveTo(cx + r * 0.25, cy + r * 0.82, cx + r * 0.5, cy + r * 0.62); ctx.stroke();
    head(cy - r * 0.44);
    ctx.strokeStyle = '#6e4a1f'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.72, cy + r * 0.88); ctx.lineTo(cx + r * 0.72, cy - r * 0.92); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r * 0.72, cy - r * 1.08, r * 0.34, 0, 7);
    ctx.fillStyle = 'rgba(127,209,200,.45)'; ctx.fill();
    ctx.strokeStyle = '#35b5a8'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(cx + r * 0.72, cy - r * 1.08, r * 0.3, 0.4, 5.6); ctx.stroke();
    ctx.fillStyle = '#d8fff8'; ctx.beginPath(); ctx.arc(cx + r * 0.72, cy - r * 1.08, r * 0.13, 0, 7); ctx.fill();
  } else if (unit.classKey === 'sapper') { // goggles, powder pack, live mine
    torso(r * 0.52, cy - r * 0.3, cy + r * 0.82); head(cy - r * 0.58);
    ctx.fillStyle = dark; roundRect(ctx, cx + r * 0.36, cy - r * 0.58, r * 0.72, r * 1.1, 6); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = `700 ${Math.round(r * 0.62)}px Verdana`; ctx.textAlign = 'center';
    ctx.fillText('!', cx + r * 0.72, cy + r * 0.22);
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.36, cy - r * 0.66); ctx.lineTo(cx + r * 0.36, cy - r * 0.66); ctx.stroke();
    for (const dx of [-0.18, 0.18]) {
      ctx.beginPath(); ctx.arc(cx + r * dx, cy - r * 0.64, r * 0.16, 0, 7);
      ctx.fillStyle = '#bfe8e2'; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4; ctx.stroke();
    }
    ctx.fillStyle = '#232323'; ctx.beginPath(); ctx.arc(cx - r * 0.78, cy + r * 0.6, r * 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = `700 ${Math.round(r * 0.5)}px Verdana`;
    ctx.fillText('M', cx - r * 0.78, cy + r * 0.78);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.78, cy + r * 0.2);
    ctx.quadraticCurveTo(cx - r * 0.45, cy - r * 0.1, cx - r * 0.2, cy + r * 0.05); ctx.stroke();
  } else if (unit.classKey === 'marksman') { // wide hat + long scoped rifle
    torso(r * 0.42, cy - r * 0.26, cy + r * 0.82); head(cy - r * 0.54);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(cx + r * 0.08, cy - r * 0.78, r * 0.78, r * 0.2, -0.06, 0, 7); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.36, cy - r * 0.82); ctx.lineTo(cx + r * 0.44, cy - r * 0.82);
    ctx.lineTo(cx + r * 0.3, cy - r * 1.14); ctx.lineTo(cx - r * 0.22, cy - r * 1.14); ctx.closePath();
    ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.62, cy + r * 0.34); ctx.lineTo(cx + r * 1.42, cy - r * 0.18); ctx.stroke();
    ctx.strokeStyle = '#151515'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.55, cy - r * 0.02); ctx.lineTo(cx + r * 1.42, cy - r * 0.18); ctx.stroke();
    ctx.fillStyle = '#dfe6ea'; roundRect(ctx, cx + r * 0.34, cy - r * 0.42, r * 0.42, r * 0.2, 3); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7fd1c8'; ctx.beginPath(); ctx.arc(cx + r * 0.72, cy - r * 0.32, r * 0.08, 0, 7); ctx.fill();
  } else if (unit.classKey === 'runner') { // sprint pose, flowing scarf, twin daggers
    ctx.strokeStyle = dark; ctx.lineWidth = r * 0.34;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.05, cy + r * 0.18); ctx.lineTo(cx - r * 0.82, cy + r * 0.88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.05, cy + r * 0.18); ctx.lineTo(cx + r * 0.78, cy + r * 0.82); ctx.stroke();
    torso(r * 0.42, cy - r * 0.44, cy + r * 0.32); head(cy - r * 0.72);
    ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.18, cy - r * 0.54);
    ctx.quadraticCurveTo(cx - r * 1.05, cy - r * 0.9, cx - r * 1.3, cy - r * 0.28); ctx.stroke();
    ctx.strokeStyle = '#e9b44c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.18, cy - r * 0.4);
    ctx.quadraticCurveTo(cx - r * 0.9, cy - r * 0.55, cx - r * 1.18, cy - r * 0.02); ctx.stroke();
    for (const [hx, hy, tx, ty] of [[0.5, 0.05, 1.05, -0.28], [-0.52, 0.3, -1.02, 0.62]]) {
      ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(cx + r * hx, cy + r * hy); ctx.lineTo(cx + r * tx, cy + r * ty); ctx.stroke();
      ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + r * (hx - 0.14), cy + r * (hy + 0.1)); ctx.lineTo(cx + r * hx, cy + r * hy); ctx.stroke();
    }
  } else { // lantern cart
    ctx.fillStyle = '#8a6242'; roundRect(ctx, cx - r * 0.95, cy - r * 0.25, r * 1.9, r * 0.8, 6); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.2; ctx.stroke();
    for (const dx of [-0.6, 0.6]) {
      ctx.beginPath(); ctx.arc(cx + r * dx, cy + r * 0.72, r * 0.34, 0, 7);
      ctx.fillStyle = '#5f4028'; ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#6e4a1f'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.25); ctx.lineTo(cx, cy - r * 1.0); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - r * 1.12, r * 0.36, 0, 7);
    ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.strokeStyle = '#c99700'; ctx.stroke();
  }
  if (enemy && unit.classKey !== 'cart') { // rust spikes mark the Covenant
    ctx.fillStyle = PALETTE.rustDark;
    for (const dx of [-0.4, 0, 0.4]) {
      ctx.beginPath(); ctx.moveTo(cx + r * dx - 4, cy - r * 0.86);
      ctx.lineTo(cx + r * dx, cy - r * 1.22); ctx.lineTo(cx + r * dx + 4, cy - r * 0.86);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // class-initial badge, bottom-right of the base disc (never mirrored)
  if (unit.classKey !== 'cart' && r >= 15) {
    ctx.save();
    const bx = cx + r * 0.78, by = cy + r * 0.78;
    ctx.beginPath(); ctx.arc(bx, by, r * 0.34, 0, 7);
    ctx.fillStyle = enemy ? PALETTE.coralDark : PALETTE.tealDark; ctx.fill();
    ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(r * 0.44)}px Verdana`; ctx.textAlign = 'center';
    ctx.fillText(cls.glyph, bx, by + r * 0.16);
    ctx.restore();
  }
}

export function drawUnit(ctx, state, unit) {
  const cx = BOARD_X + unit.col * TILE + TILE / 2;
  const cy = BOARD_Y + unit.row * TILE + TILE / 2;
  const selected = state.selected === unit;
  if (selected) {
    ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 4;
    roundRect(ctx, BOARD_X + unit.col * TILE + 3, BOARD_Y + unit.row * TILE + 3, TILE - 6, TILE - 6, 9); ctx.stroke();
  }
  if (unit.side === 'player' && unit.acted && state.phase === 'player') ctx.globalAlpha = 0.55;
  drawUnitFigure(ctx, unit, cx, cy - 3, 25);
  ctx.globalAlpha = 1;
  // HP bar + number, chunky enough to read at thumbnail size
  const bw = 54, bx = cx - bw / 2, by = BOARD_Y + unit.row * TILE + TILE - 14;
  ctx.fillStyle = 'rgba(34,48,58,.92)'; roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, 13, 5); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#35b558' : frac > 0.25 ? PALETTE.mustard : '#e23b2e';
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 10, 4); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = '700 10.5px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}`, cx, by + 8.5);
  // status tags
  ctx.font = '700 10px Verdana';
  if (unit.marked > 0) {
    ctx.fillStyle = '#5e548e'; roundRect(ctx, cx - 24, BOARD_Y + unit.row * TILE + 2, 48, 14, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('MARKED', cx, BOARD_Y + unit.row * TILE + 12.5);
  } else if (unit.shielded > 0) {
    ctx.fillStyle = PALETTE.tealDark; roundRect(ctx, cx - 24, BOARD_Y + unit.row * TILE + 2, 48, 14, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('SHIELD', cx, BOARD_Y + unit.row * TILE + 12.5);
  }
}

export function drawBoard(ctx, state) {
  // frame + coordinate letters
  panel(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, '#d9b877');
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++)
    drawTerrainTile(ctx, state.map[row][col], BOARD_X + col * TILE, BOARD_Y + row * TILE, col, row);
  // move overlay: translucent teal wash + cost dots (board stays readable)
  if (state.moveTiles) for (const t of state.moveTiles) {
    const x = BOARD_X + t.col * TILE, y = BOARD_Y + t.row * TILE;
    ctx.fillStyle = 'rgba(20,170,158,.26)'; ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(10,110,102,.95)'; ctx.lineWidth = 2.2; ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 5.5, 0, 7);
    ctx.fillStyle = 'rgba(255,248,231,.9)'; ctx.fill();
  }
  // attack-range overlay: coral outline only, never a fill over units
  if (state.attackTiles) for (const t of state.attackTiles) {
    const x = BOARD_X + t.col * TILE, y = BOARD_Y + t.row * TILE;
    ctx.strokeStyle = 'rgba(228,87,46,.95)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]); ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8); ctx.setLineDash([]);
  }
  // ability area overlay: mustard brackets
  if (state.abilityTiles) for (const t of state.abilityTiles) {
    const x = BOARD_X + t.col * TILE, y = BOARD_Y + t.row * TILE;
    ctx.fillStyle = 'rgba(228,87,46,.30)'; ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = '#7a1f08'; ctx.lineWidth = 5;
    const L = 17;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3 + L); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x + 3 + L, y + 3);
    ctx.moveTo(x + TILE - 3 - L, y + 3); ctx.lineTo(x + TILE - 3, y + 3); ctx.lineTo(x + TILE - 3, y + 3 + L);
    ctx.moveTo(x + TILE - 3, y + TILE - 3 - L); ctx.lineTo(x + TILE - 3, y + TILE - 3); ctx.lineTo(x + TILE - 3 - L, y + TILE - 3);
    ctx.moveTo(x + 3 + L, y + TILE - 3); ctx.lineTo(x + 3, y + TILE - 3); ctx.lineTo(x + 3, y + TILE - 3 - L);
    ctx.stroke();
  }
  // soft vignette so the board centre pops
  const vg = ctx.createRadialGradient(BOARD_X + COLS * TILE / 2, BOARD_Y + ROWS * TILE / 2, 180,
    BOARD_X + COLS * TILE / 2, BOARD_Y + ROWS * TILE / 2, 560);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,35,5,.20)');
  ctx.fillStyle = vg; ctx.fillRect(BOARD_X, BOARD_Y, COLS * TILE, ROWS * TILE);
  // grid lines on top of terrain, under units
  ctx.strokeStyle = 'rgba(34,48,58,.4)'; ctx.lineWidth = 1.2;
  for (let c = 0; c <= COLS; c++) { ctx.beginPath(); ctx.moveTo(BOARD_X + c * TILE, BOARD_Y); ctx.lineTo(BOARD_X + c * TILE, BOARD_Y + ROWS * TILE); ctx.stroke(); }
  for (let r = 0; r <= ROWS; r++) { ctx.beginPath(); ctx.moveTo(BOARD_X, BOARD_Y + r * TILE); ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + r * TILE); ctx.stroke(); }
  // mines
  for (const mine of state.mines) {
    if (!mine.armed) continue;
    const cx = BOARD_X + mine.col * TILE + TILE / 2, cy = BOARD_Y + mine.row * TILE + TILE / 2;
    ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = '700 12px Verdana'; ctx.textAlign = 'center';
    ctx.fillText('M', cx, cy + 4);
  }
  // gate HP
  if (state.mission.objective === 'gate') {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (state.map[r][c] === 'G') {
      const x = BOARD_X + c * TILE, y = BOARD_Y + r * TILE;
      ctx.fillStyle = 'rgba(34,48,58,.9)'; roundRect(ctx, x + 4, y + TILE - 15, TILE - 8, 12, 5); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.font = '700 10px Verdana'; ctx.textAlign = 'center';
      ctx.fillText(`GATE ${Math.max(0, state.gateHp)}/18`, x + TILE / 2, y + TILE - 5.5);
    }
  }
  for (const unit of state.units) if (unit.hp > 0) drawUnit(ctx, state, unit);
  // hover tile
  if (state.hover) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    ctx.strokeRect(BOARD_X + state.hover.col * TILE + 1, BOARD_Y + state.hover.row * TILE + 1, TILE - 2, TILE - 2);
  }
  // floating combat text (miss reasons, damage, combos)
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const cx = BOARD_X + f.col * TILE + TILE / 2;
    const cy = BOARD_Y + f.row * TILE + 6 - f.t * 22;
    ctx.font = '700 14px Verdana';
    const w = ctx.measureText(f.text).width + 14;
    ctx.fillStyle = 'rgba(255,248,231,.94)'; roundRect(ctx, cx - w / 2, cy - 15, w, 21, 8); ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = f.color; ctx.fillText(f.text, cx, cy);
  }
}
