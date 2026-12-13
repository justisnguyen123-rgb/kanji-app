// Inside the buildings of あさひ町. Same tile legend as city-interiors.js, plus:
// I teppan table (hot plate), h clothes rack, Z fitting room, N number-ticket machine, u karaoke sofa,
// V karaoke screen, Y room phone, J drink bar, , genkan (entrance floor where you take your shoes off).
(() => {
  const RI = window.CITY_INTERIORS;
  const sign = (ja, kana, romaji, en, note, rect, bg = '#3a2a20', fg = '#ffffff', extra = {}) => ({ ja, kana, romaji, en, note, rect, bg, fg, ...extra });
  const LOOK = {
    okoHost: { top: '#2a1c14', bottom: '#1c1c1c', hair: '#141414', apron: '#7a3a1a' },
    okoServer: { top: '#2a1c14', bottom: '#1c1c1c', hair: '#3a2a1a', apron: '#7a3a1a', cap: '#7a3a1a' },
    okoCashier: { top: '#2a1c14', bottom: '#1c1c1c', hair: '#2a1d14', skirt: true },
    hyakuen: { top: '#f28c28', bottom: '#2b2b2b', hair: '#141414' },
    hanaShop: { top: '#f6eef2', bottom: '#2b2b3b', hair: '#5a3a1a', skirt: true },
    hanaCashier: { top: '#b5446e', bottom: '#2b2b2b', hair: '#141414' },
    post: { top: '#e9e4d8', bottom: '#2b3f66', hair: '#141414', tie: true },
    karaoke: { top: '#5b2a86', bottom: '#1c1c1c', hair: '#a8452f' },
    okami: { top: '#5a3a5a', bottom: '#5a3a5a', hair: '#141414', skirt: true },
    station: { top: '#2d4f6a', bottom: '#1f2d4a', hair: '#141414', cap: '#2d4f6a' },
  };

  Object.assign(RI.SHELVES, {
    kitchen100: { title: 'キッチン用品', en: 'Kitchen goods', items: [
      { ja: '箸', kana: 'はし', en: 'Chopsticks (5 pairs)', price: 110 },
      { ja: 'お弁当箱', kana: 'おべんとうばこ', en: 'Lunch box', price: 110 },
      { ja: '水筒', kana: 'すいとう', en: 'Water bottle', price: 330, note: 'Not everything is ¥100! Look for the price sticker: this one is 300円 + tax.' },
      { ja: 'ラップ', kana: 'らっぷ', en: 'Cling film', price: 110 },
    ] },
    travel100: { title: '旅行用品', en: 'Travel goods', items: [
      { ja: '折りたたみ傘', kana: 'おりたたみがさ', en: 'Folding umbrella', price: 550, note: '傘 (かさ) becomes がさ after 折りたたみ (rendaku).' },
      { ja: '変換プラグ', kana: 'へんかんぷらぐ', en: 'Plug adapter', price: 110 },
      { ja: '洗濯ネット', kana: 'せんたくねっと', en: 'Laundry net', price: 110 },
      { ja: 'エコバッグ', kana: 'えこばっぐ', en: 'Reusable shopping bag', price: 110 },
    ] },
    stationery: { title: '文房具', en: 'Stationery', items: [
      { ja: 'ボールペン', kana: 'ぼーるぺん', en: 'Ballpoint pens (3)', price: 110 },
      { ja: 'ノート', kana: 'のーと', en: 'Notebook', price: 110 },
      { ja: 'シール', kana: 'しーる', en: 'Stickers', price: 110 },
      { ja: 'ポチ袋', kana: 'ぽちぶくろ', en: 'Little gift envelopes', price: 110 },
    ] },
    snack100: { title: 'お菓子', en: 'Snacks', items: [
      { ja: 'せんべい', kana: 'せんべい', en: 'Rice crackers', price: 110 },
      { ja: '抹茶キャンディ', kana: 'まっちゃきゃんでぃ', en: 'Matcha candy', price: 110 },
      { ja: 'お茶', kana: 'おちゃ', en: 'Bottled tea', price: 110 },
    ] },
    tops: { title: 'トップス', en: 'Tops', items: [
      { ja: 'Tシャツ', kana: 'てぃーしゃつ', en: 'T-shirt', price: 1990 },
      { ja: 'シャツ', kana: 'しゃつ', en: 'Button-up shirt', price: 3990 },
      { ja: 'セーター', kana: 'せーたー', en: 'Jumper', price: 4990 },
      { ja: 'パーカー', kana: 'ぱーかー', en: 'Hoodie', price: 3990 },
    ] },
    bottoms: { title: 'ボトムス', en: 'Trousers and skirts', items: [
      { ja: 'ズボン', kana: 'ずぼん', en: 'Trousers', price: 3990 },
      { ja: 'ジーンズ', kana: 'じーんず', en: 'Jeans', price: 4990 },
      { ja: 'スカート', kana: 'すかーと', en: 'Skirt', price: 3490 },
    ] },
    wafuku: { title: '和の服', en: 'Japanese-style wear', items: [
      { ja: '浴衣', kana: 'ゆかた', en: 'Yukata (summer kimono)', price: 6990, note: '浴 (bathe) + 衣 (clothing): first worn after a bath. Perfect for festivals.' },
      { ja: '帯', kana: 'おび', en: 'Obi sash', price: 2490 },
      { ja: '甚平', kana: 'じんべい', en: 'Jinbei (summer top and shorts)', price: 3990 },
      { ja: '靴下', kana: 'くつした', en: 'Socks', price: 590 },
    ] },
    postal: { title: '郵便用品', en: 'Postcards and packing', items: [
      { ja: '絵はがき', kana: 'えはがき', en: 'Picture postcard', price: 150 },
      { ja: '封筒', kana: 'ふうとう', en: 'Envelope', price: 30 },
      { ja: 'ゆうパック箱（小）', kana: 'ゆうぱっくばこ（しょう）', en: 'Small parcel box', price: 100 },
      { ja: '記念切手', kana: 'きねんきって', en: 'Commemorative stamps', price: 840, note: '切手 (きって) is a postage stamp. 記念 (きねん) means commemorative.' },
    ] },
  });

  Object.assign(RI.ROOMS, {
    okonomiyaki: {
      floor: 'wood', wall: '#4a3222', kitchen: '#5a4636', counter: '#b07a45',
      map: [
        '############',
        '#kkkkkkkkkk#',
        '#CCCCCCCCCk#',
        '#s.s.s.s...#',
        '#..........#',
        '#sIs...sIs.#',
        '#..........#',
        '#sIs...sIs.#',
        '#.R........#',
        '#####D######',
      ],
      decor: [{ type: 'tags', x: 1, w: 6 }, { type: 'lanterns', x: 8, w: 3 }],
      staff: [
        { id: 'host', x: 6, y: 8, dir: 'up', look: LOOK.okoHost, label: 'host', home: [6, 8] },
        { id: 'server', x: 4, y: 1, dir: 'down', look: LOOK.okoServer, label: 'server', home: [4, 1] },
        { id: 'cashier', x: 1, y: 8, dir: 'right', look: LOOK.okoCashier, label: 'cashier', talk: [3, 8] },
      ],
      patrons: [[3, 5], [9, 7], [3, 3]],
      flow: 'restaurant',
      food: 'okonomiyaki',
      setting: 'Inside お好み焼き まる in the covered arcade of あさひ町: tables with a hot iron plate (鉄板, てっぱん) built into each one, a counter in front of the open kitchen, and the register by the door. The staff mix the batter at the table; customers can cook it themselves or ask the staff to do it.',
      visitGoal: 'Have okonomiyaki: get a table, order, eat and pay.',
      setups: ['You are two friends who have never made okonomiyaki.', 'You are alone and want to try the most popular one.', 'You are three people, and one of you is vegetarian.', 'You want to cook it yourself and try the Osaka style.'],
      steps: {
        seat: { staff: 'host', scenario: 'seating', role: 'host at the entrance of the okonomiyaki restaurant', desc: 'The learner has just walked into お好み焼き まる. The host greets them at the entrance.', goal: 'Tell the host how many of you there are, and if you want a teppan table or the counter.' },
        order: { staff: 'server', scenario: 'okonomiyaki', role: 'server at the okonomiyaki restaurant, who also helps cook at the table', desc: 'The learner sits down at a table with a built-in hot plate. The server turns the plate on, brings the menu and takes the order.', goal: 'Order okonomiyaki and a drink, and say if you want to cook it yourself or have the staff cook it.' },
        pay: { staff: 'cashier', scenario: 'bill', role: 'staff member at the register by the door', desc: 'The learner has finished eating and walked to the register by the door to pay.', goal: 'Pay the bill and thank the staff.', stamp: true,
          twists: ['This restaurant only takes cash (現金のみ).', 'The customer is asked if they want separate bills (別々).', 'They offer a stamp card (ポイントカード).'] },
      },
      signs: [
        sign('お会計', 'おかいけい', 'okaikei', 'Pay here (the register)', 'Say お会計お願いします to ask for the bill.', { x: 1.1, y: 9.2, w: 1.8, h: 0.55 }, '#f5ecd7', '#7a3a1a'),
        sign('鉄板 熱いです', 'てっぱん あついです', 'teppan atsui desu', 'Hot plate: it’s hot!', '鉄 (iron) + 板 (plate). 熱い (あつい) is hot to the touch; 暑い (also あつい) is hot weather.', { x: 6.6, y: 0.2, w: 4.2, h: 0.6 }, '#2a1c14', '#ffd27a'),
      ],
    },

    hyakuen: {
      floor: 'tile', wall: '#fff3e2', kitchen: '#dfe3e3', counter: '#cfd4d6',
      map: [
        '############',
        '#SSSS..SSSS#',
        '#..........#',
        '#.SS..SS...#',
        '#..........#',
        '#.SS..SS.Ck#',
        '#........Ck#',
        '#........Rk#',
        '#P.........#',
        '#####D######',
      ],
      decor: [{ type: 'stripe', x: 1, w: 10, color: '#f28c28' }],
      shelves: {
        '1,1': 'kitchen100', '2,1': 'kitchen100', '3,1': 'kitchen100', '4,1': 'kitchen100',
        '7,1': 'snack100', '8,1': 'snack100', '9,1': 'snack100', '10,1': 'snack100',
        '2,3': 'travel100', '3,3': 'travel100', '6,3': 'stationery', '7,3': 'stationery',
        '2,5': 'travel100', '3,5': 'travel100', '6,5': 'stationery', '7,5': 'stationery',
      },
      staff: [
        { id: 'clerk', x: 10, y: 6, dir: 'left', look: LOOK.hyakuen, label: 'clerk', talk: [8, 6],
          options: [{ label: 'Pay for my basket', step: 'register' }] },
      ],
      setting: 'Inside the 100円ショップ in the covered arcade of あさひ町: shelves of kitchen goods, travel goods, stationery and snacks, nearly all ¥100 before tax (¥110 with tax), and a register.',
      visitGoal: 'Pick what you want and pay at the register.',
      steps: {
        register: { staff: 'clerk', scenario: 'conbini', role: 'clerk at the register of a 100-yen shop', desc: 'The learner brings their basket to the register of the 100円ショップ.', goal: 'Pay for your things: answer about a bag (bags cost ¥3) and the payment method.', basket: true, stamp: true,
          setups: ['You brought your own bag.', 'You want to pay by card.', 'You are buying a present and want it wrapped.'],
          twists: ['Plastic bags cost ¥3 (レジ袋は有料です).', 'The shop does not do gift wrapping, but sells gift bags for ¥110.', 'One item is not ¥100: the clerk points out its price.', 'Only cash and some e-money are accepted.'] },
      },
      signs: [
        sign('全品100円（税込110円）', 'ぜんぴん ひゃくえん（ぜいこみ ひゃくじゅうえん）', 'zenpin hyaku-en (zeikomi hyaku-jū-en)', 'Everything ¥100 (¥110 with tax)', '全品 (ぜんぴん) all items, 税込 (ぜいこみ) tax included, 税抜 (ぜいぬき) before tax. Some items are 300円 or 500円: check the sticker.', { x: 4.6, y: 2.15, w: 4.6, h: 0.6 }, '#f28c28', '#ffffff'),
        sign('レジ', 'れじ', 'reji', 'Register (checkout)', 'From the English “register”.', { x: 8.6, y: 4.3, w: 1.4, h: 0.55 }, '#f2c230', '#1a1a1a'),
      ],
    },

    clothes: {
      floor: 'wood', wall: '#fbf3f6', kitchen: '#e6d8de', counter: '#c9a7b5',
      map: [
        '############',
        '#hhh.hhh.ZZ#',
        '#..........#',
        '#.hh..hh...#',
        '#..........#',
        '#.hh..hh.Ck#',
        '#........Rk#',
        '#P........P#',
        '#####D######',
      ],
      decor: [{ type: 'window', x: 1, w: 3 }],
      shelves: {
        '1,1': 'tops', '2,1': 'tops', '3,1': 'tops', '5,1': 'wafuku', '6,1': 'wafuku', '7,1': 'wafuku',
        '2,3': 'tops', '3,3': 'tops', '6,3': 'bottoms', '7,3': 'bottoms',
        '2,5': 'bottoms', '3,5': 'bottoms', '6,5': 'wafuku', '7,5': 'wafuku',
      },
      staff: [
        { id: 'shop', x: 8, y: 2, dir: 'down', look: LOOK.hanaShop, label: 'shop assistant',
          options: [{ label: 'Ask to try something on', step: 'fitting' }] },
        { id: 'cashier', x: 10, y: 6, dir: 'left', look: LOOK.hanaCashier, label: 'cashier', talk: [8, 6],
          options: [{ label: 'Pay for my things', step: 'register' }] },
      ],
      setting: 'Inside 洋服のハナ, a small clothing store in the covered arcade of あさひ町: racks of tops, trousers and skirts, a corner of yukata and Japanese-style wear, two fitting rooms (試着室) at the back, and a register.',
      visitGoal: 'Find clothes, try them on and buy them.',
      steps: {
        fitting: { staff: 'shop', scenario: 'clothes', role: 'friendly shop assistant on the shop floor', desc: 'The learner has picked something from the racks and asks the shop assistant about it.', goal: 'Ask to try it on, and ask for another size or colour if you need it.', stamp: true, basket: true, optionalBasket: true, keepBasket: true,
          twists: ['The size the customer wants is out of stock in that colour.', 'Shoes must come off before stepping into the fitting room (靴を脱いでお入りください).', 'There is a limit of 3 items in the fitting room.', 'The yukata cannot be tried on, but the assistant can hold it up and show how it is worn.'] },
        register: { staff: 'cashier', scenario: 'clothes', role: 'cashier at the clothing store', desc: 'The learner brings the clothes they want to buy to the register.', goal: 'Pay for your clothes. Ask about tax-free shopping or exchanges if you want.', basket: true,
          twists: ['Tax-free shopping needs a passport and a total over ¥5,000.', 'Returns are not possible on sale items (セール品は返品できません).', 'The cashier asks if it is a gift and offers a gift bag.'] },
      },
      signs: [
        sign('試着室', 'しちゃくしつ', 'shichakushitsu', 'Fitting rooms', '試 (try) + 着 (wear) + 室 (room). 試着してもいいですか？ means “May I try this on?”', { x: 8.8, y: 0.15, w: 2.4, h: 0.55 }, '#b5446e', '#ffffff'),
        sign('浴衣', 'ゆかた', 'yukata', 'Yukata', 'A light cotton summer kimono, worn to festivals and at ryokan.', { x: 5.3, y: 0.15, w: 1.6, h: 0.55 }, '#ffffff', '#24508f'),
        sign('レジ', 'れじ', 'reji', 'Register (checkout)', 'From the English “register”.', { x: 8.6, y: 4.3, w: 1.4, h: 0.55 }, '#f2c230', '#1a1a1a'),
      ],
    },

    post: {
      floor: 'stone', wall: '#f4f2ec', kitchen: '#e6e1d6', counter: '#d62828',
      map: [
        '############',
        '#kkkkkkkk.A#',
        '#CCCCCCCC..#',
        '#..........#',
        '#..........#',
        '#.SS...OOO.#',
        '#N.........#',
        '#P.........#',
        '#####D######',
      ],
      decor: [{ type: 'stripe', x: 1, w: 10, color: '#d62828' }],
      shelves: { '2,5': 'postal', '3,5': 'postal' },
      staff: [
        { id: 'clerk', x: 3, y: 1, dir: 'down', look: LOOK.post, label: 'post office clerk', talk: [3, 3],
          options: [{ label: 'Send something', step: 'send' }] },
        { id: 'clerk2', x: 6, y: 1, dir: 'down', look: LOOK.post, label: 'counter clerk', talk: [6, 3],
          options: [{ label: 'Send something', step: 'send' }] },
      ],
      flow: 'post',
      setting: 'Inside あさひ郵便局, a small post office in あさひ町: counters (窓口) where you send letters and parcels, a number-ticket machine (番号札) by the door, a shelf of postcards and boxes, and a Japan Post ATM (ゆうちょ銀行) in the corner. Customers take a number and wait on the bench until it is called.',
      visitGoal: 'Take a number, wait to be called, and send your post.',
      setups: ['You want to send a postcard to your family abroad.', 'You want to send a small box of souvenirs home.', 'You need stamps for five postcards.'],
      steps: {
        send: { staff: 'clerk', scenario: 'post-office', role: 'post office clerk at the counter (窓口)', desc: 'The learner’s number was called and they come to the counter.', goal: 'Say what you want to send and where, choose how to send it, and pay.', stamp: true, basket: true, optionalBasket: true },
      },
      signs: [
        sign('番号札', 'ばんごうふだ', 'bangō-fuda', 'Number tickets', 'Take a number (番号札をお取りください) and wait until it is shown or called.', { x: 0.75, y: 5.3, w: 2.0, h: 0.55 }, '#ffffff', '#d62828'),
        sign('窓口', 'まどぐち', 'madoguchi', 'Service counter', '窓 (window) + 口 (opening). Here the left counter is 1番窓口 and the right one is 2番窓口.', { x: 4.05, y: 0.15, w: 1.8, h: 0.55 }, '#d62828', '#ffffff'),
        sign('ゆうちょATM', 'ゆうちょ えーてぃーえむ', 'yūcho ATM', 'Japan Post Bank ATM', 'Post office ATMs usually take foreign cards and are found all over Japan.', { x: 8.6, y: 0.15, w: 2.8, h: 0.55 }, '#1b7a4a', '#ffffff'),
      ],
    },

    karaoke: {
      floor: 'carpet', wall: '#2b1a40', kitchen: '#3b2357', counter: '#5b2a86',
      map: [
        '############',
        '#VVVV#kkkkJ#',
        '#....#CCCC.#',
        '#uuuY#.....#',
        '#T.T.......#',
        '#uuu.......#',
        '##.###...P.#',
        '#..........#',
        '#####D######',
      ],
      decor: [],
      staff: [
        { id: 'desk', x: 8, y: 1, dir: 'down', look: LOOK.karaoke, label: 'front desk', talk: [8, 3],
          options: [{ label: 'Book a room', step: 'reception' }] },
      ],
      flow: 'karaoke',
      setting: 'Inside カラオケ うたひろば in あさひ町: a front desk (受付), a self-service drink bar (ドリンクバー), and karaoke rooms with a big screen, sofas and a wall phone that the front desk uses to call when time is nearly up. Prices are per person per 30 minutes (¥300 daytime, ¥500 after 6 pm), and each person must order at least one drink (ワンドリンク制) or choose the drink-bar plan.',
      visitGoal: 'Book a room, sing, and handle the call when your time is nearly up.',
      setups: ['You are two people and want an hour.', 'You are alone (ひとりカラオケ) and want 30 minutes.', 'You are four friends and want the all-you-can-sing plan (フリータイム).'],
      steps: {
        reception: { staff: 'desk', scenario: 'karaoke', role: 'staff member at the karaoke front desk', desc: 'The learner walks up to the karaoke front desk.', goal: 'Say how many people and how long, choose a drink plan, and get your room number.', stamp: true },
        extend: { staff: 'desk', scenario: 'karaoke', role: 'staff member at the karaoke front desk, calling the room on the wall phone', desc: 'The learner is singing in their karaoke room. The room phone rings: the front desk is calling because there are 10 minutes left.', goal: 'Answer the phone and say if you want to extend (延長) or finish.',
          twists: ['The next hour is busy, so they can only extend by 30 minutes.', 'The price goes up after 6 pm (夜料金).', 'The staff speak quickly and politely on the phone; the learner may need to ask them to repeat.'] },
      },
      signs: [
        sign('受付', 'うけつけ', 'uketsuke', 'Reception', 'The front desk where you book a room and pay at the end.', { x: 6.4, y: 0.15, w: 1.8, h: 0.55 }, '#ff4fa3', '#ffffff'),
        sign('ドリンクバー', 'どりんくばー', 'dorinku bā', 'Drink bar (self-service)', 'Help yourself to as many soft drinks as you like if you chose the drink-bar plan.', { x: 8.4, y: 0.15, w: 3.0, h: 0.55 }, '#ffe14d', '#3b2357'),
        sign('3番', 'さんばん', 'san-ban', 'Room 3', '番 (ばん) is a number in a series: 3番のお部屋 = room number 3.', { x: 2.1, y: 6.2, w: 1.2, h: 0.55 }, '#ffffff', '#3b2357'),
      ],
    },

    ryokan: {
      floor: 'tatami', wall: '#d8c8a8', kitchen: '#b8a07a', counter: '#6e4527',
      map: [
        '############',
        '#kkkk......#',
        '#CCCC......#',
        '#..........#',
        '#..sTs.....#',
        '#.......P..#',
        '#L,,,,,,,,L#',
        '#,,,,,,,,,,#',
        '#####D######',
      ],
      decor: [{ type: 'noren', x: 6, w: 3 }],
      staff: [
        { id: 'okami', x: 2, y: 1, dir: 'down', look: LOOK.okami, label: 'okami (hostess)', talk: [2, 3],
          options: [{ label: 'Check in', step: 'checkin' }] },
      ],
      flow: 'ryokan',
      food: 'tea',
      setting: 'Inside 旅館 みどり in あさひ町: a stone entrance floor (玄関, げんかん) where guests take off their shoes and put them in the shoe cupboard, then a raised tatami lobby with the okami’s desk and a low table where guests are served green tea and a sweet after check-in. Rooms have futons, and yukata are provided. Dinner is at 6 or 7 pm and the bath is open until 11 pm.',
      visitGoal: 'Take off your shoes, check in with the okami, and have tea.',
      setups: ['You booked one night with dinner and breakfast online.', 'You have no reservation and ask if there is a room.', 'You are vegetarian and booked dinner.'],
      steps: {
        checkin: { staff: 'okami', scenario: 'ryokan', role: 'okami (女将), the hostess of the ryokan, kneeling at her desk', desc: 'The learner has taken off their shoes in the 玄関 and steps up onto the tatami to the okami’s desk.', goal: 'Check in: give your name, confirm the meal times and ask about the bath.', stamp: true },
      },
      signs: [
        sign('玄関', 'げんかん', 'genkan', 'Entrance hall (shoes off!)', 'The genkan is the lower entrance floor of a Japanese home or inn. Take your shoes off here before stepping up.', { x: 3.4, y: 7.25, w: 1.9, h: 0.55 }, '#3a2416', '#f3e2c4'),
        sign('受付', 'うけつけ', 'uketsuke', 'Reception', 'At a ryokan, the okami (女将, おかみ) often welcomes you herself.', { x: 0.9, y: 0.15, w: 1.6, h: 0.55 }, '#3a2416', '#f3e2c4'),
        sign('大浴場', 'だいよくじょう', 'daiyokujō', 'Large public bath', '大 (big) + 浴 (bathe) + 場 (place). Usually open in the evening and early morning.', { x: 7.0, y: 0.15, w: 2.8, h: 0.55 }, '#24508f', '#ffffff'),
      ],
    },

    asahiStation: {
      floor: 'stone', wall: '#dfe4e6', kitchen: '#c9d0d4', counter: '#8fa0aa',
      map: [
        '############',
        '#kkk.QQ.ppp#',
        '#WWW....GGG#',
        '#..........#',
        '#..........#',
        '#P........P#',
        '#..........#',
        '#####DD#####',
      ],
      decor: [{ type: 'board', x: 4, w: 3 }],
      staff: [
        { id: 'help', x: 2, y: 1, dir: 'down', look: LOOK.station, label: 'station staff', talk: [2, 3],
          options: [{ label: 'Ask for help', step: 'help' }] },
      ],
      setting: 'Inside あさひ駅, a small local station in あさひ町: two ticket machines, a staffed window and three ticket gates (改札) to the platform. Trains go to さくら町 (one stop) and on into the city.',
      visitGoal: 'Get help at the station, or take the train.',
      steps: {
        help: { staff: 'help', scenario: 'ic-card', role: 'station staff member at the window of a small local station', desc: 'The learner walks up to the staffed window at あさひ駅.', stamp: true },
      },
      signs: [
        sign('きっぷうりば', 'きっぷうりば', 'kippu uriba', 'Ticket machines', '切符 (きっぷ) ticket + 売り場 (うりば) selling place.', { x: 4.1, y: 2.15, w: 3, h: 0.55 }, '#2d6a4f', '#ffffff'),
        sign('改札', 'かいさつ', 'kaisatsu', 'Ticket gates', 'Touch your IC card on the reader to go through.', { x: 8.6, y: 3.05, w: 1.8, h: 0.55 }, '#2d6a4f', '#ffffff'),
        sign('のりば', 'のりば', 'noriba', 'Platforms', '乗り場: where you board.', { x: 8.3, y: 0.15, w: 2.2, h: 0.55 }, '#f2c230', '#1a1a1a'),
      ],
    },
  });
})();
