import { formatEther } from "viem";

export function shortenAddress(address?: `0x${string}` | null) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatTimestamp(timestamp?: bigint) {
  if (!timestamp) return "";
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleString();
}

export function formatEth(value?: bigint) {
  if (value === undefined) return "0";
  return `${Number(formatEther(value)).toLocaleString()} ETH`;
}

