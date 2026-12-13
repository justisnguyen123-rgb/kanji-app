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
  const hasAudio = typeof Audio !== 'undefined' && typeof Blob !== 'undefined';

  // One shared <audio> element. Unlike Web Audio, an audio element still plays when an iPhone's
  // silent switch is on, and once it has played inside a tap iOS lets it play again later.
  const player = hasAudio ? new Audio() : null;
  let playerUnlocked = false;
  let speechPrimed = false;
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
  const naturalReady = () => naturalEnabled() && hasAudio && !!Gemini.getKey();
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

  // ---- WAV helpers ----

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  // The API returns WAV by default; raw 16-bit PCM (24 kHz mono) gets a WAV header added.
  function asWav(bytes) {
    const isRiff = bytes.length > 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    if (isRiff) return bytes;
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
    return out;
  }

  const SILENT_URL = hasAudio ? URL.createObjectURL(new Blob([asWav(new Uint8Array(4800))], { type: 'audio/wav' })) : '';

  // ---- device voice ----

  // iPhone names a downloaded voice the same as the basic one ("Kyoko"); only the voiceURI says
  // whether it is the Enhanced or Premium download, so check both.
  function voiceQuality(v) {
    const id = `${v.name} ${v.voiceURI || ''}`;
    if (/premium/i.test(id)) return 'Premium';
    if (/enhanced/i.test(id)) return 'Enhanced';
    if (/neural|natural|siri/i.test(id)) return 'Natural';
    return '';
  }

  function voiceScore(v) {
    let score = 0;
    const quality = voiceQuality(v);
    if (quality === 'Premium') score += 6;
    else if (quality) score += 4;
    if (/google/i.test(v.name)) score += 5;
    if (v.localService === false) score += 1;
    return score;
  }

  function voiceLabel(v) {
    const quality = voiceQuality(v);
    const name = quality && !new RegExp(quality, 'i').test(v.name) ? `${v.name} (${quality})` : v.name;
    return `${name}${v.localService === false ? ' (online)' : ''}`;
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

  function speakDevice(text, report = () => {}) {
    if (!hasSynth) {
      report('This browser has no built-in speech.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ja-JP';
    utter.rate = PACES[pace()].rate;
    utter.volume = 1;
    const voice = deviceVoice();
    if (voice) utter.voice = voice;
    let started = false;
    utter.onstart = () => { started = true; report(`Speaking with ${voice ? voice.name : 'the default voice'}…`); };
    utter.onend = () => report('Finished. If you heard nothing, check the volume and silent switch.');
    utter.onerror = e => report(`The phone voice failed (${e.error || 'unknown error'}).`);
    setTimeout(() => {
      if (!started) report('The phone voice did not start. Check that a Japanese voice is installed (see the tip below).');
    }, 2500);
    window.speechSynthesis.speak(utter);
  }

  // ---- natural voice (Gemini TTS) ----

  // Runs synchronously inside the tap, so iOS allows playback and speech once the clip arrives.
  function unlockInGesture() {
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
    }
    if (player && !playerUnlocked) {
      playerUnlocked = true;
      player.src = SILENT_URL;
      const attempt = player.play();
      if (attempt) attempt.catch(() => { playerUnlocked = false; });
    }
    if (hasSynth && !speechPrimed) {
      speechPrimed = true;
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    }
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
      throw Object.assign(new Error('Network error'), { status: 0 });
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* non-JSON body */ }
    // This endpoint can wrap its JSON (errors included) in a one-element array.
    if (Array.isArray(data)) data = data[0];
    if (!res.ok) {
      const detail = data && data.error && data.error.message ? String(data.error.message).slice(0, 200) : '';
      throw Object.assign(new Error(detail || 'no details'), { status: res.status });
    }
    let b64 = null;
    ((data && data.steps) || [])
      .filter(step => step.type === 'model_output')
      .forEach(step => (step.content || []).forEach(c => { if (c.type === 'audio' && c.data) b64 = c.data; }));
    if (!b64) throw Object.assign(new Error('Google replied, but with no audio in it'), { status: 0 });
    const wav = asWav(base64ToBytes(b64));
    return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
  }

  function playUrl(url, report) {
    player.pause();
    player.src = url;
    player.currentTime = 0;
    player.onplaying = () => report('Playing…');
    player.onended = () => report('Finished. If you heard nothing, check the volume and silent switch.');
    player.onerror = () => report('This browser could not play the audio file.');
    const attempt = player.play();
    if (attempt) {
      attempt.catch(err => report(`Playback was blocked (${err.name}). Tap again; the clip is saved, so it plays straight away.`));
    }
  }

  function describeError(err) {
    if (err.status === 429) return 'Google’s free voice limit is used up for now (HTTP 429).';
    if (err.status) return `Google error (HTTP ${err.status}): ${err.message}`;
    return err.message;
  }

  function speakNatural(text, report) {
    unlockInGesture();
    const key = `${geminiVoice()}|${pace()}|${text}`;
    const token = ++requestId;

    if (clips.has(key)) {
      playUrl(clips.get(key), report || (() => {}));
      return;
    }

    if (report) report('Asking Gemini for the voice…');
    const loadingTimer = setTimeout(() => { if (token === requestId && !report) showStatus('Loading voice…'); }, 250);
    fetchClip(text, geminiVoice(), PACES[pace()].style)
      .then(url => {
        clips.set(key, url);
        if (clips.size > CACHE_LIMIT) {
          const oldest = clips.keys().next().value;
          URL.revokeObjectURL(clips.get(oldest));
          clips.delete(oldest);
        }
        if (token !== requestId) return;
        hideStatus();
        if (report) report('Got the audio. Starting playback…');
        playUrl(url, report || (() => {}));
      })
      .catch(err => {
        if (token !== requestId) return;
        if (report) {
          report(`${describeError(err)} The phone voice will be used instead.`);
          return;
        }
        showStatus(`${describeError(err)} Using the phone voice.`, 5000);
        speakDevice(text);
      })
      .finally(() => clearTimeout(loadingTimer));
  }

  // ---- public ----

  function stop() {
    requestId++;
    if (player) player.pause();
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

  function diagLine() {
    const line = el('div', 'voice-diag');
    return { line, report: msg => { line.textContent = msg; } };
  }

  function renderSettings() {
    const body = document.getElementById('voice-body');
    body.replaceChildren();

    const natural = el('div', 'pr-card');
    natural.append(el('h2', 'pr-heading', 'Natural voice'));
    if (!hasAudio) {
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
      const diag = diagLine();
      const test = el('button', 'btn btn-small', 'Test');
      test.addEventListener('click', () => { stop(); speakNatural(TEST_PHRASE, diag.report); });
      controls.append(select, test);
      row.append(controls);
      natural.append(row, diag.line);
      natural.append(el('p', 'pr-fine', 'Uses your free Gemini key. Each phrase is fetched once and then replayed for free until you close the app. If it fails or Google’s limit is reached, Listen switches to the phone voice.'));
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
        const opt = el('option', null, voiceLabel(v));
        opt.value = v.voiceURI;
        opt.selected = chosen && v.voiceURI === chosen.voiceURI;
        select.append(opt);
      });
      select.addEventListener('change', () => write(DEVICE_VOICE_STORE, select.value));
      const diag = diagLine();
      const test = el('button', 'btn btn-small', 'Test');
      test.addEventListener('click', () => { stop(); speakDevice(TEST_PHRASE, diag.report); });
      controls.append(select, test);
      row.append(controls);
      device.append(row, diag.line);
    }
    device.append(el('p', 'pr-fine', 'Pick the voice here — the app chooses its own voice, so the phone’s default voice setting doesn’t change it. For a clearer voice: on iPhone, go to Settings → Accessibility → Spoken Content → Voices → Japanese and download an Enhanced or Premium voice. On Android, update “Speech Services by Google” and download its Japanese voice. A newly downloaded voice only shows up here after you fully close this app or Safari/Chrome (swipe it away) and open it again.'));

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
