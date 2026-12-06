// Listen buttons: Gemini's natural TTS when it is on and a key is saved, otherwise the device's best Japanese voice.
window.Voice = (() => {
  const NATURAL_STORE = 'kc_voice_natural';
  const GEMINI_VOICE_STORE = 'kc_voice_gemini';
  const DEVICE_VOICE_STORE = 'kc_voice_device';
  const PACE_STORE = 'kc_voice_pace';

  const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
  const GEMINI_VOICES = ['Kore', 'Aoede', 'Leda', 'Puck', 'Charon', 'Achird', 'Sulafat', 'Iapetus'];
  const PACES = {
    slow: { label: 'Slower', style: 'speaking slowly and clearly', rate: 0.8 },
    natural: { label: 'Natural', style: '', rate: 1.0 },
  };
  const TEST_PHRASE = 'いらっしゃいませ。ごちゅうもんはおきまりですか。';
  const CACHE_LIMIT = 150;

  const hasSynth = 'speechSynthesis' in window;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  let audioCtx = null;
  let currentSource = null;
  let requestId = 0;
  const clips = new Map();

  function read(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const naturalEnabled = () => read(NATURAL_STORE, '1') === '1';
  const naturalReady = () => naturalEnabled() && !!AudioCtx && !!Gemini.getKey();
  const geminiVoice = () => {
    const saved = read(GEMINI_VOICE_STORE, GEMINI_VOICES[0]);
    return GEMINI_VOICES.includes(saved) ? saved : GEMINI_VOICES[0];
  };
  const pace = () => (PACES[read(PACE_STORE, 'slow')] ? read(PACE_STORE, 'slow') : 'slow');

  // ---- status pill ----

  let statusEl = null;
  let statusTimer = null;

  function showStatus(text, ms) {
    if (!statusEl) {
      statusEl = el('div', 'voice-status');
      document.body.append(statusEl);
    }
    statusEl.textContent = text;
    statusEl.hidden = false;
    clearTimeout(statusTimer);
    if (ms) statusTimer = setTimeout(hideStatus, ms);
  }

  function hideStatus() {
    if (statusEl) statusEl.hidden = true;
  }

  // ---- device voice ----

  function voiceScore(v) {
    let score = 0;
    if (/google/i.test(v.name)) score += 5;
    if (/enhanced|premium|neural|natural|siri/i.test(v.name)) score += 4;
    if (v.localService === false) score += 1;
    return score;
  }

  function japaneseVoices() {
    if (!hasSynth) return [];
    return window.speechSynthesis.getVoices()
      .filter(v => /^ja/i.test(v.lang || ''))
      .sort((a, b) => voiceScore(b) - voiceScore(a));
  }

  function deviceVoice() {
    const list = japaneseVoices();
    const saved = read(DEVICE_VOICE_STORE, '');
    return list.find(v => v.voiceURI === saved) || list[0] || null;
  }

  function speakDevice(text) {
    if (!hasSynth) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ja-JP';
    utter.rate = PACES[pace()].rate;
    utter.volume = 1;
    const voice = deviceVoice();
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
  }

  // ---- natural voice (Gemini TTS) ----

  // Must run synchronously inside the tap so iOS lets audio play once the clip arrives.
  function unlockAudio() {
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  // The API returns WAV by default; if it ever sends raw 16-bit PCM, give it a WAV header (24 kHz mono).
  function asWav(bytes) {
    const isRiff = bytes.length > 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    if (isRiff) return bytes.buffer;
    const header = new DataView(new ArrayBuffer(44));
    const write4 = (offset, s) => { for (let i = 0; i < 4; i++) header.setUint8(offset + i, s.charCodeAt(i)); };
    write4(0, 'RIFF');
    header.setUint32(4, 36 + bytes.length, true);
    write4(8, 'WAVE');
    write4(12, 'fmt ');
    header.setUint32(16, 16, true);
    header.setUint16(20, 1, true);
    header.setUint16(22, 1, true);
    header.setUint32(24, 24000, true);
    header.setUint32(28, 48000, true);
    header.setUint16(32, 2, true);
    header.setUint16(34, 16, true);
    write4(36, 'data');
    header.setUint32(40, bytes.length, true);
    const out = new Uint8Array(44 + bytes.length);
    out.set(new Uint8Array(header.buffer), 0);
    out.set(bytes, 44);
    return out.buffer;
  }

  async function fetchClip(text, voice, style) {
    const content = { type: 'text', text };
    if (style) content.annotations = [{ type: 'speech_metadata', style }];
    let res;
    try {
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': Gemini.getKey() },
        body: JSON.stringify({
          model: TTS_MODEL,
          input: [{ type: 'user_input', content: [content] }],
          response_format: { type: 'audio' },
          generation_config: { speech_config: [{ voice }] },
          store: false,
        }),
      });
    } catch (e) {
      throw Object.assign(new Error('network'), { status: 0 });
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* non-JSON body */ }
    if (!res.ok) {
      const detail = data && data.error && data.error.message ? data.error.message : '';
      throw Object.assign(new Error(detail || `HTTP ${res.status}`), { status: res.status });
    }
    let b64 = null;
    ((data && data.steps) || [])
      .filter(step => step.type === 'model_output')
      .forEach(step => (step.content || []).forEach(c => { if (c.type === 'audio' && c.data) b64 = c.data; }));
    if (!b64) throw Object.assign(new Error('No audio in the reply'), { status: 0 });
    return asWav(base64ToBytes(b64));
  }

  function decode(ctx, buffer) {
    return new Promise((resolve, reject) => ctx.decodeAudioData(buffer, resolve, reject));
  }

  function play(ctx, audioBuffer) {
    stopSource();
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start(0);
    currentSource = source;
  }

  function stopSource() {
    if (currentSource) {
      try { currentSource.stop(); } catch (e) { /* already stopped */ }
      currentSource = null;
    }
  }

  function speakNatural(text) {
    const ctx = unlockAudio();
    const key = `${geminiVoice()}|${pace()}|${text}`;
    const token = ++requestId;

    if (clips.has(key)) {
      play(ctx, clips.get(key));
      return;
    }

    const loadingTimer = setTimeout(() => { if (token === requestId) showStatus('Loading voice…'); }, 250);
    fetchClip(text, geminiVoice(), PACES[pace()].style)
      .then(buffer => decode(ctx, buffer))
      .then(audioBuffer => {
        clips.set(key, audioBuffer);
        if (clips.size > CACHE_LIMIT) clips.delete(clips.keys().next().value);
        if (token !== requestId) return;
        hideStatus();
        play(ctx, audioBuffer);
      })
      .catch(err => {
        if (token !== requestId) return;
        const why = err.status === 429
          ? 'Natural voice limit reached for now, so using the phone voice.'
          : 'Natural voice unavailable, so using the phone voice.';
        showStatus(why, 3500);
        speakDevice(text);
      })
      .finally(() => clearTimeout(loadingTimer));
  }

  // ---- public ----

  function stop() {
    requestId++;
    stopSource();
    if (hasSynth) window.speechSynthesis.cancel();
  }

  function speak(text) {
    if (!text) return;
    stop();
    if (naturalReady()) speakNatural(text);
    else speakDevice(text);
  }

  function available() {
    return hasSynth || naturalReady();
  }

  // ---- settings view ----

  let returnView = 'home';

  function openSettings(from = 'home') {
    returnView = from;
    renderSettings();
    window.KanjiApp.showView('voice');
  }

  function segRow(label, options, current, onPick) {
    const row = el('div', 'pr-row');
    row.append(el('span', 'pr-label', label));
    const seg = el('div', 'pr-seg');
    Object.entries(options).forEach(([key, text]) => {
      const btn = el('button', `btn btn-small pr-seg-btn${key === current ? ' active' : ''}`, text);
      btn.addEventListener('click', () => { onPick(key); renderSettings(); });
      seg.append(btn);
    });
    row.append(seg);
    return row;
  }

  function renderSettings() {
    const body = document.getElementById('voice-body');
    body.replaceChildren();

    const natural = el('div', 'pr-card');
    natural.append(el('h2', 'pr-heading', 'Natural voice'));
    if (!AudioCtx) {
      natural.append(el('p', 'pr-fine', 'This browser cannot play the natural voice.'));
    } else if (!Gemini.getKey()) {
      natural.append(el('p', 'pr-fine', 'A human-sounding voice from Gemini. Add your Gemini key in Practice with AI to use it.'));
      const setup = el('button', 'btn btn-primary', 'Set up key');
      setup.addEventListener('click', () => window.KanjiApp.openPractice());
      natural.append(setup);
    } else {
      natural.append(segRow('Use natural voice', { on: 'On', off: 'Off' }, naturalEnabled() ? 'on' : 'off',
        key => write(NATURAL_STORE, key === 'on' ? '1' : '0')));

      const row = el('div', 'pr-row');
      row.append(el('span', 'pr-label', 'Voice'));
      const controls = el('div', 'voice-controls');
      const select = el('select', 'pr-select');
      GEMINI_VOICES.forEach(name => {
        const opt = el('option', null, name);
        opt.value = name;
        opt.selected = name === geminiVoice();
        select.append(opt);
      });
      select.addEventListener('change', () => write(GEMINI_VOICE_STORE, select.value));
      const test = el('button', 'btn btn-small', 'Test');
      test.addEventListener('click', () => { stop(); speakNatural(TEST_PHRASE); });
      controls.append(select, test);
      row.append(controls);
      natural.append(row);
      natural.append(el('p', 'pr-fine', 'Uses your free Gemini key. Each phrase is fetched once and then replayed for free until you close the app. If Google’s limit is reached, it switches to the phone voice automatically.'));
    }

    const speed = el('div', 'pr-card');
    speed.append(segRow('Speed', { slow: PACES.slow.label, natural: PACES.natural.label }, pace(), key => write(PACE_STORE, key)));

    const device = el('div', 'pr-card');
    device.append(el('h2', 'pr-heading', 'Phone voice'));
    const voices = japaneseVoices();
    if (!hasSynth) {
      device.append(el('p', 'pr-fine', 'This browser has no built-in speech.'));
    } else if (!voices.length) {
      device.append(el('p', 'pr-fine', 'No Japanese voice was found on this device yet.'));
    } else {
      const row = el('div', 'pr-row');
      const controls = el('div', 'voice-controls');
      const select = el('select', 'pr-select');
      const chosen = deviceVoice();
      voices.forEach(v => {
        const opt = el('option', null, `${v.name}${v.localService === false ? ' (online)' : ''}`);
        opt.value = v.voiceURI;
        opt.selected = chosen && v.voiceURI === chosen.voiceURI;
        select.append(opt);
      });
      select.addEventListener('change', () => write(DEVICE_VOICE_STORE, select.value));
      const test = el('button', 'btn btn-small', 'Test');
      test.addEventListener('click', () => { stop(); speakDevice(TEST_PHRASE); });
      controls.append(select, test);
      row.append(controls);
      device.append(row);
    }
    device.append(el('p', 'pr-fine', 'For a clearer phone voice: on iPhone, go to Settings → Accessibility → Spoken Content → Voices → Japanese and download an Enhanced or Premium voice. On Android, update “Speech Services by Google” and download its Japanese voice. Also check your media volume is up and silent mode is off.'));

    body.append(natural, speed, device);
  }

  if (hasSynth) {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      const view = document.getElementById('view-voice');
      if (view && !view.hidden) renderSettings();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const back = document.getElementById('btn-voice-back');
    if (back) back.addEventListener('click', () => { stop(); window.KanjiApp.showView(returnView); });
  });

  return { speak, stop, available, openSettings };
})();
