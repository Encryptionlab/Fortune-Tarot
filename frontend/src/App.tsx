import { useEffect, useRef, useState } from "react";
import {
  confirmReadingProofSignature,
  createAuthChallenge,
  fetchCurrentUser,
  generateFallbackReading,
  generateReading,
  logout,
  prepareReadingProof,
  saveAgentConfig,
  verifyReadingProof,
  verifyAuth
} from "./lib/api";
import { buildFreeReading, drawThreeCards, getCardImagePath, type DrawMode } from "./lib/tarot";
import { connectWallet, signMessage } from "./lib/wallet";
import type { AgentConfigForm, DrawnCard, PublicAgentConfig, ReadingProofState } from "./types/tarot";

const SESSION_STORAGE_KEY = "fortune-tarot-session-token";
const DEMO_DEFAULT_QUESTION = "我现在适合换工作吗？";
const DEMO_DEFAULT_FORMAL_READING =
  "从这组三牌来看，你目前确实站在“可以考虑换工作”的窗口期，但更适合“有计划地转向”，而不是情绪化离场。过去位的魔术师正位说明你已经具备了主动创造机会的能力，资源、表达与执行力都在提升，这不是被动求变，而是你开始真正掌握职业主动权。现在位的女祭司逆位提示，你内在其实存在信息焦虑：你可能已经感到不满足，却还没有把目标岗位、薪资结构、成长路径和风险边界梳理清楚，所以会在冲动和犹豫之间来回。未来位的皇后正位给出的方向是“向更有滋养感与成长空间的环境流动”，新机会会更重视你的创造价值与长期产出。建议你先用两到四周做一次完整的跳槽准备：明确目标岗位、更新作品与简历、建立面试节奏，再在拿到至少一个可对比 offer 后做决定。这样换，不只是离开现在，而是走向更好的下一站。";
const initialAgentForm: AgentConfigForm = {
  provider: "openai-compatible",
  model: "gpt-4.1-mini",
  apiKey: "",
  baseUrl: "",
  customPrompt: ""
};

type Page = "home" | "agent" | "reading";

type AppPath = "/" | "/agent" | "/reading";

function resolvePath(pathname: string): Page {
  if (pathname === "/agent") {
    return "agent";
  }
  if (pathname === "/reading") {
    return "reading";
  }
  return "home";
}

function App() {
  const workbenchRef = useRef<HTMLElement | null>(null);

  const [currentPage, setCurrentPage] = useState<Page>(() => resolvePath(window.location.pathname));
  const [cards, setCards] = useState<DrawnCard[]>([]);
  const [question, setQuestion] = useState("");
  const [freeReading, setFreeReading] = useState("");
  const [aiReading, setAiReading] = useState("");
  const [status, setStatus] = useState("请先登录钱包并配置 Agent，再开始占卜。");
  const [sessionToken, setSessionToken] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [agentConfig, setAgentConfig] = useState<PublicAgentConfig | null>(null);
  const [agentForm, setAgentForm] = useState<AgentConfigForm>(initialAgentForm);
  const [loggingIn, setLoggingIn] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [proofLoading, setProofLoading] = useState(false);
  const [drawMode, setDrawMode] = useState<DrawMode>("full");
  const [hasTriggeredFormalReading, setHasTriggeredFormalReading] = useState(false);
  const [proofState, setProofState] = useState<ReadingProofState | null>(null);

  const socialLinks = {
    x: "https://x.com",
    discord: "https://discord.com",
    telegram: "https://telegram.org"
  };

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(resolvePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: "auto" });
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const savedToken = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!savedToken) {
      return;
    }

    setSessionToken(savedToken);
    fetchCurrentUser(savedToken)
      .then((me) => {
        if (!me.authenticated || !me.address) {
          throw new Error(me.message || "登录状态已失效");
        }

        setWalletAddress(me.address);
        setAgentConfig(me.agentConfig ?? null);
        setAgentForm((current) => ({
          ...current,
          model: me.agentConfig?.model || current.model,
          baseUrl: me.agentConfig?.baseUrl || current.baseUrl || "",
          customPrompt: me.agentConfig?.customPrompt || ""
        }));
        setStatus(me.agentConfig?.configured ? "已恢复登录状态，可直接开始占卜。" : "已恢复登录状态，请先完成 Agent 配置。");
      })
      .catch((error: Error) => {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        setSessionToken("");
        setStatus(error.message);
      });
  }, []);

  const canTriggerFormalReading = Boolean(sessionToken && agentConfig?.configured && cards.length === 3 && freeReading);
  const canEnterReading = drawMode === "demo-existing" ? true : canTriggerFormalReading;

  const navigate = (path: AppPath) => {
    if (path === "/reading" && !canEnterReading) {
      setStatus("请先完成登录、Agent 配置、抽牌和基础解读后，再进入解读页。");
      return;
    }

    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setCurrentPage(resolvePath(path));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onLogin = async () => {
    try {
      setLoggingIn(true);
      setStatus("正在连接钱包并发起签名登录...");
      const address = await connectWallet();
      const challenge = await createAuthChallenge(address);
      const signature = await signMessage(challenge.message);
      const session = await verifyAuth(address, signature);
      window.localStorage.setItem(SESSION_STORAGE_KEY, session.token);
      setSessionToken(session.token);
      setWalletAddress(session.address);
      setStatus("登录成功，请先保存 Agent 配置。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "登录失败");
    } finally {
      setLoggingIn(false);
    }
  };

  const onLogout = async () => {
    if (!sessionToken) {
      return;
    }

    try {
      await logout(sessionToken);
    } catch {
      // ignore logout error and clear local state anyway
    }

    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    setSessionToken("");
    setWalletAddress("");
    setAgentConfig(null);
    setAiReading("");
    setProofState(null);
    setHasTriggeredFormalReading(false);
    setStatus("已退出登录。");
    navigate("/");
  };

  const onSaveAgentConfig = async () => {
    if (!sessionToken) {
      setStatus("请先登录钱包。");
      return;
    }

    try {
      setSavingConfig(true);
      setStatus("正在保存 Agent 配置...");
      const saved = await saveAgentConfig(sessionToken, {
        ...agentForm,
        customPrompt: (agentForm.customPrompt || "").trim()
      });
      setAgentConfig(saved);
      setAgentForm((current) => ({
        ...current,
        apiKey: ""
      }));
      setStatus("Agent 配置已保存，现在可以开始占卜测试。");
      navigate("/");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "保存 Agent 配置失败");
    } finally {
      setSavingConfig(false);
    }
  };

  const onDraw = async () => {
    const drawnCards = drawThreeCards(drawMode);
    const effectiveQuestion = drawMode === "demo-existing" ? DEMO_DEFAULT_QUESTION : question.trim() || undefined;

    if (drawMode === "demo-existing") {
      setQuestion(DEMO_DEFAULT_QUESTION);
      setAiReading(DEMO_DEFAULT_FORMAL_READING);
    } else {
      setAiReading("");
    }

    setCards(drawnCards);
    setProofState(null);
    setHasTriggeredFormalReading(false);
    setStatus("三张牌已抽出，正在生成基础解读...");

    try {
      const text = await generateFallbackReading(drawnCards, effectiveQuestion);
      setFreeReading(text || buildFreeReading(drawnCards));
      setStatus(
        drawMode === "demo-existing"
          ? "演示抽牌已完成。已填入默认问题与正式解读，可直接前往解读页展示。"
          : "基础解读已生成。现在可点击“前往解读页”触发正式解读。"
      );
    } catch (error) {
      setFreeReading(buildFreeReading(drawnCards));
      setStatus(error instanceof Error ? error.message : "基础解读生成失败");
    }
  };

  const generateFormalReading = async () => {
    if (!sessionToken) {
      setStatus("请先登录钱包。");
      return;
    }

    if (!agentConfig?.configured) {
      setStatus("请先完成 Agent 配置。");
      return;
    }

    if (cards.length !== 3) {
      setStatus("请先抽三张牌。");
      return;
    }

    try {
      setGenerating(true);
      setStatus("正在调用你配置的 Agent 生成正式解读...");
      const text = await generateReading(cards, question.trim() || undefined, sessionToken);
      setAiReading(text);
      setStatus("正式解读已生成，可在解读页查看完整内容。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "正式解读生成失败");
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (currentPage !== "reading") {
      return;
    }

    if (!canEnterReading) {
      return;
    }

    if (!canTriggerFormalReading || aiReading || generating || hasTriggeredFormalReading) {
      return;
    }

    setHasTriggeredFormalReading(true);
    void generateFormalReading();
  }, [currentPage, canEnterReading, canTriggerFormalReading, aiReading, generating, hasTriggeredFormalReading]);

  const scrollToWorkbench = () => {
    if (currentPage !== "home") {
      navigate("/");
      setTimeout(() => {
        workbenchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 180);
      return;
    }
    workbenchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onCopyReading = async () => {
    if (!aiReading) {
      setStatus("正式解读尚未生成，当前不可复制。");
      return;
    }

    try {
      await navigator.clipboard.writeText(aiReading);
      setStatus("解读内容已复制。");
    } catch {
      setStatus("复制失败，请手动复制。");
    }
  };

  const onVerifyReading = async () => {
    if (!aiReading) {
      setStatus("请先生成正式解读后再进行 proof 验证。");
      return;
    }

    if (!sessionToken) {
      setStatus("请先登录钱包后再进行 proof 验证。");
      return;
    }

    try {
      setProofLoading(true);
      setStatus("正在生成可验证证明...");

      const prepared = await prepareReadingProof(sessionToken, { text: aiReading });
      setProofState({
        proofId: prepared.proofId,
        readingId: prepared.readingId,
        status: prepared.status,
        textHash: prepared.textHash,
        walletAddress: prepared.walletAddress,
        timestamp: prepared.timestamp,
        message: prepared.message
      });

      setStatus("证明已生成，等待钱包签名确认...");
      const signature = await signMessage(prepared.message);

      const signed = await confirmReadingProofSignature(prepared.proofId, signature);
      setProofState((current) => ({
        ...current,
        proofId: signed.proofId,
        status: signed.status,
        textHash: signed.textHash,
        walletAddress: signed.walletAddress,
        timestamp: signed.timestamp,
        signature: signed.signature
      }));

      setStatus("签名已确认，正在执行 proof 校验...");
      const verified = await verifyReadingProof(prepared.proofId, aiReading);
      setProofState((current) => ({
        ...current,
        proofId: verified.proofId,
        status: verified.status,
        textHash: verified.textHash,
        walletAddress: verified.walletAddress,
        timestamp: verified.timestamp,
        signature: verified.signature ?? current?.signature,
        hashMatched: verified.hashMatched,
        signatureMatched: verified.signatureMatched,
        onchainAnchored: verified.onchainAnchored
      }));

      setStatus(
        verified.hashMatched && verified.signatureMatched
          ? "proof 验证通过：文本哈希和签名均匹配。"
          : "proof 验证已完成：存在不匹配项，请检查当前文本或钱包签名。"
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "proof 验证流程失败");
    } finally {
      setProofLoading(false);
    }
  };

  const shortAddress = walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : "";
  const formalReadingText = generating
    ? "正在生成正式解读，请稍候..."
    : aiReading || "正式解读尚未生成。请先在首页完成前置流程后进入解读页。";

  return (
    <main className="home-page">
      <div className="home-backdrop" aria-hidden />
      <div className="home-vignette" aria-hidden />

      <header className="top-nav">
        <button type="button" className="brand-pill" onClick={() => navigate("/")}>
          Fortune Tarot
        </button>
        <div className="top-actions">
          <button
            type="button"
            className={`nav-link ${currentPage === "home" ? "active" : ""}`}
            onClick={() => navigate("/")}
          >
            首页
          </button>
          <button
            type="button"
            className={`nav-link ${currentPage === "agent" ? "active" : ""}`}
            onClick={() => navigate("/agent")}
          >
            配置页
          </button>
          <button
            type="button"
            className={`nav-link ${currentPage === "reading" ? "active" : ""}`}
            onClick={() => navigate("/reading")}
            disabled={!canEnterReading}
          >
            解读页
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

      {currentPage === "home" ? (
        <>
          <section className="hero-section">
            <p className="hero-kicker">Mystical guidance, powered by AI</p>
            <h1>Fortune Tarot</h1>
            <p className="hero-subtitle">用 AI 与塔罗，获得属于你的当下指引</p>
            <div className="hero-actions">
              <button type="button" className="primary-cta" onClick={scrollToWorkbench}>
                开始占卜
              </button>
              <p className="hero-helper">连接钱包后即可抽取三张牌，体验我们的塔罗解读流程</p>
            </div>
          </section>

          <section className="feature-grid">
            <article className="feature-card">
              <p className="feature-icon">✦</p>
              <h2>抽取塔罗牌</h2>
              <p>抽取过去、现在、未来三张牌，开始你的占卜流程。</p>
              <img src="/homepage/features/feature-draw-cards.png" alt="抽牌流程插画" />
            </article>
            <article className="feature-card">
              <p className="feature-icon">✧</p>
              <h2>查看基础解读</h2>
              <p>先获得稳定的基础结果，再决定是否进入正式 AI 解读。</p>
              <img src="/homepage/features/feature-basic-reading.png" alt="基础解读插画" />
            </article>
            <article className="feature-card">
              <p className="feature-icon">✴</p>
              <h2>解锁 AI 深度指引</h2>
              <p>绑定你的 Agent 配置后，获得更完整、更个性化的回答。</p>
              <img src="/homepage/features/feature-ai-guidance.png" alt="AI 深度指引插画" />
            </article>
          </section>

          <section ref={workbenchRef} className="workbench">
            <div className="card-panel">
              <p className="panel-tag">占卜工作台</p>
              <p className="panel-desc">{status}</p>
              <label className="wide">
                <span>你的问题</span>
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="例如：我现在适合换工作吗？"
                />
              </label>
              <label className="wide">
                <span>抽卡规则</span>
                <select
                  value={drawMode}
                  onChange={(event) => setDrawMode(event.target.value as DrawMode)}
                  className="draw-mode-select"
                >
                  <option value="full">正式规则（78 张完整牌组）</option>
                  <option value="demo-existing">演示规则（仅从已有实图抽取）</option>
                </select>
              </label>
              <div className="panel-actions compact">
                <button type="button" className="solid-btn" onClick={onDraw}>
                  抽三张牌
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => navigate("/reading")}
                  disabled={!canEnterReading}
                >
                  前往解读页
                </button>
              </div>
              <div className="basic-reading-box">
                <h4>基础解读结果（非 AI）</h4>
                <p>{freeReading || "完成抽牌后，这里会显示基础解读结果。AI 详细解读请点击“前往解读页”。"}</p>
              </div>
              <p className="rule-note">
                {drawMode === "full"
                  ? "正式模式：完成登录、配置、抽牌与基础解读后，进入解读页触发正式解读"
                  : "演示模式：可直接前往解读页；详细 AI 解读仅在正式模式按完整流程触发"}
              </p>
            </div>
          </section>

          <footer className="site-footer">
            <p className="footer-brand">Fortune Tarot</p>
            <p className="footer-slogan">Mystical guidance, powered by AI</p>
            <nav>
              <a href={socialLinks.x} target="_blank" rel="noreferrer">
                X
              </a>
              <a href={socialLinks.discord} target="_blank" rel="noreferrer">
                Discord
              </a>
              <a href={socialLinks.telegram} target="_blank" rel="noreferrer">
                Telegram
              </a>
            </nav>
          </footer>
        </>
      ) : null}

      {currentPage === "agent" ? (
        <section className="agent-layout">
          <div className="card-panel">
            <p className="panel-tag">AI Agent 配置页</p>
            <h3>配置你的 AI 占卜师</h3>
            <p className="panel-desc">
              填写模型参数并补充自定义占卜风格。保存成功后会自动返回首页。
              {!walletAddress ? " 当前未登录，请先连接钱包。" : ""}
            </p>

            <div className="form-grid">
              <label>
                <span>Provider</span>
                <input value="openai-compatible" disabled />
              </label>
              <label>
                <span>模型名称</span>
                <input
                  value={agentForm.model}
                  onChange={(event) => setAgentForm((current) => ({ ...current, model: event.target.value }))}
                  placeholder="例如：gpt-4.1-mini"
                />
              </label>
              <label>
                <span>API Key</span>
                <input
                  type="password"
                  value={agentForm.apiKey}
                  onChange={(event) => setAgentForm((current) => ({ ...current, apiKey: event.target.value }))}
                  placeholder="sk-..."
                />
              </label>
              <label>
                <span>Base URL（可选）</span>
                <input
                  value={agentForm.baseUrl}
                  onChange={(event) => setAgentForm((current) => ({ ...current, baseUrl: event.target.value }))}
                  placeholder="https://api.openai.com/v1"
                />
              </label>
              <label className="wide">
                <span>自定义占卜风格（可选）</span>
                <textarea
                  value={agentForm.customPrompt || ""}
                  maxLength={1200}
                  onChange={(event) => setAgentForm((current) => ({ ...current, customPrompt: event.target.value }))}
                  placeholder="例如：请用温柔、清晰、不过度宿命化的语气解读，优先给出可执行建议。"
                />
                <em>{(agentForm.customPrompt || "").length} / 1200</em>
              </label>
            </div>

            <div className="panel-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setAgentForm((current) => ({ ...current, customPrompt: "" }))}
              >
                清空风格内容
              </button>
              <button type="button" className="ghost-btn" onClick={() => navigate("/")}>
                返回首页
              </button>
              <button type="button" className="solid-btn" onClick={onSaveAgentConfig} disabled={savingConfig || !walletAddress}>
                {savingConfig ? "保存中..." : "保存 Agent 配置"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {currentPage === "reading" ? (
        <section className="reading-layout">
          <div className="card-panel">
            <h3>三张牌与总和解读</h3>
            <p className="panel-desc">{status}</p>

            <div className="reading-cards">
              {cards.length === 0 ? (
                <div className="reading-empty">还没有抽牌结果，请先回首页完成抽牌。</div>
              ) : (
                cards.map((card) => (
                  <article key={`${card.id}-${card.position}`} className="reading-card-wrap">
                    <p className="reading-position">{card.position}</p>
                    <div className={`reading-card-face ${card.reversed ? "reversed" : ""}`}>
                      {getCardImagePath(card.id) ? (
                        <img src={getCardImagePath(card.id) as string} alt={card.name} className="reading-card-image" />
                      ) : (
                        <div className="reading-card-fallback">
                          <p>{card.name}</p>
                          <span>卡面素材待补充</span>
                        </div>
                      )}
                    </div>
                    <p className="reading-meaning">{card.reversed ? card.meaningReverse : card.meaningUp}</p>
                  </article>
                ))
              )}
            </div>

            <div className="reading-summary-box">
              <h4>正式解读</h4>
              <p>{formalReadingText}</p>
              <p className="gas-tip">
                gas 提示：生成 proof 与校验属于链下流程，不消耗 gas；如果你发起测试网交易并做“链上登记”，会产生 gas 费用。
              </p>
              <div className="panel-actions reading-actions">
                <button type="button" className="solid-btn" onClick={onCopyReading}>
                  复制
                </button>
                <button type="button" className="ghost-btn" onClick={onVerifyReading} disabled={proofLoading}>
                  {proofLoading ? "验证中..." : "验证"}
                </button>
              </div>
              {proofState ? (
                <div className="proof-card">
                  <p>
                    <strong>Status:</strong> {proofState.status || "-"}
                  </p>
                  <p>
                    <strong>Proof ID:</strong> {proofState.proofId || "-"}
                  </p>
                  <p>
                    <strong>Text Hash:</strong> {proofState.textHash || "-"}
                  </p>
                  <p>
                    <strong>Wallet:</strong> {proofState.walletAddress || "-"}
                  </p>
                  <p>
                    <strong>Hash Matched:</strong>{" "}
                    {typeof proofState.hashMatched === "boolean" ? (proofState.hashMatched ? "通过" : "失败") : "-"}
                  </p>
                  <p>
                    <strong>Signature Matched:</strong>{" "}
                    {typeof proofState.signatureMatched === "boolean"
                      ? proofState.signatureMatched
                        ? "通过"
                        : "失败"
                      : "-"}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="reading-return">
              <button type="button" className="ghost-btn" onClick={() => navigate("/")}>
                返回首页
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}

export default App;
