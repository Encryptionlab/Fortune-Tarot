import type { FormEvent } from "react";
import {
  ApiError,
  anchorReadingProof,
  chatBeforeDraw,
  confirmReadingProofSignature,
  createAuthChallenge,
  fetchCurrentUser,
  fetchProofDetail,
  generateFallbackReading,
  generateReading,
  logout,
  prepareReadingProof,
  saveAgentConfig,
  verifyAuth,
  verifyReadingProof
} from "../lib/api";
import { buildFreeReading, drawThreeCards } from "../lib/tarot";
import { connectWallet, signMessage } from "../lib/wallet";
import { CHAT_CONFIG_GUIDE_MESSAGE, CHAT_GUIDE_PREFIX, CHAT_WALLET_GUIDE_MESSAGE, containsDisallowedSystemOverride, getFlowStageRank, isRateLimitError, isSessionExpiredError, mapApiErrorToUserMessage, resolvePath, SESSION_STORAGE_KEY, frameworkTemplates, buildCompiledPrompt } from "../lib/appHelpers";
import type { AgentChatMessage, AgentConfigForm, FlowStage } from "../types/tarot";
import type { AppPath } from "../types/app";

type Params = {
  currentPage: any;
  setCurrentPage: any;
  homeView: any;
  setHomeView: any;
  sessionToken: string;
  setSessionToken: any;
  walletAddress: string;
  setWalletAddress: any;
  agentConfig: any;
  setAgentConfig: any;
  agentForm: AgentConfigForm;
  setAgentForm: any;
  advancedModeEnabled: boolean;
  setAdvancedModeEnabled: any;
  setAdvancedConfigDisabled: any;
  setStatus: any;
  setFlowStage: any;
  setRecoveryHint: any;
  setRateLimitUntil: any;
  setRetryCountdownSec: any;
  setToast: any;
  setLoggingIn: any;
  setSavingConfig: any;
  setGenerating: any;
  setReadingStage: any;
  setProofLoading: any;
  setProofDetailLoading: any;
  setAnchorLoading: any;
  setHasTriggeredFormalReading: any;
  setProofState: any;
  setProofDetailVisible: any;
  setProofSigningPhase: any;
  setChatHistory: any;
  chatHistory: AgentChatMessage[];
  setSummaryDraft: any;
  setSuggestedNextPrompt: any;
  setReadyToDraw: any;
  setQuestion: any;
  question: string;
  setChatLoading: any;
  readyToDraw: boolean;
  setCards: any;
  setAiReading: any;
  setFreeReading: any;
  cards: any[];
  effectiveQuestionForReading: string | undefined;
  retryCountdownSec: number;
  isRateLimited: boolean;
  canEnterReading: boolean;
  canEnterProof: boolean;
  hasTriggeredFormalReading: boolean;
  generating: boolean;
  aiReading: string;
  proofState: any;
  flowStage: FlowStage;
  anchorForm: { chainId: string; txHash: string; explorerUrl: string };
  providerPresets: Array<{ value: AgentConfigForm["provider"]; defaultBaseUrl: string }>;
};

export function useTarotAppActions(p: Params) {
  const showErrorToast = (message: string) => {
    p.setToast({ message, visible: true });
  };

  const navigate = (path: AppPath) => {
    if (path === "/reading" && !p.canEnterReading) {
      p.setStatus("请先完成登录、Agent 配置、抽牌和基础解读后，再进入解读页。");
      return;
    }
    if (path === "/proof" && !p.canEnterProof) {
      p.setStatus("请先在解读页完成 proof 验证，再进入验证结果页。");
      return;
    }
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    p.setCurrentPage(resolvePath(path));
    if (path !== "/") {
      p.setHomeView("landing");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const triggerRateLimit = (seconds = 30) => {
    const until = Date.now() + seconds * 1000;
    p.setRateLimitUntil(until);
    p.setRetryCountdownSec(seconds);
    p.setRecoveryHint("rate_limited");
    p.setStatus(`请求过于频繁，请在 ${seconds} 秒后重试。`);
  };

  const applyUserProfile = (me: Awaited<ReturnType<typeof fetchCurrentUser>>) => {
    if (!me.authenticated || !me.address) {
      throw new Error(me.message || "登录状态已失效");
    }
    p.setWalletAddress(me.address);
    p.setAgentConfig(me.agentConfig ?? null);
    p.setAgentForm((current: AgentConfigForm) => ({
      ...current,
      provider: me.agentConfig?.provider || current.provider,
      model: me.agentConfig?.model || current.model,
      baseUrl: me.agentConfig?.baseUrl || current.baseUrl || "",
      customPrompt: me.agentConfig?.customPrompt || "",
      customFramework: me.agentConfig?.customFramework || "",
      strategy: {
        tone: me.agentConfig?.strategy?.tone || current.strategy?.tone,
        depth: me.agentConfig?.strategy?.depth || current.strategy?.depth,
        proofPolicy: me.agentConfig?.strategy?.proofPolicy || current.strategy?.proofPolicy,
        temperature: me.agentConfig?.strategy?.temperature ?? current.strategy?.temperature,
        maxTokens: me.agentConfig?.strategy?.maxTokens ?? current.strategy?.maxTokens
      }
    }));
    p.setAdvancedConfigDisabled(false);
    p.setFlowStage("AUTHENTICATED");
    p.setStatus(me.agentConfig?.configured ? "已恢复登录状态，可直接开始占卜。" : "已恢复登录状态，请先完成 Agent 配置。");
  };

  const handleSessionExpired = (error: unknown) => {
    if (!isSessionExpiredError(error)) {
      return false;
    }
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    p.setSessionToken("");
    p.setWalletAddress("");
    p.setAgentConfig(null);
    p.setAiReading("");
    p.setProofState(null);
    p.setProofDetailVisible(false);
    p.setProofSigningPhase("idle");
    p.setFlowStage("INIT");
    p.setHasTriggeredFormalReading(false);
    p.setChatHistory([]);
    p.setSummaryDraft("");
    p.setSuggestedNextPrompt("");
    p.setReadyToDraw(false);
    p.setRateLimitUntil(null);
    p.setRetryCountdownSec(0);
    p.setRecoveryHint("session_expired");
    navigate("/");
    p.setStatus("登录状态已过期，请重新登录后继续。");
    return true;
  };

  const upsertChatGuideMessage = (message: string) => {
    p.setChatHistory((current: AgentChatMessage[]) => {
      if (current.length === 0) return [{ role: "assistant", content: message }];
      const last = current[current.length - 1];
      if (last.role === "assistant" && last.content.startsWith(CHAT_GUIDE_PREFIX)) {
        return [...current.slice(0, -1), { role: "assistant", content: message }];
      }
      return [...current, { role: "assistant", content: message }];
    });
  };

  const applyProviderPreset = (provider: AgentConfigForm["provider"]) => {
    const preset = p.providerPresets.find((item) => item.value === provider);
    p.setAgentForm((current: AgentConfigForm) => ({
      ...current,
      provider,
      baseUrl: preset?.defaultBaseUrl ?? current.baseUrl
    }));
  };

  const downgradeToBasicMode = (message?: string) => {
    p.setAdvancedConfigDisabled(true);
    p.setAdvancedModeEnabled(false);
    p.setAgentForm((current: AgentConfigForm) => ({
      ...current,
      provider: "openai-compatible",
      customFramework: "",
      strategy: {
        tone: undefined,
        depth: undefined,
        proofPolicy: undefined,
        temperature: undefined,
        maxTokens: undefined
      }
    }));
    if (message) p.setStatus(message);
  };

  const onLogin = async () => {
    try {
      p.setLoggingIn(true);
      p.setStatus("正在连接钱包并发起签名登录...");
      const address = await connectWallet();
      const challenge = await createAuthChallenge(address);
      const signature = await signMessage(challenge.message);
      const session = await verifyAuth(address, signature);
      window.localStorage.setItem(SESSION_STORAGE_KEY, session.token);
      p.setSessionToken(session.token);
      p.setChatHistory([]);
      p.setSummaryDraft("");
      p.setSuggestedNextPrompt("");
      p.setReadyToDraw(false);
      p.setRecoveryHint("none");
      const me = await fetchCurrentUser(session.token);
      applyUserProfile(me);
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setFlowStage("FAILED");
      showErrorToast(mapApiErrorToUserMessage(error));
    } finally {
      p.setLoggingIn(false);
    }
  };

  const onLogout = async () => {
    if (!p.sessionToken) return;
    try {
      await logout(p.sessionToken);
    } catch {}
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    p.setSessionToken("");
    p.setWalletAddress("");
    p.setAgentConfig(null);
    p.setAiReading("");
    p.setReadingStage("pending");
    p.setProofState(null);
    p.setProofDetailVisible(false);
    p.setProofSigningPhase("idle");
    p.setFlowStage("INIT");
    p.setChatHistory([]);
    p.setSummaryDraft("");
    p.setSuggestedNextPrompt("");
    p.setReadyToDraw(false);
    p.setRecoveryHint("none");
    p.setHasTriggeredFormalReading(false);
    p.setStatus("已退出登录。");
    navigate("/");
  };

  const onSaveAgentConfig = async () => {
    if (!p.sessionToken) {
      p.setStatus("请先登录钱包。");
      return;
    }
    try {
      p.setSavingConfig(true);
      p.setStatus("正在保存 Agent 配置...");
      if (!p.agentForm.model.trim()) {
        p.setStatus("模型名称不能为空。");
        return;
      }
      if (containsDisallowedSystemOverride(p.agentForm.customPrompt || "") || containsDisallowedSystemOverride(p.agentForm.customFramework || "")) {
        p.setStatus("检测到不允许的系统覆盖类指令，请调整高级配置后再保存。");
        return;
      }
      const safeTemperature = p.advancedModeEnabled ? p.agentForm.strategy?.temperature : undefined;
      const safeMaxTokens = p.advancedModeEnabled ? p.agentForm.strategy?.maxTokens : undefined;
      if (typeof safeTemperature === "number" && (safeTemperature < 0 || safeTemperature > 2)) {
        p.setStatus("temperature 需要在 0 到 2 之间。");
        return;
      }
      if (typeof safeMaxTokens === "number" && (safeMaxTokens < 256 || safeMaxTokens > 4000)) {
        p.setStatus("maxTokens 需要在 256 到 4000 之间。");
        return;
      }
      const formForSave: AgentConfigForm = p.advancedModeEnabled
        ? p.agentForm
        : { ...p.agentForm, strategy: { tone: undefined, depth: undefined, proofPolicy: undefined, temperature: undefined, maxTokens: undefined } };
      const compiledPrompt = buildCompiledPrompt(formForSave);
      const saved = await saveAgentConfig(p.sessionToken, {
        ...formForSave,
        customPrompt: compiledPrompt,
        customFramework: (formForSave.customFramework || "").trim(),
        baseUrl: (formForSave.baseUrl || "").trim(),
        strategy: {
          tone: formForSave.strategy?.tone,
          depth: formForSave.strategy?.depth,
          proofPolicy: formForSave.strategy?.proofPolicy,
          temperature: safeTemperature,
          maxTokens: safeMaxTokens
        }
      });
      p.setAgentConfig(saved);
      p.setAgentForm((current: AgentConfigForm) => ({ ...current, apiKey: "" }));
      p.setAdvancedConfigDisabled(false);
      p.setRecoveryHint("none");
      p.setStatus("Agent 配置已保存，现在可以开始占卜测试。");
      navigate("/");
      p.setHomeView("workbench");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (error instanceof ApiError && error.code === "AGENT_CONFIG_ADVANCED_DISABLED") {
        downgradeToBasicMode(mapApiErrorToUserMessage(error));
        return;
      }
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setFlowStage("FAILED");
      showErrorToast(mapApiErrorToUserMessage(error));
    } finally {
      p.setSavingConfig(false);
    }
  };

  const onChatWithAgent = async () => {
    if (p.isRateLimited) {
      p.setStatus(`请求过于频繁，请在 ${p.retryCountdownSec} 秒后重试。`);
      return;
    }
    const input = p.question.trim();
    if (!input) {
      p.setStatus("请先输入你的问题或补充信息。");
      return;
    }
    if (!p.sessionToken) {
      p.setQuestion("");
      p.setChatHistory((current: AgentChatMessage[]) => [...current, { role: "user", content: input }]);
      upsertChatGuideMessage(CHAT_WALLET_GUIDE_MESSAGE);
      p.setStatus("请先连接钱包后继续对话。");
      return;
    }
    if (!p.agentConfig?.configured) {
      p.setQuestion("");
      p.setChatHistory((current: AgentChatMessage[]) => [...current, { role: "user", content: input }]);
      upsertChatGuideMessage(CHAT_CONFIG_GUIDE_MESSAGE);
      p.setStatus("请先完成 Agent 配置后继续对话。");
      return;
    }
    try {
      p.setChatLoading(true);
      p.setStatus("Agent 正在帮你理清问题...");
      p.setQuestion("");
      const historyForRequest: AgentChatMessage[] = [...p.chatHistory, { role: "user", content: input }];
      p.setChatHistory([...historyForRequest, { role: "assistant", content: "AI 正在思考..." }]);
      const result = await chatBeforeDraw(p.sessionToken, input, historyForRequest);
      p.setChatHistory([...historyForRequest, { role: "assistant", content: result.reply }]);
      p.setSummaryDraft(result.summaryDraft || "");
      p.setReadyToDraw(result.readyToDraw);
      p.setSuggestedNextPrompt(result.suggestedNextPrompt || "");
      p.setStatus(result.readyToDraw ? "问题已理清。你现在可以开始抽牌，也可以继续补充。" : "我还在帮你澄清问题。你可以继续聊，或直接选择跳过确认开始抽牌。");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setChatHistory((current: AgentChatMessage[]) => current.filter((item) => item.content !== "AI 正在思考..."));
      p.setFlowStage("FAILED");
      showErrorToast(mapApiErrorToUserMessage(error));
    } finally {
      p.setChatLoading(false);
    }
  };

  const onChatComposerSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onChatWithAgent();
  };

  const onDraw = async (skipGate = false) => {
    if (p.isRateLimited) {
      p.setStatus(`请求过于频繁，请在 ${p.retryCountdownSec} 秒后重试。`);
      return;
    }
    if (!p.readyToDraw && !skipGate) {
      p.setStatus("请先与 Agent 理清问题，或点击“直接抽牌（跳过确认）”。");
      return;
    }
    const drawnCards = drawThreeCards();
    p.setAiReading("");
    p.setCards(drawnCards);
    p.setReadingStage("pending");
    p.setProofState(null);
    p.setProofDetailVisible(false);
    p.setProofSigningPhase("idle");
    p.setRecoveryHint("none");
    p.setHasTriggeredFormalReading(false);
    p.setStatus("三张牌已抽出，正在生成基础解读...");
    try {
      const text = await generateFallbackReading(drawnCards, p.effectiveQuestionForReading);
      p.setFreeReading(text || buildFreeReading(drawnCards));
      p.setRecoveryHint("none");
      p.setStatus("基础解读已生成。现在可点击“前往解读页”触发正式解读。");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setFlowStage("FAILED");
      p.setReadingStage("failed");
      p.setFreeReading(buildFreeReading(drawnCards));
      showErrorToast(mapApiErrorToUserMessage(error));
    }
  };

  const generateFormalReading = async () => {
    if (p.isRateLimited) {
      p.setHasTriggeredFormalReading(false);
      p.setStatus(`请求过于频繁，请在 ${p.retryCountdownSec} 秒后自动重试正式解读。`);
      return;
    }
    if (!p.sessionToken) {
      p.setStatus("请先登录钱包。");
      return;
    }
    if (!p.agentConfig?.configured) {
      p.setStatus("请先完成 Agent 配置。");
      return;
    }
    if (p.cards.length !== 3) {
      p.setStatus("请先抽三张牌。");
      return;
    }
    try {
      p.setGenerating(true);
      p.setReadingStage("running");
      p.setStatus("Agent 正在执行第 3 步：生成正式解读...");
      const text = await generateReading(p.cards as any, p.effectiveQuestionForReading, p.sessionToken);
      p.setAiReading(text);
      p.setReadingStage("done");
      p.setFlowStage("READING_GENERATED");
      p.setRecoveryHint("none");
      p.setStatus("正式解读已生成，可在解读页查看完整内容。");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setFlowStage("FAILED");
      p.setReadingStage("failed");
      showErrorToast(mapApiErrorToUserMessage(error));
    } finally {
      p.setGenerating(false);
    }
  };

  const openWorkbench = () => {
    if (p.currentPage !== "home") navigate("/");
    p.setHomeView("workbench");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onCopyReading = async () => {
    if (!p.aiReading) {
      showErrorToast("正式解读尚未生成，当前不可复制。");
      return;
    }
    try {
      await navigator.clipboard.writeText(p.aiReading);
      p.setStatus("解读内容已复制。");
    } catch {
      showErrorToast("复制失败，请手动复制。");
    }
  };

  const onCopyProofSummary = async () => {
    if (!p.proofState?.proofId) {
      showErrorToast("暂无可复制的 proof 摘要。");
      return;
    }
    const summary = [
      `ProofID: ${p.proofState.proofId || "-"}`,
      `TextHash: ${p.proofState.textHash || "-"}`,
      `HashMatched: ${typeof p.proofState.hashMatched === "boolean" ? p.proofState.hashMatched : "-"}`,
      `SignatureMatched: ${typeof p.proofState.signatureMatched === "boolean" ? p.proofState.signatureMatched : "-"}`,
      `Anchored: ${typeof p.proofState.onchainAnchored === "boolean" ? p.proofState.onchainAnchored : "-"}`
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      p.setStatus("证明摘要已复制。");
    } catch {
      showErrorToast("复制失败，请手动复制。");
    }
  };

  const onVerifyReading = async () => {
    if (p.isRateLimited) {
      p.setStatus(`请求过于频繁，请在 ${p.retryCountdownSec} 秒后重试。`);
      return;
    }
    if (!p.aiReading) {
      p.setStatus("请先生成正式解读后再进行 proof 验证。");
      return;
    }
    if (!p.sessionToken) {
      p.setStatus("请先登录钱包后再进行 proof 验证。");
      return;
    }
    try {
      p.setProofLoading(true);
      p.setProofDetailVisible(false);
      p.setProofSigningPhase("idle");
      p.setRecoveryHint("none");
      p.setStatus("正在生成可验证证明...");
      const prepared = await prepareReadingProof(p.sessionToken, { text: p.aiReading });
      p.setProofState({
        proofId: prepared.proofId,
        readingId: prepared.readingId,
        status: prepared.status,
        textHash: prepared.textHash,
        walletAddress: prepared.walletAddress,
        timestamp: prepared.timestamp,
        message: prepared.message
      });
      p.setFlowStage("PROOF_PREPARED");
      p.setProofSigningPhase("awaiting-signature");
      p.setStatus("请在钱包中确认签名...");
      let signature = "";
      try {
        signature = await signMessage(prepared.message);
      } catch {
        p.setProofSigningPhase("failed");
        p.setRecoveryHint("signing_failed");
        showErrorToast("签名失败，请在钱包中确认后重试。");
        return;
      }
      const signed = await confirmReadingProofSignature(prepared.proofId, signature);
      p.setProofState((current: any) => ({
        ...current,
        proofId: signed.proofId,
        status: signed.status,
        textHash: signed.textHash,
        walletAddress: signed.walletAddress,
        timestamp: signed.timestamp,
        signature: signed.signature
      }));
      p.setFlowStage("PROOF_SIGNED");
      p.setProofSigningPhase("idle");
      p.setRecoveryHint("none");
      p.setStatus("正在校验证明一致性...");
      const verified = await verifyReadingProof(prepared.proofId, p.aiReading);
      p.setProofState((current: any) => ({
        ...current,
        proofId: verified.proofId,
        status: verified.status,
        textHash: verified.textHash,
        walletAddress: verified.walletAddress,
        timestamp: verified.timestamp,
        signature: verified.signature ?? current?.signature,
        hashMatched: verified.hashMatched,
        signatureMatched: verified.signatureMatched,
        onchainAnchored: verified.onchainAnchored,
        chainId: verified.chainId,
        txHash: verified.txHash,
        explorerUrl: verified.explorerUrl
      }));
      p.setFlowStage(verified.onchainAnchored ? "PROOF_ANCHORED" : "PROOF_VERIFIED");
      p.setStatus(verified.hashMatched && verified.signatureMatched ? "proof 验证通过：文本哈希和签名均匹配。" : "proof 验证已完成：存在不匹配项，请检查当前文本或钱包签名。");
      navigate("/proof");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      const mapped = mapApiErrorToUserMessage(error);
      if (mapped.includes("归属地址不一致")) {
        p.setProofSigningPhase("failed");
        p.setRecoveryHint("address_mismatch");
      } else if (mapped.includes("签名")) {
        p.setProofSigningPhase("failed");
        p.setRecoveryHint("signing_failed");
      }
      showErrorToast(mapped);
    } finally {
      p.setProofLoading(false);
    }
  };

  const onFetchProofDetail = async () => {
    if (p.isRateLimited) {
      p.setStatus(`请求过于频繁，请在 ${p.retryCountdownSec} 秒后重试。`);
      return;
    }
    if (!p.proofState?.proofId) {
      p.setStatus("请先生成可验证证明。");
      return;
    }
    try {
      p.setProofDetailLoading(true);
      p.setStatus("正在整理验证证据详情...");
      const detail = await fetchProofDetail(p.proofState.proofId);
      p.setProofState((current: any) => ({
        ...current,
        proofId: detail.proofId,
        readingId: detail.readingId,
        status: detail.status,
        textHash: detail.textHash,
        walletAddress: detail.walletAddress,
        timestamp: detail.timestamp,
        message: detail.message,
        signature: detail.signature,
        chainId: detail.chainId,
        txHash: detail.txHash,
        explorerUrl: detail.explorerUrl,
        anchoredAt: detail.anchoredAt,
        onchainAnchored: Boolean(detail.chainId && detail.txHash)
      }));
      const detailStage: FlowStage = detail.status === "anchored" ? "PROOF_ANCHORED" : detail.status === "signed" ? "PROOF_SIGNED" : "PROOF_PREPARED";
      p.setFlowStage((current: FlowStage) => (getFlowStageRank(detailStage) > getFlowStageRank(current) ? detailStage : current));
      p.setProofDetailVisible(true);
      p.setRecoveryHint("none");
      p.setStatus("Proof 详情已加载。");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setFlowStage("FAILED");
      showErrorToast(mapApiErrorToUserMessage(error));
    } finally {
      p.setProofDetailLoading(false);
    }
  };

  const onAnchorProof = async () => {
    if (p.isRateLimited) {
      p.setStatus(`请求过于频繁，请在 ${p.retryCountdownSec} 秒后重试。`);
      return;
    }
    if (!p.proofState?.proofId) {
      p.setStatus("请先生成并签名可验证证明。");
      return;
    }
    if (p.flowStage !== "PROOF_SIGNED" && p.flowStage !== "PROOF_VERIFIED") {
      p.setStatus("仅在 Proof 已签名或已验证后，才能登记链上锚点。");
      return;
    }
    const chainId = Number(p.anchorForm.chainId);
    if (!Number.isInteger(chainId) || chainId <= 0) {
      p.setStatus("链上网络 ID 格式不正确，请输入正整数。");
      return;
    }
    if (!p.anchorForm.txHash.trim()) {
      p.setStatus("请填写链上交易哈希后再登记锚点。");
      return;
    }
    try {
      p.setAnchorLoading(true);
      p.setStatus("正在登记链上锚点...");
      const anchored = await anchorReadingProof({
        proofId: p.proofState.proofId,
        chainId,
        txHash: p.anchorForm.txHash.trim(),
        explorerUrl: p.anchorForm.explorerUrl.trim() || undefined
      });
      p.setProofState((current: any) => ({
        ...current,
        proofId: anchored.proofId,
        status: anchored.status,
        chainId: anchored.chainId,
        txHash: anchored.txHash,
        explorerUrl: anchored.explorerUrl,
        anchoredAt: anchored.anchoredAt,
        onchainAnchored: true
      }));
      p.setFlowStage("PROOF_ANCHORED");
      p.setRecoveryHint("none");
      p.setStatus("链上锚点登记成功。");
    } catch (error) {
      if (handleSessionExpired(error)) return;
      if (isRateLimitError(error)) {
        triggerRateLimit();
        return;
      }
      p.setFlowStage("FAILED");
      showErrorToast(mapApiErrorToUserMessage(error));
    } finally {
      p.setAnchorLoading(false);
    }
  };

  return {
    applyUserProfile,
    handleSessionExpired,
    triggerRateLimit,
    navigate,
    applyProviderPreset,
    onLogin,
    onLogout,
    onSaveAgentConfig,
    onChatWithAgent,
    onChatComposerSubmit,
    onDraw,
    generateFormalReading,
    openWorkbench,
    onCopyReading,
    onCopyProofSummary,
    onVerifyReading,
    onFetchProofDetail,
    onAnchorProof,
    showErrorToast
  };
}
