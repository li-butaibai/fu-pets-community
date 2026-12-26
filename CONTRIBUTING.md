# 贡献指南

## 分支命名

| 前缀         | 用途     |
| ------------ | -------- |
| `feat/*`     | 新功能   |
| `fix/*`      | 缺陷修复 |
| `refactor/*` | 重构     |
| `docs/*`     | 文档     |
| `chore/*`    | 杂项维护 |

## 提交规范（Conventional Commits）

提交信息遵循 `type(scope): subject`：

- `feat` / `fix` / `refactor` / `docs` / `style` / `test` / `perf` / `build` / `ci` / `chore`

示例：`feat(items): add item list pagination`

## TypeScript & Vue 约定

- 所有组件使用 `<script setup lang="ts">`。
- 禁用显式 `any`（`@typescript-eslint/no-explicit-any` 为 error）。
- 接口类型统一放在 `src/api/types/`，请求参数与响应体分离命名（`*Params` / `*Payload` / `*VO` / `*DTO`）。
- 使用 `import type` 引入仅类型依赖（项目启用了 `verbatimModuleSyntax`）。

## 新增页面 / 接口 / Store / 语言包

- **页面**：在 `src/views/` 下新增 `.vue`，并在 `src/router/routes.ts` 注册路由（按需设置 `meta.title` / `requiresAuth` / `permissions` / `keepAlive`）。
- **接口**：在 `src/api/<domain>.ts` 新增方法，类型放入 `src/api/types/<domain>.ts`。
- **Store**：在 `src/stores/` 使用 setup store（`defineStore('xxx', () => {...})`）。
- **文案**：同步补充 `src/locales/zh-CN.ts` 与 `src/locales/en-US.ts`，避免在视图内硬编码 UI 文案。

## 提交前检查清单

```bash
pnpm typecheck
pnpm lint
pnpm lint:style
pnpm test:unit -- --run
pnpm build
```

全部通过后再提交 PR。
