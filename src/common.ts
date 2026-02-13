import {
  isMainnetConnection,
  ON_DEMAND_DEVNET_PID,
  ON_DEMAND_MAINNET_PID,
  Queue,
} from '@switchboard-xyz/on-demand';
import { AnchorProvider, Program, Wallet } from '@coral-xyz/anchor';
import { Connection, Keypair } from '@solana/web3.js';
import CryptoJS from 'crypto-js';

export const ACTIVE_MINT_FILEPATH = new URL(
  '../active_mints.csv',
  import.meta.url
).pathname;
export const STORED_FEEDS_FILEPATH = new URL(
  '../stored_feeds.csv',
  import.meta.url
).pathname;

export const connection = new Connection(process.env.SOLANA_RPC_URL!, {
  commitment: 'confirmed',
});
export const isMainnet = await isMainnetConnection(connection);
export const wallet = new Wallet(
  Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(process.env.KEYPAIR_SECRET_KEY!))
  )
);
const provider = new AnchorProvider(connection, wallet, {
  commitment: 'confirmed',
});
const program = await Program.at(
  isMainnet ? ON_DEMAND_MAINNET_PID : ON_DEMAND_DEVNET_PID,
  provider
);
// @ts-expect-error @coral-xyz/anchor versions mismatch
export const queue = await Queue.loadDefault(program);

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 5,
  initialDelay: number = 1000
): Promise<T> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let lastError: any;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries - 1) {
        // increment delay by 1 second for each attempt
        const delay = initialDelay + attempt * 1000;
        console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

export function getOkxAccessSign(
  timestamp: string,
  method: 'GET' | 'POST',
  requestPath: string,
  body: string = ''
) {
  const stringToSign = timestamp + method + requestPath + body;
  return CryptoJS.enc.Base64.stringify(
    CryptoJS.HmacSHA256(stringToSign, process.env.OKX_API_SECRET_KEY!)
  );
}

function getOKXVariables(baseCurrencyAddress: string) {
  const timestamp = new Date().toISOString();
  const body = JSON.stringify([
    {
      chainIndex: '501',
      tokenContractAddress: baseCurrencyAddress,
    },
  ]);

  return {
    'OKX-API-KEY': process.env.OKX_API_KEY!,
    'OK-ACCESS-SIGN': getOkxAccessSign(
      timestamp,
      'POST',
      '/api/v6/dex/market/price',
      body
    ),
    'OKX-ACCESS-PASSPHRASE': process.env.OKX_ACCESS_PASSPHRASE!,
    'OK-ACCESS-TIMESTAMP': timestamp,
  };
}

export function getVariableOverrides(baseCurrencyAddress: string) {
  return {
    JUPITER_API_KEY: process.env.JUPITER_API_KEY!,
    BIRDEYE_API_KEY: process.env.BIRDEYE_API_KEY!,
    ...getOKXVariables(baseCurrencyAddress),
  };
}

export async function withTimer(fn: () => Promise<void>) {
  const startTime = performance.now();
  await fn();
  const totalSeconds = Math.floor((performance.now() - startTime) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  console.log(`Total time: ${minutes}m ${seconds}s`);
}

export async function getComputeUnitPrice() {
  const recentFee = await connection.getRecentPrioritizationFees();

  if (recentFee.length === 0) {
    return 20_000;
  }

  // get the average of the recent fees
  const averageFee =
    recentFee.reduce((acc, fee) => acc + fee.prioritizationFee, 0) /
    recentFee.length;

  return Math.round(averageFee);
}
