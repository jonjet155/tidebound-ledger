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
  const colors = { '.': '#e9d6a4', '=': '#dcc28d', '~': '#1b7f8e', 'r': '#b5cf7d', '^': '#e3ac52',
    'F': '#c49a72', 'B': '#e9d6a4', '#': '#9a9184', 'G': '#6c639e', 'X': '#ffe08a' };
  ctx.fillStyle = colors[ch] || colors['.'];
  ctx.fillRect(x, y, TILE, TILE);
  if ((col + row) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(x, y, TILE, TILE); }
  ctx.save();
  if (ch === '~') {
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const wy = y + 16 + i * 16;
      ctx.moveTo(x + 8, wy);
      ctx.quadraticCurveTo(x + 20, wy - 7, x + 31, wy);
      ctx.quadraticCurveTo(x + 42, wy + 7, x + 54, wy);
      ctx.stroke();
    }
  } else if (ch === 'r') {
    ctx.strokeStyle = '#4e7a35'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const dx of [14, 26, 38, 49]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + 54);
      ctx.quadraticCurveTo(x + dx - 5, y + 30, x + dx + 3, y + 10); ctx.stroke();
    }
    ctx.fillStyle = '#7a4a21';
    for (const dx of [17, 41]) { ctx.beginPath(); ctx.ellipse(x + dx, y + 14, 4, 9, 0.2, 0, 7); ctx.fill(); }
  } else if (ch === '^') {
    ctx.strokeStyle = '#8a5a13'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    for (const dy of [20, 36]) {
      ctx.beginPath(); ctx.moveTo(x + 12, y + dy + 12); ctx.lineTo(x + 31, y + dy - 6);
      ctx.lineTo(x + 50, y + dy + 12); ctx.stroke();
    }
  } else if (ch === 'F') {
    ctx.fillStyle = '#8a6242';
    ctx.fillRect(x + 8, y + 26, 46, 30);
    for (const dx of [8, 24, 40]) ctx.fillRect(x + dx, y + 14, 11, 14);
    ctx.fillStyle = '#5f4028'; ctx.fillRect(x + 26, y + 38, 10, 18);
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
  } else if (ch === '=') {
    ctx.strokeStyle = 'rgba(120,90,40,.55)'; ctx.lineWidth = 3; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(x, y + 31); ctx.lineTo(x + TILE, y + 31); ctx.stroke(); ctx.setLineDash([]);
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
  // base disc: teal ring for company, rust ring for Covenant
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.72, r * 0.82, 0, 7);
  ctx.fillStyle = enemy ? 'rgba(140,59,46,.28)' : 'rgba(23,126,122,.25)'; ctx.fill();
  ctx.strokeStyle = enemy ? PALETTE.rust : PALETTE.tealDark; ctx.lineWidth = 2.5; ctx.stroke();
  const head = (hy, skin = '#f2c79b') => {
    ctx.beginPath(); ctx.arc(cx, hy, r * 0.34, 0, 7);
    ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  };
  const torso = (w, top, bot) => {
    ctx.beginPath();
    ctx.moveTo(cx - w, bot); ctx.lineTo(cx - w * 0.72, top); ctx.lineTo(cx + w * 0.72, top);
    ctx.lineTo(cx + w, bot); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.2; ctx.stroke();
  };
  if (unit.classKey === 'bulwark') {
    torso(r * 0.62, cy - r * 0.35, cy + r * 0.8); head(cy - r * 0.62);
    ctx.fillStyle = dark; roundRect(ctx, cx - r * 0.95, cy - r * 0.55, r * 0.85, r * 1.5, r * 0.28); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.53, cy - r * 0.4); ctx.lineTo(cx - r * 0.53, cy + r * 0.8); ctx.stroke();
  } else if (unit.classKey === 'lancer') {
    torso(r * 0.42, cy - r * 0.3, cy + r * 0.8); head(cy - r * 0.58);
    ctx.strokeStyle = '#6e4a1f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy + r * 0.75); ctx.lineTo(cx + r * 1.05, cy - r * 0.95); ctx.stroke();
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath(); ctx.moveTo(cx + r * 1.28, cy - r * 1.18); ctx.lineTo(cx + r * 0.92, cy - r * 1.02);
    ctx.lineTo(cx + r * 1.02, cy - r * 0.78); ctx.closePath(); ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.6; ctx.stroke();
  } else if (unit.classKey === 'tidecaller') {
    ctx.beginPath(); ctx.moveTo(cx - r * 0.62, cy + r * 0.85); ctx.lineTo(cx, cy - r * 0.95);
    ctx.lineTo(cx + r * 0.62, cy + r * 0.85); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.2; ctx.stroke();
    head(cy - r * 0.42);
    ctx.strokeStyle = '#6e4a1f'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx + r * 0.62, cy + r * 0.8); ctx.lineTo(cx + r * 0.62, cy - r * 0.9); ctx.stroke();
    ctx.strokeStyle = '#7fd1c8'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx + r * 0.62, cy - r * 1.0, r * 0.3, 0.4, 5.6); ctx.stroke();
  } else if (unit.classKey === 'sapper') {
    torso(r * 0.5, cy - r * 0.3, cy + r * 0.8); head(cy - r * 0.58);
    ctx.fillStyle = dark; roundRect(ctx, cx + r * 0.34, cy - r * 0.5, r * 0.62, r * 0.95, 5); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(cx - r * 0.66, cy + r * 0.62, r * 0.34, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.66, cy + r * 0.28); ctx.quadraticCurveTo(cx - r * 0.4, cy, cx - r * 0.2, cy + r * 0.1); ctx.stroke();
  } else if (unit.classKey === 'marksman') {
    torso(r * 0.4, cy - r * 0.28, cy + r * 0.8); head(cy - r * 0.56);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy - r * 0.72); ctx.lineTo(cx + r * 0.75, cy - r * 0.72);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.98); ctx.lineTo(cx - r * 0.3, cy - r * 0.98); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy + r * 0.25); ctx.lineTo(cx + r * 1.25, cy - r * 0.12); ctx.stroke();
    ctx.fillStyle = '#dfe6ea'; ctx.fillRect(cx + r * 0.32, cy - r * 0.34, r * 0.34, r * 0.18);
  } else if (unit.classKey === 'runner') {
    ctx.strokeStyle = dark; ctx.lineWidth = r * 0.3;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.1, cy + r * 0.15); ctx.lineTo(cx - r * 0.72, cy + r * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.1, cy + r * 0.15); ctx.lineTo(cx + r * 0.66, cy + r * 0.8); ctx.stroke();
    torso(r * 0.4, cy - r * 0.42, cy + r * 0.3); head(cy - r * 0.7);
    ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy - r * 0.5);
    ctx.quadraticCurveTo(cx - r * 1.0, cy - r * 0.75, cx - r * 1.15, cy - r * 0.2); ctx.stroke();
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
  drawUnitFigure(ctx, unit, cx, cy, 21);
  ctx.globalAlpha = 1;
  // HP bar + number
  const bw = 48, bx = cx - bw / 2, by = BOARD_Y + unit.row * TILE + TILE - 13;
  ctx.fillStyle = 'rgba(34,48,58,.85)'; roundRect(ctx, bx - 1, by - 1, bw + 2, 10, 4); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? PALETTE.good : frac > 0.25 ? PALETTE.mustard : PALETTE.bad;
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 8, 4); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = '700 9.5px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}`, cx, by + 7.5);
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
  panel(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, '#e8d3a2');
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++)
    drawTerrainTile(ctx, state.map[row][col], BOARD_X + col * TILE, BOARD_Y + row * TILE, col, row);
  // move overlay: translucent teal wash + cost dots (board stays readable)
  if (state.moveTiles) for (const t of state.moveTiles) {
    const x = BOARD_X + t.col * TILE, y = BOARD_Y + t.row * TILE;
    ctx.fillStyle = 'rgba(23,126,122,.20)'; ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(15,90,87,.8)'; ctx.lineWidth = 1.6; ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 5, 0, 7);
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
  // grid lines on top of terrain, under units
  ctx.strokeStyle = 'rgba(34,48,58,.35)'; ctx.lineWidth = 1;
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
