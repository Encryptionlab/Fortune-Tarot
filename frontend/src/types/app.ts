import type { FlowStage } from "./tarot";

export type Page = "home" | "agent" | "reading" | "proof" | "web3" | "web3Reading";
export type AppPath = "/" | "/agent" | "/reading" | "/proof" | "/web3" | "/web3/reading";
export type ProofSigningPhase = "idle" | "awaiting-signature" | "failed";
export type AgentStepState = "pending" | "running" | "done" | "failed";
export type ReadingStage = "pending" | "running" | "done" | "failed";
export type RecoveryHintKind = "none" | "session_expired" | "rate_limited" | "signing_failed" | "address_mismatch";

export type ToastState = { message: string; visible: boolean };

export type RecoveryHintContent = Record<Exclude<RecoveryHintKind, "none">, { title: string; desc: string; action?: string }>;

export type FlowRank = Record<FlowStage, number>;
