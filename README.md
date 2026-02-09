# switchboard-scripts

Scripts for batch creating Switchboard Oracle Feeds using Crossbar.

## Setup

To install dependencies:

```bash
bun install
```

## Steps

Prepare a `active_mints.csv` file and fill it with the base and quote mints and their symbols. (eg: for a SKR/SOL pair, base mint is SKR and quote mint is SOL)

```sh
cp active_mints.example.csv active_mints.csv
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