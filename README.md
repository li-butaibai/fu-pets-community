# Fu Pets AI · 宠物社区管理后台（前端）

基于 **Vue 3 + TypeScript + Vite** 的生产级前端脚手架，内置工程化质量门禁、HTTP 封装、权限路由、国际化、测试与容器化部署。

## 技术栈

| 类别      | 选型                                                             |
| --------- | ---------------------------------------------------------------- |
| 框架      | Vue 3（`<script setup lang="ts">`）                              |
| 语言      | TypeScript（`strict: true`，禁用 `any`）                         |
| 构建      | Vite 8 + rolldown                                                |
| 样式      | Tailwind CSS 4 + SCSS                                            |
| UI 组件库 | Element Plus（`unplugin-vue-components` 按需自动引入）           |
| 状态管理  | Pinia（setup stores）                                            |
| 路由      | Vue Router（静态权限 + 路由守卫 + `keep-alive`）                 |
| HTTP      | Axios（统一响应解包、重试、取消、401 单飞刷新）                  |
| Mock      | MSW（Mock Service Worker，开发环境拦截网络层）                   |
| 国际化    | Vue I18n（zh-CN / en-US）                                        |
| 表单校验  | Zod + VeeValidate                                                |
| 测试      | Vitest + @vue/test-utils + Playwright E2E                        |
| 质量门禁  | ESLint + Prettier + Stylelint + Husky + lint-staged + Commitlint |
| 部署      | 多阶段 Dockerfile + Nginx（SPA 回退 / gzip / 缓存）              |

## 环境要求

- Node.js ≥ 20.19（推荐 22 LTS）
- pnpm ≥ 9（项目使用 pnpm；安装见下文）

## 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发服务器（默认关闭 MSW Mock、走真实后端；需要 Mock 时把 VITE_USE_MOCK 置为 true）
pnpm dev
```

打开 <http://127.0.0.1:5173>（需先启动后端），使用演示账号 `admin / 123456` 登录（或点击「一键演示登录」）。

## 脚本

| 命令                 | 说明                                                         |
| -------------------- | ------------------------------------------------------------ |
| `pnpm dev`           | 启动开发服务器（development 模式）                           |
| `pnpm dev:staging`   | 启动开发服务器（staging 模式）                               |
| `pnpm build`         | 类型检查 + 生产构建                                          |
| `pnpm build:test`    | 构建 test 环境                                               |
| `pnpm build:staging` | 构建 staging 环境                                            |
| `pnpm build:analyze` | 构建并生成 `stats.html` 体积分析报告                         |
| `pnpm preview`       | 本地预览 `dist/` 产物                                        |
| `pnpm typecheck`     | 类型检查（`vue-tsc --noEmit`）                               |
| `pnpm lint`          | ESLint 检查                                                  |
| `pnpm lint:fix`      | ESLint 自动修复                                              |
| `pnpm lint:style`    | Stylelint 检查                                               |
| `pnpm format`        | Prettier 格式化                                              |
| `pnpm test:unit`     | Vitest 单元 / 组件测试                                       |
| `pnpm test:coverage` | 生成覆盖率报告                                               |
| `pnpm test:e2e`      | Playwright E2E 测试（先执行 `pnpm exec playwright install`） |
| `pnpm docs:dev`      | 启动 VitePress 组件文档                                      |
| `pnpm docs:build`    | 构建组件文档                                                 |

## 环境变量

| 变量                | 说明                                           |
| ------------------- | ---------------------------------------------- |
| `VITE_APP_TITLE`    | 应用标题（浏览器标签页 + 页面标题）            |
| `VITE_API_BASE_URL` | 接口基础路径（开发环境为 `/api`）              |
| `VITE_API_TIMEOUT`  | Axios 超时时间（ms）                           |
| `VITE_USE_MOCK`     | 开发环境是否启用 MSW（`true`/`false`）         |
| `VITE_SOURCEMAP`    | Sourcemap 模式（`true`/`false`/`hidden`）      |
| `VITE_DROP_CONSOLE` | 生产构建是否移除 `console.*`（`true`/`false`） |
| `VITE_CDN_URL`      | 静态资源 CDN 前缀（默认 `/`）                  |
| `VITE_SENTRY_DSN`   | Sentry DSN（可选，用于错误上报）               |

不同环境对应 `.env` / `.env.development` / `.env.test` / `.env.staging` / `.env.production`；
本地覆盖请复制 `.env.example` 为 `.env.local`（已加入 `.gitignore`）。

## 目录结构

```
src/
├── api/                 # 接口模块（domain API + 请求/响应类型）
│   ├── types/           #   请求 Params/Payload 与响应 VO/DTO
│   ├── auth.ts
│   └── item.ts
├── assets/styles/       # Tailwind 入口、SCSS 变量
├── components/
│   ├── common/          # 通用组件（AppIcon、BaseTable）
│   └── business/        # 业务组件
├── composables/         # usePermission、useTheme、useTable、useTitle
├── constants/           # 常量、枚举、存储键
├── directives/          # v-permission 指令
├── layouts/             # DefaultLayout、BlankLayout
├── locales/             # zh-CN / en-US 语言包
├── mocks/               # MSW handlers / browser
├── plugins/             # i18n、monitor
├── router/              # 路由、守卫
├── stores/              # Pinia（auth / user / permission / tabsView / app）
├── utils/
│   ├── http/            # Axios 封装（index / cancel / retry / refresh / token）
│   ├── storage.ts       # 带 TTL 的 localStorage/sessionStorage 封装
│   ├── feedback.ts      # 统一 loading/message/dialog 适配器
│   ├── format.ts        # 日期/金额格式化
│   └── validate.ts      # Zod 校验 schema
└── views/               # 页面（login / dashboard / items / error）
```

## 代码质量与提交规范

- **ESLint**：Flat config，`no-explicit-any` 为 error，强制 `<script setup lang="ts">`。
- **Prettier**：无分号、单引号、100 列宽。
- **Stylelint**：SCSS + Vue，允许 Tailwind 指令。
- **Commitlint**：遵循 [Conventional Commits](https://www.conventionalcommits.org/)。
- **Husky + lint-staged**：提交前自动 lint/格式化，提交信息自动校验。

## 测试

```bash
pnpm test:unit        # 单元测试
pnpm test:coverage    # 覆盖率
pnpm exec playwright install  # 首次运行 E2E 前安装浏览器
pnpm test:e2e         # E2E 测试
```

## 构建分析 & 容器部署

```bash
pnpm build:analyze    # 生成 stats.html 体积分析

# Docker 构建并运行
docker build -t fu-pets-community .
docker run -p 80:80 fu-pets-community
```

Nginx 已内置 SPA 回退、gzip 静态压缩、`/assets/` 长缓存与 `/api/` 反向代理占位（见 `docker/nginx.conf`）。
