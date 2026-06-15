import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('marble_standings')
export class MarbleStandingEntity {
  @PrimaryColumn({ name: 'marble_id' })
  marbleId!: string;

  @Column({ name: 'season_points', type: 'int', default: 0 })
  seasonPoints!: number;

  @Column({ type: 'int', default: 0 })
  wins!: number;

  @Column({ type: 'int', default: 0 })
  podiums!: number;

  @Column({ name: 'races_run', type: 'int', default: 0 })
  racesRun!: number;

  /** Last 10 finish positions (1 = win). */
  @Column({ type: 'jsonb', default: [] })
  form!: number[];

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
