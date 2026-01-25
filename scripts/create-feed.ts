import { OracleFeed, type OracleJob } from "@switchboard-xyz/common";
import { crossbar, parseCSV, retryWithBackoff } from "../src/common";
import { buildBirdeyePriceSolQuoteJob, buildBirdeyePriceUsdQuoteJob, buildJupiterPriceSolQuoteJob, buildJupiterPriceUsdQuoteJob, buildOkxPriceSolQuoteJob, buildOkxPriceUsdQuoteJob } from "../src/job-builders";
import { NATIVE_MINT } from "@solana/spl-token";
import { existsSync, unlinkSync, writeFileSync, appendFileSync } from "fs";
import Papa from "papaparse";
import { MintData } from "../src/types";

async function main() {
  const csvPath = new URL("../active_mints.csv", import.meta.url).pathname;
  const outputPath = new URL("../stored_feeds.csv", import.meta.url).pathname;

  // Clean up existing output file if it exists
  if (existsSync(outputPath)) {
    unlinkSync(outputPath);
  }

  // Write CSV header
  writeFileSync(outputPath, "baseCurrencyAddress,quoteCurrencyAddress,feedId\n");

  let mints = parseCSV<MintData>(csvPath);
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
    const { feedId } = await retryWithBackoff(() => crossbar.storeOracleFeed(oracleFeed));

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
    feedsCreated++;
  };

  console.log(`Successfully created ${feedsCreated} feeds`);
}

main();