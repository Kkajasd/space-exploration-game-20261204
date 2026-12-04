// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  thrust: 340, // px/s^2 while a thrust key (or nav target) is held
  maxSpeed: 260,
  drag: 0.55, // per second, gentle space drag so the ship stays controllable
  turnRate: 5.2,
  fuelMax: 100,
  fuelBurn: 2.6, // per second of thrust
  hullMax: 100,
  invulnerable: 1.2,
};

export const MISSION = {
  creditTarget: 500, // credits to complete the survey
  orePrice: 6, // credits per unit of ore sold at the station
  dataPrice: 4, // credits per scan data sold at the station
  timeLimit: 360, // seconds before the survey window closes
};

export const PLANET_COUNT = 7;
export const SCAN_RADIUS = 130; // within this of a planet's centre: it is scanned
export const HARVEST_RADIUS = 96; // within this: E / click harvests
export const HARVEST_COOLDOWN = 2.2;

export const STATION = { x: 640, y: 360, radius: 34, dockRadius: 110 };

export const ASTEROID_COUNT = 9;

export const PALETTE = {
  backdrop: '#05070f',
  nebulaA: '#1b2a55',
  nebulaB: '#3d1e4d',
  nebulaC: '#0e3a3a',
  panel: 'rgba(10, 16, 34, 0.88)',
  panelEdge: '#2b3a63',
  text: '#eef2ff',
  muted: '#9aa7c7',
  gold: '#f2c94c',
  cyan: '#4fc3f7',
  green: '#7be495',
  red: '#ff6b5e',
  orange: '#ff9f43',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'nova-drift.best';

/** Planet kinds: name pool, colour, resource and yield. Picked by seed, never copied. */
export const PLANET_KINDS = [
  { kind: 'ocean', colour: '#3f8fd2', glow: '#6db7ff', resource: 'Biomass', value: 3, yield: 6 },
  { kind: 'ember', colour: '#e2572b', glow: '#ff8a5c', resource: 'Ore', value: 4, yield: 7 },
  { kind: 'jungle', colour: '#3fae6a', glow: '#7be495', resource: 'Biomass', value: 3, yield: 6 },
  { kind: 'crystal', colour: '#b678e8', glow: '#d9a7ff', resource: 'Ore', value: 5, yield: 5 },
  { kind: 'ice', colour: '#a8d8e8', glow: '#d6f2ff', resource: 'Data', value: 2, yield: 8 },
  { kind: 'gas', colour: '#d8a24a', glow: '#ffd27a', resource: 'Data', value: 2, yield: 8 },
  { kind: 'dust', colour: '#c98f5f', glow: '#e8b98a', resource: 'Ore', value: 3, yield: 6 },
];

export const PLANET_NAMES = [
  'Thalassa', 'Emberfall', 'Verdania', 'Kessho', 'Glaciem',
  'Aurelia', 'Dustfall', 'Nerida', 'Pyralis', 'Sylvara', 'Ostron', 'Mirrel',
];
