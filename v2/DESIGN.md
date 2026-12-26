# Git_code_movie v2 設計書 — ハイブリッド 3D トゥーン映画パイプライン

**ターゲット環境**: `nextgear` (RTX 4070 SUPER 12GB) / 再現参照: `nanolize/code2video-nano`（`with-skill` パターン準拠）

---

## 1. レンダラ構成（速度 × 映像美のハイブリッド分担）

| 用途 | 採用技術 | 理由・方針 |
|---|---|---|
| **メイン全編（高速イテレーション）** | **Three.js WebGL** + PostProcessing | `UnrealBloomPass`・フィルムグレイン・色収差をGPUで高速描画。固定タイムステップの PNG 連番出力 → `ffmpeg` で完全決定論的に H.264 化（ヘッドレス Chromium 経由）。 |
| **決めカット（ヒーローショット）** | **Blender Eevee** | リアルタイム・トゥーンシェーダーノードで劇場版カット（タイトル・虚王ヌル降臨・星屑ブレイク等）を高品位化。全 2,304 フレームを Cycles で回すのは回避。 |
| **単発特殊エフェクト** | **ModernGL / GLSL** | 事象の地平線・ワームホール・波動歪みなどシェーダー単体演出を局所的に利用。 |

### 安全・再現ワークフロー
- 実装前にシーンごとのクリエイティブブリーフ（[`PROMPT.md`](PROMPT.md)）でカメラ・ライティング・尺・セリフを固定する。
- `code2video-nano` 由来の `render.sh` や外部スクリプトは実行前に必ず中身を精査する。

---

## 2. 3D トゥーンキャラクター＆カメラ言語

- **アウトライン**: 反転法線アウトライン（Inverted-hull, `THREE.BackSide` 押し出しメッシュ）で輪郭を鮮明化。
- **トゥーンランプ**: 2〜3 段階の `DataTexture` ステップシェーディング。影色は純黒にせず **寒色寄り（インディゴ／バイオレット系）** に設計。
- **表情制御**: 目・口はテクスチャ／デカール差し替え方式で、3D でもアニメ的な表情のキレを維持。
- **モーション**: シンプルな FK リグ ＋ 髪・マフラー・装飾の **プロシージャルスプリング揺れ** ＋ 誇張したスクワッシュ＆ストレッチ。
- **共通カメラ言語（[`threejs_proto/src/easing.js`](threejs_proto/src/easing.js)）**:
  - **FOV パンチ**（必殺技・衝撃時の瞬間画角変化）
  - **ダッチアングル**（危機・ボス降臨の傾き構図）
  - **ホイップパン**（高速シーン転換）
  - **ヒットストップ（2〜3フレーム停止）＋ 減衰シェイク**

---

## 3. 日本語音声（Irodori-TTS）＆ 音響同期アーキテクチャ

- **第一選択 TTS**: **Irodori-TTS**（ローカル日本語・感情抑揚・既存音声資産活用）。次点は Style-Bert-VITS2（OpenJTalk は不採用）。
- **マスタークロック**: [`dialogue_master.json`](dialogue_master.json) を全工程の単一正本クロックとして扱う。
- **キャッシュ駆動同期（[`audio_sync/tts_sync_pipeline.py`](audio_sync/tts_sync_pipeline.py)）**:
  1. セリフ単位のハッシュ（`voice_profile | emotion | text`）で TTS WAV をキャッシュ生成。
  2. 実測 WAV 尺をマスター JSON の字幕スパンへ反映し、ズレをゼロ化。
  3. 音声の **振幅エンベロープ（RMS）** を抽出して 3D キャラのリップシンク（口テクスチャ切替）を駆動。
- **ミキシング＆マスタリング**:
  - 発話区間は BGM バスを **`-6 dB` 自動ダッキング**。
  - ラウドネス目標 **`-14 LUFS`**、トゥルーピーク上限 **`-1.0 dBFS`**。

---

## 4. ディレクトリ構成

```text
v2/
├── DESIGN.md                      # 本設計書
├── PROMPT.md                      # 全10シーンのブリーフ（カメラ/照明/尺/セリフ）
├── dialogue_master.json           # マスタークロック JSON（TTS/字幕/ダッキング/リップシンク正本）
├── render_v2.sh                   # v2 再現ビルド手順（スケルトン）
├── threejs_proto/                 # Three.js WebGL + Toon + PostProcessing プロトタイプ
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── easing.js              # 共通イージング・FOVパンチ・ダッチアングル・ヒットストップ
│       ├── toon_materials.js      # 2〜3段階寒色トゥーンランプ & Inverted-hull アウトライン
│       └── scene.js               # 決定論的固定タイムステップ描画エントリー
├── blender_eevee/
│   └── hero_shot_setup.py         # ヒーローショット用 Blender Eevee トゥーン設定
└── audio_sync/
    └── tts_sync_pipeline.py       # Irodori-TTS キャッシュ生成・ダッキング・-14 LUFS 正規化
```
