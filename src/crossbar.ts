import { CrossbarClient } from '@switchboard-xyz/common';
import { getVariableOverrides, isMainnet } from './common';

export const crossbar = new CrossbarClient(process.env.CROSSBAR_URL!, true);

export const CROSSBAR_COOLDOWN_MS = 1000;

export function parseFeedId(feedId: string) {
  return feedId.startsWith('0x') ? feedId.slice(2) : feedId;
}

export async function simulateFeed(
  feedId: string,
  baseCurrencyAddress: string
) {
  return crossbar.simulateFeed(
    feedId,
    true,
    getVariableOverrides(baseCurrencyAddress),
    isMainnet ? 'mainnet' : 'devnet'
  );
}
