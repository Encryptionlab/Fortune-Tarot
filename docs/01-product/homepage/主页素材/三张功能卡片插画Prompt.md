# Fortune Tarot 三张功能卡片插画 Prompt

本文件用于生成首页三张功能卡片所需的插画素材。

对应卡片：

1. 抽取塔罗牌
2. 查看基础解读
3. 解锁 AI 深度指引

使用原则：
- 保持与主页整体风格一致
- 保持与卡牌生成风格体系接近
- 不出现文字、水印、Logo
- 不要现代 UI 元素
- 适合放入首页下方三张功能卡片中

建议统一风格方向：

- vintage illustration
- art deco
- mysterious
- retro fantasy
- muted colors
- cinematic lighting
- elegant
- dark celestial atmosphere

建议统一基础模板：

```text
feature card illustration, [SCENE_DESCRIPTION],
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

说明：
- 只替换 `[SCENE_DESCRIPTION]`
- 如果后续发现风格不够统一，可以固定更多约束词

---

## 1. 抽取塔罗牌

### 文件名

```text
feature-draw-cards.png
```

### 场景目标

表现“抽牌”这一步的仪式感。

画面重点：
- 多张塔罗牌卡背
- 略微扇形展开
- 带金色装饰边框
- 有星点、微光、悬浮感
- 神秘但不夸张

### 推荐 Prompt

```text
feature card illustration, several tarot cards with ornate backs arranged in a slight fan shape on a dark mystical surface, glowing subtly with gold line details and tiny starlight particles, elegant celestial atmosphere, a sense of ritual and quiet anticipation,
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

### 可选增强版

如果你想让画面更接近“卡背精致感”，可以用这个版本：

```text
feature card illustration, three to five ornate tarot cards with richly decorated backs, slightly fanned out in the foreground, embossed gold ornament lines, subtle moon and star symbols, floating above a dark reflective surface with gentle magical glow, refined and mysterious,
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

---

## 2. 查看基础解读

### 文件名

```text
feature-basic-reading.png
```

### 场景目标

表现“阅读、理解、查看基础结果”的过程。

画面重点：
- 一本打开的古书
- 轻微发光
- 安静、可信、温和
- 可有水晶或柔和辅助物件
- 不出现真实可读文字

### 推荐 Prompt

```text
feature card illustration, an open mystical book resting on a dark surface, soft golden light glowing from its pages, subtle crystal accents nearby, quiet and trustworthy atmosphere, symbolic reading and interpretation, elegant and calm composition,
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

### 可选增强版

如果你想让它更偏“神秘书卷感”，可以用这个版本：

```text
feature card illustration, an ancient open book with softly glowing pages, resting beside a small crystal on a dark mystical table, surrounded by faint celestial dust and warm golden highlights, serene, thoughtful, and gently magical, no readable writing,
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

---

## 3. 解锁 AI 深度指引

### 文件名

```text
feature-ai-guidance.png
```

### 场景目标

表现“更深入的洞察、法阵、专属回应”的感觉。

画面重点：
- 中央发光核心
- 法阵、星盘、几何光环
- 宇宙感、回应感
- 聚焦清晰，不要太杂
- 神秘但不能有邪典感

### 推荐 Prompt

```text
feature card illustration, a luminous mystical sigil with concentric celestial rings and geometric star patterns, glowing softly from the center with refined golden light, floating in a dark cosmic atmosphere, suggesting deeper insight and personal guidance,
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

### 可选增强版

如果你想更偏“星盘 + 光核”效果，可以用这个版本：

```text
feature card illustration, an elegant celestial diagram with circular star map lines, sacred geometric rings, and a glowing radiant core at the center, suspended in a deep dark-purple cosmic background, mysterious yet gentle, focused and refined,
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic,
cinematic lighting, soft painterly texture, muted color palette, symbolic composition,
highly detailed, elegant, dark celestial atmosphere, gold accents,
no text, no watermark, no logo, no letters,
professional illustration, consistent visual style
```

---

## 4. 使用建议

建议生成顺序：

1. 先各生成 1 张基础版
2. 看三张在首页里是否统一
3. 如果不统一，再尝试各自的增强版

建议优先检查：

- 三张图是否像同一套视觉系统
- 金色亮度是否一致
- 暗部是否太黑
- 是否出现多余文字或不规则图形
- 放进功能卡片后是否清晰可辨

---

## 5. 如果后续还要更统一

如果你后面发现三张图还是不够像同一组，可以统一追加这些限制：

```text
same visual language, same border treatment, same lighting mood, same tonal balance, same mystical luxury aesthetic
```

如果你愿意，下一步我还可以继续帮你补：

1. 这三张卡片插画的 OpenAI Image API 调用参数建议
2. 把这三条 Prompt 转成程序可读取的 JSON 配置

