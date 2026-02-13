import { ACTIVE_MINT_FILEPATH, withTimer } from '../src/common';
import { writeCSV } from '../src/papaparse';
import { sql } from '../src/postgres';

interface ActiveMint {
  baseCurrencyAddress: string;
  quoteCurrencyAddress: string;
  baseSymbol: string;
  quoteSymbol: string;
}

interface OfferResult {
  publicKey: string;
  apr: string;
  baseCurrencyAddress: string;
  quoteCurrencyAddress: string;
  baseSymbol: string;
  quoteSymbol: string;
  currentExposure: string;
  maxBorrow: string;
  maxExposure: string;
  nodeWalletPublicKey: string;
  programId: string;
  priceVsQuote: string;
  maxLeverage: string;
  maxOpenPerTrade: string;
  availableForOpen: string;
  tags: string;
  createdAt: Date;
  updatedAt: Date;
  lastUpdatedAt: Date;
  ltv: string;
  mintTypeBase: string;
}

async function main() {
  console.log('Querying active mints from database...');

  try {
    // get all active mints where:
    // - position_accounts is not null
    // - status is either 'NEW', 'SUBMITTED', 'EXECUTED' or null
    // - close_timestamp is 0
    // - close_status_recall_timestamp is 0
    // - maxBorrow is not 0
    const results = await sql<OfferResult[]>`
      SELECT "offer"."publicKey" AS "publicKey", "offer"."apr" AS "apr", "offer"."baseCurrencyAddress" AS "baseCurrencyAddress", "offer"."quoteCurrencyAddress" AS "quoteCurrencyAddress", "baseToken"."symbol" AS "baseSymbol", "quoteToken"."symbol" AS "quoteSymbol", "offer"."currentExposure" AS "currentExposure", "offer"."maxBorrow" AS "maxBorrow", "offer"."maxExposure" AS "maxExposure", "offer"."nodeWalletPublicKey" AS "nodeWalletPublicKey", "offer"."programId" AS "programId", "offer"."priceVsQuote" AS "priceVsQuote", "offer"."maxLeverage" AS "maxLeverage", "offer"."maxOpenPerTrade" AS "maxOpenPerTrade", "offer"."availableForOpen" AS "availableForOpen", "offer"."tags" AS "tags", "offer"."createdAt" AS "createdAt", "offer"."updatedAt" AS "updatedAt", "offer"."lastUpdatedAt" AS "lastUpdatedAt", "offer"."ltv" AS "ltv", "offer"."mintTypeBase" AS "mintTypeBase"
      FROM "offers" "offer"
      LEFT JOIN "position_accounts" "pa" ON "pa"."pool" = "offer"."publicKey"
      AND (("pa"."status" IN ('NEW', 'SUBMITTED', 'EXECUTED') OR "pa"."status" IS NULL)
      AND COALESCE("pa"."close_timestamp", '0') = '0'
      AND COALESCE("pa"."close_status_recall_timestamp", '0') = '0')
      LEFT JOIN "token" "baseToken" ON "baseToken"."address" = "offer"."baseCurrencyAddress"
      LEFT JOIN "token" "quoteToken" ON "quoteToken"."address" = "offer"."quoteCurrencyAddress"
      WHERE "offer"."maxBorrow"::numeric <> 0 OR "pa"."address" IS NOT NULL
      ORDER BY "offer"."baseCurrencyAddress" ASC
    `;

    console.log(`Found ${results.length} offers`);

    // Map to ActiveMint format
    const activeMints: ActiveMint[] = results.map(({ baseCurrencyAddress, quoteCurrencyAddress, baseSymbol, quoteSymbol}) => ({
      baseCurrencyAddress,
      quoteCurrencyAddress,
      baseSymbol,
      quoteSymbol,
    }));

    // Remove duplicates based on currency pair
    const uniqueMints = Array.from(
      new Map(
        activeMints.map((mint) => [
          `${mint.baseCurrencyAddress}-${mint.quoteCurrencyAddress}`,
          mint,
        ])
      ).values()
    );

    console.log(`Found ${uniqueMints.length} unique currency pairs`);

    writeCSV(ACTIVE_MINT_FILEPATH, uniqueMints);

    const uniqueBaseAddresses = new Set(uniqueMints.map((mint) => mint.baseCurrencyAddress));

    console.log(`Found ${uniqueBaseAddresses.size} unique base addresses`);
    
    console.log(`Saved to ${ACTIVE_MINT_FILEPATH}`);
  } catch (error) {
    console.error('Error querying active mints:', error);
    throw error;
  } finally {
    await sql.end();
  }
}

withTimer(main);
