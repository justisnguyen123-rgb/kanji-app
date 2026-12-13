// あさひ町: an older neighbourhood one train stop from さくら町, with a covered shopping arcade
// (商店街), street-food stands, a post office, karaoke, a ryokan and a Shinto shrine.
window.CITY_AREAS = window.CITY_AREAS || {};
window.CITY_AREAS.asahi = (() => {
  const W = 48;
  const H = 36;

  function buildGround() {
    const g = Array.from({ length: H }, () => Array(W).fill('S'));
    const fill = (x0, y0, x1, y1, c) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c;
    };
    fill(0, 0, W - 1, 1, 'T');
    fill(0, 2, W - 1, 2, 'H');
    fill(14, 8, 33, 8, 'P');
    fill(0, 9, W - 1, 10, 'R');
    fill(5, 9, 6, 10, 'Xh');
    fill(23, 9, 24, 10, 'Xh');
    fill(41, 9, 42, 10, 'Xh');
    // The covered arcade: a passage from the station road, then a long street of shops.
    fill(22, 12, 25, 17, 'A');
    fill(3, 18, 44, 19, 'A');
    fill(0, 21, W - 1, 22, 'R');
    fill(5, 21, 6, 22, 'Xh');
    fill(23, 21, 24, 22, 'Xh');
    // Coin parking.
    fill(1, 24, 9, 26, 'L');
    // The shrine grounds, hedged in, with the torii on the lane at the bottom.
    fill(21, 23, 47, 23, 'H');
    fill(21, 23, 21, 33, 'H');
    fill(47, 23, 47, 33, 'H');
    fill(21, 33, 47, 33, 'H');
    fill(22, 24, 46, 32, 'K');
    fill(33, 28, 34, 33, 'Kp');
    fill(0, 35, W - 1, 35, 'H');
    return g;
  }

  const BUILDINGS = [
    { id: 'house1', x: 0, y: 3, w: 2, h: 5, style: 'house' },
    { id: 'post', x: 2, y: 2, w: 7, h: 6, style: 'post', door: [5], place: 'post', sign: 'post' },
    { id: 'apt1', x: 10, y: 2, w: 6, h: 6, style: 'apartment2' },
    { id: 'station', x: 17, y: 2, w: 14, h: 6, style: 'station', door: [23, 24], place: 'asahiStation', sign: 'station' },
    { id: 'karaoke', x: 32, y: 2, w: 7, h: 6, style: 'karaoke', door: [35], place: 'karaoke', sign: 'karaoke' },
    { id: 'apt2', x: 40, y: 2, w: 4, h: 6, style: 'apartment', sign: 'apartment' },
    { id: 'house2', x: 45, y: 3, w: 2, h: 5, style: 'house' },

    // The arcade: every shop faces south onto it.
    { id: 'okonomiyaki', x: 3, y: 12, w: 6, h: 6, style: 'okonomiyaki', door: [5], place: 'okonomiyaki', sign: 'okonomiyaki' },
    { id: 'takoyaki', x: 9, y: 12, w: 3, h: 6, style: 'stand', color: '#c8321f', door: [10], place: 'takoyaki', sign: 'takoyaki' },
    { id: 'hyakuen', x: 12, y: 12, w: 6, h: 6, style: 'hyakuen', door: [14], place: 'hyakuen', sign: 'hyakuen' },
    { id: 'yaoya', x: 18, y: 12, w: 4, h: 6, style: 'yaoya', sign: 'yaoya' },
    { id: 'clothes', x: 26, y: 12, w: 6, h: 6, style: 'clothes', door: [28], place: 'clothes', sign: 'clothes' },
    { id: 'taiyaki', x: 32, y: 12, w: 3, h: 6, style: 'stand', color: '#2f5e8a', door: [33], place: 'taiyaki', sign: 'taiyaki' },
    { id: 'sakanaya', x: 35, y: 12, w: 5, h: 6, style: 'sakanaya', sign: 'sakanaya' },
    { id: 'shutter', x: 40, y: 12, w: 5, h: 6, style: 'shutter', sign: 'heiten' },

    { id: 'ryokan', x: 1, y: 28, w: 9, h: 6, style: 'ryokan', door: [5], place: 'ryokan', sign: 'ryokan' },
    { id: 'house3', x: 11, y: 29, w: 2, h: 5, style: 'house' },
    { id: 'wagashi', x: 14, y: 28, w: 6, h: 6, style: 'wagashi', sign: 'wagashi' },

    { id: 'haiden', x: 30, y: 24, w: 8, h: 4, style: 'shrine', sign: 'haiden' },
    { id: 'juyosho', x: 40, y: 28, w: 4, h: 3, style: 'booth', door: [41], place: 'shrine', sign: 'juyosho' },
  ];

  const SIGNS = {
    post: { ja: 'あさひ郵便局', kana: 'あさひ ゆうびんきょく', romaji: 'asahi yūbinkyoku', en: 'Asahi post office', note: '郵便 (ゆうびん) is mail and 局 (きょく) an office. Look for the red 〒 mark.', bg: '#ffffff', fg: '#d62828' },
    station: { ja: 'あさひ駅', kana: 'あさひえき', romaji: 'asahi eki', en: 'Asahi Station', note: 'One stop from さくら駅. 駅 (えき) means station.', bg: '#2d6a4f', fg: '#ffffff' },
    karaoke: { ja: 'カラオケ', kana: 'からおけ', romaji: 'karaoke', en: 'Karaoke', note: 'A Japanese word: カラ (空, empty) + オケ (orchestra), singing with an “empty orchestra”.', bg: '#5b2a86', fg: '#ffe14d' },
    apartment: { ja: 'あさひハイツ', kana: 'あさひ はいつ', romaji: 'asahi haitsu', en: 'Asahi Heights apartments', note: 'ハイツ (from “heights”) and コーポ are common in the names of small apartment buildings.', bg: '#efe6d2', fg: '#4a3b2a' },
    okonomiyaki: { ja: 'お好み焼き まる', kana: 'おこのみやき まる', romaji: 'okonomiyaki maru', en: 'Maru okonomiyaki restaurant', note: 'お好み焼き: “grilled as you like it”. 好み (このみ) is what you like, 焼き (やき) is grilled.', bg: '#2a1c14', fg: '#ffd27a' },
    takoyaki: { ja: 'たこ焼き', kana: 'たこやき', romaji: 'takoyaki', en: 'Takoyaki (octopus balls)', note: 'たこ (蛸, octopus) + 焼き (grilled). Batter balls with a piece of octopus inside, from Osaka.', bg: '#fff4d6', fg: '#c8321f' },
    hyakuen: { ja: '100円ショップ', kana: 'ひゃくえん しょっぷ', romaji: 'hyaku-en shoppu', en: '100-yen shop', note: 'Almost everything is ¥100 before tax, so ¥110 at the till (税込, tax included). Often called 百均 (ひゃっきん).', bg: '#f28c28', fg: '#ffffff' },
    yaoya: { ja: '八百屋', kana: 'やおや', romaji: 'yaoya', en: 'Greengrocer (fruit and vegetables)', note: 'A special reading: 八百 (やお, literally 800, meaning “lots of things”) + 屋 (shop). You cannot get やおや from the kanji one by one.', bg: '#3f7a3a', fg: '#ffffff' },
    clothes: { ja: '洋服のハナ', kana: 'ようふくの はな', romaji: 'yōfuku no hana', en: 'Hana clothing store', note: '洋服 (ようふく) means clothes: 洋 (Western) + 服 (clothes). 和服 (わふく) is Japanese-style clothing such as kimono.', bg: '#ffffff', fg: '#b5446e' },
    taiyaki: { ja: 'たい焼き', kana: 'たいやき', romaji: 'taiyaki', en: 'Taiyaki (fish-shaped cakes)', note: 'たい (鯛, sea bream, a lucky fish) + 焼き. A fish-shaped waffle filled with red bean paste (あんこ) or custard.', bg: '#2f5e8a', fg: '#ffffff' },
    sakanaya: { ja: '魚屋', kana: 'さかなや', romaji: 'sakanaya', en: 'Fishmonger', note: '魚 (さかな, fish) + 屋 (shop). Sashimi-grade fish is labelled 刺身用 (さしみよう).', bg: '#1d3f8f', fg: '#ffffff' },
    heiten: { ja: '閉店', kana: 'へいてん', romaji: 'heiten', en: 'Closed (for good)', note: '閉店 means the shop has closed down, or is closed for the day. Compare 準備中 (not open yet) and 定休日 (regular day off). Rows of closed shutters are called シャッター商店街.', bg: '#ffffff', fg: '#333333' },
    arcade: { ja: 'あさひ銀座商店街', kana: 'あさひぎんざ しょうてんがい', romaji: 'asahi ginza shōtengai', en: 'Asahi Ginza shopping arcade', note: '商店街 (しょうてんがい) is a shopping street: 商店 (shop) + 街 (street). Many towns name theirs 〜銀座 after Tokyo’s famous Ginza.', bg: '#b3261e', fg: '#fff4d6', rect: { x: 21.6, y: 11.05, w: 4.8, h: 0.62 } },
    yakitate: { ja: '焼きたて', kana: 'やきたて', romaji: 'yakitate', en: 'Freshly made (hot off the grill)', note: 'Verb stem + たて means “just done”: 焼きたて (just grilled), できたて (just made), 揚げたて (just fried).', bg: '#ffffff', fg: '#c8321f', vertical: true, post: true, rect: { x: 9.15, y: 16.75, w: 0.5, h: 1.45 } },
    ouridashi: { ja: '大売出し', kana: 'おおうりだし', romaji: 'ōuridashi', en: 'Big sale', note: '大 (big) + 売り出し (sale). On flags and posters you will also see セール and 半額 (はんがく, half price).', bg: '#e8c53a', fg: '#b3261e', vertical: true, post: true, rect: { x: 30.45, y: 16.75, w: 0.5, h: 1.45 } },
    meibutsu: { ja: '名物', kana: 'めいぶつ', romaji: 'meibutsu', en: 'Local speciality', note: '名 (famous) + 物 (thing): what a place is known for. Great for picking souvenirs and snacks.', bg: '#ffffff', fg: '#2f5e8a', vertical: true, post: true, rect: { x: 34.45, y: 16.75, w: 0.5, h: 1.2 } },
    parking: { ja: 'コインパーキング', kana: 'こいん ぱーきんぐ', romaji: 'koin pākingu', en: 'Coin parking (pay by the hour)', note: 'Pay at the machine (精算機, せいさんき) before you drive out. Prices are shown per 30 minutes or 60 minutes.', bg: '#1d3f8f', fg: '#ffffff', post: true, rect: { x: 5.1, y: 23.2, w: 4.4, h: 0.6 } },
    kuu: { ja: '空', kana: 'くう', romaji: 'kū', en: 'Spaces available', note: 'On parking signs 空 (くう) means there is space and 満 (まん) means full, as in 満車 (まんしゃ). 空 is also そら (sky) and から (empty).', bg: '#1d3f8f', fg: '#ffffff', post: true, rect: { x: 1.3, y: 23.2, w: 0.75, h: 0.6 } },
    ryokan: { ja: '旅館 みどり', kana: 'りょかん みどり', romaji: 'ryokan midori', en: 'Ryokan Midori (traditional inn)', note: '旅館 (りょかん): 旅 (travel) + 館 (building). Tatami rooms, futons, yukata and usually dinner and breakfast.', bg: '#3a2416', fg: '#f3e2c4' },
    wagashi: { ja: '和菓子 つる屋', kana: 'わがし つるや', romaji: 'wagashi tsuruya', en: 'Tsuruya Japanese sweets', note: '和菓子 (わがし): 和 (Japanese) + 菓子 (sweets). 菓子 changes to がし after 和 (rendaku).', bg: '#f3e2c4', fg: '#3a2416' },
    haiden: { ja: '拝殿', kana: 'はいでん', romaji: 'haiden', en: 'Hall of worship', note: 'The front hall of a shrine where you pray: 拝 (worship) + 殿 (hall). Toss a coin, ring the bell, then bow twice, clap twice, bow once.', bg: '#7a1e14', fg: '#f6e6c4' },
    juyosho: { ja: '授与所', kana: 'じゅよしょ', romaji: 'juyosho', en: 'Charm counter', note: 'Where shrines give out charms (お守り), wish plaques (絵馬) and stamps (御朱印). 授与 means to bestow.', bg: '#f6efe0', fg: '#7a1e14' },
    jinja: { ja: '旭神社', kana: 'あさひじんじゃ', romaji: 'asahi jinja', en: 'Asahi Shrine', note: '神社 (じんじゃ) is a Shinto shrine; お寺 (おてら) is a Buddhist temple. A torii gate always means a shrine. 旭 (あさひ) is the rising sun: 日 (sun) + 九.', bg: '#3a2416', fg: '#f3d9a4', post: true, rect: { x: 29.4, y: 33.1, w: 3.1, h: 0.7 } },
    chozu: { ja: '手水舎', kana: 'ちょうずや', romaji: 'chōzuya', en: 'Purification fountain', note: 'Wash your left hand, right hand, rinse your mouth from your cupped hand (not the ladle), then rinse the handle. 手 (hand) + 水 (water) + 舎 (hut).', bg: '#3a2416', fg: '#f3d9a4', rect: { x: 35.85, y: 29.0, w: 2.3, h: 0.55 } },
    ema: { ja: '絵馬', kana: 'えま', romaji: 'ema', en: 'Wooden wish plaques', note: '絵 (picture) + 馬 (horse): people once offered real horses to shrines, then pictures of horses. Write your wish and hang it here.', bg: '#f3e2c4', fg: '#3a2416', rect: { x: 25.95, y: 28.1, w: 1.6, h: 0.55 } },
    shinboku: { ja: '御神木', kana: 'ごしんぼく', romaji: 'goshinboku', en: 'Sacred tree', note: 'A tree where the gods are believed to live, marked with a straw rope (しめ縄) and white paper streamers. 御 (honorific) + 神 (god) + 木 (tree).', bg: '#f6efe0', fg: '#3a2416', post: true, rect: { x: 23.0, y: 27.15, w: 2.4, h: 0.55 } },
    bus: { ja: 'バス停', kana: 'ばすてい', romaji: 'basu-tei', en: 'Bus stop', note: '停 (てい) means stop, as in バス停 and 停留所 (ていりゅうじょ, stopping place).', bg: '#ffffff', fg: '#b3261e', post: true, rect: { x: 15.7, y: 7.15, w: 1.6, h: 0.6 } },
  };

  const EXTRA_KANJI = {
    '郵': ['ユウ', '', 'mail', '阝 town'],
    '便': ['ビン ベン', 'たよ(り)', 'convenience, mail, flight', '亻 person + 更'],
    '局': ['キョク', '', 'bureau, office', ''],
    '駅': ['エキ', '', 'station', '馬 horse'],
    '好': ['コウ', 'この(む) す(き)', 'like', '女 woman + 子 child'],
    '焼': ['ショウ', 'や(く)', 'grill, bake', '火 fire'],
    '円': ['エン', 'まる(い)', 'yen, circle', ''],
    '八': ['ハチ', 'や やっ(つ)', 'eight', ''],
    '百': ['ヒャク', '', 'hundred', '一 + 白'],
    '屋': ['オク', 'や', 'shop, roof', '尸 + 至'],
    '洋': ['ヨウ', '', 'ocean, Western', '氵 water + 羊'],
    '服': ['フク', '', 'clothes', '月 + 卩'],
    '魚': ['ギョ', 'さかな うお', 'fish', ''],
    '閉': ['ヘイ', 'し(める) と(じる)', 'close', '門 gate + 才'],
    '店': ['テン', 'みせ', 'shop', '广 building + 占'],
    '銀': ['ギン', '', 'silver', '金 metal'],
    '座': ['ザ', 'すわ(る)', 'seat, sit', '广 building'],
    '商': ['ショウ', 'あきな(う)', 'trade, commerce', ''],
    '街': ['ガイ', 'まち', 'street, town', '行 go + 圭'],
    '大': ['ダイ タイ', 'おお(きい)', 'big', ''],
    '売': ['バイ', 'う(る)', 'sell', ''],
    '出': ['シュツ', 'で(る) だ(す)', 'go out, put out', ''],
    '名': ['メイ ミョウ', 'な', 'name, famous', ''],
    '物': ['ブツ モツ', 'もの', 'thing', '牛 cow + 勿'],
    '空': ['クウ', 'そら から あ(く)', 'sky, empty', '穴 hole + 工'],
    '旅': ['リョ', 'たび', 'travel', '方 direction'],
    '館': ['カン', '', 'large building', '食 food + 官'],
    '和': ['ワ', 'やわ(らぐ)', 'Japanese, peace', '禾 grain + 口 mouth'],
    '菓': ['カ', '', 'sweets', '艹 plant + 果 fruit'],
    '子': ['シ ス', 'こ', 'child (also used in 菓子)', ''],
    '拝': ['ハイ', 'おが(む)', 'worship', '扌 hand'],
    '殿': ['デン テン', 'との どの', 'hall, lord', ''],
    '授': ['ジュ', 'さず(ける)', 'bestow, grant', '扌 hand + 受 receive'],
    '与': ['ヨ', 'あた(える)', 'give', ''],
    '所': ['ショ', 'ところ', 'place', '戸 door + 斤'],
    '旭': ['キョク', 'あさひ', 'rising sun', '日 sun + 九 nine'],
    '神': ['シン ジン', 'かみ', 'god', '礻 altar + 申'],
    '社': ['シャ ジャ', 'やしろ', 'shrine, company', '礻 altar + 土 earth'],
    '手': ['シュ', 'て', 'hand', ''],
    '水': ['スイ', 'みず', 'water', ''],
    '舎': ['シャ', '', 'hut, building', ''],
    '絵': ['カイ エ', '', 'picture', '糸 thread + 会'],
    '馬': ['バ', 'うま', 'horse', ''],
    '御': ['ゴ ギョ', 'おん', 'honourable (polite prefix)', '彳 step'],
    '木': ['ボク モク', 'き', 'tree, wood', ''],
    '停': ['テイ', '', 'stop, halt', '亻 person + 亭'],
    '町': ['チョウ', 'まち', 'town', '田 field + 丁'],
  };

  const STALL_STAFF = { top: '#ffffff', bottom: '#2b2b2b', hair: '#1a1a1a', apron: '#c8321f', cap: '#ffffff' };

  const PLACES = {
    asahiStation: { short: 'Station', name: 'あさひ駅', en: 'Asahi Station', stamp: '旭', interior: 'station', staff: 'station staff',
      options: [{ scenario: 'ic-card' }] },
    post: { short: 'Post office', name: 'あさひ郵便局', en: 'Asahi post office', stamp: '〒', interior: 'post', staff: 'post office clerk',
      options: [{ scenario: 'post-office' }] },
    karaoke: { short: 'Karaoke', name: 'カラオケ うたひろば', en: 'Utahiroba karaoke', stamp: '歌', interior: 'karaoke', staff: 'front desk',
      options: [{ scenario: 'karaoke' }] },
    okonomiyaki: { short: 'Okonomi', name: 'お好み焼き まる', en: 'Maru okonomiyaki', stamp: '焼', interior: 'okonomiyaki', staff: 'server',
      options: [{ scenario: 'okonomiyaki' }] },
    takoyaki: { short: 'Tako', name: 'たこ焼き 八ちゃん', en: 'Hacchan takoyaki stand', stamp: '蛸', interior: 'takoyaki', staff: 'stand owner', look: STALL_STAFF,
      options: [{ scenario: 'street-food', override: {
        role: 'owner of たこ焼き 八ちゃん, a small takoyaki stand in the covered arcade あさひ銀座商店街',
        setting: 'The open counter of たこ焼き 八ちゃん, a takoyaki stand in the covered shopping arcade of あさひ町. Takoyaki come in boxes of 6 (¥500), 8 (¥600) or 12 (¥850), with sauce, mayonnaise, aonori and bonito flakes, or with ponzu, or plain salt. The owner turns the balls on the griddle with metal picks, calls out to passers-by, and asks whether the customer will eat here on the little bench or take them away.',
        goal: 'Order takoyaki: how many and which topping, ask the price, and say if you will eat here or take them away.',
        setups: ['You want one box of 8 takoyaki to eat now on the bench.', 'You want 12 takoyaki with ponzu to share with friends at the hotel.', 'You are hungry but only have ¥500 in coins.'],
        twists: ['The next batch takes about 5 minutes (少々お待ちください).', 'Ponzu has run out today; only sauce or salt is left.', 'They are very hot inside; the owner warns the customer to be careful (中が熱いですよ).', 'It is cash only (現金のみ).', 'The owner adds one extra for free (おまけ) and chats a little.'],
      } }] },
    hyakuen: { short: '¥100', name: '100円ショップ', en: '100-yen shop', stamp: '百', interior: 'hyakuen', staff: 'clerk',
      options: [{ scenario: 'conbini' }] },
    clothes: { short: 'Clothes', name: '洋服のハナ', en: 'Hana clothing store', stamp: '服', interior: 'clothes', staff: 'shop assistant',
      options: [{ scenario: 'clothes' }] },
    taiyaki: { short: 'Tai', name: 'たい焼き なみへい', en: 'Namihei taiyaki stand', stamp: '鯛', interior: 'taiyaki', staff: 'stand owner', look: { ...STALL_STAFF, apron: '#2f5e8a' },
      options: [{ scenario: 'street-food', override: {
        role: 'owner of たい焼き なみへい, a taiyaki stand in the covered arcade あさひ銀座商店街',
        setting: 'The counter of たい焼き なみへい, a taiyaki stand in the covered shopping arcade of あさひ町, its 名物 (local speciality). Taiyaki are ¥200 each: red bean paste (あんこ, the classic), custard cream (クリーム), or a seasonal flavour. They are baked in fish-shaped iron moulds and come out crispy and very hot. The owner asks how many and which filling, and whether they are for now or to take away (for gifts, they put them in a paper bag or a box).',
        goal: 'Order taiyaki: how many and which filling, and whether they are for now or to take away.',
        setups: ['You want three taiyaki to take back for your friends.', 'You want one to eat right now and cannot decide on the filling.', 'You want a box of six as a gift.'],
        twists: ['The next batch takes about 5 minutes (少々お待ちください).', 'Custard (クリーム) has sold out; only red bean (あんこ) is left.', 'They are very hot inside; the owner warns the customer to be careful (中が熱いですよ).', 'It is cash only (現金のみ).', 'The owner explains the tail is full of filling, a point of pride (しっぽまであんこ).'],
      } }] },
    ryokan: { short: 'Ryokan', name: '旅館 みどり', en: 'Ryokan Midori', stamp: '旅', interior: 'ryokan', staff: 'okami (hostess)',
      options: [{ scenario: 'ryokan' }] },
    shrine: { short: 'Shrine', name: '旭神社 授与所', en: 'Asahi Shrine charm counter', stamp: '神', interior: 'juyosho', staff: 'shrine attendant', look: { top: '#ffffff', bottom: '#c0392b', hair: '#141414', skirt: false },
      options: [{ scenario: 'shrine', override: {
        role: 'shrine attendant (巫女) at the charm counter (授与所) of 旭神社 (あさひじんじゃ), a small neighbourhood shrine in あさひ町',
        setting: 'The charm counter (授与所) of 旭神社 in あさひ町. Charms (お守り) are ¥800 to ¥1,000 (for health 健康, safe travel 交通安全, study 学業, love 縁結び, business 商売繁盛), wish plaques (絵馬) are ¥500 and a written shrine stamp (御朱印) is ¥500. The attendant speaks politely and may explain how to pray (二礼二拍手一礼) at the hall of worship (拝殿).',
      } }] },
  };

  const MAP_DESCRIPTION = `Map of あさひ町 (Asahi-chō), an older neighbourhood one train stop from さくら町. あさひ駅 (Asahi Station) is at the north end and the railway runs along the top. A road runs east to west just south of the station. North of the road: あさひ郵便局 (the post office) at the far west, then an apartment block, the station in the middle, and カラオケ うたひろば (karaoke) to the east of the station. Cross the road from the station and walk south through the arch into あさひ銀座商店街, a covered shopping arcade running east to west. Along the north side of the arcade, from west to east: お好み焼き まる (okonomiyaki), たこ焼き 八ちゃん (a takoyaki stand), the 100円ショップ (100-yen shop) and the 八百屋 (greengrocer); then, east of the arch, 洋服のハナ (a clothing store), たい焼き なみへい (a taiyaki stand), the 魚屋 (fishmonger) and a closed shop. South of the arcade is a second road. South of that, on the west side: a coin parking, vending machines, then 旅館 みどり (a ryokan, traditional inn) and 和菓子 つる屋 (Japanese sweets) along a quiet lane at the bottom. On the east side is 旭神社 (Asahi Shrine), surrounded by hedges: you enter through the red torii gate from the lane at the bottom, walk up the stone path past the 手水舎 (purification fountain) to the 拝殿 (hall of worship); the charm counter (授与所) is on the right. The train goes back to さくら町 (one stop, about 3 minutes, ¥180).`;

  const ENCOUNTERS = [
    { id: 'askway', x: 37, y: 19, dir: 'left', elder: true, look: { top: '#b56576', bottom: '#4b4b4b', hair: '#dcdcdc', skirt: true },
      scenario: {
        id: 'street-askway', title: 'Someone asks YOU the way', staffName: 'local',
        role: 'elderly woman visiting the arcade from another town, who is looking for a place in あさひ町 and asks the learner the way',
        setting: 'In the covered shopping arcade あさひ銀座商店街 in あさひ町. An elderly woman stops the learner: すみません、ちょっとお尋ねしますが… She is looking for one place (choose one: the post office 郵便局, the shrine 旭神社, the station, or the ryokan 旅館みどり). The roles are reversed: the learner gives the directions, using the map of あさひ町. If the learner does not know, they can say so politely (すみません、ちょっとわかりません) or check the map.',
        goal: 'Understand where she wants to go and explain the way, or politely say you are not sure.',
        setups: ['You just arrived in あさひ町, but you have the map.', 'You walked through the arcade earlier and know it a little.', 'You are in a hurry, but you want to help.'],
        twists: [
          'She uses the word 郵便局 or 神社, which the learner may need to ask about (〜って何ですか).',
          'She speaks quite fast, so the learner may need to ask her to slow down.',
          'After the directions she asks where the learner is from and says how good their Japanese is.',
          'To say thank you, she offers the learner a sweet from her bag (飴ちゃん、どうぞ).',
        ],
        vocab: [],
      } },
    { id: 'sample', x: 19, y: 19, dir: 'down', look: { top: '#3f7a3a', bottom: '#2b2b2b', hair: '#2a1d14', apron: '#e9e1d2' },
      scenario: {
        id: 'street-sample', title: 'Free sample at the greengrocer', staffName: 'shop owner',
        role: 'cheerful owner of the greengrocer (八百屋) in the arcade, handing out free samples (試食) of seasonal fruit',
        setting: 'In front of the greengrocer (八百屋) in あさひ銀座商店街. The owner holds out a tray of cut fruit and calls 「どうぞ、食べてみて！」. They say what it is, where it comes from and that it is in season (旬, しゅん), and hope the learner will buy some.',
        goal: 'Try the sample, say what you think, ask the price, and politely buy some or decline.',
        setups: ['You love fruit and want some for your hotel room.', 'You do not want to carry anything today.', 'You only have coins in your wallet.'],
        twists: [
          'The fruit is only sold in bags of five or more.',
          'When the learner hesitates, the owner offers a little discount or one extra (おまけ).',
          'The owner speaks friendly, casual Japanese (〜やで, 安くしとくよ).',
          'The owner asks if the learner will eat it today, because it is very ripe.',
        ],
        vocab: [],
      } },
    { id: 'festival', x: 27, y: 34, dir: 'up', look: { top: '#24508f', bottom: '#1c1c1c', hair: '#1a1a1a', apron: '#ffffff' },
      scenario: {
        id: 'street-festival', title: 'Festival flyer', staffName: 'volunteer',
        role: 'friendly member of the neighbourhood association (町内会) in a festival happi coat, handing out flyers for the shrine festival',
        setting: 'On the lane in front of 旭神社 in あさひ町. A volunteer in a happi coat hands the learner a flyer for this weekend’s shrine festival (お祭り): food stalls (屋台), a portable shrine parade (お神輿, おみこし) and Bon dancing (盆踊り, ぼんおどり). They invite the learner to come.',
        goal: 'Find out when and where the festival is and what happens there, and say whether you can come.',
        setups: ['You are free this weekend.', 'You leave Japan the day before the festival.', 'You would love to wear a yukata to it.'],
        twists: [
          'The festival starts at 5 pm and the parade is on Sunday only.',
          'If it rains, the festival is cancelled (雨天中止, うてんちゅうし).',
          'The volunteer asks if the learner would like to join the dancing.',
          'They mention you can rent a yukata at the clothing store in the arcade.',
        ],
        vocab: ['屋台'],
      } },
  ];

  const GREETINGS = [
    { ja: 'こんにちは。', kana: 'こんにちは。', en: 'Hello.' },
    { ja: 'たこ焼き、おいしいですよ。', kana: 'たこやき、おいしいですよ。', en: 'The takoyaki here is good, you know.' },
    { ja: '旅行ですか？', kana: 'りょこうですか？', en: 'Are you travelling?' },
    { ja: 'お祭り、来てくださいね。', kana: 'おまつり、きてくださいね。', en: 'Come to the festival, OK?' },
    { ja: '今日は暑いですね。', kana: 'きょうはあついですね。', en: 'It’s hot today, isn’t it?' },
    { ja: 'あ、すみません。', kana: 'あ、すみません。', en: 'Oh, excuse me.' },
    { ja: 'いってらっしゃい。', kana: 'いってらっしゃい。', en: 'Have a good day! (said to someone heading out)' },
  ];

  const TREES = [
    [22, 24], [26, 24], [28, 26], [39, 24], [44, 24], [46, 27], [45, 30], [23, 30], [23, 32], [44, 32], [38, 32], [30, 32],
    [19, 24], [14, 26],
  ];
  const PROPS = [
    { type: 'bussign', x: 16, y: 8 },
    { type: 'postbox', x: 8, y: 8, solid: true, act: 'postbox' },
    { type: 'arch', x: 22, y: 12, w: 4 },
    { type: 'gacha', x: 8, y: 20, solid: true, act: 'gacha' },
    { type: 'gacha', x: 9, y: 20, solid: true, act: 'gacha' },
    { type: 'bench', x: 16, y: 20, solid: true },
    { type: 'bikes', x: 30, y: 20 },
    { type: 'bikes', x: 31, y: 20 },
    { type: 'vending', x: 11, y: 24, solid: true, act: 'vending' },
    { type: 'vending', x: 12, y: 24, solid: true, act: 'vending' },
    { type: 'bench', x: 16, y: 25, solid: true },
    { type: 'seisanki', x: 10, y: 26, solid: true, act: 'parking' },
    { type: 'saisen', x: 33, y: 28, w: 2, solid: true, act: 'pray' },
    { type: 'chozuya', x: 36, y: 30, w: 2, solid: true, act: 'chozu' },
    { type: 'ema', x: 26, y: 29, w: 2, solid: true, act: 'ema' },
    { type: 'omikuji', x: 29, y: 30, solid: true, act: 'omikuji' },
    { type: 'komainu', x: 32, y: 31, solid: true },
    { type: 'komainu', x: 35, y: 31, solid: true, flip: true },
    { type: 'stonelantern', x: 32, y: 29, solid: true },
    { type: 'stonelantern', x: 35, y: 29, solid: true },
    { type: 'torii', x: 33, y: 33, w: 2 },
    { type: 'shinboku', x: 24, y: 26, solid: true },
  ];
  const POLES = [[4, 11], [12, 11], [19, 11], [28, 11], [36, 11], [44, 11], [2, 23], [9, 23], [17, 23]];

  const TASKS = [
    { id: 'a-okonomiyaki', place: 'okonomiyaki', scenario: 'okonomiyaki', text: 'Eat okonomiyaki at お好み焼き まる' },
    { id: 'a-takoyaki', place: 'takoyaki', scenario: 'street-food', text: 'Buy takoyaki at the stand in the arcade' },
    { id: 'a-taiyaki', place: 'taiyaki', scenario: 'street-food', text: 'Try a taiyaki, the arcade’s 名物' },
    { id: 'a-hyakuen', place: 'hyakuen', scenario: 'conbini', text: 'Buy something at the 100円ショップ' },
    { id: 'a-clothes', place: 'clothes', scenario: 'clothes', text: 'Try something on at 洋服のハナ' },
    { id: 'a-post', place: 'post', scenario: 'post-office', text: 'Send a postcard home from the post office' },
    { id: 'a-karaoke', place: 'karaoke', scenario: 'karaoke', text: 'Book a room at the karaoke' },
    { id: 'a-ryokan', place: 'ryokan', scenario: 'ryokan', text: 'Check in at 旅館 みどり' },
    { id: 'a-shrine', place: 'shrine', scenario: 'shrine', text: 'Get a charm (お守り) at 旭神社' },
    { id: 'a-pray', place: 'shrine', special: 'pray', text: 'Purify your hands and pray at 旭神社' },
    { id: 'a-charge', place: 'asahiStation', scenario: 'ic-card', text: 'Ask for help at あさひ駅' },
  ];

  return {
    id: 'asahi', NAME: 'あさひ町', NAME_EN: 'Asahi-chō', W, H, buildGround, BUILDINGS, SIGNS, EXTRA_KANJI, PLACES, MAP_DESCRIPTION, ENCOUNTERS, GREETINGS, TREES, PROPS, POLES, TASKS,
    START: { x: 23.5, y: 8.5 },
    WIRES: [[0, 5], [6, 8]],
    CARS: [
      { x: 60, y: 9, dir: 1, color: '#e9c46a', speed: 48 },
      { x: 420, y: 10, dir: -1, color: '#f4f4f0', speed: 44 },
      { x: 200, y: 21, dir: 1, color: '#264653', speed: 40 },
      { x: 600, y: 22, dir: -1, color: '#2c3e50', speed: 46, taxi: true },
    ],
    WALKERS: [[10, 8], [30, 8], [10, 19], [30, 19], [42, 19], [1, 15], [13, 23], [28, 30], [40, 34], [15, 34]],
    TRAIN_TO: [{ area: 'sakura', ja: 'さくら町', kana: 'さくらちょう', fare: 180 }],
    INTRO: [
      'あさひ町 is an older neighbourhood one stop from さくら町.',
      'Walk through the arch into the covered shopping arcade (商店街): street food, a 100-yen shop and clothes.',
      'Visit 旭神社: purify your hands at the 手水舎, then pray at the hall the proper way.',
      'Take the train back to さくら町 from あさひ駅 whenever you like.',
    ],
  };
})();
