# switchboard-scripts

Scripts for batch creating Switchboard Oracle Feeds using Crossbar.

# What It Does

- queries from a Postgres database and exports a CSV file of token pairs
- uploads oracle feeds to IPFS through Crossbar
- simulate oracle feeds without sending transactions
- initializes or updates Switchboard OracleQuote account, in single or batch mode

## Setup

To install dependencies:

```bash
bun install
```

Set up your `.env` file:

```sh
cp .env.example .env
```

## Scripts

To query all active mints from your database:

```sh
bun run query-active-mints
```

To batch create feeds:

```sh
bun run batch-create-feeds
```

To simulate and test a feed before initializing it:

```sh
bun run simulate-feed
```

The feed ids of all the created feeds will be stored in `stored_feeds.csv`.

To batch initialize or update oracle accounts:

```sh
bun run batch-update-feeds
```

## Cost Breakdown

Below is an example of how much SOL it would take to batch initialize oracle accounts. Note: the example is based on devnet, so adjust your expected average transaction fee accordingly for a closer estimation.

```text
Cost breakdown:

Initialize 1 oracle quote account = 0.00829632 SOL
Updating 1 oracle quote account = fee for that transaction

Example using 1000 price feeds:

Initializing 1000 oracle quote accounts = 0.00829632 SOL * 1000 = 8.29632 SOL
Max sets of update instructions per transaction = 3
Average transaction fee (base + priority fee) = 0.00002 SOL
Minimum number of transactions required = ceil(1000 / 3) = 334
Total cost = 8.29632 SOL + (334 * 0.00002 SOL) = 8.303 SOL
```