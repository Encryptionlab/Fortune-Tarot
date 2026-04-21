import { appConfig } from "../config/appConfig.js";
import type { AgentProvider, AgentStrategy } from "../types.js";
import { AppError } from "./errors.js";
import { incrementMetric } from "./metrics.js";

const blockedHostnames = new Set(["localhost", "127.0.0.1", "::1"]);
const blockedInvisibleChars = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\u2060\uFEFF]/;

function isIpv4InBlockedRange(hostname: string) {
  const parts = hostname.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return false;
  }

  const [a, b] = parts;
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    a === 127
  );
}

function isIpv6Blocked(hostname: string) {
  const normalized = hostname.toLowerCase();
  return normalized === "::1" || normalized === "0:0:0:0:0:0:0:1";
}

export function assertSafeAgentBaseUrl(provider: AgentProvider, baseUrl?: string) {
  if (!baseUrl) {
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new AppError("AGENT_CONFIG_INVALID_URL", "Base URL 格式不正确");
  }

  if (parsedUrl.protocol !== "https:" && !(appConfig.allowInsecureAgentBaseUrl && provider === "openai-compatible" && parsedUrl.protocol === "http:")) {
    throw new AppError("AGENT_CONFIG_INVALID_URL", "Base URL 仅支持 https，开发环境可按开关允许 http");
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  if (blockedHostnames.has(hostname) || isIpv4InBlockedRange(hostname) || isIpv6Blocked(hostname)) {
    incrementMetric("agent_config_url_blocked");
    throw new AppError("AGENT_CONFIG_URL_BLOCKED", "Base URL 存在安全风险，已拒绝保存");
  }
}

export function sanitizeBaseUrlForLogs(baseUrl?: string) {
  if (!baseUrl) {
    return undefined;
  }

  try {
    const parsedUrl = new URL(baseUrl);
    return `${parsedUrl.origin}${parsedUrl.pathname}`;
  } catch {
    return undefined;
  }
}

export function containsUnsafePromptChars(value?: string) {
  return value ? blockedInvisibleChars.test(value) : false;
}

export function assertSafeCustomFramework(customFramework?: string) {
  if (!customFramework) {
    return;
  }

  if (containsUnsafePromptChars(customFramework)) {
    throw new AppError("AGENT_CONFIG_INVALID_STRATEGY", "customFramework 包含不支持的控制字符");
  }
}

export function buildStrategyInstruction(strategy?: AgentStrategy) {
  if (!strategy) {
    return "";
  }

  const segments: string[] = [];

  if (strategy.tone) {
    const toneMap = {
      gentle: "语气温和、稳重、安抚式",
      direct: "语气直接、明确、少绕弯",
      mystic: "语气带神秘感与仪式感，但不要失真",
      practical: "语气务实、可执行、以建议为中心"
    } as const;
    segments.push(`回答语气偏好：${toneMap[strategy.tone]}`);
  }

  if (strategy.depth) {
    const depthMap = {
      brief: "内容简洁，避免过长展开",
      balanced: "信息量适中，兼顾解释与建议",
      deep: "允许更深入展开，但保持结构清晰"
    } as const;
    segments.push(`解读深度偏好：${depthMap[strategy.depth]}`);
  }

  if (strategy.proofPolicy) {
    const proofMap = {
      inherit: "保持默认对可验证性的提及方式",
      encourage: "在合适时可以自然提醒用户可进一步做 proof 证明",
      suppress: "除非用户主动询问，否则不要主动展开 proof 相关内容"
    } as const;
    segments.push(`Proof 表达偏好：${proofMap[strategy.proofPolicy]}`);
  }

  return segments.join("\n");
}
