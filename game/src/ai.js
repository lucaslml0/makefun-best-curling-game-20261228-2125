// The Slate skip: reads the house and picks a shot the way a club curler
// would — guard early, draw behind cover, freeze to a counting stone, take
// out what is beating it, and use the hammer last stone to score.

import {
  CENTRE_Y, FRICTION, HACK_X, HOUSE_X, drawSpeed, powerForSpeed,
} from './config.js';
import { counting, distToButton, inHouse, isGuard, stonesLeft } from './match.js';
import { expectedCurl } from './physics.js';
import { bell, pick } from './random.js';

// Plan a shot that stops near (tx, ty), allowing for the curl bend and
// leaving `exitSpeed` on the stone when it arrives (for hits).
function planTo(state, tx, ty, exitSpeed, label) {
  const spin = ty >= CENTRE_Y ? -0.5 : 0.5;
  // Aim off by the expected bend so the stone curls onto the target.
  const aimY = ty - expectedCurl(spin);
  const dx = tx - HACK_X;
  const dy = aimY - CENTRE_Y;
  const distance = Math.hypot(dx, dy);
  const speed = Math.sqrt(
    2 * FRICTION * distance + exitSpeed * exitSpeed);
  return {
    angle: Math.atan2(dy, dx),
    power: Math.min(1, Math.max(0.05, powerForSpeed(speed))),
    spin, label, targetX: tx, targetY: ty,
  };
}

function addError(state, plan) {
  const hard = state.difficulty === 'county';
  const angleErr = bell(state.rng) * (hard ? 0.003 : 0.006);
  const powerErr = bell(state.rng) * (hard ? 0.008 : 0.014);
  plan.angle += angleErr;
  plan.power = Math.min(1, Math.max(0.05, plan.power + powerErr));
  return plan;
}

export function planAiShot(state) {
  const team = 1;
  const mine = state.stones.filter((s) => !s.removed && s.team === team);
  const theirs = state.stones.filter((s) => !s.removed && s.team !== team);
  const count = counting(state);
  const myGuards = mine.filter(isGuard);
  const lastStone = stonesLeft(state, team) === 1;
  const hasHammer = state.hammer === team;
  const oppBest = theirs.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];

  // Last stone with the hammer: draw to the button and take the end, or
  // blank it on purpose if already well ahead late in the match.
  if (lastStone && hasHammer) {
    if (state.end >= 3 && state.scores[team] - state.scores[0] >= 3 &&
        count.team !== 0) {
      return addError(state, planTo(state, HOUSE_X + 130, CENTRE_Y, 120,
        'Blanking the end to keep the hammer'));
    }
    if (count.team === 0 && oppBest) {
      return addError(state, planTo(state, oppBest.x, oppBest.y, 150,
        'Takeout for the end'));
    }
    return addError(state, planTo(state, HOUSE_X, CENTRE_Y, 0,
      'Draw to the button with hammer'));
  }

  // Opponent counting with a stone we can reach: hit it, harder if it is
  // buried behind their guard and we have stones to spare.
  if (count.team === 0 && oppBest && state.throwIndex >= 4) {
    const buried = theirs.some((s) => isGuard(s) &&
      Math.abs(s.y - oppBest.y) < 46 && s.x < oppBest.x);
    if (!buried || stonesLeft(state, team) > 2) {
      const roll = pick(state.rng, [-34, 0, 34]);
      return addError(state, planTo(state, oppBest.x, oppBest.y + roll * 0.2,
        190, buried ? 'Peel the guard, then the counter' : 'Takeout'));
    }
    // Buried and short of stones: freeze onto it instead.
    return addError(state, planTo(state, oppBest.x - 34, oppBest.y, 0,
      'Freeze to the counter'));
  }

  // We are counting: protect it with a centre guard.
  if (count.team === team && myBest && myGuards.length === 0 &&
      state.throwIndex < 12) {
    const gy = CENTRE_Y + (myBest.y - CENTRE_Y) * 0.7;
    return addError(state, planTo(state, 688, gy, 0, 'Guard the counter'));
  }

  // Early stones: a guard, then draw behind it.
  if (state.throwIndex < 4) {
    if (myGuards.length === 0 && state.rng() < 0.75) {
      const gy = CENTRE_Y + pick(state.rng, [-52, -26, 0, 26, 52]);
      return addError(state, planTo(state, 692, gy, 0, 'Centre guard'));
    }
    const behind = myGuards[0];
    const ty = behind ? behind.y : CENTRE_Y + pick(state.rng, [-40, 40]);
    return addError(state, planTo(state, HOUSE_X - 18, ty, 0,
      'Draw behind the guard'));
  }

  // Middle of the end: come around their guard, or draw to the four-foot.
  const theirGuard = theirs.find(isGuard);
  if (theirGuard && state.rng() < 0.6) {
    const side = theirGuard.y >= CENTRE_Y ? -1 : 1;
    return addError(state, planTo(state, HOUSE_X - 26,
      theirGuard.y + side * 58, 0, 'Come around the guard'));
  }
  if (myBest && count.team === team) {
    return addError(state, planTo(state, HOUSE_X + 30,
      CENTRE_Y + pick(state.rng, [-46, 46]), 0, 'Draw for a second point'));
  }
  return addError(state, planTo(state, HOUSE_X,
    CENTRE_Y + pick(state.rng, [-34, 0, 34]), 0, 'Draw to the house'));
}

// Should the AI brushers sweep this stone right now? Sweep for weight when
// the stone looks light, and to hold the line on a takeout.
export function aiWantsSweep(state) {
  const stone = state.activeStone;
  if (!stone || !stone.moving) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  const remaining = Math.max(0, HOUSE_X - stone.x);
  const needed = drawSpeed(remaining);
  if (stone.x < HOUSE_X - 60 && speed < needed * 0.96) return true;
  return stone.x > 560 && stone.x < 700 && speed < needed * 1.02;
}
