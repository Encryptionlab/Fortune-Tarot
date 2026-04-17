import { tarotDeck } from "../data/tarotDeck";
import type { DrawnCard, TarotCard } from "../types/tarot";

const positions: DrawnCard["position"][] = ["过去", "现在", "未来"];
const demoCardIds = new Set(["major-0", "major-1", "major-2", "major-3", "major-4"]);

const majorCardImageMap: Record<string, string> = {
  "major-0": "/cards/major/00-the-fool.png",
  "major-1": "/cards/major/01-the-magician.png",
  "major-2": "/cards/major/02-the-high-priestess.png",
  "major-3": "/cards/major/03-the-empress.png",
  "major-4": "/cards/major/04-the-emperor.png"
};

export type DrawMode = "full" | "demo-existing";

const fixedDemoSpread: Array<{
  id: string;
  position: DrawnCard["position"];
  reversed: boolean;
}> = [
  { id: "major-1", position: "过去", reversed: false },
  { id: "major-2", position: "现在", reversed: true },
  { id: "major-3", position: "未来", reversed: false }
];

export function shuffleDeck(deck: TarotCard[]): TarotCard[] {
  const copy = [...deck];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function riffleShuffle(deck: TarotCard[]): TarotCard[] {
  const splitOffset = Math.floor(Math.random() * 7) - 3;
  const splitIndex = Math.min(deck.length - 1, Math.max(1, Math.floor(deck.length / 2) + splitOffset));
  const left = deck.slice(0, splitIndex);
  const right = deck.slice(splitIndex);
  const result: TarotCard[] = [];

  while (left.length > 0 || right.length > 0) {
    if (left.length === 0) {
      result.push(right.shift() as TarotCard);
      continue;
    }
    if (right.length === 0) {
      result.push(left.shift() as TarotCard);
      continue;
    }

    const takeLeft = Math.random() > 0.5;
    result.push((takeLeft ? left : right).shift() as TarotCard);
  }

  return result;
}

function cutDeck(deck: TarotCard[]): TarotCard[] {
  const cutIndex = Math.floor(Math.random() * (deck.length - 1)) + 1;
  return [...deck.slice(cutIndex), ...deck.slice(0, cutIndex)];
}

function prepareDeckForReading(deck: TarotCard[]): TarotCard[] {
  const firstShuffle = shuffleDeck(deck);
  const riffled = riffleShuffle(firstShuffle);
  return cutDeck(riffled);
}

function getPool(mode: DrawMode): TarotCard[] {
  if (mode === "demo-existing") {
    return tarotDeck.filter((card) => demoCardIds.has(card.id));
  }
  return tarotDeck;
}

function drawFixedDemoCards(): DrawnCard[] {
  return fixedDemoSpread.map((item) => {
    const matchedCard = tarotDeck.find((card) => card.id === item.id);
    if (!matchedCard) {
      throw new Error(`演示卡牌未找到：${item.id}`);
    }
    return {
      ...matchedCard,
      position: item.position,
      reversed: item.reversed
    };
  });
}

export function drawThreeCards(mode: DrawMode = "full"): DrawnCard[] {
  if (mode === "demo-existing") {
    return drawFixedDemoCards();
  }

  const pool = getPool(mode);
  const preparedDeck = prepareDeckForReading(pool);

  return preparedDeck.slice(0, 3).map((card, index) => ({
    ...card,
    position: positions[index],
    // Tarot reading keeps the possibility of reversals for every card.
    reversed: Math.random() < 0.5
  }));
}

export function getCardImagePath(cardId: string): string | null {
  return majorCardImageMap[cardId] || null;
}

export function buildFreeReading(cards: DrawnCard[]): string {
  return (
    cards
      .map((card) => {
        const meaning = card.reversed ? card.meaningReverse : card.meaningUp;
        return `${card.position}抽到${card.name}${card.reversed ? "（逆位）" : "（正位）"}，说明这一阶段的关键词是${meaning}`;
      })
      .join("；") + "。整体来看，这次牌面更像是在提醒你先看清节奏，再决定下一步该推进、调整还是放手。"
  );
}
