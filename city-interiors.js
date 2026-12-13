// Inside the buildings of さくら町. Each room is a small tile map you walk around in.
// Tiles: # wall, . floor, k staff-only floor, C counter, R register, T table, s seat, S shelf, F drinks fridge,
// A ATM, M ramen ticket machine, Q train ticket machine, P plant, O sofa, E elevator, L shoe lockers,
// B / b bath entrances, G ticket gates, W ticket window, p platform, D door out.
window.CITY_INTERIORS = (() => {
  const LOOK = {
    hostIzakaya: { top: '#1d2f4f', bottom: '#1c1c1c', hair: '#2a1d14', apron: '#1c1c1c' },
    serverIzakaya: { top: '#1d2f4f', bottom: '#1c1c1c', hair: '#141414', apron: '#7a1e14' },
    cashier: { top: '#1d2f4f', bottom: '#1c1c1c', hair: '#3a2a1a', skirt: true },
    ramenChef: { top: '#ffffff', bottom: '#2b2b2b', hair: '#1a1a1a', apron: '#1f1712', cap: '#ffffff' },
    sushiChef: { top: '#ffffff', bottom: '#ffffff', hair: '#141414', cap: '#ffffff' },
    sushiHost: { top: '#7a2a3a', bottom: '#2b2b2b', hair: '#141414', skirt: true },
    barista: { top: '#f4f1ea', bottom: '#3b2a20', hair: '#3b2a1a', apron: '#2f5e3b' },
    clerk: { top: '#1b5fa8', bottom: '#2b2b2b', hair: '#141414' },
    pharmacist: { top: '#ffffff', bottom: '#4a5a6a', hair: '#2a1d14' },
    shop: { top: '#a52a2a', bottom: '#2b2b2b', hair: '#3a2a1a', apron: '#fbf3e3' },
    hotel: { top: '#1f3a5f', bottom: '#1f2d4a', hair: '#141414', tie: true },
    station: { top: '#2d4f6a', bottom: '#1f2d4a', hair: '#141414', cap: '#2d4f6a' },
    info: { top: '#2d6a4f', bottom: '#2b2b2b', hair: '#3a2a1a', skirt: true },
    onsen: { top: '#5a7a9a', bottom: '#3a3a3a', hair: '#d0d0d0' },
    police: { top: '#2b3f66', bottom: '#1d2a44', hair: '#141414', cap: '#1d2a44' },
  };
  const PATRONS = [
    { top: '#c75b5b', bottom: '#3b3b3b', hair: '#2b1d12' },
    { top: '#efefef', bottom: '#1f2d4a', hair: '#1a1a1a', tie: true },
    { top: '#7a9a5a', bottom: '#4a3b2a', hair: '#5a3a1a' },
    { top: '#d9a441', bottom: '#2f2f2f', hair: '#141414' },
    { top: '#9b6bb3', bottom: '#2b2b3b', hair: '#3a2a1a', skirt: true },
  ];

  const sign = (ja, kana, romaji, en, note, rect, bg = '#3a2a20', fg = '#ffffff', extra = {}) => ({ ja, kana, romaji, en, note, rect, bg, fg, ...extra });

  // Things on the shelves: tap to look, add to your basket, take it to the register.
  const SHELVES = {
    onigiri: { title: 'おにぎり・お弁当', en: 'Rice balls and lunch boxes', items: [
      { ja: 'おにぎり（鮭）', kana: 'おにぎり（しゃけ）', en: 'Rice ball, salmon', price: 150 },
      { ja: 'おにぎり（ツナマヨ）', kana: 'おにぎり（つなまよ）', en: 'Rice ball, tuna mayo', price: 140 },
      { ja: 'おにぎり（梅）', kana: 'おにぎり（うめ）', en: 'Rice ball, pickled plum', price: 130 },
      { ja: '幕の内弁当', kana: 'まくのうちべんとう', en: 'Assorted bentō box', price: 550 },
      { ja: 'サンドイッチ', kana: 'さんどいっち', en: 'Sandwich', price: 350 },
    ] },
    snacks: { title: 'お菓子', en: 'Snacks and sweets', items: [
      { ja: 'ポテトチップス', kana: 'ぽてとちっぷす', en: 'Potato chips', price: 180 },
      { ja: 'チョコレート', kana: 'ちょこれーと', en: 'Chocolate', price: 200 },
      { ja: 'せんべい', kana: 'せんべい', en: 'Rice crackers', price: 220 },
      { ja: 'グミ', kana: 'ぐみ', en: 'Gummies', price: 150 },
    ] },
    bread: { title: 'パン・デザート', en: 'Bread and desserts', items: [
      { ja: 'メロンパン', kana: 'めろんぱん', en: 'Melon bread (sweet bun)', price: 160 },
      { ja: 'カレーパン', kana: 'かれーぱん', en: 'Curry bread', price: 180 },
      { ja: 'プリン', kana: 'ぷりん', en: 'Custard pudding', price: 250 },
    ] },
    daily: { title: '日用品', en: 'Everyday goods', items: [
      { ja: '歯ブラシ', kana: 'はぶらし', en: 'Toothbrush', price: 200 },
      { ja: '傘', kana: 'かさ', en: 'Umbrella', price: 700 },
      { ja: '電池', kana: 'でんち', en: 'Batteries', price: 400 },
      { ja: 'マスク', kana: 'ますく', en: 'Face masks', price: 300 },
    ] },
    drinks: { title: '飲み物', en: 'Drinks (fridge)', items: [
      { ja: '緑茶', kana: 'りょくちゃ', en: 'Green tea', price: 160 },
      { ja: '水', kana: 'みず', en: 'Water', price: 110 },
      { ja: '牛乳', kana: 'ぎゅうにゅう', en: 'Milk', price: 200 },
      { ja: 'オレンジジュース', kana: 'おれんじじゅーす', en: 'Orange juice', price: 150 },
      { ja: 'ビール', kana: 'びーる', en: 'Beer (age check!)', price: 250 },
    ] },
    medicine: { title: '医薬品', en: 'Medicines', items: [
      { ja: '頭痛薬', kana: 'ずつうやく', en: 'Headache medicine', price: 980, note: '頭 (head) + 痛 (pain) + 薬 (medicine).' },
      { ja: '風邪薬', kana: 'かぜぐすり', en: 'Cold medicine', price: 1280, note: '薬 くすり softens to ぐすり after 風邪 (rendaku).' },
      { ja: '胃腸薬', kana: 'いちょうやく', en: 'Stomach medicine', price: 1100 },
      { ja: '酔い止め', kana: 'よいどめ', en: 'Motion-sickness pills', price: 900 },
    ] },
    care: { title: '目薬・救急用品', en: 'Eye drops and first aid', items: [
      { ja: '目薬', kana: 'めぐすり', en: 'Eye drops', price: 650 },
      { ja: '絆創膏', kana: 'ばんそうこう', en: 'Sticking plasters', price: 400 },
      { ja: 'マスク', kana: 'ますく', en: 'Face masks', price: 300 },
      { ja: 'のど飴', kana: 'のどあめ', en: 'Throat lozenges', price: 250 },
    ] },
    sweets: { title: 'お菓子', en: 'Local sweets', items: [
      { ja: '抹茶クッキー', kana: 'まっちゃくっきー', en: 'Matcha cookies (12)', price: 1080 },
      { ja: '饅頭', kana: 'まんじゅう', en: 'Sweet bean buns (8)', price: 1200 },
      { ja: '桜せんべい', kana: 'さくらせんべい', en: 'Cherry blossom crackers', price: 860 },
    ] },
    crafts: { title: '和雑貨', en: 'Japanese crafts', items: [
      { ja: '箸', kana: 'はし', en: 'Chopsticks', price: 800 },
      { ja: '扇子', kana: 'せんす', en: 'Folding fan', price: 1500 },
      { ja: '手ぬぐい', kana: 'てぬぐい', en: 'Cotton hand towel', price: 1000 },
      { ja: '招き猫', kana: 'まねきねこ', en: 'Beckoning lucky cat', price: 2000 },
    ] },
  };

  const ROOMS = {
    // ---------------- restaurants ----------------
    izakaya: {
      floor: 'wood', wall: '#3b2618', kitchen: '#5a4636', counter: '#b07a45',
      map: [
        '############',
        '#kkkkkkkkkk#',
        '#CCCCCCCCCk#',
        '#s.s.s.s...#',
        '#..........#',
        '#sTs...sTs.#',
        '#..........#',
        '#sTs...sTs.#',
        '#.R........#',
        '#####D######',
      ],
      decor: [{ type: 'lanterns', x: 1, w: 10 }, { type: 'tags', x: 2, w: 7 }],
      staff: [
        { id: 'host', x: 6, y: 8, dir: 'up', look: LOOK.hostIzakaya, label: 'host', home: [6, 8] },
        { id: 'server', x: 4, y: 1, dir: 'down', look: LOOK.serverIzakaya, label: 'server', home: [4, 1] },
        { id: 'cashier', x: 1, y: 8, dir: 'right', look: LOOK.cashier, label: 'cashier', talk: [3, 8] },
      ],
      patrons: [[3, 5], [7, 7], [9, 7], [5, 3]],
      flow: 'restaurant',
      food: 'izakaya',
      setting: 'Inside 居酒屋たぬき, a lively izakaya in さくら町 in the evening: a long counter in front of the kitchen, tables, red lanterns, and a register by the door.',
      visitGoal: 'Get through an evening at the izakaya: get a seat, order, eat and pay.',
      setups: ['You are with two friends and have no reservation.', 'You are alone and would like to sit at the counter.', 'You are a group of 6 coworkers with a reservation under the name Smith.', 'You are two people, and one of you is allergic to shrimp.'],
      steps: {
        seat: { staff: 'host', scenario: 'seating', role: 'host at the entrance of the izakaya', desc: 'The learner has just walked in through the door of 居酒屋たぬき. The host greets them at the entrance.', goal: 'Tell the host how many of you there are and where you would like to sit.' },
        order: { staff: 'server', scenario: 'izakaya', role: 'server at the izakaya', desc: 'The host has shown the learner to their seat and they have sat down. A server comes over with hot towels (おしぼり), mentions the お通し, and takes the drink order, then the food order.', goal: 'Order drinks and a few dishes. Ask about anything you are not sure of.',
          twists: ['A dish the customer orders has sold out today (本日売り切れ).', 'There is a 2-hour time limit (2時間制) with last orders 30 minutes before the end.', 'The お通し cover charge is added automatically; explain it if the customer asks.', 'Food orders are made with a tablet on the table; the server explains how, but takes the first drink order.', 'The all-you-can-drink plan must be ordered by everyone at the table.', 'A dish contains something the customer cannot eat; offer a change.'] },
        pay: { staff: 'cashier', scenario: 'bill', role: 'staff member at the register by the door', desc: 'The learner has finished eating and walked to the register (お会計) by the door to pay.', goal: 'Pay the bill: say how you will pay, and ask for a receipt if you want one.', stamp: true,
          twists: ['Separate payments are not possible (お会計はご一緒にお願いします).', 'The card is declined, or only some card brands are accepted.', 'There is a cover charge (お通し代) on the bill the customer did not expect.', 'The receipt needs a name written on it (宛名); ask how to write it.'] },
      },
      signs: [
        sign('お会計', 'おかいけい', 'okaikei', 'Pay here (the register)', 'お会計 is the bill or the place to pay. Say お会計お願いします to ask for the bill.', { x: 1.1, y: 9.2, w: 1.8, h: 0.55 }, '#f5ecd7', '#7a1e14'),
        sign('本日のおすすめ', 'ほんじつのおすすめ', 'honjitsu no osusume', 'Today’s recommendations', '本日 (ほんじつ) is a formal word for today, used on signs and menus.', { x: 6.9, y: 0.2, w: 3.9, h: 0.6 }, '#f5ecd7', '#2a1c14'),
        sign('お手洗い', 'おてあらい', 'otearai', 'Toilets', 'A polite word for toilet, literally “hand washing”. You will also see トイレ.', { x: 9.6, y: 8.2, w: 1.9, h: 0.55 }, '#ffffff', '#1d3f8f'),
      ],
    },

    sushi: {
      floor: 'wood', wall: '#e3cfa5', kitchen: '#c8b48a', counter: '#efe0bf',
      map: [
        '############',
        '#kkkkkkkkkk#',
        '#CCCCCCCCCC#',
        '#s.s.s.s.s.#',
        '#..........#',
        '#.......sTs#',
        '#..........#',
        '#P......sTs#',
        '#.R........#',
        '#####D######',
      ],
      decor: [{ type: 'tags', x: 1, w: 10, light: true }],
      staff: [
        { id: 'host', x: 6, y: 8, dir: 'up', look: LOOK.sushiHost, label: 'staff member', home: [6, 8] },
        { id: 'chef', x: 5, y: 1, dir: 'down', look: LOOK.sushiChef, label: 'chef', home: [5, 1] },
        { id: 'cashier', x: 1, y: 8, dir: 'right', look: LOOK.sushiHost, label: 'cashier', talk: [3, 8] },
      ],
      patrons: [[1, 3], [8, 7], [10, 5]],
      flow: 'restaurant',
      counterOnly: true,
      food: 'sushi',
      setting: 'Inside 寿司 海, a sushi restaurant in さくら町 with a wooden counter where the chef makes sushi in front of the customers, a few tables, and a register by the door.',
      visitGoal: 'Get a seat at the sushi counter, order from the chef, eat and pay.',
      setups: ['You are alone and want to sit at the counter.', 'You are two people and want the chef’s choice (おまかせ).', 'You cannot eat raw shellfish.'],
      steps: {
        seat: { staff: 'host', scenario: 'seating', role: 'staff member at the entrance of the sushi restaurant', desc: 'The learner has just walked into 寿司 海. A staff member greets them at the entrance.', goal: 'Say how many of you there are and ask to sit at the counter.' },
        order: { staff: 'chef', scenario: 'sushi', role: 'sushi chef behind the counter', desc: 'The learner is now sitting at the counter. The sushi chef greets them across the counter, brings green tea (あがり), and asks what they would like.', goal: 'Order a few kinds of sushi, ask what is good today, and say how you like the wasabi.' },
        pay: { staff: 'cashier', scenario: 'bill', role: 'staff member at the register by the door', desc: 'The learner has finished eating and walked to the register by the door to pay.', goal: 'Pay the bill and thank the staff.', stamp: true,
          twists: ['Only cash is accepted here (現金のみ).', 'There is a service charge (サービス料) the customer did not expect.', 'The receipt needs a name written on it (宛名); ask how to write it.'] },
      },
      signs: [
        sign('お品書き', 'おしながき', 'oshinagaki', 'Menu', 'A traditional word for menu, often brush-written on wooden boards.', { x: 1.2, y: 0.2, w: 2.6, h: 0.6 }, '#3b2a1d', '#f3e2c4'),
        sign('時価', 'じか', 'jika', 'Market price', 'Means the price changes with the day’s catch. Ask いくらですか before ordering!', { x: 8.3, y: 0.2, w: 1.4, h: 0.6 }, '#3b2a1d', '#f3e2c4'),
        sign('お会計', 'おかいけい', 'okaikei', 'Pay here (the register)', 'Say お会計お願いします to ask for the bill.', { x: 1.1, y: 9.2, w: 1.8, h: 0.55 }, '#1d2f4f', '#ffffff'),
      ],
    },

    ramen: {
      floor: 'tile', wall: '#3a2a20', kitchen: '#4a3a2e', counter: '#c99a5b',
      map: [
        '##########',
        '#kkkkkkkk#',
        '#CCCCCCCC#',
        '#s.s.s.s.#',
        '#........#',
        '#........#',
        '#M.......#',
        '#P.......#',
        '####D#####',
      ],
      decor: [{ type: 'noren', x: 1, w: 8 }, { type: 'tags', x: 5, w: 4 }],
      staff: [
        { id: 'chef', x: 4, y: 1, dir: 'down', look: LOOK.ramenChef, label: 'cook', home: [4, 1] },
      ],
      patrons: [[1, 3], [7, 3]],
      flow: 'ramen',
      food: 'ramen',
      setting: 'Inside ラーメン一番, a small ramen shop in さくら町: a ticket machine (食券機) by the door and one long counter in front of the kitchen.',
      visitGoal: 'Buy a meal ticket, sit at the counter, hand over the ticket and order the way you like it.',
      setups: ['You are hungry after a long day of walking.', 'You like your noodles firm.', 'You want to try ordering a noodle refill (替え玉).'],
      steps: {
        order: { staff: 'chef', scenario: 'ramen', role: 'cook behind the ramen counter', desc: 'The learner has bought meal tickets at the machine and sat down at the counter. The cook comes over to take the tickets.', goal: 'Hand over your ticket, choose noodle firmness and flavour strength, and order anything extra.', stamp: true,
          twists: ['A topping on the customer’s ticket has just sold out; offer a refund for it or a different topping.', 'Noodle refills (替え玉) need a separate ticket from the machine.', 'Staff ask a follow-up the customer may not expect, such as ニンニク入れますか (add garlic?) or 油の量 (amount of oil).', 'The staff ask the customer to move one seat along so a pair can sit together.'] },
      },
      signs: [
        sign('食券', 'しょっけん', 'shokken', 'Meal tickets: buy here first', 'At many ramen shops you buy a ticket from this machine (食券機, しょっけんき) and hand it to the cook.', { x: 0.75, y: 5.3, w: 1.5, h: 0.55 }, '#b3261e', '#ffffff'),
        sign('水はセルフ', 'みずはセルフ', 'mizu wa serufu', 'Water is self-service', 'Very common sign: get your own water from the jug or dispenser. セルフ = self(-service).', { x: 6.2, y: 4.2, w: 2.6, h: 0.55 }, '#ffffff', '#24508f'),
        sign('替え玉', 'かえだま', 'kaedama', 'Noodle refill', 'A second serving of noodles for your leftover soup. Usually ¥100–150.', { x: 1.3, y: 0.2, w: 2.2, h: 0.6 }, '#f1e3c2', '#3a2a20'),
      ],
    },

    cafe: {
      floor: 'wood', wall: '#efe2c6', kitchen: '#8a6448', counter: '#6e4c33',
      map: [
        '############',
        '#kkkkkk....#',
        '#CCCCCC....#',
        '#..........#',
        '#.sTs..sTs.#',
        '#..........#',
        '#.sTs..sTs.#',
        '#P........P#',
        '#####D######',
      ],
      decor: [{ type: 'shelfwall', x: 1, w: 5 }, { type: 'window', x: 7, w: 4 }],
      staff: [
        { id: 'barista', x: 3, y: 1, dir: 'down', look: LOOK.barista, label: 'barista', talk: [3, 3] },
      ],
      patrons: [[2, 4], [9, 6]],
      flow: 'cafe',
      food: 'cafe',
      setting: 'Inside 喫茶 ひだまり, a cosy coffee shop in さくら町. Customers order at the counter, then sit at a table.',
      visitGoal: 'Order at the counter, then sit down with your drink.',
      steps: {
        order: { staff: 'barista', scenario: 'cafe', role: 'barista at the café counter', desc: 'The learner walks up to the order counter of the café.', goal: 'Order a drink (and a snack if you like): choose the size, hot or iced, and say you are eating in.', stamp: true },
      },
      signs: [
        sign('ご注文はこちら', 'ごちゅうもんはこちら', 'go-chūmon wa kochira', 'Order here', '注文 (ちゅうもん) means order. ご makes it polite.', { x: 1.6, y: 2.85, w: 3, h: 0.5 }, '#2f5e3b', '#ffffff'),
        sign('本日のコーヒー', 'ほんじつのこーひー', 'honjitsu no kōhī', 'Today’s coffee', '本日 (ほんじつ) = today, a formal word used on signs.', { x: 7.2, y: 0.2, w: 3.6, h: 0.6 }, '#3b2a20', '#f3e2c4'),
      ],
    },

    // ---------------- shops ----------------
    conbini: {
      floor: 'tile', wall: '#f4f6f6', kitchen: '#dfe3e3', counter: '#cfd4d6',
      map: [
        '############',
        '#FFFFFFFF.A#',
        '#..........#',
        '#.SS..SS...#',
        '#..........#',
        '#.SS..SS.Ck#',
        '#........Ck#',
        '#........Rk#',
        '#P.........#',
        '#####D######',
      ],
      decor: [{ type: 'stripe', x: 1, w: 10, color: '#1b5fa8' }],
      shelves: { '2,3': 'onigiri', '3,3': 'onigiri', '6,3': 'snacks', '7,3': 'snacks', '2,5': 'bread', '3,5': 'bread', '6,5': 'daily', '7,5': 'daily', F: 'drinks' },
      staff: [
        { id: 'clerk', x: 10, y: 6, dir: 'left', look: LOOK.clerk, label: 'clerk', talk: [8, 6],
          options: [{ label: 'Pay for my basket', step: 'register' }] },
      ],
      setting: 'Inside さくらマート, a convenience store in さくら町: drinks fridges, shelves of rice balls, snacks and daily goods, an ATM, and the register.',
      visitGoal: 'Pick what you want and pay at the register.',
      steps: {
        register: { staff: 'clerk', scenario: 'conbini', role: 'convenience-store clerk at the register', desc: 'The learner brings their basket to the register.', goal: 'Answer the clerk’s questions (heating, bag, chopsticks) and pay.', basket: true, stamp: true,
          setups: ['You want to pay with your IC card (Suica).', 'You do not need a bag.', 'You want to pay in cash.'] },
      },
      signs: [
        sign('飲み物', 'のみもの', 'nomimono', 'Drinks', '飲む (drink) + 物 (thing).', { x: 3.4, y: 0.15, w: 2.4, h: 0.55 }, '#1b5fa8', '#ffffff'),
        sign('レジ', 'れじ', 'reji', 'Register (checkout)', 'From the English “register”.', { x: 8.6, y: 4.3, w: 1.4, h: 0.55 }, '#f2c230', '#1a1a1a'),
        sign('ATM', 'えーてぃーえむ', 'ē-tī-emu', 'Cash machine', 'Convenience-store ATMs usually work with foreign cards. Look for お引き出し (withdrawal).', { x: 9.7, y: 0.15, w: 1.6, h: 0.55 }, '#10324f', '#ffffff'),
      ],
    },

    pharmacy: {
      floor: 'tile', wall: '#f4f6f3', kitchen: '#e3ebe3', counter: '#ffffff',
      map: [
        '############',
        '#kkkkk.....#',
        '#CCCCC.....#',
        '#..........#',
        '#.SS..SS...#',
        '#..........#',
        '#.SS..SS...#',
        '#P.........#',
        '#####D######',
      ],
      decor: [{ type: 'cross', x: 9 }, { type: 'stripe', x: 1, w: 5, color: '#1f8a4c' }],
      shelves: { '2,4': 'medicine', '3,4': 'medicine', '6,4': 'care', '7,4': 'care', '2,6': 'medicine', '3,6': 'medicine', '6,6': 'care', '7,6': 'care' },
      staff: [
        { id: 'pharmacist', x: 2, y: 1, dir: 'down', look: LOOK.pharmacist, label: 'pharmacist', talk: [2, 3],
          options: [{ label: 'Ask the pharmacist for advice', step: 'consult' }] },
      ],
      setting: 'Inside the pharmacy (薬局) in さくら町: shelves of medicines and a pharmacist’s counter.',
      visitGoal: 'Get the right medicine with the pharmacist’s help.',
      steps: {
        consult: { staff: 'pharmacist', scenario: 'pharmacy', role: 'pharmacist at the counter', desc: 'The learner walks up to the pharmacist’s counter.', goal: 'Describe how you feel, get a suitable medicine, and check how to take it.', basket: true, stamp: true },
      },
      signs: [
        sign('処方箋受付', 'しょほうせんうけつけ', 'shohōsen uketsuke', 'Prescriptions handed in here', '処方箋 (しょほうせん) is a doctor’s prescription. 受付 = reception.', { x: 3.0, y: 0.15, w: 3.4, h: 0.6 }, '#1f8a4c', '#ffffff'),
        sign('風邪薬', 'かぜぐすり', 'kazegusuri', 'Cold medicine', 'くすり becomes ぐすり after 風邪 (rendaku).', { x: 1.5, y: 3.45, w: 2, h: 0.5 }, '#ffffff', '#1f8a4c'),
        sign('目薬', 'めぐすり', 'megusuri', 'Eye drops', '目 (eye) + 薬 (medicine), again with くすり → ぐすり.', { x: 5.7, y: 3.45, w: 1.6, h: 0.5 }, '#ffffff', '#1f8a4c'),
      ],
    },

    souvenir: {
      floor: 'wood', wall: '#fbf3e3', kitchen: '#e8d8b8', counter: '#a52a2a',
      map: [
        '############',
        '#SSSS...kkk#',
        '#.......CCC#',
        '#..........#',
        '#.SS..SS...#',
        '#..........#',
        '#.SS..SS.P.#',
        '#..........#',
        '#####D######',
      ],
      decor: [{ type: 'stripe', x: 1, w: 10, color: '#a52a2a' }],
      shelves: { '1,1': 'sweets', '2,1': 'sweets', '3,1': 'crafts', '4,1': 'crafts', '2,4': 'sweets', '3,4': 'sweets', '6,4': 'crafts', '7,4': 'crafts', '2,6': 'crafts', '3,6': 'crafts', '6,6': 'sweets', '7,6': 'sweets' },
      staff: [
        { id: 'shop', x: 9, y: 1, dir: 'down', look: LOOK.shop, label: 'shop assistant', talk: [9, 3],
          options: [{ label: 'Ask for advice and pay', step: 'buy' }] },
      ],
      setting: 'Inside お土産 さくら屋, a souvenir shop in さくら町 selling local sweets and Japanese crafts.',
      visitGoal: 'Choose souvenirs and pay.',
      steps: {
        buy: { staff: 'shop', scenario: 'souvenir', role: 'shop assistant at the register', desc: 'The learner comes to the register.', goal: 'Ask for a recommendation or about your items, ask for wrapping if you like, and pay.', basket: true, stamp: true },
      },
      signs: [
        sign('和雑貨', 'わざっか', 'wa-zakka', 'Japanese-style goods', '和 (わ) means Japanese style, as in 和食 (Japanese food).', { x: 3.1, y: 0.15, w: 2.2, h: 0.55 }, '#a52a2a', '#fff6e0'),
        sign('レジ', 'れじ', 'reji', 'Register (checkout)', 'From the English “register”.', { x: 6.9, y: 0.15, w: 1.2, h: 0.55 }, '#f2c230', '#1a1a1a'),
      ],
    },

    // ---------------- services ----------------
    hotel: {
      floor: 'carpet', wall: '#e9e1d2', kitchen: '#d6ccba', counter: '#7a5a40',
      map: [
        '############',
        '#kkkkk..E.E#',
        '#CCCCC.....#',
        '#..........#',
        '#......OO..#',
        '#......OO..#',
        '#P........P#',
        '#..........#',
        '#####D######',
      ],
      decor: [{ type: 'clock', x: 6 }, { type: 'keys', x: 1, w: 4 }],
      staff: [
        { id: 'clerk', x: 2, y: 1, dir: 'down', look: LOOK.hotel, label: 'front-desk clerk', talk: [2, 3],
          options: [{ label: 'Check in', step: 'checkin' }, { label: 'Ask for something', step: 'requests' }] },
      ],
      setting: 'The lobby of ホテルさくら, a business hotel in さくら町: a front desk, a sofa and the lifts.',
      visitGoal: 'Talk to the front desk.',
      steps: {
        checkin: { staff: 'clerk', scenario: 'hotel-checkin', role: 'front-desk clerk', desc: 'The learner walks up to the front desk with their luggage.', goal: 'Check in under your name, show your passport, and ask about breakfast and the Wi-Fi.', stamp: true },
        requests: { staff: 'clerk', scenario: 'hotel-requests', role: 'front-desk clerk', desc: 'The learner, a guest at the hotel, comes to the front desk with a request.', stamp: true },
      },
      signs: [
        sign('フロント', 'ふろんと', 'furonto', 'Front desk (reception)', 'Hotels call reception フロント, from “front desk”.', { x: 3.0, y: 0.15, w: 2.6, h: 0.55 }, '#1f3a5f', '#ffffff'),
        sign('朝食 7:00〜9:30', 'ちょうしょく', 'chōshoku', 'Breakfast 7:00–9:30', '朝 (morning) + 食 (meal). Lunch is 昼食 (ちゅうしょく), dinner 夕食 (ゆうしょく).', { x: 6.1, y: 3.1, w: 3.6, h: 0.55 }, '#ffffff', '#1f3a5f'),
        sign('エレベーター', 'えれべーたー', 'erebētā', 'Lifts (elevators)', 'Floors are counted with 階 (かい): 3階 = third floor.', { x: 7.6, y: 0.15, w: 3.6, h: 0.55 }, '#555b61', '#ffffff'),
      ],
    },

    station: {
      floor: 'stone', wall: '#dfe4e6', kitchen: '#c9d0d4', counter: '#8fa0aa',
      map: [
        '##############',
        '#kkk.QQ.kpppp#',
        '#WWW....WGGGG#',
        '#............#',
        '#............#',
        '#kkk.........#',
        '#CCC.......P.#',
        '#............#',
        '#............#',
        '######DD######',
      ],
      decor: [{ type: 'board', x: 4, w: 4 }],
      staff: [
        { id: 'ticket', x: 2, y: 1, dir: 'down', look: LOOK.station, label: 'ticket office clerk', talk: [2, 3],
          options: [{ label: 'Buy a ticket', step: 'ticket' }] },
        { id: 'help', x: 8, y: 1, dir: 'down', look: LOOK.station, label: 'station staff', talk: [8, 3],
          options: [{ label: 'Ask for help', step: 'help' }] },
        { id: 'info', x: 2, y: 5, dir: 'down', look: LOOK.info, label: 'tourist information staff', talk: [2, 7],
          options: [{ label: 'Ask about sightseeing', step: 'info' }] },
      ],
      setting: 'Inside さくら駅 station: the ticket office (きっぷうりば), ticket machines, the ticket gates (改札) with a staffed window beside them, and a tourist information desk.',
      visitGoal: 'Get help at the station.',
      steps: {
        ticket: { staff: 'ticket', scenario: 'station-ticket', role: 'clerk at the station ticket office', desc: 'The learner walks up to the ticket office window.', stamp: true },
        help: { staff: 'help', scenario: 'ic-card', role: 'station staff member at the window beside the ticket gates', desc: 'The learner walks up to the staffed window beside the ticket gates.', stamp: true },
        info: { staff: 'info', scenario: 'tourist-info', role: 'staff member at the station’s tourist information desk (観光案内所)', desc: 'The learner walks up to the tourist information desk inside the station.', stamp: true },
      },
      signs: [
        sign('きっぷうりば', 'きっぷうりば', 'kippu uriba', 'Ticket office', '切符 (きっぷ) ticket + 売り場 (うりば) selling place.', { x: 3.0, y: 0.15, w: 3, h: 0.55 }, '#2d6a4f', '#ffffff'),
        sign('改札', 'かいさつ', 'kaisatsu', 'Ticket gates', 'Touch your IC card on the reader to go through. 改札口 = gate entrance.', { x: 9.6, y: 3.05, w: 1.8, h: 0.55 }, '#2d6a4f', '#ffffff'),
        sign('のりば', 'のりば', 'noriba', 'Platforms', '乗り場: where you board. Follow のりば signs to the trains.', { x: 9.4, y: 0.15, w: 2.2, h: 0.55 }, '#f2c230', '#1a1a1a'),
        sign('観光案内所', 'かんこうあんないじょ', 'kankō annaijo', 'Tourist information', '観光 sightseeing + 案内 guidance + 所 place. Look for the “?” or “i” symbol.', { x: 3.05, y: 4.15, w: 3.4, h: 0.55 }, '#2d6a4f', '#ffffff'),
      ],
    },

    onsen: {
      floor: 'wood', wall: '#6b5038', kitchen: '#8a6a4a', counter: '#8a6a4a',
      map: [
        '############',
        '###B####b###',
        '#..........#',
        '#....kk....#',
        '#....CC....#',
        '#..........#',
        '#LL......LL#',
        '#..........#',
        '#####D######',
      ],
      decor: [],
      staff: [
        { id: 'reception', x: 5, y: 3, dir: 'down', look: LOOK.onsen, label: 'reception', talk: [5, 5],
          options: [{ label: 'Pay and ask about the bath', step: 'reception' }] },
      ],
      setting: 'Inside さくら温泉, a public hot-spring bath in さくら町: shoe lockers by the entrance, a reception counter (受付), and curtained entrances to the men’s bath (男湯) and women’s bath (女湯).',
      visitGoal: 'Pay at reception and get ready for the bath.',
      steps: {
        reception: { staff: 'reception', scenario: 'onsen', role: 'reception staff at the public bath', desc: 'The learner has put their shoes in a shoe locker and walks up to the reception counter.', stamp: true },
      },
      signs: [
        sign('男湯', 'おとこゆ', 'otoko-yu', 'Men’s bath', '男 (man) + 湯 (hot water). The men’s side usually has a blue curtain.', { x: 2.6, y: 0.3, w: 1.8, h: 0.6 }, '#24508f', '#ffffff'),
        sign('女湯', 'おんなゆ', 'onna-yu', 'Women’s bath', '女 (woman) + 湯 (hot water). The women’s side usually has a red curtain.', { x: 7.6, y: 0.3, w: 1.8, h: 0.6 }, '#b3261e', '#ffffff'),
        sign('受付', 'うけつけ', 'uketsuke', 'Reception', 'Pay the bathing fee (入浴料, にゅうよくりょう) here.', { x: 5.1, y: 1.25, w: 1.8, h: 0.55 }, '#3c2f25', '#ffe9c2'),
        sign('下駄箱', 'げたばこ', 'getabako', 'Shoe lockers', 'Take off your shoes and put them in here. Keep the wooden key!', { x: 0.9, y: 5.35, w: 2.2, h: 0.55 }, '#3c2f25', '#ffe9c2'),
      ],
    },

    koban: {
      floor: 'stone', wall: '#eeeae2', kitchen: '#d8d2c6', counter: '#9aa3ab',
      map: [
        '########',
        '#kkk...#',
        '#CCC...#',
        '#......#',
        '#P.....#',
        '#......#',
        '###D####',
      ],
      decor: [{ type: 'map', x: 4, w: 3 }],
      staff: [
        { id: 'officer', x: 2, y: 1, dir: 'down', look: LOOK.police, label: 'police officer', talk: [2, 3],
          options: [{ label: 'Ask the way', step: 'directions' }] },
      ],
      setting: 'Inside the small kōban (交番) police box on the corner of the main street in さくら町.',
      visitGoal: 'Ask the officer for help.',
      steps: {
        directions: { staff: 'officer', scenario: 'directions', role: 'police officer at the kōban', desc: 'The learner walks into the kōban and up to the officer’s desk.', goal: 'Ask the officer how to get to a place, check you understood, and thank them.', stamp: true },
      },
      signs: [
        sign('地図', 'ちず', 'chizu', 'Map', '地 (ground) + 図 (drawing). 地図アプリ = map app.', { x: 4.4, y: 0.2, w: 1.3, h: 0.55 }, '#ffffff', '#1d3f8f'),
      ],
    },
  };

  const RAMEN_TICKETS = [
    { ja: '豚骨ラーメン', kana: 'とんこつらーめん', en: 'Pork-bone ramen', price: 900, main: true },
    { ja: '醤油ラーメン', kana: 'しょうゆらーめん', en: 'Soy-sauce ramen', price: 850, main: true },
    { ja: '味噌ラーメン', kana: 'みそらーめん', en: 'Miso ramen', price: 950, main: true },
    { ja: '味玉', kana: 'あじたま', en: 'Seasoned egg', price: 150 },
    { ja: '大盛り', kana: 'おおもり', en: 'Large portion', price: 150 },
    { ja: '替え玉', kana: 'かえだま', en: 'Noodle refill', price: 150 },
    { ja: '餃子', kana: 'ぎょうざ', en: 'Gyoza dumplings', price: 350 },
    { ja: 'ビール', kana: 'びーる', en: 'Beer', price: 550 },
  ];

  const TRAIN_FARES = [
    { ja: '東京', kana: 'とうきょう', en: 'Tokyo', price: 1340 },
    { ja: '新宿', kana: 'しんじゅく', en: 'Shinjuku', price: 990 },
    { ja: '横浜', kana: 'よこはま', en: 'Yokohama', price: 1520 },
    { ja: '空港', kana: 'くうこう', en: 'the airport', price: 2200 },
  ];

  return { ROOMS, SHELVES, PATRONS, RAMEN_TICKETS, TRAIN_FARES };
})();
