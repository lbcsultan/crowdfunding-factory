"use client";

import { useMemo } from "react";
import { sepolia } from "wagmi/chains";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useSwitchChain,
} from "wagmi";

import { shortenAddress } from "@/lib/utils";

export function ConnectWalletButton() {
  const { address, chainId, status } = useAccount();
  const { connectors, connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const injected = useMemo(
    () => connectors.find((connector) => connector.id === "injected"),
    [connectors]
  );

  if (!injected) {
    return (
      <button
        type="button"
        className="rounded-md bg-red-100 px-4 py-2 text-sm font-medium text-red-700"
      >
        지갑 커넥터가 없습니다
      </button>
    );
  }

  const wrongNetwork = Boolean(address && chainId !== sepolia.id);

  if (status === "connected") {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 px-3 py-2 text-sm">
        <span className="font-medium text-zinc-700">
          {shortenAddress(address)}
        </span>
        {wrongNetwork ? (
          <button
            type="button"
            onClick={() => switchChain({ chainId: sepolia.id })}
            className="rounded-md bg-amber-500 px-3 py-1 text-white transition hover:bg-amber-600"
            disabled={isSwitching}
          >
            {isSwitching ? "전환 중..." : "Sepolia로 전환"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => disconnect()}
            className="rounded-md bg-zinc-900 px-3 py-1 text-white transition hover:bg-zinc-800"
          >
            연결 해제
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => connect({ connector: injected })}
      className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
      disabled={isPending}
    >
      {isPending ? "지갑 연결 중..." : "지갑 연결"}
    </button>
  );
}

