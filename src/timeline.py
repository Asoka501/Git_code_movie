"""
Timeline, storyboard, dialogue, and color-grading definitions for:
星屑ブロウル ～虚空の使者～ (Pure-Code Theatrical Cut, 96.0s @ 24fps)
"""

FPS = 24
DURATION = 96.0
TOTAL_FRAMES = int(FPS * DURATION)

# Speaker display colors (RGB 0..255)
SPEAKER_COLORS = {
    "ナレーション": (225, 228, 240),
    "実況": (255, 210, 75),
    "ヒノ": (255, 118, 42),
    "ポフ": (208, 130, 255),
    "ルナ": (118, 180, 255),
    "ガルド": (235, 95, 95),
    "ライカ": (65, 228, 255),
    "ガルム": (182, 88, 245),
    "ヌル": (235, 70, 220),
}

# Canonical scene windows: (id, name, t_start, t_end)
SCENES = [
    (1, "intro",       0.0,  8.0),
    (2, "arena",       8.0, 19.0),
    (3, "void_seed",  19.0, 29.0),
    (4, "explosion",  29.0, 35.0),
    (5, "ruins",      35.0, 44.0),
    (6, "journey",    44.0, 55.0),
    (7, "fortress",   55.0, 70.0),
    (8, "throne",     70.0, 79.0),
    (9, "break",      79.0, 89.0),
    (10, "epilogue",  89.0, 96.0),
]

# Tightly paced canonical dialogue subtitles: (t_start, t_end, speaker, text)
SUBTITLES = [
    # Scene 1: Intro
    (0.8, 3.6, "ナレーション", "世界のはてに、すべてを呑みこむ、虚空があった。"),
    (3.8, 6.2, "ナレーション", "それは静かに、星屑の闘技場へと、手を伸ばしていた。"),

    # Scene 2: Arena
    (8.3, 11.2, "実況", "さあ始まりました！星屑闘技場、エキシビションマッチ！"),
    (11.4, 13.6, "ヒノ", "いくぜポフ！今日こそ、俺が勝つ！"),
    (13.8, 15.8, "ポフ", "ぽふっ！ヒノには負けないもん！"),
    (16.2, 18.7, "実況", "おおっと！これは互角の勝負だあ！"),

    # Scene 3: Void Seed
    (19.2, 21.4, "実況", "な、なんだ！空が…裂けていく！"),
    (21.6, 24.0, "ルナ", "あれは虚空の種！爆ぜれば世界が呑まれます！"),
    (24.2, 25.9, "ガルド", "ならば、斬り伏せるまで！"),
    (26.1, 28.8, "ガルム", "愚かな。虚空に抱かれて、消えるがいい。"),

    # Scene 4: Explosion
    (29.2, 31.3, "ルナ", "みなさん、つかまってーっ！"),
    (32.0, 34.8, "ナレーション", "世界は、虚空に呑みこまれた。"),

    # Scene 5: Ruins
    (35.6, 37.6, "ヒノ", "いてて…ここは…？"),
    (37.8, 39.8, "ポフ", "ぽふ…世界が、なくなっちゃった…"),
    (40.0, 42.1, "ヒノ", "泣くなって。俺たちは生きてる！"),
    (42.2, 43.9, "ルナ", "空中要塞に、虚王ヌルがいるはずです。"),

    # Scene 6: Journey
    (44.3, 46.5, "ナレーション", "一行は要塞をめざし、荒れ地を歩きはじめた。"),
    (46.7, 48.6, "ヒノ", "来るぞ！かこまれた！"),
    (48.8, 51.3, "ライカ", "あっぶな〜い！ボクの速さについてこれる？"),
    (51.5, 53.2, "ガルド", "いまだ、みんな！押し通る！"),
    (53.4, 54.9, "ヒノ", "よっしゃ、いざ空中要塞へ！"),

    # Scene 7: Sky Fortress
    (55.3, 57.6, "ナレーション", "デッキには虚空の兵が、ひしめいていた。"),
    (57.8, 59.6, "ヒノ", "ここまで来たんだ。全部ぶっ飛ばす！"),
    (60.5, 62.0, "ルナ", "みなさん、私の後ろへ！"),
    (63.1, 64.6, "ガルド", "俺の剣は、折れはせぬ！"),
    (65.7, 67.2, "ライカ", "ボクが一番乗りだよ！"),
    (67.4, 68.7, "ポフ", "みんなの分まで、ぽふーっ！"),
    (68.8, 69.9, "ヒノ", "あの扉の奥に…ヌルが！"),

    # Scene 8: Throne
    (70.4, 72.7, "ヌル", "よくぞ来た、戦士たちよ。虚空はすべてを無に戻す。"),
    (72.9, 74.6, "ヌル", "ならば、像となるがいい。"),
    (75.0, 77.2, "ポフ", "ぽふ…みんな…みんなぁ…"),
    (77.3, 78.9, "ナレーション", "光が、ひとつ。静かに、灯った。"),

    # Scene 9: Stardust Break
    (79.3, 81.4, "ポフ", "ううん…ぽふは、ひとりじゃない！みんなの光が、ここにある！"),
    (81.6, 83.2, "ルナ", "みなさんの力を、ひとつに！"),
    (83.4, 84.9, "ヌル", "無駄だ！すべて無に帰す！"),
    (85.1, 86.9, "ポフ", "これが、星の光だぁっ！"),
    (87.1, 88.9, "ナレーション", "こうして、虚空の使者は、光の中へと消えていった。"),

    # Scene 10: Epilogue
    (89.3, 91.5, "実況", "みなさん、世界は無事です！勝者は…みんなだーっ！"),
    (91.7, 93.4, "ヒノ", "次は、本気の勝負だぜ、ポフ！"),
    (93.6, 95.3, "ルナ", "ふふ…これからも、ずっと一緒に。"),
]

# Special move oblique anime cut-ins in Scene 7 & Scene 9:
# (t_start, t_end, title_jp, subtitle_en, color_rgb, char_key)
CUTINS = [
    (58.0, 59.5, "爆炎拳", "BAKUEN-KEN", (255, 108, 30), "hino"),
    (60.6, 62.0, "月光の祈り", "MOONLIGHT PRAYER", (72, 148, 255), "luna"),
    (63.2, 64.6, "断空斬", "DANKUU-ZAN", (235, 58, 68), "gald"),
    (65.8, 67.2, "迅雷一閃", "JINRAI ISSEN", (255, 208, 45), "raika"),
    (67.4, 68.7, "スターライト・ポフ", "STARLIGHT POFU", (190, 98, 255), "pofu"),
]

# Music tempo & impact markers (seconds) shared between audio.py and vfx.py
IMPACTS = [
    4.6,   # Title reveal boom
    10.0,  # Arena FIGHT!
    12.5,  # Clash 1
    14.6,  # Clash 2
    17.4,  # Clash 3
    19.3,  # Sky cracks
    21.8,  # Void Seed drop
    26.0,  # Garm arrival
    30.8,  # Void Seed EXPLOSION
    49.0,  # Raika lightning entrance
    52.4,  # Garm defeat slash
    58.0,  # Cut-in 1: Bakuen-ken
    60.6,  # Cut-in 2: Moonlight Prayer
    63.2,  # Cut-in 3: Dankuu-zan
    65.8,  # Cut-in 4: Jinrai Issen
    67.4,  # Cut-in 5: Starlight Pofu
    68.9,  # Gate opens
    73.6,  # Petrification wave
    77.5,  # Single spark of light
    79.9,  # Stone shatter awakening
    85.0,  # Stardust Break beam launch
    87.2,  # Null shatter
    89.2,  # Dawn return
]


def get_scene(t: float):
    for sid, name, ts, te in SCENES:
        if ts <= t < te:
            return sid, name, (t - ts) / max(te - ts, 1e-6), t - ts
    return SCENES[-1][0], SCENES[-1][1], 1.0, t - SCENES[-1][2]
