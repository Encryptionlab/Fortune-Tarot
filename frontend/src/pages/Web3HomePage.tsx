import type { FormEvent, KeyboardEvent, RefObject } from "react";
import type { Web3ChatMessage } from "../types/tarot";

type Web3HomePageProps = {
  chatThreadRef: RefObject<HTMLDivElement | null>;
  chatHistory: Web3ChatMessage[];
  expandedIntelIndex: number | null;
  onToggleIntelDetail: (index: number) => void;
  chatInput: string;
  onSetChatInput: (value: string) => void;
  onSubmitChat: (event?: FormEvent<HTMLFormElement>) => Promise<void>;
  chatLoading: boolean;
  intelLoading: boolean;
  sessionToken: string;
  canDrawByIntel: boolean;
  agentConfigured: boolean;
  bscRpcConfigured: boolean;
  onGoSettings: () => void;
  onDrawAndRead: () => void;
};

export function Web3HomePage(props: Web3HomePageProps) {
  const {
    chatThreadRef,
    chatHistory,
    expandedIntelIndex,
    onToggleIntelDetail,
    chatInput,
    onSetChatInput,
    onSubmitChat,
    chatLoading,
    intelLoading,
    sessionToken,
    canDrawByIntel,
    agentConfigured,
    bscRpcConfigured,
    onGoSettings,
    onDrawAndRead
  } = props;

  return (
    <section className="workbench-layout">
      <article className="chat-panel">
        <div ref={chatThreadRef} className="chat-thread">
          {chatHistory.map((msg, idx) => (
            <article key={`${msg.role}-${idx}`} className={`chat-bubble ${msg.role === "user" ? "user" : "assistant"}`}>
              <p className="chat-role">{msg.role === "user" ? "你" : "Agent"}</p>
              <p className="chat-content">{msg.content}</p>
              {msg.expandableIntel ? (
                <div className="intel-inline">
                  <button type="button" className="ghost-btn inline" onClick={() => onToggleIntelDetail(idx)}>
                    {expandedIntelIndex === idx ? "收起详情" : "展开详情"}
                  </button>
                  {expandedIntelIndex === idx ? (
                    <div className="intel-detail-box">
                      <p>
                        代币: {msg.expandableIntel.token.name} ({msg.expandableIntel.token.symbol})
                      </p>
                      <p>价格: {msg.expandableIntel.market.priceUsd || "-"}</p>
                      <p>流动性: {msg.expandableIntel.market.liquidityUsd?.toLocaleString() || "-"} USD</p>
                      <p>24h交易笔数: {msg.expandableIntel.market.txns24h ?? "-"}</p>
                      <p>风险: {msg.expandableIntel.riskFlags.join("；") || "暂无"}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </div>
        <form className="chat-composer" onSubmit={(event) => void onSubmitChat(event)}>
          <textarea
            value={chatInput}
            onChange={(event) => onSetChatInput(event.target.value)}
            placeholder="发送代币 CA，例如 0x..."
            onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void onSubmitChat();
              }
            }}
          />
          <button type="submit" className="solid-btn" disabled={!sessionToken || intelLoading || chatLoading}>
            发送
          </button>
        </form>
        <div className="workbench-actions">
          <button type="button" className="solid-btn" onClick={onDrawAndRead} disabled={!canDrawByIntel || !sessionToken || chatLoading}>
            抽三张牌
          </button>
          {!agentConfigured ? (
            <button type="button" className="ghost-btn" onClick={onGoSettings}>
              前往配置页
            </button>
          ) : null}
          {!bscRpcConfigured ? <p className="warn-inline">BSC_RPC_URL 未配置</p> : null}
        </div>
      </article>
    </section>
  );
}
