import { connection, crossbar, getOkxAccessSign, isMainnet, parseCSV, queue, retryWithBackoff, wallet } from "../src/common";
import { FeedData } from "../src/types";
import { asV0Tx } from "@switchboard-xyz/on-demand";

const isSimulation = true;

const feedDatas = parseCSV<FeedData>(new URL("../stored_feeds.csv", import.meta.url).pathname);

const BATCH_SIZE = 16;

async function main() {
  const lookupTables = await queue.loadLookupTable();

  for (let i = 0; i < feedDatas.length; i += BATCH_SIZE) {
    const batch = feedDatas.slice(i, i + BATCH_SIZE);
    console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1}: feeds ${i + 1} to ${i + batch.length}`);

    const allIxs = [];

    for (let j = 0; j < batch.length; j++) {
      const feedData = batch[j];
      if (!feedData) break;

      const timestamp = new Date().toISOString();
      const body = JSON.stringify([
        {
          chainIndex: '501',
          tokenContractAddress: feedData.baseCurrencyAddress,
        }
      ]);

      const ixs = await retryWithBackoff(async () => await queue.fetchManagedUpdateIxs(
        crossbar,
        [feedData.feedId],
        {
          numSignatures: 1,
          variableOverrides: {
            "JUPITER_API_KEY": process.env.JUPITER_API_KEY!,
            "BIRDEYE_API_KEY": process.env.BIRDEYE_API_KEY!,
            "OKX-API-KEY": process.env.OKX_API_KEY!,
            "OK-ACCESS-SIGN": getOkxAccessSign(timestamp, 'POST', '/api/v6/dex/market/price', body),
            "OKX-ACCESS-PASSPHRASE": process.env.OKX_ACCESS_PASSPHRASE!,
            "OK-ACCESS-TIMESTAMP": timestamp,
          },
          instructionIdx: j,
          payer: wallet.publicKey,
        }
      ));

      allIxs.push(...ixs);
    }

    const tx = await asV0Tx({
      connection,
      ixs: allIxs,
      computeUnitLimitMultiple: 1.1,
      computeUnitPrice: 20_000,
      lookupTables: [lookupTables],
      signers: [wallet.payer],
    });

    if (isSimulation) {
      const res = await connection.simulateTransaction(tx);
      console.log("res:", res);
    } else {
      const sig = await connection.sendTransaction(tx);
      console.log("sig:", sig);
    }
  }
}

async function main2() {
  const feed = feedDatas[Math.floor(Math.random() * feedDatas.length)]!;
  console.log("base mint:", feed.baseCurrencyAddress);
  console.log("feedId:", feed.feedId);

  const timestamp = new Date().toISOString();
  const body = JSON.stringify([
    {
      chainIndex: '501',
      tokenContractAddress: feed.baseCurrencyAddress,
    }
  ])

  const simFeed = await crossbar.simulateFeed(
    feed.feedId,
    true,
    {
      "JUPITER_API_KEY": process.env.JUPITER_API_KEY!,
      "BIRDEYE_API_KEY": process.env.BIRDEYE_API_KEY!,
      "OKX-API-KEY": process.env.OKX_API_KEY!,
      "OK-ACCESS-SIGN": getOkxAccessSign(timestamp, 'POST', '/api/v6/dex/market/price', body),
      "OKX-ACCESS-PASSPHRASE": process.env.OKX_ACCESS_PASSPHRASE!,
      "OK-ACCESS-TIMESTAMP": timestamp,
    },
    isMainnet ? "mainnet" : "devnet"
  );

  console.log("simFeed:", simFeed);
}

main();