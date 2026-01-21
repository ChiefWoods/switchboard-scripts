import { OracleJob } from "@switchboard-xyz/common";

export function buildJupiterPriceJob(mintId: string): OracleJob {
  const jobConfig = {
    tasks: [
      {
        httpTask: {
          url: `https://api.jup.ag/price/v3?ids=${mintId}`,
        },
      },
      {
        jsonParseTask: {
          path: `$.${mintId}.usdPrice`,
        },
      },
    ],
  };

  return OracleJob.fromObject(jobConfig);
}

export function buildBirdeyePriceJob(address: string): OracleJob {
  const jobConfig = {
    tasks: [
      {
        httpTask: {
          url: `https://public-api.birdeye.so/defi?address=${address}`,
        },
      },
      {
        jsonParseTask: {
          path: `$.data.value`,
        },
      },
    ],
  };

  return OracleJob.fromObject(jobConfig);
}