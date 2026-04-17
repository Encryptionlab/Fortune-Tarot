import { randomBytes } from "node:crypto";
import { verifyMessage } from "ethers";

const challenges = new Map<string, { message: string; expiresAt: number }>();
const sessions = new Map<string, { address: string; expiresAt: number }>();

function getChallengeTtlMs() {
  const minutes = Number(process.env.AUTH_CHALLENGE_TTL_MINUTES || "10");
  return minutes * 60_000;
}

function getSessionTtlMs() {
  const hours = Number(process.env.AUTH_SESSION_TTL_HOURS || "24");
  return hours * 60 * 60_000;
}

function cleanupExpired() {
  const now = Date.now();

  for (const [address, challenge] of challenges.entries()) {
    if (challenge.expiresAt <= now) {
      challenges.delete(address);
    }
  }

  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
    }
  }
}

export function isLoginRequiredForPayment() {
  return process.env.REQUIRE_LOGIN_FOR_PAYMENT !== "false";
}

export function createAuthChallenge(address: string) {
  cleanupExpired();

  const normalizedAddress = address.toLowerCase();
  const nonce = randomBytes(16).toString("hex");
  const issuedAt = new Date().toISOString();
  const message = [
    "Fortune Tarot 登录验证",
    `地址: ${address}`,
    `Nonce: ${nonce}`,
    `时间: ${issuedAt}`,
    "签名此消息即表示你正在登录 Fortune Tarot。"
  ].join("\n");

  const expiresAt = Date.now() + getChallengeTtlMs();
  challenges.set(normalizedAddress, { message, expiresAt });

  return {
    message,
    expiresAt
  };
}

export function verifyAuthSignature(params: { address: string; signature: string }) {
  cleanupExpired();

  const normalizedAddress = params.address.toLowerCase();
  const challenge = challenges.get(normalizedAddress);

  if (!challenge) {
    throw new Error("登录挑战不存在或已过期，请重新发起登录");
  }

  const recoveredAddress = verifyMessage(challenge.message, params.signature).toLowerCase();
  if (recoveredAddress !== normalizedAddress) {
    throw new Error("签名验证失败，钱包地址与签名不匹配");
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + getSessionTtlMs();

  sessions.set(token, {
    address: params.address,
    expiresAt
  });
  challenges.delete(normalizedAddress);

  return {
    token,
    address: params.address,
    expiresAt
  };
}

export function getSessionFromToken(token: string) {
  cleanupExpired();
  return sessions.get(token) ?? null;
}

export function removeSession(token: string) {
  sessions.delete(token);
}
