// Match state and the rules of the game: ends, hammer, the free guard
// zone, the hog line and house scoring. Pure state transitions — main.js
// drives the clock, render.js only reads.

import {
  CENTRE_Y, ENDS, HACK_X, HOG_X, HOUSE_R, HOUSE_X, STONE_R,
  STONES_PER_END, speedForPower,
} from './config.js';
import { makeStone } from './physics.js';
import { makeRng, range } from './random.js';

let nextStoneId = 1;

export function createMatch(seed) {
  const rng = makeRng(seed);
  // Pebble speckle on the ice, seeded so screenshots are identical.
  const pebbles = [];
  const pebbleRng = makeRng(seed * 7919 + 13);
  for (let i = 0; i < 900; i++) {
    pebbles.push({
      x: range(pebbleRng, 30, 940),
      y: range(pebbleRng, 94, 630),
      r: range(pebbleRng, 0.7, 1.9),
      light: pebbleRng() > 0.5,
    });
  }
  return {
    seed, rng, pebbles,
    phase: 'title', // title | aim | aiAim | sliding | scoring | matchEnd
    paused: false, help: false, muted: false, fast: false,
    difficulty: 'club', // club | county
    end: 1, hammer: 0, // Gorse holds the hammer in the first end
    throwIndex: 0, // 0..15 within the end
    thrown: [0, 0],
    stones: [],
    scores: [0, 0],
    endScores: [[], []], // endScores[team][end-1]
    aimAngle: 0, spin: 0.5, power: 0, charging: false, chargeDir: 1,
    activeStone: null, shotTeam: 0, shotLabel: '', touchedStone: false,
    protectedGuards: [],
    sweepLevel: 0, sweepTrail: [], sweepSide: 1,
    aiTimer: 0, aiPlan: null,
    scoreInfo: null, scoreTimer: 0,
    message: '', messageTimer: 0,
    deliveryT: 0, time: 0, frozen: false,
    winner: -1,
  };
}

export function currentTeam(state) {
  const first = 1 - state.hammer;
  return state.throwIndex % 2 === 0 ? first : state.hammer;
}

export function stonesLeft(state, team) {
  return STONES_PER_END - state.thrown[team];
}

export function inHouse(stone) {
  return Math.hypot(stone.x - HOUSE_X, stone.y - CENTRE_Y) <= HOUSE_R + STONE_R;
}

export function distToButton(stone) {
  return Math.hypot(stone.x - HOUSE_X, stone.y - CENTRE_Y);
}

// A guard sits between the far hog line and the house, outside the rings.
export function isGuard(stone) {
  return !stone.removed && stone.x > HOG_X && stone.x < HOUSE_X - HOUSE_R &&
    !inHouse(stone);
}

// Who is counting right now, and by how many. Only the team with the stone
// closest to the button scores, one per stone inside the opponent's best.
export function counting(state) {
  const inPlay = state.stones.filter((s) => !s.removed && inHouse(s));
  if (inPlay.length === 0) return { team: -1, points: 0, stones: [] };
  inPlay.sort((a, b) => distToButton(a) - distToButton(b));
  const best = inPlay[0];
  const oppBest = inPlay.find((s) => s.team !== best.team);
  const limit = oppBest ? distToButton(oppBest) : Infinity;
  const scoring = inPlay.filter(
    (s) => s.team === best.team && distToButton(s) < limit);
  return { team: best.team, points: scoring.length, stones: scoring };
}

// Put a fresh stone in the hack and throw it. Snapshots the free-guard-zone
// protection first: during the first four stones of an end, an opponent's
// guard in the zone may not be removed.
export function deliver(state, team, angle, power, spin, label) {
  const stone = makeStone(team, HACK_X, CENTRE_Y);
  stone.id = nextStoneId++;
  const speed = speedForPower(power);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  state.protectedGuards = state.throwIndex < 4
    ? state.stones
        .filter((s) => s.team !== team && isGuard(s))
        .map((s) => ({ stone: s, x: s.x, y: s.y }))
    : [];
  state.stones.push(stone);
  state.activeStone = stone;
  state.shotTeam = team;
  state.shotLabel = label || '';
  state.touchedStone = false;
  state.sweepTrail = [];
  state.sweepLevel = 0;
  state.deliveryT = 0;
  state.thrown[team]++;
  state.throwIndex++;
  state.phase = 'sliding';
  return stone;
}

// Rules applied once every stone has come to rest after a shot.
// Returns a short message for the banner, or ''.
export function settleShot(state) {
  const stone = state.activeStone;
  let message = '';
  // Free guard zone: a protected guard removed (or knocked well away) is
  // replaced and the thrown stone is taken off.
  for (const guard of state.protectedGuards) {
    const g = guard.stone;
    const moved = Math.hypot(g.x - guard.x, g.y - guard.y);
    if (g.removed || moved > STONE_R * 2.2) {
      g.removed = false;
      g.x = guard.x; g.y = guard.y;
      g.vx = 0; g.vy = 0; g.moving = false;
      if (stone && !stone.removed) {
        stone.removed = true;
        stone.moving = false;
      }
      message = 'Free guard zone — guard replaced, thrown stone removed';
    }
  }
  state.protectedGuards = [];
  // Hog line: a stone that never fully crossed the far hog line and touched
  // nothing is removed.
  if (stone && !stone.removed && !state.touchedStone &&
      stone.x - STONE_R < HOG_X) {
    stone.removed = true;
    message = 'Hogged — the stone never crossed the hog line';
  }
  state.activeStone = null;
  return message;
}

// Score the finished end, update the hammer, and report what happened.
// The loser of the end takes the hammer next end; a blank end keeps it.
export function scoreEnd(state) {
  const result = counting(state);
  const points = [0, 0];
  if (result.team >= 0) points[result.team] = result.points;
  state.scores[0] += points[0];
  state.scores[1] += points[1];
  state.endScores[0][state.end - 1] = points[0];
  state.endScores[1][state.end - 1] = points[1];
  const nextHammer = result.team >= 0 ? 1 - result.team : state.hammer;
  state.scoreInfo = {
    team: result.team, points, stones: result.stones, nextHammer,
    blank: result.team < 0,
  };
  return state.scoreInfo;
}

export function nextEnd(state) {
  if (state.end >= ENDS) {
    state.phase = 'matchEnd';
    state.winner = state.scores[0] === state.scores[1]
      ? -1
      : (state.scores[0] > state.scores[1] ? 0 : 1);
    return;
  }
  state.hammer = state.scoreInfo ? state.scoreInfo.nextHammer : state.hammer;
  state.end++;
  state.throwIndex = 0;
  state.thrown = [0, 0];
  state.stones = [];
  state.sweepTrail = [];
  state.scoreInfo = null;
  state.aimAngle = 0;
  state.power = 0;
}

export function resetMatch(state) {
  const fresh = createMatch(state.seed);
  fresh.difficulty = state.difficulty;
  fresh.muted = state.muted;
  Object.assign(state, fresh);
  state.phase = 'aim';
}
