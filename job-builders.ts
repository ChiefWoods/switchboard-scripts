import { OracleJob } from "@switchboard-xyz/common";

export function buildJupiterPriceJob(mintId: string): OracleJob {
  const jobConfig = {
    tasks: [
      {
        httpTask: {
          url: `https://api.jup.ag/price/v3?ids=${mintId}`,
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
    ],
  };

  return OracleJob.fromObject(jobConfig);
}