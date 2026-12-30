<div align="center">

<a href="https://yuliu.anywhere.ltd/promo/index.html" title="Watch 1080p HD Launch Video with Audio">
  <img src="./assets/yuliu-promo.webp" alt="Yuliu — 24s Product Launch Showcase (Click for 1080p HD Video with Sound)" width="100%" />
</a>

<p align="center">
  <sub>🎬 Auto-playing preview · <a href="https://yuliu.anywhere.ltd/promo/index.html"><b>▶ Watch 1080p HD Video with Sound</b></a> · <a href="https://yuliu.anywhere.ltd/promo/yuliu-promo.mp4">Download MP4</a></sub>
</p>

# Yuliu (预流)

**Daily Event-Driven Personal & Household Cashflow Timeline Forecaster**

*See your exact future daily balance, debt-free inflection points, career shock runway, and lifetime retirement trajectory — 100% local exact decimal math, zero floating-point drift, zero fear-mongering.*

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <b>English</b> ·
  <a href="./README.ja-JP.md">日本語</a> ·
  <a href="./README.ko-KR.md">한국어</a>
</p>

<p align="center">
  <a href="https://yuliu.anywhere.ltd/?lang=en-US">
    <img src="https://img.shields.io/badge/Live_Demo-yuliu.anywhere.ltd-0f766e?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/kercylan98/yuliu/stargazers">
    <img src="https://img.shields.io/github/stars/kercylan98/yuliu?style=for-the-badge&color=f59e0b" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/kercylan98/yuliu/network/members">
    <img src="https://img.shields.io/github/forks/kercylan98/yuliu?style=for-the-badge&color=6366f1" alt="GitHub Forks" />
  </a>
  <a href="../LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-14b8a6?style=for-the-badge" alt="MIT License" />
  </a>
  <a href="https://ifdian.net/a/yuliuapp">
    <img src="https://img.shields.io/badge/Afdian-yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white" alt="Afdian" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=0b0b0e" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Decimal.js-Exact_Math-10b981?style=flat-square" alt="Decimal.js" />
  <img src="https://img.shields.io/badge/i18n-5_Languages_Auto-8b5cf6?style=flat-square" alt="5 Languages" />
  <img src="https://img.shields.io/badge/Privacy-Local_First-0d9488?style=flat-square" alt="Local First" />
</p>

</div>

---

## Why Yuliu?

Traditional budgeting apps only look backward at what you already spent. Real financial anxiety lives in the **future**:
- Will rent, installments, and credit cards collide 3 days before payday and push cash negative?
- If I buy a car, take a career break, or pay down debt early, which exact month hits a cash crunch?
- If I face a sudden layoff, structural pay cut, or AI career pivot, how many days can my real ledger actually survive?
- What is the **true effective IRR** hiding behind flat monthly fee or daily-rate installment pitches?

Yuliu is a forward-looking **day-level cashflow engine** built with `decimal.js` and strict per-period accounting identity assertions (`Opening + Inflow − Outflow = Closing` on every single run).

> ### The Yuliu Four-Don’ts Charter
> **Zero Loan Ads** · **Zero Paid Courses** · **Zero Fear-Mongering** · **Local-First Privacy**

---

## Key Features

- **Exact Daily Forecasting (Up to 100 Years)**: Day-level event ledger with `decimal.js`, per-period accounting identity checks, inflation discounting, and release inflection markers.
- **Workplace Shock Shield & Survival Salary Floor**: Simulate 4 real career stress scenarios (*Sudden Layoff + Severance/UI*, *AI / Structural Pay Cut*, *AI Pivot J-Curve*, *Single-Earner Shock*) and compute both your current and post-debt **Survival Salary Floor**.
- **True Loan IRR Mirror**: Standalone no-login utility & inline loan inspector exposing true annualized IRR behind flat monthly fee / daily-rate pitches and translating total interest into **workdays burned**.
- **Probability Branches & 500-Path Monte Carlo**: Model binary choices (*Do vs Skip*) and 0%–100% stochastic events alongside deterministic P10/P50/P90 volatility bands.
- **Modular Plan Groups & 6-Pillar Household Finance**: Overlay and compare Plan Groups, rolling balance check-in anchors, chained multi-milestone goals, LPR mortgage repricing & housing-fund offset, fixed assets, multi-credit-card billing cycles, locked term deposits, and dual-member partner retirement pensions.
- **Browser Auto-Locale + Plain Language Mode**: Automatically detects visitor language (`zh-CN`, `zh-TW`, `en-US`, `ja-JP`, `ko-KR`) and default currency (`USD`, `EUR`, `CNY`, `TWD`, `HKD`, `JPY`, `KRW`) on first visit, plus a 1-click **Plain Language Mode** that replaces finance jargon with everyday terms.
- **Privacy-Masked Posters & Rich Exports**: Generate 2× Retina **Health Check** and **Career Shield** PNG cards (with amounts masked), 6-sheet Excel (`.xlsx`), A4 PDF reports, offline read-only HTML, Gzip `.yuliu` backups, and optional PostgreSQL cloud sync.

---

## Quick Start

Requires **Node.js `>= 22.13`** (uses built-in `node:sqlite`) and **`pnpm 10+`**.

```bash
git clone https://github.com/kercylan98/yuliu.git
cd yuliu
pnpm install
pnpm --filter @yuliu/shared build
pnpm dev
```

Production build & tests:

```bash
pnpm test
pnpm build
pnpm --filter @yuliu/server start
```

Optional PostgreSQL backend (`DB_DRIVER=postgres` + `DATABASE_URL` in `.env`):

```bash
pnpm db:migrate
pnpm db:transfer -- --from sqlite --to postgres
```

---

## Sponsor & Support

Yuliu is free, open-source, and refuses loan referrals or fear-based upsells. If it brought you clarity or peace of mind, consider buying the creator a coffee:

<div align="center">

| PayPal / Afdian | WeChat Pay | Alipay |
| :---: | :---: | :---: |
| [![PayPal](https://img.shields.io/badge/PayPal-kercylan%40gmail.com-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/myaccount/transfer/homepage)<br/><br/>[![Afdian](https://img.shields.io/badge/Afdian-ifdian.net/a/yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white)](https://ifdian.net/a/yuliuapp)<br/><br/>PayPal: `kercylan@gmail.com` | <img src="../apps/web/public/sponsor/wechat.jpg" alt="WeChat Pay QR" width="200" /> | <img src="../apps/web/public/sponsor/alipay.jpg" alt="Alipay QR" width="200" /> |

</div>

> Sponsorship is 100% optional — every core feature of Yuliu remains free forever. Leaving a GitHub ⭐ Star also helps tremendously!

## License

Released under the [MIT License](../LICENSE).
