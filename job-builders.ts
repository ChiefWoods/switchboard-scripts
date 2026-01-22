import { OracleJob } from "@switchboard-xyz/common";
import { NATIVE_MINT } from "@solana/spl-token";

function jupiterUrl(mintId: string): string {
  return `https://api.jup.ag/price/v3?ids=${mintId}`;
}

function birdeyeUrl(address: string): string {
  return `https://public-api.birdeye.so/defi/price?address=${address}`;
}

function buildJupiterTasks(mintId: string) {
  return [
    {
      httpTask: {
        url: jupiterUrl(mintId),
        method: "GET",
        headers: [
          {
            "key": "x-api-key",
            "value": "${JUPITER_API_KEY}"
          }
        ]
      },
    },
    {
      jsonParseTask: {
        path: `$.${mintId}.usdPrice`,
      },
    },
  ]
}

function buildBirdeyeTasks(address: string) {
  return [
    {
      httpTask: {
        url: birdeyeUrl(address),
        method: "GET",
        headers: [
          {
            "key": "X-API-KEY",
            "value": "${BIRDEYE_API_KEY}"
          }
        ]
      },
    },
    {
      jsonParseTask: {
        path: `$.data.value`,
      },
    },
  ]
}

export function buildJupiterPriceUsdQuoteJob(mintId: string): OracleJob {
  const jobConfig = {
    tasks: buildJupiterTasks(mintId),
  };

  return OracleJob.fromObject(jobConfig);
}

export function buildBirdeyePriceUsdQuoteJob(address: string): OracleJob {
  const jobConfig = {
    tasks: buildBirdeyeTasks(address),
  };

  return OracleJob.fromObject(jobConfig);
}

export function buildJupiterPriceSolQuoteJob(mintId: string): OracleJob {
  const jobConfig = {
    tasks: [
      // First, fetch the base mint price in USD
      ...buildJupiterTasks(mintId),
      // Then, divide by SOL price in USD to get BASE/SOL
      {
        divideTask: {
          job: {
            tasks: buildJupiterTasks(NATIVE_MINT.toBase58()),
          },
        },
      },
    ],
  };

  return OracleJob.fromObject(jobConfig);
}

export function buildBirdeyePriceSolQuoteJob(address: string): OracleJob {
  const jobConfig = {
    tasks: [
      // First, fetch the base mint price in USD
      ...buildBirdeyeTasks(address),
      // Then, divide by SOL price in USD to get BASE/SOL
      {
        divideTask: {
          job: {
            tasks: buildBirdeyeTasks(NATIVE_MINT.toBase58()),
          },
        },
      },
    ],
  };

  return OracleJob.fromObject(jobConfig);
}

