// Tidebound Ledger — shared constants: board geometry, palette, terrain rules.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD_X = 16;
export const BOARD_Y = 108;
export const PANEL_X = 776;
export const PANEL_W = 488;

export const PALETTE = {
  parchment: '#f6e7c2', parchmentDark: '#e8d3a2', ink: '#1d2b35', inkSoft: '#3d4c57',
  teal: '#12857d', tealDark: '#0b5f59', coral: '#ef5b2a', coralDark: '#b83a1c',
  mustard: '#f2b63c', cream: '#fff8e7', rust: '#96402f', rustDark: '#5f271e',
  water: '#2a9d8f', deepWater: '#16697a', reed: '#7fb069', stone: '#cbb98a',
  high: '#d9a441', fort: '#9c6644', good: '#2e933c', bad: '#c0392b',
};

export const TERRAIN = {
  '.': { name: 'Causeway', move: 1, cover: 0, color: '#e6d3a3', note: 'open stone' },
  '=': { name: 'Old Road', move: 1, cover: 0, color: '#d8c08a', note: 'fast lane' },
  '~': { name: 'Deep Water', move: 3, cover: -10, color: '#16697a', note: 'slow, exposed, 2 dmg/turn' },
  'r': { name: 'Reeds', move: 2, cover: 25, color: '#a7c957', note: 'cover -25% to be hit' },
  '^': { name: 'High Ground', move: 2, cover: 10, color: '#e0aa4e', note: '+15% hit, +1 range' },
  'F': { name: 'Fort Ruin', move: 2, cover: 20, color: '#b08968', note: 'cover -20% to be hit' },
  'B': { name: 'Oil Barrel', move: 99, cover: 0, color: '#c96f4a', note: 'explodes: 6 dmg in 3x3' },
  '#': { name: 'Rubble', move: 99, cover: 0, color: '#8d8577', note: 'blocked' },
  'G': { name: 'Tide-Gate', move: 99, cover: 0, color: '#5e548e', note: 'objective structure' },
  'X': { name: 'Exit Beacon', move: 1, cover: 0, color: '#ffd166', note: 'escort goal' },
};

export const FONT_TITLE = '700 34px Georgia, "Times New Roman", serif';
export const FONT_HEAD = '700 19px Georgia, serif';
export const FONT_BODY = '15px Verdana, Geneva, sans-serif';
export const FONT_SMALL = '12.5px Verdana, Geneva, sans-serif';
export const FONT_TINY = '11px Verdana, Geneva, sans-serif';

export function tileCenterX(col) { return BOARD_X + col * TILE + TILE / 2; }
export function tileCenterY(row) { return BOARD_Y + row * TILE + TILE / 2; }
export function manhattan(a, b) { return Math.abs(a.col - b.col) + Math.abs(a.row - b.row); }
export function inBounds(col, row) { return col >= 0 && row >= 0 && col < COLS && row < ROWS; }
export function tileKey(col, row) { return col + ',' + row; }
