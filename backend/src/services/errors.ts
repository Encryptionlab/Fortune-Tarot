export type AppErrorCode =
  | "AGENT_CONFIG_INVALID_PROVIDER"
  | "AGENT_CONFIG_INVALID_URL"
  | "AGENT_CONFIG_URL_BLOCKED"
  | "AGENT_CONFIG_INVALID_STRATEGY"
  | "AGENT_CONFIG_ADVANCED_DISABLED"
  | "AGENT_CONFIG_STORAGE_UNAVAILABLE"
  | "AGENT_PROVIDER_TIMEOUT"
  | "AGENT_PROVIDER_RATE_LIMITED"
  | "AGENT_PROVIDER_REQUEST_FAILED"
  | "TOKEN_CA_INVALID"
  | "TOKEN_INTEL_RPC_MISSING"
  | "TOKEN_NOT_FOUND";

export class AppError extends Error {
  code: AppErrorCode;
  status: number;

  constructor(code: AppErrorCode, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function getErrorResponse(error: unknown, fallbackMessage: string, fallbackStatus = 400) {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: {
        code: error.code,
        message: error.message
      }
    };
  }

  const message = error instanceof Error ? error.message : fallbackMessage;
  return {
    status: fallbackStatus,
    body: {
      message
    }
  };
}
