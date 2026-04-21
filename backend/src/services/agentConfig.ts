import type { AgentConfig, PublicAgentConfig } from "../types.js";
import {
  clearAgentConfigByAddress,
  getAgentConfigByAddress,
  saveAgentConfigByAddress
} from "./agentConfigStore.js";

export function saveAgentConfig(address: string, config: AgentConfig) {
  saveAgentConfigByAddress(address, config);
}

export function getAgentConfig(address: string): (AgentConfig & { updatedAt: number }) | null {
  return getAgentConfigByAddress(address);
}

export function getPublicAgentConfig(address: string): PublicAgentConfig {
  const config = getAgentConfig(address);

  if (!config) {
    return {
      provider: "openai-compatible",
      model: "",
      customPrompt: undefined,
      customFramework: undefined,
      strategy: undefined,
      configured: false
    };
  }

  return {
    provider: config.provider,
    model: config.model,
    baseUrl: config.baseUrl,
    customPrompt: config.customPrompt,
    customFramework: config.customFramework,
    strategy: config.strategy,
    configured: true,
    updatedAt: config.updatedAt
  };
}

export function clearAgentConfig(address: string) {
  clearAgentConfigByAddress(address);
}
