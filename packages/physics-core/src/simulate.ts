import { createHash } from 'crypto';
import RAPIER from '@dimforge/rapier2d-compat';
import type {
  MarbleStats,
  RaceResult,
  TelemetryBlob,
  TrackBranchId,
  TrackJunction,
} from '@marble-circuit/shared-types';
import { getTrack, getTrackBranching, forkY, mergeY } from '@marble-circuit/track-data';

export interface MarbleInput {
  id: string;
  stats: MarbleStats;
}

export interface SimulateInput {
  seed: string;
  trackId: string;
  marbles: MarbleInput[];
  raceId: string;
}

export interface SimulateOutput {
  results: RaceResult[];
  telemetry: TelemetryBlob;
}

let rapierReady: Promise<void> | null = null;

function ensureRapier(): Promise<void> {
  if (!rapierReady) {
    rapierReady = RAPIER.init();
  }
  return rapierReady;
}

function seededRandom(seed: string, index: number): number {
  const hash = createHash('sha256').update(`${seed}:${index}`).digest();
  return hash.readUInt32BE(0) / 0xffffffff;
}

function massFromStats(stats: MarbleStats): number {
  return 0.8 + stats.acceleration * 0.15;
}

function restitutionFromStats(stats: MarbleStats): number {
  return 0.35 + stats.recovery * 0.08;
}

function impulseScale(stats: MarbleStats, rng: number): number {
  const base = 2.5 + stats.topSpeed * 0.9 + stats.acceleration * 0.4;
  const jitter = 0.85 + rng * 0.3 * stats.consistency;
  return base * jitter;
}

type MarblePhase = 'main' | 'branch' | 'post';

interface MarbleRuntime {
  id: string;
  body: RAPIER.RigidBody;
  phase: MarblePhase;
  branch: TrackBranchId;
  branchChosen: boolean;
  branchStartY: number;
  chaosRng: number;
}

function chooseBranch(stats: MarbleStats, rng: number): Exclude<TrackBranchId, 'main'> {
  const aggression = stats.cornering * 0.35 + stats.topSpeed * 0.25 + rng * 0.4;
  return aggression > 0.52 ? 'shortcut' : 'long';
}

function branchModifiers(
  branch: Exclude<TrackBranchId, 'main'>,
  branching: ReturnType<typeof getTrackBranching>,
) {
  return branch === 'shortcut' ? branching.shortcut : branching.long;
}

function effectiveRaceY(
  bodyY: number,
  runtime: MarbleRuntime,
  fork: number,
  merge: number,
  branching: ReturnType<typeof getTrackBranching>,
): number {
  if (runtime.phase === 'main' && !runtime.branchChosen) {
    return bodyY;
  }
  if (runtime.phase === 'branch') {
    const mods = branchModifiers(
      runtime.branch as Exclude<TrackBranchId, 'main'>,
      branching,
    );
    const branchProg = Math.min(
      1,
      Math.max(0, (bodyY - runtime.branchStartY) / mods.segmentLength),
    );
    return fork + branchProg * (merge - fork);
  }
  return bodyY;
}

function branchEndY(
  runtime: MarbleRuntime,
  branching: ReturnType<typeof getTrackBranching>,
): number {
  const mods = branchModifiers(
    runtime.branch as Exclude<TrackBranchId, 'main'>,
    branching,
  );
  return runtime.branchStartY + mods.segmentLength;
}

export async function simulate(input: SimulateInput): Promise<SimulateOutput> {
  await ensureRapier();
  const track = getTrack(input.trackId);
  const branching = getTrackBranching(input.trackId);
  const fork = forkY(branching, track.lengthUnits);
  const merge = mergeY(branching, track.lengthUnits);
  const junctions: TrackJunction[] = [branching.junction];

  const tickHz = 15;
  const dt = 1 / tickHz;
  const maxSteps = Math.ceil((track.lengthUnits / 60) * tickHz * 3);

  const world = new RAPIER.World({ x: track.gravity.x, y: track.gravity.y });

  const wallBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const halfWidth = track.laneWidth / 2;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(4, track.lengthUnits * 2)
      .setTranslation(-halfWidth - 4, track.lengthUnits)
      .setRestitution(0.2)
      .setFriction(track.friction),
    wallBody,
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(4, track.lengthUnits * 2)
      .setTranslation(halfWidth + 4, track.lengthUnits)
      .setRestitution(0.2)
      .setFriction(track.friction),
    wallBody,
  );

  const marbleRuntimes: MarbleRuntime[] = [];

  input.marbles.forEach((marble, index) => {
    const rng = seededRandom(input.seed, index);
    const spread =
      (index - (input.marbles.length - 1) / 2) *
      (track.spawnSpread / Math.max(1, input.marbles.length - 1));
    const x = spread + (rng - 0.5) * 20;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, 8 + index * 2)
        .setLinearDamping(0.05 + track.friction)
        .setAngularDamping(0.4),
    );
    world.createCollider(
      RAPIER.ColliderDesc.ball(6)
        .setRestitution(restitutionFromStats(marble.stats))
        .setFriction(track.friction * 2)
        .setDensity(massFromStats(marble.stats)),
      body,
    );
    const impulse = impulseScale(marble.stats, rng);
    body.applyImpulse({ x: impulse * 0.15, y: impulse }, true);
    marbleRuntimes.push({
      id: marble.id,
      body,
      phase: 'main',
      branch: 'main',
      branchChosen: false,
      branchStartY: fork,
      chaosRng: seededRandom(input.seed, index + 500),
    });
  });

  const telemetryFrames: Record<string, import('@marble-circuit/shared-types').TelemetryFrame[]> =
    {};
  for (const marble of input.marbles) {
    telemetryFrames[marble.id] = [];
  }

  const finishOrder: RaceResult[] = [];
  let elapsedMs = 0;
  const finishY = track.lengthUnits - 20;

  for (let step = 0; step < maxSteps; step += 1) {
    for (const runtime of marbleRuntimes) {
      const marble = input.marbles.find((m) => m.id === runtime.id)!;
      const pos = runtime.body.translation();
      const vel = runtime.body.linvel();

      if (
        runtime.phase === 'main' &&
        !runtime.branchChosen &&
        pos.y >= fork
      ) {
        const pick = chooseBranch(marble.stats, seededRandom(input.seed, step + runtime.id.length));
        runtime.branch = pick;
        runtime.branchChosen = true;
        runtime.phase = 'branch';
        runtime.branchStartY = pos.y;
      }

      if (runtime.phase === 'branch') {
        const mods = branchModifiers(
          runtime.branch as Exclude<TrackBranchId, 'main'>,
          branching,
        );
        const marble = input.marbles.find((m) => m.id === runtime.id)!;
        if (step % 11 === 0) {
          const impulse = impulseScale(marble.stats, runtime.chaosRng) * mods.impulseMult * 0.02;
          runtime.body.applyImpulse({ x: impulse * 0.12, y: impulse }, true);
        }
        if (pos.y >= branchEndY(runtime, branching)) {
          runtime.body.setTranslation({ x: pos.x * 0.6, y: merge }, true);
          runtime.body.setLinvel({ x: vel.x * 0.5, y: Math.max(vel.y, 40) }, true);
          runtime.phase = 'post';
          runtime.branch = 'main';
        } else if (mods.chaos > 0 && step % 7 === 0) {
          const nudge = (runtime.chaosRng - 0.5) * mods.chaos * 12;
          runtime.body.applyImpulse({ x: nudge, y: mods.impulseMult * 0.4 }, true);
        }
      }
    }

    world.step();
    elapsedMs += Math.round(dt * 1000);

    for (const runtime of marbleRuntimes) {
      const pos = runtime.body.translation();
      const vel = runtime.body.linvel();
      const rot = runtime.body.rotation();
      const effY = effectiveRaceY(pos.y, runtime, fork, merge, branching);
      const branchTag: TrackBranchId =
        runtime.phase === 'branch'
          ? (runtime.branch as TrackBranchId)
          : 'main';

      telemetryFrames[runtime.id].push({
        t: elapsedMs,
        x: pos.x,
        y: effY,
        vx: vel.x,
        vy: vel.y,
        a: rot,
        branch: branchTag,
      });

      if (
        finishOrder.every((r) => r.marbleId !== runtime.id) &&
        effY >= finishY
      ) {
        finishOrder.push({
          marbleId: runtime.id,
          position: finishOrder.length + 1,
          finishTimeMs: elapsedMs,
        });
      }
    }

    if (finishOrder.length === input.marbles.length) {
      break;
    }
  }

  for (const runtime of marbleRuntimes) {
    if (!finishOrder.some((r) => r.marbleId === runtime.id)) {
      const last = telemetryFrames[runtime.id].at(-1);
      finishOrder.push({
        marbleId: runtime.id,
        position: finishOrder.length + 1,
        finishTimeMs: last?.t ?? elapsedMs,
      });
    }
  }

  return {
    results: finishOrder.sort((a, b) => a.position - b.position),
    telemetry: {
      raceId: input.raceId,
      version: 2,
      tickHz,
      trackLength: track.lengthUnits,
      marbles: telemetryFrames,
      junctions,
      hasBranching: true,
    },
  };
}

export function buildCombinedSeed(serverSeed: string, clientSeeds: Record<string, string>): string {
  const parts = Object.entries(clientSeeds)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([userId, seed]) => `${userId}:${seed}`);
  return createHash('sha256')
    .update([serverSeed, ...parts].join('|'))
    .digest('hex');
}
