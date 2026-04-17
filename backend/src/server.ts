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
import { createAgentReading, createReading } from "./services/ai.js";
import {
  clearAgentConfig,
  getAgentConfig,
  getPublicAgentConfig,
  saveAgentConfig
} from "./services/agentConfig.js";
import { verifyErc20Payment } from "./services/paymentVerifier.js";
import {
  attachProofAnchor,
  confirmProofSignature,
  getProofRecord,
  prepareProof,
  verifyProof
} from "./services/proof.js";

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
    enableDefaultAiCall: appConfig.enableDefaultAiCall
  });
});

app.get("/tokens", (_request, response) => {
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
    const { token, session } = requireSession(request);
    response.json({
      authenticated: true,
      address: session.address,
      expiresAt: session.expiresAt,
      agentConfig: getPublicAgentConfig(token)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "未登录";
    response.status(401).json({ authenticated: false, message });
  }
});

app.post("/auth/logout", (request, response) => {
  const token = getBearerToken(request.headers.authorization);
  if (token) {
    clearAgentConfig(token);
    removeSession(token);
  }

  response.json({ success: true });
});

const agentConfigSchema = z.object({
  provider: z.literal("openai-compatible"),
  model: z.string().trim().min(1, "模型不能为空"),
  apiKey: z.string().trim().min(1, "API Key 不能为空"),
  baseUrl: z.string().trim().url("Base URL 格式不正确").optional().or(z.literal("")),
  customPrompt: z.string().trim().max(1200, "自定义 Prompt 不能超过 1200 个字符").optional().or(z.literal(""))
});

app.get("/agent/config", (request, response) => {
  try {
    const { token } = requireSession(request);
    response.json(getPublicAgentConfig(token));
  } catch (error) {
    const message = error instanceof Error ? error.message : "获取 Agent 配置失败";
    response.status(401).json({ message });
  }
});

app.post("/agent/config", (request, response) => {
  try {
    const { token } = requireSession(request);
    const payload = agentConfigSchema.parse(request.body);
    saveAgentConfig(token, {
      provider: payload.provider,
      model: payload.model,
      apiKey: payload.apiKey,
      baseUrl: payload.baseUrl || undefined,
      customPrompt: payload.customPrompt || undefined
    });
    response.json(getPublicAgentConfig(token));
  } catch (error) {
    const message = error instanceof Error ? error.message : "保存 Agent 配置失败";
    response.status(400).json({ message });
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

app.post("/generate-reading", async (request, response) => {
  try {
    const { token } = requireSession(request);
    const clientKey = token;
    if (isRateLimited(clientKey)) {
      response.status(429).json({ message: "AI 解读请求过于频繁，请稍后再试" });
      return;
    }

    const payload = generateReadingSchema.parse(request.body);
    const agentConfig = getAgentConfig(token);

    if (!agentConfig) {
      response.status(400).json({ message: "请先完成 Agent 配置后再开始占卜" });
      return;
    }

    const text = await createAgentReading(agentConfig, payload.cards, payload.question);
    response.json({ text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成解读失败";
    response.status(400).json({ message });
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
});
