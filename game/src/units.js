// The six salvage-company classes (plus Rustbound mirrors and the lantern cart).
// Each class: silhouette colour, stats, weapon range, two combinable abilities.
export const CLASSES = {
  bulwark: {
    name: 'Bulwark', glyph: 'B', color: '#177e7a', dark: '#0f5a57', hp: 30, move: 4,
    minRange: 1, maxRange: 1, dmg: [6, 9], hit: 85, initiative: 4,
    role: 'Shield wall + push foes into water & barrels',
    abilities: ['shieldWall', 'push'],
  },
  lancer: {
    name: 'Lancer', glyph: 'L', color: '#e9b44c', dark: '#b97f1e', hp: 22, move: 5,
    minRange: 1, maxRange: 2, dmg: [5, 8], hit: 82, initiative: 7,
    role: 'Reach 2, pierces a whole line behind the wall',
    abilities: ['pierceLine', 'brace'],
  },
  tidecaller: {
    name: 'Tidecaller', glyph: 'T', color: '#2a9d8f', dark: '#1d6f64', hp: 18, move: 4,
    minRange: 1, maxRange: 3, dmg: [4, 7], hit: 78, initiative: 6,
    role: 'Floods tiles, mends allies, chains mines',
    abilities: ['flood', 'mend'],
  },
  sapper: {
    name: 'Sapper', glyph: 'S', color: '#e4572e', dark: '#b83a1c', hp: 20, move: 5,
    minRange: 1, maxRange: 2, dmg: [4, 6], hit: 80, initiative: 8,
    role: 'Plants mines, breaches cover and barrels',
    abilities: ['plantMine', 'breach'],
  },
  marksman: {
    name: 'Marksman', glyph: 'M', color: '#5e548e', dark: '#3f3866', hp: 17, move: 4,
    minRange: 2, maxRange: 5, dmg: [6, 10], hit: 76, initiative: 9,
    role: 'Long range, marks targets, executes the marked',
    abilities: ['mark', 'execute'],
  },
  runner: {
    name: 'Runner', glyph: 'R', color: '#ef476f', dark: '#b81f4a', hp: 19, move: 7,
    minRange: 1, maxRange: 1, dmg: [5, 8], hit: 88, initiative: 11,
    role: 'Fast flanker: bonus when an ally pins the target',
    abilities: ['dash', 'flankStrike'],
  },
  cart: {
    name: 'Lantern Cart', glyph: 'C', color: '#ffd166', dark: '#c99700', hp: 32, move: 3,
    minRange: 0, maxRange: 0, dmg: [0, 0], hit: 0, initiative: 3,
    role: 'Escort it to the exit beacon', abilities: [],
  },
};

export const HERO_NAMES = {
  bulwark: 'Mara Venn', lancer: 'Odo Pike', tidecaller: 'Sella Marrow',
  sapper: 'Kit Ashby', marksman: 'Ivo Lark', runner: 'Pippa Gale', cart: 'Lantern Cart',
};
export const RUST_NAMES = ['Rustbound Raider', 'Covenant Pike', 'Tide-Witch', 'Powder Acolyte',
  'Rust Marksman', 'Causeway Runner', 'Gate Warden', 'Brine Brute'];

let nextId = 1;
export function makeUnit(classKey, side, col, row, opts = {}) {
  const base = CLASSES[classKey];
  const bonusHp = opts.bonusHp || 0;
  const unit = {
    id: nextId++, classKey, side, col, row,
    name: opts.name || (side === 'player' ? HERO_NAMES[classKey] : RUST_NAMES[(nextId + col) % RUST_NAMES.length]),
    maxHp: base.hp + bonusHp, hp: base.hp + bonusHp,
    move: base.move + (opts.bonusMove || 0), moveLeft: base.move + (opts.bonusMove || 0),
    minRange: base.minRange, maxRange: base.maxRange + (opts.bonusRange || 0),
    dmg: [base.dmg[0] + (opts.bonusDmg || 0), base.dmg[1] + (opts.bonusDmg || 0)],
    hit: base.hit, initiative: base.initiative,
    acted: false, marked: 0, shielded: 0, braced: false, cooldowns: {},
    dealt: 0, taken: 0, shots: 0, hits: 0,
  };
  return unit;
}

export function spawnSquad(upgrades = {}) {
  const spots = [[1, 4], [1, 3], [0, 5], [1, 6], [0, 2], [2, 7]];
  return Object.keys(CLASSES).filter((k) => k !== 'cart').map((key, i) => {
    const up = upgrades[key] || {};
    return makeUnit(key, 'player', spots[i][0], spots[i][1], {
      bonusHp: (up.hp || 0) * 4, bonusMove: up.move || 0, bonusDmg: up.dmg || 0,
    });
  });
}

export function spawnEnemies(mission) {
  const roster = ['bulwark', 'lancer', 'marksman', 'runner', 'sapper', 'tidecaller', 'bulwark', 'lancer', 'marksman', 'runner'];
  const spots = [[10, 4], [10, 2], [11, 1], [9, 6], [10, 7], [11, 5], [9, 3], [11, 7], [10, 0], [9, 8]];
  const count = Math.min(3 + Math.ceil(mission.id / 2), 8);
  const units = [];
  for (let i = 0; i < count; i++) {
    const key = roster[(i + mission.id) % roster.length];
    const foe = makeUnit(key, 'enemy', spots[i][0], spots[i][1], {
      bonusHp: Math.floor(mission.id / 3) * 2 - 2,
      name: RUST_NAMES[(i + mission.id) % RUST_NAMES.length],
    });
    foe.hit -= 7; // rusted gear: the Covenant shoots worse than the company
    foe.dmg = [Math.max(1, foe.dmg[0] - 1), Math.max(2, foe.dmg[1] - 1)];
    units.push(foe);
  }
  return units;
}

export function unitAt(units, col, row) {
  return units.find((u) => u.hp > 0 && u.col === col && u.row === row) || null;
}
export function living(units, side) {
  return units.filter((u) => u.hp > 0 && (!side || u.side === side));
}
export function turnOrder(units) {
  return living(units).slice().sort((a, b) =>
    (b.initiative - a.initiative) || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
}
