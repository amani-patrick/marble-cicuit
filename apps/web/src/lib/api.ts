import type {
  Bet,
  BetType,
  BrandConfig,
  CameraVoteState,
  ChatMessage,
  CreatorProfile,
  CurrentRaceResponse,
  DirectorShotId,
  JackpotState,
  LeagueStandingsResponse,
  Marble,
  MarbleProfile,
  MoMoDepositRequest,
  MoMoDepositResponse,
  MoMoWithdrawRequest,
  MoMoWithdrawResponse,
  PlaceBetRequest,
  Race,
  RaceOddsState,
  RacePoolUpdatePayload,
  RaceReplayPackage,
  RaceSyncState,
  ShowSyncState,
  TelemetryBlob,
  VerifyResult,
  WalletBalance,
} from '@marble-circuit/shared-types';
import { getCreatorRef } from '@/lib/creator-ref';
import { getBrandSlug } from '@/lib/brand';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4100';
const USER_ID = 'demo_user';

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-user-id': USER_ID,
    ...extra,
  };
  const creatorRef = getCreatorRef();
  if (creatorRef) {
    headers['x-creator-ref'] = creatorRef;
  }
  const brandSlug = getBrandSlug();
  if (brandSlug) {
    headers['x-brand-slug'] = brandSlug;
  }
  return headers;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...buildHeaders(),
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json() as Promise<T>;
}

export function getCurrentRace() {
  return api<CurrentRaceResponse>('/races/current');
}

export function getRace(id: string) {
  return api<Race>(`/races/${id}`);
}

export function getRaceSync(id: string) {
  return api<RaceSyncState>(`/races/${id}/sync`);
}

export function getRaceShow(id: string) {
  const brand = getBrandSlug();
  const qs = brand ? `?brand=${encodeURIComponent(brand)}` : '';
  return api<ShowSyncState>(`/races/${id}/show${qs}`);
}

export function getRaceReplay(id: string) {
  return api<RaceReplayPackage>(`/races/${id}/replay`);
}

export function getLeagueStandings() {
  return api<LeagueStandingsResponse>('/league/standings');
}

export function getMarbleProfile(idOrSlug: string) {
  return api<MarbleProfile>(`/marbles/${idOrSlug}/profile`);
}

export function getJackpot() {
  return api<JackpotState>('/jackpot');
}

export function getCreatorProfile(ref: string) {
  return api<CreatorProfile>(`/creators/${ref}`);
}

export function getBrand(slug?: string) {
  const qs = slug ? `?slug=${encodeURIComponent(slug)}` : '';
  return api<BrandConfig>(`/brand${qs}`);
}

export function getCameraVote(raceId: string) {
  return api<CameraVoteState>(`/races/${raceId}/camera-vote`);
}

export function castCameraVote(raceId: string, shotId: DirectorShotId) {
  return api<CameraVoteState>(`/races/${raceId}/camera-vote`, {
    method: 'POST',
    body: JSON.stringify({ shotId }),
  });
}

export function getChatHistory(raceId: string) {
  return api<{ messages: ChatMessage[] }>(`/races/${raceId}/chat`);
}

export function sendChatMessage(raceId: string, message: string) {
  return api<ChatMessage>(`/races/${raceId}/chat`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export function momoDeposit(body: MoMoDepositRequest) {
  return api<MoMoDepositResponse>('/wallet/momo/deposit', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function momoWithdraw(body: MoMoWithdrawRequest) {
  return api<MoMoWithdrawResponse>('/wallet/momo/withdraw', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getRaceOdds(id: string) {
  return api<{ odds: RaceOddsState | null }>(`/races/${id}/odds`);
}

export function getTelemetry(id: string) {
  return api<{ telemetry: TelemetryBlob | null }>(`/races/${id}/telemetry`);
}

export function getMarbles() {
  return api<{ marbles: Marble[] }>('/marbles');
}

export function getWalletBalance() {
  return api<WalletBalance>('/wallet/balance');
}

export function placeBet(raceId: string, body: PlaceBetRequest) {
  const creatorRef = getCreatorRef();
  return api<Bet>(`/races/${raceId}/bets`, {
    method: 'POST',
    body: JSON.stringify({
      ...body,
      creatorRef: body.creatorRef ?? creatorRef ?? undefined,
    }),
  });
}

export function getMyBets(raceId: string) {
  return api<Bet[]>(`/races/${raceId}/bets/me`);
}

export function verifyRace(id: string) {
  return api<VerifyResult | { valid: false; message: string }>(`/races/${id}/verify`);
}

export { USER_ID };
export type { BetType };
