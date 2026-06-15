import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('creators')
export class CreatorEntity {
  @PrimaryColumn({ name: 'ref' })
  ref!: string;

  @Column({ name: 'display_name', type: 'text' })
  displayName!: string;

  @Column({ name: 'rev_share_bps', type: 'int', default: 1000 })
  revShareBps!: number;

  @Column({ name: 'total_earned_rwf', type: 'int', default: 0 })
  totalEarnedRwf!: number;

  @Column({ name: 'referred_bets', type: 'int', default: 0 })
  referredBets!: number;
}
