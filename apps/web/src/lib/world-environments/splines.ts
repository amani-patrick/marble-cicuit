import type { Vec3 } from '@/lib/race-track-3d';
import type { WorldTrackId } from './world-catalog';

const TRACK_POINTS = 160;

function buildPoints(fn: (t: number) => Vec3): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i <= TRACK_POINTS; i += 1) {
    points.push(fn(i / TRACK_POINTS));
  }
  return points;
}

/** Default spiral descent — good for volcano / neon city. */
export function spiralDescentSpline(): Vec3[] {
  return buildPoints((t) => {
    const angle = t * Math.PI * 4.2;
    const radius = 18 - t * 4;
    const height = 28 - t * 52;
    return {
      x: Math.cos(angle) * radius + Math.sin(t * Math.PI * 3) * 2.5,
      y: height + Math.sin(t * Math.PI * 6) * 1.2,
      z: Math.sin(angle) * radius + Math.cos(t * Math.PI * 2.4) * 2,
    };
  });
}

/** Winding valley — rainforest canopy run. */
export function rainforestValleySpline(): Vec3[] {
  return buildPoints((t) => {
    const angle = t * Math.PI * 3.6;
    const radius = 16 + Math.sin(t * Math.PI * 4) * 3;
    const height = 18 - t * 38 + Math.sin(t * Math.PI * 8) * 2;
    return {
      x: Math.cos(angle) * radius + Math.sin(t * Math.PI * 5) * 4,
      y: height,
      z: Math.sin(angle) * radius * 0.85 + t * 8,
    };
  });
}

/** Ice switchbacks — glacier run. */
export function glacierSwitchbackSpline(): Vec3[] {
  return buildPoints((t) => {
    const zig = Math.sin(t * Math.PI * 10) * 6;
    const height = 24 - t * 48;
    return {
      x: zig + Math.cos(t * Math.PI * 2) * 8,
      y: height + Math.cos(t * Math.PI * 6) * 1.5,
      z: -t * 42 + Math.sin(t * Math.PI * 3) * 5,
    };
  });
}

/** Dune loop — sahara sprint. */
export function duneLoopSpline(): Vec3[] {
  return buildPoints((t) => {
    const angle = t * Math.PI * 2.8;
    const radius = 14 + Math.sin(t * Math.PI * 3) * 4;
    const height = 8 - t * 18 + Math.sin(t * Math.PI * 5) * 3;
    return {
      x: Math.cos(angle) * radius,
      y: height,
      z: Math.sin(angle) * radius * 1.2 - t * 12,
    };
  });
}

/** Urban loop — kigali circuits. */
export function urbanLoopSpline(): Vec3[] {
  return buildPoints((t) => {
    const angle = t * Math.PI * 4.8;
    const radius = 15 - t * 2.5;
    const height = 22 - t * 36;
    return {
      x: Math.cos(angle) * radius + Math.sin(t * Math.PI * 6) * 3,
      y: height + Math.sin(t * Math.PI * 4) * 0.8,
      z: Math.sin(angle) * radius,
    };
  });
}

export function buildWorldSpline(worldId: WorldTrackId): Vec3[] {
  switch (worldId) {
    case 'volcano_descent':
      return spiralDescentSpline();
    case 'rainforest_rush':
      return rainforestValleySpline();
    case 'glacier_run':
      return glacierSwitchbackSpline();
    case 'sahara_sprint':
      return duneLoopSpline();
    case 'kigali_neon':
    case 'kigali_circuit':
    default:
      return urbanLoopSpline();
  }
}
