import { CrossbarClient } from "@switchboard-xyz/common";

export const crossbar = new CrossbarClient(process.env.CROSSBAR_URL!);

export function parseFeedId(feedId: string) {
  return feedId.startsWith("0x") ? feedId.slice(2) : feedId;
}