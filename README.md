<div align="center">

<a href="https://yuliu.anywhere.ltd/promo/index.html" title="点击观看 1080p 高清有声宣传片">
  <img src="./docs/assets/yuliu-promo.webp" alt="Yuliu 预流 — 24 秒高清动效宣传片（点击观看 1080p 有声版）" width="100%" />
</a>

<p align="center">
  <sub>🎬 上方为自动循环预览 · <a href="https://yuliu.anywhere.ltd/promo/index.html"><b>▶ 点击观看 1080p 高清有声完整版</b></a> · <a href="https://yuliu.anywhere.ltd/promo/yuliu-promo.mp4">下载 MP4 (7.6 MB)</a></sub>
</p>

# 预流 · Yuliu

**日级事件驱动的个人与家庭现金流时点推演引擎**

*看清未来每一天的真实余额、债务清偿拐点、职场抗冲击底线与终身退休曲线——纯本地高精度计算，零浮点误差，永不贩卖焦虑。*

<p align="center">
  <b>简体中文</b> ·
  <a href="./docs/README.zh-TW.md">繁體中文</a> ·
  <a href="./docs/README.en-US.md">English</a> ·
  <a href="./docs/README.ja-JP.md">日本語</a> ·
  <a href="./docs/README.ko-KR.md">한국어</a>
</p>

<p align="center">
  <a href="https://yuliu.anywhere.ltd">
    <img src="https://img.shields.io/badge/在线体验-yuliu.anywhere.ltd-0f766e?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/kercylan98/yuliu/stargazers">
    <img src="https://img.shields.io/github/stars/kercylan98/yuliu?style=for-the-badge&color=f59e0b" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/kercylan98/yuliu/network/members">
    <img src="https://img.shields.io/github/forks/kercylan98/yuliu?style=for-the-badge&color=6366f1" alt="GitHub Forks" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-14b8a6?style=for-the-badge" alt="MIT License" />
  </a>
  <a href="https://ifdian.net/a/yuliuapp">
    <img src="https://img.shields.io/badge/爱发电-yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white" alt="Afdian" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=0b0b0e" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Decimal.js-零浮点误差-10b981?style=flat-square" alt="Decimal.js" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A522.13-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/pnpm-Workspace-f69220?style=flat-square&logo=pnpm&logoColor=white" alt="pnpm" />
  <img src="https://img.shields.io/badge/i18n-5%20语言自适应-8b5cf6?style=flat-square" alt="5 Languages" />
  <img src="https://img.shields.io/badge/Privacy-本地算力优先-0d9488?style=flat-square" alt="Local First" />
</p>

</div>

---

## 为什么做「预流」？

普通记账软件只记录**已经花掉的钱**；而真正让人失眠的，往往是**还没到来的那一天**：
- 发薪前 3 天，房租、分期和信用卡同时扣款，手头现金会不会突然断流？
- 这笔大额消费、买车、结婚或提前还贷，到底会不会把未来某个月拉穿底线？
- 如果遭遇裁员、结构性降薪或脱产换赛道，手头的钱和 N+1 到底能让我从容扛几个月？
- 银行宣传的「月费率 0.65%」「日息万五」，折算成真实年化 IRR 究竟有多坑？

**「预流」不是事后记账本，而是一台精密的日级现金流时间推演引擎。** 它用 `decimal.js` 逐日推进每一笔收支、负债与复利资产，并在每一次计算后强制跑完**逐期会计恒等式校验**，把模糊的财务焦虑还原成清晰、诚实、可操作的算术题。

> ### 预流四不做原则
> **不导流任何网贷** · **不卖理财焦虑课** · **不贩卖情绪恐慌** · **纯本地算力隐私优先**

---

## 核心能力一览

| 能力域 | 核心亮点 |
| --- | --- |
| **日级现金流与逐期恒等式** | 逐日生成流水事件，自动校验 `期初 + 进账 − 开支 = 期末`，支持 6 个月到 **100 年（1200 月）** 终身推演与实时通胀折现 |
| **斩杀线与风险雷达** | 自动按房租+基本生活核算月生存底线，定位全程最紧日、过渡期缺口、分期释放拐点与高息负债提前结清省息路线图 |
| **概率分支 & 500 次蒙特卡洛** | 支持「做/不做」二元抉择与 0%–100% 概率分支扇形图，叠加 500 路径随机波动压测（P10 / P50 / P90）与抗压评级 |
| **职场抗冲击 4 剧本 & 保命月薪线** | 内置「突然被裁（N+1+失业金+自缴医保）」「AI/结构降薪」「AI 转型 J 型曲线」「家庭单支柱失速」实算，秒算当前与清债后**保命最低月薪红线** |
| **真实利率照妖镜** | 免费免登录公用工具 + 借贷条目内联，支持月费率 / 日息 / 月供 / APR 四口径反算真实年化 IRR、揭穿等本等息倍数并折算“白干工作日” |
| **模块化规划组（Plan Groups）** | 任意组合投资、买房、礼尚往来等叠加计划，支持底盘对比线、组间 PK 与一键替换基准条目 |
| **复杂个人与家庭 6 大引擎** | 滚动真实余额锚点校准、连锁多里程碑目标、房贷 LPR 重定价与公积金对冲、房产/固产折旧增值、多信用卡账单周期、锁定定期存单与家庭双成员养老联动 |
| **日常记账与消费预算联动** | 每日快速记账（支持现金/信用卡/通勤分类与四则运算输入），联动月生活费预算余量，绝不重复扣账 |
| **多端精致体验与无障碍** | 桌面端 + 移动端 PWA + 折叠屏（如 iPhone Duo）双栏适配；**浏览器语言/币种自动适配**（简中/繁中/EN/日本語/한국어）；**大白话模式**一键去除专业金融术语 |
| **本地 BYOK AI 财务副驾** | 自带大模型 API Key（支持 DeepSeek / 硅基流动 / 通义千问 / 智谱 / OpenAI / OpenRouter / 本地 Ollama），**密钥仅存当前浏览器绝不同步上传**；支持 3 分钟多轮对话建账、精确算力喂给大模型深度诊断、以及本地 `decimal.js` 预演核平后一键写入账本（支持撤销） |
| **多维导出与高颜值海报** | 支持脱敏版「财务体检签」与「职场底气签」高清 PNG 海报、6 表全细节 Excel (`.xlsx`)、A4 PDF 报告、离线只读 HTML、Gzip 压缩 `.yuliu` 备份与可选 PostgreSQL 云同步 |

---

## 快速体验

- **在线零配置体验**：直接访问 **[https://yuliu.anywhere.ltd](https://yuliu.anywhere.ltd)**（数据默认仅保存在你的浏览器本地，不强制注册，内置 6 套覆盖职场避坑、裁员 N+1 过渡、AI 转型、房贷育儿、自由职业与早退 FIRE 的精选模板）
- **免登录公用工具**：引导页底部即可直接打开 **真实利率照妖镜**、**30 秒财务命运签** 与 **早退与养老金试算**

---

## 本地开发与自托管部署

前置环境：**Node.js `>= 22.13`**（内置 `node:sqlite`，开箱即用无需原生 C++ 编译）与 **`pnpm 10+`**。

```bash
# 1. 克隆仓库
git clone https://github.com/kercylan98/yuliu.git
cd yuliu

# 2. 安装依赖并构建共享计算内核
pnpm install
pnpm --filter @yuliu/shared build

# 3. 启动本地开发（前端 http://127.0.0.1:5173 · 后端 http://127.0.0.1:3100）
pnpm dev
```

### 生产单端口构建与启动

```bash
pnpm build
pnpm --filter @yuliu/server start
# 默认监听 http://127.0.0.1:3100（Fastify 自动托管前端构建产物与 PWA）
```

### 可选 PostgreSQL 持久化与数据迁移

后端抽象了 `DbAdapter`（默认零配置 SQLite，生产支持 PostgreSQL，金额列使用 `NUMERIC(18, 6)`、结构化数据使用 `JSONB`）：

```env
# 复制 .env.example 为 .env
DB_DRIVER=postgres
DATABASE_URL=postgres://postgres:postgres@localhost:5432/yuliu
```

```bash
# 初始化表结构
pnpm db:migrate

# 一键将本地 SQLite 数据无损原子迁移至 PostgreSQL（亦支持反向迁移）
pnpm db:transfer -- --from sqlite --to postgres
```

### 运行全量测试与会计恒等式回归

```bash
# 运行全部共享引擎单测（62 项）+ 服务端集成与回归测试（11 项）
pnpm test
```

---

## 仓库架构

```text
.
├── packages/shared/       # 零依赖核心领域模型、Decimal.js 日级推演引擎、职场抗冲击/利率照妖镜/养老金/6大进阶引擎与 62 项单测
├── apps/web/              # React 19 + TypeScript + Tailwind CSS v4 + Recharts + 5 语言自适应 + PWA + 折叠屏适配
├── apps/server/           # 可选 Fastify API + SQLite/PostgreSQL 双存储 + 云同步认证 + XLSX 导出 + 运营看板
└── docs/                  # 多语言文档与品牌素材
```

---

## 参与贡献

欢迎通过 Issue 或 Pull Request 一起完善「预流」：
- 发现计算边界问题或会计恒等式异常？请附带最小复现步骤或脱敏 `.yuliu` 示例文件。
- 欢迎补充更多国家和地区的税费/养老金模板、更多语言翻译或移动端交互优化。
- 提交代码前请确保 `pnpm test` 与 `pnpm build` 全部通过。

---

## 赞赏与支持

「预流」坚持**永久免费开源与四不做原则**，不接网贷导流、不卖高价理财课。如果这款安静算账的小工具帮你看清了某个重要决定、避开了一次高息陷阱或缓解了一点对未来的焦虑，欢迎请作者喝杯咖啡，支持服务器运维与持续迭代：

<div align="center">

| 微信赞赏 | 支付宝赞赏 | 爱发电 / PayPal |
| :---: | :---: | :---: |
| <img src="./apps/web/public/sponsor/wechat.jpg" alt="微信收款码" width="200" /> | <img src="./apps/web/public/sponsor/alipay.jpg" alt="支付宝收款码" width="200" /> | [![爱发电](https://img.shields.io/badge/爱发电-ifdian.net/a/yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white)](https://ifdian.net/a/yuliuapp)<br/><br/>[![PayPal](https://img.shields.io/badge/PayPal-kercylan%40gmail.com-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/myaccount/transfer/homepage)<br/><br/>PayPal：`kercylan@gmail.com`<br/><sub>随心自愿，感谢支持</sub> |

</div>

> 打赏完全自愿。即便不打赏，预流的全部核心功能也永远向所有人免费开放。如果觉得有帮助，点一个免费的 GitHub ⭐ Star 也是莫大的鼓励！

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
