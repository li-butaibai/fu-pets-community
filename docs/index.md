# Fu Pets AI 前端文档

基于 **Vue 3 + TypeScript + Vite** 的宠物社区管理后台。

## 技术栈

- Vue 3（`<script setup lang="ts">`）+ TypeScript（strict）
- Vite + Tailwind CSS + SCSS
- Element Plus（按需自动引入）
- Vue Router（静态权限 + 路由守卫）+ Pinia
- Axios HTTP 封装（重试 / 取消 / 401 刷新）+ MSW Mock
- Vue I18n（中 / 英双语）

## 快速开始

```bash
pnpm install
pnpm dev
```

## 组件

- [BaseTable](./components/base-table.md) — 通用表格 / 搜索 / 分页封装
