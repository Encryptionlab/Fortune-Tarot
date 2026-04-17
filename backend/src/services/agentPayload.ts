import {
  AI_READING_REQUIREMENTS,
  AI_READING_SYSTEM_PROMPT
} from "../content/readingTemplates.js";
import type { ReadingCard } from "../types.js";

export type AgentPayload = {
  systemPrompt: string;
  developerPrompt: string;
  userPrompt: string;
  context: {
    question?: string;
    cards: Array<{
      name: string;
      position: ReadingCard["position"];
      reversed: boolean;
      meaning: string;
    }>;
  };
  outputGuide: {
    targetTone: string;
    structure: string[];
    safetyRules: string[];
  };
};

export function buildAgentPayload(cards: ReadingCard[], question?: string): AgentPayload {
  const normalizedCards = cards.map((card) => ({
    name: card.name,
    position: card.position,
    reversed: card.reversed,
    meaning: card.reversed ? card.meaningReverse : card.meaningUp
  }));

  const cardLines = normalizedCards
    .map(
      (card, index) =>
        `${index + 1}. ${card.position}｜${card.name}${card.reversed ? "（逆位）" : "（正位）"}｜牌义：${card.meaning}`
    )
    .join("\n");

  const developerPrompt = [
    "你将扮演用户自行接入的 AI 占卜师 Agent。",
    "请优先围绕用户情绪、关系状态、现实处境给出温和且具体的中文解读。",
    "输出必须建立在给定三张牌之上，不要脱离牌面自由发挥，不要使用命令式口吻。"
  ].join("\n");

  const userPrompt = [
    question ? `用户问题：${question}` : "用户没有提供额外问题，请做通用三牌解读。",
    "三张牌如下：",
    cardLines,
    "",
    "请按照过去 / 现在 / 未来的结构完成解读，并在结尾给出 1-2 条温和、可执行的建议。"
  ].join("\n");

  return {
    systemPrompt: AI_READING_SYSTEM_PROMPT,
    developerPrompt: [AI_READING_REQUIREMENTS, developerPrompt].join("\n\n"),
    userPrompt,
    context: {
      question,
      cards: normalizedCards
    },
    outputGuide: {
      targetTone: "情绪陪伴、真诚、具体、温和克制，不制造宿命感",
      structure: ["开场回应", "过去", "现在", "未来", "总结建议"],
      safetyRules: [
        "不要提供医疗、法律、投资等高风险专业结论",
        "不要制造恐吓、诅咒、绝对化命运判断",
        "建议应以支持和提醒为主，不替用户做决定"
      ]
    }
  };
}
