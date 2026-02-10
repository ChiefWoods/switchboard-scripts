import { asV0Tx } from "@switchboard-xyz/on-demand";
import { queue, retryWithBackoff, wallet, connection, STORED_FEEDS_FILEPATH, getComputeUnitPrice, getOkxAccessSign } from "../src/common";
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

  const timestamp = new Date().toISOString();
  const body = JSON.stringify([
    {
      chainIndex: '501',
      tokenContractAddress: feed.baseCurrencyAddress,
    }
  ])

  try {
    const ixs = await retryWithBackoff(async () => await queue.fetchManagedUpdateIxs(
      crossbar,
      [feed.feedId],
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
    console.log("Signature:", sig);
  } catch (error) {
    console.error((error as Error).message);
    return;
  }
}

main();