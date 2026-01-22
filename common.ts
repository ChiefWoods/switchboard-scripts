import { CrossbarClient } from "@switchboard-xyz/common";
import { readFileSync } from "fs";
import Papa from "papaparse";
import type { MintData } from "./types";
import { ON_DEMAND_MAINNET_PID, Queue } from "@switchboard-xyz/on-demand";
import { AnchorProvider, Program, Wallet } from "@coral-xyz/anchor";
import { Connection, Keypair } from "@solana/web3.js";

const connection = new Connection(process.env.SOLANA_RPC_URL!);
export const wallet = new Wallet(Keypair.fromSecretKey(new Uint8Array(JSON.parse(process.env.KEYPAIR_SECRET_KEY!))));
const provider = new AnchorProvider(connection, wallet);
const program = await Program.at(ON_DEMAND_MAINNET_PID, provider);
export const crossbar = new CrossbarClient(process.env.CROSSBAR_URL!);
// @ts-ignore
export const queue = new Queue(program, Queue.DEFAULT_MAINNET_KEY);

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

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 5,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: any;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

