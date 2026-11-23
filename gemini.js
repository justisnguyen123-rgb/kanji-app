// Shared Gemini client: the user's key and model choice live in this browser's storage only.
window.Gemini = (() => {
  const KEY_STORE = 'kc_gemini_key';
  const MODEL_STORE = 'kc_gemini_model';

  const MODELS = [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (fast)' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (smarter, slower)' },
  ];

  class GeminiError extends Error {}

  function read(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  function friendlyError(status, data) {
    const detail = data && data.error && data.error.message ? String(data.error.message).slice(0, 220) : '';
    if (status === 429) return 'You have hit the free-tier rate limit. Wait a minute and try again.';
    if (status === 400 && /api key/i.test(detail)) return 'Google rejected the API key. Open Practice settings, remove it and paste it again.';
    if (status === 401 || status === 403) return `Access denied for this key. ${detail}`.trim();
    if (status === 404) return `That model is not available to your key. Try the other model in Practice settings. ${detail}`.trim();
    return `Request failed (${status}). ${detail}`.trim();
  }

  async function call(system, history, schema, temperature = 0.8) {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
      generationConfig: { temperature, responseMimeType: 'application/json', responseSchema: schema },
    };

    let res;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(getModel())}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': getKey() },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw new GeminiError('Network error. Check your connection and try again.');
    }

    let data = null;
    try { data = await res.json(); } catch (e) { /* non-JSON error body */ }
    if (!res.ok) throw new GeminiError(friendlyError(res.status, data));

    const block = data && data.promptFeedback && data.promptFeedback.blockReason;
    if (block) throw new GeminiError(`The request was blocked (${block}). Try again.`);

    const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map(p => p.text || '').join('');
    if (!text) throw new GeminiError('The AI returned an empty reply. Try again.');
    return text;
  }

  function parseJson(raw, requiredField) {
    let obj;
    try {
      obj = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
    } catch (e) {
      throw new GeminiError('The AI reply was not in the expected format. Try again.');
    }
    if (!obj || (typeof obj[requiredField] !== 'string' && !Array.isArray(obj[requiredField]))) {
      throw new GeminiError('The AI reply was missing fields. Try again.');
    }
    return obj;
  }

  function getKey() { return read(KEY_STORE, ''); }
  function setKey(value) { return write(KEY_STORE, value); }
  function clearKey() { try { localStorage.removeItem(KEY_STORE); } catch (e) { /* storage unavailable */ } }
  function getModel() {
    const saved = read(MODEL_STORE, MODELS[0].id);
    return MODELS.some(m => m.id === saved) ? saved : MODELS[0].id;
  }
  function setModel(id) { write(MODEL_STORE, id); }

  return { MODELS, Error: GeminiError, call, parseJson, getKey, setKey, clearKey, getModel, setModel };
})();
