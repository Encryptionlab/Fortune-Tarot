import { useEffect, useState } from "react";
import { getCardImagePath } from "../lib/tarot";
import type { Web3ReadingContext } from "../types/tarot";

type Web3ReadingPageProps = {
  sessionToken: string;
  agentConfigured: boolean;
  readingContext: Web3ReadingContext | null;
  onGenerateReading: (context: Web3ReadingContext, agentConfigured: boolean) => Promise<Web3ReadingContext>;
  onGoHome: () => void;
  onGoSettings: () => void;
};

export function Web3ReadingPage(props: Web3ReadingPageProps) {
  const { sessionToken, agentConfigured, readingContext, onGenerateReading, onGoHome, onGoSettings } = props;
  const [readingLoading, setReadingLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const generate = async () => {
    if (!readingContext) return;
    try {
      setReadingLoading(true);
      setLocalError(null);
      await onGenerateReading(readingContext, agentConfigured);
    } catch (error) {
      const message = error instanceof Error ? error.message : "生成代币评价失败";
      setLocalError(message);
    } finally {
      setReadingLoading(false);
    }
  };

  useEffect(() => {
    if (!readingContext || readingContext.resultText || readingLoading || !sessionToken || !agentConfigured) {
      return;
    }
    void generate();
  }, [readingContext, readingLoading, sessionToken, agentConfigured]);

  if (!readingContext) {
    return (
      <section className="reading-layout">
        <div className="card-panel">
          <h3>代币解读</h3>
          <p className="panel-desc">当前没有可解读的抽牌结果，请先返回 Web3 工作台完成抽牌。</p>
          <div className="reading-return">
            <button type="button" className="ghost-btn" onClick={onGoHome}>
              返回 Web3
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="reading-layout">
      <div className="card-panel">
        <h3>代币解读</h3>
        <p className="panel-desc">CA: {readingContext.ca}</p>

        <div className="reading-cards">
          {readingContext.cards.map((card) => (
            <article key={`${card.id}-${card.position}`} className="reading-card-wrap">
              <p className="reading-position">{card.position}</p>
              <div className={`reading-card-face ${card.reversed ? "reversed" : ""}`}>
                {getCardImagePath(card.id) ? (
                  <img src={getCardImagePath(card.id) as string} alt={card.name} className="reading-card-image" />
                ) : (
                  <div className="reading-card-fallback">
                    <p>{card.name}</p>
                    <span>牌面素材待补全</span>
                  </div>
                )}
              </div>
              <p className="reading-meaning">{card.reversed ? card.meaningReverse : card.meaningUp}</p>
            </article>
          ))}
        </div>

        <div className="reading-summary-box">
          <h4>正式解读</h4>
          {readingLoading ? <p>正在生成代币评价...</p> : null}
          {!readingLoading && (localError || readingContext.error) ? <p className="reading-error">{localError || readingContext.error}</p> : null}
          {!readingLoading && !localError && !readingContext.error && readingContext.resultText ? <p className="reading-text">{readingContext.resultText}</p> : null}

          <div className="panel-actions reading-actions">
            {!agentConfigured ? (
              <button type="button" className="ghost-btn" onClick={onGoSettings}>
                前往配置页
              </button>
            ) : null}
            {!readingContext.resultText ? (
              <button type="button" className="solid-btn" onClick={() => void generate()} disabled={readingLoading || !sessionToken}>
                {readingLoading ? "生成中..." : "重试生成"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="reading-return">
          <button type="button" className="ghost-btn" onClick={onGoHome}>
            返回 Web3
          </button>
        </div>
      </div>
    </section>
  );
}
