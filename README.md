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

## Steps

Set up your `.env` file:

```sh
cp .env.example .env
```

To query all active mints from your database:

```sh
bun run query-active-mints
```

To batch create feeds:

```sh
bun run create-feed
```

The feed ids of all the created feeds will be stored in `stored_feeds.csv`.

To batch initialize oracle accounts:

```sh
bun run batch-update-feeds
```