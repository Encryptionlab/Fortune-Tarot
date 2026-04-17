
# Fortune Tarot 卡牌生成 Prompt 指南（重返未来1999风格）

## 一、目标

本指南用于生成统一风格的塔罗牌插画，风格参考《重返未来：1999》。

目标：
- 风格统一（78张一致）
- 可批量生成
- 适配塔罗视觉体系
- 可用于商业项目

---

## 二、风格定义

### 核心风格关键词

```
vintage illustration, art deco, surreal, mysterious, retro 1920s, painterly, soft texture, muted colors, cinematic lighting, symbolic composition
```

### 风格特征

- 复古（1920s）
- 艺术装饰风（Art Deco）
- 神秘 / 象征主义
- 低饱和配色
- 电影级光影
- 居中构图
- 插画质感（非写实）

---

## 三、统一 Prompt 模板

```
tarot card illustration, [CARD_DESCRIPTION], 
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic, 
cinematic lighting, soft painterly texture, muted color palette, symbolic composition, 
highly detailed, elegant, centered composition, 
ornate border frame, tarot card design, no text, no watermark, 
consistent style, professional illustration
```

说明：

- 仅替换 `[CARD_DESCRIPTION]`
- 其他部分必须保持一致

---

## 四、示例卡牌 Prompt

### 1. The Fool

```
tarot card illustration, a young wanderer standing on the edge of a cliff, holding a small bag, a white dog beside him, feeling carefree and curious, 
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic, 
cinematic lighting, soft painterly texture, muted color palette, symbolic composition, 
highly detailed, elegant, centered composition, 
ornate border frame, tarot card design, no text, no watermark, 
consistent style, professional illustration
```

---

### 2. The Magician

```
tarot card illustration, a mysterious magician standing behind a table with symbolic objects, one hand pointing upward and one downward, representing power and control, 
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic, 
cinematic lighting, soft painterly texture, muted color palette, symbolic composition, 
highly detailed, elegant, centered composition, 
ornate border frame, tarot card design, no text, no watermark, 
consistent style, professional illustration
```

---

### 3. The Lovers

```
tarot card illustration, two figures standing under a symbolic celestial light, representing connection and choice, emotional and spiritual bond, 
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic, 
cinematic lighting, soft painterly texture, muted color palette, symbolic composition, 
highly detailed, elegant, centered composition, 
ornate border frame, tarot card design, no text, no watermark, 
consistent style, professional illustration
```

---

## 五、统一风格关键约束

必须固定以下内容：

### 固定风格段
```
in the style of vintage surreal illustration, art deco, mysterious, retro 1920s aesthetic
```

### 固定构图
```
centered composition, ornate border frame, tarot card design
```

### 固定质量
```
highly detailed, professional illustration
```

---

## 六、Midjourney 参数建议

```
--ar 2:3 --v 6 --style raw --q 1
```

说明：

- 比例：2:3（卡牌比例）
- style raw：减少风格漂移
- q 1：平衡质量与成本

---

## 七、Stable Diffusion 配置

### 推荐模型
- SDXL
- DreamShaper XL

### 负面 Prompt

```
text, watermark, logo, blurry, low quality, extra limbs, distorted, anime, cartoon, oversaturated colors
```

---

## 八、卡背 Prompt

```
tarot card back design, symmetrical celestial pattern, art deco, vintage mystical design, gold ornament lines, dark purple background, glowing subtle light, 
highly detailed, elegant, no text, perfectly symmetrical, centered composition
```

要求：

- 完全对称
- 无文字
- 深色 + 金色风格

---

## 九、批量生成策略

### 不推荐

- 手动逐张写 Prompt

### 推荐流程

1. 建立卡牌描述表
2. 使用模板批量替换 `[CARD_DESCRIPTION]`
3. 批量生成
4. 统一筛选

---

## 十、关键建议

- 优先保证风格统一
- 不要追求单张完美
- 先生成 3 张测试
- 再扩展至 78 张

---

## 十一、总结

本指南确保：

- 卡牌视觉统一
- 生成效率高
- 可直接用于开发项目

适用于：
- Midjourney
- Stable Diffusion
- Leonardo AI
