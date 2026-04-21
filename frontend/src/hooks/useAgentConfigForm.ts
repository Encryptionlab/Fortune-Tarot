import { useState } from "react";
import type { AgentConfigForm, PublicAgentConfig } from "../types/tarot";

type FrameworkTemplate = "companion" | "concise" | "coach";

export function useAgentConfigForm(initialAgentForm: AgentConfigForm) {
  const [agentConfig, setAgentConfig] = useState<PublicAgentConfig | null>(null);
  const [agentForm, setAgentForm] = useState<AgentConfigForm>(initialAgentForm);
  const [advancedModeEnabled, setAdvancedModeEnabled] = useState(false);
  const [selectedFrameworkTemplate, setSelectedFrameworkTemplate] = useState<FrameworkTemplate>("companion");
  const [advancedConfigDisabled, setAdvancedConfigDisabled] = useState(false);
  const [agentConfigSummaryVisible, setAgentConfigSummaryVisible] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  return {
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
  };
}
