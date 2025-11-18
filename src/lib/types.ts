export type FactoryCampaign = {
  campaignAddress: `0x${string}`;
  owner: `0x${string}`;
  name: string;
  creationTime: bigint;
};

export type Tier = {
  name: string;
  amount: bigint;
  backers: bigint;
};

