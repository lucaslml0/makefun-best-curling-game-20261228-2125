// Granite & Gorse — entry point and game loop. A four-end club curling
// match against the Slate AI: aim, charge the weight, set the turn, sweep
// the stone home. Fixed-timestep physics, seeded randomness, synthesized
// audio, and ?seed= / ?shot= hooks for reproducible staged screenshots.

import {
  CENTRE_Y, HACK_X, VIEW_H, VIEW_W,
} from './config.js';
import {
  createMatch, currentTeam, deliver, nextEnd, resetMatch, scoreEnd,
  settleShot,
} from './match.js';
import { anyMoving, stepStones, stoneSpeed } from './physics.js';
import { aiWantsSweep, planAiShot } from './ai.js';
import { attachInput } from './input.js';
import { TITLE_BUTTONS, drawGame } from './render.js';
import { applyShot } from './shots.js';
import {
  brushSwish, crowdSwell, ensureAudio, scoreChime, setMuted, setRumble,
  stoneClick, uiClick,
} from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const state = createMatch(seed);
if (shot) applyShot(state, shot);

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W,
    window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW_H * scale) / 2)}px`;
  canvas.style.position = 'absolute';
}
window.addEventListener('resize', resize);
resize();

function announce(message) {
  if (statusEl) statusEl.textContent = message;
}

function startMatch() {
  ensureAudio();
  uiClick();
  resetMatch(state);
  beginTurn();
  announce('Match started. Gorse has the hammer in end one.');
}

function beginTurn() {
  state.power = 0;
  state.charging = false;
  state.sweepLevel = 0;
  if (currentTeam(state) === 1) {
    state.phase = 'aiAim';
    state.aiPlan = planAiShot(state);
    state.aiTimer = 1.5;
  } else {
    state.phase = 'aim';
    state.aimAngle = 0;
  }
}

function throwStone(team, angle, power, spin, label) {
  deliver(state, team, angle, power, spin, label);
  announce(`${team === 0 ? 'Gorse' : 'Slate'} delivers: ${label || 'stone away'}.`);
}

function finishShot() {
  const message = settleShot(state);
  setRumble(0, false);
  if (message) {
    state.message = message;
    state.messageTimer = 2.6;
    announce(message);
  }
  if (state.throwIndex >= 16) {
    const info = scoreEnd(state);
    state.phase = 'scoring';
    state.scoreTimer = 3.6;
    scoreChime(info.team === 0);
    if (info.points[info.team] >= 3) crowdSwell();
    announce(info.blank
      ? `End ${state.end} blanked.`
      : `${info.team === 0 ? 'Gorse' : 'Slate'} scores ${info.points[info.team]}.`);
  } else {
    beginTurn();
  }
}

function update(dt) {
  if (state.frozen || state.paused || state.help) return;
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;

  if (state.phase === 'aim' && state.charging) {
    state.power += state.chargeDir * dt * 0.62;
    if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
    if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
  }

  if (state.phase === 'aiAim') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiPlan) {
      const plan = state.aiPlan;
      throwStone(1, plan.angle, plan.power, plan.spin, plan.label);
    }
  }

  if (state.phase === 'sliding') {
    state.deliveryT += dt;
    // Sweeping: the player's brush strokes decay; the AI sweeps by plan.
    if (state.shotTeam === 1) {
      state.sweepLevel = aiWantsSweep(state)
        ? Math.min(1, state.sweepLevel + dt * 3)
        : Math.max(0, state.sweepLevel - dt * 2);
    } else {
      state.sweepLevel = Math.max(0, state.sweepLevel - dt * 1.5);
    }
    const sweeping = state.sweepLevel > 0.25;
    const active = state.activeStone;
    if (sweeping && active && active.moving) {
      // Lay frost where the brushes are working, just ahead of the stone.
      const speed = stoneSpeed(active) || 1;
      state.sweepTrail.push({
        x: active.x + (active.vx / speed) * 34,
        y: active.y + (active.vy / speed) * 34,
        angle: Math.atan2(active.vy, active.vx),
        strength: state.sweepLevel,
      });
      if (state.sweepTrail.length > 90) state.sweepTrail.shift();
      if (state.time % 0.22 < dt) brushSwish(state.sweepLevel);
    }
    const events = [];
    const steps = state.fast ? 3 : 1;
    for (let i = 0; i < steps; i++) {
      stepStones(state.stones, active, sweeping, dt, events);
    }
    for (const event of events) {
      if (event.type === 'hit') {
        stoneClick(event.impact);
        if (event.a === active || event.b === active) {
          state.touchedStone = true;
        }
        if (event.impact > 0.72) crowdSwell();
      }
    }
    if (active) setRumble(stoneSpeed(active), sweeping);
    if (!anyMoving(state.stones)) finishShot();
  }

  if (state.phase === 'scoring') {
    state.scoreTimer -= dt;
    if (state.scoreTimer <= 0) {
      nextEnd(state);
      if (state.phase !== 'matchEnd') beginTurn();
      else announce('Match over. Press R for a rematch.');
    }
  }
}

// --- Input wiring -------------------------------------------------------

function aimFromMouse(x, y) {
  if (state.phase !== 'aim') return;
  const angle = Math.atan2(y - CENTRE_Y, Math.max(60, x - HACK_X));
  state.aimAngle = Math.max(-0.16, Math.min(0.16, angle));
}

function press(x, y) {
  ensureAudio();
  if (state.help) { state.help = false; return; }
  if (state.phase === 'title') {
    for (const key of ['club', 'county']) {
      const b = TITLE_BUTTONS[key];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        state.difficulty = key;
        uiClick();
        return;
      }
    }
    startMatch();
    return;
  }
  if (state.phase === 'matchEnd') { startMatch(); return; }
  if (state.phase === 'aim' && !state.paused) {
    state.charging = true;
    state.power = 0;
    state.chargeDir = 1;
  }
}

function release() {
  if (state.phase === 'aim' && state.charging && !state.paused) {
    state.charging = false;
    throwStone(0, state.aimAngle, state.power, state.spin, 'Your stone');
  }
}

function sweepStroke() {
  if (state.phase === 'sliding' && state.shotTeam === 0) {
    state.sweepLevel = Math.min(1, state.sweepLevel + 0.45);
    state.sweepSide = -state.sweepSide;
  }
}

attachInput(canvas, {
  onMouseMove: aimFromMouse,
  onPress: press,
  onRelease: release,
  onWheel: (dir) => {
    if (state.phase === 'aim') {
      state.spin = Math.max(-1, Math.min(1, state.spin + dir * 0.5));
    }
  },
  onSweepStroke: sweepStroke,
  onSweepHold: (travel) => {
    if (state.phase === 'sliding' && state.shotTeam === 0 && travel > 2) {
      state.sweepLevel = Math.min(1, state.sweepLevel + travel * 0.012);
    }
  },
  onKey: (key, down) => {
    if (!down) {
      if (key === ' ') release();
      return;
    }
    ensureAudio();
    if (key === 'h') { state.help = !state.help; return; }
    if (key === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      return;
    }
    if (key === 'p' || key === 'escape') {
      state.paused = !state.paused;
      return;
    }
    if (key === 'f') { state.fast = !state.fast; return; }
    if (state.phase === 'title') {
      if (key === '1') state.difficulty = 'club';
      if (key === '2') state.difficulty = 'county';
      if (key === 'enter' || key === ' ') startMatch();
      return;
    }
    if (state.phase === 'matchEnd' && (key === 'r' || key === 'enter')) {
      startMatch();
      return;
    }
    if (state.phase === 'aim' && !state.paused) {
      if (key === 'arrowleft' || key === 'a') {
        state.aimAngle = Math.max(-0.16, state.aimAngle - 0.004);
      }
      if (key === 'arrowright' || key === 'd') {
        state.aimAngle = Math.min(0.16, state.aimAngle + 0.004);
      }
      if (key === 'q') state.spin = Math.max(-1, state.spin - 0.5);
      if (key === 'e') state.spin = Math.min(1, state.spin + 0.5);
      if (key === ' ' && !state.charging) {
        state.charging = true;
        state.power = 0;
        state.chargeDir = 1;
      }
    }
  },
});

// --- Loop: fixed 1/120 s physics steps, render every frame -------------

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
drawGame(ctx, state);
requestAnimationFrame(frame);
