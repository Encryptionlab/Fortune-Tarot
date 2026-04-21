import { useState } from "react";
import type { AgentChatMessage, DrawnCard } from "../types/tarot";
import type { ReadingStage } from "../types/app";

export function useChatBeforeDraw() {
  const [homeView, setHomeView] = useState<"landing" | "workbench">("landing");
  const [cards, setCards] = useState<DrawnCard[]>([]);
  const [question, setQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState<AgentChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [readyToDraw, setReadyToDraw] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [suggestedNextPrompt, setSuggestedNextPrompt] = useState("");
  const [freeReading, setFreeReading] = useState("");
  const [aiReading, setAiReading] = useState("");
  const [generating, setGenerating] = useState(false);
  const [readingStage, setReadingStage] = useState<ReadingStage>("pending");
  const [hasTriggeredFormalReading, setHasTriggeredFormalReading] = useState(false);
  const [showAgentNarrative, setShowAgentNarrative] = useState(false);

  return {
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
  };
}
