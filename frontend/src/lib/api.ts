import type {
  AgentConfigForm,
  AuthMe,
  AuthSession,
  DrawnCard,
  PaymentVerificationResult,
  ProofAnchorResponse,
  ProofConfirmResponse,
  ProofPrepareResponse,
  ProofVerifyResponse,
  PublicAgentConfig,
  TokenConfig
} from "../types/tarot";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";

function buildAuthHeaders(token?: string): Record<string, string> {
  if (!token) {
    return {};
  }

  return {
    Authorization: `Bearer ${token}`
  };
}

export async function fetchTokens(): Promise<TokenConfig[]> {
  const response = await fetch(`${API_BASE_URL}/tokens`);
  if (!response.ok) {
    throw new Error("获取代币配置失败");
  }
  return response.json();
}

export async function createAuthChallenge(address: string): Promise<{ message: string; expiresAt: number }> {
  const response = await fetch(`${API_BASE_URL}/auth/challenge`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ address })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "发起登录挑战失败");
  }

  return payload as { message: string; expiresAt: number };
}

export async function verifyAuth(address: string, signature: string): Promise<AuthSession> {
  const response = await fetch(`${API_BASE_URL}/auth/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ address, signature })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "登录验证失败");
  }

  return payload as AuthSession;
}

export async function fetchCurrentUser(token: string): Promise<AuthMe> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: buildAuthHeaders(token)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "获取登录状态失败");
  }

  return payload as AuthMe;
}

export async function logout(token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: buildAuthHeaders(token)
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message ?? "退出登录失败");
  }
}

export async function fetchAgentConfig(token: string): Promise<PublicAgentConfig> {
  const response = await fetch(`${API_BASE_URL}/agent/config`, {
    headers: buildAuthHeaders(token)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "获取 Agent 配置失败");
  }

  return payload as PublicAgentConfig;
}

export async function saveAgentConfig(token: string, config: AgentConfigForm): Promise<PublicAgentConfig> {
  const response = await fetch(`${API_BASE_URL}/agent/config`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(token)
    },
    body: JSON.stringify(config)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "保存 Agent 配置失败");
  }

  return payload as PublicAgentConfig;
}

export async function generateReading(cards: DrawnCard[], question: string | undefined, token: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/generate-reading`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(token)
    },
    body: JSON.stringify({ cards, question })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "AI 解读生成失败");
  }

  return payload.text as string;
}

export async function generateFallbackReading(cards: DrawnCard[], question?: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/generate-reading/fallback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ cards, question })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "基础解读生成失败");
  }

  return payload.text as string;
}

export async function verifyPayment(params: {
  txHash: string;
  tokenAddress: string;
  expectedAmount: string;
}): Promise<PaymentVerificationResult> {
  const response = await fetch(`${API_BASE_URL}/verify-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(params)
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message ?? "支付验证失败");
  }

  return payload as PaymentVerificationResult;
}

export async function prepareReadingProof(
  token: string,
  params: {
    text: string;
    readingId?: string;
  }
): Promise<ProofPrepareResponse> {
  const response = await fetch(`${API_BASE_URL}/proof/prepare`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(token)
    },
    body: JSON.stringify(params)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "生成 proof 失败");
  }

  return payload as ProofPrepareResponse;
}

export async function confirmReadingProofSignature(proofId: string, signature: string): Promise<ProofConfirmResponse> {
  const response = await fetch(`${API_BASE_URL}/proof/confirm-signature`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ proofId, signature })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "提交 proof 签名失败");
  }

  return payload as ProofConfirmResponse;
}

export async function verifyReadingProof(proofId: string, text: string): Promise<ProofVerifyResponse> {
  const response = await fetch(`${API_BASE_URL}/proof/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ proofId, text })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "验证 proof 失败");
  }

  return payload as ProofVerifyResponse;
}

export async function anchorReadingProof(params: {
  proofId: string;
  chainId: number;
  txHash: string;
  explorerUrl?: string;
}): Promise<ProofAnchorResponse> {
  const response = await fetch(`${API_BASE_URL}/proof/anchor`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(params)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message ?? "登记链上存证失败");
  }

  return payload as ProofAnchorResponse;
}
