// Campaign: 14 missions along the drowned coast, varied objectives and rewards.
export const MISSIONS = [
  { id: 1, name: 'First Causeway', objective: 'rout', map: 0, reward: 60, x: 70, y: 470, brief: 'Rout the Rustbound toll-keepers.' },
  { id: 2, name: 'Reed Toll', objective: 'rout', map: 1, reward: 70, x: 140, y: 400, brief: 'Reeds hide their marksmen. Mark, then execute.' },
  { id: 3, name: 'Lantern Run', objective: 'escort', map: 2, reward: 90, x: 205, y: 450, brief: 'Escort the lantern cart to the beacon.' },
  { id: 4, name: 'Hold the Span', objective: 'hold', turns: 5, map: 0, reward: 100, x: 270, y: 350, brief: 'Hold the fort ruin for 5 turns.' },
  { id: 5, name: 'Barrel Yard', objective: 'rout', map: 1, reward: 110, x: 335, y: 410, brief: 'Oil barrels everywhere. Push, breach, chain.' },
  { id: 6, name: 'Gate of Brine', objective: 'gate', map: 2, reward: 140, x: 400, y: 300, brief: 'Destroy the tide-gate (18 HP).' },
  { id: 7, name: 'Highwater Ambush', objective: 'rout', map: 0, reward: 150, x: 460, y: 370, brief: 'They hold the high ground. Flood them off it.' },
  { id: 8, name: 'The Sunken Market', objective: 'escort', map: 1, reward: 170, x: 548, y: 272, brief: 'Cart through the market, mines in the reeds.' },
  { id: 9, name: 'Causeway of Teeth', objective: 'hold', turns: 6, map: 2, reward: 190, x: 575, y: 340, brief: 'Hold 6 turns. Shield wall + pierce line.' },
  { id: 10, name: 'Rustbound Chapel', objective: 'rout', map: 0, reward: 210, x: 625, y: 240, brief: 'Clear the chapel fort.' },
  { id: 11, name: 'Second Gate', objective: 'gate', map: 1, reward: 240, x: 675, y: 300, brief: 'A tougher gate, a meaner warden.' },
  { id: 12, name: 'Night Ferry', objective: 'escort', map: 2, reward: 260, x: 715, y: 200, brief: 'Last ferry out. Keep the lantern lit.' },
  { id: 13, name: 'The Ledger Vault', objective: 'hold', turns: 7, map: 0, reward: 300, x: 755, y: 150, brief: 'Hold the vault causeway 7 turns.' },
  { id: 14, name: 'Heart of the Covenant', objective: 'gate', map: 1, reward: 420, x: 790, y: 90, brief: 'Break the great tide-gate. End the toll.' },
];

export function objectiveText(mission, state) {
  if (mission.objective === 'rout') return 'OBJECTIVE: Rout the Rustbound force';
  if (mission.objective === 'hold') return `OBJECTIVE: Hold the causeway — turn ${Math.min(state.turn, mission.turns)}/${mission.turns}`;
  if (mission.objective === 'gate') return `OBJECTIVE: Destroy the tide-gate — ${Math.max(0, state.gateHp)}/18 HP`;
  return 'OBJECTIVE: Escort the lantern cart to the beacon';
}

export function checkBattleEnd(state) {
  const players = state.units.filter((u) => u.side === 'player' && u.hp > 0 && u.classKey !== 'cart');
  const enemies = state.units.filter((u) => u.side === 'enemy' && u.hp > 0);
  const cart = state.units.find((u) => u.classKey === 'cart');
  if (players.length === 0) return { over: true, won: false, reason: 'The company is scattered.' };
  if (state.mission.objective === 'escort' && cart) {
    if (cart.hp <= 0) return { over: true, won: false, reason: 'The lantern went out.' };
    if (state.map[cart.row][cart.col] === 'X') return { over: true, won: true, reason: 'The beacon is lit.' };
  }
  if (state.mission.objective === 'gate' && state.gateHp <= 0)
    return { over: true, won: true, reason: 'The tide-gate breaks. The coast breathes.' };
  if (state.mission.objective === 'hold' && state.turn > state.mission.turns)
    return { over: true, won: true, reason: 'The causeway held.' };
  if (enemies.length === 0) return { over: true, won: true, reason: 'The Rustbound force is routed.' };
  if (state.turn > 20) return { over: true, won: false, reason: 'The tide came in. Retreat.' };
  return { over: false };
}
