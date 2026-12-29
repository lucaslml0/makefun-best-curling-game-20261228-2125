// Mouse and keyboard input. Both are full control schemes on their own:
// mouse move aims, holding the button charges, the wheel sets the turn and
// wiggling sweeps; arrows aim and sweep, Space charges, Q/E set the turn.

export function attachInput(canvas, handlers) {
  const keys = new Set();
  let lastMouse = null;
  let lastWiggleDir = 0;
  let wiggleTravel = 0;
  let lastSweepKey = '';

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 720,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = toLogical(event);
    handlers.onMouseMove(pos.x, pos.y);
    // Sweeping: side-to-side wiggle in front of the stone. Each direction
    // change after a short travel counts as one brush stroke.
    if (lastMouse) {
      const dx = pos.x - lastMouse.x;
      const dy = pos.y - lastMouse.y;
      const travel = Math.abs(dx) + Math.abs(dy) * 0.6;
      const dir = Math.sign(dx) || Math.sign(dy);
      if (dir !== 0 && dir !== lastWiggleDir) {
        if (wiggleTravel > 14) handlers.onSweepStroke();
        wiggleTravel = 0;
        lastWiggleDir = dir;
      } else {
        wiggleTravel += travel;
      }
      if (keys.has('shift')) handlers.onSweepHold(travel);
    }
    lastMouse = pos;
  });

  canvas.addEventListener('mousedown', (event) => {
    const pos = toLogical(event);
    handlers.onPress(pos.x, pos.y);
  });
  window.addEventListener('mouseup', () => handlers.onRelease());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    handlers.onWheel(event.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    const pos = toLogical(touch);
    handlers.onMouseMove(pos.x, pos.y);
    handlers.onPress(pos.x, pos.y);
  }, { passive: true });
  canvas.addEventListener('touchmove', (event) => {
    const touch = event.touches[0];
    const pos = toLogical(touch);
    handlers.onMouseMove(pos.x, pos.y);
    handlers.onSweepStroke();
  }, { passive: true });
  canvas.addEventListener('touchend', () => handlers.onRelease());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ']
        .includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key === 'shift' ? 'shift' : key);
    // Alternating Left/Right mashes out brush strokes while sliding.
    if (key === 'arrowleft' || key === 'arrowright') {
      if (lastSweepKey && lastSweepKey !== key) handlers.onSweepStroke();
      lastSweepKey = key;
    }
    handlers.onKey(key, true);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key === 'shift' ? 'shift' : key);
    handlers.onKey(key, false);
  });

  return { keys };
}
