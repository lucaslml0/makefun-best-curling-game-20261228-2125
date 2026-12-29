// Stone physics: sliding, late curl, sweeping effect and collisions.
// Fixed-timestep integration (the caller steps at 1/120 s) keeps every
// shot deterministic for a given seed and input.

import {
  BACK_X, FRICTION, RESTITUTION, SIDE_BOTTOM, SIDE_TOP, STONE_R,
  STOP_SPEED, SWEEP_CURL, SWEEP_FRICTION,
} from './config.js';

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, spin: 0, angle: 0,
    moving: false, removed: false, id: 0,
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// How far a stone with this spin bends sideways over a full draw, in px.
// The AI uses it to aim off; the player learns it by eye.
export function expectedCurl(spin) {
  return spin * 52;
}

// Advance every stone by dt. `sweeping` is true while the brushers are
// working on `activeStone`; events collects collision impacts for audio.
export function stepStones(stones, activeStone, sweeping, dt, events) {
  for (const s of stones) {
    if (s.removed || !s.moving) continue;
    const speed = stoneSpeed(s);
    if (speed <= STOP_SPEED) {
      s.vx = 0; s.vy = 0; s.moving = false;
      continue;
    }
    const swept = sweeping && s === activeStone;
    const friction = FRICTION * (swept ? SWEEP_FRICTION : 1);
    // Curl: lateral acceleration from the turn on the handle. It is gentle
    // at delivery speed and grows as the stone slows — the classic late
    // bend that makes a draw swing in behind a guard at the end.
    const curlGain = Math.min(1.7, Math.max(0.5, 190 / (speed + 70)));
    const curlAccel = s.spin * 10.5 * curlGain * (swept ? SWEEP_CURL : 1);
    // Perpendicular to travel, on the side the handle is turning toward.
    const px = -s.vy / speed;
    const py = s.vx / speed;
    s.vx += px * curlAccel * dt;
    s.vy += py * curlAccel * dt;
    // Friction opposes travel and never reverses the stone.
    const newSpeed = Math.max(0, speed - friction * dt);
    const scale = speed > 0 ? newSpeed / speed : 0;
    s.vx *= scale;
    s.vy *= scale;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (newSpeed <= STOP_SPEED) {
      s.vx = 0; s.vy = 0; s.moving = false;
    }
    // Fully out of the sheet: gone.
    if (s.y < SIDE_TOP - STONE_R || s.y > SIDE_BOTTOM + STONE_R ||
        s.x - STONE_R > BACK_X) {
      s.removed = true;
      s.moving = false;
      s.vx = 0; s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }
  collide(stones, events);
}

// Equal-mass stone collisions: impulse along the line of centres with a
// little energy loss, positional separation, and a whisper of spin transfer
// on glancing hits so raises and hit-and-rolls behave.
function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_R * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never rest inside each other.
      const push = (minDist - dist) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const closing = rvx * nx + rvy * ny;
      if (closing >= 0) continue; // already parting
      const impulse = -(1 + RESTITUTION) * closing / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // Tangential rub transfers a little turn to the struck stone.
      const tangent = rvx * -ny + rvy * nx;
      b.spin += tangent * 0.0016;
      a.spin -= tangent * 0.0012;
      a.moving = stoneSpeed(a) > STOP_SPEED;
      b.moving = stoneSpeed(b) > STOP_SPEED;
      events.push({
        type: 'hit', a, b,
        impact: Math.min(1, Math.abs(closing) / 260),
        x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
      });
    }
  }
}
