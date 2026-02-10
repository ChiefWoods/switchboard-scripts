import { crossbar, getOkxAccessSign, isMainnet, STORED_FEEDS_FILEPATH } from "../src/common";
import { parseCSV } from "../src/papaparse";
import { FeedData } from "../src/types";

async function main() {
  console.log("Simulating one feed...");

  const feedDatas = parseCSV<FeedData>(STORED_FEEDS_FILEPATH);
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

  const response = await crossbar.simulateFeed(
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

  console.log("Response:", response);
}

main();