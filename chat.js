(() => {
  const App = window.KanjiApp;
  const { el, load, save, LEVELS, SURPRISES, LEVEL_STORE, SURPRISE_STORE } = Convo;
  const surpriseLevel = Convo.surpriseLevel;

  const bodyEl = document.getElementById('practice-body');
  const titleEl = document.getElementById('practice-title');
  const backBtn = document.getElementById('btn-practice-back');

  let chat = null;

  // ---- menu screens ----

  function renderMenu() {
    if (chat) chat.stop();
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

  // ---- chat screen (the shared engine in convo.js) ----

  function startScenario(scenario) {
    const { setup, twists } = Convo.pickSituation(scenario);
    titleEl.textContent = scenario.title;
    window.scrollTo(0, 0);
    chat = Convo.start({ mount: bodyEl, scenario, setup, twists, onDone: renderMenu });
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
