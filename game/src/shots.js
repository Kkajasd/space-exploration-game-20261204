// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (fly to the
// nearest unscanned planet, harvest when close, dock to sell when the hold is full), so the
// frame is what a short game really looks like and the same seed always gives the same frame.
import { FIELD, HARVEST_RADIUS, MISSION, SHIP, STATION, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward `target`, dodging an asteroid directly ahead by veering sideways. */
function steer(state, target) {
  const ship = state.ship;
  let dx = target.x - ship.x;
  let dy = target.y - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return null;
  dx /= d; dy /= d;
  for (const a of state.asteroids) {
    const ax = a.x - ship.x;
    const ay = a.y - ship.y;
    const ahead = ax * dx + ay * dy;
    const side = Math.abs(ax * dy - ay * dx);
    if (ahead > 0 && ahead < 120 && side < a.radius + SHIP.radius + 14) {
      // Veer perpendicular, away from the rock.
      const s = (ax * dy - ay * dx) > 0 ? -1 : 1;
      return { x: -dy * s, y: dx * s };
    }
  }
  return { x: dx, y: dy };
}

/** The autopilot's goal: the nearest unscanned planet, else the richest unharvested one,
 * else the station when the hold is full or fuel is low. */
function pickTarget(state) {
  const ship = state.ship;
  const cargo = state.ore + state.data + state.biomass;
  const distStation = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  if ((cargo >= 12 || ship.fuel < 30) && distStation > 40) return { x: STATION.x, y: STATION.y };
  let best = null;
  let bestScore = Infinity;
  for (const p of state.planets) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    const score = d + (p.scanned ? 400 : 0) + (p.yieldLeft === 0 ? 800 : 0);
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best ? { x: best.x, y: best.y } : { x: FIELD.width / 2, y: FIELD.height / 2 };
}

function autopilot(state) {
  const target = pickTarget(state);
  const ship = state.ship;
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  // Arrived: stop thrusting and let drag settle the ship.
  if (d < 26) return { thrust: null, harvest: false };
  // Harvest when a planet is in range and the hold is not full of that planet's goods.
  let harvest = false;
  for (const p of state.planets) {
    if (p.yieldLeft > 0 && Math.hypot(ship.x - p.x, ship.y - p.y) < HARVEST_RADIUS + p.radius) {
      harvest = true;
    }
  }
  return { thrust: steer(state, target), harvest };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, null, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let over = false;
  let won = false;
  for (let index = 0; index < limit / STEP; index += 1) {
    const pilot = autopilot(world.state);
    const events = world.step(STEP, pilot.thrust, pilot.harvest);
    if (events & EVENT_WIN) { won = true; break; }
    if (events & EVENT_OVER) { over = true; break; }
  }
  if (won) return { screen: SCREEN_WIN, best: world.state.credits };
  if (over) return { screen: SCREEN_OVER, best: world.state.credits };
  return { screen: SCREEN_PLAY, best: world.state.credits };
}
