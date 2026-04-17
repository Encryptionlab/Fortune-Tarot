# Fortune Tarot `customPrompt` 前端接入清单

本文档用于给前端开发直接对照使用，目标是以**最小接入成本**把 `customPrompt` 能力接入当前黑客松版本页面。

适用前提：

- 当前后端已经支持 `customPrompt` 的保存、读取和正式占卜生效
- 当前版本只开放 `customPrompt`
- 当前版本不开放 `customFramework`
- 当前版本中 `customPrompt` 最大长度为 `1200` 字符

---

## 1. 功能定位

`customPrompt` 的定位不是让用户重写系统 Prompt，而是让用户补充自己的占卜师风格偏好。

前端文案建议理解为：

- 自定义占卜风格
- 占卜师补充设定
- 回答风格补充说明

不建议使用的文案：

- 自定义规则引擎
- 自定义系统 Prompt
- 自定义逻辑框架

这样可以避免用户误解为自己能够覆盖整套系统行为。

---

## 2. 前端最小要做的内容

前端只需要新增下面 4 件事：

1. 在 Agent 配置页新增一个 `customPrompt` 文本输入区。
2. 读取 `/agent/config` 时把 `customPrompt` 回填到输入区。
3. 保存 `/agent/config` 时把 `customPrompt` 一起提交。
4. 在输入区做 `1200` 字符限制和字数提示。

这一版不需要做：

- `customFramework` 输入区
- 多段 Prompt 配置器
- Prompt 模板库
- 复杂变量插槽系统
- Prompt 历史版本管理

---

## 3. 推荐页面位置

推荐把 `customPrompt` 放在 Agent 配置页中，位置排在下面顺序：

1. 模型选择 `model`
2. API Key 输入 `apiKey`
3. Base URL 输入 `baseUrl`
4. 自定义占卜风格 `customPrompt`
5. 保存按钮

原因：

- 用户会自然理解为这仍然属于 Agent 配置的一部分
- 不会打断主占卜页面
- 和“登录后进入头像菜单，再进入 Agent 配置页”的产品方向一致

---

## 4. 字段规范

### 4.1 字段名

前后端统一字段名：

```ts
customPrompt
```

### 4.2 字段类型

```ts
string
```

### 4.3 字段约束

- 可为空
- 最大 `1200` 字符
- 前端提交前应先做 `trim()`
- 如果用户输入为空字符串，可直接传空字符串，后端会按未设置处理

### 4.4 推荐 placeholder

推荐占位文案：

```text
例如：请用温柔、清晰、不过度宿命化的语气解读，优先给出可执行建议，避免制造焦虑。
```

---

## 5. 接口对接规范

### 5.1 读取配置

接口：

```text
GET /agent/config
```

前端重点读取字段：

```json
{
  "provider": "openai-compatible",
  "model": "gpt-4.1-mini",
  "baseUrl": "https://api.openai.com/v1",
  "customPrompt": "请用温柔、坚定、不过度宿命化的方式解读。",
  "configured": true,
  "updatedAt": 1770000000000
}
```

前端处理：

- 页面进入 Agent 配置页时请求一次
- 若返回了 `customPrompt`，则直接回填文本框
- 若未返回或为空，则文本框显示为空

### 5.2 保存配置

接口：

```text
POST /agent/config
```

请求体示例：

```json
{
  "provider": "openai-compatible",
  "model": "gpt-4.1-mini",
  "apiKey": "sk-xxx",
  "baseUrl": "https://api.openai.com/v1",
  "customPrompt": "请用温柔、坚定、不过度宿命化的方式解读。"
}
```

返回示例：

```json
{
  "provider": "openai-compatible",
  "model": "gpt-4.1-mini",
  "baseUrl": "https://api.openai.com/v1",
  "customPrompt": "请用温柔、坚定、不过度宿命化的方式解读。",
  "configured": true,
  "updatedAt": 1770000000000
}
```

前端处理：

- 点击保存时，与其他 Agent 配置字段一起提交
- 保存成功后，用返回值更新本地页面状态
- 不需要单独为 `customPrompt` 做另一条接口

---

## 6. 输入框交互建议

### 6.1 输入组件类型

推荐使用：

```text
textarea
```

不建议用单行输入框，因为用户通常会写 2 到 5 句风格要求。

### 6.2 字数提示

推荐在输入区右下方显示：

```text
已输入 238 / 1200
```

或：

```text
剩余 962 字
```

### 6.3 超限处理

推荐处理方式：

- 前端直接限制最多输入 `1200`
- 或超过后阻止保存并提示错误

推荐错误提示：

```text
自定义 Prompt 不能超过 1200 个字符
```

### 6.4 空值处理

若用户清空输入框：

- 允许保存
- 视为关闭自定义风格补充

推荐提示文案：

```text
留空则使用系统默认占卜风格
```

---

## 7. 推荐 UI 文案

### 7.1 区块标题

推荐标题：

```text
自定义占卜风格
```

备选：

```text
占卜师补充设定
```

### 7.2 说明文案

推荐说明：

```text
你可以补充回答语气、表达偏好和建议风格。该设定只作为补充参考，不会覆盖系统规则。
```

### 7.3 空状态说明

推荐：

```text
未设置时，将使用默认占卜师风格。
```

### 7.4 保存成功提示

推荐：

```text
Agent 配置已保存
```

或：

```text
自定义占卜风格已更新
```

---

## 8. 推荐前端本地状态

前端最少可以这样管理：

```ts
type AgentConfigFormState = {
  provider: "openai-compatible";
  model: string;
  apiKey: string;
  baseUrl: string;
  customPrompt: string;
};
```

如果页面中还要显示服务器状态，可以再额外维护：

```ts
type AgentConfigViewState = {
  configured: boolean;
  updatedAt?: number;
};
```

---

## 9. 推荐校验顺序

点击保存时，建议按以下顺序校验：

1. 校验 `model` 是否为空
2. 校验 `apiKey` 是否为空
3. 校验 `baseUrl` 是否符合 URL 格式
4. 校验 `customPrompt.length <= 1200`
5. 通过后再提交接口

这样可以让前端错误提示更直接，不必全部依赖后端报错。

---

## 10. 推荐接入顺序

如果你要按最小成本推进，建议前端按这个顺序接：

1. 先在 Agent 配置页加一个 `textarea`
2. 接入 `/agent/config` 读取回填
3. 接入 `/agent/config` 保存提交
4. 加上 `1200` 字符限制和提示
5. 最后再微调样式和提示文案

这样做的好处是：

- 接入快
- 风险低
- 不影响现有正式占卜链路

---

## 11. 这一版明确不做的事

为避免范围膨胀，这一版明确不做：

- `customFramework`
- 用户编辑系统级 Prompt
- Prompt 模块拖拽编排
- 多模板切换
- 一键生成 Prompt
- Prompt 分享市场

---

## 12. 一句话结论

前端当前只需要把 `customPrompt` 当成 Agent 配置页中的一个普通补充字段接入即可：

```text
可读、可写、可回填、限长 1200 字符，
但不把它设计成可覆盖系统逻辑的高级配置器。
```
