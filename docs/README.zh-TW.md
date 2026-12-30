<div align="center">

<a href="https://yuliu.anywhere.ltd/promo/index.html" title="點擊觀看 1080p 高清有聲宣傳片">
  <img src="./assets/yuliu-promo.webp" alt="Yuliu 預流 — 24 秒高清動效宣傳片（點擊觀看 1080p 有聲版）" width="100%" />
</a>

<p align="center">
  <sub>🎬 上方為自動循環預覽 · <a href="https://yuliu.anywhere.ltd/promo/index.html"><b>▶ 點擊觀看 1080p 高清有聲完整版</b></a> · <a href="https://yuliu.anywhere.ltd/promo/yuliu-promo.mp4">下載 MP4</a></sub>
</p>

# 預流 · Yuliu

**日級事件驅動的個人與家庭現金流時點推演引擎**

*看清未來每一天的真實餘額、債務清償拐點、職場抗衝擊底線與終身退休曲線——純本地高精度計算，零浮點誤差，永不販賣焦慮。*

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <b>繁體中文</b> ·
  <a href="./README.en-US.md">English</a> ·
  <a href="./README.ja-JP.md">日本語</a> ·
  <a href="./README.ko-KR.md">한국어</a>
</p>

<p align="center">
  <a href="https://yuliu.anywhere.ltd/?lang=zh-TW">
    <img src="https://img.shields.io/badge/線上體驗-yuliu.anywhere.ltd-0f766e?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/kercylan98/yuliu/stargazers">
    <img src="https://img.shields.io/github/stars/kercylan98/yuliu?style=for-the-badge&color=f59e0b" alt="GitHub Stars" />
  </a>
  <a href="../LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-14b8a6?style=for-the-badge" alt="MIT License" />
  </a>
  <a href="https://ifdian.net/a/yuliuapp">
    <img src="https://img.shields.io/badge/愛發電-yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white" alt="Afdian" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=0b0b0e" alt="React 19" />
  <img src="https://img.shields.io/badge/Decimal.js-零浮點誤差-10b981?style=flat-square" alt="Decimal.js" />
  <img src="https://img.shields.io/badge/i18n-5%20語言自適應-8b5cf6?style=flat-square" alt="5 Languages" />
  <img src="https://img.shields.io/badge/Privacy-本地算力優先-0d9488?style=flat-square" alt="Local First" />
</p>

</div>

---

## 預流四不做原則

> **不導流任何網貸** · **不賣理財焦慮課** · **不販賣情緒恐慌** · **純本地算力隱私優先**

## 核心能力

- **日級精準推演與恆等式核平**：基於 `decimal.js` 逐日計算每一筆收支、負債與複利投資，支持 6 個月至 **100 年（1200 月）** 終身預測與通膨折現，逐期強制驗證 `期初 + 進帳 − 開支 = 期末`。
- **職場抗衝擊 4 劇本 & 保命最低月薪紅線**：實算突然被裁（N+1+失業金+自繳醫保）、結構性降薪、AI 轉型 J 型曲線與家庭單支柱失速，同時算出當前與清債後的保命最低月薪。
- **真實利率照妖鏡**：揭穿「月費率 / 日息 / 等本等息」背後的真實年化 IRR，並折算為相當於白幹的工作日數。
- **機率分支與 500 次蒙地卡羅壓測**：支援二元抉擇與 0%–100% 機率分支，繪製 P10 / P50 / P90 波動扇形圖與抗壓評級。
- **模組化規劃組 & 複雜家庭引擎**：支援規劃組疊加與 PK、滾動實盤錨點、連鎖目標、房貸 LPR 重定價、固產折舊、多信用卡週期、定期存單與雙成員家庭退休聯動。
- **多語言自適應 + 大白話模式**：首次訪問依瀏覽器語系與時區自動匹配語言與幣別；內建一鍵「大白話模式」去除專業金融術語。
- **高顏值脫敏海報與多格式匯出**：支援「財務體檢籤」與「職場底氣籤」2× PNG 海報、Excel (`.xlsx`)、PDF、唯讀 HTML、`.yuliu` 壓縮備份與選配 PostgreSQL 雲同步。

## 快速啟動

```bash
git clone https://github.com/kercylan98/yuliu.git
cd yuliu
pnpm install
pnpm --filter @yuliu/shared build
pnpm dev
```

執行全量測試與生產建置：

```bash
pnpm test
pnpm build
pnpm --filter @yuliu/server start
```

## 贊賞與支持

如果「預流」幫你看清了某個重要決定，歡迎請作者喝杯咖啡（完全自願，核心功能永久免費開源）：

<div align="center">

| 微信讚賞 | 支付寶讚賞 | 愛發電 / PayPal |
| :---: | :---: | :---: |
| <img src="../apps/web/public/sponsor/wechat.jpg" alt="WeChat Pay QR" width="200" /> | <img src="../apps/web/public/sponsor/alipay.jpg" alt="Alipay QR" width="200" /> | [![愛發電](https://img.shields.io/badge/愛發電-ifdian.net/a/yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white)](https://ifdian.net/a/yuliuapp)<br/><br/>[![PayPal](https://img.shields.io/badge/PayPal-kercylan%40gmail.com-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/myaccount/transfer/homepage)<br/><br/>`kercylan@gmail.com` |

</div>

## 開源授權

本專案採用 [MIT License](../LICENSE) 授權。
