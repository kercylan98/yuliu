<div align="center">

<a href="https://yuliu.anywhere.ltd/promo/index.html" title="音声付き 1080p HD プロモーション動画を視聴">
  <img src="./assets/yuliu-promo.webp" alt="Yuliu 予流 — 24秒プロモーション動画（クリックで音声付き1080p版を再生）" width="100%" />
</a>

<p align="center">
  <sub>🎬 自動ループプレビュー · <a href="https://yuliu.anywhere.ltd/promo/index.html"><b>▶ 音声付き 1080p HD フル版を見る</b></a> · <a href="https://yuliu.anywhere.ltd/promo/yuliu-promo.mp4">MP4 をダウンロード</a></sub>
</p>

# 予流 · Yuliu

**日次イベント駆動の個人・世帯キャッシュフロー時系列予測エンジン**

*未来の毎日のリアルな残高、完済の転換点、キャリア衝撃への耐久日数、そして生涯の退職曲線まで——完全ローカル・高精度十進演算で、煽りのない透明な見通しを。*

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.en-US.md">English</a> ·
  <b>日本語</b> ·
  <a href="./README.ko-KR.md">한국어</a>
</p>

<p align="center">
  <a href="https://yuliu.anywhere.ltd/?lang=ja-JP">
    <img src="https://img.shields.io/badge/オンライン体験-yuliu.anywhere.ltd-0f766e?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/kercylan98/yuliu/stargazers">
    <img src="https://img.shields.io/github/stars/kercylan98/yuliu?style=for-the-badge&color=f59e0b" alt="GitHub Stars" />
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
  <img src="https://img.shields.io/badge/Decimal.js-誤差ゼロ演算-10b981?style=flat-square" alt="Decimal.js" />
  <img src="https://img.shields.io/badge/i18n-5言語自動切替-8b5cf6?style=flat-square" alt="5 Languages" />
  <img src="https://img.shields.io/badge/Privacy-ローカル優先-0d9488?style=flat-square" alt="Local First" />
</p>

</div>

---

## 予流の4つの誓い

> **ローン勧誘・広告なし** · **高額情報商材なし** · **不安を煽らない** · **ローカル計算・プライバシー優先**

## 主な機能

- **日次キャッシュフロー予測（最大100年）**：`decimal.js` による誤差ゼロの日次計算と、毎期の会計恒等式チェック（`期首 + 収入 − 支出 = 期末`）、インフレ割引表示に対応。
- **キャリア衝撃4シナリオ & 生活防衛月収ライン**：突然のリストラ（退職金＋失業給付＋自己負担保険料）、AI・構造的減給、AIキャリア転換のJカーブ、世帯片働きショックを試算し、現在および完済後の最低必要月収を算出。
- **実質金利チェック（ローン照妖鏡）**：月手数料や日利率の宣伝文句の裏にある本当の実質年率（IRR）と、利息が「何営業日分の労働に相当するか」を可視化。
- **確率分岐 & 500回モンテカルロ試算**：実行／見送りの二択分岐と確率イベント、P10/P50/P90 変動幅と耐久ランクを算出。
- **プラン・グループ & 世帯資産の高度機能**：複数プランの重ね合わせ比較、実績残高アンカー、連鎖マイルストーン、住宅ローン金利改定、固定資産、複数クレジットカード締日管理、定期預金、配偶者年金連動に対応。
- **5言語自動判定 + やさしい言葉モード**：初回アクセス時にブラウザの言語・タイムゾーンから言語と通貨を自動設定。専門用語を日常語に変える「やさしい言葉モード」を搭載。

## クイックスタート

```bash
git clone https://github.com/kercylan98/yuliu.git
cd yuliu
pnpm install
pnpm --filter @yuliu/shared build
pnpm dev
```

テストと本番ビルド：

```bash
pnpm test
pnpm build
pnpm --filter @yuliu/server start
```

## 開発を応援する（スポンサー）

「予流」はすべてのコア機能を無料でオープンソース公開しています。お役に立てた場合は、コーヒー1杯分のご支援をいただけると励みになります：

<div align="center">

| PayPal / Afdian | WeChat Pay | Alipay |
| :---: | :---: | :---: |
| [![PayPal](https://img.shields.io/badge/PayPal-kercylan%40gmail.com-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/myaccount/transfer/homepage)<br/><br/>[![Afdian](https://img.shields.io/badge/Afdian-ifdian.net/a/yuliuapp-946ce6?style=for-the-badge&logo=lightning&logoColor=white)](https://ifdian.net/a/yuliuapp)<br/><br/>`kercylan@gmail.com` | <img src="../apps/web/public/sponsor/wechat.jpg" alt="WeChat Pay QR" width="200" /> | <img src="../apps/web/public/sponsor/alipay.jpg" alt="Alipay QR" width="200" /> |

</div>

## ライセンス

[MIT License](../LICENSE) の下で公開されています。
