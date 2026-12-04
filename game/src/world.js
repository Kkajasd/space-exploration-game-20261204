// The game's rules and state, with no drawing and no browser in it: the survey ship, the
// seven planets of the Veridian Reach, drifting asteroids, the home station, scanning,
// harvesting, selling, fuel, hull and the log of what was found. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.
import {
  ASTEROID_COUNT, FIELD, HARVEST_COOLDOWN, HARVEST_RADIUS, MISSION,
  PLANET_COUNT, PLANET_KINDS, PLANET_NAMES, SCAN_RADIUS, SHIP, STATION,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_SCAN = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SOLD = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;

const LOG_MAX = 8;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const ship = {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax, invulnerable: 0,
  };
  const nav = { x: 0, y: 0, active: false };
  const planets = [];
  const asteroids = [];
  const stars = [];
  const log = [];
  const state = {
    ship, nav, planets, asteroids, stars, log,
    credits: 0, ore: 0, data: 0, biomass: 0,
    scanned: 0, harvested: 0, sold: 0,
    elapsed: 0, timeLeft: MISSION.timeLimit,
    harvestTimer: 0, message: '', messageTimer: 0,
  };

  function addLog(text) {
    log.push(text);
    if (log.length > LOG_MAX) log.shift();
  }

  function buildStars() {
    stars.length = 0;
    for (let i = 0; i < 260; i += 1) {
      stars.push({
        x: random() * FIELD.width, y: random() * FIELD.height,
        r: 0.6 + random() * 1.7, tw: random() * Math.PI * 2,
        warm: random() < 0.25,
      });
    }
  }

  function buildPlanets() {
    planets.length = 0;
    const names = [...PLANET_NAMES];
    const kinds = [...PLANET_KINDS];
    // Shuffle both pools with the seed, then place planets clear of the station and each other.
    for (let i = names.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    for (let i = kinds.length - 1; i > 0; i -= 1) {
      const k = Math.floor(random() * (i + 1));
      [kinds[i], kinds[k]] = [kinds[k], kinds[i]];
    }
    for (let n = 0; n < PLANET_COUNT; n += 1) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 60; tries += 1) {
        x = 110 + random() * (FIELD.width - 220);
        y = 110 + random() * (FIELD.height - 220);
        let clear = dist(x, y, STATION.x, STATION.y) > 190;
        for (const p of planets) if (dist(x, y, p.x, p.y) < 190) clear = false;
        if (clear) break;
      }
      const kind = kinds[n % kinds.length];
      planets.push({
        name: names[n], kind: kind.kind, colour: kind.colour, glow: kind.glow,
        resource: kind.resource, value: kind.value, yieldLeft: kind.yield,
        x, y, radius: 26 + random() * 16,
        ring: random() < 0.4, spin: random() * Math.PI * 2,
        scanned: false, harvests: 0,
      });
    }
  }

  function buildAsteroids() {
    asteroids.length = 0;
    for (let i = 0; i < ASTEROID_COUNT; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 18 + random() * 34;
      asteroids.push({
        x: random() * FIELD.width, y: random() * FIELD.height,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        radius: 9 + random() * 13, rot: random() * Math.PI * 2,
        rotSpeed: (random() - 0.5) * 1.2, seed: random() * 100,
      });
    }
  }

  function reset() {
    ship.x = STATION.x + 90;
    ship.y = STATION.y + 60;
    ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.fuelMax; ship.hull = SHIP.hullMax; ship.invulnerable = 0;
    nav.active = false;
    state.credits = 0; state.ore = 0; state.data = 0; state.biomass = 0;
    state.scanned = 0; state.harvested = 0; state.sold = 0;
    state.elapsed = 0; state.timeLeft = MISSION.timeLimit;
    state.harvestTimer = 0; state.message = ''; state.messageTimer = 0;
    log.length = 0;
    buildStars();
    buildPlanets();
    buildAsteroids();
    addLog('Survey launched from Haven Station.');
    addLog(`Goal: ${MISSION.creditTarget} credits before the window closes.`);
  }

  function scanPlanet(p) {
    p.scanned = true;
    state.scanned += 1;
    state.data += 1;
    addLog(`Scanned ${p.name} — ${p.kind} world, ${p.resource} rich.`);
    return EVENT_SCAN;
  }

  function harvestPlanet(p) {
    if (p.yieldLeft <= 0) {
      state.message = `${p.name} is tapped out.`;
      state.messageTimer = 2;
      return 0;
    }
    p.yieldLeft -= 1;
    p.harvests += 1;
    state.harvested += 1;
    state.harvestTimer = HARVEST_COOLDOWN;
    if (p.resource === 'Ore') state.ore += p.value;
    else if (p.resource === 'Data') state.data += p.value;
    else state.biomass += p.value;
    addLog(`Harvested ${p.value} ${p.resource} from ${p.name} (${p.yieldLeft} left).`);
    return EVENT_HARVEST;
  }

  function sellAtStation() {
    const oreValue = state.ore * MISSION.orePrice;
    const dataValue = state.data * MISSION.dataPrice;
    const bioValue = state.biomass * MISSION.orePrice;
    const total = oreValue + dataValue + bioValue;
    ship.fuel = SHIP.fuelMax; // docking always refills the tanks
    if (total <= 0) return 0;
    state.credits += total;
    state.sold += total;
    state.ore = 0; state.data = 0; state.biomass = 0;
    addLog(`Sold cargo at Haven Station: +${total} credits, tanks refilled.`);
    return EVENT_SOLD;
  }

  function nearestPlanet() {
    let best = null;
    let bestD = Infinity;
    for (const p of planets) {
      const d = dist(ship.x, ship.y, p.x, p.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  /**
   * One fixed step. `thrust` is a unit vector (or null) from keys or the nav target;
   * `harvest` is true when the player pressed the harvest key this frame.
   */
  function step(dt, thrust, harvest) {
    let events = 0;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, MISSION.timeLimit - state.elapsed);
    if (state.harvestTimer > 0) state.harvestTimer -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Thrust: accelerate, burn fuel, face the direction of travel.
    if (thrust && ship.fuel > 0) {
      ship.vx += thrust.x * SHIP.thrust * dt;
      ship.vy += thrust.y * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 4) ship.angle = Math.atan2(ship.vy, ship.vx);
    }
    // Gentle drag, then clamp speed.
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Bounce softly off the edge of the Reach.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Planets: drift spin, scan on approach, harvest on command.
    for (const p of planets) {
      p.spin += dt * 0.1;
      const d = dist(ship.x, ship.y, p.x, p.y);
      if (!p.scanned && d < SCAN_RADIUS + p.radius) events |= scanPlanet(p);
      if (d < p.radius + SHIP.radius + 6) {
        // Soft push out of the planet so the ship never overlaps it.
        const push = (p.radius + SHIP.radius + 6 - d) || 0.1;
        const nx = (ship.x - p.x) / (d || 1);
        const ny = (ship.y - p.y) / (d || 1);
        ship.x += nx * push;
        ship.y += ny * push;
        ship.vx = ship.vx * 0.4 + nx * 30;
        ship.vy = ship.vy * 0.4 + ny * 30;
      }
    }
    if (harvest && state.harvestTimer <= 0) {
      const p = nearestPlanet();
      if (p && dist(ship.x, ship.y, p.x, p.y) < HARVEST_RADIUS + p.radius) {
        events |= harvestPlanet(p);
      } else {
        state.message = 'Nothing to harvest here — fly closer to a planet.';
        state.messageTimer = 2;
      }
    }

    // Asteroids drift, wrap, and hurt on impact.
    for (const a of asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotSpeed * dt;
      if (a.x < -a.radius) a.x = FIELD.width + a.radius;
      if (a.x > FIELD.width + a.radius) a.x = -a.radius;
      if (a.y < -a.radius) a.y = FIELD.height + a.radius;
      if (a.y > FIELD.height + a.radius) a.y = -a.radius;
      const d = dist(ship.x, ship.y, a.x, a.y);
      if (d < a.radius + SHIP.radius && ship.invulnerable === 0) {
        ship.hull -= 12;
        ship.invulnerable = SHIP.invulnerable;
        ship.vx = ((ship.x - a.x) / (d || 1)) * 140;
        ship.vy = ((ship.y - a.y) / (d || 1)) * 140;
        addLog('Hull hit by an asteroid! −12 hull.');
        events |= EVENT_HIT;
      }
    }

    // Docking at the station sells cargo and refuels.
    if (dist(ship.x, ship.y, STATION.x, STATION.y) < STATION.dockRadius) {
      const sold = sellAtStation();
      if (sold) events |= sold;
    }

    // End conditions: survey complete, hull gone, fuel gone adrift, or time up.
    if (state.credits >= MISSION.creditTarget) {
      events |= EVENT_WIN;
    } else if (ship.hull <= 0) {
      ship.hull = 0;
      events |= EVENT_OVER;
    } else if (ship.fuel <= 0 && speed < 6) {
      addLog('Out of fuel — drifting. Survey failed.');
      events |= EVENT_OVER;
    } else if (state.timeLeft <= 0) {
      addLog('Survey window closed.');
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, nearestPlanet };
}
