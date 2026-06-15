import type { Vec3 } from '@/lib/race-track-3d';

export interface BranchSplineSet {
  main: Vec3[];
  shortcut: Vec3[];
  long: Vec3[];
  forkProgress: number;
  mergeProgress: number;
}

function offsetBranchPoints(
  main: Vec3[],
  forkT: number,
  mergeT: number,
  lateralSign: number,
): Vec3[] {
  return main.map((p, i, arr) => {
    const t = i / Math.max(1, arr.length - 1);
    if (t <= forkT || t >= mergeT) return { ...p };
    const branchT = (t - forkT) / Math.max(0.001, mergeT - forkT);
    const bulge = Math.sin(branchT * Math.PI);
    const offset = bulge * 14 * lateralSign;
    return {
      x: p.x + offset,
      y: p.y + bulge * 2.5,
      z: p.z - offset * 0.45,
    };
  });
}

export function buildBranchSplines(
  main: Vec3[],
  forkProgress = 0.34,
  mergeProgress = 0.58,
): BranchSplineSet {
  return {
    main,
    shortcut: offsetBranchPoints(main, forkProgress, mergeProgress, 1),
    long: offsetBranchPoints(main, forkProgress, mergeProgress, -1),
    forkProgress,
    mergeProgress,
  };
}

export function splineForBranch(
  set: BranchSplineSet,
  branch: 'main' | 'shortcut' | 'long' | undefined,
): Vec3[] {
  if (branch === 'shortcut') return set.shortcut;
  if (branch === 'long') return set.long;
  return set.main;
}
