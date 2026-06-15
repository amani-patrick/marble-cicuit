import type { DirectorShotId } from '@marble-circuit/shared-types';
import type { MarblePose3D, Vec3 } from '@/lib/race-track-3d';

export interface CameraRig {
  position: Vec3;
  target: Vec3;
}

function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function poseById(poses: MarblePose3D[], id: string): MarblePose3D | undefined {
  return poses.find((p) => p.id === id);
}

export function computeCameraRig(
  shotId: DirectorShotId,
  poses: MarblePose3D[],
  focusMarbleIds: string[],
  timeSec: number,
  secondaryFocusMarbleIds: string[] = [],
): CameraRig {
  const leader = poses[0];
  const focus =
    (focusMarbleIds[0] ? poseById(poses, focusMarbleIds[0]) : undefined) ??
    leader;
  const secondary =
    (secondaryFocusMarbleIds[0]
      ? poseById(poses, secondaryFocusMarbleIds[0])
      : undefined) ?? poses.find((p) => p.branch && p.branch !== 'main');
  const battle =
    focusMarbleIds.length >= 2
      ? [poseById(poses, focusMarbleIds[0]), poseById(poses, focusMarbleIds[1])].filter(
          Boolean,
        ) as MarblePose3D[]
      : [];

  const t = timeSec;

  switch (shotId) {
    case 'VENUE_ORBIT':
    case 'DESK_WIDE':
    case 'STATS_CARD':
      return {
        position: {
          x: Math.sin(t * 0.15) * 28,
          y: 26 + Math.sin(t * 0.2) * 2,
          z: 34 + Math.cos(t * 0.15) * 10,
        },
        target: { x: 0, y: -8, z: 0 },
      };

    case 'GRID_HERO':
      return {
        position: { x: -8, y: 14, z: 22 },
        target: focus?.position ?? { x: 0, y: 8, z: -12 },
      };

    case 'MARBLE_HERO':
      if (focus) {
        return {
          position: {
            x: focus.position.x - 5,
            y: focus.position.y + 4,
            z: focus.position.z + 9,
          },
          target: focus.position,
        };
      }
      break;

    case 'HELICAM':
    case 'PACK_CAM':
    case 'JUNCTION_MERGE':
      if (focus && secondary) {
        const mid = {
          x: (focus.position.x + secondary.position.x) / 2,
          y: (focus.position.y + secondary.position.y) / 2 + 4,
          z: (focus.position.z + secondary.position.z) / 2,
        };
        return {
          position: {
            x: mid.x + Math.sin(t * 0.4) * 18,
            y: mid.y + 24,
            z: mid.z + 22,
          },
          target: mid,
        };
      }
      if (leader) {
        return {
          position: {
            x: leader.position.x + Math.sin(t * 0.5) * 14,
            y: leader.position.y + 22,
            z: leader.position.z + 20,
          },
          target: {
            x: leader.position.x,
            y: leader.position.y,
            z: leader.position.z - 6,
          },
        };
      }
      break;

    case 'SPLIT_CAM':
      if (focus) {
        return {
          position: {
            x: focus.position.x + Math.sin(t * 0.35) * 16,
            y: focus.position.y + 20,
            z: focus.position.z + 18,
          },
          target: focus.position,
        };
      }
      break;

    case 'BATTLE_CAM':
      if (battle.length >= 2) {
        const mid = {
          x: (battle[0].position.x + battle[1].position.x) / 2,
          y: (battle[0].position.y + battle[1].position.y) / 2 + 1,
          z: (battle[0].position.z + battle[1].position.z) / 2,
        };
        return {
          position: {
            x: mid.x + 9,
            y: mid.y + 5,
            z: mid.z + 8,
          },
          target: mid,
        };
      }
      break;

    case 'FINISH_LOW':
      if (focus) {
        return {
          position: {
            x: focus.position.x - 4,
            y: focus.position.y + 2.5,
            z: focus.position.z + 7,
          },
          target: {
            x: focus.position.x,
            y: focus.position.y + 0.5,
            z: focus.position.z - 8,
          },
        };
      }
      break;

    case 'PHOTO_FINISH':
    case 'PODIUM':
      if (focus) {
        return {
          position: {
            x: focus.position.x + 7,
            y: focus.position.y + 5,
            z: focus.position.z + 10,
          },
          target: focus.position,
        };
      }
      break;

    case 'CHASE_LEADER':
    default:
      if (leader) {
        return {
          position: {
            x: leader.position.x + Math.sin(t * 0.7) * 10 - 6,
            y: leader.position.y + 9 + Math.sin(t * 0.5) * 1.5,
            z: leader.position.z + 16 + Math.cos(t * 0.6) * 4,
          },
          target: {
            x: leader.position.x,
            y: leader.position.y + 2,
            z: leader.position.z,
          },
        };
      }
  }

  return {
    position: { x: 0, y: 34, z: 42 },
    target: { x: 0, y: 0, z: 0 },
  };
}

export function computeInsetCameraRig(
  shotId: DirectorShotId,
  poses: MarblePose3D[],
  secondaryFocusMarbleIds: string[],
): CameraRig | null {
  if (shotId !== 'SPLIT_CAM') return null;
  const alt =
    (secondaryFocusMarbleIds[0]
      ? poseById(poses, secondaryFocusMarbleIds[0])
      : undefined) ?? poses.find((p) => p.branch === 'shortcut' || p.branch === 'long');
  if (!alt) return null;
  return {
    position: {
      x: alt.position.x - 3,
      y: alt.position.y + 3.5,
      z: alt.position.z + 6,
    },
    target: alt.position,
  };
}

export function smoothCameraRig(
  current: CameraRig,
  next: CameraRig,
  transition: 'cut' | 'ease',
): CameraRig {
  if (transition === 'cut') return next;
  return {
    position: lerpVec(current.position, next.position, 0.06),
    target: lerpVec(current.target, next.target, 0.08),
  };
}

export function formatSegmentLabel(segment: string): string {
  return segment.replace(/_/g, ' ');
}
