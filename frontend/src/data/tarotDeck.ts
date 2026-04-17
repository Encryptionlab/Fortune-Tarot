import type { TarotCard } from "../types/tarot";

const majorArcana: TarotCard[] = [
  { id: "major-0", name: "愚者", arcana: "major", meaningUp: "新的旅程、自由探索、相信直觉。", meaningReverse: "冲动冒险、准备不足、方向飘忽。" },
  { id: "major-1", name: "魔术师", arcana: "major", meaningUp: "资源到位、行动力强、可以把想法落地。", meaningReverse: "分心、操控欲、能力没有被正用。" },
  { id: "major-2", name: "女祭司", arcana: "major", meaningUp: "内在智慧、冷静观察、等待信息浮现。", meaningReverse: "压抑感受、判断失真、忽略直觉。" },
  { id: "major-3", name: "皇后", arcana: "major", meaningUp: "滋养、创造、关系与物质丰盛。", meaningReverse: "过度付出、依赖、忽视自我照顾。" },
  { id: "major-4", name: "皇帝", arcana: "major", meaningUp: "秩序、责任、掌控局面。", meaningReverse: "固执僵化、控制过强、缺乏弹性。" },
  { id: "major-5", name: "教皇", arcana: "major", meaningUp: "传统、导师、稳定价值观。", meaningReverse: "教条束缚、盲从规则、失去个人判断。" },
  { id: "major-6", name: "恋人", arcana: "major", meaningUp: "连接、选择、价值一致。", meaningReverse: "犹豫不决、关系失衡、内外不一致。" },
  { id: "major-7", name: "战车", arcana: "major", meaningUp: "推进、胜利、强势执行。", meaningReverse: "失控、急躁、方向混乱。" },
  { id: "major-8", name: "力量", arcana: "major", meaningUp: "温柔坚定、耐心、内在韧性。", meaningReverse: "自我怀疑、情绪失控、消耗过度。" },
  { id: "major-9", name: "隐士", arcana: "major", meaningUp: "独处沉淀、寻找答案、谨慎前进。", meaningReverse: "封闭退缩、过度孤立、迟迟不动。" },
  { id: "major-10", name: "命运之轮", arcana: "major", meaningUp: "转机、周期变化、顺势而为。", meaningReverse: "停滞、反复、难以掌握节奏。" },
  { id: "major-11", name: "正义", arcana: "major", meaningUp: "公平、清晰决定、承担结果。", meaningReverse: "失衡、偏见、责任被回避。" },
  { id: "major-12", name: "倒吊人", arcana: "major", meaningUp: "换角度、暂停、主动等待。", meaningReverse: "拖延、无谓牺牲、卡住不前。" },
  { id: "major-13", name: "死神", arcana: "major", meaningUp: "结束旧阶段、彻底更新、脱胎换骨。", meaningReverse: "抗拒结束、惯性延续、放不下过去。" },
  { id: "major-14", name: "节制", arcana: "major", meaningUp: "平衡、整合、循序渐进。", meaningReverse: "失衡、极端、节奏紊乱。" },
  { id: "major-15", name: "恶魔", arcana: "major", meaningUp: "欲望、束缚、面对真实执念。", meaningReverse: "解除控制、醒悟、开始挣脱。" },
  { id: "major-16", name: "高塔", arcana: "major", meaningUp: "突变、真相击穿、旧结构崩塌。", meaningReverse: "延迟爆发、勉强维持、抗拒改变。" },
  { id: "major-17", name: "星星", arcana: "major", meaningUp: "希望、疗愈、重新看见远方。", meaningReverse: "失望、信心低落、方向感减弱。" },
  { id: "major-18", name: "月亮", arcana: "major", meaningUp: "潜意识、敏感、信息尚不完整。", meaningReverse: "迷雾散去、真相显现、焦虑缓解。" },
  { id: "major-19", name: "太阳", arcana: "major", meaningUp: "明朗、成功、生命力回升。", meaningReverse: "短暂阴影、热情下降、成果延迟。" },
  { id: "major-20", name: "审判", arcana: "major", meaningUp: "觉醒、复盘、作出关键回应。", meaningReverse: "逃避召唤、反思不足、难以翻篇。" },
  { id: "major-21", name: "世界", arcana: "major", meaningUp: "完成、整合、进入下一阶段。", meaningReverse: "收尾未完、目标未闭环、差最后一步。" }
];

const suitLabels = {
  wands: "权杖",
  cups: "圣杯",
  swords: "宝剑",
  pentacles: "星币"
} as const;

const suitMeanings = {
  wands: ["行动机会", "热情扩张", "敢于启动", "创造力被看见", "目标推进", "阶段胜利", "防守立场", "快速变化", "持续前行", "压力负担", "灵感消息", "探索起点", "积极投入", "魅力表达"],
  cups: ["情绪流动", "关系萌芽", "心意交流", "稳定庆祝", "失落回看", "支持到来", "回忆牵引", "主动离开", "心愿满足", "情感圆满", "直觉讯息", "温柔邀约", "关怀成熟", "感性主导"],
  swords: ["决断开始", "僵局平衡", "受伤课题", "休整沉淀", "冲突代价", "理性胜出", "隐忍前行", "束缚感", "压力顶点", "结束与清场", "真相到来", "好奇沟通", "逻辑推进", "清醒掌控"],
  pentacles: ["现实机会", "资源协作", "执行打磨", "稳定根基", "焦虑匮乏", "慷慨交换", "长期投入", "谨慎守成", "成果累积", "圆满丰收", "务实消息", "学习技能", "可靠成长", "物质成熟"]
} as const;

const reversedMeanings = {
  wands: ["迟疑收缩", "内耗分散", "行动被拖住", "基础不稳", "争执竞争", "骄傲回落", "防线松动", "节奏延误", "耐心不足", "负担失衡", "消息失真", "方向摇摆", "热情退潮", "冲动冒进"],
  cups: ["情绪压抑", "关系不明", "表达受阻", "热闹过后空心", "难放下失望", "支持不足", "沉迷过去", "逃避情绪", "满足落空", "关系失衡", "直觉混乱", "不切实际", "过度情绪化", "敏感失控"],
  swords: ["判断失误", "犹豫拖延", "伤口反复", "无法休息", "争执升级", "胜而无益", "计划暴露", "自我设限", "焦虑失眠", "旧局难断", "信息误读", "表达尖锐", "执行过硬", "控制欲过强"],
  pentacles: ["机会落空", "配合失衡", "技能停滞", "安全感不足", "财务紧张", "交换不公", "回报延迟", "保守僵化", "结果缓慢", "成果未稳", "消息拖延", "不够务实", "成长乏力", "物质依赖"]
} as const;

const court = ["侍从", "骑士", "皇后", "国王"] as const;
const rank = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"] as const;

const minorArcana = (Object.keys(suitLabels) as Array<keyof typeof suitLabels>).flatMap((suit) => {
  const numbered = rank.map((label, index) => ({
    id: `${suit}-${index + 1}`,
    name: `${suitLabels[suit]}${label}`,
    arcana: "minor" as const,
    suit,
    meaningUp: suitMeanings[suit][index],
    meaningReverse: reversedMeanings[suit][index]
  }));

  const courts = court.map((label, index) => ({
    id: `${suit}-court-${index + 1}`,
    name: `${suitLabels[suit]}${label}`,
    arcana: "minor" as const,
    suit,
    meaningUp: suitMeanings[suit][10 + index],
    meaningReverse: reversedMeanings[suit][10 + index]
  }));

  return [...numbered, ...courts];
});

export const tarotDeck: TarotCard[] = [...majorArcana, ...minorArcana];

