import { STORED_FEEDS_FILEPATH, withTimer } from "../src/common";
import { simulateFeed } from "../src/crossbar";
import { parseCSV } from "../src/papaparse";
import { FeedData } from "../src/types";

async function main() {
  console.log("Simulating one feed...");

  const feedDatas = parseCSV<FeedData>(STORED_FEEDS_FILEPATH);
  const feed = feedDatas[0]!;

  console.log("Base mint:", feed.baseCurrencyAddress);
  console.log("Feed ID:", feed.feedId);

  const response = await simulateFeed(feed.feedId, feed.baseCurrencyAddress);

  console.log("Response:", response);

  const price = parseFloat(response.results![0] as string);

  console.log("Price:", price);
}

withTimer(main);