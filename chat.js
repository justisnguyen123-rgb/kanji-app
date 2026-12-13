(() => {
  const App = window.KanjiApp;

  const LEVEL_STORE = 'kc_level';
  const SURPRISE_STORE = 'kc_surprises';

  // How many of a scenario's twists the AI brings into one conversation.
  const SURPRISES = {
    off: { label: 'Off', count: 0 },
    some: { label: 'Some', count: 1 },
    lots: { label: 'Lots', count: 2 },
  };
  const MODE_STORE = 'kc_reply_mode';
  const INPUT_STORE = 'kc_input_lang';
  const LEGACY_ROMAJI_STORE = 'kc_romaji';

  const INPUT_LANGS = { ja: '日本語', romaji: 'Romaji', en: 'English' };

  const LEVELS = {
    beginner: {
      label: 'Beginner',
      prompt: 'Beginner (about JLPT N5). Use very short, simple sentences and common vocabulary. At most one short sentence plus one short question per turn.',
      lines: '1-2 short sentences',
    },
    intermediate: {
      label: 'Intermediate',
      prompt: 'Intermediate (about JLPT N4-N3). Use natural staff speech with some variety.',
      lines: '1-3 sentences',
    },
  };

  const FIRST_TURN = 'Begin the scene now with your first line in character, and fill the briefing. There is no learner message yet, so correction.needed must be false.';
  const SUMMARY_PROMPT = 'The practice is over. Ignore the role-play fields and fill the summary schema instead: briefly say how I did, including how I handled any problems or surprises that came up, what went well, what to review (with the better Japanese), and the useful new words from this conversation.';

  const str = { type: 'STRING' };

  const TURN_SCHEMA = {
    type: 'OBJECT',
    properties: {
      reply_ja: str,
      reply_kana: str,
      reply_en: str,
      correction: {
        type: 'OBJECT',
        properties: {
          needed: { type: 'BOOLEAN' },
          better_ja: str,
          better_kana: str,
          explanation_en: str,
        },
        required: ['needed'],
      },
      choices: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { ja: str, kana: str, en: str, natural: { type: 'BOOLEAN' }, issue_en: str },
          required: ['ja', 'kana', 'en', 'natural'],
        },
      },
      tiles: { type: 'ARRAY', items: str },
      decoy_tiles: { type: 'ARRAY', items: str },
      scene_finished: { type: 'BOOLEAN' },
      briefing: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { ja: str, kana: str, en: str, speaker: { type: 'STRING', enum: ['staff', 'you'] } },
          required: ['ja', 'kana', 'en', 'speaker'],
        },
      },
    },
    required: ['reply_ja', 'reply_kana', 'reply_en', 'correction', 'choices', 'tiles', 'decoy_tiles'],
  };

  const SUMMARY_SCHEMA = {
    type: 'OBJECT',
    properties: {
      summary_en: str,
      went_well: { type: 'ARRAY', items: str },
      to_review: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { ja: str, kana: str, en: str, note: str } },
      },
      new_words: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { ja: str, kana: str, en: str } },
      },
    },
    required: ['summary_en', 'went_well', 'to_review', 'new_words'],
  };

  // ---- helpers ----

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function load(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  const bodyEl = document.getElementById('practice-body');
  const titleEl = document.getElementById('practice-title');
  const backBtn = document.getElementById('btn-practice-back');

  let chat = null;

  function buildSystemPrompt(scenario, levelKey, setup, twists) {
    const level = LEVELS[levelKey];
    const setupBlock = setup ? `LEARNER'S SITUATION (the learner can see this): ${setup}\n` : '';
    const twistBlock = twists.length
      ? `\nREAL LIFE IS NOT ALWAYS SMOOTH. During this conversation, bring in ${twists.length === 1 ? 'this realistic problem' : 'these realistic problems, one at a time,'} at a natural moment. Only use it in your very first line if it naturally belongs there (for example the restaurant is full). Adapt the details to the learner's situation:\n${twists.map(t => `- ${t}`).join('\n')}\nReact the way real staff in Japan would: apologise politely (for example 申し訳ございません), explain briefly, and offer realistic alternatives. Let the learner work out what to do; do not solve it for them. Never say the problem was planned.\n`
      : '\nThis time everything goes smoothly: no problems or surprises.\n';
    const vocab = scenario.vocab.map(w => {
      const card = App.wordMap[w];
      return card ? `${w} (${card.kana}) = ${card.meaning}` : w;
    }).join('\n');
    const vocabBlock = vocab
      ? `\nTARGET VOCABULARY the learner is studying. Use some of it naturally when it fits; never list it:\n${vocab}\n`
      : '';
    const focusBlock = scenario.focus
      ? `\nKEY EXPRESSIONS typical of this situation. Work several of them in naturally:\n${scenario.focus}\n`
      : '';

    return `You are a role-play partner helping an English-speaking learner get used to the everyday conversations a traveller has in Japan.

SCENE: ${scenario.setting}
LEARNER'S GOAL: ${scenario.goal}
${setupBlock}YOUR ROLE: ${scenario.role}. Stay in character and speak the natural, polite Japanese that this person really uses with customers or visitors in Japan, including the standard set phrases of the situation.

LEVEL: ${level.prompt}
${twistBlock}${vocabBlock}${focusBlock}
RULES
- Keep each of your lines to ${level.lines}. Ask only one thing at a time.
- reply_ja: normal Japanese with kanji where natural. reply_kana: the complete reading in kana only (no kanji, no romaji). reply_en: a natural English translation.
- Look at the learner's latest message. If it is natural Japanese for the situation, set correction.needed to false and leave the other correction fields as empty strings. If it has mistakes, is unnatural, or is written in English or romaji, set correction.needed to true, give better_ja (what they should have said), better_kana, and explanation_en (one or two short sentences). When the problem involves a kanji reading, an on/kun choice, a counter or a sound change, say so briefly. Do not be pedantic about small style points.
- Messages written only in kana are fine; never correct a learner just for not using kanji.
- Do not stop the scene to correct. Correct in the correction fields and carry on as staff in the same turn.
- choices: exactly 3 things the learner could say next in reply to your line, suited to their level. Exactly one has natural=true: a natural, correct reply. The other two each contain one typical learner mistake (wrong particle, wrong counter or reading, wrong politeness level, or an answer that does not fit the question), with natural=false and issue_en explaining that mistake in one short sentence. Leave issue_en empty for the natural one. ja uses kanji where natural; kana is its full reading; en is the English meaning.
- tiles: the natural choice's ja split into 3 to 7 chunks in the correct order, with particles as their own chunks (for example 「生ビール」「を」「二杯」「お願いします」). Joining the tiles must give exactly the natural choice's ja without the final 。. decoy_tiles: 2 plausible wrong chunks, such as a wrong particle or a wrong counter.
- scene_finished: true only when the learner's goal is complete and you have given a natural closing line.
- The learner may reply in English or romaji when they cannot type Japanese. Treat it as what they meant to say: answer in character in Japanese and carry the conversation forward as if they had said it in Japanese. Set correction.needed to true and put how to say it in natural Japanese in better_ja and better_kana, with explanation_en as one short tip (leave it empty if there is nothing to add).
- briefing: only in your very first turn, give 5 to 7 key phrases typical of this situation, mixing what the ${scenario.role} says (speaker "staff") and what the learner will need to say (speaker "you"), each with ja, kana and en. In every later turn, return an empty briefing array.
- Never break character except through the correction, choices and briefing fields.
- When the learner says the practice is over, ignore the role-play fields and fill the summary schema instead.`;
  }

  // ---- menu screens ----

  function renderMenu() {
    chat = null;
    Voice.stop();
    titleEl.textContent = 'Practice with AI';
    bodyEl.replaceChildren();

    if (!Gemini.getKey()) {
      bodyEl.append(setupCard());
      return;
    }

    bodyEl.append(dailyCard(), settingsCard());

    SCENARIO_CATEGORIES.forEach(category => {
      const inCategory = SCENARIOS.filter(s => s.category === category.id);
      if (!inCategory.length) return;
      bodyEl.append(el('h2', 'pr-heading', category.name));
      const list = el('div', 'group-list');
      inCategory.forEach(scenario => {
        const card = el('div', 'group-card');
        const info = el('div', 'group-card-info');
        info.append(el('div', 'group-card-name', scenario.title), el('div', 'group-card-desc', scenario.blurb));
        const start = el('button', 'btn btn-learn-inline', 'Start');
        start.addEventListener('click', () => startScenario(scenario));
        card.append(info, start);
        list.append(card);
      });
      bodyEl.append(list);
    });
  }

  // Conversation of the Day: the scenario list order is the rotation. "Another" steps through it for today.
  let dailyOffset = 0;

  function scenarioForToday() {
    return SCENARIOS[(App.today().dayNumber + dailyOffset) % SCENARIOS.length];
  }

  function dailyCard() {
    const scenario = scenarioForToday();
    const category = SCENARIO_CATEGORIES.find(c => c.id === scenario.category);

    const card = el('div', 'pr-card daily-card');
    card.append(
      el('div', 'daily-label', `Conversation of the Day · ${category ? category.name : ''}`),
      el('div', 'daily-title', scenario.title),
      el('div', 'group-card-desc', scenario.goal),
    );

    const row = el('div', 'tile-controls');
    const start = el('button', 'btn btn-primary', 'Start');
    start.addEventListener('click', () => startScenario(scenario));
    const another = el('button', 'btn', 'Another situation');
    another.addEventListener('click', () => { dailyOffset += 1; renderMenu(); });
    row.append(start, another);
    card.append(row);
    return card;
  }

  function setupCard() {
    const card = el('div', 'pr-card');
    card.append(el('h2', 'pr-heading', 'Connect a free Gemini key'));

    const steps = el('ol', 'pr-steps');
    const step1 = el('li');
    const link = el('a', null, 'aistudio.google.com/apikey');
    link.href = 'https://aistudio.google.com/apikey';
    link.target = '_blank';
    link.rel = 'noopener';
    step1.append('Open ', link, ' and create an API key (free, no payment needed).');
    steps.append(step1, el('li', null, 'Paste it below. It is saved only in this browser on this device.'));
    card.append(steps);

    const input = el('input', 'pr-input');
    input.type = 'password';
    input.placeholder = 'Paste API key';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.autocapitalize = 'off';

    const msg = el('div', 'pr-msg');
    const saveBtn = el('button', 'btn btn-primary', 'Save key');
    saveBtn.addEventListener('click', () => {
      const value = input.value.trim();
      if (value.length < 20 || /\s/.test(value)) {
        msg.textContent = 'That does not look like an API key. Copy the whole key with no spaces.';
        return;
      }
      if (!Gemini.setKey(value)) {
        msg.textContent = 'Could not save the key: this browser is blocking storage.';
        return;
      }
      renderMenu();
    });

    card.append(input, saveBtn, msg);
    card.append(el('p', 'pr-fine', 'Privacy: on the free tier, Google may use your chats to improve its products, so do not type personal details. The key is sent only to Google, never to this site.'));
    return card;
  }

  function settingsCard() {
    const card = el('div', 'pr-card');

    const levelRow = el('div', 'pr-row');
    levelRow.append(el('span', 'pr-label', 'Level'));
    const seg = el('div', 'pr-seg');
    const current = load(LEVEL_STORE, 'beginner');
    Object.entries(LEVELS).forEach(([key, level]) => {
      const btn = el('button', `btn pr-seg-btn${key === current ? ' active' : ''}`, level.label);
      btn.addEventListener('click', () => {
        save(LEVEL_STORE, key);
        seg.querySelectorAll('.pr-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
      seg.append(btn);
    });
    levelRow.append(seg);

    const surpriseRow = el('div', 'pr-row');
    surpriseRow.append(el('span', 'pr-label', 'Surprises'));
    const surpriseSeg = el('div', 'pr-seg');
    const currentSurprise = surpriseLevel();
    Object.entries(SURPRISES).forEach(([key, opt]) => {
      const btn = el('button', `btn pr-seg-btn${key === currentSurprise ? ' active' : ''}`, opt.label);
      btn.addEventListener('click', () => {
        save(SURPRISE_STORE, key);
        surpriseSeg.querySelectorAll('.pr-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
      surpriseSeg.append(btn);
    });
    surpriseRow.append(surpriseSeg);

    const modelRow = el('div', 'pr-row');
    modelRow.append(el('span', 'pr-label', 'Model'));
    const select = el('select', 'pr-select');
    const savedModel = Gemini.getModel();
    Gemini.MODELS.forEach(m => {
      const opt = el('option', null, m.label);
      opt.value = m.id;
      opt.selected = m.id === savedModel;
      select.append(opt);
    });
    select.addEventListener('change', () => Gemini.setModel(select.value));
    modelRow.append(select);

    const keyRow = el('div', 'pr-row');
    keyRow.append(el('span', 'pr-label', 'API key saved on this device'));
    const remove = el('button', 'btn', 'Remove key');
    remove.addEventListener('click', () => {
      if (confirm('Remove the saved API key from this device?')) {
        Gemini.clearKey();
        renderMenu();
      }
    });
    keyRow.append(remove);

    const voiceRow = el('div', 'pr-row');
    voiceRow.append(el('span', 'pr-label', 'Listen voice'));
    const voiceBtn = el('button', 'btn', 'Voice settings');
    voiceBtn.addEventListener('click', () => Voice.openSettings('practice'));
    voiceRow.append(voiceBtn);

    card.append(levelRow, surpriseRow, modelRow, voiceRow, keyRow);
    return card;
  }

  function surpriseLevel() {
    const saved = load(SURPRISE_STORE, 'some');
    return SURPRISES[saved] ? saved : 'some';
  }

  // ---- chat screen ----

  const MODES = { choose: 'Choose', build: 'Build', type: 'Type' };

  function startScenario(scenario) {
    const level = load(LEVEL_STORE, 'beginner');
    const setups = scenario.setups || [];
    const setup = setups.length ? setups[Math.floor(Math.random() * setups.length)] : '';
    const twists = shuffled(scenario.twists || []).slice(0, SURPRISES[surpriseLevel()].count);
    chat = {
      scenario,
      level,
      setup,
      system: buildSystemPrompt(scenario, level, setup, twists),
      history: [],
      busy: false,
      lastTurn: null,
      draft: '',
      briefed: false,
      ended: false,
    };
    renderChat();
    sendTurn(FIRST_TURN, true);
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function shuffled(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function naturalChoice(turn) {
    const choices = turn && Array.isArray(turn.choices) ? turn.choices : [];
    return choices.find(c => c.natural) || null;
  }

  function currentMode() {
    const mode = load(MODE_STORE, 'choose');
    return MODES[mode] ? mode : 'choose';
  }

  function renderChat() {
    titleEl.textContent = chat.scenario.title;
    bodyEl.replaceChildren();

    const wrap = el('div', 'chat-wrap');
    const goal = el('div', 'chat-goal');
    goal.append(el('b', null, 'Goal: '), chat.scenario.goal);
    if (chat.setup) {
      const situation = el('div', 'chat-situation');
      situation.append(el('b', null, 'Your situation: '), chat.setup);
      goal.append(situation);
    }

    chat.log = el('div', 'chat-log');

    const actions = el('div', 'chat-actions');
    chat.modeSeg = el('div', 'pr-seg');
    Object.entries(MODES).forEach(([key, label]) => {
      const btn = el('button', 'btn btn-small pr-seg-btn', label);
      btn.dataset.mode = key;
      btn.addEventListener('click', () => {
        save(MODE_STORE, key);
        renderComposer();
      });
      chat.modeSeg.append(btn);
    });
    chat.hintBtn = el('button', 'btn btn-small', 'Hint');
    chat.hintBtn.addEventListener('click', showHint);
    chat.finishBtn = el('button', 'btn btn-small', 'Finish');
    chat.finishBtn.addEventListener('click', finish);
    actions.append(chat.modeSeg, el('span', 'chat-spacer'), chat.hintBtn, chat.finishBtn);

    chat.composer = el('div', 'composer');

    wrap.append(goal, chat.log, actions, chat.composer);
    bodyEl.append(wrap);
    renderComposer();
  }

  function setBusy(busy) {
    chat.busy = busy;
    [chat.hintBtn, chat.finishBtn].forEach(b => { b.disabled = busy || chat.ended; });
    renderComposer();
  }

  // ---- composer: Choose / Build / Type ----

  function renderComposer() {
    const mode = currentMode();
    chat.modeSeg.querySelectorAll('.pr-seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    chat.composer.replaceChildren();
    if (chat.ended) return;
    if (mode === 'type') { renderType(); return; }
    if (chat.busy || !chat.lastTurn) {
      chat.composer.append(el('div', 'composer-empty', 'Waiting for the staff…'));
      return;
    }
    if (mode === 'choose') renderChoose(); else renderBuild();
  }

  function renderChoose() {
    const turn = chat.lastTurn;
    const choices = Array.isArray(turn.choices) ? turn.choices : [];
    if (!choices.length) {
      chat.composer.append(el('div', 'composer-empty', 'No suggested replies for this line. Try Build or Type.'));
      return;
    }
    if (!turn._order) turn._order = shuffled(choices.map((_, i) => i));
    if (!turn._wrong) turn._wrong = new Set();

    const list = el('div', 'choice-list');
    const toggles = el('div', 'bubble-actions');
    const kanaBtn = el('button', 'chip', 'Readings');
    kanaBtn.addEventListener('click', () => list.classList.toggle('show-kana'));
    const enBtn = el('button', 'chip', 'English');
    enBtn.addEventListener('click', () => list.classList.toggle('show-en'));
    toggles.append(kanaBtn, enBtn);

    turn._order.forEach(i => {
      const c = choices[i];
      const btn = el('button', 'choice');
      btn.append(el('div', 'choice-ja', c.ja), el('div', 'choice-kana', c.kana || ''), el('div', 'choice-en', c.en || ''));
      if (turn._wrong.has(i)) {
        btn.classList.add('wrong');
        btn.append(el('div', 'choice-issue', c.issue_en || 'Not quite natural here.'));
      }
      btn.addEventListener('click', () => {
        if (c.natural) {
          sendTurn(c.ja, false);
        } else {
          turn._wrong.add(i);
          renderComposer();
        }
      });
      list.append(btn);
    });

    chat.composer.append(toggles, list);
  }

  function renderBuild() {
    const turn = chat.lastTurn;
    const tiles = Array.isArray(turn.tiles) ? turn.tiles.filter(Boolean) : [];
    if (!tiles.length) {
      chat.composer.append(el('div', 'composer-empty', 'No tiles for this line. Try Choose or Type.'));
      return;
    }
    if (!turn._build) {
      const decoys = Array.isArray(turn.decoy_tiles) ? turn.decoy_tiles.filter(Boolean) : [];
      const pool = [
        ...tiles.map((text, i) => ({ id: `t${i}`, text })),
        ...decoys.map((text, i) => ({ id: `d${i}`, text })),
      ];
      turn._build = { pool: shuffled(pool), picked: [], status: '' };
    }
    const st = turn._build;
    const expected = tiles.join('');
    const assembled = st.picked.map(t => t.text).join('');

    const answer = el('div', 'tile-answer');
    if (!st.picked.length) answer.append(el('span', 'tile-placeholder', 'Tap tiles in order'));
    st.picked.forEach(tile => {
      const b = el('button', 'tile picked', tile.text);
      b.addEventListener('click', () => {
        st.picked = st.picked.filter(t => t !== tile);
        st.status = '';
        renderComposer();
      });
      answer.append(b);
    });

    const pool = el('div', 'tile-pool');
    st.pool.filter(t => !st.picked.includes(t)).forEach(tile => {
      const b = el('button', 'tile', tile.text);
      b.addEventListener('click', () => {
        st.picked.push(tile);
        st.status = '';
        renderComposer();
      });
      pool.append(b);
    });

    const controls = el('div', 'tile-controls');
    const check = el('button', 'btn btn-primary btn-small', 'Check');
    check.disabled = !st.picked.length;
    check.addEventListener('click', () => {
      if (assembled === expected) {
        const nat = naturalChoice(turn);
        sendTurn(nat ? nat.ja : `${expected}。`, false);
      } else {
        st.status = 'wrong';
        renderComposer();
      }
    });
    const clear = el('button', 'btn btn-small', 'Clear');
    clear.addEventListener('click', () => { st.picked = []; st.status = ''; renderComposer(); });
    controls.append(check, clear);

    chat.composer.append(answer, pool, controls);

    if (st.status === 'wrong') {
      const msg = el('div', 'tile-msg');
      msg.append(el('div', null, 'Not the expected order. Japanese word order can vary, so you can send it and let the staff judge.'));
      const row = el('div', 'tile-controls');
      const sendAnyway = el('button', 'btn btn-small', 'Send anyway');
      sendAnyway.addEventListener('click', () => sendTurn(`${assembled}。`, false));
      const show = el('button', 'btn btn-small', 'Show answer');
      show.addEventListener('click', () => { st.status = 'answer'; renderComposer(); });
      row.append(sendAnyway, show);
      msg.append(row);
      chat.composer.append(msg);
    }

    if (st.status === 'answer') {
      const nat = naturalChoice(turn);
      const msg = el('div', 'tile-msg');
      msg.append(el('div', 'choice-ja', tiles.join(' · ')));
      if (nat && nat.kana) msg.append(el('div', 'feedback-kana', nat.kana));
      if (nat && nat.en) msg.append(el('div', 'feedback-why', nat.en));
      chat.composer.append(msg);
    }
  }

  function inputLang() {
    const saved = load(INPUT_STORE, '');
    if (INPUT_LANGS[saved]) return saved;
    return load(LEGACY_ROMAJI_STORE, '1') === '0' ? 'ja' : 'romaji';
  }

  const PLACEHOLDERS = {
    ja: '日本語で話してみましょう',
    romaji: 'Type romaji: sumimasen',
    en: 'Type in English: Two people, please',
  };

  function renderType() {
    const lang = inputLang();
    const romajiOn = lang === 'romaji';

    const langSeg = el('div', 'pr-seg lang-seg');
    Object.entries(INPUT_LANGS).forEach(([key, label]) => {
      const btn = el('button', `btn btn-small pr-seg-btn${key === lang ? ' active' : ''}`, label);
      btn.addEventListener('click', () => { save(INPUT_STORE, key); renderComposer(); });
      langSeg.append(btn);
    });

    const input = el('textarea', 'chat-textarea');
    input.rows = 1;
    input.value = chat.draft;
    input.disabled = chat.busy;
    input.placeholder = PLACEHOLDERS[lang];
    input.autocapitalize = lang === 'en' ? 'sentences' : 'off';
    input.spellcheck = lang === 'en';
    input.setAttribute('enterkeyhint', 'send');

    const preview = el('div', 'romaji-preview');
    const updatePreview = () => {
      preview.textContent = romajiOn && /[a-z]/i.test(chat.draft) ? `→ ${romajiToKana(chat.draft)}` : '';
    };
    input.addEventListener('input', () => { chat.draft = input.value; updatePreview(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        submit();
      }
    });
    updatePreview();

    const row = el('div', 'chat-input');
    row.append(input);
    if (SR) {
      const mic = el('button', 'btn btn-mic', 'Mic');
      mic.disabled = chat.busy;
      mic.addEventListener('click', () => listen(mic));
      row.append(mic);
    }
    const send = el('button', 'btn btn-primary', 'Send');
    send.disabled = chat.busy;
    send.addEventListener('click', submit);
    row.append(send);

    chat.composer.append(langSeg, row, preview);
    if (romajiOn) chat.composer.append(el('div', 'romaji-help', 'Particles: ha → は, wo → を, he → へ. CAPITALS → katakana (BI-RU → ビール). n\' or nn → ん.'));
    if (lang === 'en') chat.composer.append(el('div', 'romaji-help', 'The staff will carry on as if you said it in Japanese, and show you how to say it.'));
  }

  function scrollDown() {
    chat.log.scrollTop = chat.log.scrollHeight;
  }

  function addUser(text, lang) {
    const bubble = el('div', 'bubble user');
    bubble.dataset.lang = lang;
    bubble.append(el('div', 'bubble-text', text));
    chat.log.append(bubble);
    scrollDown();
    return bubble;
  }

  function listenButton(kana) {
    if (!App.canSpeak || !kana) return null;
    const btn = el('button', 'chip', 'Listen');
    btn.addEventListener('click', () => App.speak(kana));
    return btn;
  }

  function addStaff(turn) {
    const bubble = el('div', 'bubble staff');
    bubble.append(el('div', 'bubble-text', turn.reply_ja));

    const reveals = el('div', 'bubble-reveals');
    const kana = el('div', 'reveal', turn.reply_kana || '');
    const en = el('div', 'reveal', turn.reply_en || '');
    kana.hidden = true;
    en.hidden = true;

    const row = el('div', 'bubble-actions');
    const kanaBtn = el('button', 'chip', 'Reading');
    kanaBtn.addEventListener('click', () => { kana.hidden = !kana.hidden; });
    const enBtn = el('button', 'chip', 'English');
    enBtn.addEventListener('click', () => { en.hidden = !en.hidden; });
    row.append(kanaBtn, enBtn);
    const listen = listenButton(turn.reply_kana);
    if (listen) row.append(listen);

    reveals.append(kana, en);
    bubble.append(row, reveals);
    chat.log.append(bubble);
    scrollDown();
  }

  function addFeedback(userBubble, correction) {
    const box = el('div', 'feedback');
    if (correction && correction.needed) {
      box.classList.add('needs-fix');
      const better = el('div', 'feedback-better');
      const label = userBubble.dataset.lang === 'en' ? 'In Japanese: ' : 'Better: ';
      better.append(el('b', null, label), correction.better_ja || '');
      box.append(better);
      if (correction.better_kana) box.append(el('div', 'feedback-kana', correction.better_kana));
      if (correction.explanation_en) box.append(el('div', 'feedback-why', correction.explanation_en));
      const listen = listenButton(correction.better_kana);
      if (listen) box.append(listen);
    } else {
      box.append(el('div', 'feedback-ok', 'Sounds natural.'));
    }
    userBubble.append(box);
    scrollDown();
  }

  function addNotice(text, retry) {
    const note = el('div', 'bubble notice', text);
    if (retry) {
      const btn = el('button', 'chip', 'Retry');
      btn.addEventListener('click', () => { note.remove(); retry(); });
      note.append(btn);
    }
    chat.log.append(note);
    scrollDown();
    return note;
  }

  function addTyping() {
    const typing = el('div', 'bubble staff typing', '…');
    chat.log.append(typing);
    scrollDown();
    return typing;
  }

  function addBriefing(phrases) {
    const card = el('details', 'bubble briefing');
    card.open = true;
    card.append(el('summary', null, 'Key phrases for this situation'));
    phrases.forEach(p => {
      const row = el('div', 'briefing-row');
      const top = el('div', 'briefing-top');
      top.append(
        el('span', `briefing-speaker ${p.speaker === 'you' ? 'you' : 'staff'}`, p.speaker === 'you' ? 'You' : 'Staff'),
        el('span', 'briefing-ja', p.ja),
      );
      const reveal = el('div', 'reveal', `${p.kana} · ${p.en}`);
      reveal.hidden = true;
      top.addEventListener('click', () => { reveal.hidden = !reveal.hidden; });
      row.append(top, reveal);
      const speakBtn = listenButton(p.kana);
      if (speakBtn) row.append(speakBtn);
      card.append(row);
    });
    card.append(el('div', 'romaji-help', 'Tap a phrase for its reading and meaning.'));
    chat.log.append(card);
    scrollDown();
  }

  async function sendTurn(text, hidden, lang = 'ja', draft = text) {
    if (chat.busy) return;
    setBusy(true);
    const userBubble = hidden ? null : addUser(text, lang);
    chat.history.push({ role: 'user', text });
    const typing = addTyping();

    try {
      const raw = await Gemini.call(chat.system, chat.history, TURN_SCHEMA);
      const turn = Gemini.parseJson(raw, 'reply_ja');
      chat.history.push({ role: 'model', text: raw });
      typing.remove();
      if (userBubble) addFeedback(userBubble, turn.correction);
      if (Array.isArray(turn.briefing) && turn.briefing.length && !chat.briefed) {
        chat.briefed = true;
        addBriefing(turn.briefing.filter(p => p && p.ja));
      }
      addStaff(turn);
      chat.lastTurn = turn;
      if (turn.scene_finished) addNotice('Scene complete. Tap "Finish" for your review, or keep chatting.');
    } catch (err) {
      typing.remove();
      chat.history.pop();
      if (userBubble) {
        userBubble.remove();
        if (currentMode() === 'type') chat.draft = draft;
      }
      const message = err instanceof Gemini.Error ? err.message : 'Something went wrong. Try again.';
      addNotice(message, hidden ? () => sendTurn(text, true) : null);
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    if (!chat || chat.busy || chat.ended) return;
    const lang = inputLang();
    const draft = chat.draft;
    const text = (lang === 'romaji' ? romajiToKana(draft) : draft).trim();
    if (!text) return;
    chat.draft = '';
    sendTurn(text, false, lang, draft);
  }

  function showHint() {
    const hint = naturalChoice(chat.lastTurn);
    if (!hint) {
      addNotice('No hint yet. Wait for the staff to speak first.');
      return;
    }
    const bubble = el('div', 'bubble hint');
    bubble.append(el('div', 'bubble-text', `Try: ${hint.ja}`));
    if (hint.kana) bubble.append(el('div', 'feedback-kana', hint.kana));
    if (hint.en) bubble.append(el('div', 'feedback-why', hint.en));
    const speakBtn = listenButton(hint.kana);
    if (speakBtn) bubble.append(speakBtn);
    chat.log.append(bubble);
    scrollDown();
  }

  function listen(micBtn) {
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'ja-JP';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    micBtn.classList.add('active');
    rec.onresult = e => {
      const heard = e.results[0][0].transcript;
      chat.draft = (chat.draft ? chat.draft + ' ' : '') + heard;
      renderComposer();
    };
    rec.onerror = () => addNotice('The microphone did not work. Check the browser has permission to use it.');
    rec.onend = () => micBtn.classList.remove('active');
    try { rec.start(); } catch (e) { micBtn.classList.remove('active'); }
  }

  async function finish() {
    if (!chat || chat.busy || chat.ended) return;
    setBusy(true);
    const typing = addTyping();
    try {
      const raw = await Gemini.call(chat.system, [...chat.history, { role: 'user', text: SUMMARY_PROMPT }], SUMMARY_SCHEMA);
      const summary = Gemini.parseJson(raw, 'summary_en');
      typing.remove();
      chat.ended = true;
      renderSummary(summary);
    } catch (err) {
      typing.remove();
      addNotice(err instanceof Gemini.Error ? err.message : 'Could not make the summary. Try again.', finish);
    } finally {
      setBusy(false);
    }
  }

  function renderSummary(summary) {
    const card = el('div', 'bubble summary');
    card.append(el('h3', 'pr-heading', 'Practice review'), el('p', null, summary.summary_en));

    if (summary.went_well && summary.went_well.length) {
      card.append(el('div', 'uses-title', 'Went well'));
      const ul = el('ul', 'pr-list');
      summary.went_well.forEach(item => ul.append(el('li', null, item)));
      card.append(ul);
    }

    if (summary.to_review && summary.to_review.length) {
      card.append(el('div', 'uses-title', 'To review'));
      summary.to_review.forEach(item => {
        const row = el('div', 'sum-row');
        row.append(el('div', 'sum-ja', item.ja));
        if (item.kana) row.append(el('div', 'feedback-kana', item.kana));
        if (item.en) row.append(el('div', 'feedback-why', item.en));
        if (item.note) row.append(el('div', 'feedback-why', item.note));
        const l = listenButton(item.kana);
        if (l) row.append(l);
        card.append(row);
      });
    }

    if (summary.new_words && summary.new_words.length) {
      card.append(el('div', 'uses-title', 'New words'));
      summary.new_words.forEach(w => {
        const row = el('div', 'sum-row');
        row.append(el('span', 'sum-ja', w.ja), el('span', 'feedback-kana', ` ${w.kana || ''}`), el('span', 'feedback-why', ` ${w.en || ''}`));
        card.append(row);
      });
    }

    const again = el('button', 'btn btn-primary', 'Back to scenarios');
    again.addEventListener('click', renderMenu);
    card.append(again);
    chat.log.append(card);
    scrollDown();
  }

  // ---- wiring ----

  backBtn.addEventListener('click', () => {
    if (chat) {
      renderMenu();
    } else {
      App.showView('home');
    }
  });

  App.openPractice = () => {
    renderMenu();
    App.showView('practice');
  };
})();
