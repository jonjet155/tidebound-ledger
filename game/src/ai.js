// Rustbound AI: seeks cover and high ground, focus-fires marked / weak units,
// marks before shooting, pushes heroes toward water, and guards the gate.
import { manhattan } from './config.js';
import { reachableTiles, terrainAt } from './terrain.js';
import { canAttack, forecastAttack, resolveAttack } from './combat.js';
import { resolveAbility } from './abilities.js';
import { living } from './units.js';

function scoreTile(state, unit, tile, target) {
  let score = 0;
  const terrain = terrainAt(state.map, tile.col, tile.row);
  score += terrain.cover * 1.2;                       // end the move in cover
  if (state.map[tile.row][tile.col] === '^') score += 18;
  if (state.map[tile.row][tile.col] === '~') score -= 30;
  score -= manhattan(tile, target) * 2;               // close the distance
  const probe = { ...unit, col: tile.col, row: tile.row };
  if (canAttack(state.map, probe, target)) score += 60;
  if (state.mines.some((m) => m.armed && m.col === tile.col && m.row === tile.row)) score -= 80;
  return score;
}

export function chooseTarget(state, unit) {
  const foes = living(state.units, 'player');
  if (!foes.length) return null;
  return foes.slice().sort((a, b) => {
    const score = (u) => u.hp - (u.marked > 0 ? 14 : 0) - (u.classKey === 'cart' ? 10 : 0)
      + manhattan(unit, u) * 1.5;
    return score(a) - score(b);
  })[0];
}

// One enemy activation. Returns a short narration for the combat log.
export function runEnemyActivation(state, unit) {
  if (unit.hp <= 0) return 'down';
  const target = chooseTarget(state, unit);
  if (!target) return 'no target';
  // Marksmen mark first when the squad can capitalise next activation.
  if (unit.classKey === 'marksman' && target.marked === 0 && manhattan(unit, target) <= 5) {
    resolveAbility(state, unit, 'mark', target);
    return 'marked ' + target.name;
  }
  if (unit.classKey === 'tidecaller' && target.hp < target.maxHp - 8 && state.rng.chance(40)) {
    const hurt = living(state.units, 'enemy').filter((u) => u.hp < u.maxHp - 6)[0];
    if (hurt) { resolveAbility(state, unit, 'mend', hurt); return 'mended ' + hurt.name; }
  }
  // Move to the best reachable tile for shooting this target.
  const reach = reachableTiles(state.map, unit, state.units);
  let best = { col: unit.col, row: unit.row };
  let bestScore = scoreTile(state, unit, best, target);
  for (const tile of reach.tiles) {
    const s = scoreTile(state, unit, tile, target);
    if (s > bestScore) { bestScore = s; best = tile; }
  }
  unit.col = best.col; unit.row = best.row;
  unit.moveLeft = 0;
  const mine = state.mines.find((m) => m.armed && m.col === unit.col && m.row === unit.row);
  if (mine && state.onMine) state.onMine(mine, unit);
  if (unit.hp <= 0) return 'mined';
  // Bulwarks shove heroes standing by water or barrels.
  if (unit.classKey === 'bulwark' && manhattan(unit, target) === 1) {
    const dc = Math.sign(target.col - unit.col), dr = Math.sign(target.row - unit.row);
    const dest = state.map[target.row + dr] && state.map[target.row + dr][target.col + dc];
    if (dest === '~' || dest === 'B') { resolveAbility(state, unit, 'push', target); return 'pushed ' + target.name; }
  }
  if (canAttack(state.map, unit, target)) {
    const fc = forecastAttack(state, unit, target);
    if (fc.hit >= 30 || unit.maxRange === 1) {
      resolveAttack(state, unit, target);
      return 'attacked ' + target.name;
    }
    state.log.push(`${unit.name} holds fire — only ${fc.hit}% through the cover.`);
    return 'held fire';
  }
  state.log.push(`${unit.name} advances through the ${terrainAt(state.map, unit.col, unit.row).name.toLowerCase()}.`);
  return 'advanced';
}

export function runEnemyPhase(state) {
  const notes = [];
  for (const unit of living(state.units, 'enemy')) {
    if (state.checkEnd && state.checkEnd().over) break;
    notes.push(runEnemyActivation(state, unit));
  }
  return notes;
}
