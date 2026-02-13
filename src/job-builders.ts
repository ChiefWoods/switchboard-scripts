import { OracleJob } from '@switchboard-xyz/common';

function jupiterUrl(mintId: string): string {
  return `https://api.jup.ag/price/v3?ids=${mintId}`;
}

function birdeyeUrl(address: string): string {
  return `https://public-api.birdeye.so/defi/price?address=${address}`;
}

function okxUrl(): string {
  return `https://web3.okx.com/api/v6/dex/market/price`;
}

function buildJupiterTasks(mintId: string) {
  return [
    {
      httpTask: {
        url: jupiterUrl(mintId),
        method: 'GET',
        headers: [
          {
            key: 'x-api-key',
            value: '${JUPITER_API_KEY}',
          },
        ],
      },
    },
    {
      jsonParseTask: {
        path: `$.${mintId}.usdPrice`,
      },
    },
  ];
}

function buildBirdeyeTasks(address: string) {
  return [
    {
      httpTask: {
        url: birdeyeUrl(address),
        method: 'GET',
        headers: [
          {
            key: 'X-API-KEY',
            value: '${BIRDEYE_API_KEY}',
          },
        ],
      },
    },
    {
      jsonParseTask: {
        path: `$.data.value`,
      },
    },
  ];
}

function buildOkxTasks(tokenContractAddress: string) {
  return [
    {
      httpTask: {
        url: okxUrl(),
        method: 'METHOD_POST',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/json',
          },
          {
            key: 'OK-ACCESS-KEY',
            value: '${OKX-API-KEY}',
          },
          {
            key: 'OK-ACCESS-SIGN',
            value: '${OK-ACCESS-SIGN}',
          },
          {
            key: 'OK-ACCESS-PASSPHRASE',
            value: '${OKX-ACCESS-PASSPHRASE}',
          },
          {
            key: 'OK-ACCESS-TIMESTAMP',
            value: '${OK-ACCESS-TIMESTAMP}',
          },
        ],
        body: JSON.stringify([
          {
            chainIndex: '501',
            tokenContractAddress,
          },
        ]),
      },
    },
    {
      jsonParseTask: {
        path: `$.data[?(@.tokenContractAddress=='${tokenContractAddress}')].price`,
      },
    },
  ];
}

export function buildJupiterPriceJob(mintId: string): OracleJob {
  const jobConfig = {
    tasks: buildJupiterTasks(mintId),
  };

  return OracleJob.fromObject(jobConfig);
}

export function buildBirdeyePriceJob(address: string): OracleJob {
  const jobConfig = {
    tasks: buildBirdeyeTasks(address),
  };

  return OracleJob.fromObject(jobConfig);
}

export function buildOkxPriceJob(tokenContractAddress: string): OracleJob {
  const jobConfig = {
    tasks: buildOkxTasks(tokenContractAddress),
  };

  return OracleJob.fromObject(jobConfig);
}
