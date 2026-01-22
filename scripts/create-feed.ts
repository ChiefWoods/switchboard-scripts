import { OracleFeed, type OracleJob } from "@switchboard-xyz/common";
import { crossbar, parseCSV } from "../common";
import { buildBirdeyePriceSolQuoteJob, buildBirdeyePriceUsdQuoteJob, buildJupiterPriceSolQuoteJob, buildJupiterPriceUsdQuoteJob } from "../job-builders";
import { NATIVE_MINT } from "@solana/spl-token";

async function main() {
  const csvPath = new URL("../active_mints.csv", import.meta.url).pathname;
  let mints = parseCSV(csvPath);

  for (const mint of mints) {
    const jobs: OracleJob[] = mint.quoteSymbol === NATIVE_MINT.toBase58()
      ? [
        buildJupiterPriceSolQuoteJob(mint.baseCurrencyAddress),
        buildBirdeyePriceSolQuoteJob(mint.baseCurrencyAddress)
      ]
      : [
        buildJupiterPriceUsdQuoteJob(mint.baseCurrencyAddress),
        buildBirdeyePriceUsdQuoteJob(mint.baseCurrencyAddress)
      ]

    const baseSymbol = mint.baseSymbol;
    const quoteSymbol = mint.quoteSymbol;

    const oracleFeed = OracleFeed.fromObject({
      name: `${baseSymbol}/${quoteSymbol} Price Feed`,
      jobs,
      minOracleSamples: 1,
      minJobResponses: 1,
      maxJobRangePct: 1,
    });

    const { feedId } = await crossbar.storeOracleFeed(oracleFeed);

    console.log(`Feed created for ${baseSymbol}/${quoteSymbol}: ${feedId}`);
  };

  console.log(`Successfully created ${mints.length} feeds`);
}

main();