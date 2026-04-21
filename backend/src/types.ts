export type ReadingCard = {
  name: string;
  position: "过去" | "现在" | "未来";
  reversed: boolean;
  meaningUp: string;
  meaningReverse: string;
};

export type AgentTemplateCard = Pick<ReadingCard, "name" | "position" | "reversed">;

export type AgentProvider =
  | "openai-compatible"
  | "openai"
  | "openrouter-compatible"
  | "deepseek-compatible";

export type AgentStrategy = {
  tone?: "gentle" | "direct" | "mystic" | "practical";
  depth?: "brief" | "balanced" | "deep";
  proofPolicy?: "inherit" | "encourage" | "suppress";
  temperature?: number;
  maxTokens?: number;
};

export type AgentConfig = {
  provider: AgentProvider;
  model: string;
  apiKey: string;
  baseUrl?: string;
  customPrompt?: string;
  customFramework?: string;
  strategy?: AgentStrategy;
};

export type AgentChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type PublicAgentConfig = {
  provider: AgentProvider;
  model: string;
  baseUrl?: string;
  customPrompt?: string;
  customFramework?: string;
  strategy?: AgentStrategy;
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
