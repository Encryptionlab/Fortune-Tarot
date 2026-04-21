import { useState } from "react";
import type { FlowStage } from "../types/tarot";
import type { RecoveryHintKind, ToastState } from "../types/app";

export function useAuthSession() {
  const [status, setStatus] = useState("请先登录钱包并配置 Agent，再开始占卜。");
  const [sessionToken, setSessionToken] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [flowStage, setFlowStage] = useState<FlowStage>("INIT");
  const [recoveryHint, setRecoveryHint] = useState<RecoveryHintKind>("none");
  const [rateLimitUntil, setRateLimitUntil] = useState<number | null>(null);
  const [retryCountdownSec, setRetryCountdownSec] = useState(0);
  const [toast, setToast] = useState<ToastState>({ message: "", visible: false });

  return {
    status,
    setStatus,
    sessionToken,
    setSessionToken,
    walletAddress,
    setWalletAddress,
    loggingIn,
    setLoggingIn,
    flowStage,
    setFlowStage,
    recoveryHint,
    setRecoveryHint,
    rateLimitUntil,
    setRateLimitUntil,
    retryCountdownSec,
    setRetryCountdownSec,
    toast,
    setToast
  };
}
