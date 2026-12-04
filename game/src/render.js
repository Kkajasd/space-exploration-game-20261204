// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Canvas shapes and gradients, canvas text for the HUD and the panels.
import { FIELD, FONT, MISSION, PALETTE, SHIP, STATION } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }

  function drawBackground(state, now) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Nebulae: three soft radial washes, fixed in the sky.
    const nebulae = [
      [300, 170, 320, PALETTE.nebulaA], [1020, 520, 340, PALETTE.nebulaB],
      [950, 130, 260, PALETTE.nebulaC], [220, 560, 220, PALETTE.nebulaB],
    ];
    for (const [x, y, r, colour] of nebulae) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, colour);
      g.addColorStop(1, 'rgba(5,7,15,0)');
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    // Stars, gently twinkling.
    for (const s of state.stars) {
      const tw = 0.55 + 0.45 * Math.sin(now / 700 + s.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe9ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(p) {
    const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.4, p.x, p.y, p.radius * 2.1);
    glow.addColorStop(0, p.glow + '55');
    glow.addColorStop(1, 'rgba(5,7,15,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    if (p.ring) {
      ctx.strokeStyle = p.glow + 'aa';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.5, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    const body = ctx.createRadialGradient(
      p.x - p.radius * 0.35, p.y - p.radius * 0.4, p.radius * 0.1,
      p.x, p.y, p.radius,
    );
    body.addColorStop(0, p.glow);
    body.addColorStop(0.55, p.colour);
    body.addColorStop(1, '#0a0e1e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface patches, rotating slowly with the planet.
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 3; i += 1) {
      const a = p.spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.ellipse(
        p.x + Math.cos(a) * p.radius * 0.45, p.y + Math.sin(a) * p.radius * 0.3,
        p.radius * 0.34, p.radius * 0.18, a, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
    // Name tag + state.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y - p.radius - 22);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = p.scanned ? PALETTE.green : PALETTE.muted;
    const status = p.scanned
      ? (p.yieldLeft > 0 ? `${p.resource} ×${p.yieldLeft} left` : 'tapped out')
      : 'unscanned — fly close';
    ctx.fillText(status, p.x, p.y - p.radius - 8);
    if (!p.scanned) {
      ctx.strokeStyle = 'rgba(238,242,255,0.25)';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 130, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawStation() {
    const { x, y, radius } = STATION;
    const glow = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius * 2.4);
    glow.addColorStop(0, 'rgba(79,195,247,0.35)');
    glow.addColorStop(1, 'rgba(5,7,15,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(79,195,247,0.4)';
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.arc(x, y, STATION.dockRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Spinning ring station.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(performance.now() / 4000);
    ctx.strokeStyle = '#8fd8ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#2b3a63';
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#cfe9ff';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HAVEN STATION', x, y - radius - 22);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('dock here to sell cargo + refuel', x, y - radius - 8);
  }

  function drawAsteroid(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6b5a4a';
    ctx.strokeStyle = '#8a7a68';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.radius * (0.78 + 0.22 * Math.sin(a.seed + i * 2.3));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawShip(state, now) {
    const s = state.ship;
    const blink = s.invulnerable > 0 && Math.floor(now / 120) % 2 === 0;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    if (blink) ctx.globalAlpha = 0.35;
    // Engine flame when thrusting.
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 30 && s.fuel > 0) {
      const flame = 10 + Math.random() * 8;
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(-12 - flame, 0);
      ctx.lineTo(-12, -5);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a small survey ship, nose to the right.
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, 9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Nav target marker.
    if (state.nav.active) {
      ctx.strokeStyle = 'rgba(79,195,247,0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(state.nav.x, state.nav.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(state.nav.x - 14, state.nav.y);
      ctx.lineTo(state.nav.x - 6, state.nav.y);
      ctx.moveTo(state.nav.x + 6, state.nav.y);
      ctx.lineTo(state.nav.x + 14, state.nav.y);
      ctx.moveTo(state.nav.x, state.nav.y - 14);
      ctx.lineTo(state.nav.x, state.nav.y - 6);
      ctx.moveTo(state.nav.x, state.nav.y + 6);
      ctx.lineTo(state.nav.x, state.nav.y + 14);
      ctx.stroke();
    }
  }

  function drawHud(state) {
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 46);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 46, FIELD.width, 1);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NOVA DRIFT', 14, 24);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`⬢ ${state.credits} / ${MISSION.creditTarget} credits`, 170, 24);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Ore ${state.ore} · Data ${state.data} · Biomass ${state.biomass}`, 380, 24);
    ctx.fillStyle = state.timeLeft < 60 ? PALETTE.red : PALETTE.muted;
    const mm = Math.floor(state.timeLeft / 60);
    const ss = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
    ctx.fillText(`⏱ ${mm}:${ss}`, 700, 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Scanned ${state.scanned}/7`, 790, 24);
    bar(ctx, 900, 15, 120, 16, state.ship.fuel / SHIP.fuelMax,
      state.ship.fuel < 25 ? PALETTE.red : PALETTE.orange, `FUEL ${Math.ceil(state.ship.fuel)}`);
    bar(ctx, 1030, 15, 120, 16, state.ship.hull / SHIP.hullMax,
      state.ship.hull < 30 ? PALETTE.red : PALETTE.green, `HULL ${Math.ceil(state.ship.hull)}`);
    // Log panel, bottom left.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(12, FIELD.height - 24 - state.log.length * 18 - 10, 430, state.log.length * 18 + 10);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(12.5, FIELD.height - 24 - state.log.length * 18 - 10.5, 430, state.log.length * 18 + 10);
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('— SURVEY LOG —', 22, FIELD.height - 24 - state.log.length * 18 + 4);
    state.log.forEach((line, i) => {
      ctx.fillStyle = i === state.log.length - 1 ? PALETTE.text : PALETTE.muted;
      ctx.fillText(line, 22, FIELD.height - 24 - (state.log.length - 1 - i) * 18 + 4);
    });
    // Hint bar, bottom right.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('WASD / arrows: thrust · click: set course · E: harvest · P: pause', FIELD.width - 14, FIELD.height - 12);
    // Transient message, centre.
    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 78);
    }
  }

  function panel(title, lines, accent) {
    const w = 560;
    const h = 120 + lines.length * 26;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(3,5,12,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = accent;
    ctx.font = `700 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, FIELD.width / 2, y + 56);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, y + 96 + i * 26));
  }

  function draw(state, screen, best) {
    resize();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    const now = performance.now();
    drawBackground(state, now);
    for (const p of state.planets) drawPlanet(p);
    drawStation();
    for (const a of state.asteroids) drawAsteroid(a);
    drawShip(state, now);
    if (screen === SCREEN_TITLE) {
      panel('NOVA DRIFT', [
        'Survey of the Veridian Reach — seven worlds, one ship, 500 credits.',
        'Fly close to a planet to scan it. Press E near a planet to harvest.',
        'Dock at Haven Station to sell cargo and refuel. Mind the asteroids.',
        '',
        `Best survey: ${best} credits.  Press Space or click to launch.`,
      ], PALETTE.cyan);
    } else if (screen === SCREEN_PAUSED) {
      panel('PAUSED', ['The Reach waits. Press P or Space to resume.'], PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      panel('SURVEY FAILED', [
        `Credits banked: ${state.credits} of ${MISSION.creditTarget}.`,
        `Worlds scanned: ${state.scanned} of 7 · Cargo sold: ${state.sold} credits.`,
        '',
        `Best survey: ${best} credits.  Press Space or click to fly again.`,
      ], PALETTE.red);
    } else if (screen === SCREEN_WIN) {
      panel('SURVEY COMPLETE', [
        `500 credits banked — the Veridian Reach is charted.`,
        `Worlds scanned: ${state.scanned} of 7 · Cargo sold: ${state.sold} credits.`,
        `Time left on the clock: ${Math.ceil(state.timeLeft)}s.`,
        '',
        `Best survey: ${best} credits.  Press Space or click to fly again.`,
      ], PALETTE.gold);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);
  }

  return { draw };
}
