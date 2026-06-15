import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('jackpot_pool')
export class JackpotPoolEntity {
  @PrimaryColumn({ default: 'global' })
  id!: string;

  @Column({ name: 'pool_rwf', type: 'int', default: 0 })
  poolRwf!: number;

  @Column({ name: 'races_since_payout', type: 'int', default: 0 })
  racesSincePayout!: number;

  @Column({ name: 'last_payout_rwf', type: 'int', nullable: true })
  lastPayoutRwf!: number | null;

  @Column({ name: 'last_winner_user_id', type: 'text', nullable: true })
  lastWinnerUserId!: string | null;
}
