// HUD + screens: title/objective bar, initiative strip, unit card, itemised
// damage forecast, ability buttons, combat log, campaign map, upgrade ledger.
import { BOARD_X, BOARD_Y, COLS, TILE, PANEL_X, PANEL_W, PALETTE,
  FONT_TITLE, FONT_HEAD, FONT_BODY, FONT_SMALL, FONT_TINY } from './config.js';
import { panel, roundRect, drawUnitFigure } from './render-board.js';
import { CLASSES, turnOrder } from './units.js';
import { ABILITIES, abilityReady } from './abilities.js';
import { MISSIONS, objectiveText } from './campaign.js';
import { UPGRADE_KINDS } from './save.js';

export function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH); lines++;
      if (lines >= maxLines) return lines;
      line = '';
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) { ctx.fillText(line.trim(), x, y + lines * lineH); lines++; }
  return lines;
}

export function drawButton(ctx, state, x, y, w, h, label, action, opts = {}) {
  const fill = opts.disabled ? '#cbbfa5' : opts.color || PALETTE.teal;
  ctx.save();
  if (!opts.disabled) { ctx.shadowColor = 'rgba(60,40,10,.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2; }
  roundRect(ctx, x, y, w, h, 9); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 9);
  ctx.strokeStyle = opts.active ? PALETTE.mustard : PALETTE.ink;
  ctx.lineWidth = opts.active ? 4 : 2; ctx.stroke();
  ctx.fillStyle = opts.textColor || '#fff';
  ctx.font = opts.font || '700 16px Verdana'; ctx.textAlign = 'center';
  const lines = label.split('\n');
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h / 2 + 6 + (i - (lines.length - 1) / 2) * 17));
  if (!opts.disabled) state.buttons.push({ x, y, w, h, action, data: opts.data });
}

// Scale proof strip: the campaign's real size, bold on every screen.
export function drawScaleBadges(ctx, x, y, w, h = 36) {
  const badges = [['14', 'MISSIONS', PALETTE.teal, '#fff'],
    ['6', 'CLASSES', PALETTE.coral, '#fff'],
    ['12', 'ABILITIES', PALETTE.ink, PALETTE.mustard],
    ['4', 'OBJECTIVES', PALETTE.mustard, PALETTE.ink]];
  const gap = 8, bw = (w - gap * 3) / 4;
  badges.forEach(([num, label, fill, fg], i) => {
    const bx = x + i * (bw + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(60,40,10,.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    roundRect(ctx, bx, y, bw, h, 9); ctx.fillStyle = fill; ctx.fill();
    ctx.restore();
    roundRect(ctx, bx, y, bw, h, 9);
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center';
    let size = Math.round(h * 0.52);
    ctx.font = `700 ${size}px Verdana`;
    while (ctx.measureText(`${num} ${label}`).width > bw - 12 && size > 10) {
      size--; ctx.font = `700 ${size}px Verdana`;
    }
    ctx.fillText(`${num} ${label}`, bx + bw / 2, y + h / 2 + size * 0.36);
  });
  ctx.textAlign = 'left';
}

const COMBO_CHAINS = {
  flood: 'COMBO ① FLOOD 3×3 → ② MINE detonates → ③ BARREL chain',
  plantMine: 'COMBO ① PLANT MINE → ② FLOOD TILE → ③ chain blast',
  mark: 'COMBO ① MARK +20% to be hit → ② EXECUTE +3 dmg',
  execute: 'COMBO ① MARK first → ② EXECUTE the marked +3 dmg',
  push: 'COMBO ① PUSH → ② DEEP WATER / BARREL → ③ drown / boom',
  shieldWall: 'COMBO ① SHIELD WALL −20% → ② LANCER PIERCE behind it',
  pierceLine: 'COMBO ① SHIELD WALL front → ② PIERCE the line',
  breach: 'COMBO ① BREACH cover → ② MARKSMAN shoots clean',
  flankStrike: 'COMBO ① DASH behind → ② FLANK STRIKE bonus',
};

export function drawTopBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink; ctx.font = FONT_TITLE;
  ctx.fillText('TIDEBOUND LEDGER', 18, 44);
  if (state.screen !== 'battle') {
    ctx.font = 'italic 14px Georgia'; ctx.fillStyle = PALETTE.tealDark;
    ctx.fillText('a drowned-coast tactics campaign', 20, 64);
  }
  if (state.screen === 'battle') {
    panel(ctx, 452, 12, 500, 44, PALETTE.ink);
    ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 3;
    roundRect(ctx, 455, 15, 494, 38, 8); ctx.stroke();
    ctx.fillStyle = PALETTE.mustard; ctx.font = '700 18px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(objectiveText(state.mission, state), 702, 41);
    panel(ctx, 966, 12, 298, 44, state.phase === 'player' ? PALETTE.teal : PALETTE.coralDark);
    ctx.fillStyle = '#fff'; ctx.font = '700 16.5px Verdana';
    const phase = state.phase === 'player' ? 'YOUR TURN' : 'RUSTBOUND TURN';
    ctx.fillText(`Turn ${state.turn} · ${phase} · Salvage ${state.save.salvage}`, 1115, 41);
  } else {
    panel(ctx, 452, 14, 812, 40, PALETTE.ink);
    ctx.fillStyle = PALETTE.mustard; ctx.font = '700 16.5px Verdana'; ctx.textAlign = 'center';
    const label = state.screen === 'campaign'
      ? `CAMPAIGN — retake 14 causeways · Salvage ${state.save.salvage} · Missions won ${state.save.completed.length}/14`
      : `COMPANY LEDGER — spend salvage, save builds · Salvage ${state.save.salvage}`;
    ctx.fillText(label, 858, 40);
  }
}

// Initiative strip: portraits in turn order, acted units dimmed, next ringed.
export function drawTurnOrder(ctx, state) {
  const x0 = BOARD_X, y0 = 66, w = COLS * TILE;
  panel(ctx, x0 - 8, y0 - 4, w + 16, 40, 'rgba(255,248,231,.92)');
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 12px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('TURN', x0, y0 + 11); ctx.fillText('ORDER', x0, y0 + 25);
  const order = turnOrder(state.units);
  const slotW = Math.min(56, (w - 60) / Math.max(1, order.length));
  order.forEach((unit, i) => {
    const cx = x0 + 66 + i * slotW + slotW / 2;
    if (unit.acted && unit.side === 'player') ctx.globalAlpha = 0.4;
    drawUnitFigure(ctx, unit, cx, y0 + 14, 15);
    ctx.globalAlpha = 1;
    if (state.selected === unit) {
      ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx, y0 + 15, 19, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = unit.side === 'player' ? PALETTE.tealDark : PALETTE.rust;
    ctx.font = '700 9px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(CLASSES[unit.classKey].glyph + ' ' + unit.hp, cx, y0 + 33);
  });
  ctx.textAlign = 'left';
}

export function drawCombatLog(ctx, state) {
  const y = BOARD_Y + 9 * TILE + 14;
  panel(ctx, BOARD_X - 8, y, COLS * TILE + 16, 40, PALETTE.ink);
  ctx.fillStyle = '#f4e6c4'; ctx.font = FONT_SMALL; ctx.textAlign = 'left';
  const lines = state.log.slice(-2);
  lines.forEach((line, i) => ctx.fillText('› ' + line.slice(0, 108), BOARD_X + 2, y + 17 + i * 16));
}

function drawUnitCard(ctx, state, x, y, w) {
  const unit = state.selected;
  panel(ctx, x, y, w, 96);
  if (!unit) {
    ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD; ctx.textAlign = 'left';
    ctx.fillText('Select a unit', x + 16, y + 34);
    ctx.font = FONT_BODY; ctx.fillStyle = PALETTE.inkSoft;
    wrapText(ctx, 'Click a teal-ringed hero. Teal tiles = move, coral dashes = weapon range. Tab cycles, Space ends turn.', x + 16, y + 58, w - 32, 19, 2);
    return;
  }
  const cls = CLASSES[unit.classKey];
  drawUnitFigure(ctx, unit, x + 46, y + 44, 34);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.ink; ctx.font = '700 21px Georgia';
  ctx.fillText(`${unit.name} — ${cls.name}`, x + 88, y + 30);
  ctx.font = '700 14.5px Verdana'; ctx.fillStyle = unit.side === 'player' ? PALETTE.tealDark : PALETTE.rust;
  ctx.fillText(`HP ${unit.hp}/${unit.maxHp}   Move ${unit.moveLeft}/${unit.move}   Range ${unit.minRange}-${unit.maxRange}   Dmg ${unit.dmg[0]}-${unit.dmg[1]}   Hit ${unit.hit}%`, x + 88, y + 52);
  ctx.font = FONT_SMALL; ctx.fillStyle = PALETTE.inkSoft;
  wrapText(ctx, cls.role + (unit.marked ? '  · MARKED' : '') + (unit.shielded ? '  · SHIELDED' : ''), x + 88, y + 72, w - 104, 16, 2);
}

function drawForecast(ctx, state, x, y, w) {
  const fc = state.forecast;
  panel(ctx, x, y, w, 186, '#fff3d6');
  ctx.textAlign = 'left';
  if (!fc) {
    ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD;
    ctx.fillText('Terrain changes the plan', x + 14, y + 26);
    ctx.font = FONT_SMALL; ctx.fillStyle = PALETTE.inkSoft;
    const rows = [
      ['Reeds / Fort', 'cover: -25% / -20% to be hit'],
      ['High ground ^', '+15% hit, +1 range for shooters'],
      ['Deep water ~', 'move cost 3, exposed +10%, 2 dmg/turn'],
      ['Oil barrel !', 'explodes 6 dmg in 3x3, chains'],
      ['Combos', 'Mark→Execute · Push→water · Flood→mine'],
    ];
    rows.forEach(([a, b], i) => {
      ctx.fillStyle = PALETTE.tealDark; ctx.font = '700 13.5px Verdana';
      ctx.fillText(a, x + 14, y + 52 + i * 24);
      ctx.fillStyle = PALETTE.ink; ctx.font = FONT_SMALL;
      ctx.fillText(b, x + 150, y + 52 + i * 24);
    });
    ctx.fillStyle = PALETTE.coralDark; ctx.font = '700 13.5px Verdana';
    ctx.fillText('Click a foe in coral range for a damage preview.', x + 14, y + 172);
    return;
  }
  const { attacker, target } = fc;
  ctx.fillStyle = PALETTE.coralDark; ctx.font = '700 20px Georgia';
  ctx.fillText(`DAMAGE PREVIEW — ${attacker.name.split(' ')[0]} → ${target.name}`, x + 14, y + 27);
  ctx.fillStyle = PALETTE.coralDark; ctx.font = '700 42px Verdana';
  ctx.fillText(`${fc.hit}%`, x + 14, y + 72);
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px Verdana';
  ctx.fillText(`hit · ${fc.dmgMin}-${fc.dmgMax} dmg · expected ${fc.expected}`, x + 118, y + 70);
  ctx.font = FONT_SMALL; ctx.fillStyle = PALETTE.inkSoft;
  let my = y + 88;
  for (const mod of fc.mods.slice(0, 5)) {
    ctx.fillText(`${mod.label}`, x + 16, my);
    ctx.textAlign = 'right';
    ctx.fillStyle = (typeof mod.value === 'number' && mod.value < 0) ? PALETTE.bad : PALETTE.good;
    ctx.fillText(typeof mod.value === 'number' ? (mod.value > 0 ? '+' + mod.value + '%' : mod.value + '%') : mod.value, x + w - 130, my);
    ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.inkSoft;
    my += 16;
  }
  ctx.font = '700 14px Verdana';
  ctx.fillStyle = fc.killChance > 0 ? PALETTE.good : PALETTE.inkSoft;
  ctx.fillText(`Kill chance ${fc.killChance}%  (target ${target.hp} HP)`, x + 14, y + 172);
  ctx.fillStyle = fc.counter ? PALETTE.bad : PALETTE.good;
  ctx.textAlign = 'right';
  ctx.fillText(fc.counter ? `⚠ Counter: ${fc.counterHit}% for ${fc.counterDmg[0]}-${fc.counterDmg[1]}` : 'No counterattack', x + w - 14, y + 172);
  ctx.textAlign = 'left';
}

export function drawBattlePanel(ctx, state) {
  const x = PANEL_X, y = BOARD_Y, w = PANEL_W;
  drawUnitCard(ctx, state, x, y, w);
  drawForecast(ctx, state, x, y + 104, w);
  const unit = state.selected;
  const by = y + 300;
  const bw = (w - 12) / 2;
  const canAct = unit && unit.side === 'player' && !unit.acted && state.phase === 'player' && !state.over;
  const ab = unit ? CLASSES[unit.classKey].abilities : [];
  const bh = 38, bgap = 44;
  drawButton(ctx, state, x, by, bw, bh, '1  ⚔ ATTACK', 'attackMode',
    { disabled: !canAct || unit.maxRange === 0, color: PALETTE.coral, active: state.mode === 'attack', font: '700 15px Verdana' });
  drawButton(ctx, state, x + bw + 12, by, bw, bh,
    ab[0] ? `2  ${ABILITIES[ab[0]].name}` : '2  —', 'ability',
    { disabled: !canAct || !ab[0] || !abilityReady(unit, ab[0]), data: ab[0], active: state.mode === 'ability' && state.abilityKey === ab[0], font: '700 15px Verdana' });
  drawButton(ctx, state, x, by + bgap, bw, bh,
    ab[1] ? `3  ${ABILITIES[ab[1]].name}` : '3  —', 'ability',
    { disabled: !canAct || !ab[1] || !abilityReady(unit, ab[1]), data: ab[1], active: state.mode === 'ability' && state.abilityKey === ab[1], font: '700 15px Verdana' });
  drawButton(ctx, state, x + bw + 12, by + bgap, bw, bh, '4  WAIT', 'wait', { disabled: !canAct, color: PALETTE.inkSoft, font: '700 15px Verdana' });
  if (state.forecast) {
    drawButton(ctx, state, x, by + bgap * 2, w, 40, '✓ CONFIRM ATTACK  (Enter)', 'confirmAttack', { color: PALETTE.coralDark, font: '700 19px Verdana' });
  } else if (state.mode === 'ability' && state.abilityKey) {
    panel(ctx, x, by + bgap * 2, w, 40, '#fff3d6');
    ctx.textAlign = 'left';
    const chain = COMBO_CHAINS[state.abilityKey];
    if (chain) {
      ctx.fillStyle = PALETTE.coralDark; ctx.font = '700 15px Verdana';
      ctx.fillText(chain, x + 12, by + bgap * 2 + 17);
      ctx.fillStyle = PALETTE.ink; ctx.font = FONT_SMALL;
      wrapText(ctx, ABILITIES[state.abilityKey].desc, x + 12, by + bgap * 2 + 34, w - 24, 16, 1);
    } else {
      ctx.fillStyle = PALETTE.ink; ctx.font = FONT_SMALL;
      wrapText(ctx, ABILITIES[state.abilityKey].desc, x + 12, by + bgap * 2 + 17, w - 24, 16, 2);
    }
  } else {
    panel(ctx, x, by + bgap * 2, w, 40, 'rgba(255,248,231,.9)');
    ctx.fillStyle = PALETTE.inkSoft; ctx.font = FONT_SMALL; ctx.textAlign = 'left';
    const hint = unit && unit.side === 'player'
      ? 'Teal = move · coral dashes = range · click foe = preview · U undo move'
      : 'Tab cycle hero · 1-4 actions · Esc cancel · Space end turn';
    ctx.fillText(hint, x + 12, by + bgap * 2 + 26);
  }
  drawButton(ctx, state, x, by + 134, w - 150, 46, 'END TURN  ⏎ Space', 'endTurn',
    { disabled: state.phase !== 'player' || state.over, color: PALETTE.coral, font: '700 20px Verdana' });
  drawButton(ctx, state, x + w - 138, by + 134, 138, 46, 'UNDO', 'undo',
    { disabled: !state.undoSnapshot, color: PALETTE.inkSoft, font: '700 15px Verdana' });
  // terrain legend strip: swatch + effect, readable at a glance
  const ly = by + 184;
  panel(ctx, x, ly, w, 28, 'rgba(255,248,231,.94)');
  const legend = [['#93c25c', 'Reeds −25%'], ['#eda83c', 'High +15%'], ['#0f7183', 'Deep water'],
    ['#b98a5e', 'Fort −20%'], ['#c65a33', 'Barrel !']];
  ctx.font = '700 12px Verdana'; ctx.textAlign = 'left';
  legend.forEach(([colr, label], i) => {
    const lx = x + 12 + i * 96;
    ctx.fillStyle = colr; roundRect(ctx, lx, ly + 6, 16, 16, 4); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = PALETTE.ink; ctx.fillText(label, lx + 20, ly + 18);
  });
  // telemetry strip
  const ty = by + 216;
  panel(ctx, x, ty, w, 26, PALETTE.ink);
  const dealt = state.units.filter((u) => u.side === 'player').reduce((s, u) => s + u.dealt, 0);
  const taken = state.units.filter((u) => u.side === 'player').reduce((s, u) => s + u.taken, 0);
  const foes = state.units.filter((u) => u.side === 'enemy' && u.hp > 0).length;
  ctx.fillStyle = '#f4e6c4'; ctx.font = '700 13.5px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(`TELEMETRY  dealt ${dealt} · taken ${taken} · foes left ${foes} · mines ${state.mines.filter((m) => m.armed).length}`, x + w / 2, ty + 18);
  ctx.textAlign = 'left';
  drawScaleBadges(ctx, x, by + 246, w, 36);
}

// ---------- Campaign screen ----------
export function drawCampaign(ctx, state) {
  const x = 16, y = 108, w = 800, h = 558;
  panel(ctx, x, y, w, h, '#cfe8dd');
  // sea + drowned coastline
  ctx.save();
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 9); ctx.clip();
  ctx.fillStyle = '#7fc8bc'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#e9d6a4';
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + 560, y);
  ctx.bezierCurveTo(x + 700, y + 120, x + 430, y + 210, x + 560, y + 320);
  ctx.bezierCurveTo(x + 660, y + 410, x + 380, y + 470, x + 430, y + h);
  ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 14; i++) {
    const wx = x + 600 + (i % 4) * 48, wy = y + 40 + i * 38;
    ctx.beginPath(); ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 12, wy - 7, wx + 24, wy);
    ctx.quadraticCurveTo(wx + 36, wy + 7, wx + 48, wy); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.tealDark; ctx.font = 'italic 700 20px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('the drowned coast', x + 688, y + 462);
  // mission path: white underlay so the route pops off land and sea
  for (const [colr, lw] of [['rgba(255,248,231,.9)', 8], [PALETTE.coralDark, 4]]) {
    ctx.strokeStyle = colr; ctx.lineWidth = lw; ctx.setLineDash([9, 7]); ctx.lineCap = 'round';
    ctx.beginPath();
    MISSIONS.forEach((m, i) => { const px = x + m.x * 0.92, py = y + m.y; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  MISSIONS.forEach((m) => {
    const px = x + m.x * 0.92, py = y + m.y;
    const done = state.save.completed.includes(m.id);
    const locked = m.id > state.save.unlocked;
    const current = m.id === state.save.unlocked && !done;
    const selected = state.selectedMission === m.id;
    const fin = m.id === 14;
    const r = fin ? 31 : selected ? 26 : 22;
    ctx.beginPath(); ctx.arc(px, py + 3, r, 0, 7);
    ctx.fillStyle = 'rgba(40,26,8,.3)'; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, r, 0, 7);
    ctx.fillStyle = fin ? '#5e548e' : done ? '#2e9e4f' : locked ? '#a89a7d' : current ? PALETTE.coral : '#f0a832';
    ctx.fill();
    ctx.strokeStyle = fin ? PALETTE.mustard : selected ? PALETTE.ink : '#fff8e7';
    ctx.lineWidth = fin ? 4.5 : selected ? 4.5 : 3.5; ctx.stroke();
    if (current) { ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, 31, 0, 7); ctx.stroke(); }
    if (fin) {
      // tide-gate arch icon: two pillars + lintel + wave
      ctx.fillStyle = '#fff8e7';
      ctx.fillRect(px - 14, py - 6, 7, 20); ctx.fillRect(px + 7, py - 6, 7, 20);
      ctx.fillRect(px - 17, py - 14, 34, 8);
      ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px - 9, py + 8);
      ctx.quadraticCurveTo(px - 3, py + 2, px + 3, py + 8);
      ctx.quadraticCurveTo(px + 7, py + 12, px + 11, py + 8); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.font = '700 19px Verdana'; ctx.textAlign = 'center';
      ctx.fillText(done ? '✓' : locked ? '🔒' : String(m.id), px, py + 7);
    }
    ctx.font = '700 13px Verdana'; ctx.fillStyle = PALETTE.ink;
    const labelLeft = m.id % 2 === 0 || m.id >= 12;
    const lx = px + (labelLeft ? -(r + 7) : r + 7);
    ctx.textAlign = labelLeft ? 'right' : 'left';
    ctx.fillText(m.name, lx, py - 2);
    if (fin) {
      ctx.font = '700 13.5px Verdana'; ctx.fillStyle = PALETTE.coralDark;
      ctx.fillText('★ FINAL: THE TIDE-GATE ★', lx, py + 14);
      ctx.font = '11.5px Verdana'; ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(`${m.objective} · ${m.reward} salvage`, lx, py + 29);
    } else {
      ctx.font = '11.5px Verdana'; ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(`${m.objective} · ${m.reward} salvage`, lx, py + 13);
    }
    if (!locked) state.buttons.push({ x: px - 24, y: py - 24, w: 48, h: 48, action: 'selectMission', data: m.id });
  });
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,248,231,.88)'; roundRect(ctx, x + 12, y + 8, 512, 42, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 27px Georgia';
  ctx.fillText('CAMPAIGN MAP — 14 causeways', x + 22, y + 38);
  const mission = MISSIONS[state.selectedMission - 1];
  panel(ctx, x + 14, y + h - 74, w - 28, 60, PALETTE.ink);
  ctx.fillStyle = PALETTE.mustard; ctx.font = '700 17px Verdana';
  ctx.fillText(`Mission ${mission.id}: ${mission.name} — ${mission.objective.toUpperCase()} · reward ${mission.reward} salvage`, x + 28, y + h - 46);
  ctx.fillStyle = '#f4e6c4'; ctx.font = FONT_BODY;
  ctx.fillText(mission.brief, x + 28, y + h - 24);

  // right column: squad cards + ledger + start
  const rx = 832, rw = 432;
  panel(ctx, rx, y, rw, 330);
  ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD; ctx.textAlign = 'left';
  ctx.fillText('YOUR COMPANY — 6 classes', rx + 14, y + 26);
  Object.entries(CLASSES).filter(([k]) => k !== 'cart').forEach(([key, cls], i) => {
    const cy = y + 62 + i * 48;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(23,126,122,.09)'; roundRect(ctx, rx + 8, cy - 26, rw - 16, 46, 8); ctx.fill(); }
    drawUnitFigure(ctx, { classKey: key, side: 'player' }, rx + 36, cy - 7, 20);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ink; ctx.font = '700 16px Verdana';
    ctx.fillText(cls.name, rx + 68, cy - 8);
    ctx.font = FONT_TINY; ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`HP ${cls.hp} · Move ${cls.move} · Range ${cls.minRange}-${cls.maxRange} · ${cls.abilities.map((a) => ABILITIES[a].name).join(' + ')}`, rx + 68, cy + 8);
  });
  panel(ctx, rx, y + 342, rw, 128, '#fff3d6');
  ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD;
  ctx.fillText('MISSION LEDGER', rx + 14, y + 368);
  ctx.font = FONT_SMALL; ctx.fillStyle = PALETTE.inkSoft;
  state.save.ledger.slice(-5).forEach((line, i) =>
    ctx.fillText('› ' + line.slice(0, 58), rx + 14, y + 390 + i * 17));
  drawButton(ctx, state, rx, y + 482, rw, 62, `⚔  START MISSION ${mission.id}: ${mission.name}`, 'startMission',
    { color: PALETTE.coral, font: '700 19px Verdana', data: mission.id });
  drawScaleBadges(ctx, 16, 674, 1248, 38);
}

// ---------- Upgrade / victory screen ----------
export function drawUpgrade(ctx, state) {
  const x = 16, y = 108, w = 800, h = 558;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  if (state.lastResult) {
    if (state.lastResult.won) {
      ctx.fillStyle = PALETTE.ink; roundRect(ctx, x + 12, y + 10, w - 24, 52, 10); ctx.fill();
      ctx.strokeStyle = PALETTE.mustard; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = state.lastResult.won ? PALETTE.mustard : PALETTE.bad;
    ctx.font = '700 38px Georgia';
    ctx.fillText(state.lastResult.won ? '★ VICTORY — causeway retaken!' : 'The tide wins this time…', x + 24, y + 48);
    ctx.fillStyle = PALETTE.inkSoft; ctx.font = FONT_BODY;
    ctx.fillText(state.lastResult.reason + (state.lastResult.won ? `  +${state.lastResult.reward} salvage banked.` : ''), x + 20, y + 80);
  } else {
    ctx.fillStyle = PALETTE.ink; ctx.font = '700 30px Georgia';
    ctx.fillText('Upgrade the company', x + 20, y + 44);
  }
  ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD;
  ctx.fillText(`Spend salvage (${state.save.salvage} in hand) — upgrades apply every mission`, x + 20, y + 104);
  Object.entries(CLASSES).filter(([k]) => k !== 'cart').forEach(([key, cls], i) => {
    const cy = y + 136 + i * 66;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(233,180,76,.18)'; roundRect(ctx, x + 12, cy - 28, w - 24, 62, 9); ctx.fill(); }
    drawUnitFigure(ctx, { classKey: key, side: 'player' }, x + 50, cy - 2, 24);
    ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px Verdana'; ctx.textAlign = 'left';
    ctx.fillText(cls.name, x + 94, cy - 6);
    const up = state.save.upgrades[key] || {};
    ctx.font = FONT_SMALL; ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`HP ${cls.hp + (up.hp || 0) * 4} · Move ${cls.move + (up.move || 0)} · Dmg ${cls.dmg[0] + (up.dmg || 0)}-${cls.dmg[1] + (up.dmg || 0)}`, x + 94, cy + 14);
    UPGRADE_KINDS.forEach((kind, j) => {
      const level = up[kind.key] || 0;
      const bx = x + 330 + j * 152;
      drawButton(ctx, state, bx, cy - 24, 142, 50,
        `${kind.label}  ${'●'.repeat(level)}${'○'.repeat(kind.max - level)}\n${level >= kind.max ? 'MAX' : kind.cost + ' salvage'}`,
        'buyUpgrade', { data: { classKey: key, kind: kind.key },
          disabled: level >= kind.max || state.save.salvage < kind.cost,
          color: PALETTE.teal, font: '700 14px Verdana' });
    });
  });

  const rx = 832, rw = 432;
  panel(ctx, rx, y, rw, 196, '#fff3d6');
  ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD; ctx.textAlign = 'left';
  ctx.fillText('SAVED SQUAD BUILDS', rx + 14, y + 28);
  for (let slot = 0; slot < 3; slot++) {
    const by = y + 44 + slot * 50;
    ctx.font = '700 15px Verdana'; ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'left';
    const saved = state.save.builds[slot];
    const summary = saved ? Object.entries(saved).map(([k, up]) =>
      `${CLASSES[k].name} ${Object.entries(up).map(([kind, lvl]) => `+${lvl} ${kind}`).join(' ')}`).join(', ') : '';
    ctx.fillText(`Build ${'ABC'[slot]}${saved ? ' ✓' : ' — empty'}`, rx + 14, by + 24);
    if (summary) {
      ctx.font = FONT_TINY; ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(summary.slice(0, 34), rx + 14, by + 40);
    }
    drawButton(ctx, state, rx + 196, by, 104, 38, 'SAVE', 'saveBuild', { data: slot, font: '700 14px Verdana' });
    drawButton(ctx, state, rx + 310, by, 104, 38, 'LOAD', 'loadBuild',
      { data: slot, disabled: !state.save.builds[slot], color: PALETTE.inkSoft, font: '700 14px Verdana' });
  }
  panel(ctx, rx, y + 208, rw, 196);
  ctx.fillStyle = PALETTE.ink; ctx.font = FONT_HEAD; ctx.textAlign = 'left';
  ctx.fillText('BATTLE TELEMETRY', rx + 14, y + 234);
  ctx.font = FONT_SMALL; ctx.fillStyle = PALETTE.inkSoft;
  const rows = (state.lastTelemetry && state.lastTelemetry.length) ? state.lastTelemetry : [
    'No battle yet this session.', 'Win a mission and per-unit damage,', 'shots and hit-rate land here.'];
  rows.slice(0, 8).forEach((line, i) => ctx.fillText(line, rx + 14, y + 258 + i * 18));
  panel(ctx, rx, y + 416, rw, 62, PALETTE.ink);
  ctx.fillStyle = '#f4e6c4'; ctx.font = FONT_SMALL; ctx.textAlign = 'left';
  state.save.ledger.slice(-3).forEach((line, i) =>
    ctx.fillText('› ' + line.slice(0, 56), rx + 14, y + 438 + i * 17));
  const nextId = Math.min(14, state.save.unlocked);
  drawButton(ctx, state, rx, y + 490, rw, 56, `⚔  NEXT: MISSION ${nextId} — ${MISSIONS[nextId - 1].name}`, 'startMission',
    { color: PALETTE.coral, font: '700 17px Verdana', data: nextId });
  drawButton(ctx, state, x + 20, y + h - 58, 240, 44, '← CAMPAIGN MAP', 'toCampaign', { color: PALETTE.inkSoft });
  drawScaleBadges(ctx, 16, 674, 1248, 38);
}
