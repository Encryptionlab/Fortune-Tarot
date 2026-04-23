import type {
  AgentChatMessage,
  AgentChatResponse,
  AgentConfigForm,
  AppRuntimeConfig,
  AuthMe,
  AuthSession,
  DrawnCard,
  ProofAnchorResponse,
  ProofConfirmResponse,
  ProofDetailResponse,
  ProofPrepareResponse,
  ProofVerifyResponse,
  PublicAgentConfig,
  TokenIntel,
  TokenReadingResponse
} from "../types/tarot";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  code?: string;
  status?: number;

  constructor(message: string, options?: { code?: string; status?: number }) {
    super(message);
    this.code = options?.code;
    this.status = options?.status;
  }
}

async function parseError(response: Response, fallbackMessage: string): Promise<never> {
  const payload = await response.json().catch(() => ({} as { message?: string; code?: string }));
  throw new ApiError(payload.message ?? fallbackMessage, {
    code: payload.code,
    status: response.status
  });
}

function buildAuthHeaders(token?: string): Record<string, string> {
  if (!token) {
    return {};
  }

  return {
    Authorization: `Bearer ${token}`
  };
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
    throw new ApiError((payload as { message?: string }).message ?? "发起登录挑战失败", { status: response.status });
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
    throw new ApiError((payload as { message?: string }).message ?? "登录验证失败", { status: response.status });
  }

  return payload as AuthSession;
}

export async function fetchCurrentUser(token: string): Promise<AuthMe> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: buildAuthHeaders(token)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((payload as { message?: string }).message ?? "获取登录状态失败", { status: response.status });
  }

  return payload as AuthMe;
}

export async function fetchAppConfig(): Promise<AppRuntimeConfig> {
  const response = await fetch(`${API_BASE_URL}/app/config`);
  if (!response.ok) {
    await parseError(response, "获取应用配置失败");
  }

  return (await response.json()) as AppRuntimeConfig;
}

export async function logout(token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: buildAuthHeaders(token)
  });

  if (!response.ok) {
    await parseError(response, "退出登录失败");
  }
}

export async function fetchAgentConfig(token: string): Promise<PublicAgentConfig> {
  const response = await fetch(`${API_BASE_URL}/agent/config`, {
    headers: buildAuthHeaders(token)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((payload as { message?: string }).message ?? "获取 Agent 配置失败", { status: response.status });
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
    throw new ApiError((payload as { message?: string; code?: string }).message ?? "保存 Agent 配置失败", {
      status: response.status,
      code: (payload as { code?: string }).code
    });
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
    throw new ApiError((payload as { message?: string; code?: string }).message ?? "AI 解读生成失败", {
      status: response.status,
      code: (payload as { code?: string }).code
    });
  }

  return payload.text as string;
}


export async function chatBeforeDraw(
  token: string,
  question: string,
  history: AgentChatMessage[]
): Promise<AgentChatResponse> {
  const response = await fetch(`${API_BASE_URL}/generate-reading/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(token)
    },
    body: JSON.stringify({ question, history })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((payload as { message?: string; code?: string }).message ?? "Agent 对话失败", {
      status: response.status,
      code: (payload as { code?: string }).code
    });
  }

  return payload as AgentChatResponse;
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
    throw new ApiError((payload as { message?: string }).message ?? "基础解读生成失败", { status: response.status });
  }

  return payload.text as string;
}

export async function fetchTokenIntel(token: string, ca: string): Promise<TokenIntel> {
  const response = await fetch(`${API_BASE_URL}/token/intel`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(token)
    },
    body: JSON.stringify({ ca })
  });

  if (!response.ok) {
    await parseError(response, "获取代币情报失败");
  }

  return (await response.json()) as TokenIntel;
}

export async function generateTokenReading(token: string, ca: string, cards: DrawnCard[]): Promise<TokenReadingResponse> {
  const response = await fetch(`${API_BASE_URL}/token/reading`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(token)
    },
    body: JSON.stringify({ ca, cards })
  });

  if (!response.ok) {
    await parseError(response, "生成代币评价失败");
  }

  return (await response.json()) as TokenReadingResponse;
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
    throw new ApiError((payload as { message?: string }).message ?? "生成 proof 失败", { status: response.status });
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
    throw new ApiError((payload as { message?: string }).message ?? "提交 proof 签名失败", { status: response.status });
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
    throw new ApiError((payload as { message?: string }).message ?? "验证 proof 失败", { status: response.status });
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
    throw new ApiError((payload as { message?: string }).message ?? "登记链上存证失败", { status: response.status });
  }

  return payload as ProofAnchorResponse;
}

export async function fetchProofDetail(proofId: string): Promise<ProofDetailResponse> {
  const response = await fetch(`${API_BASE_URL}/proof/${proofId}`);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((payload as { message?: string }).message ?? "获取 proof 详情失败", { status: response.status });
  }

  return payload as ProofDetailResponse;
}




