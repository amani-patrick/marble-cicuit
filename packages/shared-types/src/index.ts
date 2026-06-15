export enum RaceStatus {
  SCHEDULED = 'SCHEDULED',
  BETTING_OPEN = 'BETTING_OPEN',
  BETTING_CLOSED = 'BETTING_CLOSED',
  SIMULATING = 'SIMULATING',
  RACING = 'RACING',
  SETTLING = 'SETTLING',
  COMPLETE = 'COMPLETE',
  CANCELLED = 'CANCELLED',
}

export enum RaceFormat {
  SPRINT = 'SPRINT',
  CIRCUIT = 'CIRCUIT',
}

export enum BetType {
  WIN = 'WIN',
  PLACE = 'PLACE',
  SHOW = 'SHOW',
  EXACTA = 'EXACTA',
}

export enum BetStatus {
  HELD = 'HELD',
  WON = 'WON',
  LOST = 'LOST',
  REFUNDED = 'REFUNDED',
}

export interface MarbleStats {
  acceleration: number;
  topSpeed: number;
  cornering: number;
  recovery: number;
  consistency: number;
}

export interface Marble {
  id: string;
  slug: string;
  displayName: string;
  colorHex: string;
  stats: MarbleStats;
}

export interface RaceResult {
  marbleId: string;
  position: number;
  finishTimeMs: number;
}

export type ThemeNightId =
  | 'standard'
  | 'neon_friday'
  | 'championship_sunday'
  | 'verify_wednesday';

export interface ThemeNight {
  id: ThemeNightId;
  label: string;
  description: string;
  pointsMultiplier: number;
}

export interface BrandConfig {
  slug: string;
  circuitName: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  logoEmoji?: string;
}

export interface ChatMessage {
  id: string;
  raceId: string;
  userId: string;
  displayName: string;
  message: string;
  sentAt: string;
}

export interface CameraVoteOption {
  shotId: DirectorShotId;
  label: string;
  votes: number;
}

export interface CameraVoteState {
  raceId: string;
  open: boolean;
  userVote?: DirectorShotId;
  options: CameraVoteOption[];
  leadingShot?: DirectorShotId;
}

export interface MoMoDepositRequest {
  phone: string;
  amountRwf: number;
}

export interface MoMoDepositResponse {
  ok: boolean;
  reference: string;
  amountRwf: number;
  newBalanceRwf: number;
  message: string;
}

export interface MoMoWithdrawRequest {
  phone: string;
  amountRwf: number;
}

export interface MoMoWithdrawResponse {
  ok: boolean;
  reference: string;
  amountRwf: number;
  newBalanceRwf: number;
  message: string;
}

export interface Race {
  id: string;
  status: RaceStatus;
  format: RaceFormat;
  trackId: string;
  /** Visual theme for 3D/broadcast (neon = night circuit skin). */
  visualTheme?: 'day' | 'neon';
  themeNight?: ThemeNightId;
  pointsMultiplier?: number;
  preferredCameraShot?: DirectorShotId;
  scheduledAt: string;
  bettingClosesAt: string;
  serverSeedHash: string;
  serverSeed?: string;
  clientSeeds?: Record<string, string>;
  combinedSeed?: string;
  marbleIds: string[];
  results?: RaceResult[];
  telemetryUrl?: string;
  totalPoolRwf: number;
  rakeRwf: number;
  createdAt: string;
  /** Server-authoritative playback window (ISO). All clients sync to these. */
  racingStartedAt?: string;
  racingEndsAt?: string;
  telemetryDurationMs?: number;
  telemetryFrameCount?: number;
  telemetryTickHz?: number;
}

export interface Bet {
  id: string;
  raceId: string;
  userId: string;
  type: BetType;
  selection: string[];
  amountRwf: number;
  status: BetStatus;
  payoutRwf?: number;
  idempotencyKey: string;
  creatorRef?: string;
  createdAt: string;
}

export type TrackBranchId = 'main' | 'shortcut' | 'long';

export interface TrackJunction {
  id: string;
  forkProgress: number;
  mergeProgress: number;
}

export interface TelemetryFrame {
  t: number;
  x: number;
  /** Effective race distance along the course (0 → trackLength). */
  y: number;
  vx: number;
  vy: number;
  a: number;
  /** Active route during fork segments; omitted on legacy telemetry. */
  branch?: TrackBranchId;
}

export interface TelemetryBlob {
  raceId: string;
  version: number;
  tickHz: number;
  trackLength: number;
  marbles: Record<string, TelemetryFrame[]>;
  /** Fork / merge windows for director + 3D branch splines. */
  junctions?: TrackJunction[];
  hasBranching?: boolean;
}

export interface MarbleOddsLine {
  marbleId: string;
  win?: number;
  place?: number;
  show?: number;
}

export type OddsPhase = 'pool' | 'indicative';

export interface RaceOddsState {
  raceId: string;
  phase: OddsPhase;
  /** Human-readable disclaimer for UI. */
  disclaimer: string;
  pools: {
    win: number;
    place: number;
    show: number;
  };
  netPools: {
    win: number;
    place: number;
    show: number;
  };
  lines: MarbleOddsLine[];
  updatedAt: string;
}

export interface RacePoolUpdatePayload {
  raceId: string;
  odds: RaceOddsState;
}

export interface RaceScheduledPayload {
  race: Race;
  startsInMs: number;
}

export interface RaceSimulatedPayload {
  raceId: string;
  results: RaceResult[];
  serverSeed: string;
  race: Race;
}

export interface RaceCompletePayload {
  raceId: string;
  results: RaceResult[];
  race: Race;
  serverSeed: string;
}

/** Aviator-style sync snapshot — server is source of truth for playback position. */
export interface RaceSyncState {
  raceId: string;
  status: RaceStatus;
  serverNow: string;
  racingStartedAt?: string;
  racingEndsAt?: string;
  telemetryDurationMs?: number;
  telemetryFrameCount?: number;
  telemetryTickHz?: number;
  /** Authoritative frame index all viewers should render right now. */
  frameIndex: number;
  /** 0–1 progress through the race animation. */
  progress: number;
  race: Race;
}

export interface RaceRacingPayload extends RaceSyncState {}

export interface CurrentRaceResponse {
  race: Race | null;
  startsInMs: number;
  serverNow: string;
}

export interface PlaceBetRequest {
  type: BetType;
  selection: string[];
  amountRwf: number;
  idempotencyKey: string;
  creatorRef?: string;
}

export interface WalletBalance {
  userId: string;
  balanceRwf: number;
  heldRwf: number;
}

export interface VerifyResult {
  valid: boolean;
  expected: RaceResult[];
  actual: RaceResult[];
  serverSeedHashValid: boolean;
}

export interface MarbleProfile extends Marble {
  standing: MarbleStanding;
  recentRaces: MarbleRecentRace[];
}

export interface MarbleRecentRace {
  raceId: string;
  position: number;
  finishTimeMs: number;
  completedAt: string;
}

export interface MarbleStanding {
  marbleId: string;
  slug: string;
  displayName: string;
  colorHex: string;
  seasonPoints: number;
  wins: number;
  podiums: number;
  racesRun: number;
  /** Last finish positions (1 = win). */
  form: number[];
  winRate: number;
}

export interface LeagueStandingsResponse {
  standings: MarbleStanding[];
  updatedAt: string;
}

export interface ShowAudioCue {
  text: string;
  playAt: string;
  durationMs: number;
  voice: 'pbp' | 'analyst' | 'pa';
  character?: CommentatorCharacter;
}

export type CommentatorCharacter = 'amara' | 'jean_pierre' | 'circuit_control';

export interface ShowSponsor {
  brand: string;
  tagline: string;
  slot: 'desk' | 'ticker' | 'pool';
}

export interface JackpotState {
  poolRwf: number;
  racesSincePayout: number;
  lastPayoutRwf?: number;
  lastWinnerUserId?: string;
}

export interface CreatorProfile {
  ref: string;
  displayName: string;
  revSharePercent: number;
  totalEarnedRwf: number;
  referredBets: number;
}

export interface RaceReplayPackage {
  raceId: string;
  winnerMarbleId: string;
  winnerName: string;
  winnerColorHex: string;
  results: RaceResult[];
  highlight: {
    frameStart: number;
    frameEnd: number;
    progressStart: number;
    progressEnd: number;
    durationMs: number;
  };
  finishGap: number;
  isUpset: boolean;
  verifyUrl: string;
  shareUrl: string;
  apiVerifyUrl: string;
  racingStartedAt?: string;
  racingEndsAt?: string;
  telemetryFrameCount?: number;
  telemetryTickHz?: number;
}

/** Broadcast show segment — server-authoritative show clock. */
export type ShowSegment =
  | 'DESK'
  | 'GRID'
  | 'LOCKED'
  | 'COUNTDOWN'
  | 'RACING'
  | 'PODIUM'
  | 'VENUE';

export type DirectorShotId =
  | 'VENUE_ORBIT'
  | 'DESK_WIDE'
  | 'GRID_HERO'
  | 'MARBLE_HERO'
  | 'HELICAM'
  | 'CHASE_LEADER'
  | 'BATTLE_CAM'
  | 'PACK_CAM'
  | 'FINISH_LOW'
  | 'PHOTO_FINISH'
  | 'PODIUM'
  | 'STATS_CARD'
  | 'SPLIT_CAM'
  | 'JUNCTION_MERGE';

export interface ShowCaption {
  text: string;
  style: 'normal' | 'hype' | 'winner' | 'meme';
  until: string;
}

export interface ShowDirectorState {
  shotId: DirectorShotId;
  shotStartedAt: string;
  focusMarbleIds: string[];
  /** Alternate branch leader(s) for split / merge shots. */
  secondaryFocusMarbleIds?: string[];
  layout?: 'single' | 'split' | 'merge';
  transition: 'cut' | 'ease';
}

export interface ShowCommentatorState {
  tier: 1 | 2 | 3;
  caption?: ShowCaption;
  ticker: string;
  audioCue?: ShowAudioCue;
  secondaryAudioCue?: ShowAudioCue;
  speaker?: CommentatorCharacter;
  deskLines?: string[];
}

export interface ShowSyncState {
  raceId: string;
  serverNow: string;
  segment: ShowSegment;
  segmentStartedAt: string;
  segmentEndsAt: string;
  visualTheme: 'day' | 'neon';
  themeNight?: ThemeNight;
  brand?: BrandConfig;
  chatEnabled?: boolean;
  cameraVote?: CameraVoteState;
  director: ShowDirectorState;
  commentator: ShowCommentatorState;
  league?: {
    topStandings: MarbleStanding[];
    hotMarbleId?: string;
  };
  sponsor?: ShowSponsor;
  jackpot?: JackpotState;
}
