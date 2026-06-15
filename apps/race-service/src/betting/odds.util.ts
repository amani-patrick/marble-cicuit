import { BetType, type MarbleOddsLine, type RaceOddsState, type TelemetryBlob } from '@marble-circuit/shared-types';

interface BetStakeRow {
  type: BetType;
  marbleId: string;
  amountRwf: number;
}

const POOL_DISCLAIMER =
  'Pool odds from current bets. Payouts share the net pool among winning tickets.';
const INDICATIVE_DISCLAIMER =
  'Indicative only — outcome is fixed at sim time. Odds shift with live position for broadcast.';

function rakeAmount(pool: number, rakeRate: number): number {
  return Math.floor(pool * rakeRate);
}

function decimalOdds(netPool: number, stake: number): number | undefined {
  if (stake <= 0 || netPool <= 0) return undefined;
  return Math.round((netPool / stake) * 100) / 100;
}

function topStakeMarbles(
  stakes: Map<string, number>,
  count: number,
): string[] {
  return [...stakes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([id]) => id);
}

function placeShowEstimate(
  netPool: number,
  marbleId: string,
  stakes: Map<string, number>,
  winnerCount: number,
): number | undefined {
  const self = stakes.get(marbleId) ?? 0;
  if (self <= 0) return undefined;
  const top = topStakeMarbles(stakes, winnerCount);
  if (!top.includes(marbleId)) {
    top[winnerCount - 1] = marbleId;
  }
  const winningTotal = top.reduce((sum, id) => sum + (stakes.get(id) ?? 0), 0);
  return decimalOdds(netPool, Math.max(self, winningTotal * 0.35));
}

export function computePoolOdds(
  raceId: string,
  marbleIds: string[],
  bets: BetStakeRow[],
  rakeRate = 0.05,
): RaceOddsState {
  const poolByType = {
    [BetType.WIN]: 0,
    [BetType.PLACE]: 0,
    [BetType.SHOW]: 0,
  };
  const stakeWin = new Map<string, number>();
  const stakePlace = new Map<string, number>();
  const stakeShow = new Map<string, number>();

  for (const id of marbleIds) {
    stakeWin.set(id, 0);
    stakePlace.set(id, 0);
    stakeShow.set(id, 0);
  }

  for (const bet of bets) {
    if (bet.type === BetType.WIN) {
      poolByType[BetType.WIN] += bet.amountRwf;
      stakeWin.set(bet.marbleId, (stakeWin.get(bet.marbleId) ?? 0) + bet.amountRwf);
    } else if (bet.type === BetType.PLACE) {
      poolByType[BetType.PLACE] += bet.amountRwf;
      stakePlace.set(bet.marbleId, (stakePlace.get(bet.marbleId) ?? 0) + bet.amountRwf);
    } else if (bet.type === BetType.SHOW) {
      poolByType[BetType.SHOW] += bet.amountRwf;
      stakeShow.set(bet.marbleId, (stakeShow.get(bet.marbleId) ?? 0) + bet.amountRwf);
    }
  }

  const netPools = {
    win: poolByType[BetType.WIN] - rakeAmount(poolByType[BetType.WIN], rakeRate),
    place: poolByType[BetType.PLACE] - rakeAmount(poolByType[BetType.PLACE], rakeRate),
    show: poolByType[BetType.SHOW] - rakeAmount(poolByType[BetType.SHOW], rakeRate),
  };

  const lines: MarbleOddsLine[] = marbleIds.map((marbleId) => ({
    marbleId,
    win: decimalOdds(netPools.win, stakeWin.get(marbleId) ?? 0),
    place: placeShowEstimate(netPools.place, marbleId, stakePlace, 2),
    show: placeShowEstimate(netPools.show, marbleId, stakeShow, 3),
  }));

  return {
    raceId,
    phase: 'pool',
    disclaimer: POOL_DISCLAIMER,
    pools: {
      win: poolByType[BetType.WIN],
      place: poolByType[BetType.PLACE],
      show: poolByType[BetType.SHOW],
    },
    netPools,
    lines,
    updatedAt: new Date().toISOString(),
  };
}

function liveRankWeights(
  telemetry: TelemetryBlob,
  marbleIds: string[],
  frameIndex: number,
): Map<string, number> {
  const weights = new Map<string, number>();
  const n = marbleIds.length;
  const ranked = marbleIds
    .map((id) => {
      const frames = telemetry.marbles[id];
      const idx = Math.min(frameIndex, (frames?.length ?? 1) - 1);
      const progress = frames?.[idx]
        ? Math.min(1, frames[idx].y / telemetry.trackLength)
        : 0;
      return { id, progress };
    })
    .sort((a, b) => b.progress - a.progress);

  ranked.forEach((entry, rank) => {
    const factor = n <= 1 ? 1 : 1.45 - (rank / (n - 1)) * 0.85;
    weights.set(entry.id, factor);
  });
  return weights;
}

export function computeIndicativeRaceOdds(
  base: RaceOddsState,
  telemetry: TelemetryBlob,
  marbleIds: string[],
  frameIndex: number,
  winStakes: Map<string, number>,
): RaceOddsState {
  const weights = liveRankWeights(telemetry, marbleIds, frameIndex);

  const lines: MarbleOddsLine[] = marbleIds.map((marbleId) => {
    const baseLine = base.lines.find((l) => l.marbleId === marbleId);
    const stake = winStakes.get(marbleId) ?? 0;
    const weight = weights.get(marbleId) ?? 1;
    const adjustedStake = Math.max(50, stake * weight);
    return {
      marbleId,
      win: decimalOdds(base.netPools.win, adjustedStake),
      place: baseLine?.place,
      show: baseLine?.show,
    };
  });

  return {
    ...base,
    phase: 'indicative',
    disclaimer: INDICATIVE_DISCLAIMER,
    lines,
    updatedAt: new Date().toISOString(),
  };
}
