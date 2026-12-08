# implementation_plan.md - よもぎ蒸しサロン「BOM（ボム）」案内・予約サイト 実装計画

*   **対象仕様書：** [PRD.md](./PRD.md)
*   **作成日：** 2026-12-03
*   **想定アーキテクチャ：** Next.js (App Router) + TypeScript + Tailwind CSS + 軽量API Route（メール／外部フォーム連携）

---

## 1. 技術スタック・アーキテクチャ方針

### 1.1 コア技術選定
| 領域 | 採用技術 | 選定理由 |
| :--- | :--- | :--- |
| **フレームワーク** | Next.js (App Router) + TypeScript | SEO・OGP・JSON-LD出力に優れ、LP静的出力と予約API Routeを単一リポジトリで完結できるため |
| **スタイリング** | Tailwind CSS | PRD指定のカラーパレットとレスポンシブ（モバイルファースト）を高速かつ一貫して実装可能 |
| **フォント** | `next/font/google` (`Noto Sans JP`) | セルフホスティング最適化によりFOUT/CLSを抑え、仕様通りのゴシック体統一を実現 |
| **フォーム・検証** | React Hook Form + Zod | 入力〜確認〜完了のステップ制御およびクライアント／サーバー共通スキーマバリデーション |
| **アイコン** | `lucide-react` | ナチュラルモダンな細線アイコンを軽量（Tree-shakable）に利用可能 |
| **予約通知連携** | Next.js Route Handler (`/api/reservation`) + Resend（またはSMTP／Formspree切替可） | 環境変数による通知先設定が可能。APIキー未設定の検証環境ではシミュレーション応答モードへフォールバック |
| **ホスティング想定** | Vercel | Next.jsとの親和性が高く、SSL・プレビュー環境・環境変数管理が容易 |

### 1.2 設計上の基本原則
1. **未確定データの一元分離：** 店舗詳細住所、公式LINE URL、オプション金額、GoogleマップURL等の未確定項目は `src/data/salon.ts` 等に集約し、公開前の差し替えを1箇所で完結できるようにする。
2. **モバイルファースト＆CV導線最適化：** 20〜30代女性のスマートフォン閲覧を基準に余白・文字サイズ・タップ領域（44px以上）を設計し、ファーストビュー直後に「4大効果」を配置して早期離脱を防ぐ。
3. **二重送信・スパム対策：** 予約フォームは「入力 → 確認 → 送信中 → 完了」の状態管理に加え、ハニーポット項目およびサーバー側Zod検証を必須とする。

---

## 2. ディレクトリ・ファイル構成計画

```text
c:\VSC\よもぎ蒸し\
├── PRD.md
├── implementation_plan.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── .env.local.example          # 通知メールAPIキー・LINE URL等の環境変数テンプレート
├── public/
│   └── images/                 # FV空間画像・よもぎ・施術イメージ（初期はプレースホルダーSVG/画像）
└── src/
    ├── app/
    │   ├── layout.tsx          # Noto Sans JP読込、基本メタデータ、OGP、構造化データ(JSON-LD)
    │   ├── globals.css         # Tailwind設定・カスタムCSS変数・スムーススクロール
    │   ├── page.tsx            # 1ページ完結型LP本体（各セクション合成・メニュー選択状態連携）
    │   └── api/
    │       └── reservation/
    │           └── route.ts    # 予約リクエスト受付API（Zod検証・ハニーポット・メール通知）
    ├── components/
    │   ├── layout/
    │   │   ├── Header.tsx      # 固定ヘッダー（ロゴ・セクションナビ・予約CTA・モバイルメニュー）
    │   │   ├── Footer.tsx      # 店舗基本情報・プライバシーポリシーモーダル導線・コピーライト
    │   │   └── FloatingCta.tsx # モバイル下部追従バー（Web予約 / LINE予約）
    │   ├── sections/
    │   │   ├── HeroSection.tsx         # 1. ファーストビュー（空間ビジュアル・初回3,500円CTA）
    │   │   ├── EffectsSection.tsx      # 2. よもぎ蒸しの4大効果（最優先配置）
    │   │   ├── CommitmentSection.tsx   # 3. BOMのこだわり（7種ブレンド簡潔訴求・空間・勧誘なし宣言）
    │   │   ├── FirstTimerSection.tsx   # 4. 初めての方へ（温度調整・手ぶら来店・当日の流れ5ステップ）
    │   │   ├── MenuPricingSection.tsx  # 5. 都度払い・回数券・オプション・決済方法・特典
    │   │   ├── FaqSection.tsx          # 6. よくある質問（アコーディオン）
    │   │   ├── ReservationSection.tsx  # 7. 予約セクション（簡易フォーム ＋ LINE予約導線）
    │   │   └── AccessSection.tsx       # 8. アクセス・店舗情報・Googleマップエリア
    │   └── ui/
    │       ├── SectionHeading.tsx      # 統一セクション見出し（サブタイトル＋日本語タイトル＋装飾線）
    │       ├── Accordion.tsx           # WAI-ARIA準拠アコーディオンUI
    │       ├── ReservationForm.tsx     # 入力・確認・送信完了ステートを持つ予約フォーム
    │       └── PrivacyModal.tsx        # 個人情報の取り扱い確認モーダル
    ├── data/
    │   ├── salon.ts            # 店舗名・立地・営業時間・LINE URL・マップURL等の定数
    │   ├── effects.ts          # 4大効果データ
    │   ├── menu.ts             # 都度払い3種・回数券4種・追加オプション2種・決済方法・特典データ
    │   └── faq.ts              # FAQ質問・回答リスト
    └── lib/
        ├── validation.ts       # クライアント／サーバー共有のZod予約スキーマ
        └── mailer.ts           # メール送信アダプタ（Resend / 環境変数未設定時は安全にモックログ出力）
```

---

## 3. デザインシステム・UI実装詳細

### 3.1 カラートークン設計（`globals.css` / Tailwind Theme）
PRD 5.1 に基づき、CSS変数およびTailwindカラークラスとして定義する。

| 用途 | トークン名 | HEX値 | 備考 |
| :--- | :--- | :--- | :--- |
| **ベース背景** | `--color-bg-base` | `#FAF8F5` | ページ全体背景（温かみのあるアイボリー） |
| **カード背景** | `--color-bg-surface` | `#FFFFFF` / `#F3EFE9` | セクション区切りやカードの優しいコントラスト用 |
| **メインテキスト** | `--color-text-main` | `#3D3834` | 見出し・本文（コントラスト比確認済） |
| **サブテキスト** | `--color-text-muted` | `#6E665F` | 注釈・補足説明用 |
| **アクセント（CTA）** | `--color-accent` | `#7D8E74` | くすみセージグリーン（ボタン・バッジ等） |
| **アクセント濃色（Hover等）** | `--color-accent-dark` | `#5F7057` | ホバー状態および白文字とのコントラスト強化用 |
| **サブアクセント** | `--color-sub-accent` | `#C8A98E` | ベージュゴールド（枠線・アイコン装飾・ステップ番号） |

*   **アクセシビリティ配慮：** `#7D8E74` 背景に `#FFFFFF` 文字を置く場合、AA基準コントラスト比が不足しやすい小文字には `#5F7057` を使用するか、太字・大きめサイズ（16px以上 Bold）に限定して視認性を担保する。

### 3.2 タイポグラフィ・スペーシング方針
*   `Noto Sans JP`（Weights: `400`, `500`, `700`）を `body` に適用し、`letter-spacing: 0.04em`、本文 `line-height: 1.75〜1.8` で落ち着いた読み心地を実現。
*   見出しは過度に大きくせず、韓国カフェ・ナチュラルモダン調の余白を活かした構成（セクション上下 `py-16 md:py-24`、角丸 `rounded-2xl`、繊細な1pxボーダー `border-[#C8A98E]/40`）。

---

## 4. データモデル・各セクション機能設計

### 4.1 主要データ型定義（`src/data/menu.ts`）
```typescript
export type MenuId = 'trial' | 'regular' | 'pair' | 'ticket';

export interface CoursePlan {
  id: MenuId;
  name: string;
  badge?: string;
  durationMinutes: number;
  priceYen: number;
  unitNote?: string;
  description: string;
}

export interface TicketPlan {
  id: string;
  name: string;
  sessions: number;
  totalPriceYen: number;
  unitPriceYen: number;
  discountPerSessionYen: number;
  validityPeriod: string;
  blendRule: string;
  shareable: boolean;
  shareNote: string;
  newCustomerOnly?: boolean;
}

export interface OptionItem {
  id: 'footbath' | 'rose';
  name: string;
  priceLabel: string; // 例: "＋〇〇円（税込）" または確定後 "+500円（税込）"
  description: string;
}
```

### 4.2 セクション構成と要件マッピング

1. **`HeroSection.tsx`（ヘッダー／FV）**
   *   左／上部にキャッチコピー、サロン名「BOM（ボム）」、立地バッジ「岩倉駅徒歩3分・22:00まで営業」。
   *   メインCTA：「初回お試し 3,500円を予約する」（予約フォームへスクロールし `trial` を選択）＋ サブCTA：「LINEで予約・相談」。
   *   右／背景にナチュラルモダンなサロン空間ビジュアル（初期実装時はプレースホルダーを用意し、実写真へ差し替えやすい構造）。

2. **`EffectsSection.tsx`（よもぎ蒸しの4大効果 — 最優先訴求）**
   *   FV直下に配置。番号付きの4カードグリッド（スマホ1列 / タブレット・PC 2×2または4列）：
       1. 大量発汗によるデトックス・むくみ解消
       2. 芯から温める冷え性改善
       3. 自律神経を整え、睡眠不足やPC・スマホなどのデジタル疲れをリセットする深いリラックス
       4. 女性特有のゆらぎ・周期ケア

3. **`CommitmentSection.tsx`（BOMのこだわり・安心宣言）**
   *   3つの柱で構成：
       *   **7種類のよもぎブレンド：** PRD 4.2 の表記方針に従い、詳細レシピは記載せず「7種類のよもぎブレンドをご用意しています。お悩みやその日の体調に合わせてお選びいただけます（詳しい内容はご来店時にカウンセリングしながらご案内します）」を明記。
       *   **韓国カフェ風の上質なプライベート空間：** 岩倉駅徒歩3分・22:00まで営業の通いやすさ。
       *   **無理な勧誘一切なし宣言：** 初めての方も安心して都度払いから試せる明朗会計。

4. **`FirstTimerSection.tsx`（初めての方へ・当日の流れ）**
   *   安心ポイントカード：
       *   **温度調整可能：** サウナが苦手な方でも息苦しさを抑え、心地よい温度で調整可能。
       *   **手ぶら来店OK：** 専用マント・タオル・お水等の用意を案内し、持ち物不要を明記。
   *   **当日の流れ（5ステップ）：** ①ご来店・受付 → ②体調カウンセリング（7種からよもぎ選択） → ③専用マントにお着替え → ④よもぎ蒸し（40分・温度調整可） → ⑤お支度・お会計（アフターケア）。

5. **`MenuPricingSection.tsx`（メニュー・回数券・オプション・決済・特典）**
   *   **都度払いカード（3種）：**
       *   初回お試しコース：3,500円（税込）/ 40分（※おすすめバッジ）
       *   通常コース：4,800円（税込）/ 40分（7種類のよもぎから選択可）
       *   ペア割（2名同時利用）：9,000円（税込・2名合計 / 1人あたり4,500円）/ 40分
       *   各カードに「このコースで仮予約」ボタンを配置し、`onSelectMenu(id)` 経由で予約フォームの希望メニューを自動選択＆スクロール。
   *   **回数券一覧（テーブル＋モバイル用カード表示切替）：**
       *   新規限定3回券（11,400円 / 1回3,800円・1,000円お得 / 1.5ヶ月(45日) / 一部限定 / **シェア不可**）
       *   6回券（26,400円 / 1回4,400円・400円お得 / 3ヶ月 / 全7種類可 / **シェア可能**）
       *   12回券（50,400円 / 1回4,200円・600円お得 / 6ヶ月 / 全7種類可 / **シェア可能**）
       *   24回券（96,000円 / 1回4,000円・800円お得 / 12ヶ月(1年) / 全7種類可 / **シェア可能**）
       *   回数券注意事項（新規限定3回券の制限、6/12/24回券の家族・友人シェア可）を明記。
   *   **追加オプション（2種）：** 足湯オプション、ローズのよもぎオプション（料金は設定ファイル `menu.ts` から参照し、確定後に即反映可能）。
   *   **お支払い方法・特典バナー：** 現金・クレジットカード・QR決済アイコン表記。Google口コミ投稿／お友達紹介で「美容パックプレゼント」の特典カードを表示。

6. **`FaqSection.tsx`（よくある質問）**
   *   `Accordion.tsx` を用い、熱さ対策・持ち物・回数券のシェア規定・生理中の利用・ペア利用・支払い方法・勧誘の有無・予約キャンセル/変更方法の質問を掲載。

7. **`ReservationSection.tsx` & `ReservationForm.tsx`（予約フォーム＋LINE導線）**
   *   上部に「LINEでメッセージ予約・相談」ボタンと「Webフォームで仮予約」の2つの方法を分かりやすく配置。
   *   フォーム仕様：
       *   項目：お名前（必須）、連絡先（メールまたは電話番号・必須）、希望メニュー（必須）、希望オプション（なし／足湯／ローズのよもぎ／両方）、第1希望日時（日付＋時間帯・必須）、第2希望日時（任意）、備考（任意）、個人情報の取り扱い同意（必須）。
       *   確認ステップ：入力内容の一覧確認画面を表示し、「修正する」「この内容で送信する」の2ボタンを提供。
       *   完了ステップ：受付完了メッセージと「店舗からの折り返し連絡をもって予約確定となる」旨の案内を表示。

8. **`AccessSection.tsx` & `Footer.tsx` & `FloatingCta.tsx`**
   *   愛知県岩倉市（岩倉駅徒歩3分）、営業時間 11:00〜22:00、Googleマップ埋め込み枠（URL未設定時は岩倉駅周辺の仮表示またはプレースホルダー表示）。
   *   `FloatingCta.tsx`：モバイル画面下部固定（`md:hidden`）で「Webで仮予約」「LINEで相談」を表示。スクロール位置が予約セクション内のときは視覚的な干渉を抑えるため非表示または控えめに制御する。

---

## 5. バリデーション・API Route 設計

### 5.1 共有バリデーションスキーマ（`src/lib/validation.ts`）
*   `name`: 1〜50文字（トリム後必須）
*   `contact`: メールアドレス形式（`z.string().email()`）または日本の電話番号形式（ハイフンあり/なし 10〜11桁の正規表現）のいずれかに一致すること
*   `menu`: `'trial' | 'regular' | 'pair' | 'ticket'`
*   `option`: `'none' | 'footbath' | 'rose' | 'both'`
*   `firstChoiceDate`: 必須（今日以降の日付推奨）
*   `firstChoiceTime`: 必須（営業時間 `11:00〜21:00` 等の希望時間帯選択肢）
*   `secondChoiceDate` / `secondChoiceTime`: 任意
*   `notes`: 最大500文字
*   `agreedToPrivacy`: `true` であること（`z.literal(true)`）
*   `website`（ハニーポット）: 空文字であること

### 5.2 `/api/reservation` (`POST`)
1. リクエストJSONを `reservationSchema.safeParse()` で検証。
2. ハニーポットに値が入っている場合はボットとみなし、200を返しつつ通知処理をスキップ（サイレント拒否）。
3. `mailer.ts` を呼び出し：
   *   `RESEND_API_KEY` と `RESERVATION_TO_EMAIL` が設定されている場合：店舗宛通知メール（＋連絡先がメールの場合はお客様宛自動返信）を送信。
   *   環境変数未設定（開発・プレビュー環境）の場合：サーバーログへ構造化出力し、開発モード成功レスポンス `{ ok: true, mode: 'simulation' }` を返却。
4. バリデーションエラー時は `400`、予期せぬ送信失敗時は `500` を返し、フロント側でLINE予約への代替案内を表示する。

---

## 6. 段階的実装ステップ（Phases）

### Phase 1: プロジェクト初期化・デザイン基盤構築
1. Next.js (App Router, TypeScript, Tailwind CSS) プロジェクトをセットアップし、`lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers` を導入する。
2. `src/app/globals.css` にカラーパレット（`#FAF8F5`, `#3D3834`, `#7D8E74`, `#C8A98E`）を設定し、`src/app/layout.tsx` で `Noto Sans JP`、基本メタデータ、OGP、JSON-LD構造化データを定義する。
3. `.env.local.example` を作成し、必要な環境変数（`NEXT_PUBLIC_LINE_URL`, `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL`, `RESEND_API_KEY`, `RESERVATION_TO_EMAIL`）を明記する。

### Phase 2: データ層・共通UI・レイアウト骨格
1. `src/data/salon.ts`, `effects.ts`, `menu.ts`, `faq.ts` を作成し、PRD内のすべての数値・文言・未確定プレースホルダーフラグを格納する。
2. `SectionHeading.tsx`, `Accordion.tsx`, `PrivacyModal.tsx` を実装する。
3. `Header.tsx`, `Footer.tsx`, `FloatingCta.tsx` を実装する。

### Phase 3: LP各セクションの実装
1. `HeroSection.tsx` および `EffectsSection.tsx`（4大効果）を実装し、FVから効果セクションへの視線誘導を確認する。
2. `CommitmentSection.tsx`（7種ブレンドの簡潔表記・勧誘なし宣言）および `FirstTimerSection.tsx`（温度調整・手ぶら来店・5ステップ）を実装する。
3. `MenuPricingSection.tsx`（都度払い3種・回数券4種・オプション2種・決済・口コミ/紹介特典）を実装し、予約メニュー連動コールバックを接続する。
4. `FaqSection.tsx` および `AccessSection.tsx` を実装する。

### Phase 4: 予約フォーム・APIルート実装
1. `src/lib/validation.ts` および `src/lib/mailer.ts` を実装する。
2. `src/app/api/reservation/route.ts` を実装する。
3. `ReservationForm.tsx`（入力・確認・送信完了・二重送信防止・メニュープリフィル連動）および `ReservationSection.tsx`（LINE導線並列配置）を実装し、`src/app/page.tsx` に統合する。

### Phase 5: 仕上げ・プレースホルダー確認・品質検証
1. 実写真素材・ロゴ・確定店舗住所・オプション金額・公式LINE URLの差し替え（または未確定項目の可視チェック）。
2. レスポンシブ・アクセシビリティ・SEO・フォーム動作の検証を実施する。

---

## 7. 検証・テスト計画（Verification Plan）

実装完了後、以下の観点でビルドおよび動作確認を実施する。

### 7.1 静的解析・ビルド検証
*   `npx tsc --noEmit`: TypeScript型エラーが0件であること。
*   `npm run lint`: ESLint警告・エラーがないこと。
*   `npm run build`: 本番ビルド（SSG＋API Route）が正常に完了すること。

### 7.2 機能・インタラクション検証（ブラウザ手動確認）
*   **予約メニュー連動：** メニューセクションの「初回お試しコース」や「ペア割」の予約ボタンをクリックし、予約セクションへスクロール＆該当メニューが自動選択されること。
*   **予約フォーム遷移：**
    *   必須未入力や不正連絡先でエラーメッセージが表示されること。
    *   正しい入力後に確認画面へ進み、「修正する」で入力値が保持されること。
    *   「送信する」で `/api/reservation` が `200` を返し、完了画面へ遷移すること（二重送信不可）。
*   **LINE予約導線：** ヘッダー・FV・予約セクション・モバイル追従バーの各LINEボタンが設定URLへ遷移（新規タブ）すること。
*   **FAQアコーディオン：** クリックおよびキーボード操作で開閉し、`aria-expanded` が更新されること。

### 7.3 レスポンシブ・アクセシビリティ・SEO確認
*   **表示確認（375px / 768px / 1280px）：** 横スクロール発生なし、回数券表のモバイル表示崩れなし、モバイル下部追従バーがフッターやフォーム送信ボタンを隠さないこと。
*   **PRD要件網羅確認：**
    *   よもぎ蒸しの4大効果がFV直後に表示されていること。
    *   7種類のよもぎは詳細レシピを載せず簡潔案内になっていること。
    *   回数券（3回・6回・12回・24回）の金額・期限・シェア可否がPRDと完全一致していること。
    *   対応決済（現金・クレカ・QR）、特典（Google口コミ・お友達紹介で美容パック）、岩倉駅徒歩3分・11:00〜22:00が記載されていること。
*   **Lighthouse監査：** Performance / Accessibility / Best Practices / SEO 各スコアの確認。
