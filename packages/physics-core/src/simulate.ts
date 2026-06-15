import { createHash } from 'crypto';
import RAPIER from '@dimforge/rapier2d-compat';
import type { MarbleStats, RaceResult, TelemetryBlob } from '@marble-circuit/shared-types';
import { getTrack } from '@marble-circuit/track-data';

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

export async function simulate(input: SimulateInput): Promise<SimulateOutput> {
  await ensureRapier();
  const track = getTrack(input.trackId);
  const tickHz = 15;
  const dt = 1 / tickHz;
  const maxSteps = Math.ceil((track.lengthUnits / 80) * tickHz * 2);

  const world = new RAPIER.World({ x: track.gravity.x, y: track.gravity.y });

  const wallBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const halfWidth = track.laneWidth / 2;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(4, track.lengthUnits)
      .setTranslation(-halfWidth - 4, track.lengthUnits / 2)
      .setRestitution(0.2)
      .setFriction(track.friction),
    wallBody,
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(4, track.lengthUnits)
      .setTranslation(halfWidth + 4, track.lengthUnits / 2)
      .setRestitution(0.2)
      .setFriction(track.friction),
    wallBody,
  );

  const finishY = track.lengthUnits - 20;
  const marbleBodies: { id: string; body: RAPIER.RigidBody }[] = [];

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
    marbleBodies.push({ id: marble.id, body });
  });

  const telemetryFrames: Record<string, import('@marble-circuit/shared-types').TelemetryFrame[]> =
    {};
  for (const marble of input.marbles) {
    telemetryFrames[marble.id] = [];
  }

  const finishOrder: RaceResult[] = [];
  let elapsedMs = 0;

  for (let step = 0; step < maxSteps; step += 1) {
    world.step();
    elapsedMs += Math.round(dt * 1000);

    for (const { id, body } of marbleBodies) {
      const pos = body.translation();
      const vel = body.linvel();
      const rot = body.rotation();
      telemetryFrames[id].push({
        t: elapsedMs,
        x: pos.x,
        y: pos.y,
        vx: vel.x,
        vy: vel.y,
        a: rot,
      });

      if (finishOrder.every((r) => r.marbleId !== id) && pos.y >= finishY) {
        finishOrder.push({
          marbleId: id,
          position: finishOrder.length + 1,
          finishTimeMs: elapsedMs,
        });
      }
    }

    if (finishOrder.length === input.marbles.length) {
      break;
    }
  }

  for (const { id } of marbleBodies) {
    if (!finishOrder.some((r) => r.marbleId === id)) {
      const last = telemetryFrames[id].at(-1);
      finishOrder.push({
        marbleId: id,
        position: finishOrder.length + 1,
        finishTimeMs: last?.t ?? elapsedMs,
      });
    }
  }

  return {
    results: finishOrder.sort((a, b) => a.position - b.position),
    telemetry: {
      raceId: input.raceId,
      version: 1,
      tickHz,
      trackLength: track.lengthUnits,
      marbles: telemetryFrames,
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
