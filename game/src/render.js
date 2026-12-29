// All drawing: the top-down sheet with its painted house, granite stones,
// brushers and frost trail, the club scoreboard, delivery controls and the
// title / help / pause / scoring screens. Canvas 2D only, no images.

import {
  BACK_X, CENTRE_Y, COLOURS, ENDS, HACK_X, HOG_X, HOUSE_R, HOUSE_X,
  NEAR_HOG_X, SHEET, SIDE_BOTTOM, SIDE_TOP, STONE_R, TEAMS, VIEW_H, VIEW_W,
  drawSpeed, powerForSpeed,
} from './config.js';
import { counting, currentTeam, stonesLeft } from './match.js';

export const TITLE_BUTTONS = {
  club: { x: 470, y: 430, w: 150, h: 48 },
  county: { x: 645, y: 430, w: 150, h: 48 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function sans(ctx, str, x, y, size, colour, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Verdana, Geneva, sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// A little drawn hammer — the last-stone advantage marker.
export function drawHammer(ctx, x, y, scale, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  ctx.fillRect(-2.5, -2, 5, 22); // handle
  roundRect(ctx, -11, -12, 22, 11, 3); // head
  ctx.fill();
  ctx.restore();
}

function drawSheet(ctx, state) {
  // Wooden clubhouse border and painted side boards with gorse trim.
  ctx.fillStyle = COLOURS.woodDark;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLOURS.wood;
  for (let x = 0; x < VIEW_W; x += 86) ctx.fillRect(x, 0, 3, VIEW_H);
  roundRect(ctx, SHEET.x - 10, SHEET.y - 10, SHEET.w + 20, SHEET.h + 20, 14);
  ctx.fillStyle = COLOURS.board;
  ctx.fill();
  ctx.strokeStyle = COLOURS.gorseTrim;
  ctx.lineWidth = 4;
  ctx.stroke();
  // Ice with a soft sheen.
  const grad = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  grad.addColorStop(0, COLOURS.ice);
  grad.addColorStop(0.55, '#f4f9fa');
  grad.addColorStop(1, COLOURS.iceShade);
  ctx.fillStyle = grad;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  // Seeded pebble speckle.
  for (const p of state.pebbles) {
    ctx.fillStyle = p.light ? 'rgba(255,255,255,0.55)' : 'rgba(140,170,185,0.35)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // House rings: teal twelve-foot, cream, rust four-foot, cream button ring.
  const rings = [
    [HOUSE_R, COLOURS.ringTeal], [HOUSE_R * 0.66, COLOURS.ringCream],
    [HOUSE_R * 0.36, COLOURS.ringRust], [13, COLOURS.ringCream],
  ];
  for (const [r, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(HOUSE_X, CENTRE_Y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(34,48,58,0.35)';
  ctx.lineWidth = 1.5;
  for (const [r] of rings) {
    ctx.beginPath();
    ctx.arc(HOUSE_X, CENTRE_Y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lines: centre, tee, hog lines, back line, side lines.
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SHEET.x + 8, CENTRE_Y);
  ctx.lineTo(SHEET.x + SHEET.w - 8, CENTRE_Y);
  ctx.moveTo(HOUSE_X, SIDE_TOP);
  ctx.lineTo(HOUSE_X, SIDE_BOTTOM);
  ctx.stroke();
  ctx.fillStyle = COLOURS.hogLine;
  ctx.fillRect(NEAR_HOG_X - 5, SIDE_TOP, 10, SIDE_BOTTOM - SIDE_TOP);
  ctx.fillRect(HOG_X - 5, SIDE_TOP, 10, SIDE_BOTTOM - SIDE_TOP);
  ctx.fillRect(BACK_X - 3, SIDE_TOP, 6, SIDE_BOTTOM - SIDE_TOP);
  ctx.strokeStyle = 'rgba(70,100,115,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(SHEET.x + 6, SIDE_TOP, SHEET.w - 12, SIDE_BOTTOM - SIDE_TOP);
  sans(ctx, 'HOG LINE', HOG_X, SIDE_TOP - 12, 13, COLOURS.hogLine, 'center');
  sans(ctx, 'BACK LINE', BACK_X - 6, SIDE_TOP - 12, 12, COLOURS.line, 'right');
  // The hack: two footholds the deliverer pushes from.
  ctx.fillStyle = '#3c4c56';
  roundRect(ctx, HACK_X - 26, CENTRE_Y - 20, 34, 11, 4); ctx.fill();
  roundRect(ctx, HACK_X - 26, CENTRE_Y + 9, 34, 11, 4); ctx.fill();
  sans(ctx, 'HACK', HACK_X - 8, CENTRE_Y + 44, 12, COLOURS.line, 'center');
  // Free guard zone shading between hog line and house.
  ctx.fillStyle = 'rgba(232,185,28,0.10)';
  ctx.fillRect(HOG_X + 5, SIDE_TOP, HOUSE_X - HOUSE_R - HOG_X - 5,
    SIDE_BOTTOM - SIDE_TOP);
  sans(ctx, 'FREE GUARD ZONE', (HOG_X + HOUSE_X - HOUSE_R) / 2, SIDE_BOTTOM + 13,
    12, '#9a7b10', 'center');
}

// Frost streaks the brushes leave on the ice ahead of a swept stone.
function drawBrushTrail(ctx, state) {
  for (const mark of state.sweepTrail) {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.fillStyle = `rgba(255,255,255,${0.35 + mark.strength * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 7 + mark.strength * 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(190,220,232,${0.5 + mark.strength * 0.4})`;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-24, i * 3.4);
      ctx.lineTo(24, i * 3.4 + (i % 2) * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawStone(ctx, stone, highlight, time) {
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(40,60,75,0.30)';
  ctx.beginPath();
  ctx.ellipse(stone.x + 4, stone.y + 6, STONE_R, STONE_R * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(
    stone.x - 6, stone.y - 6, 3, stone.x, stone.y, STONE_R);
  grad.addColorStop(0, '#c3c8cd');
  grad.addColorStop(0.65, COLOURS.granite);
  grad.addColorStop(1, COLOURS.graniteDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#454b52';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Granite speckle, fixed per stone.
  ctx.fillStyle = 'rgba(60,66,72,0.55)';
  for (let i = 0; i < 7; i++) {
    const a = (stone.id * 37 + i * 51) % 360 * Math.PI / 180;
    const d = 5 + ((stone.id * 13 + i * 7) % 8);
    ctx.beginPath();
    ctx.arc(stone.x + Math.cos(a) * d, stone.y + Math.sin(a) * d, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Coloured handle, turning with the stone's spin.
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -11, -4.5, 22, 5.5, 3);
  ctx.fill();
  ctx.fillStyle = '#2c343b';
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (highlight) {
    const pulse = 3 + Math.sin(time * 5) * 2;
    ctx.strokeStyle = '#ffd83d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_R + 6 + pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// A stylised top-down curler: round shoulders, team jacket, head.
function drawFigure(ctx, x, y, team, lean) {
  const t = TEAMS[team];
  ctx.fillStyle = 'rgba(40,60,75,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 5, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team === 0 ? '#8a5c10' : '#33475e';
  ctx.beginPath();
  ctx.ellipse(x, y, 14, 12, lean || 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = t.handle;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 9, lean || 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + 4, y, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = t.handleDark;
  ctx.beginPath();
  ctx.arc(x + 4, y, 6.5, Math.PI * 0.55, Math.PI * 1.45);
  ctx.fill();
}

// Two brushers working the ice just ahead of the sliding stone.
function drawBrushers(ctx, state) {
  const stone = state.activeStone;
  if (!stone || state.phase !== 'sliding') return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 12) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const sweeping = state.sweepLevel > 0.08;
  const swing = Math.sin(state.time * 16) * (sweeping ? 13 : 4);
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 38 - uy * side * 38;
    const by = stone.y + uy * 38 + ux * side * 38;
    // Broom: shaft from the brusher's hands to a head scrubbing the ice.
    const headX = stone.x + ux * (30 + swing * side) - uy * side * 8;
    const headY = stone.y + uy * (30 + swing * side) + ux * side * 8;
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = sweeping ? '#f2c94c' : '#c9a86a';
    roundRect(ctx, -5, -15, 10, 30, 4);
    ctx.fill();
    ctx.restore();
    drawFigure(ctx, bx, by, stone.team, Math.atan2(uy, ux));
  }
  if (sweeping) {
    sans(ctx, 'SWEEP!', stone.x + 8, stone.y - 52, 19, '#b5502f', 'center');
  }
}

// Dotted delivery line: the first part of the shot with a hint of the bend.
function drawAim(ctx, state, team) {
  const angle = team === 0 ? state.aimAngle
    : (state.aiPlan ? state.aiPlan.angle : 0);
  const spin = team === 0 ? state.spin
    : (state.aiPlan ? state.aiPlan.spin : 0.5);
  ctx.fillStyle = 'rgba(34,48,58,0.75)';
  let x = HACK_X;
  let y = CENTRE_Y;
  let vx = Math.cos(angle);
  let vy = Math.sin(angle);
  for (let i = 0; i < 46; i++) {
    const bend = spin * 0.0011 * (i / 46);
    const nvx = vx - vy * bend;
    const nvy = vy + vx * bend;
    vx = nvx; vy = nvy;
    x += vx * 11;
    y += vy * 11;
    if (i % 2 === 0) {
      ctx.globalAlpha = 0.85 - i / 46 * 0.55;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Curl arrow showing which way the stone will bend.
  const dir = spin >= 0 ? 1 : -1;
  ctx.strokeStyle = TEAMS[team].handleDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(HACK_X + 62, CENTRE_Y + dir * 34, 17,
    dir > 0 ? Math.PI * 1.15 : Math.PI * 0.85,
    dir > 0 ? Math.PI * 1.95 : Math.PI * 0.05, dir < 0);
  ctx.stroke();
  sans(ctx, spin === 0 ? 'NO TURN' : (spin > 0 ? 'CURLS DOWN' : 'CURLS UP'),
    HACK_X + 62, CENTRE_Y + dir * 68, 13, TEAMS[team].ink, 'center');
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(0, 0, VIEW_W, 74);
  ctx.fillStyle = COLOURS.gorseTrim;
  ctx.fillRect(0, 74, VIEW_W, 4);
  text(ctx, 'GRANITE & GORSE', 26, 38, 27, COLOURS.cream);
  sans(ctx, `END ${state.end} / ${ENDS}`, 372, 38, 26, '#ffd83d', 'center');
  // Score, big enough to read at thumbnail size.
  sans(ctx, 'GORSE', 545, 38, 25, TEAMS[0].handle, 'right');
  sans(ctx, `${state.scores[0]} — ${state.scores[1]}`, 640, 38, 36,
    COLOURS.cream, 'center');
  sans(ctx, 'SLATE', 735, 38, 25, '#9db8d9', 'left');
  // Hammer tag naming the team holding last stone.
  drawHammer(ctx, 852, 36, 1.15, '#ffd83d');
  sans(ctx, `HAMMER: ${TEAMS[state.hammer].name}`, 872, 38, 17, '#ffd83d',
    'left');
  const turn = state.phase === 'title' ? 'A club match vs Slate'
    : state.phase === 'matchEnd' ? 'Match over'
    : state.phase === 'scoring' ? 'Scoring the end…'
    : (state.phase === 'sliding' ? state.shotTeam : currentTeam(state)) === 0 ? 'Your stone, Gorse' : 'Slate to play';
  sans(ctx, turn, 1254, 38, 20, COLOURS.cream, 'right');
}

function drawScoreboard(ctx, state) {
  const x = 962;
  const y = 86;
  const w = 294;
  const h = 552;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = COLOURS.panel;
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'CLUB SCOREBOARD', x + w / 2, y + 32, 22, COLOURS.cream, 'center');
  ctx.fillStyle = COLOURS.gorseTrim;
  ctx.fillRect(x + 18, y + 52, w - 36, 3);
  // Per-end columns.
  const colX = (i) => x + 124 + i * 34;
  sans(ctx, 'END', x + 22, y + 84, 15, '#b9c9d4');
  for (let e = 0; e < ENDS; e++) {
    sans(ctx, String(e + 1), colX(e), y + 84, 17,
      e + 1 === state.end ? '#ffd83d' : '#b9c9d4', 'center');
  }
  sans(ctx, 'TOT', x + w - 30, y + 84, 15, '#b9c9d4', 'center');
  for (let team = 0; team < 2; team++) {
    const ry = y + 122 + team * 52;
    ctx.fillStyle = TEAMS[team].handle;
    ctx.beginPath();
    ctx.arc(x + 30, ry, 11, 0, Math.PI * 2);
    ctx.fill();
    sans(ctx, TEAMS[team].name, x + 48, ry, 18, COLOURS.cream);
    if (state.hammer === team) drawHammer(ctx, x + 30, ry + 24, 0.8, '#ffd83d');
    for (let e = 0; e < ENDS; e++) {
      const v = state.endScores[team][e];
      sans(ctx, v === undefined ? '·' : String(v), colX(e), ry, 21,
        COLOURS.cream, 'center');
    }
    sans(ctx, String(state.scores[team]), x + w - 30, ry, 26, '#ffd83d',
      'center');
  }
  // Stones remaining pips.
  let py = y + 238;
  for (let team = 0; team < 2; team++) {
    sans(ctx, `${TEAMS[team].short} stones`, x + 22, py, 16, '#b9c9d4');
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < stonesLeft(state, team)
        ? TEAMS[team].handle : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(x + 150 + i * 17, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    py += 34;
  }
  // Who is counting now.
  const count = counting(state);
  roundRect(ctx, x + 16, py + 4, w - 32, 52, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  const countText = count.team < 0 ? 'House is empty'
    : `${TEAMS[count.team].short} counting ${count.points}`;
  sans(ctx, countText, x + w / 2, py + 30, 19,
    count.team < 0 ? '#b9c9d4' : TEAMS[count.team].handle, 'center');
  py += 76;
  // Shot call / hint.
  const hint = state.phase === 'aim'
    ? 'Aim, hold to charge,\nrelease to deliver'
    : state.phase === 'aiAim' && state.aiPlan
      ? `Slate calls:\n${state.aiPlan.label}`
      : state.phase === 'sliding'
        ? (state.shotTeam === 0
          ? 'Wiggle mouse / mash ←→\nto sweep!'
          : `Slate: ${state.shotLabel}`)
        : state.phase === 'scoring' ? 'Counting the house…'
        : 'First to outscore\nSlate over 4 ends';
  hint.split('\n').forEach((line, i) => {
    sans(ctx, line, x + w / 2, py + i * 26, 17, COLOURS.cream, 'center',
      'normal');
  });
  sans(ctx, `Difficulty: ${state.difficulty === 'club' ? 'Club' : 'County'}`,
    x + w / 2, y + h - 58, 15, '#b9c9d4', 'center', 'normal');
  sans(ctx, 'H help · P pause · M mute · F fast',
    x + w / 2, y + h - 30, 14, '#8fa5b3', 'center', 'normal');
}

function drawBottomBar(ctx, state) {
  const y = 656;
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, 14, y, VIEW_W - 28, 56, 10);
  ctx.fill();
  // Power meter with reference weights.
  const mx = 150;
  const mw = 430;
  sans(ctx, 'WEIGHT', 36, y + 28, 17, COLOURS.cream);
  roundRect(ctx, mx, y + 14, mw, 20, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const power = state.phase === 'aiAim' && state.aiPlan
    ? state.aiPlan.power : state.power;
  if (power > 0) {
    const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, '#7fb069');
    grad.addColorStop(0.55, '#e8b91c');
    grad.addColorStop(1, '#c0392b');
    ctx.fillStyle = grad;
    roundRect(ctx, mx, y + 14, mw * Math.min(1, power), 20, 6);
    ctx.fill();
  }
  const marks = [
    ['GUARD', powerForSpeed(drawSpeed(575))],
    ['DRAW', powerForSpeed(drawSpeed(HOUSE_X - HACK_X))],
    ['HIT', powerForSpeed(405)],
  ];
  marks.forEach(([label, p], i) => {
    const px = mx + mw * Math.min(1, Math.max(0, p));
    ctx.fillStyle = COLOURS.cream;
    ctx.fillRect(px - 1.5, y + 10, 3, 28);
    // GUARD and DRAW sit close together: GUARD labels above the meter,
    // DRAW and HIT below it.
    sans(ctx, label, px, i === 0 ? y + 6 : y + 47, 12, '#b9c9d4', 'center');
  });
  // Turn selector.
  sans(ctx, 'TURN', 606, y + 28, 17, COLOURS.cream);
  for (let i = -2; i <= 2; i++) {
    const cx = 736 + i * 34;
    const active = Math.abs(state.spin - i * 0.5) < 0.01;
    ctx.fillStyle = active ? COLOURS.amber : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(cx, y + 28, 13, 0, Math.PI * 2);
    ctx.fill();
    sans(ctx, i === 0 ? '·' : (i < 0 ? '↺' : '↻'), cx, y + 29, 15,
      active ? '#22303a' : '#b9c9d4', 'center');
  }
  sans(ctx, 'Q/E or wheel', 736, y + 50, 11, '#8fa5b3', 'center', 'normal');
  const help = state.phase === 'aim'
    ? 'Mouse/←→ aim · hold Click/Space = weight · release = deliver'
    : state.phase === 'sliding' && state.shotTeam === 0
      ? 'Sweep: wiggle mouse or mash ← → — farther and straighter'
      : 'Granite & Gorse — a club curling match';
  sans(ctx, help, 1250, y + 28, 16, COLOURS.cream, 'right', 'normal');
}

function banner(ctx, title, sub, colour) {
  roundRect(ctx, 240, 120, 560, sub ? 104 : 76, 14);
  ctx.fillStyle = 'rgba(24,36,44,0.92)';
  ctx.fill();
  ctx.strokeStyle = colour || COLOURS.gorseTrim;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, 520, sub ? 158 : 158, 34, COLOURS.cream, 'center');
  if (sub) sans(ctx, sub, 520, 196, 18, '#ffd83d', 'center');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,38,0.72)';
  ctx.fillRect(0, 78, VIEW_W, VIEW_H - 78);
  roundRect(ctx, 300, 130, 680, 440, 18);
  ctx.fillStyle = 'rgba(246,239,220,0.97)';
  ctx.fill();
  ctx.strokeStyle = COLOURS.gorseTrim;
  ctx.lineWidth = 5;
  ctx.stroke();
  text(ctx, 'GRANITE & GORSE', 640, 196, 54, '#24333d', 'center');
  sans(ctx, 'A club curling match — Gorse (you) vs Slate, 4 ends, 8 stones each',
    640, 240, 18, '#5a6a74', 'center', 'normal');
  const lines = [
    'Aim with the mouse or ← →. Hold Click / Space to charge the weight,',
    'release to deliver. Q / E or the wheel sets the turn — stones curl',
    'late, so aim off and let the bend bring you in behind the guard.',
    'While your stone slides, wiggle the mouse or mash ← → to sweep:',
    'sweeping carries it farther and holds it straighter.',
    'Only the closest stone scores. Last stone of the end is the hammer.',
  ];
  lines.forEach((line, i) => {
    sans(ctx, line, 640, 282 + i * 27, 17, '#33424c', 'center', 'normal');
  });
  for (const [key, label] of [['club', 'CLUB (1)'], ['county', 'COUNTY (2)']]) {
    const b = TITLE_BUTTONS[key];
    const active = state.difficulty === key;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = active ? COLOURS.amber : '#d9d2bd';
    ctx.fill();
    ctx.strokeStyle = '#8a6a10';
    ctx.lineWidth = 2;
    ctx.stroke();
    sans(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 19, '#24333d', 'center');
  }
  sans(ctx, 'Click or press Enter to play', 640, 530, 21, '#b5502f', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,30,38,0.78)';
  ctx.fillRect(0, 78, VIEW_W, VIEW_H - 78);
  roundRect(ctx, 250, 110, 780, 500, 16);
  ctx.fillStyle = 'rgba(246,239,220,0.98)';
  ctx.fill();
  text(ctx, 'HOW TO PLAY', 640, 152, 36, '#24333d', 'center');
  const lines = [
    'AIM — mouse move, or ← → / A D for fine aim.',
    'WEIGHT — hold mouse button or Space; the meter marks GUARD, DRAW',
    'and HIT weights. Release to deliver. Too light hogs, too heavy sails.',
    'TURN — Q / E or mouse wheel. More turn bends the stone later and',
    'harder; sweeping straightens it out again.',
    'SWEEP — wiggle the mouse side to side, mash ← → alternately, or hold',
    'Shift and move. Swept ice is faster: the stone runs farther, straighter.',
    '',
    'SCORING — only the team closest to the button scores, 1 point per',
    'stone nearer than the opponent\u2019s best. Stones must touch the house.',
    'HAMMER — last stone of the end. Lose an end, gain the hammer;',
    'blank an end (no score) and the hammer stays where it was.',
    'FREE GUARD ZONE — for the first four stones, a guard between the',
    'hog line and the house cannot be removed; if it is, the guard is',
    'replaced and the thrown stone comes off.',
    'HOG LINE — a stone that fails to fully cross the far hog line and',
    'touches nothing is removed. Out the side or back: also gone.',
    '',
    'P / Esc pause · H help · M mute · F fast-forward · R rematch',
  ];
  lines.forEach((line, i) => {
    sans(ctx, line, 300, 196 + i * 23, 16.5, '#33424c', 'left', 'normal');
  });
}

function drawMatchEnd(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,38,0.72)';
  ctx.fillRect(0, 78, VIEW_W, VIEW_H - 78);
  roundRect(ctx, 330, 150, 620, 420, 18);
  ctx.fillStyle = 'rgba(246,239,220,0.98)';
  ctx.fill();
  ctx.strokeStyle = COLOURS.gorseTrim;
  ctx.lineWidth = 5;
  ctx.stroke();
  const title = state.winner < 0 ? 'PEELED — A DRAW'
    : state.winner === 0 ? 'GORSE TAKES THE MATCH' : 'SLATE TAKES THE MATCH';
  text(ctx, title, 640, 212, 40, '#24333d', 'center');
  sans(ctx, `Final score  Gorse ${state.scores[0]} — ${state.scores[1]} Slate`,
    640, 258, 24, '#b5502f', 'center');
  // Per-end table.
  const colX = (i) => 560 + i * 62;
  sans(ctx, 'END', 440, 310, 16, '#5a6a74', 'center');
  for (let e = 0; e < ENDS; e++) {
    sans(ctx, String(e + 1), colX(e), 310, 18, '#5a6a74', 'center');
  }
  for (let team = 0; team < 2; team++) {
    const ry = 352 + team * 46;
    sans(ctx, TEAMS[team].name, 440, ry, 20, TEAMS[team].ink, 'center');
    for (let e = 0; e < ENDS; e++) {
      sans(ctx, String(state.endScores[team][e] ?? 0), colX(e), ry, 22,
        '#24333d', 'center');
    }
  }
  sans(ctx, 'Press R or click for a rematch', 640, 500, 20, '#33424c',
    'center');
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSheet(ctx, state);
  drawTopBar(ctx, state);
  drawBrushTrail(ctx, state);
  const countingIds = new Set(
    state.phase === 'scoring' && state.scoreInfo
      ? state.scoreInfo.stones.map((s) => s.id) : []);
  for (const stone of state.stones) {
    if (!stone.removed) {
      drawStone(ctx, stone, countingIds.has(stone.id), state.time);
    }
  }
  // Deliverer at the hack, and the stone about to be thrown.
  if (state.phase === 'aim' || state.phase === 'aiAim') {
    const team = currentTeam(state);
    drawAim(ctx, state, team);
    drawFigure(ctx, HACK_X - 40, CENTRE_Y + 40, team, 0.2);
    drawStone(ctx, {
      team, x: HACK_X, y: CENTRE_Y, angle: state.spin * 0.6, id: 99,
    }, false, state.time);
  }
  if (state.phase === 'sliding' && state.deliveryT < 0.9 &&
      state.activeStone) {
    const s = state.activeStone;
    drawFigure(ctx, Math.max(HACK_X - 20, s.x - 46), s.y + 30, s.team, 0.3);
  }
  drawBrushers(ctx, state);
  drawScoreboard(ctx, state);
  drawBottomBar(ctx, state);
  if (state.message && state.messageTimer > 0) {
    banner(ctx, state.message, '', COLOURS.hogLine);
  }
  if (state.phase === 'scoring' && state.scoreInfo) {
    const info = state.scoreInfo;
    const title = info.blank
      ? `END ${state.end} BLANKED`
      : `${TEAMS[info.team].name} SCORES ${info.points[info.team]}`;
    const sub = `Hammer to ${TEAMS[info.nextHammer].short} next end · ` +
      `Gorse ${state.scores[0]} — ${state.scores[1]} Slate`;
    banner(ctx, title, sub);
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'matchEnd') drawMatchEnd(ctx, state);
  if (state.help) drawHelp(ctx);
  if (state.paused && !state.help) {
    banner(ctx, 'PAUSED', 'P or Esc to resume');
  }
}
