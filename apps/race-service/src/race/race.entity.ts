import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
} from 'typeorm';
import { RaceFormat, RaceResult, RaceStatus } from '@marble-circuit/shared-types';

@Entity('races')
export class RaceEntity {
  @PrimaryColumn()
  id!: string;

  @Column({ type: 'text' })
  status!: RaceStatus;

  @Column({ name: 'format', type: 'text' })
  format!: RaceFormat;

  @Column({ name: 'track_id', type: 'text' })
  trackId!: string;

  @Column({ name: 'theme_night', type: 'text', default: 'standard' })
  themeNight!: string;

  @Column({ name: 'points_multiplier', type: 'int', default: 1 })
  pointsMultiplier!: number;

  @Column({ name: 'preferred_camera_shot', type: 'text', nullable: true })
  preferredCameraShot!: string | null;

  @Column({ name: 'scheduled_at', type: 'timestamptz' })
  scheduledAt!: Date;

  @Column({ name: 'betting_closes_at', type: 'timestamptz' })
  bettingClosesAt!: Date;

  @Column({ name: 'server_seed_hash', type: 'text', default: '' })
  serverSeedHash!: string;

  @Column({ name: 'server_seed', type: 'text', nullable: true })
  serverSeed!: string | null;

  @Column({ name: 'client_seeds', type: 'jsonb', default: {} })
  clientSeeds!: Record<string, string>;

  @Column({ name: 'combined_seed', type: 'text', nullable: true })
  combinedSeed!: string | null;

  @Column({ name: 'marble_ids', type: 'jsonb', default: [] })
  marbleIds!: string[];

  @Column({ name: 'results', type: 'jsonb', nullable: true })
  results!: RaceResult[] | null;

  @Column({ name: 'telemetry_url', type: 'text', nullable: true })
  telemetryUrl!: string | null;

  @Column({ name: 'racing_started_at', type: 'timestamptz', nullable: true })
  racingStartedAt!: Date | null;

  @Column({ name: 'racing_ends_at', type: 'timestamptz', nullable: true })
  racingEndsAt!: Date | null;

  @Column({ name: 'telemetry_duration_ms', type: 'int', nullable: true })
  telemetryDurationMs!: number | null;

  @Column({ name: 'telemetry_frame_count', type: 'int', nullable: true })
  telemetryFrameCount!: number | null;

  @Column({ name: 'telemetry_tick_hz', type: 'int', nullable: true })
  telemetryTickHz!: number | null;

  @Column({ name: 'total_pool_rwf', type: 'int', default: 0 })
  totalPoolRwf!: number;

  @Column({ name: 'rake_rwf', type: 'int', default: 0 })
  rakeRwf!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
