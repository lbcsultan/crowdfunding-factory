"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatEther, isAddress, parseEther } from "viem";
import {
  useAccount,
  useReadContracts,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import crowdfundingAbi from "@/lib/crowdfundingAbi.json";
import { Tier } from "@/lib/types";
import { formatEth, formatTimestamp, shortenAddress } from "@/lib/utils";

const stateLabel: Record<number, string> = {
  0: "진행중",
  1: "성공",
  2: "실패",
};

export default function CampaignPage() {
  const params = useParams<{ address: `0x${string}` }>();
  const campaignAddress = params?.address;
  const validAddress = isAddress(campaignAddress ?? "");

  const { address: walletAddress, status: accountStatus } = useAccount();
  const isConnected = accountStatus === "connected";

  const {
    data,
    isPending,
    refetch,
    error: readError,
  } = useReadContracts({
    contracts: [
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "name",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "description",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "goal",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "deadline",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "owner",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "getCampaignStatus",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "getContractBalance",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "paused",
      },
      {
        address: campaignAddress,
        abi: crowdfundingAbi,
        functionName: "getTiers",
      },
    ],
    query: {
      enabled: Boolean(campaignAddress && validAddress),
      refetchInterval: 30_000,
    },
  });

  const [tierForm, setTierForm] = useState({ name: "", amount: "" });
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContractAsync, error: writeError } = useWriteContract();
  const {
    isFetching: isWaitingReceipt,
    isSuccess: txSuccess,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  useEffect(() => {
    if (txSuccess) {
      refetch();
    }
  }, [txSuccess, refetch]);

  const parsed = useMemo(() => {
    if (!data) return null;
    return {
      name: data[0]?.result as string,
      description: data[1]?.result as string,
      goal: data[2]?.result as bigint,
      deadline: data[3]?.result as bigint,
      owner: data[4]?.result as `0x${string}`,
      state: Number(data[5]?.result ?? 0),
      balance: data[6]?.result as bigint,
      paused: Boolean(data[7]?.result),
      tiers: (data[8]?.result as Tier[]) ?? [],
    };
  }, [data]);

  const isOwner =
    walletAddress &&
    parsed?.owner &&
    walletAddress.toLowerCase() === parsed.owner.toLowerCase();

  async function handleFund(tierIndex: number, amount: bigint) {
    if (!isConnected || !campaignAddress) return;
    const hash = await writeContractAsync({
      address: campaignAddress,
      abi: crowdfundingAbi,
      functionName: "fund",
      args: [BigInt(tierIndex)],
      value: amount,
    });
    setTxHash(hash);
  }

  async function handleWithdraw() {
    if (!campaignAddress) return;
    const hash = await writeContractAsync({
      address: campaignAddress,
      abi: crowdfundingAbi,
      functionName: "withdraw",
    });
    setTxHash(hash);
  }

  async function handleRefund() {
    if (!campaignAddress) return;
    const hash = await writeContractAsync({
      address: campaignAddress,
      abi: crowdfundingAbi,
      functionName: "refund",
    });
    setTxHash(hash);
  }

  async function handleAddTier(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!campaignAddress || !tierForm.name || !tierForm.amount) return;
    const hash = await writeContractAsync({
      address: campaignAddress,
      abi: crowdfundingAbi,
      functionName: "addTier",
      args: [tierForm.name.trim(), parseEther(tierForm.amount)],
    });
    setTxHash(hash);
    setTierForm({ name: "", amount: "" });
  }

  const loading = isPending || !parsed;
  const txBusy = Boolean(txHash && isWaitingReceipt);
  const errorMessage =
    writeError?.message || receiptError?.message || readError?.message;

  if (!validAddress) {
    return (
      <div className="min-h-screen bg-zinc-50">
        <div className="mx-auto max-w-3xl px-4 py-10">
          <p className="text-red-600">잘못된 캠페인 주소입니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-8">
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← 목록으로
        </Link>

        {loading ? (
          <p className="text-zinc-500">캠페인 정보를 불러오는 중...</p>
        ) : (
          parsed && (
            <>
              <header className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">
                  Campaign
                </p>
                <h1 className="mt-2 text-3xl font-bold text-zinc-900">
                  {parsed.name}
                </h1>
                <p className="mt-4 text-zinc-600">{parsed.description}</p>
                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <Stat label="상태" value={stateLabel[parsed.state] ?? "알수없음"} />
                  <Stat
                    label="목표 금액"
                    value={`${Number(formatEther(parsed.goal)).toLocaleString()} ETH`}
                  />
                  <Stat
                    label="마감 시각"
                    value={formatTimestamp(parsed.deadline)}
                  />
                  <Stat label="잔액" value={formatEth(parsed.balance)} />
                  <Stat
                    label="오너"
                    value={shortenAddress(parsed.owner)}
                  />
                  <Stat
                    label="상태"
                    value={parsed.paused ? "일시중지" : "활성"}
                  />
                </div>
              </header>

              <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-semibold text-zinc-900">
                  리워드 티어
                </h2>
                {parsed.tiers.length === 0 && (
                  <p className="mt-4 text-sm text-zinc-500">
                    아직 등록된 티어가 없습니다.
                  </p>
                )}
                <div className="mt-4 flex flex-wrap justify-center gap-4">
                  {parsed.tiers.map((tier, index) => {
                    const tierBackgrounds = [
                      "bg-white",
                      "bg-zinc-50",
                      "bg-emerald-50/60",
                    ] as const;
                    const bgClass =
                      tierBackgrounds[index % tierBackgrounds.length];

                    return (
                      <div
                        key={`${tier.name}-${index}`}
                        className={`w-full max-w-md rounded-xl border border-zinc-100 p-4 sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.75rem)] ${bgClass}`}
                      >
                        <div className="space-y-2">
                          <div>
                            <p className="text-lg font-semibold text-zinc-900">
                              {tier.name}
                            </p>
                            <p className="text-sm text-zinc-500">
                              금액 {formatEth(tier.amount)} ·{" "}
                              {tier.backers.toString()}명 참여
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleFund(index, tier.amount)}
                            className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
                            disabled={txBusy || !isConnected}
                          >
                            {txBusy ? "트랜잭션 진행 중..." : "이 티어로 후원"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-zinc-900">
                    기부자 액션
                  </h3>
                  <p className="text-sm text-zinc-500">
                    캠페인이 실패했다면 환불, 성공했다면 오너가 인출할 수 있습니다.
                  </p>
                  <div className="mt-4 space-y-3">
                    <button
                      type="button"
                      onClick={handleRefund}
                      className="w-full rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:bg-zinc-100"
                      disabled={txBusy || !isConnected}
                    >
                      환불 요청
                    </button>
                  </div>
                </div>

                {isOwner && (
                  <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-zinc-900">
                      오너 액션
                    </h3>
                    <div className="mt-4 space-y-3">
                      <button
                        type="button"
                        onClick={handleWithdraw}
                        className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-emerald-300"
                        disabled={txBusy}
                      >
                        수익 인출
                      </button>
                    </div>

                    <form onSubmit={handleAddTier} className="mt-6 space-y-3">
                      <p className="text-sm font-medium text-zinc-800">
                        티어 추가
                      </p>
                      <input
                        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                        placeholder="티어 이름"
                        value={tierForm.name}
                        onChange={(e) =>
                          setTierForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        required
                      />
                      <input
                        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                        placeholder="금액 (ETH)"
                        type="number"
                        min="0"
                        step="0.01"
                        value={tierForm.amount}
                        onChange={(e) =>
                          setTierForm((prev) => ({
                            ...prev,
                            amount: e.target.value,
                          }))
                        }
                        required
                      />
                      <button
                        type="submit"
                        className="w-full rounded-md border border-zinc-900 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-900 hover:text-white disabled:cursor-not-allowed disabled:bg-zinc-200"
                        disabled={txBusy}
                      >
                        티어 추가
                      </button>
                    </form>
                  </div>
                )}
              </section>

              {errorMessage && (
                <p className="text-sm text-red-600">{errorMessage}</p>
              )}
            </>
          )
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-100 px-4 py-3">
      <p className="text-xs uppercase tracking-widest text-zinc-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-zinc-900">{value}</p>
    </div>
  );
}

