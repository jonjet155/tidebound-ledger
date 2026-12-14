// Headless playtest: greedy player vs Rustbound AI over full missions.
// Proves missions can be won and lost, AI takes turns, abilities resolve,
// and the forecast/miss-reason maths explain themselves. Run: node tools/playtest.mjs
import { makeRng } from '../game/src/rng.js';
import { buildMap, reachableTiles } from '../game/src/terrain.js';
import { spawnSquad, spawnEnemies, makeUnit, living } from '../game/src/units.js';
import { MISSIONS, checkBattleEnd } from '../game/src/campaign.js';
import { canAttack, forecastAttack, missReason, resolveAttack, triggerMine } from '../game/src/combat.js';
import { resolveAbility } from '../game/src/abilities.js';
import { runEnemyPhase } from '../game/src/ai.js';
import { manhattan } from '../game/src/config.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures++;
}
function freshState(mission, seed) {
  const state = {
    mission, map: buildMap(mission),
    units: [...spawnSquad({}), ...spawnEnemies(mission)],
    turn: 1, gateHp: 18, mines: [], floods: [], floaters: [], log: [],
    rng: makeRng(seed),
  };
  if (mission.objective === 'escort') state.units.push(makeUnit('cart', 'player', 0, 4));
  state.onMine = (mine, victim) => triggerMine(state, mine, victim);
  state.checkEnd = () => checkBattleEnd(state);
  return state;
}
function greedyPlayerTurn(state) {
  for (const unit of living(state.units, 'player')) {
    if (checkBattleEnd(state).over) return;
    if (unit.classKey === 'cart') { // drive east toward the beacon
      const reach = reachableTiles(state.map, unit, state.units).tiles;
      const best = reach.sort((a, b) => (b.col - a.col) || Math.abs(a.row - 4) - Math.abs(b.row - 4))[0];
      if (best) { unit.col = best.col; unit.row = best.row; }
      continue;
    }
    const foes = living(state.units, 'enemy');
    if (!foes.length) return;
    // Marksman marks first, tidecaller mends the hurt: combos in the sim too.
    if (unit.classKey === 'marksman') {
      const t = foes.find((f) => f.marked === 0 && manhattan(unit, f) <= 5);
      if (t) { resolveAbility(state, unit, 'mark', t); continue; }
    }
    const target = foes.slice().sort((a, b) => a.hp - b.hp)[0];
    const reach = reachableTiles(state.map, unit, state.units).tiles;
    let best = { col: unit.col, row: unit.row };
    let bestScore = -1e9;
    for (const tile of reach) {
      const probe = { ...unit, col: tile.col, row: tile.row };
      let score = -manhattan(tile, target) * 3;
      if (canAttack(state.map, probe, target)) score += 100 + forecastAttack(state, probe, target).expected * 4;
      if (state.map[tile.row][tile.col] === 'r' || state.map[tile.row][tile.col] === 'F') score += 8;
      if (state.map[tile.row][tile.col] === '~') score -= 25;
      if (score > bestScore) { bestScore = score; best = tile; }
    }
    unit.col = best.col; unit.row = best.row;
    const mine = state.mines.find((m) => m.armed && m.col === unit.col && m.row === unit.row);
    if (mine) triggerMine(state, mine, unit);
    if (unit.hp <= 0) continue;
    const inRange = living(state.units, 'enemy').filter((f) => canAttack(state.map, unit, f))
      .sort((a, b) => a.hp - b.hp)[0];
    if (state.mission.objective === 'gate') {
      let gateTile = null;
      state.map.forEach((row, r) => row.forEach((ch, c) => { if (ch === 'G') gateTile = { col: c, row: r }; }));
      if (gateTile && manhattan(unit, gateTile) <= unit.maxRange && unit.maxRange > 0) {
        state.gateHp -= state.rng.int(unit.dmg[0], unit.dmg[1]);
        continue;
      }
    }
    if (inRange) resolveAttack(state, unit, inRange);
  }
}
function simulate(mission, seed, idle = false) {
  const state = freshState(mission, seed);
  let enemyActivations = 0;
  for (let turn = 1; turn <= 22; turn++) {
    state.turn = turn;
    if (!idle) greedyPlayerTurn(state);
    if (checkBattleEnd(state).over) break;
    enemyActivations += runEnemyPhase(state).length;
    if (checkBattleEnd(state).over) break;
    for (const u of living(state.units)) {
      if (u.marked > 0) u.marked--;
      if (u.shielded > 0) u.shielded--;
      u.moveLeft = u.move;
    }
  }
  return { end: checkBattleEnd(state), state, enemyActivations };
}

// 1. Forecast explains itself; miss reason names the worst modifier.
{
  const state = freshState(MISSIONS[0], 42);
  const marksman = state.units.find((u) => u.classKey === 'marksman' && u.side === 'player');
  const foe = living(state.units, 'enemy')[0];
  marksman.col = 3; marksman.row = 2; foe.col = 5; foe.row = 1; foe.marked = 2; // foe in reeds (map0 row1 col5='r')
  const fc = forecastAttack(state, marksman, foe);
  check('forecast itemises modifiers', fc.mods.length >= 3, fc.mods.map((m) => m.label + ' ' + m.value).join(', '));
  check('miss reason names cover', /reed|cover/i.test(missReason(fc)), missReason(fc));
  check('kill chance computed', fc.killChance >= 0 && fc.killChance <= 100, fc.killChance + '%');
}
// 2. Every ability resolves without throwing and changes the board.
{
  const state = freshState(MISSIONS[4], 99);
  const by = (k) => state.units.find((u) => u.side === 'player' && u.classKey === k);
  const foe = living(state.units, 'enemy')[0];
  by('bulwark').col = 5; by('bulwark').row = 4; foe.col = 6; foe.row = 4;
  resolveAbility(state, by('bulwark'), 'shieldWall', by('bulwark'));
  check('shield wall applies', by('bulwark').shielded > 0);
  resolveAbility(state, by('bulwark'), 'push', foe);
  check('push displaces or damages', foe.col !== 6 || foe.hp < foe.maxHp);
  by('sapper').col = 4; by('sapper').row = 6;
  resolveAbility(state, by('sapper'), 'plantMine', { col: 5, row: 6 });
  check('mine planted', state.mines.some((m) => m.armed));
  by('tidecaller').col = 4; by('tidecaller').row = 5;
  resolveAbility(state, by('tidecaller'), 'flood', { col: 5, row: 6 });
  check('flood chains the mine', !state.mines[0].armed && state.map[6][5] === '~');
  by('marksman').col = 3; by('marksman').row = 4; foe.col = 7; foe.row = 4; foe.hp = foe.maxHp;
  resolveAbility(state, by('marksman'), 'mark', foe);
  check('mark applies', foe.marked > 0);
  const hpBefore = foe.hp;
  resolveAbility(state, by('marksman'), 'execute', foe);
  check('execute resolves', foe.hp <= hpBefore);
  by('runner').moveLeft = 7;
  resolveAbility(state, by('runner'), 'dash', by('runner'));
  check('dash adds move', by('runner').moveLeft === 11);
  by('lancer').col = 5; by('lancer').row = 3; foe.col = 7; foe.row = 3; foe.hp = foe.maxHp;
  resolveAbility(state, by('lancer'), 'pierceLine', foe);
  check('pierce line hits', foe.hp < foe.maxHp);
  by('tidecaller').hp = 5;
  resolveAbility(state, by('tidecaller'), 'mend', by('tidecaller'));
  check('mend heals', by('tidecaller').hp > 5);
}
// 3. Full missions: greedy player wins some, idle player loses, AI acts.
{
  let wins = 0, losses = 0, ended = 0, activations = 0;
  for (const mission of [MISSIONS[0], MISSIONS[1], MISSIONS[4], MISSIONS[9]]) {
    for (const seed of [11, 23, 37]) {
      const { end, enemyActivations } = simulate(mission, seed);
      activations += enemyActivations;
      if (end.over) ended++;
      if (end.won) wins++; else losses++;
    }
  }
  check('missions end', ended === 12, ended + '/12 ended');
  check('greedy player can win', wins >= 6, wins + ' wins, ' + losses + ' losses');
  check('enemy AI takes turns', activations > 100, activations + ' activations');
  const idle = simulate(MISSIONS[0], 5, true);
  check('idle player loses', idle.end.over && !idle.end.won, idle.end.reason);
  const escort = simulate(MISSIONS[2], 17);
  check('escort mission resolves', escort.end.over, escort.end.reason);
  const hold = simulate(MISSIONS[3], 19);
  check('hold mission resolves', hold.end.over, hold.end.reason);
  const gate = simulate(MISSIONS[5], 29);
  check('gate mission resolves', gate.end.over, gate.end.reason + ' gateHp=' + gate.state.gateHp);
}
console.log(failures ? `\n${failures} FAILURES` : '\nALL PLAYTEST CHECKS PASSED');
process.exit(failures ? 1 : 0);
