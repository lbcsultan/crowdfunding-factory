"use client";

import { useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useState } from "react";
import { parseEther } from "viem";
import { useAccount, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

import factoryAbi from "@/lib/crowdfundingFactoryAbi.json";
import { factoryAddress } from "@/lib/constants";

type Props = {
  onCreated?: () => void;
};

export function CreateCampaignForm({ onCreated }: Props) {
  const { status } = useAccount();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    description: "",
    goal: "",
    duration: "",
  });

  const {
    writeContractAsync,
    data: txHash,
    isPending,
    error: writeError,
  } = useWriteContract();

  const {
    isFetching: isConfirming,
    isSuccess,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const disabled = status !== "connected" || isPending || isConfirming;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const goal = form.goal.trim();
    const duration = Number(form.duration);
    if (!goal || Number(goal) <= 0 || !duration || duration <= 0) return;

    await writeContractAsync({
      address: factoryAddress,
      abi: factoryAbi,
      functionName: "createCampaign",
      args: [
        form.name.trim(),
        form.description.trim(),
        parseEther(goal),
        BigInt(duration),
      ],
    });

    setForm({
      name: "",
      description: "",
      goal: "",
      duration: "",
    });
  }

  // 트랜잭션이 성공적으로 완료된 후에만 목록 갱신
  useEffect(() => {
    if (isSuccess) {
      // React Query 캐시를 무효화하여 즉시 갱신
      queryClient.invalidateQueries({
        queryKey: [
          "readContract",
          {
            address: factoryAddress,
            functionName: "getAllCampaigns",
          },
        ],
      });
      onCreated?.();
    }
  }, [isSuccess, queryClient, onCreated]);

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-xl font-semibold text-zinc-900">캠페인 생성</h2>
        <p className="text-sm text-zinc-500">
          이름, 설명, 목표 금액(ETH)과 기간(일)을 입력하세요.
        </p>
      </div>

      <label className="block text-sm font-medium text-zinc-700">
        캠페인 이름
        <input
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          required
        />
      </label>

      <label className="block text-sm font-medium text-zinc-700">
        설명
        <textarea
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          rows={3}
          required
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-zinc-700">
          목표 금액 (ETH)
          <input
            type="number"
            min="0"
            step="0.01"
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
            value={form.goal}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, goal: e.target.value }))
            }
            required
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          기간 (일)
          <input
            type="number"
            min="1"
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
            value={form.duration}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, duration: e.target.value }))
            }
            required
          />
        </label>
      </div>

      <button
        type="submit"
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
        disabled={disabled}
      >
        {isPending || isConfirming ? "트랜잭션 진행 중..." : "캠페인 생성"}
      </button>

      {isSuccess && (
        <p className="text-sm text-emerald-600">캠페인이 생성되었습니다.</p>
      )}
      {(writeError || receiptError) && (
        <p className="text-sm text-red-600">
          {(writeError || receiptError)?.message ?? "트랜잭션 실패"}
        </p>
      )}
      {status !== "connected" && (
        <p className="text-sm text-zinc-500">지갑을 먼저 연결하세요.</p>
      )}
    </form>
  );
}

