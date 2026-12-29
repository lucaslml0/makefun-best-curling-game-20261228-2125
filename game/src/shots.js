// Staged screenshot scenes (?shot=cover|aim|sweep|score&seed=7). Each one
// freezes a composed, honest frame of the real game state — same renderer,
// same HUD — with the animation clock pinned so renders are identical.

import { CENTRE_Y, HOUSE_X } from './config.js';
import { makeStone } from './physics.js';

let stagedId = 500;

function place(state, team, x, y, angle) {
  const stone = makeStone(team, x, y);
  stone.id = stagedId++;
  stone.angle = angle || 0;
  state.stones.push(stone);
  return stone;
}

// A frost trail behind where the brushers have been working.
function layTrail(state, fromX, toX, y, curve) {
  state.sweepTrail = [];
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    state.sweepTrail.push({
      x: fromX + (toX - fromX) * t,
      y: y + Math.sin(t * Math.PI) * curve,
      angle: Math.atan2(curve * 0.02, 1),
      strength: 0.45 + t * 0.55,
    });
  }
}

function baseMatch(state) {
  state.end = 2;
  state.hammer = 0; // Gorse holds the hammer
  state.scores = [2, 1];
  state.endScores = [[2], [1]];
  state.time = 3.25; // pinned animation clock
  state.frozen = true;
}

export function applyShot(state, name) {
  stagedId = 500;
  if (name === 'cover') {
    // Mid-end action: stones of both teams in and around the house, a
    // guard out front, and a Gorse stone sliding in under the brushes.
    baseMatch(state);
    state.phase = 'sliding';
    state.throwIndex = 10;
    state.thrown = [5, 5];
    place(state, 1, HOUSE_X - 6, CENTRE_Y - 34, 0.7); // Slate counting
    place(state, 0, HOUSE_X + 42, CENTRE_Y + 26, -0.4); // Gorse second
    place(state, 1, HOUSE_X + 66, CENTRE_Y - 52, 1.2);
    place(state, 0, HOUSE_X - 58, CENTRE_Y + 58, 0.2);
    place(state, 0, 692, CENTRE_Y - 18, 0.9); // centre guard
    place(state, 1, 724, CENTRE_Y + 96, -1.1); // corner guard
    const sliding = place(state, 0, 548, CENTRE_Y + 44, 0.5);
    sliding.vx = 210;
    sliding.vy = -26;
    sliding.spin = -0.5;
    sliding.moving = true;
    state.activeStone = sliding;
    state.shotTeam = 0;
    state.shotLabel = 'Draw behind the guard';
    state.sweepLevel = 1;
    state.deliveryT = 2;
    layTrail(state, 400, 585, CENTRE_Y + 52, -16);
  } else if (name === 'aim') {
    // Delivery: aim line, weight meter mid-charge, turn set, house loaded.
    baseMatch(state);
    state.end = 3;
    state.scores = [2, 3];
    state.endScores = [[2, 0], [1, 2]];
    state.hammer = 1;
    state.phase = 'aim';
    state.throwIndex = 6; // Gorse to throw (Slate has hammer)
    state.thrown = [3, 3];
    place(state, 1, HOUSE_X + 8, CENTRE_Y + 18, 0.4);
    place(state, 0, HOUSE_X - 44, CENTRE_Y - 40, -0.8);
    place(state, 1, 696, CENTRE_Y - 30, 1.0);
    place(state, 0, HOUSE_X + 58, CENTRE_Y + 64, 0.1);
    state.aimAngle = -0.045;
    state.spin = 0.5;
    state.power = 0.42;
    state.charging = true;
  } else if (name === 'sweep') {
    // Sweeping hard on the way into the house, guard and counters set.
    baseMatch(state);
    state.phase = 'sliding';
    state.throwIndex = 11;
    state.thrown = [6, 5];
    place(state, 0, HOUSE_X - 14, CENTRE_Y + 10, 0.3); // Gorse counting
    place(state, 1, HOUSE_X + 48, CENTRE_Y - 38, -0.6);
    place(state, 1, HOUSE_X - 70, CENTRE_Y + 66, 1.4);
    place(state, 0, 690, CENTRE_Y + 22, 0.8); // guard
    const sliding = place(state, 0, 622, CENTRE_Y - 30, -0.3);
    sliding.vx = 196;
    sliding.vy = 14;
    sliding.spin = 0.5;
    sliding.moving = true;
    state.activeStone = sliding;
    state.shotTeam = 0;
    state.shotLabel = 'Draw for two';
    state.sweepLevel = 1;
    state.deliveryT = 2;
    layTrail(state, 452, 660, CENTRE_Y - 24, 12);
  } else if (name === 'score') {
    // End scoring: counting stones ringed, banner up, hammer for next end.
    baseMatch(state);
    state.phase = 'scoring';
    state.throwIndex = 16;
    state.thrown = [8, 8];
    const c1 = place(state, 0, HOUSE_X - 10, CENTRE_Y - 12, 0.5);
    const c2 = place(state, 0, HOUSE_X + 34, CENTRE_Y + 30, -0.9);
    place(state, 1, HOUSE_X + 62, CENTRE_Y - 44, 1.1);
    place(state, 1, HOUSE_X - 78, CENTRE_Y + 52, 0.2);
    place(state, 0, 700, CENTRE_Y - 64, 0.7);
    place(state, 1, 736, CENTRE_Y + 88, -1.3);
    state.scores = [4, 1];
    state.endScores = [[2, 2], [1, 0]];
    state.scoreInfo = {
      team: 0, points: [2, 0], stones: [c1, c2], nextHammer: 1,
      blank: false,
    };
    state.scoreTimer = 3;
    layTrail(state, 470, 640, CENTRE_Y + 40, -10);
  }
  return state;
}
