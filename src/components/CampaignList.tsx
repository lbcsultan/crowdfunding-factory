"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useReadContract } from "wagmi";

import factoryAbi from "@/lib/crowdfundingFactoryAbi.json";
import { factoryAddress } from "@/lib/constants";
import { formatTimestamp, shortenAddress } from "@/lib/utils";
import { FactoryCampaign } from "@/lib/types";

type Props = {
  refreshKey?: number;
};

export function CampaignList({ refreshKey }: Props) {
  const { data, isPending, refetch } = useReadContract({
    address: factoryAddress,
    abi: factoryAbi,
    functionName: "getAllCampaigns",
    query: {
      staleTime: 0, // 항상 최신 데이터를 가져오도록 설정
      refetchInterval: 10_000, // 10초마다 자동 갱신
    },
  });

  const campaigns = useMemo(() => {
    const list = (data ?? []) as FactoryCampaign[];
    return [...list].sort(
      (a, b) => Number(b.creationTime - a.creationTime)
    );
  }, [data]);

  useEffect(() => {
    if (refreshKey) {
      // 캐시를 무시하고 강제로 새로고침
      refetch({ cancelRefetch: true });
    }
  }, [refreshKey, refetch]);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">
            전체 캠페인
          </h2>
          <p className="text-sm text-zinc-500">
            Sepolia에 배포된 모든 캠페인 목록입니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch({ cancelRefetch: true })}
          className="rounded-md border border-zinc-300 px-3 py-1 text-sm text-zinc-700 hover:bg-zinc-100"
          disabled={isPending}
        >
          {isPending ? "불러오는 중..." : "새로고침"}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {campaigns.length === 0 && (
          <p className="text-sm text-zinc-500">아직 생성된 캠페인이 없습니다.</p>
        )}

        {campaigns.map((campaign, index) => {
          const cardBackgrounds = [
            "bg-white",
            "bg-zinc-50",
            "bg-zinc-100/70",
          ] as const;
          const bgClass = cardBackgrounds[index % cardBackgrounds.length];

          return (
          <article
            key={`${campaign.campaignAddress}-${campaign.creationTime.toString()}`}
              className={`w-full max-w-md rounded-xl border border-zinc-100 p-4 transition sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.75rem)] ${bgClass}`}
            >
            <div className="flex flex-col gap-2">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900">
                  {campaign.name}
                </h3>
                <p className="text-sm text-zinc-500">
                  오너 {shortenAddress(campaign.owner)} ·{" "}
                  {formatTimestamp(campaign.creationTime)}
                </p>
              </div>
              <Link
                href={`/campaign/${campaign.campaignAddress}`}
                className="inline-flex w-max items-center justify-center rounded-md bg-zinc-900 px-3 py-1 text-sm font-medium text-white hover:bg-zinc-800"
              >
                상세보기
              </Link>
            </div>
            <p className="mt-2 text-xs text-zinc-500 break-all">
              주소 {campaign.campaignAddress}
            </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

