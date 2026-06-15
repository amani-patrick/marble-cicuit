import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RaceEntity } from './race.entity';
import { RaceService } from './race.service';
import { RaceController } from './race.controller';
import { RaceScheduler } from './race.scheduler';
import { EventsPublisher } from './events.publisher';
import { BetEntity } from '../betting/bet.entity';
import { OddsService } from '../betting/odds.service';
import { OddsController } from '../betting/odds.controller';
import { BettingService } from '../betting/betting.service';
import { BettingController } from '../betting/betting.controller';
import { SettlementService } from '../betting/settlement.service';
import { MockWalletEntity } from '../wallet/mock-wallet.entity';
import { MockWalletService } from '../wallet/mock-wallet.service';
import { WalletController } from '../wallet/wallet.controller';
import { TelemetryService } from '../telemetry/telemetry.service';
import { SimulationService } from '../simulation/simulation.service';
import { ShowService } from '../show/show.service';
import { MarblesController } from '../marbles/marbles.controller';
import { VerifyController } from '../verify/verify.controller';
import { MarbleStandingEntity } from '../league/marble-standing.entity';
import { RaceResultEntryEntity } from '../league/race-result-entry.entity';
import { LeagueService } from '../league/league.service';
import { LeagueController } from '../league/league.controller';
import { ReplayService } from '../replay/replay.service';
import { JackpotPoolEntity } from '../jackpot/jackpot-pool.entity';
import { JackpotService } from '../jackpot/jackpot.service';
import { JackpotController } from '../jackpot/jackpot.controller';
import { CreatorEntity } from '../creator/creator.entity';
import { CreatorService } from '../creator/creator.service';
import { CreatorController } from '../creator/creator.controller';
import { BrandController } from '../brand/brand.controller';
import { EngagementController } from '../engagement/engagement.controller';
import { CameraVoteService } from '../engagement/camera-vote.service';
import { ChatService } from '../chat/chat.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RaceEntity,
      BetEntity,
      MockWalletEntity,
      MarbleStandingEntity,
      RaceResultEntryEntity,
      JackpotPoolEntity,
      CreatorEntity,
    ]),
  ],
  controllers: [
    RaceController,
    BettingController,
    OddsController,
    WalletController,
    MarblesController,
    VerifyController,
    LeagueController,
    JackpotController,
    CreatorController,
    BrandController,
    EngagementController,
  ],
  providers: [
    RaceService,
    RaceScheduler,
    EventsPublisher,
    BettingService,
    OddsService,
    SettlementService,
    MockWalletService,
    TelemetryService,
    SimulationService,
    ShowService,
    LeagueService,
    ReplayService,
    JackpotService,
    CreatorService,
    CameraVoteService,
    ChatService,
  ],
  exports: [RaceService, TelemetryService, LeagueService, JackpotService, CreatorService],
})
export class RaceModule {}
