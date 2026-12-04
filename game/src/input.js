// Keyboard + mouse, nothing else: WASD / arrows thrust, E or Space harvests, P pauses,
// Enter / click confirms, and a click on empty space sets a nav target the ship flies to.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HARVEST = 4;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  e: ACTION_HARVEST,
  E: ACTION_HARVEST,
};

const KEY_DIRECTIONS = {
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let navTarget = null; // {x, y} in field coordinates, or null
  let mouse = { x: 0, y: 0 };

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
  }

  window.addEventListener('keydown', (event) => {
    if (KEY_ACTIONS[event.key] !== undefined) {
      queued |= KEY_ACTIONS[event.key];
      if (event.key === ' ') event.preventDefault();
    }
    if (KEY_DIRECTIONS[event.key] !== undefined) {
      held.add(event.key);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.key));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event.clientX, event.clientY);
    mouse = p;
    navTarget = p;
    queued |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => {
    mouse = toField(event.clientX, event.clientY);
  });

  function direction() {
    let x = 0;
    let y = 0;
    for (const key of held) {
      const d = KEY_DIRECTIONS[key];
      if (d) { x += d[0]; y += d[1]; }
    }
    if (x === 0 && y === 0) return null; // no keys: the nav target (if any) steers
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  function takeNavTarget() {
    const target = navTarget;
    navTarget = null;
    return target;
  }

  return { direction, takeActions, takeNavTarget, get mouse() { return mouse; } };
}
