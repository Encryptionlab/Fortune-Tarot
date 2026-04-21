# Docs Rules / 文档规则

## 1) Scope / 适用范围
- This file defines how we create and maintain documents under `docs/`.
- 本文件定义 `docs/` 目录下文档的创建与维护规范。

## 2) Canonical Structure / 标准目录
- `docs/00-rules/`: rules and writing standards / 规则与标准
- `docs/01-product/`: product plans, PRD, UX copy / 产品方案、需求、交互文案
- `docs/02-engineering/`: technical docs, integration, architecture / 技术文档、对接说明、架构说明
- `docs/03-planning/`: open questions, TODO, decision tracking / 待确认问题、待办、决策记录

## 3) Language Policy / 语言规则
- Chinese first, with short English summary when helpful.
- 中文优先，必要时补充简短英文说明。
- If a file is bilingual, keep Chinese section first.
- 双语文档默认中文在前，英文在后。

## 4) Naming Convention / 命名规范
- Use kebab-case English filenames for new files, e.g. `api-integration-guide.md`.
- 新文档文件名使用英文 kebab-case，例如 `api-integration-guide.md`。
- One file should cover one topic only.
- 一份文档只讲一个主题。
- Add date in front for meeting notes when needed: `YYYY-MM-DD-topic.md`.
- 会议纪要可加日期前缀：`YYYY-MM-DD-topic.md`。

## 5) Required Sections / 建议固定结构
Each new document should include:
- `Goal / 目标`
- `Background / 背景`
- `Decision / 方案或决策`
- `Action Items / 执行项`
- `Risks / 风险与待确认`

## 6) Update Rules / 更新规则
- Prefer updating existing doc instead of creating duplicates.
- 优先更新已有文档，避免重复新建。
- If replacing an old doc, add a pointer at the top of the old file.
- 若替换旧文档，在旧文档顶部加跳转说明。
- Major changes should include a short "Change Log" section.
- 重大变更建议加简短“变更记录”小节。

## 7) Legacy Content / 历史文档处理
- Legacy Chinese folders (`主页方案`, `塔罗牌方案`, `黑客松`) are kept for compatibility.
- 历史中文目录（`主页方案`、`塔罗牌方案`、`黑客松`）暂时保留以兼容旧链接。
- New or updated docs must go to the canonical structure.
- 新增或更新文档必须写入标准目录结构。

## 8) Ownership / 维护责任
- Product owner maintains `01-product`.
- 产品负责人维护 `01-product`。
- Tech lead maintains `02-engineering`.
- 技术负责人维护 `02-engineering`。
- PM maintains `03-planning`.
- 项目经理维护 `03-planning`。

## 9) Standard Change Template / 标准修改建议模板
- The canonical template for post product-shaping change requests is:
  `docs/03-planning/change-request-feedback-template-V3.md`.
- 产品成型后，修改建议统一使用：
  `docs/03-planning/change-request-feedback-template-V3.md`。
- New requirement collection should default to this template unless explicitly replaced by a newer version.
- 后续需求收集默认使用该模板，除非明确发布更高版本替代。
- Version naming must increment by one each round: `V3 -> V4 -> V5 ...`.
- 版本命名按轮次递增：`V3 -> V4 -> V5 ...`，不得跳号或复用旧版本号。

## 10) Standard Issue Feedback Template / 标准问题反馈模板
- The canonical issue feedback template for V7 persistence work is:
  `docs/03-planning/v7-persistence-issue-feedback-checklist.md`.
- V7 持久化改动的问题反馈标准模板为：
  `docs/03-planning/v7-persistence-issue-feedback-checklist.md`。
- Keep this file as a blank template; save each filled report as a dated copy.
- 该文件保持空白模板；每次填写后的反馈应另存为带日期的新文件。
