# switchboard-scripts

Scripts for batch creating Switchboard Oracle Feeds using Crossbar.

## Setup

To install dependencies:

```bash
bun install
```

## Steps

Set your `.env` file:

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