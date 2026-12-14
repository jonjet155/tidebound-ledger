// Abilities that combine: Mark -> Execute, Push -> water/barrel, Flood -> mine
// chain, Shield Wall -> Lancer pierce from behind it. Each declares its target
// mode so input.js and the forecast panel share one source of truth.
import { applyDamage, explodeBarrel, resolveAttack } from './combat.js';
import { lineTiles } from './terrain.js';
import { unitAt } from './units.js';

export const ABILITIES = {
  shieldWall: { name: 'Shield Wall', icon: 'SH', target: 'self', range: 0, cooldown: 2,
    desc: 'You + adjacent allies: -20% to be hit for 1 turn. Lancer pierces safely behind you.' },
  push: { name: 'Bulwark Push', icon: 'PS', target: 'enemy', range: 1, cooldown: 1,
    desc: 'Shove an adjacent foe 1 tile. Into deep water: 4 dmg. Into a barrel: boom.' },
  pierceLine: { name: 'Pierce Line', icon: 'PL', target: 'enemy', range: 3, cooldown: 2,
    desc: 'Spear through every unit in a straight line of 3. No counterattack.' },
  brace: { name: 'Brace', icon: 'BR', target: 'self', range: 0, cooldown: 2,
    desc: '+2 counterattack damage until your next turn.' },
  flood: { name: 'Flood Tile', icon: 'FL', target: 'tile', range: 4, cooldown: 3,
    desc: 'Turn a 3x3 into deep water for 2 turns: 3 dmg, slow, exposed. Detonates mines.' },
  mend: { name: 'Mend', icon: 'MD', target: 'ally', range: 3, cooldown: 2,
    desc: 'Heal an ally for 9 HP and clear their mark.' },
  plantMine: { name: 'Plant Mine', icon: 'MN', target: 'tile', range: 1, cooldown: 1,
    desc: 'Mine on an adjacent tile: 7 dmg, chains to nearby mines and barrels.' },
  breach: { name: 'Breach', icon: 'BC', target: 'tile', range: 3, cooldown: 2,
    desc: 'Blast cover away: reeds/fort become open stone; barrels explode.' },
  mark: { name: 'Mark Target', icon: 'MK', target: 'enemy', range: 5, cooldown: 1,
    desc: 'Marked foe: +20% to be hit by everyone. Your execute hits +3 harder.' },
  execute: { name: 'Execute', icon: 'EX', target: 'enemy', range: 5, cooldown: 2,
    desc: 'A finishing shot: +4 dmg, +15% hit vs marked or wounded foes.' },
  dash: { name: 'Dash', icon: 'DA', target: 'self', range: 0, cooldown: 2,
    desc: '+4 move right now. Reach the flank, or the beacon.' },
  flankStrike: { name: 'Flank Strike', icon: 'FS', target: 'enemy', range: 1, cooldown: 1,
    desc: '+3 dmg and +20% hit when an ally pins the target.' },
};

export function abilityReady(unit, key) { return !(unit.cooldowns[key] > 0); }

export function resolveAbility(state, unit, key, target) {
  const def = ABILITIES[key];
  unit.cooldowns[key] = def.cooldown;
  const log = (s) => state.log.push(s);
  if (key === 'shieldWall') {
    for (const u of state.units)
      if (u.hp > 0 && u.side === unit.side && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) <= 1) u.shielded = 2;
    state.floaters.push({ col: unit.col, row: unit.row, text: 'SHIELD WALL -20%', color: '#177e7a', t: 0 });
    log(`${unit.name} raises a shield wall over the line.`);
  } else if (key === 'brace') {
    unit.braced = true;
    state.floaters.push({ col: unit.col, row: unit.row, text: 'BRACED +2 counter', color: '#b97f1e', t: 0 });
    log(`${unit.name} braces the spear.`);
  } else if (key === 'dash') {
    unit.moveLeft += 4;
    state.floaters.push({ col: unit.col, row: unit.row, text: 'DASH +4 move', color: '#ef476f', t: 0 });
    log(`${unit.name} dashes along the causeway.`);
  } else if (key === 'push') {
    const dc = Math.sign(target.col - unit.col), dr = Math.sign(target.row - unit.row);
    const nc = target.col + dc, nr = target.row + dr;
    const dest = state.map[nr] && state.map[nr][nc];
    if (dest === 'B') { explodeBarrel(state, nc, nr, unit); log(`${unit.name} shoves ${target.name} into a barrel!`); }
    else if (dest && dest !== '#' && dest !== 'G' && !unitAt(state.units, nc, nr)) {
      target.col = nc; target.row = nr;
      if (dest === '~') { applyDamage(state, unit, target, 4, 'DUNKED -4'); log(`${unit.name} shoves ${target.name} into deep water!`); }
      else log(`${unit.name} shoves ${target.name} back.`);
    } else { applyDamage(state, unit, target, 3, 'SLAMMED -3'); log(`${unit.name} slams ${target.name} into the rubble.`); }
  } else if (key === 'pierceLine') {
    const tiles = lineTiles(unit, target, 3);
    let hitAny = false;
    for (const t of tiles) {
      const victim = unitAt(state.units, t.col, t.row);
      if (victim && victim.side !== unit.side) {
        hitAny = true;
        const dmg = state.rng.int(5, 8);
        applyDamage(state, unit, victim, dmg, `PIERCED -${dmg}`);
        log(`${unit.name}'s spear pierces ${victim.name} for ${dmg}.`);
      }
    }
    if (!hitAny) log(`${unit.name}'s pierce line finds only spray.`);
  } else if (key === 'flood') {
    for (let r = target.row - 1; r <= target.row + 1; r++)
      for (let c = target.col - 1; c <= target.col + 1; c++) {
        if (!state.map[r] || state.map[r][c] === '#' || state.map[r][c] === 'G') continue;
        if (state.map[r][c] === 'B') { explodeBarrel(state, c, r, unit); continue; }
        state.floods.push({ col: c, row: r, turns: 2, was: state.map[r][c] });
        state.map[r][c] = '~';
        const victim = unitAt(state.units, c, r);
        if (victim && victim.side !== unit.side) applyDamage(state, unit, victim, 3, 'FLOODED -3');
      }
    for (const mine of state.mines)
      if (mine.armed && Math.abs(mine.col - target.col) <= 1 && Math.abs(mine.row - target.row) <= 1) {
        mine.armed = false;
        state.log.push('Floodwater shorts a mine — chain blast!');
        for (const u of state.units)
          if (u.hp > 0 && u.side !== unit.side && Math.abs(u.col - mine.col) <= 1 && Math.abs(u.row - mine.row) <= 1)
            applyDamage(state, unit, u, 7, 'MINE CHAIN -7');
      }
    state.floaters.push({ col: target.col, row: target.row, text: 'FLOOD! 3x3 deep water', color: '#16697a', t: 0 });
    log(`${unit.name} calls the tide over a 3x3 — slow, exposed, drowning.`);
  } else if (key === 'mend') {
    const healed = Math.min(9, target.maxHp - target.hp);
    target.hp += healed; target.marked = 0;
    state.floaters.push({ col: target.col, row: target.row, text: `MENDED +${healed} HP`, color: '#2e933c', t: 0 });
    log(`${unit.name} mends ${target.name} for ${healed} HP.`);
  } else if (key === 'plantMine') {
    state.mines.push({ col: target.col, row: target.row, armed: true, side: unit.side });
    state.floaters.push({ col: target.col, row: target.row, text: 'MINE PLANTED', color: '#e4572e', t: 0 });
    log(`${unit.name} plants a mine. Mind your step, Covenant.`);
  } else if (key === 'breach') {
    const t = state.map[target.row][target.col];
    if (t === 'B') explodeBarrel(state, target.col, target.row, unit);
    else if (t === 'r' || t === 'F' || t === '^') {
      state.map[target.row][target.col] = '.';
      state.floaters.push({ col: target.col, row: target.row, text: 'COVER BREACHED', color: '#e4572e', t: 0 });
      log(`${unit.name} breaches the cover — nowhere to hide now.`);
    } else log(`${unit.name}'s breach charge fizzles on open stone.`);
  } else if (key === 'mark') {
    target.marked = 3;
    state.floaters.push({ col: target.col, row: target.row, text: 'MARKED +20% to be hit', color: '#5e548e', t: 0 });
    log(`${unit.name} marks ${target.name} — everyone shoots straighter now.`);
  } else if (key === 'execute') {
    const bonus = (target.marked > 0 || target.hp <= target.maxHp / 2) ? 4 : 1;
    resolveAttack(state, unit, target, { bonusDmg: bonus, bonusHit: 15, bonusLabel: 'Execute', noCounter: true });
  } else if (key === 'flankStrike') {
    resolveAttack(state, unit, target, { bonusDmg: 3, bonusHit: 20, bonusLabel: 'Flank strike' });
  }
  return true;
}
