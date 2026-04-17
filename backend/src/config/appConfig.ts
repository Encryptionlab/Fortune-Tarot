function parseBooleanEnv(value: string | undefined, fallback: boolean) {
  if (value == null) {
    return fallback;
  }

  return value === "true";
}

export const appConfig = {
  hackathonMode: parseBooleanEnv(process.env.HACKATHON_MODE, true),
  enablePayments: parseBooleanEnv(process.env.ENABLE_PAYMENTS, false),
  enableDefaultAiCall: parseBooleanEnv(process.env.ENABLE_DEFAULT_AI_CALL, false)
};
