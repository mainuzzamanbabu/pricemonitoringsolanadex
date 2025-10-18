import { Connection, Commitment } from "@solana/web3.js";
import { FREE_RPC_PRIMARY, FREE_RPC_FALLBACKS } from "./config";

export function createConnection(commitment: Commitment = "processed") {
  const urls = [FREE_RPC_PRIMARY, ...FREE_RPC_FALLBACKS];
  const current = urls[0];
  return new Connection(current.http, { commitment, wsEndpoint: current.ws });
}
