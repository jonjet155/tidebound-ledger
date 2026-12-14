// Persistence: campaign progress, salvage, upgrades, 3 saved squad builds.
const SAVE_KEY = 'tidebound-ledger-save-v1';

export function freshSave() {
  return {
    unlocked: 1, completed: [], salvage: 120, upgrades: {},
    builds: [null, null, null], ledger: [
      'Day 1 — The company takes the First Causeway contract.',
      'Salvage ledger opened: 120 coin in hand.',
    ],
  };
}
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    return { ...freshSave(), ...JSON.parse(raw) };
  } catch { return freshSave(); }
}
export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}
export const UPGRADE_KINDS = [
  { key: 'hp', label: '+4 HP', cost: 40, max: 3 },
  { key: 'move', label: '+1 Move', cost: 70, max: 2 },
  { key: 'dmg', label: '+1 Damage', cost: 60, max: 3 },
];
export function buyUpgrade(save, classKey, kindKey) {
  const kind = UPGRADE_KINDS.find((k) => k.key === kindKey);
  const current = (save.upgrades[classKey] || {})[kindKey] || 0;
  if (!kind || current >= kind.max || save.salvage < kind.cost) return false;
  save.salvage -= kind.cost;
  save.upgrades[classKey] = { ...(save.upgrades[classKey] || {}), [kindKey]: current + 1 };
  save.ledger.push(`Upgraded ${classKey}: ${kind.label} for ${kind.cost} salvage.`);
  storeSave(save);
  return true;
}
export function saveBuild(save, slot) {
  save.builds[slot] = JSON.parse(JSON.stringify(save.upgrades));
  save.ledger.push(`Saved squad build ${'ABC'[slot]} to the ledger.`);
  storeSave(save);
}
export function loadBuild(save, slot) {
  if (!save.builds[slot]) return false;
  save.upgrades = JSON.parse(JSON.stringify(save.builds[slot]));
  storeSave(save);
  return true;
}
export function recordVictory(save, mission) {
  save.salvage += mission.reward;
  if (!save.completed.includes(mission.id)) save.completed.push(mission.id);
  save.unlocked = Math.max(save.unlocked, Math.min(14, mission.id + 1));
  save.ledger.push(`Mission ${mission.id} ${mission.name} won: +${mission.reward} salvage.`);
  storeSave(save);
}
