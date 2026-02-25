import { asV0Tx } from "@switchboard-xyz/on-demand";
import { queue, retryWithBackoff, wallet, connection, STORED_FEEDS_FILEPATH, getComputeUnitPrice, getVariableOverrides, withTimer } from "../src/common";
import { crossbar } from "../src/crossbar";
import { parseCSV } from "../src/papaparse";
import { FeedData } from "../src/types";

async function main() {
  console.log("Updating one feed...");

  const feedDatas = parseCSV<FeedData>(STORED_FEEDS_FILEPATH);
  const computeUnitPrice = await getComputeUnitPrice();
  const feed = feedDatas[0]!;

  console.log("Base mint:", feed.baseCurrencyAddress);
  console.log("Feed ID:", feed.feedId);

  try {
    const ixs = await retryWithBackoff(async () => await queue.fetchManagedUpdateIxs(
      crossbar,
      [feed.feedId],
      {
        numSignatures: 1,
        variableOverrides: getVariableOverrides(feed.baseCurrencyAddress),
        instructionIdx: 0,
        payer: wallet.publicKey,
      }
    ));

    const lookupTables = await queue.loadLookupTable();

    const tx = await asV0Tx({
      connection,
      ixs,
      computeUnitLimitMultiple: 1.05,
      computeUnitPrice,
      lookupTables: [lookupTables],
      signers: [wallet.payer],
    });

    const sig = await connection.sendTransaction(tx);
    await connection.confirmTransaction(sig, 'confirmed');
    console.log("Signature:", sig);
  } catch (error) {
    console.error((error as Error).message);
    return;
  }
}

withTimer(main);