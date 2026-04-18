# Fortune Tarot

基于说明文档实现的 MVP 骨架，包含：

- React + Vite 前端
- Express + TypeScript 后端
- 钱包连接与 ERC20 支付解锁入口
- 可定义解读接口与链上验单骨架

## 目录结构

```text
frontend/   Web 前端
backend/    API 服务
```

## 快速开始

1. 安装依赖：`npm install`
2. 复制环境变量：
   - `frontend/.env.example` -> `frontend/.env`
   - `backend/.env.example` -> `backend/.env`
3. 启动前端：`npm run dev:frontend`
4. 启动后端：`npm run dev:backend`

## 当前已完成

- 三张牌抽牌流程
- 免费模板解读
- AI自定义配置风格
- AI 解读接口接入点
- ERC20 支付与后端验单骨架


