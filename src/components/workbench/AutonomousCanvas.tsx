import { useCallback, useEffect, useRef, useState } from 'react';
import type { JSX, KeyboardEvent, MouseEvent } from 'react';
import './workbench.css';

type FlightMode = 'orbit' | 'track' | 'waypoint';

interface Vec2 {
  x: number;
  y: number;
}

interface Obstacle {
  id: number;
  x: number;
  y: number;
  radius: number;
}

interface ThemePalette {
  bgInset: string;
  bgSurface: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textMuted: string;
  accentBlue: string;
  accentTeal: string;
  accentOrange: string;
  fontMono: string;
}

interface SimState {
  drone: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    hdg: number;
  };
  anchor: Vec2;
  target: Vec2;
  targetVel: Vec2;
  obstacles: Obstacle[];
  trail: Vec2[];
  avoidVec: Vec2;
  minClearance: number | null;
  elapsed: number;
  nextObstacleId: number;
}

interface TelemetrySnapshot {
  x: number;
  y: number;
  hdgDeg: number;
  clearance: number | null;
  obstacleCount: number;
}

const WORLD_W = 100;
const WORLD_H = 70;
const DRONE_HULL = 2.2;
const SAFETY_RING = 5.4;
const ORBIT_RADIUS = 16;
const MAX_SPEED = 24;
const MAX_ACCEL = 42;
const OBSTACLE_RADIUS = 6.5;
const OBSTACLE_INFLUENCE = 12.5;
const MAX_OBSTACLES = 6;
const TRAIL_MAX = 64;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function createInitialSim(): SimState {
  return {
    drone: {
      x: 34,
      y: 35,
      vx: 0,
      vy: 14,
      hdg: Math.PI / 2,
    },
    anchor: { x: 52, y: 35 },
    target: { x: 52, y: 35 },
    targetVel: { x: 0, y: 0 },
    obstacles: [{ id: 1, x: 66, y: 27, radius: OBSTACLE_RADIUS }],
    trail: [{ x: 34, y: 35 }],
    avoidVec: { x: 0, y: 0 },
    minClearance: 24.0,
    elapsed: 0,
    nextObstacleId: 2,
  };
}

function readPalette(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string): string => {
    const val = styles.getPropertyValue(name).trim();
    return val || fallback;
  };
  return {
    bgInset: get('--bg-inset', '#E5E0D5'),
    bgSurface: get('--bg-surface', '#FFFFFF'),
    borderSubtle: get('--border-subtle', '#DDD7CA'),
    borderStrong: get('--border-strong', '#BFB7A6'),
    textPrimary: get('--text-primary', '#14171C'),
    textMuted: get('--text-muted', '#6C7380'),
    accentBlue: get('--accent-blue', '#1F54A3'),
    accentTeal: get('--accent-teal', '#127862'),
    accentOrange: get('--accent-orange', '#C9521E'),
    fontMono: get('--font-mono', 'ui-monospace, SFMono-Regular, monospace'),
  };
}

function stepPhysics(sim: SimState, mode: FlightMode, dt: number): void {
  sim.elapsed += dt;

  // 1. Update target position according to active mode
  if (mode === 'track') {
    const t = sim.elapsed * 0.58;
    const ampX = 16;
    const ampY = 11;
    const prevX = sim.target.x;
    const prevY = sim.target.y;
    const rawX = sim.anchor.x + Math.sin(t) * ampX;
    const rawY = sim.anchor.y + Math.sin(t * 2) * ampY;
    sim.target.x = clamp(rawX, 12, WORLD_W - 12);
    sim.target.y = clamp(rawY, 10, WORLD_H - 10);
    sim.targetVel.x = (sim.target.x - prevX) / Math.max(dt, 0.001);
    sim.targetVel.y = (sim.target.y - prevY) / Math.max(dt, 0.001);
  } else {
    sim.target.x = sim.anchor.x;
    sim.target.y = sim.anchor.y;
    sim.targetVel.x = 0;
    sim.targetVel.y = 0;
  }

  const d = sim.drone;
  const dx = sim.target.x - d.x;
  const dy = sim.target.y - d.y;
  const distToTarget = Math.hypot(dx, dy);

  // 2. Compute desired velocity (attractive guidance field)
  let desVx = 0;
  let desVy = 0;

  if (mode === 'orbit') {
    const safeDist = Math.max(distToTarget, 0.001);
    const rx = (d.x - sim.target.x) / safeDist;
    const ry = (d.y - sim.target.y) / safeDist;
    // Counter-clockwise tangent vector
    const tx = -ry;
    const ty = rx;
    const radialError = ORBIT_RADIUS - distToTarget;
    const radialSpeed = clamp(radialError * 1.65, -16, 16);
    const orbitSpeed = 16.5;
    desVx = tx * orbitSpeed + rx * radialSpeed;
    desVy = ty * orbitSpeed + ry * radialSpeed;
  } else if (mode === 'track') {
    const standoff = 7.5;
    if (distToTarget > 0.25) {
      const nx = dx / distToTarget;
      const ny = dy / distToTarget;
      const err = distToTarget - standoff;
      const chaseSpeed = clamp(err * 2.1, -10, MAX_SPEED);
      desVx = nx * chaseSpeed + sim.targetVel.x * 0.72;
      desVy = ny * chaseSpeed + sim.targetVel.y * 0.72;
    }
  } else {
    // Free waypoint with smooth arrival deceleration
    if (distToTarget > 0.35) {
      const nx = dx / distToTarget;
      const ny = dy / distToTarget;
      const arrivalSpeed = Math.min(MAX_SPEED, distToTarget * 1.85);
      desVx = nx * arrivalSpeed;
      desVy = ny * arrivalSpeed;
    }
  }

  // Clamp desired velocity magnitude
  const desMag = Math.hypot(desVx, desVy);
  if (desMag > MAX_SPEED) {
    desVx = (desVx / desMag) * MAX_SPEED;
    desVy = (desVy / desMag) * MAX_SPEED;
  }

  // Steering acceleration toward desired velocity
  let ax = (desVx - d.vx) * 2.9;
  let ay = (desVy - d.vy) * 2.9;

  // 3. Artificial Potential Field (APF) repulsive + tangential obstacle avoidance
  let avoidX = 0;
  let avoidY = 0;
  let minClearance: number | null = null;

  for (const obs of sim.obstacles) {
    const ox = d.x - obs.x;
    const oy = d.y - obs.y;
    const centerDist = Math.hypot(ox, oy);
    const clearance = centerDist - (obs.radius + DRONE_HULL);
    if (minClearance === null || clearance < minClearance) {
      minClearance = clearance;
    }

    if (clearance < OBSTACLE_INFLUENCE) {
      const safeDist = Math.max(centerDist, 0.001);
      const nx = ox / safeDist;
      const ny = oy / safeDist;
      const dEff = Math.max(clearance, 0.75);
      const repStrength = Math.min(
        82,
        145 * (1 / dEff - 1 / OBSTACLE_INFLUENCE) * (1 / dEff)
      );

      // Tangential slide prevents local-minimum stalls behind an obstacle
      const tx = -ny;
      const ty = nx;
      const flowDot = tx * desVx + ty * desVy;
      const slideSign = flowDot >= 0 ? 1 : -1;

      avoidX += nx * repStrength + tx * slideSign * repStrength * 0.62;
      avoidY += ny * repStrength + ty * slideSign * repStrength * 0.62;
    }
  }

  ax += avoidX;
  ay += avoidY;

  // 4. Soft airspace boundary containment
  const margin = 5.5;
  if (d.x < margin) ax += (margin - d.x) * 14;
  if (d.x > WORLD_W - margin) ax -= (d.x - (WORLD_W - margin)) * 14;
  if (d.y < margin) ay += (margin - d.y) * 14;
  if (d.y > WORLD_H - margin) ay -= (d.y - (WORLD_H - margin)) * 14;

  // Clamp acceleration
  const aMag = Math.hypot(ax, ay);
  if (aMag > MAX_ACCEL) {
    ax = (ax / aMag) * MAX_ACCEL;
    ay = (ay / aMag) * MAX_ACCEL;
  }

  // Semi-implicit Euler integration
  d.vx += ax * dt;
  d.vy += ay * dt;

  // Gentle air drag in waypoint arrival so drone settles cleanly
  if (mode === 'waypoint' && distToTarget < 1.2) {
    d.vx *= Math.pow(0.08, dt);
    d.vy *= Math.pow(0.08, dt);
  }

  const speed = Math.hypot(d.vx, d.vy);
  if (speed > MAX_SPEED) {
    d.vx = (d.vx / speed) * MAX_SPEED;
    d.vy = (d.vy / speed) * MAX_SPEED;
  }

  d.x = clamp(d.x + d.vx * dt, 3, WORLD_W - 3);
  d.y = clamp(d.y + d.vy * dt, 3, WORLD_H - 3);

  // Hard geometric non-penetration safety floor
  for (const obs of sim.obstacles) {
    const ox = d.x - obs.x;
    const oy = d.y - obs.y;
    const dist = Math.hypot(ox, oy);
    const minDist = obs.radius + DRONE_HULL + 0.4;
    if (dist < minDist) {
      const safeDist = Math.max(dist, 0.001);
      const nx = ox / safeDist;
      const ny = oy / safeDist;
      d.x = clamp(obs.x + nx * minDist, 3, WORLD_W - 3);
      d.y = clamp(obs.y + ny * minDist, 3, WORLD_H - 3);
      const inward = d.vx * nx + d.vy * ny;
      if (inward < 0) {
        d.vx -= inward * nx;
        d.vy -= inward * ny;
      }
      const postClear = 0.4;
      if (minClearance === null || postClear < minClearance) {
        minClearance = postClear;
      }
    }
  }

  // Smooth heading toward velocity vector (or target when nearly stationary)
  const targetAngle =
    speed > 1.2
      ? Math.atan2(d.vy, d.vx)
      : distToTarget > 0.5
        ? Math.atan2(dy, dx)
        : d.hdg;
  let angleDiff = targetAngle - d.hdg;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  d.hdg += angleDiff * Math.min(1, dt * 8.5);

  sim.avoidVec.x = avoidX;
  sim.avoidVec.y = avoidY;
  sim.minClearance = minClearance;

  // Append trail sample when moved enough
  const last = sim.trail[sim.trail.length - 1];
  if (!last || Math.hypot(d.x - last.x, d.y - last.y) >= 0.85) {
    sim.trail.push({ x: d.x, y: d.y });
    if (sim.trail.length > TRAIL_MAX) {
      sim.trail.shift();
    }
  }
}

function drawCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sim: SimState,
  mode: FlightMode,
  palette: ThemePalette
): void {
  const sx = width / WORLD_W;
  const sy = height / WORLD_H;
  const scale = Math.min(sx, sy);

  ctx.clearRect(0, 0, width, height);

  // Background drafting surface
  ctx.fillStyle = palette.bgInset;
  ctx.fillRect(0, 0, width, height);

  // Engineering coordinate grid (10m minor, 50m center axes)
  ctx.save();
  ctx.strokeStyle = palette.borderSubtle;
  ctx.lineWidth = 1;
  for (let gx = 10; gx < WORLD_W; gx += 10) {
    const px = Math.round(gx * sx) + 0.5;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, height);
    ctx.stroke();
  }
  for (let gy = 10; gy < WORLD_H; gy += 10) {
    const py = Math.round(gy * sy) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(width, py);
    ctx.stroke();
  }

  // Center crosshair ticks
  ctx.strokeStyle = palette.borderStrong;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(Math.round(50 * sx) + 0.5, 0);
  ctx.lineTo(Math.round(50 * sx) + 0.5, height);
  ctx.moveTo(0, Math.round(35 * sy) + 0.5);
  ctx.lineTo(width, Math.round(35 * sy) + 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Minimal scale ticks
  ctx.fillStyle = palette.textMuted;
  ctx.font = `500 10px ${palette.fontMono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('00m', 6, 5);
  ctx.fillText('50m', 50 * sx + 4, 5);
  ctx.textAlign = 'right';
  ctx.fillText('100m', width - 6, 5);
  ctx.textBaseline = 'bottom';
  ctx.fillText('70m', width - 6, height - 6);
  ctx.restore();

  // Mode-specific reference geometry
  const txPx = sim.target.x * sx;
  const tyPx = sim.target.y * sy;

  ctx.save();
  if (mode === 'orbit') {
    ctx.strokeStyle = palette.accentTeal;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(txPx, tyPx, ORBIT_RADIUS * sx, ORBIT_RADIUS * sy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (mode === 'track') {
    // Faint Lissajous path preview
    ctx.strokeStyle = palette.accentTeal;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 72; i += 1) {
      const a = (i / 72) * Math.PI * 2;
      const px = clamp(sim.anchor.x + Math.sin(a) * 16, 12, WORLD_W - 12) * sx;
      const py = clamp(sim.anchor.y + Math.sin(a * 2) * 11, 10, WORLD_H - 10) * sy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Direct reference vector to waypoint
    ctx.strokeStyle = palette.accentTeal;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sim.drone.x * sx, sim.drone.y * sy);
    ctx.lineTo(txPx, tyPx);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // No-fly obstacles with diagonal drafting hatch + influence ring
  for (const obs of sim.obstacles) {
    const ox = obs.x * sx;
    const oy = obs.y * sy;
    const r = obs.radius * scale;
    const influenceR = (obs.radius + SAFETY_RING) * scale;

    ctx.save();
    // Outer dashed caution halo
    ctx.strokeStyle = palette.accentOrange;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(ox, oy, influenceR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Translucent core fill
    ctx.fillStyle = palette.accentOrange;
    ctx.globalAlpha = 0.13;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();

    // Clipped diagonal hazard hatching
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = palette.accentOrange;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1;
    const step = 7;
    for (let offset = -r * 2; offset <= r * 2; offset += step) {
      ctx.beginPath();
      ctx.moveTo(ox + offset - r, oy + r);
      ctx.lineTo(ox + offset + r, oy - r);
      ctx.stroke();
    }
    ctx.restore();

    // Solid perimeter & micro label
    ctx.save();
    ctx.strokeStyle = palette.accentOrange;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = palette.accentOrange;
    ctx.font = `600 9px ${palette.fontMono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NFZ', ox, oy);
    ctx.restore();
  }

  // Target / Subject / Waypoint reticle
  ctx.save();
  ctx.strokeStyle = palette.accentTeal;
  ctx.fillStyle = palette.accentTeal;
  ctx.lineWidth = 1.5;

  if (mode === 'track') {
    // Moving target diamond
    const sz = 6.5;
    ctx.beginPath();
    ctx.moveTo(txPx, tyPx - sz);
    ctx.lineTo(txPx + sz, tyPx);
    ctx.lineTo(txPx, tyPx + sz);
    ctx.lineTo(txPx - sz, tyPx);
    ctx.closePath();
    ctx.stroke();
  } else {
    // Precision crosshair
    ctx.beginPath();
    ctx.arc(txPx, tyPx, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(txPx - 10, tyPx);
    ctx.lineTo(txPx - 4, tyPx);
    ctx.moveTo(txPx + 4, tyPx);
    ctx.lineTo(txPx + 10, tyPx);
    ctx.moveTo(txPx, tyPx - 10);
    ctx.lineTo(txPx, tyPx - 4);
    ctx.moveTo(txPx, tyPx + 4);
    ctx.lineTo(txPx, tyPx + 10);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(txPx, tyPx, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `600 9px ${palette.fontMono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const targetLabel =
    mode === 'orbit' ? 'SUBJ' : mode === 'track' ? 'TGT' : 'WPT';
  ctx.fillText(targetLabel, txPx + 8, tyPx - 6);
  ctx.restore();

  // Velocity trail
  if (sim.trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sim.trail.length; i += 1) {
      const t = i / sim.trail.length;
      ctx.strokeStyle = palette.accentBlue;
      ctx.globalAlpha = t * 0.55;
      ctx.lineWidth = 1.2 + t * 1.1;
      ctx.beginPath();
      ctx.moveTo(sim.trail[i - 1].x * sx, sim.trail[i - 1].y * sy);
      ctx.lineTo(sim.trail[i].x * sx, sim.trail[i].y * sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Drone position & safety-clearance ring
  const dxPx = sim.drone.x * sx;
  const dyPx = sim.drone.y * sy;
  const lowClearance = sim.minClearance !== null && sim.minClearance < 6.0;
  const ringColor = lowClearance ? palette.accentOrange : palette.accentBlue;

  ctx.save();
  ctx.strokeStyle = ringColor;
  ctx.globalAlpha = lowClearance ? 0.72 : 0.38;
  ctx.lineWidth = lowClearance ? 1.5 : 1.1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(dxPx, dyPx, SAFETY_RING * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Active repulsive deflection vector indicator
  const avoidMag = Math.hypot(sim.avoidVec.x, sim.avoidVec.y);
  if (avoidMag > 4) {
    const len = Math.min(28, avoidMag * 0.45);
    const ux = sim.avoidVec.x / avoidMag;
    const uy = sim.avoidVec.y / avoidMag;
    ctx.save();
    ctx.strokeStyle = palette.accentOrange;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dxPx, dyPx);
    ctx.lineTo(dxPx + ux * len, dyPx + uy * len);
    ctx.stroke();
    ctx.restore();
  }

  // Sleek geometric drone reticle + heading vector
  ctx.save();
  ctx.translate(dxPx, dyPx);
  ctx.rotate(sim.drone.hdg);

  // Heading vector ray
  ctx.strokeStyle = palette.accentBlue;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(22, 0);
  ctx.stroke();

  // Forward arrow chevron
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(17, -3.5);
  ctx.moveTo(22, 0);
  ctx.lineTo(17, 3.5);
  ctx.stroke();

  // Geometric quad-reticle arms
  ctx.strokeStyle = palette.textPrimary;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(6, 6);
  ctx.moveTo(-6, 6);
  ctx.lineTo(6, -6);
  ctx.stroke();

  // Rotor rings
  const rotors: Array<[number, number]> = [
    [-6.5, -6.5],
    [6.5, -6.5],
    [-6.5, 6.5],
    [6.5, 6.5],
  ];
  for (const [rx, ry] of rotors) {
    ctx.fillStyle = palette.bgSurface;
    ctx.strokeStyle = palette.accentBlue;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(rx, ry, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Central fuselage node
  ctx.fillStyle = palette.accentBlue;
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

const MODE_LABELS: Record<FlightMode, { label: string; short: string }> = {
  orbit: { label: 'Orbit Subject', short: 'ORBIT' },
  track: { label: 'Track Target', short: 'TRACK' },
  waypoint: { label: 'Free Waypoint', short: 'WAYPT' },
};

export function AutonomousCanvas(): JSX.Element {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimState>(createInitialSim());
  const paletteRef = useRef<ThemePalette>(readPalette());
  const modeRef = useRef<FlightMode>('orbit');
  const sizeRef = useRef<{ w: number; h: number }>({ w: 480, h: 336 });

  const [mode, setMode] = useState<FlightMode>('orbit');
  const [placeObstacle, setPlaceObstacle] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isRunning, setIsRunning] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(() => {
    const initial = simRef.current;
    return {
      x: initial.drone.x,
      y: initial.drone.y,
      hdgDeg: 90,
      clearance: initial.minClearance,
      obstacleCount: initial.obstacles.length,
    };
  });

  modeRef.current = mode;

  const syncTelemetry = useCallback(() => {
    const s = simRef.current;
    const deg = ((s.drone.hdg * 180) / Math.PI + 360) % 360;
    setTelemetry({
      x: s.drone.x,
      y: s.drone.y,
      hdgDeg: Math.round(deg) % 360,
      clearance: s.minClearance,
      obstacleCount: s.obstacles.length,
    });
  }, []);

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) return;
    drawCanvas(ctx, w, h, simRef.current, modeRef.current, paletteRef.current);
  }, []);

  // Watch prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent): void => {
      setReducedMotion(event.matches);
      if (event.matches) {
        setIsRunning(false);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Observe theme changes via MutationObserver on <html> data-theme
  useEffect(() => {
    const refreshPalette = (): void => {
      paletteRef.current = readPalette();
      renderFrame();
    };
    refreshPalette();

    const observer = new MutationObserver(refreshPalette);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'style'],
    });

    const colorSchemeMq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onColorScheme = (): void => refreshPalette();
    colorSchemeMq?.addEventListener('change', onColorScheme);

    return () => {
      observer.disconnect();
      colorSchemeMq?.removeEventListener('change', onColorScheme);
    };
  }, [renderFrame]);

  // DPR-scaled ResizeObserver
  useEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;

    const resize = (): void => {
      const rect = viewport.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      sizeRef.current = { w, h };
      renderFrame();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(viewport);
    return () => ro.disconnect();
  }, [renderFrame]);

  // Animation loop (active only when isRunning is true)
  useEffect(() => {
    if (!isRunning) {
      renderFrame();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudUpdate = lastTime;

    const tick = (now: number): void => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      stepPhysics(simRef.current, modeRef.current, dt);
      renderFrame();

      if (now - lastHudUpdate >= 85) {
        lastHudUpdate = now;
        syncTelemetry();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isRunning, renderFrame, syncTelemetry]);

  // Redraw immediately on mode switches when paused
  useEffect(() => {
    renderFrame();
  }, [mode, renderFrame]);

  const advanceManualSteps = useCallback(
    (substeps = 12) => {
      for (let i = 0; i < substeps; i += 1) {
        stepPhysics(simRef.current, modeRef.current, 0.025);
      }
      renderFrame();
      syncTelemetry();
    },
    [renderFrame, syncTelemetry]
  );

  const handleCanvasClick = (event: MouseEvent<HTMLCanvasElement>): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const wx = clamp(((event.clientX - rect.left) / rect.width) * WORLD_W, 8, WORLD_W - 8);
    const wy = clamp(((event.clientY - rect.top) / rect.height) * WORLD_H, 8, WORLD_H - 8);
    const sim = simRef.current;

    if (placeObstacle) {
      const existingIndex = sim.obstacles.findIndex(
        (obs) => Math.hypot(obs.x - wx, obs.y - wy) <= obs.radius + 2.5
      );
      if (existingIndex >= 0) {
        sim.obstacles.splice(existingIndex, 1);
      } else {
        if (sim.obstacles.length >= MAX_OBSTACLES) {
          sim.obstacles.shift();
        }
        sim.obstacles.push({
          id: sim.nextObstacleId,
          x: wx,
          y: wy,
          radius: OBSTACLE_RADIUS,
        });
        sim.nextObstacleId += 1;
      }
    } else {
      sim.anchor = { x: wx, y: wy };
      if (modeRef.current !== 'track') {
        sim.target = { x: wx, y: wy };
      }
    }

    if (!isRunning) {
      advanceManualSteps(10);
    } else {
      renderFrame();
      syncTelemetry();
    }
  };

  const handleCanvasKeyDown = (event: KeyboardEvent<HTMLCanvasElement>): void => {
    const sim = simRef.current;
    const step = 4;
    let handled = true;

    switch (event.key) {
      case 'ArrowUp':
        sim.anchor.y = clamp(sim.anchor.y - step, 8, WORLD_H - 8);
        break;
      case 'ArrowDown':
        sim.anchor.y = clamp(sim.anchor.y + step, 8, WORLD_H - 8);
        break;
      case 'ArrowLeft':
        sim.anchor.x = clamp(sim.anchor.x - step, 8, WORLD_W - 8);
        break;
      case 'ArrowRight':
        sim.anchor.x = clamp(sim.anchor.x + step, 8, WORLD_W - 8);
        break;
      case ' ':
      case 'Enter':
        advanceManualSteps(12);
        break;
      default:
        handled = false;
    }

    if (handled) {
      event.preventDefault();
      if (modeRef.current !== 'track') {
        sim.target = { ...sim.anchor };
      }
      renderFrame();
      syncTelemetry();
    }
  };

  const handleReset = (): void => {
    simRef.current = createInitialSim();
    setPlaceObstacle(false);
    renderFrame();
    syncTelemetry();
  };

  const clearanceText =
    telemetry.clearance === null
      ? 'OPEN'
      : `${Math.max(0, telemetry.clearance).toFixed(1)}m`;
  const isClearanceTight = telemetry.clearance !== null && telemetry.clearance < 6.0;

  return (
    <div className="wb-drone" aria-label="Autonomous drone guidance conceptual simulation">
      <div className="wb-drone-header">
        <div className="wb-drone-header-top">
          <h2 className="wb-drone-title">
            <span
              className={`wb-eyebrow-dot ${isRunning ? '' : 'wb-eyebrow-dot--muted'}`}
              aria-hidden="true"
            />
            CONCEPTUAL EXPERIMENT · AUTONOMOUS GUIDANCE
          </h2>
          <span
            className={`wb-drone-status-pill ${isRunning ? 'wb-drone-status-pill--live' : ''}`}
          >
            {isRunning ? 'LIVE SIM' : reducedMotion ? 'REDUCED MOTION' : 'PAUSED'}
          </span>
        </div>
        <p className="wb-drone-caption">
          Conceptual browser kinematics simulation inspired by Oussama&apos;s future PFE
          Autonomous Drone Pilot idea — not a deployed flight controller.
        </p>
      </div>

      <div className="wb-drone-controls">
        <div className="wb-segmented" role="group" aria-label="Flight guidance mode">
          {(Object.keys(MODE_LABELS) as FlightMode[]).map((key) => (
            <button
              key={key}
              type="button"
              className="wb-seg-btn wb-seg-btn--blue"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              {MODE_LABELS[key].label}
            </button>
          ))}
        </div>

        <div className="wb-drone-actions">
          <button
            type="button"
            className={`wb-btn wb-btn--sm ${placeObstacle ? 'wb-btn--orange' : ''}`}
            aria-pressed={placeObstacle}
            onClick={() => setPlaceObstacle((prev) => !prev)}
            title="Click the grid to add or remove circular no-fly obstacles"
          >
            {placeObstacle ? 'Placing Obstacle' : 'Place Obstacle'} ({telemetry.obstacleCount})
          </button>

          {!isRunning && (
            <button
              type="button"
              className="wb-btn wb-btn--sm wb-btn--teal"
              onClick={() => advanceManualSteps(12)}
              title="Advance simulation by 0.3 seconds"
            >
              Step
            </button>
          )}

          <button
            type="button"
            className="wb-btn wb-btn--sm"
            aria-pressed={isRunning}
            onClick={() => setIsRunning((prev) => !prev)}
          >
            {isRunning ? 'Pause' : 'Run'}
          </button>
        </div>
      </div>

      <div ref={viewportRef} className="wb-drone-viewport">
        <canvas
          ref={canvasRef}
          className="wb-drone-canvas"
          tabIndex={0}
          role="application"
          aria-label={
            placeObstacle
              ? 'Flight grid in Place Obstacle mode. Click to add or remove circular no-fly zones, or use arrow keys to nudge target.'
              : 'Flight grid. Click anywhere to move the target or waypoint, or use arrow keys to nudge position.'
          }
          onClick={handleCanvasClick}
          onKeyDown={handleCanvasKeyDown}
        />
        <span className="wb-drone-canvas-hint" aria-hidden="true">
          {placeObstacle
            ? 'Click grid to drop / remove NFZ obstacle'
            : reducedMotion && !isRunning
              ? 'Click grid to set target & step · Arrow keys nudge'
              : 'Click grid to place target / waypoint'}
        </span>
      </div>

      <div className="wb-drone-telemetry" aria-live="off">
        <div className="wb-tele-cell">
          <span className="wb-tele-label">POS (X, Y)</span>
          <span className="wb-tele-value">
            {telemetry.x.toFixed(1)}, {telemetry.y.toFixed(1)}m
          </span>
        </div>
        <div className="wb-tele-cell">
          <span className="wb-tele-label">HDG</span>
          <span className="wb-tele-value">
            {String(telemetry.hdgDeg).padStart(3, '0')}&deg;
          </span>
        </div>
        <div className="wb-tele-cell">
          <span className="wb-tele-label">CLEARANCE</span>
          <span
            className={`wb-tele-value ${
              isClearanceTight ? 'wb-tele-value--warn' : 'wb-tele-value--safe'
            }`}
          >
            {clearanceText}
          </span>
        </div>
        <div className="wb-tele-cell">
          <span className="wb-tele-label">MODE</span>
          <span className="wb-tele-value wb-tele-value--mode">
            {MODE_LABELS[mode].short}
          </span>
        </div>
        <div className="wb-tele-reset">
          <button type="button" className="wb-btn wb-btn--sm" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
