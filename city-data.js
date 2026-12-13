// さくら町: the map, places, signs and people of the city game. Tiles are 16 px; coordinates are in tiles.
// Each neighbourhood is one entry in CITY_AREAS; the train links them.
window.CITY_AREAS = window.CITY_AREAS || {};
window.CITY_AREAS.sakura = (() => {
  const W = 48;
  const H = 32;

  // ---- ground ----
  // S sidewalk, P station plaza, R road, X crosswalk (h: bars run east-west, v: north-south), L parking,
  // G grass, K temple gravel (Kp: stone path), T railway, H hedge, w water, D bridge (Dr: road on it),
  // F temple wall, g temple gate, A covered shopping arcade.
  function buildGround() {
    const g = Array.from({ length: H }, () => Array(W).fill('S'));
    const fill = (x0, y0, x1, y1, c) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c;
    };
    fill(0, 0, W - 1, 1, 'T');
    fill(0, 2, W - 1, 2, 'H');
    fill(14, 8, 33, 8, 'P');
    fill(0, 9, W - 1, 10, 'R');
    fill(0, 19, W - 1, 20, 'R');
    fill(23, 9, 24, H - 1, 'R');
    fill(20, 9, 21, 10, 'Xh');
    fill(26, 9, 27, 10, 'Xh');
    fill(20, 19, 21, 20, 'Xh');
    fill(26, 19, 27, 20, 'Xh');
    fill(23, 14, 24, 14, 'Xv');
    fill(23, 24, 24, 24, 'Xv');
    fill(26, 12, 29, 13, 'L');
    fill(10, 21, 20, 27, 'G');
    fill(26, 21, 28, 24, 'G');
    fill(30, 21, 46, 26, 'K');
    fill(29, 21, 29, 27, 'F');
    fill(47, 21, 47, 27, 'F');
    fill(30, 27, 46, 27, 'F');
    fill(37, 21, 38, 26, 'Kp');
    fill(37, 27, 38, 27, 'g');
    fill(0, 29, W - 1, H - 1, 'w');
    fill(22, 29, 25, H - 1, 'D');
    fill(23, 29, 24, H - 1, 'Dr');
    return g;
  }

  // ---- buildings ----
  // Fronts face south; the door is on the bottom row and you enter from the tile below it.
  const BUILDINGS = [
    { id: 'house1', x: 0, y: 3, w: 2, h: 5, style: 'house' },
    { id: 'hotel', x: 2, y: 2, w: 8, h: 6, style: 'hotel', door: [6], place: 'hotel', sign: 'hotel' },
    { id: 'conbini', x: 11, y: 3, w: 6, h: 5, style: 'conbini', door: [13, 14], place: 'conbini', sign: 'conbini' },
    { id: 'station', x: 17, y: 2, w: 14, h: 6, style: 'station', door: [23, 24], place: 'station', sign: 'station' },
    { id: 'cafe', x: 32, y: 3, w: 5, h: 5, style: 'cafe', door: [34], place: 'cafe', sign: 'cafe' },
    { id: 'pharmacy', x: 38, y: 2, w: 6, h: 6, style: 'pharmacy', door: [40], place: 'pharmacy', sign: 'pharmacy' },
    { id: 'apt1', x: 44, y: 2, w: 4, h: 6, style: 'apartment', sign: 'apartment' },

    { id: 'ramen', x: 0, y: 12, w: 6, h: 6, style: 'ramen', door: [3], place: 'ramen', sign: 'ramen' },
    { id: 'izakaya', x: 7, y: 12, w: 7, h: 6, style: 'izakaya', door: [10], place: 'izakaya', sign: 'izakaya' },
    { id: 'sushi', x: 15, y: 12, w: 6, h: 6, style: 'sushi', door: [17], place: 'sushi', sign: 'sushi' },
    { id: 'koban', x: 26, y: 14, w: 4, h: 4, style: 'koban', door: [27], place: 'koban', sign: 'koban' },
    { id: 'souvenir', x: 31, y: 12, w: 6, h: 6, style: 'souvenir', door: [33], place: 'souvenir', sign: 'souvenir' },
    { id: 'shutter', x: 37, y: 12, w: 5, h: 6, style: 'shutter', sign: 'closed' },
    { id: 'apt2', x: 42, y: 12, w: 6, h: 6, style: 'apartment2' },

    { id: 'onsen', x: 0, y: 21, w: 9, h: 7, style: 'onsen', door: [4], place: 'onsen', sign: 'onsen' },
    { id: 'booth', x: 26, y: 25, w: 3, h: 3, style: 'booth', door: [27], place: 'temple', sign: 'booth' },
    { id: 'hall', x: 34, y: 21, w: 8, h: 4, style: 'hall', sign: 'hall' },
  ];

  // ---- signs (tap to read) ----
  // rect is optional: by default the board sits across the top of the building's front.
  const SIGNS = {
    hotel: { ja: 'ホテルさくら', kana: 'ほてる さくら', romaji: 'hoteru sakura', en: 'Hotel Sakura', note: 'ホテル is the katakana loanword for “hotel”. さくら (桜) means cherry blossom.', bg: '#1f3a5f', fg: '#ffffff' },
    conbini: { ja: 'さくらマート', kana: 'さくら まーと', romaji: 'sakura māto', en: 'Sakura Mart, a convenience store', note: 'Convenience stores are コンビニ (konbini). They sell food, drinks, tickets and have ATMs, open 24 hours.', bg: '#ffffff', fg: '#1b5fa8' },
    station: { ja: 'さくら駅', kana: 'さくらえき', romaji: 'sakura eki', en: 'Sakura Station', note: '駅 (えき) means station, on its own and in words like 駅前 (えきまえ, in front of the station).', bg: '#2d6a4f', fg: '#ffffff' },
    cafe: { ja: '喫茶 ひだまり', kana: 'きっさ ひだまり', romaji: 'kissa hidamari', en: 'Hidamari coffee shop', note: '喫茶 (きっさ) is a traditional coffee shop, short for 喫茶店. ひだまり means a sunny spot.', bg: '#3b2a20', fg: '#f3e2c4' },
    pharmacy: { ja: '薬局', kana: 'やっきょく', romaji: 'yakkyoku', en: 'Pharmacy', note: '薬 (くすり, medicine) is read やく here (on reading), and やく + きょく squeezes into やっきょく.', bg: '#1f8a4c', fg: '#ffffff' },
    apartment: { ja: 'さくら荘', kana: 'さくらそう', romaji: 'sakura-sō', en: 'Sakura apartments', note: '荘 (そう) appears in the names of older apartment buildings and guesthouses.', bg: '#efe6d2', fg: '#4a3b2a' },
    ramen: { ja: 'ラーメン一番', kana: 'らーめん いちばん', romaji: 'rāmen ichiban', en: 'Ramen Ichiban (“number one ramen”)', note: '一番 (いちばん) means number one, the best.', bg: '#b3261e', fg: '#fff4d6' },
    open: { ja: '営業中', kana: 'えいぎょうちゅう', romaji: 'eigyō-chū', en: 'Open for business', note: 'Hung on shop doors. When you see 準備中 instead, the shop is closed for now.', bg: '#f5ecd7', fg: '#b3261e', vertical: true, rect: { x: 4.25, y: 16.2, w: 0.55, h: 1.35 } },
    izakaya: { ja: '居酒屋たぬき', kana: 'いざかや たぬき', romaji: 'izakaya tanuki', en: 'Tanuki izakaya (Japanese pub)', note: '居 (stay) + 酒 (sake) + 屋 (shop): a place you stay and drink. The tanuki (raccoon dog) is a classic pub mascot.', bg: '#2a1c14', fg: '#f6d28b' },
    yakitori: { ja: '焼き鳥', kana: 'やきとり', romaji: 'yakitori', en: 'Grilled chicken skewers', note: 'Red lanterns (赤ちょうちん) with 焼き鳥 on them mark a casual drinking spot.', bg: '#c8321f', fg: '#1a1a1a', vertical: true, rect: { x: 9.05, y: 16.4, w: 0.62, h: 1.35 } },
    sushi: { ja: '寿司 海', kana: 'すし うみ', romaji: 'sushi umi', en: 'Sushi Umi (“the sea”)', note: '寿司 is ateji: the kanji were picked for their sounds and lucky meaning (寿 = long life), not their usual meanings.', bg: '#1d2f4f', fg: '#ffffff' },
    koban: { ja: '交番', kana: 'こうばん', romaji: 'kōban', en: 'Police box', note: 'A small neighbourhood police station. Officers give directions and look after lost property.', bg: '#ffffff', fg: '#1d3f8f' },
    souvenir: { ja: 'お土産 さくら屋', kana: 'おみやげ さくらや', romaji: 'omiyage sakuraya', en: 'Sakura-ya souvenirs', note: 'お土産 (おみやげ) is a whole-word reading (熟字訓): you cannot read 土 and 産 one by one. 屋 (や) means shop.', bg: '#a52a2a', fg: '#fff6e0' },
    closed: { ja: '準備中', kana: 'じゅんびちゅう', romaji: 'junbi-chū', en: 'Closed for preparation (not open yet)', note: 'You will see this on restaurant doors between lunch and dinner. The opposite is 営業中.', bg: '#ffffff', fg: '#333333' },
    onsen: { ja: '♨ さくら温泉', kana: 'さくら おんせん', romaji: 'sakura onsen', en: 'Sakura hot-spring bath', note: '温泉 (おんせん) means hot spring. ♨ is the map symbol for baths and hot springs.', bg: '#3c2f25', fg: '#ffe9c2', rect: { x: 0.5, y: 25.1, w: 3.4, h: 0.72 } },
    yu: { ja: 'ゆ', kana: 'ゆ', romaji: 'yu', en: 'Hot water: the bath is here', note: '湯 (ゆ, hot water) is written in hiragana on bath curtains. Inside, a blue 男 curtain is for men and a red 女 curtain is for women.', bg: '#24508f', fg: '#ffffff', rect: { x: 4.08, y: 26.95, w: 0.84, h: 0.62 } },
    park: { ja: 'さくら公園', kana: 'さくらこうえん', romaji: 'sakura kōen', en: 'Sakura Park', note: '公園 (こうえん) means park: 公 (public) + 園 (garden).', bg: '#5a3d22', fg: '#ffffff', post: true, rect: { x: 14.1, y: 26.9, w: 2.8, h: 0.7 } },
    gate: { ja: '桜山寺', kana: 'おうざんじ', romaji: 'ōzan-ji', en: 'Ōzan-ji temple', note: '寺 is てら on its own (kun), but じ at the end of temple names (on). 山 さん softens to ざん here (rendaku), and 桜 uses its on reading おう.', bg: '#3a2416', fg: '#f3d9a4', rect: { x: 36.6, y: 26.05, w: 2.8, h: 0.7 } },
    booth: { ja: '受付', kana: 'うけつけ', romaji: 'uketsuke', en: 'Reception: buy temple tickets here', note: 'You will see 受付 at hotels, hospitals, museums and temples: wherever you check in or pay.', bg: '#f3ead6', fg: '#3a2416' },
    hall: { ja: '本堂', kana: 'ほんどう', romaji: 'hondō', en: 'Main hall', note: 'The main worship hall of a temple. Bow, drop a coin in the box, put your hands together quietly.', bg: '#3a2416', fg: '#f3d9a4' },
    taxi: { ja: 'タクシー乗り場', kana: 'たくしー のりば', romaji: 'takushī noriba', en: 'Taxi stand', note: '乗り場 (のりば) is a boarding place: 乗る (ride) + 場 (place). You will also see バス乗り場.', bg: '#ffffff', fg: '#1b4f8a', post: true, rect: { x: 30.25, y: 7.15, w: 2.5, h: 0.6 } },
    bus: { ja: 'バス停', kana: 'ばすてい', romaji: 'basu-tei', en: 'Bus stop', note: '停 (てい) means stop, as in バス停 and 停留所 (ていりゅうじょ, stopping place).', bg: '#ffffff', fg: '#b3261e', post: true, rect: { x: 15.7, y: 7.15, w: 1.6, h: 0.6 } },
    bikes: { ja: '駐輪場', kana: 'ちゅうりんじょう', romaji: 'chūrin-jō', en: 'Bicycle parking', note: '駐 (park) + 輪 (wheel) + 場 (place). Bikes parked outside these areas can be taken away.', bg: '#2b2b2b', fg: '#ffd84d', rect: { x: 32.6, y: 8.15, w: 1.9, h: 0.55 } },
    omikuji: { ja: 'おみくじ', kana: 'おみくじ', romaji: 'omikuji', en: 'Fortune slips (¥100)', note: 'Pay ¥100 and draw a fortune. If it is bad, tie it to the rack and leave the bad luck behind.', bg: '#b3261e', fg: '#ffffff', vertical: true, rect: { x: 43.2, y: 23.7, w: 0.6, h: 1.6 } },
  };

  // Extra kanji for sign breakdowns that are not in the decks.
  const EXTRA_KANJI = {
    '薬': ['ヤク', 'くすり', 'medicine', '艹 plant + 楽 enjoy'],
    '局': ['キョク', '', 'bureau, office', ''],
    '交': ['コウ', 'まじ(わる)', 'mix, exchange', ''],
    '土': ['ド ト', 'つち', 'earth, soil', ''],
    '産': ['サン', 'う(む)', 'produce, give birth', ''],
    '泉': ['セン', 'いずみ', 'spring (water)', '白 white + 水 water'],
    '公': ['コウ', 'おおやけ', 'public', ''],
    '園': ['エン', 'その', 'garden, park', '囗 enclosure'],
    '桜': ['オウ', 'さくら', 'cherry tree', '木 tree'],
    '寺': ['ジ', 'てら', 'temple', ''],
    '受': ['ジュ', 'う(ける)', 'receive', ''],
    '付': ['フ', 'つ(ける)', 'attach', '亻 person + 寸'],
    '乗': ['ジョウ', 'の(る)', 'ride, board', ''],
    '場': ['ジョウ', 'ば', 'place', '土 earth'],
    '停': ['テイ', '', 'stop, halt', '亻 person + 亭'],
    '輪': ['リン', 'わ', 'wheel, ring', '車 vehicle'],
    '荘': ['ソウ', '', 'villa, inn', '艹 plant'],
    '駐': ['チュウ', '', 'stay, park (a vehicle)', '馬 horse'],
    '営': ['エイ', 'いとな(む)', 'run (a business)', ''],
    '業': ['ギョウ', 'わざ', 'business, work', ''],
    '準': ['ジュン', '', 'standard, prepare', '氵 water'],
    '備': ['ビ', 'そな(える)', 'prepare, equip', '亻 person'],
    '番': ['バン', '', 'number, turn, guard', ''],
    '堂': ['ドウ', '', 'hall', '土 earth'],
    '喫': ['キツ', '', 'consume (drink, smoke)', '口 mouth'],
    '海': ['カイ', 'うみ', 'sea', '氵 water + 毎'],
    '居': ['キョ', 'い(る)', 'be, stay', '尸 + 古'],
    '温': ['オン', 'あたた(かい)', 'warm', '氵 water'],
  };

  // ---- places you can enter ----
  const PLACES = {
    hotel: { short: 'Hotel', name: 'ホテルさくら', en: 'Hotel Sakura', stamp: '宿', interior: 'hotel', staff: 'clerk',
      options: [{ scenario: 'hotel-checkin', label: 'Check in' }, { scenario: 'hotel-requests', label: 'Ask the front desk for something' }] },
    conbini: { short: 'Konbini', name: 'さくらマート', en: 'Sakura Mart', stamp: '便', interior: 'conbini', staff: 'clerk',
      options: [{ scenario: 'conbini', label: 'Pay at the register' }, { special: 'atm', label: 'Use the ATM (get cash)' }] },
    station: { short: 'Station', name: 'さくら駅', en: 'Sakura Station', stamp: '駅', interior: 'station', staff: 'station staff',
      options: [{ scenario: 'station-ticket', label: 'Ticket office: buy a ticket' }, { scenario: 'ic-card', label: 'Help desk by the ticket gates' }, { scenario: 'tourist-info', label: 'Tourist information desk' }] },
    cafe: { short: 'Café', name: '喫茶 ひだまり', en: 'Hidamari coffee shop', stamp: '珈', interior: 'cafe', staff: 'barista',
      options: [{ scenario: 'cafe' }] },
    pharmacy: { short: 'Pharmacy', name: '薬局', en: 'Pharmacy', stamp: '薬', interior: 'pharmacy', staff: 'pharmacist',
      options: [{ scenario: 'pharmacy' }] },
    ramen: { short: 'Ramen', name: 'ラーメン一番', en: 'Ramen Ichiban', stamp: '麺', interior: 'ramen', staff: 'staff',
      options: [{ scenario: 'ramen' }] },
    izakaya: { short: 'Izakaya', name: '居酒屋たぬき', en: 'Tanuki izakaya', stamp: '酒', interior: 'izakaya', staff: 'server',
      options: [{ scenario: 'izakaya', label: 'Spend the evening here' }, { scenario: 'allergy', label: 'Ask about allergies and diet first' }] },
    sushi: { short: 'Sushi', name: '寿司 海', en: 'Sushi Umi', stamp: '寿', interior: 'sushi', staff: 'chef',
      options: [{ scenario: 'sushi', label: 'Sit at the counter' }, { scenario: 'bill', label: 'Pay the bill' }] },
    koban: { short: 'Kōban', name: '交番', en: 'Police box', stamp: '交', interior: 'koban', staff: 'officer',
      options: [{ scenario: 'directions', label: 'Ask the officer the way',
        override: { role: 'police officer at the small police box (交番) on the corner of the main street', setting: 'Inside the kōban (交番) in さくら町. The learner walks in to ask the police officer how to get somewhere in the neighbourhood. The officer is polite and helpful, points out landmarks, and may show them on a map.', goal: 'Ask the officer how to get to a place, check you understood the directions, and thank them.' } }] },
    souvenir: { short: 'Souvenirs', name: 'お土産 さくら屋', en: 'Sakura-ya souvenirs', stamp: '土', interior: 'souvenir', staff: 'shop assistant',
      options: [{ scenario: 'souvenir' }] },
    onsen: { short: 'Onsen', name: 'さくら温泉', en: 'Sakura hot-spring bath', stamp: '湯', interior: 'onsen', staff: 'reception',
      options: [{ scenario: 'onsen' }] },
    temple: { short: 'Temple', name: '桜山寺 受付', en: 'Ōzan-ji temple reception', stamp: '寺', interior: 'booth', staff: 'ticket staff',
      options: [{ scenario: 'temple-ticket', override: { role: 'ticket counter staff at the temple 桜山寺 (おうざんじ)', setting: 'The reception booth (受付) at the gate of 桜山寺, a small temple in さくら町. Visitors pay an entry fee (拝観料) here; staff hand over the ticket and a pamphlet, may explain the opening hours, rules (no photos inside the main hall, take off shoes), and point out おみくじ fortunes.' } }] },
    taxi: { short: 'Taxi', name: 'タクシー乗り場', en: 'Taxi stand', stamp: '車', interior: 'taxi', staff: 'driver',
      options: [{ scenario: 'taxi' }] },
  };

  // Where each place is, so you can find it and so the AI can give real directions.
  const MAP_DESCRIPTION = `Map of さくら町 (Sakura-chō), a small neighbourhood. さくら駅 (Sakura Station) is at the north end; the railway runs along the top. The main street (大通り) runs east to west just south of the station. On the north side of the main street: ホテルさくら (Hotel Sakura) and the convenience store さくらマート to the west of the station, and 喫茶ひだまり (a coffee shop) and the pharmacy (薬局) to the east. There is a taxi stand and a bus stop in front of the station. A road runs south from the station across the main street, to the bridge over the river. Between the main street and the second street, on the west side: ラーメン一番 (ramen), 居酒屋たぬき (izakaya) and 寿司 海 (sushi); on the east side: the 交番 (police box) on the corner and the souvenir shop お土産さくら屋. South of the second street, on the west side: さくら温泉 (hot-spring bath) and さくら公園 (park); on the east side: the temple 桜山寺 with its reception booth (受付). A river runs along the south edge. Trains from さくら駅 go to あさひ町 (Asahi-chō), one stop away (about 3 minutes, ¥180): an older neighbourhood with a covered shopping arcade, street food and a Shinto shrine.`;

  // ---- people ----
  // Encounters are short AI conversations with someone on the street. Each can happen once a day.
  const ENCOUNTERS = [
    { id: 'tout', x: 12, y: 18, dir: 'down', look: { top: '#1c1c1c', bottom: '#2b2b2b', hair: '#2a1d14', apron: '#7a1e14' },
      scenario: {
        id: 'street-tout', title: 'Izakaya tout', staffName: 'staff member',
        role: 'young staff member handing out flyers outside an izakaya on the shopping street, trying to bring in customers',
        setting: 'Early evening on the street in front of the izakaya 居酒屋たぬき in さくら町. A staff member with flyers approaches the learner, invites them in, mentions a deal (for example 飲み放題 or a discount coupon) and asks how many people they are.',
        goal: 'Find out what the deal is and how much it costs, then politely say yes or no.',
        setups: ['You already had dinner, so you want to say no politely.', 'You are hungry and looking for somewhere to eat with one friend.', 'You only want a quick drink, not a full course.'],
        twists: [
          'The deal is only for groups of three or more.',
          'There is a seating charge (お通し代) that the staff only mentions when asked.',
          'The staff tries once more after the first polite refusal.',
          'The coupon is only valid until 7 pm and it is almost 7 pm.',
        ],
        vocab: ['飲み放題', 'お通し', '焼き鳥', '生ビール'],
      } },
    { id: 'dropped', x: 36, y: 11, dir: 'left', look: { top: '#3d5a80', bottom: '#2b2d42', hair: '#1a1a1a' },
      scenario: {
        id: 'street-dropped', title: 'You dropped something', staffName: 'passer-by',
        role: 'polite local office worker who saw the learner drop something on the street',
        setting: 'On the busy main street of さくら町. A passer-by hurries after the learner holding something they dropped, says 落としましたよ, and checks it is theirs.',
        goal: 'Check whether it is yours, thank them properly, and answer if they ask anything.',
        setups: ['You dropped your IC train card.', 'You dropped one of your gloves.', 'You dropped your hotel key card.'],
        twists: [
          'The item is not actually yours; say so politely.',
          'The passer-by asks where you are going and offers directions.',
          'The passer-by asks if you are on holiday and where you are from.',
        ],
        vocab: [],
      } },
    { id: 'elder', x: 13, y: 24, dir: 'right', elder: true, look: { top: '#8a6f5a', bottom: '#4b4b4b', hair: '#d9d9d9' },
      scenario: {
        id: 'street-chat', title: 'Small talk in the park', staffName: 'local',
        role: 'cheerful elderly local resting on a bench in the park, happy to chat with a visitor',
        setting: 'さくら公園, a small neighbourhood park in さくら町. An elderly local starts a friendly chat: where the learner is from, how long they are staying, whether they like Japanese food, and recommends something nearby.',
        goal: 'Have a friendly chat: say where you are from and how long you are staying, and ask for a recommendation.',
        setups: ['You are from Australia and staying for one week.', 'This is your very first day in Japan.', 'You are travelling with your family for two weeks.'],
        twists: [
          'The elderly person speaks a little fast and uses some casual Japanese, so the learner may need to ask them to say it again slowly (もう一度ゆっくりお願いします).',
          'They mention a local festival or event this weekend and ask if the learner will go.',
          'They offer the learner a sweet (飴); the learner can accept or decline politely.',
          'They ask about the learner’s job or family.',
        ],
        vocab: [],
      } },
    { id: 'photo', x: 40, y: 28, dir: 'left', look: { top: '#e07a5f', bottom: '#3d405b', hair: '#3b2a1a' },
      scenario: {
        id: 'street-photo', title: 'Take our photo?', staffName: 'tourist',
        role: 'Japanese tourist visiting the temple with a friend',
        setting: 'In front of the gate of the temple 桜山寺 in さくら町. A tourist asks the learner to take a photo of them (写真を撮っていただけませんか), explains which button to press, and may offer to take one of the learner too.',
        goal: 'Agree to help, check how to take the photo, take it, and reply if they offer to take yours.',
        setups: ['You are alone and would like a photo of yourself too.', 'You are in a hurry to catch a train.', 'You are with a friend.'],
        twists: [
          'Their phone screen is in Japanese, so they explain which button to press (ここを押してください).',
          'They ask for one more because someone blinked or the gate was cut off.',
          'They want a vertical (縦) photo instead of a horizontal (横) one.',
        ],
        vocab: [],
      } },
  ];

  // Short lines from people walking past. Times of day pick the greeting.
  const GREETINGS = [
    { ja: 'いい天気ですね。', kana: 'いいてんきですね。', en: 'Nice weather, isn’t it?' },
    { ja: '観光ですか？', kana: 'かんこうですか？', en: 'Are you sightseeing?' },
    { ja: 'すみません、急いでいるので…', kana: 'すみません、いそいでいるので…', en: 'Sorry, I’m in a hurry…' },
    { ja: '気をつけてくださいね。', kana: 'きをつけてくださいね。', en: 'Take care.' },
    { ja: 'どちらから来ましたか？', kana: 'どちらからきましたか？', en: 'Where are you from?' },
    { ja: '日本語、上手ですね！', kana: 'にほんご、じょうずですね！', en: 'Your Japanese is good!' },
    { ja: 'あ、どうも。', kana: 'あ、どうも。', en: 'Oh, hi. (casual thanks / hello)' },
  ];

  // ---- props ----
  const TREES = [
    [10, 21], [12, 21], [15, 21], [18, 21], [20, 21], [10, 23], [10, 26], [20, 24], [20, 26], [17, 25],
    [26, 21], [28, 22], [26, 23], [31, 22], [45, 22], [31, 25], [45, 25],
    [1, 2],
  ];
  const PROPS = [
    { type: 'vending', x: 10, y: 7, solid: true, act: 'vending' },
    { type: 'vending', x: 19, y: 23, solid: true, act: 'vending' },
    { type: 'bench', x: 14, y: 24, solid: true },
    { type: 'bench', x: 16, y: 24, solid: true },
    { type: 'stonelantern', x: 33, y: 25, solid: true },
    { type: 'stonelantern', x: 42, y: 25, solid: true },
    { type: 'omikuji', x: 43, y: 25, solid: true, act: 'omikuji' },
    { type: 'taxisign', x: 31, y: 8, act: 'taxi' },
    { type: 'bussign', x: 16, y: 8 },
    { type: 'postbox', x: 21, y: 11, solid: true, act: 'postbox' },
    { type: 'bikes', x: 33, y: 8 },
    { type: 'bikes', x: 34, y: 8 },
    { type: 'chimney', x: 7, y: 21 },
  ];
  const POLES = [[4, 11], [12, 11], [19, 11], [30, 11], [38, 11], [45, 11], [1, 18], [14, 18], [30, 18], [46, 18]];

  // ---- daily tasks ----
  const TASKS = [
    { id: 'checkin', place: 'hotel', scenario: 'hotel-checkin', text: 'Check in at ホテルさくら' },
    { id: 'ramen', place: 'ramen', scenario: 'ramen', text: 'Have ramen at ラーメン一番' },
    { id: 'izakaya', place: 'izakaya', scenario: 'izakaya', text: 'Have dinner and a drink at the izakaya' },
    { id: 'sushi', place: 'sushi', scenario: 'sushi', text: 'Eat at the sushi counter' },
    { id: 'cafe', place: 'cafe', scenario: 'cafe', text: 'Order a coffee at 喫茶ひだまり' },
    { id: 'conbini', place: 'conbini', scenario: 'conbini', text: 'Buy snacks at the convenience store' },
    { id: 'pharmacy', place: 'pharmacy', scenario: 'pharmacy', text: 'Get some medicine at the pharmacy' },
    { id: 'ticket', place: 'station', scenario: 'station-ticket', text: 'Buy a train ticket at the station' },
    { id: 'info', place: 'station', scenario: 'tourist-info', text: 'Ask for sightseeing tips at tourist information' },
    { id: 'souvenir', place: 'souvenir', scenario: 'souvenir', text: 'Buy a souvenir to take home' },
    { id: 'temple', place: 'temple', scenario: 'temple-ticket', text: 'Buy a ticket and visit the temple 桜山寺' },
    { id: 'onsen', place: 'onsen', scenario: 'onsen', text: 'Take a bath at さくら温泉' },
    { id: 'koban', place: 'koban', scenario: 'directions', text: 'Ask at the 交番 how to get somewhere' },
    { id: 'taxi', place: 'taxi', scenario: 'taxi', text: 'Take a taxi from the station' },
  ];

  return {
    id: 'sakura', NAME: 'さくら町', NAME_EN: 'Sakura-chō', W, H, buildGround, BUILDINGS, SIGNS, EXTRA_KANJI, PLACES, MAP_DESCRIPTION, ENCOUNTERS, GREETINGS, TREES, PROPS, POLES, TASKS,
    START: { x: 23.5, y: 8.5 },
    GATE: { x: 36, y: 27 },
    WIRES: [[0, 4], [6, 9]],
    CARS: [
      { x: 40, y: 9, dir: 1, color: '#c0392b', speed: 50 },
      { x: 500, y: 10, dir: -1, color: '#f4f4f0', speed: 45 },
      { x: 300, y: 19, dir: 1, color: '#2c3e50', speed: 40, taxi: true },
      { x: 650, y: 20, dir: -1, color: '#7fb069', speed: 42 },
    ],
    WALKERS: [[8, 8], [28, 8], [40, 11], [5, 18], [35, 18], [16, 28], [44, 28], [18, 11]],
    TRAIN_TO: [{ area: 'asahi', ja: 'あさひ町', kana: 'あさひちょう', fare: 180 }],
  };
})();
window.CITY = window.CITY_AREAS.sakura;
