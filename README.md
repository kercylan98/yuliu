# 预流 (Yuliu) — 日级事件驱动现金流时点预测应用

> 只算账、只呈现，不推荐开源节流、不推荐借贷渠道、不做理财建议。

「预流」是面向真实个人现金流时点压力的多端应用（Web 桌面端 + 移动端 PWA + 后端持久化）。它不以“月总收入 − 月总支出”拍脑袋，而是基于**日级事件流水**逐日推进现金余额与债务余额，实时回答四个核心问题：

1. **哪一天会穿底 / 全程最低点（斩杀线）剩多少可动用缓冲？**
2. **改一个数字后，究竟哪些期数变了、哪些期数完全没变？**
3. **哪个月分期/月供结束会自动释放多少刚性支出（拐点）？**
4. **不同融资/收入/生活费情景并列对比，总利息和最低缓冲各差多少？**

---

## 核心能力一览

- **纯前端本地优先 + 零陌生默认数据**：首次打开从空白引导页创建你自己的专属账本，全部计算基于浏览器内置 `@yuliu/shared` 精确 `decimal.js` 引擎实时同步完成，默认保存在本机 `localStorage`（隐私可控，离线可用 PWA）。也提供「先用示例账本逛逛」一键体验入口。
- **压缩导出 / 导入与一键分享**：支持浏览器原生 Gzip 压缩导出 `.yuliu` 数据包、生成压缩分享链接（`#share=YL1:...`）与口令码（方便发给专业分析师协助分析或跨设备同步），以及无服务端依赖的 UTF-8 `.csv` 表格导出。
- **概率情景与真实分支扇形图**：支持对任意条目设定 0%–100% 发生概率与备选金额（快捷滑块拖拽），引擎实时枚举精确分支并绘制「乐观 / 加权期望 / 悲观」扇形分支图，实时计算达标安全概率与不断流概率，支持点击高亮任意单条分支轨迹。
- **全沙盒自定义情景对比**：支持基于当前账本创建无限自定义假设情景，修改/新增/停用任意条目而不影响真实账本，并列对比最低可花余额、总利息与期末余额。
- **外观与偏好设置**：支持明亮 / 暗黑 / 跟随系统无闪烁切换、简体中文 / English 界面切换、货币符号切换、小数位柔化显示与数字平滑过渡动画。
- **可选后端持久化（SQLite ↔ PostgreSQL）**：`apps/server` 保留完整的 Fastify REST API、SQLite/PostgreSQL 双存储驱动、数据迁移 CLI 与第 9 节自动化回归测试。

---

## 技术栈与目录结构

使用 **pnpm workspace** 组织 Monorepo：

```text
.
├── packages/shared/       # 共享领域模型、Decimal 精确引擎、概率分支计算、种子数据与回归测试
│   └── src/
│       ├── decimal.ts     # decimal.js 高精度计算（禁止浮点累加）
│       ├── types.ts       # Ledger / Entry / PrePeriod / Scenario / Run / Event / MonthlyView / ProbabilityBranch
│       ├── engine.ts      # 日级事件引擎、概率分支枚举、逐期恒等式断言、敏感度、拐点、提前结清、日视图
│       └── seed.ts        # 第 9 节回归测试标准账本与示例模板
├── apps/server/           # 可选 Fastify 后端 API + SQLite/PostgreSQL 双存储 + XLSX 导出 + 静态托管
│   └── src/
│       ├── db/            # DbAdapter 接口、SqliteAdapter (node:sqlite)、PostgresAdapter (pg)、DDL、迁移/转移 CLI
│       ├── services/      # LedgerService（幂等重算、Run 缓存、回滚、情景应用）与 ExcelJS 导出
│       └── routes/api.ts  # 完整 REST API
└── apps/web/              # React 19 + TypeScript + Tailwind CSS v4 + Recharts + 本地压缩分享 + PWA
```

---

## 1. 快速启动（本地开发默认 SQLite，零配置）

前置环境：Node.js `>= 22.13`（推荐 Node 24，内置 `node:sqlite` 无需 C++ 编译环境）与 `pnpm`。

```bash
# 1. 安装依赖
pnpm install

# 2. 构建共享包（首次运行或修改 shared 后）
pnpm --filter @yuliu/shared build

# 3. 并行启动后端 (http://127.0.0.1:3100) 与前端 (http://127.0.0.1:5173)
pnpm dev
```

首次启动会自动初始化本地 SQLite 数据库（默认位于仓库根目录 `data/yuliu.db`）并载入第 9 节默认种子账本。

生产单端口构建运行（Fastify 直接托管构建后的前端静态文件与 PWA）：

```bash
pnpm build
pnpm --filter @yuliu/server start
# 访问 http://127.0.0.1:3100
```

---

## 2. 存储切换与迁移至 PostgreSQL

后端持久化抽象了 `DbAdapter`（支持 `sqlite` 与 `postgres` 双驱动，金额在 PostgreSQL 中使用 `NUMERIC(18, 6)`、复杂结构使用 `JSONB`，与 SQLite 语义完全一致）。

### 2.1 切换到 PostgreSQL

复制 `.env.example` 为 `.env` 并修改：

```env
DB_DRIVER=postgres
DATABASE_URL=postgres://postgres:postgres@localhost:5432/yuliu
```

初始化 PostgreSQL 表结构：

```bash
pnpm db:migrate
```

### 2.2 一键将本地 SQLite 数据无损迁移到 PostgreSQL

按外键顺序将 `users / ledgers / pre_periods / entries / scenarios / runs / events / monthly_views` 全部 8 张表（含历史 Run 快照与精确 Decimal 数值）原子迁移至 PostgreSQL：

```bash
# 确保 .env 中同时配置了 SQLITE_PATH 与 DATABASE_URL
pnpm db:transfer -- --from sqlite --to postgres
```

同样支持反向迁移（`--from postgres --to sqlite`）用于本地离线调试或备份。

---

## 3. 运行第 9 节回归测试

回归测试覆盖全部 17 项精确数值断言（容差 `0.01`）、3 项行为回归（分期 B 13→12、公积金 1020→2040、借款 10000→15000）、幂等重算、历史 Run 回滚、多情景对比、提前结清、日内视图、XLSX 导出以及双存储迁移：

```bash
# 运行全部单测 + 服务端集成回归测试
pnpm test

# 仅运行第 9 节服务端回归套件
pnpm test:regression
```

---

## 4. 如何新增一类条目（Entry Kind）

1. **定义类型**：在 `packages/shared/src/types.ts` 的 `EntryKind` 联合类型中新增标识，并添加对应的 `XxxPayload` 接口加入 `EntryPayload`。
2. **接入引擎**：在 `packages/shared/src/engine.ts` 的 `calculateCashflow` 循环内新增 `else if (entry.kind === 'xxx')` 分支，生成带明确 `date`、`flowType`（区分 `own_inflow` / `financing_inflow` / `outflow` / `repayment`）、`columnKey`、`debtDelta` 的 `PendingEvent`；同时在 `buildAssumptionsSummary` 中补充其当前值与影响区间展示。
3. **接入校验与表单**：
   - 后端 `apps/server/src/routes/api.ts` 的 `entryKindEnum` 中加入新类型。
   - 前端 `apps/web/src/lib/format.ts` 的 `ENTRY_KIND_META`、`apps/web/src/components/views/LedgerManageView.tsx` 与 `apps/web/src/components/ledger/EntryEditorDrawer.tsx` 中添加对应的编辑字段即可自动获得防抖实时重算、复制、停用、概率分支设置与恒等式校验。

---

## 5. 如何增加一个情景维度 / 敏感度参数

- **新增情景覆写维度**：`Scenario.overrides`（定义在 `packages/shared/src/types.ts`）已支持任意 `ledgerOverrides`、`prePeriodOverrides`、`entryOverrides`（按 `entryCode` 或 `entryId` 局部覆写任意 payload 字段）及 `addedEntries`。在 `apps/web/src/components/views/ScenariosCompareView.tsx` 的新建情景表单里新增对应输入框并推入 `entryOverrides` 即可。
- **新增敏感度扫描维度**：在 `packages/shared/src/engine.ts` 的 `SensitivityParamKey`、`SENSITIVITY_META` 与 `buildOverrideForParam` 中新增参数映射，并在 `apps/server/src/routes/api.ts` 的 `sensitivityParamEnum` 与 `apps/web/src/components/views/ToolsView.tsx` 的 `PARAM_OPTIONS` 中注册。

---

## 6. 核心建模不可妥协原则清单

- **日级事件驱动**：所有月度表和图表均由同一次 Run 的日级 `Event` 流水聚合生成，前端不做二次估算。
- **逐期恒等式断言**：每次重算自动校验 `期初资金 + 进账合计 − 开支合计 = 期末余额` 且 `本期末 = 下期期初`，使用 `decimal.js` 零浮点误差。
- **过渡期单列**：起算日至首个发薪日前单独作为第 0 期，不混入第 1 月开支。
- **融资与收入分离**：融资提款、信用卡刷卡、信用卡取现标注为 `financing_inflow`（非收入），生成的同时强制配对偿还事件与欠款余额跟踪。
- **备用金考核起始日**：考核起始日前低于备用金仅标注不计违规；之后跌破明确提示。
- **不脑补假设**：未填写数值可留空并标记 `assumed`（虚线边框 + 问号徽标 + 曲线虚线区间），全站顶部常驻待定项计数与影响区间。
