import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  anchorReadingProof,
  chatBeforeDraw,
  confirmReadingProofSignature,
  createAuthChallenge,
  fetchAppConfig,
  fetchProofDetail,
  fetchTokenIntel,
  fetchCurrentUser,
  generateFallbackReading,
  generateReading,
  generateTokenReading,
  logout,
  prepareReadingProof,
  saveAgentConfig,
  verifyReadingProof,
  verifyAuth
} from "./lib/api";
import { buildFreeReading, drawThreeCards } from "./lib/tarot";
import { connectWallet, signMessage } from "./lib/wallet";
import type {
  AgentChatMessage,
  AgentConfigForm,
  AppRuntimeConfig,
  FlowStage,
  TokenIntel,
  Web3ChatMessage,
  Web3ReadingContext
} from "./types/tarot";
import type { AgentStepState, AppPath, Page, ProofSigningPhase, RecoveryHintContent } from "./types/app";
import {
  AGENT_LOADING_MESSAGE,
  CHAT_CONFIG_GUIDE_MESSAGE,
  CHAT_GUIDE_PREFIX,
  CHAT_WALLET_GUIDE_MESSAGE,
  SESSION_STORAGE_KEY,
  WORKBENCH_WELCOME_MESSAGE,
  buildCompiledPrompt,
  containsDisallowedSystemOverride,
  frameworkTemplates,
  getFlowStageRank,
  initialAgentForm,
  isRateLimitError,
  isSessionExpiredError,
  mapApiErrorToUserMessage,
  providerPresets,
  resolvePath,
  socialLinks
} from "./lib/appHelpers";
import { useAuthSession } from "./hooks/useAuthSession";
import { useChatBeforeDraw } from "./hooks/useChatBeforeDraw";
import { useProofFlow } from "./hooks/useProofFlow";
import { useAgentConfigForm } from "./hooks/useAgentConfigForm";
import { useTarotAppActions } from "./hooks/useTarotAppActions";
import { LandingPage, HomeWorkbenchPage } from "./pages/HomeWorkbenchPage";
import { AgentConfigPage } from "./pages/AgentConfigPage";
import { ReadingPage } from "./pages/ReadingPage";
import { ProofPage } from "./pages/ProofPage";
import { Web3HomePage } from "./pages/Web3HomePage";
import { Web3ReadingPage } from "./pages/Web3ReadingPage";

function App() {
  const chatThreadRef = useRef<HTMLDivElement | null>(null);
  const WEB3_READING_CONTEXT_KEY = "fortune-tarot-web3-reading-context";

  const [currentPage, setCurrentPage] = useState<Page>(() => resolvePath(window.location.pathname));
  const [runtimeConfig, setRuntimeConfig] = useState<AppRuntimeConfig | null>(null);
  const [web3ChatInput, setWeb3ChatInput] = useState("");
  const [web3ChatHistory, setWeb3ChatHistory] = useState<Web3ChatMessage[]>([
    { role: "assistant", content: "你好，今天怎么样？你感兴趣哪个代币呀，把 CA 给我，我帮你测一下。" }
  ]);
  const [web3ChatLoading, setWeb3ChatLoading] = useState(false);
  const [web3IntelLoading, setWeb3IntelLoading] = useState(false);
  const [web3ExpandedIntelIndex, setWeb3ExpandedIntelIndex] = useState<number | null>(null);
  const [web3TokenCA, setWeb3TokenCA] = useState("");
  const [web3TokenIntel, setWeb3TokenIntel] = useState<TokenIntel | null>(null);
  const [web3ReadingContext, setWeb3ReadingContext] = useState<Web3ReadingContext | null>(null);
  const {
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
  } = useAuthSession();
  const {
    homeView,
    setHomeView,
    cards,
    setCards,
    question,
    setQuestion,
    chatHistory,
    setChatHistory,
    chatLoading,
    setChatLoading,
    readyToDraw,
    setReadyToDraw,
    summaryDraft,
    setSummaryDraft,
    suggestedNextPrompt,
    setSuggestedNextPrompt,
    freeReading,
    setFreeReading,
    aiReading,
    setAiReading,
    generating,
    setGenerating,
    readingStage,
    setReadingStage,
    hasTriggeredFormalReading,
    setHasTriggeredFormalReading,
    showAgentNarrative,
    setShowAgentNarrative
  } = useChatBeforeDraw();
  const {
    agentConfig,
    setAgentConfig,
    agentForm,
    setAgentForm,
    advancedModeEnabled,
    setAdvancedModeEnabled,
    selectedFrameworkTemplate,
    setSelectedFrameworkTemplate,
    advancedConfigDisabled,
    setAdvancedConfigDisabled,
    agentConfigSummaryVisible,
    setAgentConfigSummaryVisible,
    savingConfig,
    setSavingConfig
  } = useAgentConfigForm(initialAgentForm);
  const {
    proofLoading,
    setProofLoading,
    proofDetailLoading,
    setProofDetailLoading,
    anchorLoading,
    setAnchorLoading,
    proofState,
    setProofState,
    proofDetailVisible,
    setProofDetailVisible,
    anchorForm,
    setAnchorForm
  } = useProofFlow();
  const [, setProofSigningPhase] = useState<ProofSigningPhase>("idle");

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(resolvePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: "auto" });
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!chatThreadRef.current) {
      return;
    }
    chatThreadRef.current.scrollTop = chatThreadRef.current.scrollHeight;
  }, [chatHistory, chatLoading, web3ChatHistory, web3ChatLoading]);

  useEffect(() => {
    if (currentPage === "home" && homeView === "workbench" && chatHistory.length === 0) {
      setChatHistory([{ role: "assistant", content: WORKBENCH_WELCOME_MESSAGE }]);
    }
  }, [currentPage, homeView, chatHistory.length]);

  useEffect(() => {
    if (!toast.visible) {
      return;
    }
    const timer = window.setTimeout(() => {
      setToast((current) => ({ ...current, visible: false }));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [toast.visible]);

  useEffect(() => {
    fetchAppConfig()
      .then((cfg) => setRuntimeConfig(cfg))
      .catch(() => {
        // ignore config bootstrap error
      });

    try {
      const raw = window.sessionStorage.getItem(WEB3_READING_CONTEXT_KEY);
      if (raw) {
        setWeb3ReadingContext(JSON.parse(raw) as Web3ReadingContext);
      }
    } catch {
      // ignore bad cache
    }
  }, []);

  useEffect(() => {
    if (sessionToken) {
      return;
    }
    setWeb3TokenCA("");
    setWeb3TokenIntel(null);
    updateWeb3ReadingContext(null);
  }, [sessionToken]);

  useEffect(() => {
    const savedToken = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!savedToken) {
      return;
    }

    setSessionToken(savedToken);
    fetchCurrentUser(savedToken)
      .then((me) => {
        applyUserProfile(me);
      })
      .catch((error: unknown) => {
        if (handleSessionExpired(error)) {
          return;
        }
        if (isRateLimitError(error)) {
          triggerRateLimit();
          return;
        }
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        setSessionToken("");
        setFlowStage("FAILED");
        showErrorToast(mapApiErrorToUserMessage(error));
      });
  }, []);

  const effectiveQuestionForReading = (summaryDraft || question).trim() || undefined;
  const canTriggerFormalReading = Boolean(sessionToken && agentConfig?.configured && cards.length === 3 && freeReading);
  const canEnterReading = canTriggerFormalReading;
  const canEnterProof = Boolean(proofState?.proofId);
  const isRateLimited = retryCountdownSec > 0;
  const canDrawNow = readyToDraw;
  const hasUserSentFirstMessage = chatHistory.some((item) => item.role === "user");
  const inputPlaceholder = hasUserSentFirstMessage ? "" : "例如：我现在适合换工作吗？我更关注 3 个月内的变化。";
  const hasVerifiedProof = Boolean(
    proofState?.proofId &&
      (flowStage === "PROOF_VERIFIED" ||
        flowStage === "PROOF_ANCHORED" ||
        typeof proofState.hashMatched === "boolean" ||
        typeof proofState.signatureMatched === "boolean")
  );

  const {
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
  } = useTarotAppActions({
    currentPage,
    setCurrentPage,
    homeView,
    setHomeView,
    sessionToken,
    setSessionToken,
    walletAddress,
    setWalletAddress,
    agentConfig,
    setAgentConfig,
    agentForm,
    setAgentForm,
    advancedModeEnabled,
    setAdvancedModeEnabled,
    setAdvancedConfigDisabled,
    setStatus,
    setFlowStage,
    setRecoveryHint,
    setRateLimitUntil,
    setRetryCountdownSec,
    setToast,
    setLoggingIn,
    setSavingConfig,
    setGenerating,
    setReadingStage,
    setProofLoading,
    setProofDetailLoading,
    setAnchorLoading,
    setHasTriggeredFormalReading,
    setProofState,
    setProofDetailVisible,
    setProofSigningPhase,
    setChatHistory,
    chatHistory,
    setSummaryDraft,
    setSuggestedNextPrompt,
    setReadyToDraw,
    setQuestion,
    question,
    setChatLoading,
    readyToDraw,
    setCards,
    setAiReading,
    setFreeReading,
    cards,
    effectiveQuestionForReading,
    retryCountdownSec,
    isRateLimited,
    canEnterReading,
    canEnterProof,
    hasTriggeredFormalReading,
    generating,
    aiReading,
    proofState,
    flowStage,
    anchorForm,
    providerPresets
  });

  const extractCa = (input: string) => {
    const matched = input.match(/0x[a-fA-F0-9]{40}/);
    return matched?.[0] || "";
  };

  const buildIntelSummary = (intel: TokenIntel) => {
    const price = intel.market.priceUsd ? `$${intel.market.priceUsd}` : "暂无";
    const liquidity = intel.market.liquidityUsd ? `${Math.round(intel.market.liquidityUsd).toLocaleString()} USD` : "暂无";
    const txns = typeof intel.market.txns24h === "number" ? `${intel.market.txns24h}` : "暂无";
    return `已收集 ${intel.token.symbol} 情报：价格 ${price}，流动性 ${liquidity}，24h交易笔数 ${txns}，社区活跃 ${intel.community.activitySignal}。`;
  };

  const updateWeb3ReadingContext = (context: Web3ReadingContext | null) => {
    setWeb3ReadingContext(context);
    if (!context) {
      window.sessionStorage.removeItem(WEB3_READING_CONTEXT_KEY);
      return;
    }
    window.sessionStorage.setItem(WEB3_READING_CONTEXT_KEY, JSON.stringify(context));
  };

  const onWeb3SubmitChat = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const input = web3ChatInput.trim();
    if (!input) {
      return;
    }

    setWeb3ChatHistory((current) => [...current, { role: "user", content: input }]);
    setWeb3ChatInput("");

    if (!sessionToken) {
      setWeb3ChatHistory((current) => [...current, { role: "assistant", content: "请先连接钱包。" }]);
      return;
    }

    const ca = extractCa(input);
    if (!ca) {
      setWeb3ChatHistory((current) => [...current, { role: "assistant", content: "请直接发送代币 CA。" }]);
      return;
    }

    setWeb3TokenCA(ca);
    const loadingMessage = "AI 正在思考...";

    try {
      setWeb3IntelLoading(true);
      setWeb3ChatLoading(true);
      setWeb3ChatHistory((current) => [...current, { role: "assistant", content: loadingMessage }]);
      const intel = await fetchTokenIntel(sessionToken, ca);
      setWeb3TokenIntel(intel);
      setWeb3ChatHistory((current) => {
        const trimmed = current[current.length - 1]?.content === loadingMessage ? current.slice(0, -1) : current;
        return [...trimmed, { role: "assistant", content: buildIntelSummary(intel), expandableIntel: intel }];
      });
    } catch (error) {
      const message = mapApiErrorToUserMessage(error);
      setWeb3ChatHistory((current) => {
        const trimmed = current[current.length - 1]?.content === loadingMessage ? current.slice(0, -1) : current;
        return [...trimmed, { role: "assistant", content: message }];
      });
      showErrorToast(message);
    } finally {
      setWeb3IntelLoading(false);
      setWeb3ChatLoading(false);
    }
  };

  const onWeb3DrawAndRead = () => {
    if (!sessionToken) {
      showErrorToast("请先连接钱包。");
      return;
    }
    if (!web3TokenIntel) {
      showErrorToast("请先发送代币 CA 并完成情报收集。");
      return;
    }
    if (!agentConfig?.configured) {
      showErrorToast("请先在配置页完成 Agent 配置。");
      navigate("/agent");
      return;
    }

    const cards = drawThreeCards();
    updateWeb3ReadingContext({
      ca: web3TokenCA,
      cards,
      tokenIntel: web3TokenIntel,
      error: undefined,
      resultText: undefined
    });
    navigate("/web3/reading");
  };

  const onWeb3GenerateReading = async (context: Web3ReadingContext, configured: boolean) => {
    if (!sessionToken) {
      throw new Error("请先登录钱包。");
    }
    if (!configured) {
      throw new Error("请先完成 Agent 配置。");
    }

    const result = await generateTokenReading(sessionToken, context.ca, context.cards);
    const next: Web3ReadingContext = {
      ...context,
      tokenIntel: result.tokenSnapshot,
      resultText: result.text,
      error: undefined
    };
    updateWeb3ReadingContext(next);
    return next;
  };

  useEffect(() => {
    if (
      currentPage !== "reading" ||
      !canTriggerFormalReading ||
      hasTriggeredFormalReading ||
      generating ||
      aiReading ||
      readingStage !== "pending"
    ) {
      return;
    }

    setHasTriggeredFormalReading(true);
    void generateFormalReading();
  }, [
    currentPage,
    canTriggerFormalReading,
    hasTriggeredFormalReading,
    generating,
    aiReading,
    readingStage,
    generateFormalReading
  ]);

  const shortAddress = walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : "";
  const shortHash = (value?: string) => (value ? `${value.slice(0, 12)}...${value.slice(-8)}` : "-");
  const canAnchor = flowStage === "PROOF_SIGNED" || flowStage === "PROOF_VERIFIED";
  const currentPreset = providerPresets.find((item) => item.value === agentForm.provider);
  const compiledPromptPreview = buildCompiledPrompt(agentForm);
  const strategySummary = [
    `tone: ${agentForm.strategy?.tone || "未设置"}`,
    `depth: ${agentForm.strategy?.depth || "未设置"}`,
    `proofPolicy: ${agentForm.strategy?.proofPolicy || "未设置"}`,
    `temperature: ${typeof agentForm.strategy?.temperature === "number" ? agentForm.strategy.temperature : "默认"}`,
    `maxTokens: ${typeof agentForm.strategy?.maxTokens === "number" ? agentForm.strategy.maxTokens : "默认"}`
  ].join(" | ");
  const formatTime = (ts?: number) => (ts ? new Date(ts).toLocaleString("zh-CN", { hour12: false }) : "-");
  const step1State: AgentStepState =
    question.trim() ||
    summaryDraft ||
    chatHistory.length > 0 ||
    cards.length > 0 ||
    currentPage === "reading" ||
    getFlowStageRank(flowStage) >= getFlowStageRank("AUTHENTICATED")
      ? "done"
      : "pending";
  const step2State: AgentStepState =
    cards.length === 3 && Boolean(freeReading) ? "done" : flowStage === "FAILED" && cards.length > 0 ? "failed" : "pending";
  const step3State: AgentStepState =
    readingStage === "failed" ? "failed" : readingStage === "running" ? "running" : readingStage === "done" ? "done" : "pending";
  const agentSteps: Array<{ key: string; title: string; detail: string; state: AgentStepState }> = [
    { key: "q", title: "理解问题", detail: "识别你当前关注的核心问题。", state: step1State },
    { key: "ctx", title: "组装牌面上下文", detail: "整合三张牌位与基础解读语义。", state: step2State },
    { key: "read", title: "生成正式解读", detail: "基于 Agent 配置生成正式回答。", state: step3State }
  ];
  const recoveryHintContent: RecoveryHintContent = {
    session_expired: {
      title: "会话已失效",
      desc: "请重新登录钱包后继续当前流程。",
      action: "返回首页登录"
    },
    rate_limited: {
      title: "请求触发限流",
      desc: `系统正在保护服务稳定性，请等待 ${retryCountdownSec} 秒后重试。`
    },
    signing_failed: {
      title: "签名未完成",
      desc: "请在钱包中确认签名请求后重试，当前不是交易授权。"
    },
    address_mismatch: {
      title: "签名地址不匹配",
      desc: "请切换到发起登录的原钱包地址后再次签名。"
    }
  };
  const proofConclusion =
    typeof proofState?.hashMatched === "boolean" && typeof proofState?.signatureMatched === "boolean"
      ? proofState.hashMatched && proofState.signatureMatched
        ? "已确认：该占卜结果内容未被篡改，且已由你的钱包完成签名确认。"
        : proofState.hashMatched
        ? "未通过：签名归属不一致，请使用原钱包重新确认。"
        : "未通过：文本哈希不一致，请确认验证文本是原始结果。"
      : "完成验证后，这里会显示结构化结论。";
  const formalReadingText = generating
    ? "正在生成正式解读，请稍候..."
    : aiReading || "正式解读尚未生成。请先在首页完成前置流程后进入解读页。";
  const statusBadgeText: Record<AgentStepState, string> = {
    pending: "待执行",
    running: "进行中",
    done: "已完成",
    failed: "失败"
  };

  return (
    <main className="home-page">
      {toast.visible ? (
        <div className="toast-wrap" role="status" aria-live="polite">
          <div className="toast toast-error">{toast.message}</div>
        </div>
      ) : null}
      <div className="home-backdrop" aria-hidden />
      <div className="home-vignette" aria-hidden />

      <header className="top-nav">
        <button type="button" className="brand-pill" onClick={() => navigate("/")}>
          Fortune Tarot
        </button>
        <div className="top-actions">
          <button type="button" className="web3-entry" onClick={() => navigate("/web3")}>
            web3
          </button>
          {walletAddress ? (
            <button type="button" className="user-entry" onClick={() => navigate("/agent")}>
              <span>{shortAddress}</span>
              <span className="user-entry-sub">{agentConfig?.configured ? "已配置 Agent" : "前往配置"}</span>
            </button>
          ) : (
            <button type="button" className="wallet-button" onClick={onLogin} disabled={loggingIn}>
              {loggingIn ? "登录中..." : "连接钱包"}
            </button>
          )}
          {walletAddress ? (
            <button type="button" className="logout-link" onClick={onLogout}>
              退出
            </button>
          ) : null}
        </div>
      </header>

      {currentPage === "home" && homeView === "landing" ? <LandingPage onOpenWorkbench={openWorkbench} socialLinks={socialLinks} /> : null}

      {currentPage === "home" && homeView === "workbench" ? (
        <HomeWorkbenchPage
          chatThreadRef={chatThreadRef}
          chatHistory={chatHistory}
          chatLoading={chatLoading}
          question={question}
          inputPlaceholder={inputPlaceholder}
          freeReading={freeReading}
          isRateLimited={isRateLimited}
          retryCountdownSec={retryCountdownSec}
          canDrawNow={canDrawNow}
          canEnterReading={canEnterReading}
          onSetQuestion={setQuestion}
          onChatComposerSubmit={onChatComposerSubmit}
          onChatWithAgent={onChatWithAgent}
          onDraw={onDraw}
          onNavigateReading={() => navigate("/reading")}
          onBackLanding={() => setHomeView("landing")}
          agentLoadingMessage={AGENT_LOADING_MESSAGE}
          chatGuidePrefix={CHAT_GUIDE_PREFIX}
        />
      ) : null}

      {currentPage === "agent" ? (
        <AgentConfigPage
          walletAddress={walletAddress}
          advancedModeEnabled={advancedModeEnabled}
          setAdvancedModeEnabled={setAdvancedModeEnabled}
          advancedConfigDisabled={advancedConfigDisabled}
          selectedFrameworkTemplate={selectedFrameworkTemplate}
          setSelectedFrameworkTemplate={setSelectedFrameworkTemplate}
          agentConfigSummaryVisible={agentConfigSummaryVisible}
          setAgentConfigSummaryVisible={setAgentConfigSummaryVisible}
          savingConfig={savingConfig}
          agentForm={agentForm}
          setAgentForm={setAgentForm}
          providerPresets={providerPresets}
          frameworkTemplates={frameworkTemplates}
          currentPreset={currentPreset}
          strategySummary={strategySummary}
          compiledPromptPreview={compiledPromptPreview}
          onApplyProviderPreset={applyProviderPreset}
          onSaveAgentConfig={onSaveAgentConfig}
          onNavigateHome={() => navigate("/")}
        />
      ) : null}

      {currentPage === "reading" ? (
        <ReadingPage
          status={status}
          cards={cards}
          showAgentNarrative={showAgentNarrative}
          setShowAgentNarrative={setShowAgentNarrative}
          agentSteps={agentSteps}
          statusBadgeText={statusBadgeText}
          recoveryHint={recoveryHint}
          recoveryHintContent={recoveryHintContent}
          onNavigateHome={() => navigate("/")}
          formalReadingText={formalReadingText}
          onCopyReading={onCopyReading}
          hasVerifiedProof={hasVerifiedProof}
          onNavigateProof={() => navigate("/proof")}
          onVerifyReading={onVerifyReading}
          proofLoading={proofLoading}
          isRateLimited={isRateLimited}
          retryCountdownSec={retryCountdownSec}
        />
      ) : null}

      {currentPage === "proof" ? (
        <ProofPage
          status={status}
          flowStage={flowStage}
          proofState={proofState}
          proofConclusion={proofConclusion}
          proofDetailVisible={proofDetailVisible}
          anchorForm={anchorForm}
          setAnchorForm={setAnchorForm}
          shortHash={shortHash}
          formatTime={formatTime}
          onCopyProofSummary={onCopyProofSummary}
          onFetchProofDetail={onFetchProofDetail}
          onAnchorProof={onAnchorProof}
          onNavigateReading={() => navigate("/reading")}
          proofDetailLoading={proofDetailLoading}
          anchorLoading={anchorLoading}
          isRateLimited={isRateLimited}
          retryCountdownSec={retryCountdownSec}
          canAnchor={canAnchor}
        />
      ) : null}

      {currentPage === "web3" ? (
        <Web3HomePage
          chatThreadRef={chatThreadRef}
          chatHistory={web3ChatHistory}
          expandedIntelIndex={web3ExpandedIntelIndex}
          onToggleIntelDetail={(index) => setWeb3ExpandedIntelIndex((current) => (current === index ? null : index))}
          chatInput={web3ChatInput}
          onSetChatInput={setWeb3ChatInput}
          onSubmitChat={onWeb3SubmitChat}
          chatLoading={web3ChatLoading}
          intelLoading={web3IntelLoading}
          sessionToken={sessionToken}
          canDrawByIntel={Boolean(web3TokenIntel)}
          agentConfigured={Boolean(agentConfig?.configured)}
          bscRpcConfigured={runtimeConfig?.bscRpcConfigured ?? true}
          onGoSettings={() => navigate("/agent")}
          onDrawAndRead={onWeb3DrawAndRead}
        />
      ) : null}

      {currentPage === "web3Reading" ? (
        <Web3ReadingPage
          sessionToken={sessionToken}
          agentConfigured={Boolean(agentConfig?.configured)}
          readingContext={web3ReadingContext}
          onGenerateReading={onWeb3GenerateReading}
          onGoHome={() => navigate("/web3")}
          onGoSettings={() => navigate("/agent")}
        />
      ) : null}
    </main>
  );
}

export default App;







