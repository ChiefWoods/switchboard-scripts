# switchboard-scripts

Scripts for batch creating Switchboard Oracle Feeds using Crossbar.

# What It Does

- queries from a Postgres database and exports a CSV file of token pairs from active Lavarage offers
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

[Here](cost.txt) is an example of how much SOL it would take to batch initialize oracle accounts. Note: the example is based on devnet, so adjust your expected average transaction fee accordingly for a closer estimation.