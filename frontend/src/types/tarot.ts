export type TarotCard = {
  id: string;
  name: string;
  arcana: "major" | "minor";
  suit?: "wands" | "cups" | "swords" | "pentacles";
  meaningUp: string;
  meaningReverse: string;
};

export type DrawnCard = TarotCard & {
  position: "过去" | "现在" | "未来";
  reversed: boolean;
};

export type AgentConfigForm = {
  provider: "openai-compatible" | "openai" | "openrouter-compatible" | "deepseek-compatible";
  model: string;
  apiKey: string;
  baseUrl?: string;
  customPrompt?: string;
  customFramework?: string;
  strategy?: {
    tone?: "gentle" | "direct" | "mystic" | "practical";
    depth?: "brief" | "balanced" | "deep";
    proofPolicy?: "inherit" | "encourage" | "suppress";
    temperature?: number;
    maxTokens?: number;
  };
};

export type PublicAgentConfig = {
  provider: AgentConfigForm["provider"];
  model: string;
  baseUrl?: string;
  customPrompt?: string;
  customFramework?: string;
  strategy?: AgentConfigForm["strategy"];
  configured: boolean;
  updatedAt?: number;
};

export type AuthSession = {
  token: string;
  address: string;
  expiresAt: number;
};

export type AuthMe = {
  authenticated: boolean;
  address?: string;
  expiresAt?: number;
  message?: string;
  agentConfig?: PublicAgentConfig;
};

export type ProofStatus = "prepared" | "signed" | "anchored";

export type ProofPrepareResponse = {
  proofId: string;
  readingId?: string;
  textHash: string;
  walletAddress: string;
  timestamp: number;
  message: string;
  status: "prepared";
};

export type ProofConfirmResponse = {
  proofId: string;
  status: "signed";
  textHash: string;
  walletAddress: string;
  timestamp: number;
  signature: string;
};

export type ProofVerifyResponse = {
  proofId: string;
  status: ProofStatus;
  hashMatched: boolean;
  signatureMatched: boolean;
  onchainAnchored?: boolean;
  textHash: string;
  walletAddress: string;
  timestamp: number;
  signature?: string;
  chainId?: number;
  txHash?: string;
  explorerUrl?: string;
};

export type ProofAnchorResponse = {
  proofId: string;
  status: "anchored";
  chainId: number;
  txHash: string;
  explorerUrl?: string;
  anchoredAt: number;
};

export type ProofDetailResponse = {
  proofId: string;
  readingId?: string;
  textHash: string;
  walletAddress: string;
  timestamp: number;
  message: string;
  status: ProofStatus;
  signature?: string;
  chainId?: number;
  txHash?: string;
  explorerUrl?: string;
  anchoredAt?: number;
};

export type ReadingProofState = {
  proofId?: string;
  readingId?: string;
  status?: ProofStatus;
  textHash?: string;
  walletAddress?: string;
  timestamp?: number;
  message?: string;
  signature?: string;
  hashMatched?: boolean;
  signatureMatched?: boolean;
  onchainAnchored?: boolean;
  chainId?: number;
  txHash?: string;
  explorerUrl?: string;
  anchoredAt?: number;
};

export type FlowStage =
  | "INIT"
  | "AUTHENTICATED"
  | "READING_GENERATED"
  | "PROOF_PREPARED"
  | "PROOF_SIGNED"
  | "PROOF_VERIFIED"
  | "PROOF_ANCHORED"
  | "FAILED";

export type AgentChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AgentChatResponse = {
  reply: string;
  readyToDraw: boolean;
  summaryDraft: string;
  suggestedNextPrompt?: string;
};
