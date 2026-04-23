import { Contract, JsonRpcProvider, formatUnits, getAddress } from "ethers";
import { appConfig } from "../config/appConfig.js";
import { AppError } from "./errors.js";

const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)"
];

type DexTxn = {
  buys?: number;
  sells?: number;
};

type DexPair = {
  chainId?: string;
  dexId?: string;
  pairAddress?: string;
  url?: string;
  pairCreatedAt?: number;
  liquidity?: { usd?: number };
  volume?: { h24?: number };
  txns?: { h24?: DexTxn };
  priceUsd?: string;
  fdv?: number;
  marketCap?: number;
  info?: {
    imageUrl?: string;
    websites?: Array<{ label?: string; url?: string }>;
    socials?: Array<{ type?: string; url?: string }>;
  };
  baseToken?: {
    name?: string;
    symbol?: string;
    address?: string;
  };
};

type DexResponse = {
  pairs?: DexPair[];
};

export type TokenIntel = {
  token: {
    chainId: number;
    address: string;
    name: string;
    symbol: string;
    decimals: number;
    totalSupply: string;
    bscscanUrl: string;
  };
  market: {
    hasDexData: boolean;
    dexId?: string;
    pairAddress?: string;
    pairUrl?: string;
    priceUsd?: string;
    liquidityUsd?: number;
    volume24hUsd?: number;
    txns24h?: number;
    marketCap?: number;
    fdv?: number;
  };
  community: {
    websites: string[];
    socials: Array<{ type: string; url: string }>;
    hasTwitter: boolean;
    activitySignal: "low" | "medium" | "high";
  };
  riskFlags: string[];
  warnings: string[];
  fetchedAt: number;
};

function safeNumber(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }
  return value;
}

function safeString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed || undefined;
}

function deriveActivitySignal(txns24h: number | undefined, volume24hUsd: number | undefined): "low" | "medium" | "high" {
  const txns = txns24h ?? 0;
  const volume = volume24hUsd ?? 0;

  if (txns >= 500 || volume >= 1_000_000) return "high";
  if (txns >= 100 || volume >= 100_000) return "medium";
  return "low";
}

function buildRiskFlags(params: {
  liquidityUsd?: number;
  txns24h?: number;
  hasTwitter: boolean;
  hasDexData: boolean;
}) {
  const flags: string[] = [];

  if (!params.hasDexData) {
    flags.push("市场数据不足：未获取到有效 DEX 交易对");
    return flags;
  }

  if ((params.liquidityUsd ?? 0) < 50_000) {
    flags.push("流动性偏低：可能存在较高滑点与出入场风险");
  }

  if ((params.txns24h ?? 0) < 50) {
    flags.push("近24h成交活跃度较低：短线噪音和流动性波动风险更高");
  }

  if (!params.hasTwitter) {
    flags.push("社区公开信号偏弱：未发现 Twitter 链接");
  }

  return flags;
}

function normalizeCa(ca: string): string {
  if (!/^0x[a-fA-F0-9]{40}$/.test(ca)) {
    throw new AppError("TOKEN_CA_INVALID", "代币 CA 格式不正确", 400);
  }

  try {
    return getAddress(ca);
  } catch {
    throw new AppError("TOKEN_CA_INVALID", "代币 CA 无法校验", 400);
  }
}

async function fetchWithTimeout<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function collectTokenIntel(caInput: string): Promise<TokenIntel> {
  if (!appConfig.bscRpcUrl) {
    throw new AppError("TOKEN_INTEL_RPC_MISSING", "服务端未配置 BSC_RPC_URL，请在 backend/.env 配置 BSC_RPC_URL", 500);
  }

  const ca = normalizeCa(caInput);
  const provider = new JsonRpcProvider(appConfig.bscRpcUrl, appConfig.bscChainId);

  const code = await provider.getCode(ca);
  if (!code || code === "0x") {
    throw new AppError("TOKEN_NOT_FOUND", "该地址在 BSC 主网未识别为代币合约", 404);
  }

  const contract = new Contract(ca, ERC20_ABI, provider);
  const [nameRaw, symbolRaw, decimalsRaw, totalSupplyRaw] = await Promise.all([
    contract.name().catch(() => "Unknown Token"),
    contract.symbol().catch(() => "UNKNOWN"),
    contract.decimals().catch(() => 18),
    contract.totalSupply().catch(() => 0n)
  ]);

  const name = safeString(nameRaw) ?? "Unknown Token";
  const symbol = safeString(symbolRaw) ?? "UNKNOWN";
  const decimals = typeof decimalsRaw === "number" ? decimalsRaw : 18;
  const totalSupply = formatUnits(totalSupplyRaw, decimals);

  const warnings: string[] = [];

  let pairs: DexPair[] = [];
  try {
    const dexResponse = await fetchWithTimeout<DexResponse>(
      `${appConfig.dexScreenerApiBase}/latest/dex/tokens/${ca}`,
      8_000
    );
    pairs = (dexResponse.pairs ?? []).filter((pair) => (pair.chainId || "").toLowerCase() === "bsc");
  } catch {
    warnings.push("DexScreener 数据暂不可用，已降级为链上基础信息");
  }

  const topPair = [...pairs].sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
  const hasDexData = Boolean(topPair);

  const websites = (topPair?.info?.websites ?? [])
    .map((item) => safeString(item.url))
    .filter((url): url is string => Boolean(url));

  const socials = (topPair?.info?.socials ?? [])
    .map((item) => {
      const url = safeString(item.url);
      if (!url) return null;
      return { type: safeString(item.type) ?? "unknown", url };
    })
    .filter((item): item is { type: string; url: string } => Boolean(item));

  const hasTwitter = socials.some((item) => item.type.toLowerCase() === "twitter" || item.url.includes("twitter.com") || item.url.includes("x.com"));

  const txns24h = (topPair?.txns?.h24?.buys ?? 0) + (topPair?.txns?.h24?.sells ?? 0);
  const volume24hUsd = safeNumber(topPair?.volume?.h24);
  const liquidityUsd = safeNumber(topPair?.liquidity?.usd);

  const riskFlags = buildRiskFlags({
    hasDexData,
    liquidityUsd,
    txns24h,
    hasTwitter
  });

  return {
    token: {
      chainId: appConfig.bscChainId,
      address: ca,
      name,
      symbol,
      decimals,
      totalSupply,
      bscscanUrl: `https://bscscan.com/token/${ca}`
    },
    market: {
      hasDexData,
      dexId: safeString(topPair?.dexId),
      pairAddress: safeString(topPair?.pairAddress),
      pairUrl: safeString(topPair?.url),
      priceUsd: safeString(topPair?.priceUsd),
      liquidityUsd,
      volume24hUsd,
      txns24h,
      marketCap: safeNumber(topPair?.marketCap),
      fdv: safeNumber(topPair?.fdv)
    },
    community: {
      websites,
      socials,
      hasTwitter,
      activitySignal: deriveActivitySignal(txns24h, volume24hUsd)
    },
    riskFlags,
    warnings,
    fetchedAt: Date.now()
  };
}
