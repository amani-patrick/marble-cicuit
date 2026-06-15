import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { BetStatus, BetType } from '@marble-circuit/shared-types';

@Entity('bets')
@Unique(['raceId', 'idempotencyKey'])
export class BetEntity {
  @PrimaryColumn()
  id!: string;

  @Column({ name: 'race_id', type: 'text' })
  raceId!: string;

  @Column({ name: 'user_id', type: 'text' })
  userId!: string;

  @Column({ type: 'text' })
  type!: BetType;

  @Column({ type: 'jsonb' })
  selection!: string[];

  @Column({ name: 'amount_rwf', type: 'int' })
  amountRwf!: number;

  @Column({ type: 'text', default: BetStatus.HELD })
  status!: BetStatus;

  @Column({ name: 'payout_rwf', type: 'int', nullable: true })
  payoutRwf!: number | null;

  @Column({ name: 'idempotency_key', type: 'text' })
  idempotencyKey!: string;

  @Column({ name: 'creator_ref', type: 'text', nullable: true })
  creatorRef!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
