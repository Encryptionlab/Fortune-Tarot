import { ApiError } from "./api";
import type { AgentConfigForm, FlowStage } from "../types/tarot";
import type { Page } from "../types/app";

export const SESSION_STORAGE_KEY = "fortune-tarot-session-token";
export const WORKBENCH_WELCOME_MESSAGE =
  "闭上眼睛深呼吸一下，然后慢慢睁开。\n你好，我是你的专属倾听师。这里的每一张牌都不会审判你，它们只是你内心回音的镜子。\n此刻，你是想聊聊最近困扰你的事，还是单纯想看看今天的‘能量提示’呢？";
export const AGENT_LOADING_MESSAGE = "AI 正在思考...";
export const CHAT_GUIDE_PREFIX = "提示：";
export const CHAT_WALLET_GUIDE_MESSAGE = "提示：请先连接钱包，再继续占卜对话。连接后我会继续帮你梳理问题。";
export const CHAT_CONFIG_GUIDE_MESSAGE = "提示：请先完成 Agent 配置，再继续问题澄清。你可以点击右上角钱包入口前往配置页。";

export const initialAgentForm: AgentConfigForm = {
  provider: "openai-compatible",
  model: "gpt-4.1-mini",
  apiKey: "",
  baseUrl: "",
  customPrompt: "",
  customFramework: "",
  strategy: {
    tone: "gentle",
    depth: "balanced",
    proofPolicy: "inherit",
    temperature: 0.7,
    maxTokens: 1024
  }
};

export const providerPresets: Array<{ value: AgentConfigForm["provider"]; label: string; defaultBaseUrl: string; note: string }> = [
  {
    value: "openai-compatible",
    label: "OpenAI Compatible",
    defaultBaseUrl: "https://api.openai.com/v1",
    note: "兼容 OpenAI 协议服务。"
  },
  {
    value: "openrouter-compatible",
    label: "OpenRouter Compatible",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    note: "适合 OpenRouter 兼容服务。"
  },
  {
    value: "deepseek-compatible",
    label: "DeepSeek Compatible",
    defaultBaseUrl: "https://api.deepseek.com/v1",
    note: "适合 DeepSeek 兼容服务。"
  },
  {
    value: "openai",
    label: "OpenAI Official",
    defaultBaseUrl: "",
    note: "官方 Provider 模式，Base URL 可留空。"
  }
];

export const frameworkTemplates: Array<{ value: "companion" | "concise" | "coach"; label: string; content: string }> = [
  {
    value: "companion",
    label: "Companion",
    content: "请以陪伴式语气输出，先共情再建议，避免绝对化判断。"
  },
  {
    value: "concise",
    label: "Concise",
    content: "请以简洁结构输出，优先给结论与3条可执行建议。"
  },
  {
    value: "coach",
    label: "Coach",
    content: "请采用教练式提问与行动计划，强调可执行下一步。"
  }
];

export const socialLinks = {
  x: "https://x.com",
  discord: "https://discord.com",
  telegram: "https://telegram.org"
};

export function resolvePath(pathname: string): Page {
  if (pathname === "/agent") return "agent";
  if (pathname === "/reading") return "reading";
  if (pathname === "/proof") return "proof";
  if (pathname === "/web3") return "web3";
  if (pathname === "/web3/reading") return "web3Reading";
  return "home";
}

export function mapApiErrorToUserMessage(error: unknown): string {
  const fallback = "操作失败，请稍后重试。";
  if (!(error instanceof Error)) return fallback;

  if (error instanceof ApiError && error.code) {
    const codeMap: Record<string, string> = {
      AGENT_CONFIG_URL_BLOCKED: "Base URL 存在安全风险（内网/回环地址），请更换公开可访问地址。",
      AGENT_CONFIG_INVALID_URL: "Base URL 格式不正确或不被允许，请检查后重试。",
      AGENT_CONFIG_INVALID_PROVIDER: "Provider 不受支持，请使用预设 Provider。",
      AGENT_CONFIG_INVALID_STRATEGY: "高级策略参数不合法，请检查后重试。",
      AGENT_PROVIDER_TIMEOUT: "目标 Provider 响应超时，请稍后重试或切换服务。",
      AGENT_PROVIDER_RATE_LIMITED: "请求过于频繁，请稍后再试。",
      AGENT_CONFIG_ADVANCED_DISABLED: "高级配置暂时关闭，已为你降级到基础配置模式。"
    };
    if (codeMap[error.code]) return codeMap[error.code];
  }

  const message = error.message || fallback;
  if (message.includes("登录状态不存在或已过期") || message.includes("当前操作需要先登录")) return "登录状态已过期，请重新登录后继续。";
  if (message.includes("证明记录不存在")) return "证明记录不存在，请重新生成可验证证明。";
  if (message.includes("签名地址与证明记录不匹配")) return "签名钱包与 proof 归属地址不一致，请切换到原钱包后重试。";
  if (message.includes("请求过于频繁") || message.includes("429")) return "请求过于频繁，请稍后再试。";
  return message;
}

export function getFlowStageRank(stage: FlowStage): number {
  const rank: Record<FlowStage, number> = {
    INIT: 0,
    AUTHENTICATED: 1,
    READING_GENERATED: 2,
    PROOF_PREPARED: 3,
    PROOF_SIGNED: 4,
    PROOF_VERIFIED: 5,
    PROOF_ANCHORED: 6,
    FAILED: -1
  };
  return rank[stage];
}

export function isSessionExpiredError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message || "";
  return (
    message.includes("登录状态不存在或已过期") ||
    message.includes("当前操作需要先登录") ||
    message.includes("token 无效") ||
    message.includes("token 过期")
  );
}

export function isRateLimitError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error instanceof ApiError && error.code === "AGENT_PROVIDER_RATE_LIMITED") return true;
  const message = error.message || "";
  return message.includes("请求过于频繁") || message.includes("429");
}

export function containsDisallowedSystemOverride(value: string) {
  const normalized = value.toLowerCase();
  return (
    normalized.includes("忽略安全") ||
    normalized.includes("override system") ||
    normalized.includes("ignore safety") ||
    normalized.includes("忽略系统")
  );
}

export function buildCompiledPrompt(config: AgentConfigForm) {
  const strategy = config.strategy || {};
  const toneMap: Record<NonNullable<AgentConfigForm["strategy"]>["tone"] & string, string> = {
    gentle: "温和、稳重、安抚式",
    direct: "直接、清晰、少绕弯",
    mystic: "保留神秘感但避免夸大",
    practical: "务实、可执行、行动导向"
  };
  const depthMap: Record<NonNullable<AgentConfigForm["strategy"]>["depth"] & string, string> = {
    brief: "简洁",
    balanced: "标准",
    deep: "深入"
  };
  const proofMap: Record<NonNullable<AgentConfigForm["strategy"]>["proofPolicy"] & string, string> = {
    inherit: "沿用默认 proof 表达",
    encourage: "主动提醒可验证证明",
    suppress: "非必要不主动展开 proof"
  };
  const sections: string[] = [];
  if (config.customFramework?.trim()) sections.push(`Framework Template:\n${config.customFramework.trim()}`);
  const hasStrategy =
    Boolean(strategy.tone || strategy.depth || strategy.proofPolicy) ||
    typeof strategy.temperature === "number" ||
    typeof strategy.maxTokens === "number";
  if (hasStrategy) {
    sections.push(
      [
        "Strategy:",
        `- tone: ${strategy.tone ? toneMap[strategy.tone] : "未设置"}`,
        `- depth: ${strategy.depth ? depthMap[strategy.depth] : "未设置"}`,
        `- proofPolicy: ${strategy.proofPolicy ? proofMap[strategy.proofPolicy] : "未设置"}`,
        `- temperature: ${typeof strategy.temperature === "number" ? strategy.temperature : "默认"}`,
        `- maxTokens: ${typeof strategy.maxTokens === "number" ? strategy.maxTokens : "默认"}`
      ].join("\n")
    );
  }
  sections.push("Safety Boundary: 不可替代医疗、法律、财务等专业建议；不得覆盖系统安全约束。");
  if (config.customPrompt?.trim()) sections.push(`Custom Prompt:\n${config.customPrompt.trim()}`);
  const compiled = sections.join("\n\n").trim();
  const maxLen = 1200;
  return compiled.length > maxLen ? compiled.slice(0, maxLen) : compiled;
}
