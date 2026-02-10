import { sleep } from "bun";
import { connection, getComputeUnitPrice, getOkxAccessSign, queue, retryWithBackoff, STORED_FEEDS_FILEPATH, wallet } from "../src/common";
import { crossbar, CROSSBAR_COOLDOWN_MS } from "../src/crossbar";
import { FeedData } from "../src/types";
import { asV0Tx } from "@switchboard-xyz/on-demand";
import { parseCSV } from "../src/papaparse";

// max 3 sets of [ed25519, verified_update]
const BATCH_SIZE = 3;
// optionally start from a specific feed index, useful for resuming a failed batch update
const START_FROM_FEED_INDEX = 0;

async function main() {
  console.log("Batch updating feeds...");

  const feedDatas = parseCSV<FeedData>(STORED_FEEDS_FILEPATH).slice(START_FROM_FEED_INDEX);
  console.log(`Found ${feedDatas.length} feeds to update`);

  let processedFeeds = 0;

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

          try {
            const ixs = await retryWithBackoff(
              async () => await queue.fetchManagedUpdateIxs(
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
              ),
            );

            allIxs.push(...ixs);
          } catch (error) {
            throw new Error(`Failed to fetch update instructions for feed ${i + j + 1} (${feedData.feedId}) after retries: ${error}`);
          }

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

        const sig = await connection.sendTransaction(tx, { maxRetries: 3, skipPreflight: true });
        console.log(`Signature for batch ${Math.floor(i / BATCH_SIZE) + 1}:`, sig);

        processedFeeds += batch.length;
      } catch (error) {
        throw new Error(`Failed to process batch ${Math.floor(i / BATCH_SIZE) + 1} after retries: ${error}`);
      }
    }
    
    console.log(`Successfully processed all ${processedFeeds} feeds in ${Math.ceil(feedDatas.length / BATCH_SIZE)} batches`);
  } catch (error) {
    console.log(`Processed ${processedFeeds} out of ${feedDatas.length} feeds before error`);
    console.error(error);
  }
}

main();