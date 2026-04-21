# Fortune Tarot Agent 化流程图与交互文案清单（MVP）

## 1. 文档目标

本清单用于在不改造后端代码的前提下，将当前项目整理为「可执行、可验证、可演示」的 Agent 产品方案，支持黑客松路演与评审沟通。

约束前提：

- 不新增后端接口。
- 不修改现有签名/哈希/验证逻辑。
- 仅通过前端编排与交互设计完成 Agent 化体验。

---

## 2. Agent 定位与边界

### 2.1 Agent 定位

`Fortune Guide Agent`：围绕“占卜结果生成 + 归属验证”提供端到端引导与自动流程编排。

### 2.2 负责范围（能做）

- 基于用户钱包登录态触发占卜流程。
- 调用现有 API 自动完成 proof 准备、签名确认、结果校验。
- 将技术结果翻译成用户可理解的「归属证明」结论。
- 生成可分享的证明摘要文案（proofId、hash、验证状态）。

### 2.3 非目标（不做）

- 不做自主链上交易执行。
- 不改后端存储模型与验证算法。
- 不引入新的风控/权限系统。

---

## 3. 输入与输出契约

### 3.1 输入

- 用户钱包登录态（Bearer Token）。
- 用户问题 `question`（可选）。
- 三张牌数据 `cards`（过去/现在/未来）。
- 用户选择是否进行 proof 流程与可选上链锚定。

### 3.2 输出

- 占卜文本 `readingText`。
- 证明标识 `proofId`。
- 文本哈希 `textHash`。
- 归属与一致性结果：
  - `hashMatched`
  - `signatureMatched`
  - `onchainAnchored`
- 可分享摘要（面向社媒/社区）。

---

## 4. API 编排清单（按现有能力）

主流程调用顺序：

1. `POST /auth/challenge`
2. `POST /auth/verify`
3. `POST /generate-reading`
4. `POST /proof/prepare`
5. 钱包签名（签 `message`，前端发起）
6. `POST /proof/confirm-signature`
7. `POST /proof/verify`
8. 可选：`POST /proof/anchor`
9. 可选：`GET /proof/:proofId`

---

## 5. Agent 状态机

状态定义：

- `INIT`
- `AUTHENTICATED`
- `READING_GENERATED`
- `PROOF_PREPARED`
- `PROOF_SIGNED`
- `PROOF_VERIFIED`
- `PROOF_ANCHORED`（可选）
- `FAILED`

状态流转图：

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> AUTHENTICATED: 钱包登录成功
  AUTHENTICATED --> READING_GENERATED: 生成占卜文本
  READING_GENERATED --> PROOF_PREPARED: prepare proof
  PROOF_PREPARED --> PROOF_SIGNED: 用户签名并确认
  PROOF_SIGNED --> PROOF_VERIFIED: verify proof
  PROOF_VERIFIED --> PROOF_ANCHORED: 可选登记链上锚点
  PROOF_VERIFIED --> [*]: 完成可验证结果
  PROOF_ANCHORED --> [*]: 完成链上增强结果

  INIT --> FAILED
  AUTHENTICATED --> FAILED
  READING_GENERATED --> FAILED
  PROOF_PREPARED --> FAILED
  PROOF_SIGNED --> FAILED
```

---

## 6. 关键判定规则（对外解释口径）

1. `hashMatched = true`：说明提交验证的文本与原始占卜文本一致，内容未被篡改。
2. `signatureMatched = true`：说明该 proof 确实由记录中的钱包地址签名确认，归属成立。
3. `onchainAnchored = true`：说明有链上锚点登记，可提供更强公开可审计性，但不是归属成立的唯一条件。

推荐对外一句话：

> 本项目通过“文本哈希一致性 + 钱包签名归属”完成可验证证明，上链锚定为可选增强层。

---

## 7. 逐屏交互文案清单（可直接给设计与前端）

### 7.1 屏幕 A：钱包登录

目标：完成身份绑定。

主标题：

- `连接钱包，确认你的占卜身份`

说明文案：

- `仅需签名登录消息，不会发起转账。`

按钮：

- 主按钮：`签名登录`
- 次按钮：`稍后再说`

异常提示：

- `登录状态已过期，请重新签名登录。`
- `签名地址与当前钱包不一致，请切换后重试。`

### 7.2 屏幕 B：占卜生成

目标：完成问题输入与结果生成。

主标题：

- `向 Fortune Guide 提问`

输入提示：

- `输入你当前最想确认的问题（可选）`

按钮：

- 主按钮：`开始占卜`

处理中提示：

- `正在解读牌面，请稍候...`

### 7.3 屏幕 C：结果确认与 Proof 准备

目标：引导用户进入可验证流程。

主标题：

- `你的占卜结果已生成`

说明文案：

- `你可以一键生成可验证证明，确认这份结果属于你的钱包身份。`

按钮：

- 主按钮：`生成可验证证明`
- 次按钮：`仅查看结果`

### 7.4 屏幕 D：Proof 签名确认

目标：让用户签署 proof 消息。

主标题：

- `签名确认结果归属`

说明文案：

- `你正在签署的是“占卜文本哈希声明”，不是交易授权。`

按钮：

- 主按钮：`立即签名`

异常提示：

- `签名失败，请在钱包中确认后重试。`
- `签名地址不匹配，请切换到发起登录的钱包。`

### 7.5 屏幕 E：验证结果

目标：清晰展示可验证结论。

主标题：

- `验证完成`

结果字段：

- `Proof ID`
- `Text Hash`
- `Hash Matched`
- `Signature Matched`
- `On-chain Anchored（可选）`

结果结论模板：

- 成功：`已确认：该占卜结果内容未被篡改，且已由你的钱包完成签名确认。`
- 部分失败（hash 不匹配）：`未通过：文本哈希不一致，请确认验证文本是否为原始结果。`
- 部分失败（signature 不匹配）：`未通过：签名归属不一致，请使用原钱包重新确认。`

按钮：

- 主按钮：`复制证明摘要`
- 次按钮：`查看 Proof 详情`
- 可选按钮：`登记链上锚点`

---

## 8. 异常处理清单（前端编排层）

1. 登录挑战不存在或过期：
   - 动作：重新请求 `/auth/challenge`。
   - 提示：`登录挑战已失效，请重新发起。`

2. 会话失效：
   - 动作：回到登录屏。
   - 提示：`登录状态已过期，请重新登录。`

3. 签名地址不匹配：
   - 动作：中断 proof 流程，提示切换钱包。
   - 提示：`当前签名钱包与 proof 归属地址不一致。`

4. 频率限制：
   - 动作：展示倒计时并允许重试。
   - 提示：`请求过于频繁，请稍后再试。`

5. proof 不存在：
   - 动作：返回结果页重新准备 proof。
   - 提示：`证明记录不存在，请重新生成。`

---

## 9. 分享文案模板（社区传播）

短版：

`我刚完成了一次 AI 塔罗占卜，并生成了可验证 Proof。结果内容哈希与钱包签名已通过校验。`

长版：

`我在 Fortune Tarot 完成了一次 AI 占卜。该结果已生成 Proof（含文本哈希与钱包签名），可用于验证内容一致性与归属真实性。`

字段拼接建议：

- `ProofID: {proofId}`
- `TextHash: {textHash}`
- `HashMatched: {hashMatched}`
- `SignatureMatched: {signatureMatched}`
- `Anchored: {onchainAnchored}`

---

## 10. MVP 验收标准

1. 用户可在 1 分钟内完成“登录 -> 占卜 -> proof -> 验证”全流程。
2. 至少 90% 正常请求能走通到 `PROOF_VERIFIED`。
3. 验证页必须同时展示：
   - 内容一致性（`hashMatched`）
   - 钱包归属（`signatureMatched`）
4. Demo 演示时可清晰回答评委问题：
   - 如何证明结果未被改动？
   - 如何证明结果属于该用户钱包？
   - 上链在流程中是必须还是增强？

---

## 11. 路演讲解 30 秒版本

`我们的 Agent 不只给出占卜结果，还给出可验证证明。流程是：钱包登录绑定身份，生成 AI 解读，随后对文本哈希声明进行钱包签名确认，最终验证“内容一致性 + 钱包归属”。上链锚定是可选增强，不依赖发币也能成立。这让娱乐型 AI 内容具备了可验证、可传播、可审计的产品价值。`
