function parseBooleanEnv(value: string | undefined, fallback: boolean) {
  if (value == null) {
    return fallback;
  }

  return value === "true";
}

function parseNumberEnv(value: string | undefined, fallback: number) {
  if (value == null) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const appConfig = {
  hackathonMode: parseBooleanEnv(process.env.HACKATHON_MODE, true),
  enablePayments: parseBooleanEnv(process.env.ENABLE_PAYMENTS, false),
  enableDefaultAiCall: parseBooleanEnv(process.env.ENABLE_DEFAULT_AI_CALL, false),
  enableAdvancedAgentConfig: parseBooleanEnv(process.env.ENABLE_ADVANCED_AGENT_CONFIG, true),
  allowInsecureAgentBaseUrl: parseBooleanEnv(process.env.ALLOW_INSECURE_AGENT_BASE_URL, false),
  agentProviderTimeoutMs: parseNumberEnv(process.env.AGENT_PROVIDER_TIMEOUT_MS, 25_000)
};
