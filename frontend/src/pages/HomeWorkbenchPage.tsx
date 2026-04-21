import type { FormEvent, KeyboardEvent, RefObject } from "react";
import type { AgentChatMessage } from "../types/tarot";

type HomeWorkbenchPageProps = {
  chatThreadRef: RefObject<HTMLDivElement | null>;
  chatHistory: AgentChatMessage[];
  chatLoading: boolean;
  question: string;
  inputPlaceholder: string;
  freeReading: string;
  isRateLimited: boolean;
  retryCountdownSec: number;
  canDrawNow: boolean;
  canEnterReading: boolean;
  onSetQuestion: (value: string) => void;
  onChatComposerSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChatWithAgent: () => Promise<void>;
  onDraw: (skipGate?: boolean) => Promise<void>;
  onNavigateReading: () => void;
  onBackLanding: () => void;
  agentLoadingMessage: string;
  chatGuidePrefix: string;
};

export function HomeWorkbenchPage(props: HomeWorkbenchPageProps) {
  const {
    chatThreadRef,
    chatHistory,
    chatLoading,
    question,
    inputPlaceholder,
    freeReading,
    isRateLimited,
    retryCountdownSec,
    canDrawNow,
    canEnterReading,
    onSetQuestion,
    onChatComposerSubmit,
    onChatWithAgent,
    onDraw,
    onNavigateReading,
    onBackLanding,
    agentLoadingMessage,
    chatGuidePrefix
  } = props;

  return (
    <section className="workbench workbench-page">
      <div className="workbench-head">
        <p className="panel-tag">占卜工作台</p>
        <button type="button" className="ghost-btn" onClick={onBackLanding}>
          返回首页
        </button>
      </div>
      <div className="card-panel">
        <div className="chat-shell">
          <div ref={chatThreadRef} className="chat-thread">
            {chatHistory.length === 0 ? (
              <p className="chat-empty">还没有对话记录。先输入你的问题，按 Enter 发送。</p>
            ) : (
              chatHistory.map((msg, idx) => (
                <article
                  key={`${msg.role}-${idx}`}
                  className={`chat-bubble ${msg.role === "user" ? "user" : "assistant"} ${
                    msg.content === agentLoadingMessage ? "pending" : ""
                  } ${msg.content.startsWith(chatGuidePrefix) ? "hint" : ""}`}
                >
                  <p className="chat-role">{msg.role === "user" ? "你" : "Agent"}</p>
                  <p className="chat-content">{msg.content}</p>
                </article>
              ))
            )}
          </div>
          <form className="chat-composer" onSubmit={onChatComposerSubmit}>
            <textarea
              value={question}
              onChange={(event) => onSetQuestion(event.target.value)}
              placeholder={inputPlaceholder}
              onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void onChatWithAgent();
                }
              }}
            />
            <button type="submit" className="solid-btn" disabled={chatLoading}>
              {chatLoading ? "整理中..." : "发送"}
            </button>
          </form>
        </div>
        <div className="panel-actions compact">
          <button type="button" className="solid-btn" onClick={() => void onDraw(false)} disabled={isRateLimited || !canDrawNow}>
            {isRateLimited ? `请等待 ${retryCountdownSec}s` : "抽三张牌"}
          </button>
          {!canDrawNow ? (
            <button type="button" className="ghost-btn" onClick={() => void onDraw(true)} disabled={isRateLimited}>
              直接抽牌（跳过确认）
            </button>
          ) : null}
          <button type="button" className="ghost-btn" onClick={onNavigateReading} disabled={!canEnterReading}>
            前往解读页
          </button>
        </div>
        {isRateLimited ? <p className="rate-limit-hint">请求过于频繁，请在 {retryCountdownSec} 秒后重试。</p> : null}
        <div className="basic-reading-box">
          <h4>基础解读结果（非 AI）</h4>
          <p>{freeReading || "完成抽牌后，这里会显示基础解读结果。AI 详细解读请点击“前往解读页”。"}</p>
        </div>
      </div>
    </section>
  );
}

type LandingPageProps = {
  onOpenWorkbench: () => void;
  socialLinks: { x: string; discord: string; telegram: string };
};

export function LandingPage({ onOpenWorkbench, socialLinks }: LandingPageProps) {
  return (
    <>
      <section className="hero-section">
        <p className="hero-kicker">Mystical guidance, powered by AI</p>
        <h1>Fortune Tarot</h1>
        <p className="hero-subtitle">用 AI 与塔罗，获得属于你的当下指引</p>
        <div className="hero-actions">
          <button type="button" className="primary-cta" onClick={onOpenWorkbench}>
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
  );
}
