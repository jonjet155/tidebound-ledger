// Combat maths: itemised hit forecast, resolution, counterattacks, hazards.
// Every modifier is named so the preview panel and miss feedback can explain it.
import { manhattan } from './config.js';
import { terrainAt } from './terrain.js';

export function effectiveRange(map, unit) {
  const high = map[unit.row][unit.col] === '^';
  return { min: unit.minRange, max: unit.maxRange + (high && unit.maxRange > 1 ? 1 : 0) };
}
export function canAttack(map, attacker, target) {
  if (!target || target.hp <= 0 || attacker.maxRange === 0) return false;
  const d = manhattan(attacker, target);
  const r = effectiveRange(map, attacker);
  return d >= r.min && d <= r.max;
}
export function isFlanked(units, attacker, target) {
  return units.some((u) => u.hp > 0 && u.side === attacker.side && u !== attacker &&
    Math.abs(u.col - target.col) + Math.abs(u.row - target.row) === 1);
}

export function forecastAttack(state, attacker, target, opts = {}) {
  const map = state.map;
  const mods = [];
  let hit = attacker.hit;
  mods.push({ label: `${attacker.name.split(' ')[0]} base`, value: attacker.hit });
  const targetTerrain = terrainAt(map, target.col, target.row);
  if (targetTerrain.cover > 0) { hit -= targetTerrain.cover; mods.push({ label: `${targetTerrain.name} cover`, value: -targetTerrain.cover }); }
  if (map[target.row][target.col] === '~') { hit += 10; mods.push({ label: 'Exposed in deep water', value: 10 }); }
  if (map[attacker.row][attacker.col] === '^') { hit += 15; mods.push({ label: 'High ground', value: 15 }); }
  if (target.marked > 0) { hit += 20; mods.push({ label: 'Marked target', value: 20 }); }
  if (isFlanked(state.units, attacker, target)) { hit += 10; mods.push({ label: 'Flanked / pinned', value: 10 }); }
  if (target.shielded > 0) { hit -= 20; mods.push({ label: 'Shield wall', value: -20 }); }
  const dist = manhattan(attacker, target);
  if (dist >= 4) { hit -= (dist - 3) * 5; mods.push({ label: 'Long shot', value: -(dist - 3) * 5 }); }
  if (opts.bonusHit) { hit += opts.bonusHit; mods.push({ label: opts.bonusLabel || 'Ability', value: opts.bonusHit }); }
  hit = Math.max(5, Math.min(98, hit));
  let dmgMin = attacker.dmg[0], dmgMax = attacker.dmg[1];
  if (opts.bonusDmg) { dmgMin += opts.bonusDmg; dmgMax += opts.bonusDmg; }
  if (target.marked > 0 && attacker.classKey === 'marksman') { dmgMin += 3; dmgMax += 3; mods.push({ label: 'Execute the marked', value: '+3 dmg' }); }
  if (attacker.classKey === 'runner' && isFlanked(state.units, attacker, target)) { dmgMin += 3; dmgMax += 3; mods.push({ label: 'Flank bonus', value: '+3 dmg' }); }
  const avg = (dmgMin + dmgMax) / 2;
  const killChance = target.hp <= dmgMin ? hit : target.hp <= dmgMax
    ? Math.round(hit * (dmgMax - target.hp + 1) / (dmgMax - dmgMin + 1)) : 0;
  const counter = canAttack(map, target, attacker) && !opts.noCounter;
  return {
    hit, dmgMin, dmgMax, mods, killChance,
    expected: Math.round(hit * avg) / 100,
    counter, counterHit: counter ? Math.max(5, target.hit - 10) : 0,
    counterDmg: counter ? target.dmg : [0, 0],
  };
}

export function missReason(forecast) {
  const negatives = forecast.mods.filter((m) => typeof m.value === 'number' && m.value < 0)
    .sort((a, b) => a.value - b.value);
  if (!negatives.length) return 'MISS — the shot went wide';
  const worst = negatives[0];
  return `MISS — ${worst.label.toLowerCase()} ${worst.value}%`;
}

export function applyDamage(state, source, target, amount, label) {
  target.hp = Math.max(0, target.hp - amount);
  target.taken += amount;
  if (source) source.dealt += amount;
  state.floaters.push({
    col: target.col, row: target.row, text: label || `-${amount} HP`,
    color: amount > 0 ? '#c0392b' : '#2e933c', t: 0,
  });
  if (target.hp <= 0) state.log.push(`${target.name} is down!`);
  return target.hp <= 0;
}

export function resolveAttack(state, attacker, target, opts = {}) {
  const fc = forecastAttack(state, attacker, target, opts);
  attacker.shots++;
  const roll = state.rng.int(1, 100);
  const hit = roll <= fc.hit;
  let damage = 0, killed = false;
  if (hit) {
    attacker.hits++;
    damage = state.rng.int(fc.dmgMin, fc.dmgMax);
    killed = applyDamage(state, attacker, target, damage);
    state.log.push(`${attacker.name} hits ${target.name} for ${damage} (${fc.hit}% shot, rolled ${roll}).`);
  } else {
    const why = missReason(fc);
    state.floaters.push({ col: target.col, row: target.row, text: why, color: '#46545e', t: 0 });
    state.log.push(`${attacker.name} ${why.toLowerCase()} vs ${target.name} (rolled ${roll} vs ${fc.hit}%).`);
  }
  // Counterattack if the defender survives and can reach back.
  if (!killed && fc.counter && attacker.hp > 0) {
    const cRoll = state.rng.int(1, 100);
    if (cRoll <= fc.counterHit) {
      const cDmg = state.rng.int(fc.counterDmg[0], fc.counterDmg[1]) + (target.braced ? 2 : 0);
      applyDamage(state, target, attacker, cDmg, `COUNTER -${cDmg}`);
      state.log.push(`${target.name} counters for ${cDmg}.`);
    } else {
      state.floaters.push({ col: attacker.col, row: attacker.row, text: 'COUNTER MISSED', color: '#46545e', t: 0 });
      state.log.push(`${target.name}'s counterattack misses.`);
    }
  }
  return { hit, damage, killed, forecast: fc, roll };
}

export function explodeBarrel(state, col, row, source) {
  state.map[row][col] = '.';
  state.floaters.push({ col, row, text: 'BARREL BOOM! 6 dmg', color: '#e4572e', t: 0 });
  state.log.push('An oil barrel explodes — 6 damage in a 3x3 blast!');
  for (const u of state.units) {
    if (u.hp > 0 && Math.abs(u.col - col) <= 1 && Math.abs(u.row - row) <= 1)
      applyDamage(state, source, u, 6);
  }
  // Chain: neighbouring barrels cook off too.
  for (let r = row - 1; r <= row + 1; r++) for (let c = col - 1; c <= col + 1; c++)
    if (state.map[r] && state.map[r][c] === 'B') explodeBarrel(state, c, r, source);
}

export function triggerMine(state, mine, victim) {
  mine.armed = false;
  state.floaters.push({ col: mine.col, row: mine.row, text: 'MINE! 7 dmg', color: '#e4572e', t: 0 });
  state.log.push(`${victim.name} steps on a sapper mine — 7 damage!`);
  applyDamage(state, null, victim, 7);
  for (const other of state.mines) {
    if (other.armed && Math.abs(other.col - mine.col) <= 1 && Math.abs(other.row - mine.row) <= 1) {
      state.log.push('The blast chains to a neighbouring mine!');
      triggerMine(state, other, victim);
    }
  }
  if (state.map[mine.row][mine.col] === 'B') explodeBarrel(state, mine.col, mine.row, null);
}
