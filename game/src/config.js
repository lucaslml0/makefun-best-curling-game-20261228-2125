// Granite & Gorse — sheet geometry, team colours and tuning constants.
// The whole match is drawn on one fixed 1280x720 logical canvas: a top-down
// curling sheet (hack on the left, house on the right), a club scoreboard
// down the right side, and the delivery controls along the bottom.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Sheet rectangle on the canvas.
export const SHEET = { x: 24, y: 86, w: 922, h: 552 };
export const CENTRE_Y = SHEET.y + SHEET.h / 2; // 362

// Key sheet markings, in canvas pixels.
export const HACK_X = 118;          // where every stone is delivered from
export const NEAR_HOG_X = 252;      // hog line near the hack (decorative)
export const HOG_X = 648;           // far hog line: a stone must fully cross it
export const HOUSE_X = 792;         // button (centre of the house)
export const HOUSE_R = 112;         // outer ring radius
export const BACK_X = 928;          // back line behind the house
export const SIDE_TOP = SHEET.y + 22;
export const SIDE_BOTTOM = SHEET.y + SHEET.h - 22;

export const STONE_R = 16;
export const ENDS = 4;
export const STONES_PER_END = 8;    // per team

// Ice physics tuning. Friction is a constant deceleration, so the speed a
// shot needs for a target distance is sqrt(2 * FRICTION * distance).
export const FRICTION = 54;         // px/s^2 on unswept ice
export const SWEEP_FRICTION = 0.58; // friction multiplier while sweeping
export const SWEEP_CURL = 0.42;     // curl multiplier while sweeping
export const RESTITUTION = 0.92;    // stone-on-stone bounciness
export const STOP_SPEED = 5;        // px/s: below this a stone is at rest

// Delivery power meter: 0..1 maps onto these launch speeds. The reference
// weights marked on the meter come from the friction equation above.
export const MIN_SPEED = 150;
export const MAX_SPEED = 500;
export function speedForPower(power) {
  return MIN_SPEED + power * (MAX_SPEED - MIN_SPEED);
}
export function powerForSpeed(speed) {
  return (speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
}
// Speed that stops a stone exactly `distance` px from the hack.
export function drawSpeed(distance) {
  return Math.sqrt(2 * FRICTION * Math.max(0, distance));
}

export const TEAMS = [
  { name: 'GORSE', short: 'Gorse', handle: '#e8a51c', handleDark: '#9a6a08', ink: '#7a5200' },
  { name: 'SLATE', short: 'Slate', handle: '#4a6fa5', handleDark: '#2c4a73', ink: '#274a73' },
];
export const PLAYER = 0;
export const AI_TEAM = 1;

export const COLOURS = {
  wood: '#5d4230',
  woodDark: '#43301f',
  board: '#2e4a4a',
  gorseTrim: '#e8b91c',
  ice: '#e9f2f5',
  iceShade: '#d7e6ec',
  line: '#7fa3b3',
  hogLine: '#c0533a',
  ringTeal: '#1f6f6b',
  ringRust: '#b5502f',
  ringCream: '#f3ead2',
  granite: '#8d9299',
  graniteDark: '#5f646b',
  ink: '#22303a',
  panel: '#24333d',
  panelEdge: '#101a20',
  cream: '#f6efdc',
  amber: '#e8a51c',
};
