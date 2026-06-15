import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('mock_wallets')
export class MockWalletEntity {
  @PrimaryColumn({ name: 'user_id' })
  userId!: string;

  @Column({ name: 'balance_rwf', type: 'int', default: 100000 })
  balanceRwf!: number;

  @Column({ name: 'held_rwf', type: 'int', default: 0 })
  heldRwf!: number;
}
