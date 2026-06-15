import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('race_result_entries')
export class RaceResultEntryEntity {
  @PrimaryColumn()
  id!: string;

  @Index()
  @Column({ name: 'race_id' })
  raceId!: string;

  @Index()
  @Column({ name: 'marble_id' })
  marbleId!: string;

  @Column({ type: 'int' })
  position!: number;

  @Column({ name: 'finish_time_ms', type: 'int' })
  finishTimeMs!: number;

  @CreateDateColumn({ name: 'completed_at', type: 'timestamptz' })
  completedAt!: Date;
}
