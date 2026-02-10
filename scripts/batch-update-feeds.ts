import { sleep } from "bun";
import { connection, crossbar, CROSSBAR_COOLDOWN_MS, getComputeUnitPrice, getOkxAccessSign, parseCSV, queue, retryWithBackoff, STORED_FEEDS_FILEPATH, wallet } from "../src/common";
import { FeedData } from "../src/types";
import { asV0Tx } from "@switchboard-xyz/on-demand";

// max 3 sets of [ed25519, verified_update]
const BATCH_SIZE = 3;

async function main() {
  console.log("Batch updating feeds...");

  const feedDatas = parseCSV<FeedData>(STORED_FEEDS_FILEPATH);
  console.log(`Found ${feedDatas.length} feeds to update`);

  try {
    const lookupTables = await queue.loadLookupTable();
    const computeUnitPrice = await getComputeUnitPrice();

    for (let i = 0; i < feedDatas.length; i += BATCH_SIZE) {
      try {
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
              // every set of update ixs consists of [ed25519, verified_update]
              instructionIdx: j * 2,
              payer: wallet.publicKey,
            }
          ));

          allIxs.push(...ixs);

          // pause to avoid rate limiting
          await sleep(CROSSBAR_COOLDOWN_MS);
        }

        const tx = await asV0Tx({
          connection,
          ixs: allIxs,
          computeUnitLimitMultiple: 1.05,
          computeUnitPrice,
          lookupTables: [lookupTables],
          signers: [wallet.payer],
        });

        const sig = await connection.sendTransaction(tx);
        console.log(`Signature for batch ${Math.floor(i / BATCH_SIZE) + 1}:`, sig);
      } catch (error) {
        console.log(`Error in batch ${Math.floor(i / BATCH_SIZE) + 1}:`, error);
        throw error;
      }
    }

    console.log(`Processed ${feedDatas.length} feeds in ${Math.floor(feedDatas.length / BATCH_SIZE)} batches`);
  } catch (error) {
    console.error(error);
  }
}

main();