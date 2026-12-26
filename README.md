# 映画『ゼルダの伝説』オフィシャルトレーラー — Pure Code WebGL Cinema

100% 純コード（Three.js WebGL / Post-Processing / GLSL シェーダー / Procedural PBR / Web Audio API）のみで再構築した、映画『ゼルダの伝説』オフィシャルトレーラー（2:19 / 13ショット）のリアルタイムシネマ再現プロジェクトです。外部画像・動画・音声アセットは一切使用していません。

- **ライブ公開 (GitHub Pages)**: https://asoka501.github.io/Git_code_movie/

## 構成ファイル
- `index.html` — Three.js レンダラー、`RoomEnvironment` (PMREM 物理環境反射)、`EffectComposer` (`RenderPass` → `UnrealBloomPass` → カスタム色収差/ビネット/フィルムグレイン `ShaderPass` → `OutputPass`)、2.39:1 シネマスコープ HUD
- `scenes.js` — 全13ショットの 3D ワールド（FBM リッジ山脈地形、2,600本の Instanced 草原、4脚ギャロップ関節アニメーション騎馬、プロシージャル樹皮＆GLSL ボリューメトリック・ゴッドレイの森、ブラッドムーン城＆瘴気渦、GLSL 山脈反射湖畔、古代紋様トライフォース、大理石＆ステンドグラス＆シャンデリアの大広間、翼型クロスガードのマスターソード、発光回路の蒼き神殿）
- `textures.js` — Canvas 2D によるプロシージャル PBR テクスチャ群（樹皮＋バンプ、苔フロア、大理石市松、ゴシック・ステンドグラス、トライフォース古代レリーフ、神殿ルーン回路、厄災の石板、アナモルフィック・レンズフレア）
- `audio.js` — Web Audio API リアルタイム・オーケストラ（コンボリューション残響、6声部ストリングス、英雄ホルン主旋律、ハープ、ティンパニ、ブラーム、馬の蹄音、金属抜刀音）
