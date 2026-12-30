import { useEffect, useState } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import type { LangMode } from '../../lib/i18n.js';
import { usePreferences } from '../../lib/preferences.js';

export type LegalDocTab = 'terms' | 'privacy';

interface LegalSection {
  heading: string;
  bullets: string[];
}

interface LegalLocaleBundle {
  termsTitle: string;
  privacyTitle: string;
  versionLabel: string;
  closeLabel: string;
  termsIntro: string;
  termsSections: LegalSection[];
  privacyIntro: string;
  privacySections: LegalSection[];
}

const LEGAL_CONTENT: Record<LangMode, LegalLocaleBundle> = {
  'zh-CN': {
    termsTitle: '用户协议',
    privacyTitle: '隐私政策',
    versionLabel: '生效日期：2026 年 12 月 27 日 · 版本 v2026.12.27',
    closeLabel: '我已了解',
    termsIntro:
      '欢迎使用「预流（Yuliu）」个人现金流时点预测与情景推演工具。在注册账号、开启云存储或继续使用本产品前，请仔细阅读本协议。',
    termsSections: [
      {
        heading: '1. 产品定位与中立声明',
        bullets: [
          '预流是一款纯数学、日级事件驱动的现金流时点测算工具，仅基于你自行录入的参数呈现余额走势、斩杀线、拐点与分支对比。',
          '本产品不提供任何投资理财建议、借贷中介、信用评估、税务或法律意见；任何测算结果均不构成金融决策承诺，请你结合自身实际情况独立判断。',
        ],
      },
      {
        heading: '2. 本地优先与可选云同步',
        bullets: [
          '无需注册登录即可完整使用预流的本地计算、压缩备份（.yuliu）、Excel/PDF 报表导出与只读分享功能。',
          '注册并登录后，你可将本机账本同步至云端 PostgreSQL 数据库；当你在其他设备登录同一账号时，系统会自动将云端账本与该设备新增的本地账本进行无损合并。',
          '若同一账本在多台设备离线期间被独立修改，系统将保留最新版本，并将另一侧修改另存为「同步合并副本」，不会静默丢弃你的数据。',
        ],
      },
      {
        heading: '3. 账号安全与合规使用',
        bullets: [
          '请妥善保管你的注册邮箱与登录密码，不得将账号用于自动化攻击、恶意滥用接口或违反适用法律法规的用途。',
          '若你发现账号存在异常登录风险，应立即在「我的 → 云端账号」中修改密码或退出登录。',
        ],
      },
      {
        heading: '4. 服务可用性与责任限制',
        bullets: [
          '我们会尽合理努力保障云同步服务的稳定性，但因不可抗力、网络中断或设备清理缓存造成的数据风险，建议你定期导出 .yuliu 本地备份文件作为双重保障。',
          '在法律允许的最大范围内，预流不对因用户误填参数、外部金融利率变动或用户自身财务决策产生的任何间接损失承担责任。',
        ],
      },
      {
        heading: '5. 协议更新与账号注销',
        bullets: [
          '如本协议有重大变更，我们将在产品内显著提示并更新版本号。',
          '你可随时在「我的 → 云端账号」中申请永久注销账号并同步清除全部云端数据，本机已保存的数据仍完全归你掌控。',
        ],
      },
    ],
    privacyIntro:
      '预流高度重视你的财务数据隐私。我们奉行「本地优先、最小化收集、绝不向第三方出售或共享」原则，特此说明数据的收集、存储与保护方式。',
    privacySections: [
      {
        heading: '1. 未登录状态：零上传',
        bullets: [
          '在未登录状态下，你的所有账本、收支参数、概率分支与试算记录均 100% 存储在你当前设备的浏览器本地存储（localStorage）中，所有计算在本地完成，不向服务器上传任何个人财务数据。',
        ],
      },
      {
        heading: '2. 登录后收集的数据范围',
        bullets: [
          '账号信息：你主动提供的电子邮箱、昵称、使用加盐 scrypt 算法单向加密后的密码哈希（我们无法反推你的明文密码），以及协议同意时间戳。',
          '会话信息：用于维持登录态的随机令牌（服务端仅存储 SHA-256 哈希值）及基础设备类型标识（如 Windows Desktop / iOS Mobile）。',
          '云端账本数据：仅当你登录并启用云同步时，存储你主动同步的账本结构数据，用于跨设备无损恢复与多端合并。',
        ],
      },
      {
        heading: '3. 数据存储与安全保护',
        bullets: [
          '全站强制使用 HTTPS/TLS 加密传输，云端数据存储于受访问隔离保护的 PostgreSQL 数据库。',
          '我们绝不向任何广告商、贷款机构、征信平台或数据经纪商出售、出租或共享你的账本内容与个人信息。',
        ],
      },
      {
        heading: '4. 分享链接与文件导出提示',
        bullets: [
          '你主动生成的 YL1 分享码、只读分享链接、.yuliu 备份包及 Excel/PDF/HTML 报表均在本地设备打包生成；请仅将包含真实财务数据的链接或文件发送给你信任的对象。',
        ],
      },
      {
        heading: '5. 你的数据权利（导出、撤回与彻底删除）',
        bullets: [
          '随时导出：你可一键导出完整 .yuliu 备份包与多表 Excel 明细，完全带走你的数据。',
          '随时关闭云同步或退出：关闭自动云同步或退出登录后，后续编辑仅保存在本机。',
          '永久注销删除：在「我的 → 云端账号」验证密码后，可一键永久删除你的账号、所有登录会话及云端全部账本记录，删除操作不可恢复。',
        ],
      },
    ],
  },
  'zh-TW': {
    termsTitle: '用戶協議',
    privacyTitle: '隱私政策',
    versionLabel: '生效日期：2026 年 12 月 27 日 · 版本 v2026.12.27',
    closeLabel: '我已了解',
    termsIntro:
      '歡迎使用「預流（Yuliu）」個人現金流時點預測與情境推演工具。在註冊帳號、開啟雲端儲存或繼續使用本產品前，請仔細閱讀本協議。',
    termsSections: [
      {
        heading: '1. 產品定位與中立聲明',
        bullets: [
          '預流是一款純數學、日級事件驅動的現金流時點測算工具，僅依據你自行輸入的參數呈現餘額走勢、斬殺線、轉折點與分支對比。',
          '本產品不提供任何投資理財建議、借貸仲介、信用評估、稅務或法律意見；任何測算結果均不構成金融決策承諾，請結合自身情況獨立判斷。',
        ],
      },
      {
        heading: '2. 本機優先與選配雲端同步',
        bullets: [
          '無需註冊登入即可完整使用預流的本機計算、壓縮備份（.yuliu）、Excel/PDF 報表匯出與唯讀分享功能。',
          '註冊並登入後，你可將本機帳本同步至雲端 PostgreSQL 資料庫；在其他裝置登入同一帳號時，系統會自動將雲端帳本與該裝置新增的本機帳本無損合併。',
          '若同一帳本在多台裝置離線期間被獨立修改，系統會保留最新版本，並將另一側修改另存為「同步合併副本」，不會靜默覆蓋遺失。',
        ],
      },
      {
        heading: '3. 帳號安全與合規使用',
        bullets: [
          '請妥善保管你的註冊信箱與登入密碼，不得用於自動化攻擊、惡意濫用介面或違反適用法規之用途。',
          '若發現異常登入風險，請立即於「我的 → 雲端帳號」修改密碼或登出。',
        ],
      },
      {
        heading: '4. 服務可用性與責任限制',
        bullets: [
          '我們將盡合理努力維護雲同步穩定性，但建議定期匯出 .yuliu 本機備份作為雙重保障。',
          '在法律允許的最大範圍內，預流不對因參數誤填、外部利率變動或個人財務決策所致之間接損失承擔責任。',
        ],
      },
      {
        heading: '5. 協議更新與帳號註銷',
        bullets: [
          '若本協議有重大更新，我們將於產品內提示並更新版本號。',
          '你可隨時在「我的 → 雲端帳號」永久註銷帳號並同步清除全部雲端資料，本機資料仍由你掌控。',
        ],
      },
    ],
    privacyIntro:
      '預流高度重視你的財務資料隱私。我們秉持「本機優先、最小化收集、絕不向第三方出售或共享」原則。',
    privacySections: [
      {
        heading: '1. 未登入狀態：零上傳',
        bullets: [
          '未登入時，你的所有帳本、收支參數與推演紀錄 100% 儲存在瀏覽器本機（localStorage），不向伺服器上傳任何個人財務資料。',
        ],
      },
      {
        heading: '2. 登入後收集的資料範圍',
        bullets: [
          '帳號資訊：你主動提供的電子信箱、暱稱、經加鹽 scrypt 單向雜湊後的密碼（無法反推明文），以及協議同意時間戳。',
          '工作階段資訊：登入憑證之 SHA-256 雜湊與基礎裝置類型標示。',
          '雲端帳本資料：僅在你啟用雲同步時儲存你主動同步的帳本結構，用於跨裝置無損恢復與合併。',
        ],
      },
      {
        heading: '3. 資料儲存與安全保護',
        bullets: [
          '全站採用 HTTPS/TLS 加密傳輸，雲端資料儲存於隔離保護的 PostgreSQL 資料庫。',
          '絕不向廣告商、貸款機構或資料經紀商出售、出租或共享你的財務資料。',
        ],
      },
      {
        heading: '4. 分享連結與匯出提示',
        bullets: [
          'YL1 分享碼、唯讀連結、.yuliu 與 Excel/PDF 報表均於本機產生，請僅分享給你信任的對象。',
        ],
      },
      {
        heading: '5. 你的資料權利',
        bullets: [
          '隨時匯出：一鍵匯出完整 .yuliu 備份與多表 Excel 明細。',
          '永久刪除：在「我的 → 雲端帳號」驗證密碼後，可一鍵永久刪除帳號、所有工作階段與全部雲端帳本。',
        ],
      },
    ],
  },
  'en-US': {
    termsTitle: 'Terms of Service',
    privacyTitle: 'Privacy Policy',
    versionLabel: 'Effective: December 27, 2026 · Version v2026.12.27',
    closeLabel: 'Got It',
    termsIntro:
      'Welcome to Yuliu, a day-level cashflow forecasting and scenario modeling tool. Please read these Terms carefully before creating an account, enabling cloud storage, or continuing to use the service.',
    termsSections: [
      {
        heading: '1. Pure-Math Positioning & Neutrality',
        bullets: [
          'Yuliu is a mathematical, day-level event-driven cashflow simulator that projects balances, kill-line thresholds, turning points, and branch comparisons strictly from parameters you provide.',
          'Yuliu does not provide investment advice, lending brokerage, credit underwriting, tax advice, or legal counsel. All calculations are informational simulations and you remain solely responsible for your financial decisions.',
        ],
      },
      {
        heading: '2. Local-First & Optional Cloud Sync',
        bullets: [
          'You can use Yuliu completely offline without an account, including local calculation, compressed .yuliu backups, Excel/PDF exports, and read-only sharing.',
          'Signing in enables optional cloud backup in PostgreSQL. When you sign in on another device that has newly created local ledgers, Yuliu automatically merges cloud and local ledgers without overwriting unique ledgers.',
          'If the same ledger is edited independently offline on two devices, Yuliu retains the newer edit and preserves the competing edit as a separate "Sync Copy" ledger so no work is silently lost.',
        ],
      },
      {
        heading: '3. Account Security & Acceptable Use',
        bullets: [
          'You are responsible for safeguarding your email credentials and password. Automated abuse, scraping, or unlawful use of the service is prohibited.',
          'If you suspect unauthorized access, change your password or sign out immediately under "Me → Cloud Account".',
        ],
      },
      {
        heading: '4. Availability & Limitation of Liability',
        bullets: [
          'We strive to keep cloud sync reliable, yet we recommend exporting periodic .yuliu local backups as an extra safety layer.',
          'To the maximum extent permitted by law, Yuliu is not liable for indirect or consequential losses arising from input errors, external rate changes, or personal financial decisions.',
        ],
      },
      {
        heading: '5. Updates & Account Deletion',
        bullets: [
          'Material changes to these Terms will be surfaced with an updated version date inside the application.',
          'You may permanently delete your cloud account and all server-stored ledgers at any time under "Me → Cloud Account"; local browser data remains under your control.',
        ],
      },
    ],
    privacyIntro:
      'Your financial privacy comes first. Yuliu operates on three strict principles: local-first architecture, data minimization, and zero selling or sharing of user data.',
    privacySections: [
      {
        heading: '1. Signed-Out Use: Zero Data Uploaded',
        bullets: [
          'Without signing in, 100% of your ledgers, cashflow assumptions, and calculations stay inside your browser localStorage. Nothing is transmitted to any server.',
        ],
      },
      {
        heading: '2. Information Collected When Signed In',
        bullets: [
          'Account data: email address, display nickname, salted scrypt password hash (we never store plaintext passwords), and policy acceptance timestamp.',
          'Session data: SHA-256 hash of random session tokens and basic device category (e.g., Windows Desktop / iOS Mobile).',
          'Synced ledger data: the ledger JSON snapshots you explicitly choose to sync for cross-device backup and multi-device merging.',
        ],
      },
      {
        heading: '3. Storage & Security Safeguards',
        bullets: [
          'All traffic is encrypted in transit via HTTPS/TLS, and cloud records are stored in an access-isolated PostgreSQL database.',
          'We never sell, rent, or disclose your ledgers or personal information to advertisers, lenders, credit bureaus, or data brokers.',
        ],
      },
      {
        heading: '4. Shared Links & Exported Files',
        bullets: [
          'YL1 share codes, read-only links, .yuliu files, and Excel/PDF/HTML reports are generated locally on your device. Share them only with people you trust.',
        ],
      },
      {
        heading: '5. Your Rights (Export, Opt-Out & Deletion)',
        bullets: [
          'Portability: export full .yuliu backups and 6-sheet Excel workbooks at any time.',
          'Control: pause auto-sync or sign out whenever you wish to stay strictly local.',
          'Permanent Deletion: confirm your password under "Me → Cloud Account" to irreversibly erase your account, active sessions, and all cloud ledgers.',
        ],
      },
    ],
  },
  'ja-JP': {
    termsTitle: '利用規約',
    privacyTitle: 'プライバシーポリシー',
    versionLabel: '発効日：2026年12月27日 · バージョン v2026.12.27',
    closeLabel: '確認しました',
    termsIntro:
      '日次キャッシュフロー予測ツール「Yuliu（預流）」をご利用いただきありがとうございます。アカウント登録やクラウド同期を開始する前に本規約をご確認ください。',
    termsSections: [
      {
        heading: '1. サービスの位置付けと中立性',
        bullets: [
          '本サービスは、利用者が入力した数値のみに基づき残高推移・危険ライン・転換点・分岐シナリオを算出する純粋な数理シミュレーションツールです。',
          '投資助言、融資仲介、信用審査、税務・法務アドバイスは一切行いません。最終的な資金判断はご自身の責任で行ってください。',
        ],
      },
      {
        heading: '2. ローカル優先と任意クラウド同期',
        bullets: [
          'アカウント未登録のまま、ローカル計算・.yuliu 圧縮バックアップ・Excel/PDF 出力・閲覧専用共有をすべてご利用いただけます。',
          'ログインすると PostgreSQL クラウド保存が有効になり、別端末で新しく作成したローカル帳簿がある場合も、既存クラウドデータと自動で無損失統合されます。',
          '複数端末でオフライン中に同一帳簿を別々に編集した場合も、最新版を保持しつつもう一方を「同期マージコピー」として保存します。',
        ],
      },
      {
        heading: '3. アカウント管理と禁止事項',
        bullets: [
          '登録メールアドレスとパスワードは適切に管理し、不正アクセスや自動攻撃、法令違反となる利用を行わないでください。',
        ],
      },
      {
        heading: '4. 免責事項とバックアップ推奨',
        bullets: [
          'クラウドの安定運用に努めますが、万一に備え定期的な .yuliu ローカルバックアップの保存を推奨します。',
          '入力誤りや外部金利変動、ご自身の資金判断に伴う間接損害について当方は責任を負いかねます。',
        ],
      },
      {
        heading: '5. 規約改定と退会',
        bullets: [
          '重要な変更がある場合はアプリ内でお知らせします。「マイページ → クラウドアカウント」からいつでもアカウントとクラウドデータを完全削除できます。',
        ],
      },
    ],
    privacyIntro:
      'Yuliu は「ローカル優先・最小限収集・第三者提供なし」を原則として財務データのプライバシーを保護します。',
    privacySections: [
      {
        heading: '1. 未ログイン時：サーバー送信ゼロ',
        bullets: [
          '未ログイン状態では、すべての帳簿と試算データはブラウザの localStorage のみに保存され、外部サーバーには一切送信されません。',
        ],
      },
      {
        heading: '2. ログイン時に収集する情報',
        bullets: [
          'アカウント情報：メールアドレス、表示名、ソルト付き scrypt ハッシュ化パスワード（平文は保存しません）、規約同意日時。',
          'セッション情報：SHA-256 ハッシュ化された認証トークンおよび簡易デバイス種別。',
          'クラウド帳簿データ：クラウド同期をオンにした際に送信される帳簿 JSON データ。',
        ],
      },
      {
        heading: '3. 保管とセキュリティ',
        bullets: [
          'すべての通信は HTTPS/TLS で暗号化され、データは隔離された PostgreSQL データベースに保存されます。広告業者や金融業者への販売・共有は一切行いません。',
        ],
      },
      {
        heading: '4. 共有リンク・書き出しファイルの注意',
        bullets: [
          'YL1 共有コードや Excel/PDF ファイルは端末内で生成されます。信頼できる相手のみに共有してください。',
        ],
      },
      {
        heading: '5. 利用者の権利',
        bullets: [
          'いつでも完全なデータエクスポート、自動同期停止、およびパスワード確認によるアカウント・クラウドデータの永久削除が可能です。',
        ],
      },
    ],
  },
  'ko-KR': {
    termsTitle: '이용약관',
    privacyTitle: '개인정보 처리방침',
    versionLabel: '시행일: 2026년 12월 27일 · 버전 v2026.12.27',
    closeLabel: '확인했습니다',
    termsIntro:
      '일별 현금흐름 시점 예측 도구 「Yuliu(예류)」를 이용해 주셔서 감사합니다. 회원가입 및 클라우드 동기화를 시작하기 전에 본 약관을 확인해 주세요.',
    termsSections: [
      {
        heading: '1. 서비스 성격 및 중립성 고지',
        bullets: [
          '본 서비스는 사용자가 직접 입력한 항목을 기반으로 일별 잔액 추이, 위험선, 전환점, 분기 시나리오를 계산하는 순수 수리 시뮬레이션 도구입니다.',
          '투자 자문, 대출 중개, 신용 평가, 세무·법률 자문을 제공하지 않으며, 모든 재무 의사결정의 책임은 사용자 본인에게 있습니다.',
        ],
      },
      {
        heading: '2. 로컬 우선 및 선택적 클라우드 동기화',
        bullets: [
          '로그인 없이도 로컬 계산, .yuliu 압축 백업, Excel/PDF 내보내기, 읽기 전용 공유 기능을 모두 사용할 수 있습니다.',
          '로그인 시 PostgreSQL 클라우드 저장이 활성화되며, 다른 기기에서 새로 만든 로컬 장부가 있는 경우에도 기존 클라우드 장부와 무손실 자동 병합됩니다.',
          '오프라인 중 두 기기에서 같은 장부를 각각 수정한 경우 최신 버전을 유지하면서 다른 수정본을 "동기화 병합 사본"으로 보존합니다.',
        ],
      },
      {
        heading: '3. 계정 보안 및 적정 이용',
        bullets: [
          '이메일과 비밀번호는 안전하게 관리해야 하며, 비정상적 자동화 요청이나 법령 위반 행위는 금지됩니다.',
        ],
      },
      {
        heading: '4. 가용성 및 책임 제한',
        bullets: [
          '안정적인 클라우드 운영에 최선을 다하지만, 이중 보호를 위해 주기적인 .yuliu 로컬 백업 내보내기를 권장합니다.',
          '입력 오류, 외부 금리 변동 또는 개인의 재무 판단으로 발생한 간접 손해에 대해 당사는 책임을 지지 않습니다.',
        ],
      },
      {
        heading: '5. 약관 변경 및 회원 탈퇴',
        bullets: [
          '중요한 변경 시 앱 내에 안내하며, 「내 정보 → 클라우드 계정」에서 언제든지 계정과 모든 클라우드 데이터를 영구 삭제할 수 있습니다.',
        ],
      },
    ],
    privacyIntro:
      'Yuliu는 "로컬 우선 · 최소 수집 · 제3자 판매 및 공유 금지" 원칙으로 사용자의 재무 정보를 보호합니다.',
    privacySections: [
      {
        heading: '1. 비로그인 상태: 서버 전송 없음',
        bullets: [
          '로그인하지 않으면 모든 장부와 계산 기록은 브라우저 localStorage에만 저장되며 서버로 전송되지 않습니다.',
        ],
      },
      {
        heading: '2. 로그인 시 수집 항목',
        bullets: [
          '계정 정보: 이메일, 닉네임, 솔트 적용 scrypt 단방향 해시 비밀번호(평문 미저장), 약관 동의 시각.',
          '세션 정보: SHA-256 해시된 세션 토큰 및 기본 기기 유형.',
          '클라우드 장부: 사용자가 클라우드 동기화를 활성화하여 업로드한 장부 JSON 데이터.',
        ],
      },
      {
        heading: '3. 저장 및 보안 조치',
        bullets: [
          '모든 구간은 HTTPS/TLS로 암호화되며 격리된 PostgreSQL 데이터베이스에 저장됩니다. 광고사·대출업체·데이터 브로커에 절대 판매하거나 공유하지 않습니다.',
        ],
      },
      {
        heading: '4. 공유 링크 및 파일 내보내기 주의',
        bullets: [
          'YL1 공유 코드, 읽기 전용 링크, .yuliu 및 Excel/PDF 파일은 기기에서 직접 생성되므로 신뢰하는 대상에게만 전달해 주세요.',
        ],
      },
      {
        heading: '5. 이용자 권리',
        bullets: [
          '언제든 전체 데이터 내보내기, 자동 동기화 해제, 비밀번호 확인 후 계정 및 클라우드 장부 영구 삭제를 실행할 수 있습니다.',
        ],
      },
    ],
  },
};

export function LegalDocsModal({
  initialTab = 'terms',
  onClose,
}: {
  initialTab?: LegalDocTab;
  onClose: () => void;
}) {
  const { prefs } = usePreferences();
  const [tab, setTab] = useState<LegalDocTab>(initialTab);
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose, { allowDesktopBackdropClose: true });
  const bundle = LEGAL_CONTENT[prefs.lang] ?? LEGAL_CONTENT['zh-CN'];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  const sections = tab === 'terms' ? bundle.termsSections : bundle.privacySections;
  const intro = tab === 'terms' ? bundle.termsIntro : bundle.privacyIntro;

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
      onClick={requestClose}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        className={`${closing ? 'animate-modal-pop-out' : 'animate-modal-pop'} mobile-sheet-panel safe-bottom flex max-h-[78dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[86dvh] sm:rounded-2xl dark:bg-zinc-950 dark:ring-1 dark:ring-zinc-800`}
        onClick={(e) => e.stopPropagation()}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('terms')}
              className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'terms'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{bundle.termsTitle}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'privacy'
                  ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-zinc-950'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{bundle.privacyTitle}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
          </div>
        </div>

        {/* Scrollable Legal Body */}
        <div className="sheet-scroll flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          <div className="rounded-xl bg-zinc-50 px-3.5 py-2.5 text-[11px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            {bundle.versionLabel}
          </div>
          <p className="text-zinc-800 dark:text-zinc-200">{intro}</p>

          {sections.map((sec) => (
            <div key={sec.heading} className="space-y-1.5">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {sec.heading}
              </h3>
              <ul className="space-y-1.5 pl-4 list-disc text-zinc-600 dark:text-zinc-400">
                {sec.bullets.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <button
            type="button"
            onClick={requestClose}
            className="btn-press rounded-xl bg-zinc-900 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {bundle.closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
