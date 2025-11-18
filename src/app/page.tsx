'use client'

import { useCallback, useState } from 'react'

import { CampaignList } from '@/components/CampaignList'
import { ConnectWalletButton } from '@/components/ConnectWalletButton'
import { CreateCampaignForm } from '@/components/CreateCampaignForm'

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0)
  const handleCreated = useCallback(() => {
    setRefreshKey((prev) => prev + 1)
  }, [])

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
              Sepolia Crowdfunding
            </p>
            <h1 className="text-3xl font-bold text-zinc-900">
              Web3 크라우드펀딩 대시보드
            </h1>
            <p className="text-sm text-zinc-500">
              팩토리 컨트랙트로 캠페인을 생성하고, 다른 캠페인을 후원해보세요.
            </p>
          </div>
          <ConnectWalletButton />
        </header>

        <CreateCampaignForm onCreated={handleCreated} />

        <CampaignList refreshKey={refreshKey} />
      </div>
    </div>
  )
}
