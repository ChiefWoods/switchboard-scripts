import { OracleFeed, sleep, type OracleJob } from "@switchboard-xyz/common";
import { ACTIVE_MINT_FILEPATH, crossbar, parseCSV, retryWithBackoff, STORED_FEEDS_FILEPATH } from "../src/common";
import { buildBirdeyePriceSolQuoteJob, buildBirdeyePriceUsdQuoteJob, buildJupiterPriceSolQuoteJob, buildJupiterPriceUsdQuoteJob, buildOkxPriceSolQuoteJob, buildOkxPriceUsdQuoteJob } from "../src/job-builders";
import { NATIVE_MINT } from "@solana/spl-token";
import { existsSync, unlinkSync, writeFileSync, appendFileSync } from "fs";
import Papa from "papaparse";
import { MintData } from "../src/types";

async function main() {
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
        buildJupiterPriceSolQuoteJob(baseCurrencyAddress),
        buildOkxPriceSolQuoteJob(baseCurrencyAddress),
        buildBirdeyePriceSolQuoteJob(baseCurrencyAddress),
      ]
      : [
        buildJupiterPriceUsdQuoteJob(baseCurrencyAddress),
        buildOkxPriceUsdQuoteJob(baseCurrencyAddress),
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

      console.log(`Feed created for ${baseSymbol}/${quoteSymbol}: ${feedId}`);

      // Append entry to CSV
      const csv = Papa.unparse([{
        baseCurrencyAddress,
        quoteCurrencyAddress,
        feedId,
      }], {
        header: false,
      });

      appendFileSync(outputPath, csv + "\n");
    } catch (error) {
      console.error((error as Error).message);
      return;
    }

    feedsCreated++;

    // pause to avoid rate limiting
    await sleep(1000);
  };

  console.log(`Successfully created ${feedsCreated} feeds`);
}

main();