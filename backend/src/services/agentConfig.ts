import type { AgentConfig, PublicAgentConfig } from "../types.js";

const agentConfigs = new Map<string, AgentConfig & { updatedAt: number }>();

export function saveAgentConfig(sessionToken: string, config: AgentConfig) {
  agentConfigs.set(sessionToken, {
    ...config,
    updatedAt: Date.now()
  });
}

export function getAgentConfig(sessionToken: string): (AgentConfig & { updatedAt: number }) | null {
  return agentConfigs.get(sessionToken) ?? null;
}

export function getPublicAgentConfig(sessionToken: string): PublicAgentConfig {
  const config = getAgentConfig(sessionToken);

  if (!config) {
    return {
      provider: "openai-compatible",
      model: "",
      configured: false
    };
  }

  return {
    provider: config.provider,
    model: config.model,
    baseUrl: config.baseUrl,
    customPrompt: config.customPrompt,
    configured: true,
    updatedAt: config.updatedAt
  };
}

export function clearAgentConfig(sessionToken: string) {
  agentConfigs.delete(sessionToken);
}
