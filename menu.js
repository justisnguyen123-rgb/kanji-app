(() => {
  const App = window.KanjiApp;
  const MENU_PREFIX = 'kc_menu_';

  // Shop types rotate by date. vertical = traditional お品書き layout with kanji-numeral prices.
  const SHOPS = [
    { id: 'ramen', ja: 'ラーメン屋', en: 'ramen shop', vertical: false, hint: 'Ramen types (豚骨, 醤油, 味噌, 塩), toppings, noodle firmness options, sides such as 餃子 and ご飯, maybe a 替え玉 note.' },
    { id: 'izakaya', ja: '居酒屋', en: 'izakaya', vertical: true, hint: 'Drinks (生ビール, 日本酒, 焼酎, サワー), small plates, grilled and fried dishes, a 〆 section, and an お通し note.' },
    { id: 'teishoku', ja: '定食屋', en: 'set-meal restaurant', vertical: false, hint: '定食 sets with grilled fish, fried dishes and stews, a 日替わり定食, side dishes, and a note such as ご飯大盛り無料.' },
    { id: 'sushi', ja: '寿司屋', en: 'sushi restaurant', vertical: true, hint: 'Nigiri by fish, 軍艦, 巻物, set courses graded 特上/上/並 or 松竹梅, prices per 貫, and お茶.' },
    { id: 'soba', ja: '蕎麦屋', en: 'soba and udon shop', vertical: true, hint: 'Separate 温かい and 冷たい sections, ざる, かけ, 天ぷら, きつね, たぬき, and 大盛り options.' },
    { id: 'kissaten', ja: '喫茶店', en: 'old-style café', vertical: false, hint: 'Coffee and 紅茶 with ホット/アイス, a モーニング set, toast, ナポリタン, sandwiches, パフェ and cake.' },
    { id: 'yakiniku', ja: '焼肉屋', en: 'yakiniku restaurant', vertical: false, hint: 'Beef cuts (カルビ, ロース, ハラミ, 牛タン), ホルモン, 盛り合わせ, sides, rice and soup, prices per 一人前.' },
    { id: 'yakitori', ja: '焼き鳥屋', en: 'yakitori bar', vertical: true, hint: 'Skewers by part (もも, ねぎま, 皮, 砂肝, つくね, 手羽先) with 塩 or タレ, prices per 本, drinks.' },
    { id: 'gyudon', ja: '牛丼屋', en: 'gyūdon chain', vertical: false, hint: '牛丼 sizes (並盛, 大盛, 特盛, 頭の大盛), 定食, toppings (玉子, ねぎ, チーズ), 味噌汁 and side salads.' },
    { id: 'okonomiyaki', ja: 'お好み焼き屋', en: 'okonomiyaki shop', vertical: false, hint: 'お好み焼き (豚玉, 海鮮), モダン焼き, 焼きそば, 鉄板焼き, toppings and drinks.' },
    { id: 'tonkatsu', ja: 'とんかつ屋', en: 'tonkatsu restaurant', vertical: false, hint: 'ロース and ヒレ cutlets, かつ丼, 定食 sets, and a note that rice and cabbage refills are free.' },
    { id: 'kanmi', ja: '甘味処', en: 'traditional sweets café', vertical: true, hint: 'あんみつ, ぜんざい, 団子, 抹茶 sets, seasonal sweets, and tea.' },
  ];

  const SEASONS = [
    { months: [12, 1, 2], name: 'winter', hint: 'hot pots, oysters (牡蠣), oden, yuzu, crab' },
    { months: [3, 4, 5], name: 'spring', hint: 'bamboo shoots (筍), rape blossom (菜の花), sakura sweets, firefly squid' },
    { months: [6, 7, 8], name: 'summer', hint: 'cold noodles (冷やし中華, ざる), shaved ice, eel (鰻), edamame, chilled tofu' },
    { months: [9, 10, 11], name: 'autumn', hint: 'saury (秋刀魚), chestnuts (栗), matsutake, new-crop rice (新米), persimmon' },
  ];

  const str = { type: 'STRING' };
  const PART = {
    type: 'OBJECT',
    properties: { text: str, reading: str, type: { type: 'STRING', enum: ['on', 'kun', 'whole', 'loan', 'kana'] } },
    required: ['text', 'reading', 'type'],
  };
  const LINE_PROPS = { ja: str, kana: str, romaji: str, en: str, parts: { type: 'ARRAY', items: PART }, note_en: str };
  const LINE = { type: 'OBJECT', properties: LINE_PROPS, required: ['ja', 'kana', 'romaji', 'en', 'parts'] };
  const ITEM = {
    type: 'OBJECT',
    properties: { ...LINE_PROPS, price: str, desc_en: str },
    required: ['ja', 'kana', 'romaji', 'en', 'parts', 'price'],
  };
  const MENU_SCHEMA = {
    type: 'OBJECT',
    properties: {
      shop: LINE,
      notices: { type: 'ARRAY', items: LINE },
      sections: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { title: LINE, items: { type: 'ARRAY', items: ITEM } }, required: ['title', 'items'] },
      },
    },
    required: ['shop', 'notices', 'sections'],
  };

  const SYSTEM = `You write realistic menus from Japanese restaurants for an English-speaking learner who is practising reading menus before a trip to Japan.

Write the menu as it would really be printed in Japan: natural item names written the way real shops write them (mostly kanji, with kana and katakana where shops use them), real conventions (prices in 円, 税込 notes, sizes such as 並/大盛, 期間限定, おすすめ marks, ※ notes), and realistic current prices.

For every line (the shop name, section titles, notices and items):
- ja: exactly as printed on the menu.
- kana: the full reading in hiragana and katakana, with no kanji.
- romaji: Hepburn romanisation with macrons for long vowels.
- en: the natural English meaning.
- parts: split ja into consecutive chunks that cover it exactly and in order. Give each kanji its own chunk with the reading it has in this word and its type: "on" (Chinese-derived reading), "kun" (native Japanese reading), "whole" (a whole-word reading such as 海老, 寿司 or 胡瓜 that cannot be split per kanji; keep those kanji together in one chunk), or "loan" (kanji used for a foreign word, such as 炒飯 read チャーハン). Hiragana, katakana, numbers and symbols are chunks of type "kana" whose reading is themselves. Write readings in hiragana, as pronounced in this word, including voicing changes and small っ.
- note_en: one short reading tip when something is notable (voicing change, small っ, unusual reading, mixed on/kun); otherwise an empty string.
Items also have price, written exactly as printed, and desc_en, one sentence describing the dish for a visitor.`;

  // ---- helpers ----

  const toKata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const TYPE_LABEL = { on: 'on', kun: 'kun', whole: 'whole-word', loan: 'loanword' };
  const TYPE_CLASS = { on: 'bd-o', kun: 'bd-k', whole: 'bd-i', loan: 'bd-l' };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function localDate() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function shopForDate(date, offset = 0) {
    const [y, m, d] = date.split('-').map(Number);
    const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    return SHOPS[(dayNumber + offset) % SHOPS.length];
  }

  function seasonFor(date) {
    const month = Number(date.split('-')[1]);
    return SEASONS.find(s => s.months.includes(month));
  }

  function loadCached(date) {
    try {
      const raw = localStorage.getItem(MENU_PREFIX + date);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveCached(date, entry) {
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith(MENU_PREFIX) && k !== MENU_PREFIX + date)
        .forEach(k => localStorage.removeItem(k));
      localStorage.setItem(MENU_PREFIX + date, JSON.stringify(entry));
    } catch (e) { /* storage unavailable: the menu still shows for this visit */ }
  }

  const deckWords = GROUPS.flatMap(g => g.entries.map(e => e[0]));

  function partsCover(line) {
    return Array.isArray(line.parts) && line.parts.length > 0 &&
      line.parts.map(p => p.text).join('') === line.ja;
  }

  // ---- generation ----

  function buildRequest(shop, date) {
    const season = seasonFor(date);
    const prices = shop.vertical
      ? 'This is a traditional, handwritten-style menu: write prices with kanji numerals, for example 八百円 or 千二百円.'
      : 'Write prices with Arabic numerals, for example 980円.';
    return `Write today's menu.
Shop type: ${shop.en} (${shop.ja}). ${shop.hint}
Give the shop a plausible name. Use 3 or 4 sections with 4 to 6 items each, plus 2 to 4 notices that fit the shop (for example 税込価格, お通し, ラストオーダー, 現金のみ, ご飯大盛り無料).
${prices}
Today is ${date}, ${season.name} in Japan: include one or two seasonal items (${season.hint}) marked 季節限定 or 期間限定 where natural.
The learner has studied the words below. Use many of them naturally, but make about a third of the items new vocabulary they have not seen:
${deckWords.join('、')}`;
  }

  async function generate(shop, date) {
    const raw = await Gemini.call(SYSTEM, [{ role: 'user', text: buildRequest(shop, date) }], MENU_SCHEMA, 0.9);
    const menu = Gemini.parseJson(raw, 'sections');
    if (!menu.shop || !menu.shop.ja || !Array.isArray(menu.sections) || !menu.sections.length) {
      throw new Gemini.Error('The menu came back incomplete. Try again.');
    }
    menu.notices = Array.isArray(menu.notices) ? menu.notices.filter(n => n && n.ja) : [];
    menu.sections = menu.sections
      .filter(s => s && s.title && Array.isArray(s.items))
      .map(s => ({ title: s.title, items: s.items.filter(i => i && i.ja) }))
      .filter(s => s.items.length);
    return menu;
  }

  // ---- view ----

  const bodyEl = document.getElementById('menu-body');
  const state = { date: null, entry: null, loading: false, error: '', showKana: false, showEn: false };

  function open() {
    App.showView('menu');
    state.date = localDate();
    state.entry = loadCached(state.date);
    state.error = '';
    render();
    if (!state.entry && Gemini.getKey()) load(0);
  }

  async function load(offset) {
    if (state.loading) return;
    const shop = shopForDate(state.date, offset);
    state.loading = true;
    state.error = '';
    render();
    try {
      const menu = await generate(shop, state.date);
      state.entry = { shopId: shop.id, offset, menu };
      saveCached(state.date, state.entry);
    } catch (err) {
      state.error = err instanceof Gemini.Error ? err.message : 'Something went wrong. Try again.';
    } finally {
      state.loading = false;
      render();
    }
  }

  function render() {
    bodyEl.replaceChildren();

    if (!Gemini.getKey()) {
      const card = el('div', 'pr-card');
      card.append(
        el('p', null, 'Menu of the Day uses your free Gemini key to write a new menu each day. Add your key in Practice with AI first.'),
      );
      const setup = el('button', 'btn btn-primary', 'Set up key');
      setup.addEventListener('click', () => App.openPractice());
      card.append(setup);
      bodyEl.append(card);
      return;
    }

    if (state.loading) {
      const shop = shopForDate(state.date, state.entry ? state.entry.offset + 1 : 0);
      bodyEl.append(el('div', 'menu-status', `Writing today’s menu from a ${shop.en}… this can take 10 to 30 seconds.`));
      return;
    }

    if (state.error) {
      const box = el('div', 'menu-status');
      box.append(el('p', null, state.error));
      const retry = el('button', 'btn btn-primary', 'Try again');
      retry.addEventListener('click', () => load(state.entry ? state.entry.offset + 1 : 0));
      box.append(retry);
      bodyEl.append(box);
      if (!state.entry) return;
    }

    if (!state.entry) return;
    renderMenu();
  }

  function renderMenu() {
    const { menu, shopId } = state.entry;
    const shop = SHOPS.find(s => s.id === shopId) || SHOPS[0];

    const toggles = el('div', 'bubble-actions menu-toggles');
    const kanaBtn = el('button', `chip${state.showKana ? ' on' : ''}`, 'Readings');
    kanaBtn.addEventListener('click', () => { state.showKana = !state.showKana; render(); });
    toggles.append(kanaBtn);
    if (!shop.vertical) {
      const enBtn = el('button', `chip${state.showEn ? ' on' : ''}`, 'English');
      enBtn.addEventListener('click', () => { state.showEn = !state.showEn; render(); });
      toggles.append(enBtn);
    }
    toggles.append(el('span', 'menu-hint', 'Tap anything to read it'));

    const paper = el('div', `menu-paper${shop.vertical ? ' vertical' : ''}`);
    const shopName = el('div', 'menu-shop tappable');
    shopName.append(lineText(menu.shop));
    shopName.addEventListener('click', () => openSheet(menu.shop));
    paper.append(el('div', 'menu-shop-type', `${shop.en} · ${state.date}`), shopName);

    menu.sections.forEach(section => {
      const sec = el('div', 'menu-section');
      const title = el('div', 'menu-section-title tappable');
      title.append(lineText(section.title));
      title.addEventListener('click', () => openSheet(section.title));
      sec.append(title);
      sec.append(shop.vertical ? verticalItems(section.items) : horizontalItems(section.items));
      paper.append(sec);
    });

    if (menu.notices.length) {
      const notes = el('div', 'menu-notices');
      menu.notices.forEach(n => {
        const note = el('div', 'menu-notice tappable');
        note.append(lineText(n));
        note.addEventListener('click', () => openSheet(n));
        notes.append(note);
      });
      paper.append(notes);
    }

    const another = el('button', 'btn menu-another', 'Try another shop today');
    another.addEventListener('click', () => load(state.entry.offset + 1));

    bodyEl.append(toggles, paper, another);
  }

  // Item name, with furigana over each kanji chunk when readings are on.
  function lineText(line) {
    const span = el('span', 'menu-text');
    if (!state.showKana) {
      span.textContent = line.ja;
      return span;
    }
    if (!partsCover(line)) {
      const ruby = el('ruby');
      ruby.append(line.ja, el('rt', null, line.kana || ''));
      span.append(ruby);
      return span;
    }
    line.parts.forEach(p => {
      if (p.type === 'kana' || !p.reading || p.reading === p.text) {
        span.append(p.text);
      } else {
        const ruby = el('ruby');
        ruby.append(p.text, el('rt', null, p.reading));
        span.append(ruby);
      }
    });
    return span;
  }

  function horizontalItems(items) {
    const list = el('div', 'menu-items');
    items.forEach(item => {
      const row = el('div', 'menu-item tappable');
      const main = el('div', 'menu-item-main');
      main.append(el('span', 'menu-item-name'), el('span', 'menu-leader'), el('span', 'menu-price', item.price || ''));
      main.firstChild.append(lineText(item));
      row.append(main);
      if (state.showEn) row.append(el('div', 'menu-item-en', item.en || ''));
      row.addEventListener('click', () => openSheet(item));
      list.append(row);
    });
    return list;
  }

  function verticalItems(items) {
    const board = el('div', 'menu-board');
    items.forEach(item => {
      const col = el('div', 'menu-vitem tappable');
      col.setAttribute('role', 'button');
      col.tabIndex = 0;
      const name = el('span', 'menu-item-name');
      name.append(lineText(item));
      const price = el('span', 'menu-price');
      (item.price || '').split(/(\d+)/).forEach(chunk => {
        if (/^\d+$/.test(chunk)) price.append(el('span', 'tcy', chunk));
        else if (chunk) price.append(chunk);
      });
      col.append(name, el('span', 'menu-vspacer'), price);
      col.addEventListener('click', () => openSheet(item));
      board.append(col);
    });
    return board;
  }

  // ---- detail sheet ----

  let sheetEl = null;

  function closeSheet() {
    if (sheetEl) sheetEl.remove();
    sheetEl = null;
  }

  function aloneLine(ch) {
    const d = typeof KANJI !== 'undefined' ? KANJI[ch] : null;
    if (!d) return null;
    const [on, kun, meaning] = d;
    const bits = [];
    if (on) bits.push(`on ${on}`);
    if (kun) bits.push(`kun ${kun}`);
    bits.push(meaning);
    return `${ch} alone · ${bits.join(' · ')}`;
  }

  function openSheet(line) {
    closeSheet();
    sheetEl = el('div', 'sheet-backdrop');
    sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeSheet(); });

    const sheet = el('div', 'sheet');
    const close = el('button', 'btn btn-small sheet-close', 'Close');
    close.addEventListener('click', closeSheet);

    const head = el('div', 'sheet-head');
    head.append(el('div', 'sheet-ja', line.ja), close);
    sheet.append(head);

    const reading = el('div', 'card-reading sheet-reading');
    reading.append(el('span', 'kana', line.kana || ''), el('span', 'romaji', line.romaji || ''));
    sheet.append(reading);

    const meaning = el('div', 'sheet-en', line.en || '');
    if (line.price) meaning.append(el('span', 'sheet-price', ` · ${line.price}`));
    sheet.append(meaning);
    if (line.desc_en) sheet.append(el('div', 'feedback-why', line.desc_en));

    const kanjiParts = partsCover(line) ? line.parts.filter(p => p.type !== 'kana') : [];
    if (kanjiParts.length) {
      sheet.append(el('div', 'pattern-tag', kanjiParts.map(p => TYPE_LABEL[p.type] || p.type).join(' + ')));
      const list = el('div', 'breakdown');
      kanjiParts.forEach(p => {
        const row = el('div', 'bd-row');
        const top = el('div', 'bd-head');
        top.append(
          el('span', 'bd-kanji', p.text),
          el('span', 'bd-arrow', '→'),
          el('span', 'bd-used', p.type === 'on' ? toKata(p.reading) : p.reading),
          el('span', `bd-type ${TYPE_CLASS[p.type] || ''}`, TYPE_LABEL[p.type] || p.type),
        );
        row.append(top);
        [...p.text].forEach(ch => {
          const alone = aloneLine(ch);
          if (alone) row.append(el('div', 'bd-alone', alone));
        });
        list.append(row);
      });
      sheet.append(list);
    }

    if (line.note_en) sheet.append(el('div', 'rule-note', line.note_en));

    const known = deckWords.filter(w => line.ja.includes(w) && (w.length > 1 || w === line.ja));
    if (known.length) {
      const exact = known.includes(line.ja);
      sheet.append(el('div', 'sheet-deck', exact ? 'In your decks' : `Words from your decks: ${known.join(' · ')}`));
    }

    if (App.canSpeak && line.kana) {
      const listen = el('button', 'chip', 'Listen');
      listen.addEventListener('click', () => App.speak(line.kana));
      sheet.append(listen);
    }

    sheetEl.append(sheet);
    document.body.append(sheetEl);
  }

  document.getElementById('btn-menu-back').addEventListener('click', () => {
    closeSheet();
    App.showView('home');
  });

  App.openMenu = open;
})();
