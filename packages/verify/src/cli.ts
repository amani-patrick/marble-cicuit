#!/usr/bin/env node
import { verifyRace } from './index';

async function main() {
  const json = process.argv[2];
  if (!json) {
    console.error('Usage: mc-verify \'{"serverSeed":"...","serverSeedHash":"...",...}\'');
    process.exit(1);
  }
  const input = JSON.parse(json);
  const result = await verifyRace(input);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.valid ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
