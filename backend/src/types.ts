export type ReadingCard = {
  name: string;
  position: "过去" | "现在" | "未来";
  reversed: boolean;
  meaningUp: string;
  meaningReverse: string;
};

export type AgentTemplateCard = Pick<ReadingCard, "name" | "position" | "reversed">;

export type AgentConfig = {
  provider: "openai-compatible";
  model: string;
  apiKey: string;
  baseUrl?: string;
  customPrompt?: string;
};

export type PublicAgentConfig = {
  provider: AgentConfig["provider"];
  model: string;
  baseUrl?: string;
  customPrompt?: string;
  configured: boolean;
  updatedAt?: number;
};

export type ProofStatus = "prepared" | "signed" | "anchored";

export type ProofRecord = {
  proofId: string;
  readingId?: string;
  textHash: string;
  walletAddress: string;
  timestamp: number;
  message: string;
  signature?: string;
  status: ProofStatus;
  createdAt: number;
  chainId?: number;
  txHash?: string;
  explorerUrl?: string;
  anchoredAt?: number;
};

export type TokenConfig = {
  symbol: string;
  address: string;
  decimals: number;
  price: string;
  chainId: number;
};
