import { createHash } from 'crypto';
import { simulate, buildCombinedSeed, type MarbleInput } from '@marble-circuit/physics-core';
import type { RaceResult, VerifyResult } from '@marble-circuit/shared-types';

export interface VerifyInput {
  serverSeed: string;
  serverSeedHash: string;
  clientSeeds?: Record<string, string>;
  trackId: string;
  marbles: MarbleInput[];
  raceId: string;
  officialResults: RaceResult[];
}

export async function verifyRace(input: VerifyInput): Promise<VerifyResult> {
  const expectedHash = createHash('sha256').update(input.serverSeed).digest('hex');
  const serverSeedHashValid = expectedHash === input.serverSeedHash;
  const combinedSeed = buildCombinedSeed(input.serverSeed, input.clientSeeds ?? {});
  const { results: expected } = await simulate({
    seed: combinedSeed,
    trackId: input.trackId,
    marbles: input.marbles,
    raceId: input.raceId,
  });

  const valid =
    serverSeedHashValid &&
    expected.length === input.officialResults.length &&
    expected.every(
      (result, index) =>
        result.marbleId === input.officialResults[index]?.marbleId &&
        result.position === input.officialResults[index]?.position,
    );

  return {
    valid,
    expected,
    actual: input.officialResults,
    serverSeedHashValid,
  };
}
