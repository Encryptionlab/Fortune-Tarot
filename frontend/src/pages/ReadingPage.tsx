import { getCardImagePath } from "../lib/tarot";
import type { AgentStepState, RecoveryHintContent } from "../types/app";
import type { DrawnCard } from "../types/tarot";

type ReadingPageProps = {
  status: string;
  cards: DrawnCard[];
  showAgentNarrative: boolean;
  setShowAgentNarrative: (updater: (current: boolean) => boolean) => void;
  agentSteps: Array<{ key: string; title: string; detail: string; state: AgentStepState }>;
  statusBadgeText: Record<AgentStepState, string>;
  recoveryHint: "none" | "session_expired" | "rate_limited" | "signing_failed" | "address_mismatch";
  recoveryHintContent: RecoveryHintContent;
  onNavigateHome: () => void;
  formalReadingText: string;
  onCopyReading: () => Promise<void>;
  hasVerifiedProof: boolean;
  onNavigateProof: () => void;
  onVerifyReading: () => Promise<void>;
  proofLoading: boolean;
  isRateLimited: boolean;
  retryCountdownSec: number;
};

export function ReadingPage(props: ReadingPageProps) {
  const {
    status,
    cards,
    showAgentNarrative,
    setShowAgentNarrative,
    agentSteps,
    statusBadgeText,
    recoveryHint,
    recoveryHintContent,
    onNavigateHome,
    formalReadingText,
    onCopyReading,
    hasVerifiedProof,
    onNavigateProof,
    onVerifyReading,
    proofLoading,
    isRateLimited,
    retryCountdownSec
  } = props;

  return (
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
          <div className="agent-panel">
            <div className="agent-panel-head">
              <h4>Agent 执行面板</h4>
              <button type="button" className="ghost-btn compact-ghost" onClick={() => setShowAgentNarrative((current) => !current)}>
                {showAgentNarrative ? "关闭路演模式" : "开启路演模式"}
              </button>
            </div>
            <div className="agent-steps">
              {agentSteps.map((step, index) => (
                <article key={step.key} className={`agent-step ${step.state === "running" && showAgentNarrative ? "highlight" : ""}`}>
                  <p className="agent-step-title">
                    Step {index + 1} · {step.title}
                  </p>
                  {showAgentNarrative ? <p className="agent-step-detail">{step.detail}</p> : null}
                  <span className={`agent-step-status ${step.state}`}>{statusBadgeText[step.state]}</span>
                </article>
              ))}
            </div>
          </div>

          {recoveryHint !== "none" ? (
            <div className="recovery-card">
              <h4>{recoveryHintContent[recoveryHint].title}</h4>
              <p>{recoveryHintContent[recoveryHint].desc}</p>
              {recoveryHintContent[recoveryHint].action ? (
                <button type="button" className="ghost-btn" onClick={onNavigateHome}>
                  {recoveryHintContent[recoveryHint].action}
                </button>
              ) : null}
            </div>
          ) : null}

          <h4>正式解读</h4>
          <p>{formalReadingText}</p>
          <div className="panel-actions reading-actions">
            <button type="button" className="solid-btn" onClick={() => void onCopyReading()}>
              复制
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={hasVerifiedProof ? onNavigateProof : () => void onVerifyReading()}
              disabled={hasVerifiedProof ? false : proofLoading || isRateLimited}
            >
              {hasVerifiedProof ? "查看验证页" : proofLoading ? "处理中..." : "生成可验证证明"}
            </button>
          </div>
          {isRateLimited ? <p className="rate-limit-hint">请求过于频繁，请在 {retryCountdownSec} 秒后重试。</p> : null}
        </div>

        <div className="reading-return">
          <button type="button" className="ghost-btn" onClick={onNavigateHome}>
            返回首页
          </button>
        </div>
      </div>
    </section>
  );
}
