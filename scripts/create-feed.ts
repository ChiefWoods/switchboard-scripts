import { OracleFeed, sleep, type OracleJob } from "@switchboard-xyz/common";
import { buildBirdeyePriceSolQuoteJob, buildBirdeyePriceUsdQuoteJob } from "../src/job-builders";
import { ACTIVE_MINT_FILEPATH, retryWithBackoff, STORED_FEEDS_FILEPATH } from "../src/common";
import { crossbar, CROSSBAR_COOLDOWN_MS, simulateFeed } from "../src/crossbar";
import { NATIVE_MINT } from "@solana/spl-token";
import { existsSync, unlinkSync, writeFileSync } from "fs";
import { parseCSV, appendCSV } from "../src/papaparse";
import { MintData } from "../src/types";

async function main() {
  const startTime = performance.now();
  console.log("Batch creating feeds...");

  const inputPath = ACTIVE_MINT_FILEPATH;
  const outputPath = STORED_FEEDS_FILEPATH;

  // Clean up existing output file if it exists
  if (existsSync(outputPath)) {
    unlinkSync(outputPath);
  }

  // Write CSV header
  writeFileSync(outputPath, "baseCurrencyAddress,quoteCurrencyAddress,feedId\n");

  const mints = parseCSV<MintData>(inputPath);
  let feedsCreated = 0;

  for (const { baseCurrencyAddress, baseSymbol, quoteCurrencyAddress, quoteSymbol } of mints) {
    // skip if baseCurrentAddress and quoteCurrencyAddress are the same
    if (baseCurrencyAddress === quoteCurrencyAddress) {
      continue;
    }

    const jobs: OracleJob[] = quoteSymbol === NATIVE_MINT.toBase58()
      ? [
        // buildJupiterPriceSolQuoteJob(baseCurrencyAddress),
        // buildOkxPriceSolQuoteJob(baseCurrencyAddress),
        buildBirdeyePriceSolQuoteJob(baseCurrencyAddress),
      ]
      : [
        // buildJupiterPriceUsdQuoteJob(baseCurrencyAddress),
        // buildOkxPriceUsdQuoteJob(baseCurrencyAddress),
        buildBirdeyePriceUsdQuoteJob(baseCurrencyAddress),
      ]

    const oracleFeed = OracleFeed.fromObject({
      name: `${baseSymbol}/${quoteSymbol} Price Feed`,
      jobs,
      minOracleSamples: 1,
      minJobResponses: 1,
      maxJobRangePct: 1,
    });

    // cannot use Promise.all, would throw '429 too many requests' in Crossbar
    try {
      const { feedId } = await retryWithBackoff(async () => await crossbar.storeOracleFeed(oracleFeed));

      // pause to avoid rate limiting
      await sleep(CROSSBAR_COOLDOWN_MS);

      // simulate feed to check if a valid price is returned
      // skip if simulation returns none
      // append to output file if simulation returns at least one valid price
      const simulation = await retryWithBackoff(async () => await simulateFeed(feedId, baseCurrencyAddress));

      if (!simulation.results || simulation.results.length === 0) {
        console.warn(`Skipping ${baseSymbol}/${quoteSymbol}: simulation returned no results`);
        continue;
      }

      console.log(`Feed ${feedsCreated + 1} created for ${baseSymbol}/${quoteSymbol}: ${feedId}`);

      appendCSV(outputPath, [{
        baseCurrencyAddress,
        quoteCurrencyAddress,
        feedId,
      }]);
    } catch (error) {
      console.error((error as Error).message);
      return;
    }

    feedsCreated++;

    // pause to avoid rate limiting
    await sleep(CROSSBAR_COOLDOWN_MS);
  };

  const totalSeconds = Math.floor((performance.now() - startTime) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  console.log(`Successfully created ${feedsCreated} feeds`);
  console.log(`Total time: ${minutes}m ${seconds}s`);
}

main();