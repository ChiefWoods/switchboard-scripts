import { CrossbarClient } from '@switchboard-xyz/common';
import { getOkxAccessSign, isMainnet } from './common';

export const crossbar = new CrossbarClient(process.env.CROSSBAR_URL!, true);

export const CROSSBAR_COOLDOWN_MS = 1000;

export function parseFeedId(feedId: string) {
  return feedId.startsWith('0x') ? feedId.slice(2) : feedId;
}

export async function simulateFeed(
  feedId: string,
  baseCurrencyAddress: string
) {
  const timestamp = new Date().toISOString();
  const body = JSON.stringify([
    {
      chainIndex: '501',
      tokenContractAddress: baseCurrencyAddress,
    },
  ]);

  return crossbar.simulateFeed(
    feedId,
    true,
    {
      JUPITER_API_KEY: process.env.JUPITER_API_KEY!,
      BIRDEYE_API_KEY: process.env.BIRDEYE_API_KEY!,
      'OKX-API-KEY': process.env.OKX_API_KEY!,
      'OK-ACCESS-SIGN': getOkxAccessSign(
        timestamp,
        'POST',
        '/api/v6/dex/market/price',
        body
      ),
      'OKX-ACCESS-PASSPHRASE': process.env.OKX_ACCESS_PASSPHRASE!,
      'OK-ACCESS-TIMESTAMP': timestamp,
    },
    isMainnet ? 'mainnet' : 'devnet'
  );
}
