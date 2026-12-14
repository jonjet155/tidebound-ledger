// Tidebound Ledger — boot, battle state machine, turn flow, screenshot staging.
// Screens: campaign map -> battle -> victory/upgrade -> next mission.
import { VIEW_W, VIEW_H, manhattan } from './config.js';
import { makeRng, hashSeed } from './rng.js';
import { buildMap, reachableTiles, tilesInRange, lineTiles } from './terrain.js';
import { CLASSES, spawnSquad, spawnEnemies, makeUnit, unitAt, living } from './units.js';
import { MISSIONS, checkBattleEnd } from './campaign.js';
import { canAttack, effectiveRange, forecastAttack, resolveAttack, applyDamage, triggerMine } from './combat.js';
import { ABILITIES, abilityReady, resolveAbility } from './abilities.js';
import { runEnemyActivation } from './ai.js';
import { loadSave, buyUpgrade, saveBuild, loadBuild, recordVictory } from './save.js';
import { drawParchment, drawBoard, panel } from './render-board.js';
import { drawTopBar, drawTurnOrder, drawCombatLog, drawBattlePanel, drawCampaign, drawUpgrade, drawButton } from './render-hud.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

const state = {
  screen: 'campaign', save: loadSave(), selectedMission: 1,
  mission: MISSIONS[0], map: [], units: [], turn: 1, phase: 'player',
  selected: null, mode: 'move', abilityKey: null, forecast: null,
  moveTiles: [], attackTiles: [], abilityTiles: [], hover: null,
  log: [], floaters: [], mines: [], floods: [], gateHp: 18, over: false,
  undoSnapshot: null, buttons: [], lastResult: null, lastTelemetry: [],
  rng: makeRng(seed),
};
state.selectedMission = Math.min(14, state.save.unlocked);
state.onMine = (mine, victim) => triggerMine(state, mine, victim);
state.checkEnd = () => checkBattleEnd(state);

function logLine(text) { state.log.push(text); if (state.log.length > 40) state.log.shift(); }

function startMission(id) {
  const mission = MISSIONS[id - 1];
  state.mission = mission;
  state.selectedMission = id;
  state.map = buildMap(mission);
  state.units = [...spawnSquad(state.save.upgrades), ...spawnEnemies(mission)];
  if (mission.objective === 'escort') state.units.push(makeUnit('cart', 'player', 0, 4));
  state.turn = 1; state.phase = 'player'; state.over = false;
  state.gateHp = 18; state.mines = []; state.floods = []; state.floaters = [];
  state.forecast = null; state.mode = 'move'; state.abilityKey = null; state.undoSnapshot = null;
  state.rng = makeRng(seed * 1000 + id * 17);
  state.log = [
    `Mission ${id}: ${mission.name} — ${mission.brief}`,
    'Teal tiles move, coral dashes are weapon range. Click a foe to preview damage.',
  ];
  state.screen = 'battle';
  selectUnit(living(state.units, 'player').find((u) => u.classKey !== 'cart'));
}

function refreshOverlays() {
  const unit = state.selected;
  state.moveTiles = []; state.attackTiles = []; state.abilityTiles = [];
  if (!unit || unit.hp <= 0 || state.phase !== 'player' || state.over) return;
  if (unit.side === 'player' && !unit.acted) {
    state.moveTiles = reachableTiles(state.map, unit, state.units).tiles
      .filter((t) => !(t.col === unit.col && t.row === unit.row));
  }
  const range = effectiveRange(state.map, unit);
  if (unit.maxRange > 0) state.attackTiles = tilesInRange(unit.col, unit.row, range.min, range.max);
  if (state.mode === 'ability' && state.abilityKey) {
    const def = ABILITIES[state.abilityKey];
    if (def.target !== 'self') state.abilityTiles = tilesInRange(unit.col, unit.row, def.target === 'tile' && state.abilityKey === 'plantMine' ? 1 : 0, def.range);
    if (state.abilityKey === 'flood' && state.hover) {
      state.abilityTiles = [];
      for (let r = state.hover.row - 1; r <= state.hover.row + 1; r++)
        for (let c = state.hover.col - 1; c <= state.hover.col + 1; c++)
          if (c >= 0 && r >= 0 && c < 12 && r < 9) state.abilityTiles.push({ col: c, row: r });
    }
    if (state.abilityKey === 'pierceLine' && state.hover)
      state.abilityTiles = lineTiles(unit, state.hover, 3);
  }
}

function selectUnit(unit) {
  state.selected = unit || null;
  state.forecast = null;
  if (state.mode !== 'ability') state.mode = 'move';
  refreshOverlays();
}

function afterAction(unit) {
  unit.acted = true;
  state.forecast = null; state.mode = 'move'; state.abilityKey = null; state.undoSnapshot = null;
  if (checkOver()) return;
  const next = living(state.units, 'player').find((u) => !u.acted);
  if (next) selectUnit(next); else { refreshOverlays(); logLine('All heroes acted — END TURN when ready.'); }
}

function checkOver() {
  const end = checkBattleEnd(state);
  if (!end.over || state.over) return end.over;
  state.over = true;
  state.lastTelemetry = living(state.units, 'player').concat(state.units.filter((u) => u.side === 'player' && u.hp <= 0))
    .filter((u) => u.classKey !== 'cart')
    .map((u) => `${CLASSES[u.classKey].name.padEnd(11)} dealt ${u.dealt} · taken ${u.taken} · shots ${u.hits}/${u.shots}${u.shots ? ' (' + Math.round(u.hits / u.shots * 100) + '%)' : ''}`);
  state.lastResult = { won: end.won, reason: end.reason, reward: end.won ? state.mission.reward : 0 };
  if (end.won) recordVictory(state.save, state.mission);
  logLine(end.won ? `VICTORY — ${end.reason}` : `DEFEAT — ${end.reason}`);
  refreshOverlays();
  return true;
}

function moveSelectedTo(col, row) {
  const unit = state.selected;
  const tile = state.moveTiles.find((t) => t.col === col && t.row === row);
  if (!tile) return false;
  state.undoSnapshot = { unit, col: unit.col, row: unit.row, moveLeft: unit.moveLeft };
  unit.col = col; unit.row = row; unit.moveLeft -= tile.cost;
  const mine = state.mines.find((m) => m.armed && m.col === col && m.row === row);
  if (mine) triggerMine(state, mine, unit);
  const ground = state.map[row][col];
  logLine(`${unit.name} moves to ${'ABCDEFGHIJKL'[col]}${row + 1}${ground === '^' ? ' — high ground, +15% hit!' : ground === 'r' ? ' — reed cover.' : ground === '~' ? ' — deep water, exposed!' : '.'}`);
  state.forecast = null;
  if (!checkOver()) refreshOverlays();
  return true;
}

function previewAttack(target) {
  const unit = state.selected;
  if (!unit || !canAttack(state.map, unit, target)) return false;
  state.forecast = { attacker: unit, target, ...forecastAttack(state, unit, target) };
  return true;
}

function confirmAttack() {
  const fc = state.forecast;
  if (!fc || state.phase !== 'player') return;
  const { attacker, target } = fc;
  if (target.isGate) {
    const dmg = state.rng.int(attacker.dmg[0], attacker.dmg[1]);
    state.gateHp -= dmg;
    state.floaters.push({ col: target.col, row: target.row, text: `GATE -${dmg} HP`, color: '#5e548e', t: 0 });
    logLine(`${attacker.name} cracks the tide-gate for ${dmg} (${Math.max(0, state.gateHp)}/18 left).`);
  } else {
    resolveAttack(state, attacker, target);
  }
  afterAction(attacker);
}

function useAbilitySlot(slot) {
  const unit = state.selected;
  if (!unit || unit.side !== 'player' || unit.acted) return;
  const key = CLASSES[unit.classKey].abilities[slot];
  if (key) armAbility(key);
}
function armAbility(key) {
  const unit = state.selected;
  if (!unit || !abilityReady(unit, key)) { logLine('That ability is still cooling down.'); return; }
  const def = ABILITIES[key];
  if (def.target === 'self') {
    resolveAbility(state, unit, key, unit);
    if (key === 'dash') { refreshOverlays(); return; } // dash keeps the activation
    afterAction(unit);
    return;
  }
  state.mode = 'ability'; state.abilityKey = key; state.forecast = null;
  logLine(`${def.name}: ${def.desc}`);
  refreshOverlays();
}

function applyAbilityAt(col, row) {
  const unit = state.selected;
  const key = state.abilityKey;
  const def = ABILITIES[key];
  if (manhattan(unit, { col, row }) > def.range) { logLine(`${def.name} reaches ${def.range} tiles.`); return; }
  const occupant = unitAt(state.units, col, row);
  let target = { col, row };
  if (def.target === 'enemy') {
    if (!occupant || occupant.side === unit.side) { logLine('Pick an enemy in the mustard brackets.'); return; }
    target = occupant;
  } else if (def.target === 'ally') {
    if (!occupant || occupant.side !== unit.side) { logLine('Pick an ally to mend.'); return; }
    target = occupant;
  }
  resolveAbility(state, unit, key, target);
  afterAction(unit);
}

function clickTile(col, row) {
  if (state.phase !== 'player' || state.over) return;
  const occupant = unitAt(state.units, col, row);
  if (state.mode === 'ability' && state.abilityKey) { applyAbilityAt(col, row); return; }
  const unit = state.selected;
  // Clicking a foe in range previews; clicking again confirms.
  if (unit && occupant && occupant.side === 'enemy' && !unit.acted) {
    if (state.forecast && state.forecast.target === occupant) { confirmAttack(); return; }
    if (previewAttack(occupant)) return;
    logLine(`${occupant.name} is out of ${unit.name}'s range — move closer (teal tiles).`);
    selectUnit(occupant); return;
  }
  if (state.map[row][col] === 'G' && unit && !unit.acted && state.mission.objective === 'gate') {
    const gate = { isGate: true, name: 'Tide-Gate', col, row, hp: state.gateHp, maxHp: 18, marked: 0, shielded: 0, side: 'enemy', minRange: 0, maxRange: 0, dmg: [0, 0], hit: 0 };
    if (canAttack(state.map, unit, gate)) {
      if (state.forecast && state.forecast.target.isGate) { confirmAttack(); return; }
      state.forecast = { attacker: unit, target: gate, ...forecastAttack(state, unit, gate, { noCounter: true }) };
      return;
    }
  }
  if (occupant && occupant.side === 'player') { state.mode = 'move'; selectUnit(occupant); return; }
  if (occupant && occupant.side === 'enemy') { selectUnit(occupant); return; }
  if (unit && unit.side === 'player' && !unit.acted) moveSelectedTo(col, row);
}

function endTurn() {
  if (state.phase !== 'player' || state.over) return;
  state.phase = 'enemy'; state.forecast = null; state.mode = 'move';
  logLine(`— Rustbound turn ${state.turn} —`);
  refreshOverlays();
  const foes = living(state.units, 'enemy');
  let i = 0;
  const step = () => {
    if (state.over) return;
    if (i < foes.length) {
      const foe = foes[i++];
      if (foe.hp > 0) { state.selected = foe; runEnemyActivation(state, foe); }
      if (checkOver()) return;
      setTimeout(step, 420);
      return;
    }
    startPlayerTurn();
  };
  setTimeout(step, 350);
}

function startPlayerTurn() {
  state.turn++;
  // Hazards tick: deep water bites, floods recede, marks/shields fade.
  for (const unit of living(state.units)) {
    if (state.map[unit.row][unit.col] === '~') {
      applyDamage(state, null, unit, 2, 'DROWNING -2');
      logLine(`${unit.name} takes 2 drowning damage in deep water.`);
    }
    if (unit.marked > 0) unit.marked--;
    if (unit.shielded > 0) unit.shielded--;
    unit.braced = false;
    for (const k of Object.keys(unit.cooldowns)) if (unit.cooldowns[k] > 0) unit.cooldowns[k]--;
  }
  state.floods = state.floods.filter((f) => {
    if (--f.turns <= 0) { if (state.map[f.row][f.col] === '~') state.map[f.row][f.col] = f.was; return false; }
    return true;
  });
  for (const unit of living(state.units, 'player')) { unit.acted = false; unit.moveLeft = unit.move; }
  state.phase = 'player';
  if (checkOver()) return;
  logLine(`— Your turn ${state.turn}. Position, mark, then strike. —`);
  selectUnit(living(state.units, 'player').find((u) => !u.acted));
}

function handleAction(action, data) {
  if (action === 'startMission') startMission(data || state.selectedMission);
  else if (action === 'selectMission') state.selectedMission = data;
  else if (action === 'toCampaign') { state.screen = 'campaign'; state.selectedMission = Math.min(14, state.save.unlocked); }
  else if (action === 'toUpgrade') state.screen = 'upgrade';
  else if (action === 'buyUpgrade') buyUpgrade(state.save, data.classKey, data.kind);
  else if (action === 'saveBuild') saveBuild(state.save, data);
  else if (action === 'loadBuild') loadBuild(state.save, data);
  else if (action === 'endTurn') endTurn();
  else if (action === 'confirmAttack') confirmAttack();
  else if (action === 'attackMode') { state.mode = 'attack'; logLine('Click a foe in coral range to preview the shot.'); refreshOverlays(); }
  else if (action === 'ability') armAbility(data);
  else if (action === 'wait' && state.selected) { logLine(`${state.selected.name} waits, watching the tide.`); afterAction(state.selected); }
  else if (action === 'undo' && state.undoSnapshot) {
    const snap = state.undoSnapshot;
    snap.unit.col = snap.col; snap.unit.row = snap.row; snap.unit.moveLeft = snap.moveLeft;
    state.undoSnapshot = null; state.forecast = null;
    logLine(`${snap.unit.name} steps back — move undone.`);
    refreshOverlays();
  }
}

// ---------- Screenshot staging (real game states, seeded) ----------
function stageBattleBase() {
  state.save = { unlocked: 7, completed: [1, 2, 3, 4, 5, 6], salvage: 340,
    upgrades: { bulwark: { hp: 1 }, marksman: { dmg: 1 } }, builds: [null, null, null],
    ledger: state.save.ledger };
  startMission(5);
  const byClass = (side, key) => state.units.find((u) => u.side === side && u.classKey === key);
  const place = (unit, col, row, hp) => { if (unit) { unit.col = col; unit.row = row; if (hp) unit.hp = hp; } };
  place(byClass('player', 'bulwark'), 5, 4); place(byClass('player', 'lancer'), 4, 4);
  place(byClass('player', 'tidecaller'), 3, 5); place(byClass('player', 'sapper'), 4, 6);
  place(byClass('player', 'marksman'), 3, 2); place(byClass('player', 'runner'), 6, 6);
  const foes = living(state.units, 'enemy');
  const spots = [[8, 4], [9, 2], [10, 5], [8, 7], [10, 1], [9, 6], [11, 4]];
  foes.forEach((foe, i) => place(foe, spots[i][0], spots[i][1], foe.maxHp - (i * 3) % 9));
  state.turn = 3;
  living(state.units, 'player').forEach((u, i) => { u.dealt = 9 + i * 3; u.taken = 3 + i * 2; u.shots = 3; u.hits = 2; });
  state.mines = [{ col: 7, row: 5, armed: true, side: 'player' }, { col: 7, row: 6, armed: true, side: 'player' }];
  return { byClass, foes };
}

function stageShot(name) {
  if (name === 'campaign') {
    state.save = { unlocked: 7, completed: [1, 2, 3, 4, 5, 6], salvage: 340,
      upgrades: { bulwark: { hp: 1 } }, builds: [null, null, null],
      ledger: ['Mission 6 Gate of Brine won: +140 salvage.', 'Upgraded bulwark: +4 HP for 40 salvage.',
        'Mission 5 Barrel Yard won: +110 salvage.', 'Saved squad build A to the ledger.',
        'The Rustbound toll ends at the Heart.'] };
    state.screen = 'campaign'; state.selectedMission = 7;
  } else if (name === 'cover') {
    const { byClass, foes } = stageBattleBase();
    const marksman = byClass('player', 'marksman');
    const target = foes[1]; target.col = 8; target.row = 2; target.marked = 2; target.hp = 9; target.name = 'Rust Marksman';
    byClass('player', 'bulwark').shielded = 2;
    byClass('player', 'lancer').shielded = 2;
    state.log = [
      'Pippa Gale MISS — reed cover -25% vs Rust Marksman (rolled 71 vs 63%).',
      'Ivo Lark marks the Rust Marksman — +20% to be hit. Execute preview open:',
    ];
    state.floaters = [
      { col: 8, row: 7, text: 'MISS — reed cover -25%', color: '#46545e', t: 0.15 },
      { col: 5, row: 4, text: 'SHIELD WALL -20%', color: '#177e7a', t: 0.1 },
    ];
    selectUnit(marksman);
    previewAttack(target);
  } else if (name === 'ability') {
    const { byClass, foes } = stageBattleBase();
    const tide = byClass('player', 'tidecaller');
    tide.col = 5; tide.row = 5;
    foes[0].col = 8; foes[0].row = 4; foes[3].col = 8; foes[3].row = 6; foes[5].col = 9; foes[5].row = 5;
    state.mines = [{ col: 8, row: 5, armed: true, side: 'player' }];
    state.log = [
      'Kit Ashby plants a mine in the chokepoint. Now flood it:',
      'Sella Marrow — Flood Tile: 3x3 deep water, detonates the mine chain!',
    ];
    state.floaters = [{ col: 8, row: 5, text: 'MINE + FLOOD = CHAIN', color: '#e4572e', t: 0.1 }];
    selectUnit(tide);
    state.mode = 'ability'; state.abilityKey = 'flood';
    state.hover = { col: 8, row: 5 };
    refreshOverlays();
  } else if (name === 'upgrade') {
    state.save = { unlocked: 7, completed: [1, 2, 3, 4, 5, 6], salvage: 340,
      upgrades: { bulwark: { hp: 2, move: 1 }, lancer: { dmg: 1 }, marksman: { dmg: 2, hp: 1 }, runner: { move: 1 } },
      builds: [{ bulwark: { hp: 2 } }, null, null],
      ledger: ['Mission 6 Gate of Brine won: +140 salvage.', 'Upgraded marksman: +1 Damage for 60 salvage.',
        'Saved squad build A to the ledger.'] };
    state.lastResult = { won: true, reason: 'The tide-gate breaks. The coast breathes.', reward: 140 };
    state.lastTelemetry = [
      'Bulwark     dealt 21 · taken 14 · shots 3/3 (100%)',
      'Lancer      dealt 18 · taken 6 · shots 3/4 (75%)',
      'Tidecaller  dealt 12 · taken 4 · shots 2/3 (67%)',
      'Sapper      dealt 19 · taken 8 · shots 2/2 (100%)',
      'Marksman    dealt 27 · taken 3 · shots 4/5 (80%)',
      'Runner      dealt 16 · taken 9 · shots 3/3 (100%)',
    ];
    state.screen = 'upgrade';
  }
}

// ---------- Render loop ----------
function draw() {
  state.buttons = [];
  drawParchment(ctx, VIEW_W, VIEW_H);
  drawTopBar(ctx, state);
  if (state.screen === 'battle') {
    drawTurnOrder(ctx, state);
    drawBoard(ctx, state);
    drawBattlePanel(ctx, state);
    drawCombatLog(ctx, state);
    if (state.over) {
      panel(ctx, 300, 300, 680, 150, 'rgba(255,248,231,.97)');
      ctx.textAlign = 'center';
      ctx.fillStyle = state.lastResult.won ? '#2e933c' : '#c0392b';
      ctx.font = '700 42px Georgia';
      ctx.fillText(state.lastResult.won ? '★ VICTORY ★' : 'DEFEAT', 640, 356);
      ctx.fillStyle = '#22303a'; ctx.font = '17px Verdana';
      ctx.fillText(state.lastResult.reason, 640, 386);
      drawButton(ctx, state, 470, 398, 340, 42, 'COMPANY LEDGER → UPGRADES', 'toUpgrade', { color: '#e4572e' });
      ctx.textAlign = 'left';
    }
  } else if (state.screen === 'campaign') {
    drawCampaign(ctx, state);
    ctx.fillStyle = '#46545e'; ctx.font = '13px Verdana'; ctx.textAlign = 'left';
    ctx.fillText('Click a numbered causeway, then START MISSION.  Keyboard: Enter starts.  Every mission ends — rout, hold, escort, or break the gate.', 18, 700);
  } else {
    drawUpgrade(ctx, state);
  }
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  for (const f of state.floaters) f.t += dt * 0.55;
  state.floaters = state.floaters.filter((f) => f.t < 1.6);
  draw();
  requestAnimationFrame(frame);
}

const game = {
  state, handleAction, clickTile, useAbilitySlot, startMission,
  setHover(tile) { state.hover = tile; if (state.mode === 'ability') refreshOverlays(); },
  cancelMode() { state.mode = 'move'; state.abilityKey = null; state.forecast = null; refreshOverlays(); },
  cycleUnit() {
    const ready = living(state.units, 'player').filter((u) => !u.acted);
    if (!ready.length) return;
    const idx = ready.indexOf(state.selected);
    selectUnit(ready[(idx + 1) % ready.length]);
  },
};
attachInput(canvas, game);
window.__tidebound = game;

const shot = params.get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
