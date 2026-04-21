import type { AgentConfigForm } from "../types/tarot";

type ProviderPreset = { value: AgentConfigForm["provider"]; label: string; defaultBaseUrl: string; note: string };
type FrameworkTemplate = { value: "companion" | "concise" | "coach"; label: string; content: string };

type AgentConfigPageProps = {
  walletAddress: string;
  advancedModeEnabled: boolean;
  setAdvancedModeEnabled: (updater: (current: boolean) => boolean) => void;
  advancedConfigDisabled: boolean;
  selectedFrameworkTemplate: "companion" | "concise" | "coach";
  setSelectedFrameworkTemplate: (value: "companion" | "concise" | "coach") => void;
  agentConfigSummaryVisible: boolean;
  setAgentConfigSummaryVisible: (updater: (current: boolean) => boolean) => void;
  savingConfig: boolean;
  agentForm: AgentConfigForm;
  setAgentForm: (updater: (current: AgentConfigForm) => AgentConfigForm) => void;
  providerPresets: ProviderPreset[];
  frameworkTemplates: FrameworkTemplate[];
  currentPreset?: ProviderPreset;
  strategySummary: string;
  compiledPromptPreview: string;
  onApplyProviderPreset: (provider: AgentConfigForm["provider"]) => void;
  onSaveAgentConfig: () => Promise<void>;
  onNavigateHome: () => void;
};

export function AgentConfigPage(props: AgentConfigPageProps) {
  const {
    walletAddress,
    advancedModeEnabled,
    setAdvancedModeEnabled,
    advancedConfigDisabled,
    selectedFrameworkTemplate,
    setSelectedFrameworkTemplate,
    agentConfigSummaryVisible,
    setAgentConfigSummaryVisible,
    savingConfig,
    agentForm,
    setAgentForm,
    providerPresets,
    frameworkTemplates,
    currentPreset,
    strategySummary,
    compiledPromptPreview,
    onApplyProviderPreset,
    onSaveAgentConfig,
    onNavigateHome
  } = props;

  return (
    <section className="agent-layout">
      <div className="card-panel">
        <p className="panel-tag">AI Agent 配置页</p>
        <h3>配置你的 AI 占卜师</h3>
        <p className="panel-desc">
          默认开放基础 AI API 配置与风格配置；高级模式仅用于策略细调。
          {!walletAddress ? " 当前未登录，请先连接钱包。" : ""}
        </p>

        <div className="panel-actions compact">
          <button
            type="button"
            className={`ghost-btn ${advancedModeEnabled ? "active-mini" : ""}`}
            onClick={() => setAdvancedModeEnabled((current) => !current)}
            disabled={advancedConfigDisabled}
          >
            {advancedModeEnabled ? "关闭策略细调" : "开启策略细调"}
          </button>
        </div>

        <div className="form-grid">
          <label>
            <span>Provider</span>
            <select
              value={agentForm.provider}
              onChange={(event) => onApplyProviderPreset(event.target.value as AgentConfigForm["provider"])}
              disabled={advancedConfigDisabled}
            >
              {providerPresets.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
            <em>{currentPreset?.note}</em>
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
              placeholder={currentPreset?.defaultBaseUrl || "https://api.openai.com/v1"}
              disabled={advancedConfigDisabled && agentForm.provider === "openai-compatible"}
            />
            <em>开放模式说明：目标服务可用性会直接影响稳定性。</em>
          </label>
          <label className="wide">
            <span>Framework 模板</span>
            <div className="inline-row">
              {frameworkTemplates.map((template) => (
                <button
                  key={template.value}
                  type="button"
                  className={`ghost-btn ${selectedFrameworkTemplate === template.value ? "active-mini" : ""}`}
                  onClick={() => {
                    setSelectedFrameworkTemplate(template.value);
                    setAgentForm((current) => ({ ...current, customFramework: template.content }));
                  }}
                  disabled={advancedConfigDisabled}
                >
                  {template.label}
                </button>
              ))}
            </div>
          </label>
          <label className="wide">
            <span>Framework（对 Agent 的调教）</span>
            <textarea
              value={agentForm.customFramework || ""}
              maxLength={2000}
              onChange={(event) => setAgentForm((current) => ({ ...current, customFramework: event.target.value }))}
              placeholder="可补充你的偏好风格、语气边界、输出结构。"
              disabled={advancedConfigDisabled}
            />
            <em>{(agentForm.customFramework || "").length} / 2000</em>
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

          {advancedModeEnabled ? (
            <>
              <label>
                <span>tone</span>
                <select
                  value={agentForm.strategy?.tone || "gentle"}
                  onChange={(event) =>
                    setAgentForm((current) => ({
                      ...current,
                      strategy: {
                        ...current.strategy,
                        tone: event.target.value as NonNullable<AgentConfigForm["strategy"]>["tone"]
                      }
                    }))
                  }
                  disabled={advancedConfigDisabled}
                >
                  <option value="gentle">温和</option>
                  <option value="direct">直接</option>
                  <option value="mystic">神秘</option>
                  <option value="practical">务实</option>
                </select>
              </label>
              <label>
                <span>depth</span>
                <select
                  value={agentForm.strategy?.depth || "balanced"}
                  onChange={(event) =>
                    setAgentForm((current) => ({
                      ...current,
                      strategy: {
                        ...current.strategy,
                        depth: event.target.value as NonNullable<AgentConfigForm["strategy"]>["depth"]
                      }
                    }))
                  }
                  disabled={advancedConfigDisabled}
                >
                  <option value="brief">简洁</option>
                  <option value="balanced">标准</option>
                  <option value="deep">深入</option>
                </select>
              </label>
              <label>
                <span>proofPolicy</span>
                <select
                  value={agentForm.strategy?.proofPolicy || "inherit"}
                  onChange={(event) =>
                    setAgentForm((current) => ({
                      ...current,
                      strategy: {
                        ...current.strategy,
                        proofPolicy: event.target.value as NonNullable<AgentConfigForm["strategy"]>["proofPolicy"]
                      }
                    }))
                  }
                  disabled={advancedConfigDisabled}
                >
                  <option value="inherit">继承默认</option>
                  <option value="encourage">主动鼓励</option>
                  <option value="suppress">低频提及</option>
                </select>
              </label>
              <label>
                <span>temperature (0-2)</span>
                <input
                  type="number"
                  min={0}
                  max={2}
                  step={0.1}
                  value={agentForm.strategy?.temperature ?? 0.7}
                  onChange={(event) =>
                    setAgentForm((current) => ({
                      ...current,
                      strategy: {
                        ...current.strategy,
                        temperature: Number(event.target.value)
                      }
                    }))
                  }
                  disabled={advancedConfigDisabled}
                />
              </label>
              <label>
                <span>maxTokens (256-4000)</span>
                <input
                  type="number"
                  min={256}
                  max={4000}
                  step={1}
                  value={agentForm.strategy?.maxTokens ?? 1024}
                  onChange={(event) =>
                    setAgentForm((current) => ({
                      ...current,
                      strategy: {
                        ...current.strategy,
                        maxTokens: Number(event.target.value)
                      }
                    }))
                  }
                  disabled={advancedConfigDisabled}
                />
              </label>
              <div className="summary-box wide">
                <h4>当前策略摘要</h4>
                <p>{strategySummary}</p>
                <button
                  type="button"
                  className="ghost-btn compact-ghost"
                  onClick={() => setAgentConfigSummaryVisible((current) => !current)}
                >
                  {agentConfigSummaryVisible ? "收起提交摘要" : "查看提交摘要"}
                </button>
                {agentConfigSummaryVisible ? <p className="summary-preview">{compiledPromptPreview}</p> : null}
              </div>
            </>
          ) : null}
        </div>

        <div className="panel-actions">
          {advancedModeEnabled ? (
            <>
              <button
                type="button"
                className="ghost-btn"
                onClick={() =>
                  setAgentForm((current) => ({
                    ...current,
                    customFramework: frameworkTemplates[0].content,
                    strategy: {
                      tone: "gentle",
                      depth: "balanced",
                      proofPolicy: "inherit",
                      temperature: 0.7,
                      maxTokens: 1024
                    }
                  }))
                }
              >
                恢复默认策略
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() =>
                  setAgentForm((current) => ({
                    ...current,
                    customFramework: "",
                    strategy: {
                      tone: undefined,
                      depth: undefined,
                      proofPolicy: undefined,
                      temperature: undefined,
                      maxTokens: undefined
                    }
                  }))
                }
              >
                一键清空高级配置
              </button>
            </>
          ) : null}
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setAgentForm((current) => ({ ...current, customPrompt: "", customFramework: "" }))}
          >
            清空风格与 Framework
          </button>
          <button type="button" className="ghost-btn" onClick={onNavigateHome}>
            返回首页
          </button>
          <button type="button" className="solid-btn" onClick={() => void onSaveAgentConfig()} disabled={savingConfig || !walletAddress}>
            {savingConfig ? "保存中..." : "保存 Agent 配置"}
          </button>
        </div>
        {advancedConfigDisabled ? (
          <div className="recovery-card">
            <h4>高级配置已被紧急开关关闭</h4>
            <p>系统已自动降级到基础模式，不影响主流程继续。请稍后再尝试高级配置。</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
