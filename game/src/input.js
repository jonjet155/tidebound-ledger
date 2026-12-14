// Input: mouse select / move / preview / confirm, plus full keyboard play.
// Tab cycle hero · 1 attack · 2/3 abilities · 4 wait · U undo · Space end turn
// Enter confirm attack · Esc cancel · arrows move the hover cursor.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS } from './config.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}
export function tileAtPoint(point) {
  const col = Math.floor((point.x - BOARD_X) / TILE);
  const row = Math.floor((point.y - BOARD_Y) / TILE);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}

export function attachInput(canvas, game) {
  canvas.addEventListener('mousemove', (event) => {
    const tile = tileAtPoint(canvasPoint(canvas, event));
    game.setHover(tile);
  });
  canvas.addEventListener('click', (event) => {
    const point = canvasPoint(canvas, event);
    // Buttons first (last drawn on top), then the board.
    for (let i = game.state.buttons.length - 1; i >= 0; i--) {
      const b = game.state.buttons[i];
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        game.handleAction(b.action, b.data);
        return;
      }
    }
    const tile = tileAtPoint(point);
    if (tile && game.state.screen === 'battle') game.clickTile(tile.col, tile.row);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (['Tab', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) event.preventDefault();
    if (game.state.screen !== 'battle') {
      if (key === 'Enter' && game.state.screen === 'campaign') game.handleAction('startMission', game.state.selectedMission);
      return;
    }
    if (key === 'Tab') game.cycleUnit();
    else if (key === ' ') game.handleAction('endTurn');
    else if (key === 'Enter') game.handleAction('confirmAttack');
    else if (key === 'Escape') game.cancelMode();
    else if (key === '1') game.handleAction('attackMode');
    else if (key === '2') game.useAbilitySlot(0);
    else if (key === '3') game.useAbilitySlot(1);
    else if (key === '4') game.handleAction('wait');
    else if (key === 'u' || key === 'U') game.handleAction('undo');
    else if (key.startsWith('Arrow')) {
      const hover = game.state.hover || { col: 0, row: 0 };
      const next = { ...hover };
      if (key === 'ArrowLeft') next.col = Math.max(0, hover.col - 1);
      if (key === 'ArrowRight') next.col = Math.min(COLS - 1, hover.col + 1);
      if (key === 'ArrowUp') next.row = Math.max(0, hover.row - 1);
      if (key === 'ArrowDown') next.row = Math.min(ROWS - 1, hover.row + 1);
      game.setHover(next);
    }
  });
}
