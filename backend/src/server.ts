import "dotenv/config";
import cors from "cors";
import express from "express";
import { z } from "zod";
import { appConfig } from "./config/appConfig.js";
import { tokenConfigs } from "./config/tokens.js";
import {
  createAuthChallenge,
  getSessionFromToken,
  isLoginRequiredForPayment,
  removeSession,
  verifyAuthSignature
} from "./services/auth.js";
import { createAgentChat, createAgentReading, createReading, createTokenReading } from "./services/ai.js";
import {
  getAgentConfig,
  getPublicAgentConfig,
  saveAgentConfig
} from "./services/agentConfig.js";
import { getErrorResponse, AppError } from "./services/errors.js";
import {
  assertSafeAgentBaseUrl,
  assertSafeCustomFramework,
  containsUnsafePromptChars
} from "./services/agentSecurity.js";
import { incrementMetric } from "./services/metrics.js";
import { verifyErc20Payment } from "./services/paymentVerifier.js";
import {
  attachProofAnchor,
  confirmProofSignature,
  getProofRecord,
  prepareProof,
  verifyProof
} from "./services/proof.js";
import { collectTokenIntel } from "./services/tokenIntel.js";

const app = express();
const port = Number(process.env.PORT || "3001");
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const aiRequestLog = new Map<string, number[]>();

function isRateLimited(clientKey: string) {
  const windowMs = 10 * 60 * 1000;
  const limit = 5;
  const now = Date.now();
  const recent = (aiRequestLog.get(clientKey) ?? []).filter((timestamp) => now - timestamp < windowMs);

  if (recent.length >= limit) {
    aiRequestLog.set(clientKey, recent);
    incrementMetric("agent_provider_rate_limited");
    return true;
  }

  recent.push(now);
  aiRequestLog.set(clientKey, recent);
  return false;
}

app.use(
  cors({
    origin: frontendOrigin
  })
);
app.use(express.json());

function getBearerToken(authorizationHeader?: string) {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
}

function requireSession(request: express.Request) {
  const token = getBearerToken(request.headers.authorization);
  if (!token) {
    throw new Error("当前操作需要先登录钱包");
  }

  const session = getSessionFromToken(token);
  if (!session) {
    throw new Error("登录状态不存在或已过期，请重新登录");
  }

  return {
    token,
    session
  };
}

function requireAuthForPayment(request: express.Request) {
  if (!appConfig.enablePayments || !isLoginRequiredForPayment()) {
    return null;
  }

  return requireSession(request);
}

app.get("/health", (_request, response) => {
  response.json({ ok: true });
});

app.get("/app/config", (_request, response) => {
  response.json({
    hackathonMode: appConfig.hackathonMode,
    enablePayments: appConfig.enablePayments,
    enableDefaultAiCall: appConfig.enableDefaultAiCall,
    enableAdvancedAgentConfig: appConfig.enableAdvancedAgentConfig,
    bscRpcConfigured: Boolean(appConfig.bscRpcUrl)
  });
});

app.get("/tokens", (_request, response) => {
  // deprecated: payment flow is kept only for compatibility, not used by current product flow
  response.json(appConfig.enablePayments ? tokenConfigs : []);
});

const authAddressSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "钱包地址格式不正确")
});

app.post("/auth/challenge", (request, response) => {
  try {
    const payload = authAddressSchema.parse(request.body);
    const challenge = createAuthChallenge(payload.address);
    response.json(challenge);
  } catch (error) {
    const message = error instanceof Error ? error.message : "发起登录挑战失败";
    response.status(400).json({ message });
  }
});

const authVerifySchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "钱包地址格式不正确"),
  signature: z.string().min(1, "签名不能为空")
});

app.post("/auth/verify", (request, response) => {
  try {
    const payload = authVerifySchema.parse(request.body);
    const session = verifyAuthSignature(payload);
    response.json(session);
  } catch (error) {
    const message = error instanceof Error ? error.message : "登录验证失败";
    response.status(400).json({ message });
  }
});

app.get("/auth/me", (request, response) => {
  try {
    const { session } = requireSession(request);
    response.json({
      authenticated: true,
      address: session.address,
      expiresAt: session.expiresAt,
      agentConfig: getPublicAgentConfig(session.address)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "未登录";
    response.status(401).json({ authenticated: false, message });
  }
});

app.post("/auth/logout", (request, response) => {
  const token = getBearerToken(request.headers.authorization);
  if (token) {
    removeSession(token);
  }

  response.json({ success: true });
});

const providerSchema = z.enum(["openai-compatible", "openai", "openrouter-compatible", "deepseek-compatible"], {
  error: () => ({ message: "provider 不受支持" })
});

const strategySchema = z
  .object({
    tone: z.enum(["gentle", "direct", "mystic", "practical"]).optional(),
    depth: z.enum(["brief", "balanced", "deep"]).optional(),
    proofPolicy: z.enum(["inherit", "encourage", "suppress"]).optional(),
    temperature: z.number().min(0, "temperature 不能小于 0").max(2, "temperature 不能大于 2").optional(),
    maxTokens: z.number().int().min(256, "maxTokens 不能小于 256").max(4000, "maxTokens 不能大于 4000").optional()
  })
  .optional();

const agentConfigSchema = z.object({
  provider: providerSchema,
  model: z.string().trim().min(1, "模型不能为空"),
  apiKey: z.string().trim().min(1, "API Key 不能为空"),
  baseUrl: z.string().trim().url("Base URL 格式不正确").optional().or(z.literal("")),
  customPrompt: z.string().trim().max(1200, "自定义 Prompt 不能超过 1200 个字符").optional().or(z.literal("")),
  customFramework: z.string().trim().max(2000, "customFramework 不能超过 2000 个字符").optional().or(z.literal("")),
  strategy: strategySchema
});

function getAgentConfigValidationError(error: unknown) {
  if (!(error instanceof z.ZodError)) {
    return null;
  }

  const issue = error.issues[0];
  const path = issue?.path.join(".");

  if (path === "provider") {
    return new AppError("AGENT_CONFIG_INVALID_PROVIDER", issue.message || "provider 不受支持");
  }

  if (path === "strategy" || path?.startsWith("strategy.")) {
    return new AppError("AGENT_CONFIG_INVALID_STRATEGY", issue.message || "strategy 配置不合法");
  }

  if (path === "baseUrl") {
    return new AppError("AGENT_CONFIG_INVALID_URL", issue.message || "Base URL 格式不正确");
  }

  return null;
}

function buildAgentConfigToSave(payload: z.infer<typeof agentConfigSchema>) {
  if (containsUnsafePromptChars(payload.customPrompt)) {
    throw new AppError("AGENT_CONFIG_INVALID_STRATEGY", "customPrompt 包含不支持的控制字符");
  }

  assertSafeCustomFramework(payload.customFramework);

  const hasAdvancedFields = Boolean(payload.customFramework) || payload.strategy != null;

  if (!appConfig.enableAdvancedAgentConfig) {
    if (hasAdvancedFields) {
      throw new AppError("AGENT_CONFIG_ADVANCED_DISABLED", "高级配置暂时关闭，请使用基础配置");
    }

    if (payload.baseUrl) {
      assertSafeAgentBaseUrl("openai-compatible", payload.baseUrl);
    }

    return {
      provider: "openai-compatible" as const,
      model: payload.model,
      apiKey: payload.apiKey,
      baseUrl: payload.baseUrl || undefined,
      customPrompt: payload.customPrompt || undefined
    };
  }

  if (payload.provider !== "openai" && !payload.baseUrl) {
    throw new AppError("AGENT_CONFIG_INVALID_URL", "兼容型 provider 必须提供 Base URL");
  }

  if (payload.provider !== "openai" && payload.baseUrl) {
    assertSafeAgentBaseUrl(payload.provider, payload.baseUrl);
  }

  return {
    provider: payload.provider,
    model: payload.model,
    apiKey: payload.apiKey,
    baseUrl: payload.provider === "openai" ? undefined : payload.baseUrl || undefined,
    customPrompt: payload.customPrompt || undefined,
    customFramework: payload.customFramework || undefined,
    strategy: payload.strategy
  };
}

app.get("/agent/config", (request, response) => {
  try {
    const { session } = requireSession(request);
    response.json(getPublicAgentConfig(session.address));
  } catch (error) {
    const message = error instanceof Error ? error.message : "获取 Agent 配置失败";
    response.status(401).json({ message });
  }
});

app.post("/agent/config", (request, response) => {
  try {
    const { session } = requireSession(request);
    const payload = agentConfigSchema.parse(request.body);
    saveAgentConfig(session.address, buildAgentConfigToSave(payload));
    response.json(getPublicAgentConfig(session.address));
  } catch (error) {
    const validationError = getAgentConfigValidationError(error);
    const errorResponse = getErrorResponse(validationError ?? error, "保存 Agent 配置失败");
    response.status(errorResponse.status).json(errorResponse.body);
  }
});

const readingCardSchema = z.object({
  name: z.string(),
  position: z.enum(["过去", "现在", "未来"]),
  reversed: z.boolean(),
  meaningUp: z.string(),
  meaningReverse: z.string()
});

const generateReadingSchema = z.object({
  question: z.string().trim().optional(),
  cards: z.array(readingCardSchema).length(3)
});

const chatTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "对话内容不能为空").max(1200, "对话内容过长")
});

const generateChatSchema = z.object({
  question: z.string().trim().min(1, "问题不能为空").max(1200, "问题过长"),
  history: z.array(chatTurnSchema).max(12, "对话轮次过多").default([])
});

const tokenIntelSchema = z.object({
  ca: z.string().trim().regex(/^0x[a-fA-F0-9]{40}$/, "代币 CA 格式不正确")
});

const tokenReadingSchema = z.object({
  ca: z.string().trim().regex(/^0x[a-fA-F0-9]{40}$/, "代币 CA 格式不正确"),
  cards: z.array(readingCardSchema).length(3)
});

app.post("/generate-reading/chat", async (request, response) => {
  try {
    const { token, session } = requireSession(request);
    const clientKey = token;
    if (isRateLimited(clientKey)) {
      response.status(429).json({
        code: "AGENT_PROVIDER_RATE_LIMITED",
        message: "AI 对话请求过于频繁，请稍后再试"
      });
      return;
    }

    const payload = generateChatSchema.parse(request.body);
    const agentConfig = getAgentConfig(session.address);

    if (!agentConfig) {
      response.status(400).json({ message: "请先完成 Agent 配置后再开始对话" });
      return;
    }

    const result = await createAgentChat(agentConfig, payload.question, payload.history);
    response.json(result);
  } catch (error) {
    const errorResponse = getErrorResponse(error, "生成对话失败");
    response.status(errorResponse.status).json(errorResponse.body);
  }
});

app.post("/generate-reading", async (request, response) => {
  try {
    const { token, session } = requireSession(request);
    const clientKey = token;
    if (isRateLimited(clientKey)) {
      response.status(429).json({
        code: "AGENT_PROVIDER_RATE_LIMITED",
        message: "AI 解读请求过于频繁，请稍后再试"
      });
      return;
    }

    const payload = generateReadingSchema.parse(request.body);
    const agentConfig = getAgentConfig(session.address);

    if (!agentConfig) {
      response.status(400).json({ message: "请先完成 Agent 配置后再开始占卜" });
      return;
    }

    const text = await createAgentReading(agentConfig, payload.cards, payload.question);
    response.json({ text });
  } catch (error) {
    const errorResponse = getErrorResponse(error, "生成解读失败");
    response.status(errorResponse.status).json(errorResponse.body);
  }
});

app.post("/token/intel", async (request, response) => {
  try {
    requireSession(request);
    const payload = tokenIntelSchema.parse(request.body);
    const intel = await collectTokenIntel(payload.ca);
    response.json(intel);
  } catch (error) {
    const errorResponse = getErrorResponse(error, "获取代币情报失败");
    response.status(errorResponse.status).json(errorResponse.body);
  }
});

app.post("/token/reading", async (request, response) => {
  try {
    const { token, session } = requireSession(request);
    if (isRateLimited(token)) {
      response.status(429).json({
        code: "AGENT_PROVIDER_RATE_LIMITED",
        message: "代币评价请求过于频繁，请稍后再试"
      });
      return;
    }

    const payload = tokenReadingSchema.parse(request.body);
    const agentConfig = getAgentConfig(session.address);
    if (!agentConfig) {
      response.status(400).json({ code: "AGENT_CONFIG_REQUIRED", message: "请先完成 Agent 配置后再进行代币占卜" });
      return;
    }

    const tokenIntel = await collectTokenIntel(payload.ca);
    const text = await createTokenReading(agentConfig, {
      ca: payload.ca,
      cards: payload.cards,
      tokenIntel
    });

    response.json({
      text,
      tokenSnapshot: tokenIntel,
      cardSnapshot: payload.cards
    });
  } catch (error) {
    const errorResponse = getErrorResponse(error, "生成代币评价失败");
    response.status(errorResponse.status).json(errorResponse.body);
  }
});

app.post("/generate-reading/fallback", async (request, response) => {
  try {
    const clientKey = request.ip || "unknown";
    if (isRateLimited(clientKey)) {
      response.status(429).json({ message: "AI 解读请求过于频繁，请稍后再试" });
      return;
    }

    const payload = generateReadingSchema.parse(request.body);
    const text = await createReading(payload.cards, payload.question);
    response.json({ text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成基础解读失败";
    response.status(400).json({ message });
  }
});

const prepareProofSchema = z.object({
  text: z.string().trim().min(1, "解读文本不能为空").max(20_000, "解读文本过长"),
  readingId: z.string().trim().min(1).max(100).optional()
});

app.post("/proof/prepare", (request, response) => {
  try {
    const { session } = requireSession(request);
    const payload = prepareProofSchema.parse(request.body);
    const proof = prepareProof({
      walletAddress: session.address,
      text: payload.text,
      readingId: payload.readingId
    });

    response.json({
      proofId: proof.proofId,
      readingId: proof.readingId,
      textHash: proof.textHash,
      walletAddress: proof.walletAddress,
      timestamp: proof.timestamp,
      message: proof.message,
      status: proof.status
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成可验证证明失败";
    response.status(400).json({ message });
  }
});

const confirmProofSchema = z.object({
  proofId: z.string().uuid("proofId 格式不正确"),
  signature: z.string().trim().min(1, "签名不能为空")
});

app.post("/proof/confirm-signature", (request, response) => {
  try {
    const payload = confirmProofSchema.parse(request.body);
    const proof = confirmProofSignature(payload);
    response.json({
      proofId: proof.proofId,
      status: proof.status,
      textHash: proof.textHash,
      walletAddress: proof.walletAddress,
      timestamp: proof.timestamp,
      signature: proof.signature
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "确认签名失败";
    response.status(400).json({ message });
  }
});

const anchorProofSchema = z.object({
  proofId: z.string().uuid("proofId 格式不正确"),
  chainId: z.number().int().positive("chainId 不正确"),
  txHash: z.string().regex(/^0x([A-Fa-f0-9]{64})$/, "txHash 格式不正确"),
  explorerUrl: z.string().trim().url("explorerUrl 格式不正确").optional().or(z.literal(""))
});

app.post("/proof/anchor", (request, response) => {
  try {
    const payload = anchorProofSchema.parse(request.body);
    const proof = attachProofAnchor({
      proofId: payload.proofId,
      chainId: payload.chainId,
      txHash: payload.txHash,
      explorerUrl: payload.explorerUrl || undefined
    });
    response.json({
      proofId: proof.proofId,
      status: proof.status,
      chainId: proof.chainId,
      txHash: proof.txHash,
      explorerUrl: proof.explorerUrl,
      anchoredAt: proof.anchoredAt
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "登记链上存证结果失败";
    response.status(400).json({ message });
  }
});

app.get("/proof/:proofId", (request, response) => {
  const proof = getProofRecord(request.params.proofId);
  if (!proof) {
    response.status(404).json({ message: "证明记录不存在" });
    return;
  }

  response.json({
    proofId: proof.proofId,
    readingId: proof.readingId,
    textHash: proof.textHash,
    walletAddress: proof.walletAddress,
    timestamp: proof.timestamp,
    message: proof.message,
    status: proof.status,
    signature: proof.signature,
    chainId: proof.chainId,
    txHash: proof.txHash,
    explorerUrl: proof.explorerUrl,
    anchoredAt: proof.anchoredAt
  });
});

const verifyProofSchema = z.object({
  proofId: z.string().uuid("proofId 格式不正确"),
  text: z.string().trim().min(1, "解读文本不能为空").max(20_000, "解读文本过长")
});

app.post("/proof/verify", (request, response) => {
  try {
    const payload = verifyProofSchema.parse(request.body);
    const result = verifyProof(payload);
    response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "验证证明失败";
    response.status(400).json({ message });
  }
});

const verifySchema = z.object({
  txHash: z.string().regex(/^0x([A-Fa-f0-9]{64})$/, "txHash 格式不正确"),
  tokenAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "token 地址格式不正确"),
  expectedAmount: z.string().min(1)
});

app.post("/verify-payment", async (request, response) => {
  // deprecated: payment flow is kept only for compatibility, not used by current product flow
  if (!appConfig.enablePayments) {
    response.status(403).json({
      success: false,
      message: "黑客松版本已停用支付模块"
    });
    return;
  }

  try {
    requireAuthForPayment(request);
    const payload = verifySchema.parse(request.body);
    const result = await verifyErc20Payment(payload);
    response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "支付验证失败";
    response.status(400).json({ success: false, message });
  }
});

app.listen(port, () => {
  console.log(`Fortune Tarot API listening on http://localhost:${port}`);
  console.log(`[fortune-tarot] bscRpcConfigured=${Boolean(appConfig.bscRpcUrl)}`);
});
