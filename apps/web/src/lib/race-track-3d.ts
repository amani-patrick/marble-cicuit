import type { Marble, TelemetryBlob, TrackBranchId } from '@marble-circuit/shared-types';
import { buildWorldSpline } from '@/lib/world-environments/splines';
import { resolveWorldTrackId } from '@/lib/world-environments/world-catalog';
import {
  buildBranchSplines,
  splineForBranch,
  type BranchSplineSet,
} from '@/lib/world-environments/branch-splines';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface MarblePose3D {
  id: string;
  position: Vec3;
  progress: number;
  speed: number;
  color: string;
  name: string;
  branch?: TrackBranchId;
}

export function buildTrackSpline(trackId = 'kigali_circuit'): Vec3[] {
  return buildWorldSpline(resolveWorldTrackId(trackId));
}

export function buildTrackBranchSplines(trackId = 'kigali_circuit'): BranchSplineSet {
  const main = buildTrackSpline(trackId);
  const junction = {
    forkProgress: 0.34,
    mergeProgress: 0.58,
  };
  return buildBranchSplines(main, junction.forkProgress, junction.mergeProgress);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleSpline(points: Vec3[], progress: number): Vec3 {
  const clamped = Math.max(0, Math.min(1, progress));
  const idx = clamped * (points.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(points.length - 1, lo + 1);
  const frac = idx - lo;
  const a = points[lo];
  const b = points[hi];
  return {
    x: lerp(a.x, b.x, frac),
    y: lerp(a.y, b.y, frac),
    z: lerp(a.z, b.z, frac),
  };
}

function splineTangent(points: Vec3[], progress: number): Vec3 {
  const eps = 0.003;
  const a = sampleSpline(points, progress - eps);
  const b = sampleSpline(points, progress + eps);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / len, y: dy / len, z: dz / len };
}

function lateralNormal(tangent: Vec3): Vec3 {
  const up = { x: 0, y: 1, z: 0 };
  const nx = tangent.y * up.z - tangent.z * up.y;
  const ny = tangent.z * up.x - tangent.x * up.z;
  const nz = tangent.x * up.y - tangent.y * up.x;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function projectMarbles3D(
  telemetry: TelemetryBlob,
  marbles: Marble[],
  frameIndex: number,
  branchSplines: BranchSplineSet,
): MarblePose3D[] {
  const junction = telemetry.junctions?.[0];
  const forkT = junction?.forkProgress ?? branchSplines.forkProgress;
  const mergeT = junction?.mergeProgress ?? branchSplines.mergeProgress;
  const splines = junction
    ? buildBranchSplines(branchSplines.main, forkT, mergeT)
    : branchSplines;

  const poses: MarblePose3D[] = [];
  for (const marble of marbles) {
    const frames = telemetry.marbles[marble.id];
    if (!frames?.length) continue;
    const idx = Math.min(frameIndex, frames.length - 1);
    const frame = frames[idx];
    const progress = Math.min(1, frame.y / telemetry.trackLength);
    const branch = frame.branch ?? 'main';
    const spline = splineForBranch(splines, branch);
    const center = sampleSpline(spline, progress);
    const tangent = splineTangent(spline, progress);
    const normal = lateralNormal(tangent);
    const lateral = frame.x * 0.04;
    poses.push({
      id: marble.id,
      position: {
        x: center.x + normal.x * lateral,
        y: center.y + normal.y * lateral * 0.35,
        z: center.z + normal.z * lateral,
      },
      progress,
      speed: Math.hypot(frame.vx, frame.vy),
      color: marble.colorHex,
      name: marble.displayName,
      branch,
    });
  }

  return poses.sort((a, b) => b.progress - a.progress);
}

export function getLeaderPose(poses: MarblePose3D[]): MarblePose3D | null {
  return poses[0] ?? null;
}
