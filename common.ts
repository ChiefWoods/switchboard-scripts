import { CrossbarClient } from "@switchboard-xyz/common";
import { readFileSync } from "fs";
import Papa from "papaparse";
import type { MintData } from "./types";

export const crossbar = new CrossbarClient(process.env.CROSSBAR_URL!);

export function parseFeedId(feedId: string) {
  return feedId.startsWith("0x") ? feedId.slice(2) : feedId;
}

export function parseCSV(filePath: string): MintData[] {
  const content = readFileSync(filePath, "utf-8");

  const result = Papa.parse<MintData>(content, {
    header: true,
    skipEmptyLines: true,
  });

  return result.data;
}