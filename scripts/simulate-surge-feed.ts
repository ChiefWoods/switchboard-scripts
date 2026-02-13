import { withTimer } from "../src/common";
import { SURGE_FEEDS } from "../src/constants";
import { simulateFeed } from "../src/crossbar";

async function main() {
  const feed = SURGE_FEEDS[0]!;

  console.log(`Simulating ${feed.label} feed...`);

  const response = await simulateFeed(feed.feedId, feed.address);

  console.log("Response:", response);

  console.log("Price:", parseFloat(response.results![0] as string));
}

withTimer(main);