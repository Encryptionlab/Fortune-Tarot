import type { FlowStage, ReadingProofState } from "../types/tarot";

type ProofPageProps = {
  status: string;
  flowStage: FlowStage;
  proofState: ReadingProofState | null;
  proofConclusion: string;
  proofDetailVisible: boolean;
  anchorForm: { chainId: string; txHash: string; explorerUrl: string };
  setAnchorForm: (updater: (current: { chainId: string; txHash: string; explorerUrl: string }) => { chainId: string; txHash: string; explorerUrl: string }) => void;
  shortHash: (value?: string) => string;
  formatTime: (ts?: number) => string;
  onCopyProofSummary: () => Promise<void>;
  onFetchProofDetail: () => Promise<void>;
  onAnchorProof: () => Promise<void>;
  onNavigateReading: () => void;
  proofDetailLoading: boolean;
  anchorLoading: boolean;
  isRateLimited: boolean;
  retryCountdownSec: number;
  canAnchor: boolean;
};

export function ProofPage(props: ProofPageProps) {
  const {
    status,
    flowStage,
    proofState,
    proofConclusion,
    proofDetailVisible,
    anchorForm,
    setAnchorForm,
    shortHash,
    formatTime,
    onCopyProofSummary,
    onFetchProofDetail,
    onAnchorProof,
    onNavigateReading,
    proofDetailLoading,
    anchorLoading,
    isRateLimited,
    retryCountdownSec,
    canAnchor
  } = props;

  return (
    <section className="proof-layout">
      <div className="card-panel">
        <h3>结构化验证结果</h3>
        <p className="panel-desc">{status}</p>
        <p className="panel-desc">当前流程阶段：{flowStage}</p>
        {proofState ? (
          <div className="agent-report">
            <section className="agent-report-block">
              <h4>关键证据</h4>
              <p>
                <strong>Proof ID：</strong> {proofState.proofId || "-"}
              </p>
              <p>
                <strong>Text Hash：</strong> {shortHash(proofState.textHash)}
              </p>
              <p>
                <strong>Hash Matched：</strong> {typeof proofState.hashMatched === "boolean" ? (proofState.hashMatched ? "通过" : "失败") : "-"}
              </p>
              <p>
                <strong>Signature Matched：</strong>{" "}
                {typeof proofState.signatureMatched === "boolean" ? (proofState.signatureMatched ? "通过" : "失败") : "-"}
              </p>
              <p>
                <strong>On-chain Anchored：</strong>{" "}
                {typeof proofState.onchainAnchored === "boolean" ? (proofState.onchainAnchored ? "是" : "否") : "-"}
              </p>
              <p>
                <strong>生成时间：</strong> {formatTime(proofState.timestamp)}
              </p>
              {proofState.txHash ? (
                <p>
                  <strong>Tx Hash：</strong> {shortHash(proofState.txHash)}
                </p>
              ) : null}
            </section>

            <section className="agent-report-block">
              <h4>一句话结论</h4>
              <p>{proofConclusion}</p>
            </section>
          </div>
        ) : (
          <div className="reading-empty">还没有验证结果，请先在解读页点击“生成可验证证明”。</div>
        )}

        {proofDetailVisible && proofState ? (
          <div className="proof-detail-card">
            <h4>Proof 详情</h4>
            <p>
              <strong>Message：</strong> {proofState.message || "-"}
            </p>
            <p>
              <strong>Timestamp：</strong> {formatTime(proofState.timestamp)}
            </p>
            <p>
              <strong>Signature：</strong> {proofState.signature ? shortHash(proofState.signature) : "-"}
            </p>
            <p>
              <strong>Tx Hash：</strong> {proofState.txHash || "-"}
            </p>
          </div>
        ) : null}

        {proofState ? (
          <div className="anchor-card">
            <h4>登记链上锚点（可选）</h4>
            <div className="anchor-grid">
              <label>
                <span>Chain ID</span>
                <input
                  value={anchorForm.chainId}
                  onChange={(event) => setAnchorForm((current) => ({ ...current, chainId: event.target.value }))}
                  placeholder="84532"
                />
              </label>
              <label>
                <span>Tx Hash</span>
                <input
                  value={anchorForm.txHash}
                  onChange={(event) => setAnchorForm((current) => ({ ...current, txHash: event.target.value }))}
                  placeholder="0x..."
                />
              </label>
              <label className="wide">
                <span>Explorer URL（可选）</span>
                <input
                  value={anchorForm.explorerUrl}
                  onChange={(event) => setAnchorForm((current) => ({ ...current, explorerUrl: event.target.value }))}
                  placeholder="https://..."
                />
              </label>
            </div>
          </div>
        ) : null}

        <div className="panel-actions reading-actions">
          <button type="button" className="solid-btn" onClick={() => void onCopyProofSummary()} disabled={!proofState?.proofId}>
            复制证明摘要
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => void onFetchProofDetail()}
            disabled={!proofState?.proofId || proofDetailLoading || isRateLimited}
          >
            {proofDetailLoading ? "整理中..." : "查看 Proof 详情"}
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => void onAnchorProof()}
            disabled={!proofState?.proofId || anchorLoading || !canAnchor || isRateLimited}
          >
            {anchorLoading ? "登记中..." : "登记链上锚点"}
          </button>
          <button type="button" className="ghost-btn" onClick={onNavigateReading}>
            返回解读页
          </button>
        </div>
        {isRateLimited ? <p className="rate-limit-hint">请求过于频繁，请在 {retryCountdownSec} 秒后重试。</p> : null}
      </div>
    </section>
  );
}
