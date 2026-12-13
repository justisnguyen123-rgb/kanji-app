// The city game: walk around さくら町 (and, by train, あさひ町), read signs, talk to people and enter places.
(() => {
  const AREAS = window.CITY_AREAS;
  const T = 16;
  const { el, load, save } = Convo;

  // ---------- saved progress ----------

  const STORE = 'kc_city';
  const START_YEN = 20000;

  function todayKey() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function dayNumber() {
    const d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function loadState() {
    let st = {};
    try { st = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { st = {}; }
    if (typeof st.yen !== 'number') st.yen = START_YEN;
    if (!st.stamps) st.stamps = {};
    if (!st.day || st.day.date !== todayKey()) st.day = { date: todayKey(), done: [], met: [], gate: false };
    return st;
  }
  const state = loadState();
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
  }

  // Which neighbourhood you are in. The train switches it (and reloads the page).
  const AREA_ID = AREAS[state.area] ? state.area : 'sakura';
  const C = AREAS[AREA_ID];
  const WPX = C.W * T;
  const HPX = C.H * T;
  document.title = `${C.NAME} · Kanji Cards`;

  function todaysTasks() {
    const n = dayNumber();
    const pool = [...C.TASKS];
    const picked = [];
    let seed = n * 9301 + 49297;
    while (picked.length < 3 && pool.length) {
      seed = (seed * 9301 + 49297) % 233280;
      picked.push(pool.splice(seed % pool.length, 1)[0]);
    }
    return picked;
  }

  const yenText = n => `¥${Math.max(0, Math.round(n)).toLocaleString('en-US')}`;

  // ---------- map ----------

  const ground = C.buildGround();
  const solid = Array.from({ length: C.H }, () => Array(C.W).fill(false));
  const SOLID_GROUND = new Set(['T', 'H', 'w', 'F']);
  for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) solid[y][x] = SOLID_GROUND.has(ground[y][x]);
  C.BUILDINGS.forEach(b => {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) solid[y][x] = true;
  });
  C.TREES.forEach(([x, y]) => { solid[y][x] = true; });
  C.PROPS.forEach(p => { if (p.solid) for (let i = 0; i < (p.w || 1); i++) solid[p.y][p.x + i] = true; });

  function gateOpen() { return !!state.day.gate; }
  function isSolidTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= C.W || ty >= C.H) return true;
    if (ground[ty][tx] === 'g') return !gateOpen();
    return solid[ty][tx];
  }

  const month = new Date().getMonth() + 1;
  const SEASON = month >= 3 && month <= 4 ? 'spring' : month >= 10 && month <= 11 ? 'autumn' : month === 12 || month <= 2 ? 'winter' : 'summer';

  // ---------- drawing helpers ----------

  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  // ---------- base map (drawn once) ----------

  const base = document.createElement('canvas');
  base.width = WPX;
  base.height = HPX;

  function isRoad(x, y) {
    if (x < 0 || y < 0 || x >= C.W || y >= C.H) return false;
    const t = ground[y][x];
    return t === 'R' || t[0] === 'X';
  }

  function drawGroundTile(ctx, x, y) {
    const t = ground[y][x];
    const X = x * T;
    const Y = y * T;
    switch (t[0]) {
      case 'S': {
        rect(ctx, X, Y, T, T, '#d9d3c7');
        rect(ctx, X, Y + 7, T, 1, '#cbc4b6');
        rect(ctx, X + (y % 2 ? 4 : 11), Y, 1, 7, '#cbc4b6');
        rect(ctx, X + (y % 2 ? 11 : 4), Y + 8, 1, 8, '#cbc4b6');
        // Yellow tactile paving along the road edge.
        if (isRoad(x, y + 1)) rect(ctx, X, Y + 12, T, 3, '#e8c53a');
        if (isRoad(x, y - 1)) rect(ctx, X, Y + 1, T, 3, '#e8c53a');
        break;
      }
      case 'P':
        rect(ctx, X, Y, T, T, '#e4dccd');
        rect(ctx, X, Y, T, 1, '#d2c8b5');
        rect(ctx, X, Y, 1, T, '#d2c8b5');
        if ((x + y) % 3 === 0) rect(ctx, X + 1, Y + 1, 15, 15, '#ddd2bf');
        if (isRoad(x, y + 1)) rect(ctx, X, Y + 12, T, 3, '#e8c53a');
        break;
      case 'R':
      case 'X': {
        rect(ctx, X, Y, T, T, '#5a5d63');
        for (let i = 0; i < 5; i++) {
          const r = hash(x * 7 + i, y * 13 + i);
          rect(ctx, X + Math.floor(r * 15), Y + Math.floor(hash(y + i, x - i) * 15), 1, 1, r > 0.5 ? '#63666c' : '#53565b');
        }
        // Lane markings: white dashed centre line, solid edge lines.
        const horizontal = isRoad(x - 1, y) && isRoad(x + 1, y) && !(isRoad(x, y - 1) && isRoad(x, y + 1));
        if (t === 'R') {
          // Centre lines sit between the two lanes of a two-tile road, but not across junctions.
          if (!isRoad(x, y - 1) && isRoad(x, y + 1) && !isRoad(x, y + 2) && x % 2 === 0) rect(ctx, X + 2, Y + 15, 10, 1, '#f2f2f2');
          if (!isRoad(x - 1, y) && isRoad(x + 1, y) && !isRoad(x + 2, y) && y % 2 === 0) rect(ctx, X + 15, Y + 2, 1, 10, '#f2f2f2');
          if (!isRoad(x, y - 1) && horizontal) rect(ctx, X, Y + 1, T, 1, '#e6e6e6');
          if (!isRoad(x, y + 1) && horizontal) rect(ctx, X, Y + 14, T, 1, '#e6e6e6');
        }
        if (t === 'Xh') for (let i = 0; i < 4; i++) rect(ctx, X + 1, Y + 1 + i * 4, 14, 2, '#f0f0f0');
        if (t === 'Xv') for (let i = 0; i < 4; i++) rect(ctx, X + 1 + i * 4, Y + 1, 2, 14, '#f0f0f0');
        break;
      }
      case 'L':
        rect(ctx, X, Y, T, T, '#6b6e74');
        if (!ground[y - 1] || ground[y - 1][x] !== 'L') {
          rect(ctx, X, Y, 1, T, '#e6e6e6');
          rect(ctx, X, Y + 15, T, 1, '#e6e6e6');
        }
        break;
      case 'A': {
        // Covered shopping arcade: patterned tiles, a shadow under the shopfronts.
        rect(ctx, X, Y, T, T, '#e9dcc3');
        rect(ctx, X, Y, T, 1, '#d6c6a8');
        rect(ctx, X, Y, 1, T, '#d6c6a8');
        if ((x + y) % 2 === 0) { rect(ctx, X + 6, Y + 6, 4, 4, '#c98a6a'); rect(ctx, X + 7, Y + 5, 2, 6, '#c98a6a'); }
        const above = ground[y - 1] && ground[y - 1][x];
        if (above && above !== 'A') rect(ctx, X, Y, T, 3, 'rgba(0,0,0,0.12)');
        break;
      }
      case 'G': {
        const c = SEASON === 'winter' ? '#9bb07a' : SEASON === 'autumn' ? '#a3b06a' : '#8fbf6a';
        rect(ctx, X, Y, T, T, c);
        for (let i = 0; i < 6; i++) rect(ctx, X + Math.floor(hash(x + i, y) * 15), Y + Math.floor(hash(y + i, x) * 15), 1, 2, '#7aa955');
        break;
      }
      case 'K':
        rect(ctx, X, Y, T, T, '#d8cfb8');
        for (let i = 0; i < 8; i++) rect(ctx, X + Math.floor(hash(x * 3 + i, y) * 15), Y + Math.floor(hash(y * 5 + i, x) * 15), 1, 1, '#b9ad93');
        if (t === 'Kp') {
          rect(ctx, X + 1, Y, 14, T, '#c7c0ae');
          rect(ctx, X + 1, Y + 7, 14, 1, '#b3ab97');
        }
        break;
      case 'T':
        rect(ctx, X, Y, T, T, '#8f8576');
        for (let i = 0; i < 3; i++) rect(ctx, X + 1 + i * 5, Y + 2, 3, 12, '#5f4a37');
        rect(ctx, X, Y + 4, T, 1, '#c9cdd2');
        rect(ctx, X, Y + 11, T, 1, '#c9cdd2');
        break;
      case 'H':
        rect(ctx, X, Y, T, T, '#4f7f3f');
        rect(ctx, X + 2, Y + 3, 5, 4, '#5f9149');
        rect(ctx, X + 9, Y + 8, 5, 4, '#5f9149');
        rect(ctx, X, Y + 14, T, 2, '#3c6630');
        break;
      case 'w': {
        rect(ctx, X, Y, T, T, '#4a8dbd');
        if (hash(x, y) > 0.5) rect(ctx, X + 3, Y + 6, 6, 1, '#7fb5dc');
        if (hash(y, x) > 0.6) rect(ctx, X + 8, Y + 11, 5, 1, '#7fb5dc');
        if (ground[y - 1] && !'wD'.includes(ground[y - 1][x][0])) { rect(ctx, X, Y, T, 4, '#9a978e'); rect(ctx, X, Y + 4, T, 1, '#6f6c64'); }
        break;
      }
      case 'D':
        rect(ctx, X, Y, T, T, '#bdb7ab');
        rect(ctx, X, Y + 15, T, 1, '#aaa497');
        if (ground[y][x - 1] && ground[y][x - 1][0] !== 'D') { rect(ctx, X, Y, 3, T, '#8c8679'); rect(ctx, X + 1, Y, 1, T, '#d6d0c4'); }
        if (ground[y][x + 1] && ground[y][x + 1][0] !== 'D') { rect(ctx, X + 13, Y, 3, T, '#8c8679'); rect(ctx, X + 14, Y, 1, T, '#d6d0c4'); }
        if (t === 'Dr') rect(ctx, X, Y, T, T, '#6a6d72');
        break;
      case 'F':
        rect(ctx, X, Y, T, T, '#efe9dc');
        rect(ctx, X, Y, T, 4, '#585f66');
        rect(ctx, X, Y + 4, T, 1, '#3f454b');
        rect(ctx, X, Y + 12, T, 4, '#d9cfbb');
        break;
      case 'g':
        rect(ctx, X, Y, T, T, '#c7c0ae');
        break;
      default:
        rect(ctx, X, Y, T, T, '#d9d3c7');
    }
  }

  function roof(ctx, X, Y, w, h, kind) {
    if (kind === 'kawara' || kind === 'kawaraDark') {
      const baseC = kind === 'kawara' ? '#5f6873' : '#3d434a';
      rect(ctx, X, Y, w, h, baseC);
      for (let yy = 4; yy < h - 2; yy += 4) rect(ctx, X, Y + yy, w, 1, kind === 'kawara' ? '#4d555e' : '#2e3338');
      for (let yy = 0; yy < h - 2; yy += 4) {
        for (let xx = (yy / 4) % 2 ? 2 : 0; xx < w; xx += 4) rect(ctx, X + xx, Y + yy + 1, 1, 3, kind === 'kawara' ? '#56606a' : '#353a40');
      }
      rect(ctx, X, Y, w, 3, kind === 'kawara' ? '#434a52' : '#262a2e');
      rect(ctx, X, Y + h - 2, w, 2, '#2c3136');
    } else {
      const colors = {
        flat: ['#cfc9bd', '#b5ae9f'],
        flatWarm: ['#d6c9b3', '#bba98c'],
        flatDark: ['#9a9a96', '#7d7d79'],
        station: ['#8f959c', '#757b82'],
        red: ['#a8574a', '#8a4337'],
        green: ['#6f8f6a', '#56734f'],
        brown: ['#7b5a43', '#5f4331'],
      }[kind] || ['#cfc9bd', '#b5ae9f'];
      rect(ctx, X, Y, w, h, colors[0]);
      rect(ctx, X, Y, w, 2, colors[1]);
      rect(ctx, X, Y, 2, h, colors[1]);
      rect(ctx, X + w - 2, Y, 2, h, colors[1]);
      rect(ctx, X, Y + h - 2, w, 2, colors[1]);
      if (kind === 'station') {
        rect(ctx, X + 8, Y + 8, w - 16, 6, '#b9d4e6');
        for (let xx = X + 12; xx < X + w - 8; xx += 8) rect(ctx, xx, Y + 8, 1, 6, '#8fa9bb');
      }
    }
  }

  function acUnit(ctx, x, y) {
    rect(ctx, x, y, 8, 6, '#e3e3e0');
    rect(ctx, x, y + 5, 8, 1, '#a9a9a5');
    rect(ctx, x + 2, y + 1, 4, 4, '#b8b8b4');
    rect(ctx, x + 3, y + 2, 2, 2, '#8e8e8a');
  }

  function windowRow(ctx, X, Y, w, skip, color = '#a9cbe0', frame = '#6d7d88') {
    for (let xx = X + 4; xx + 9 <= X + w - 3; xx += 12) {
      if (skip && skip(xx)) continue;
      rect(ctx, xx, Y, 9, 7, frame);
      rect(ctx, xx + 1, Y + 1, 7, 5, color);
      rect(ctx, xx + 1, Y + 1, 3, 2, '#d7eaf5');
    }
  }

  function doorAt(ctx, b, kind, facadeTop) {
    const bottom = (b.y + b.h) * T;
    (b.door || []).forEach(dx => {
      const X = dx * T;
      if (kind === 'glass') {
        rect(ctx, X + 1, bottom - 17, 14, 17, '#59646d');
        rect(ctx, X + 2, bottom - 16, 12, 16, '#9ec3db');
        rect(ctx, X + 7, bottom - 16, 1, 16, '#59646d');
        rect(ctx, X + 3, bottom - 15, 3, 6, '#cfe6f3');
      } else if (kind === 'wood') {
        rect(ctx, X + 2, bottom - 17, 12, 17, '#4a3222');
        rect(ctx, X + 3, bottom - 16, 10, 16, '#6e4c33');
        rect(ctx, X + 11, bottom - 9, 1, 2, '#e0c27a');
      } else if (kind === 'slide') {
        rect(ctx, X + 1, bottom - 17, 14, 17, '#3b2a1d');
        for (let i = 0; i < 4; i++) rect(ctx, X + 2 + i * 3.5, bottom - 16, 2, 16, '#e9dfc8');
        rect(ctx, X + 1, bottom - 10, 14, 1, '#3b2a1d');
      } else if (kind === 'dark') {
        rect(ctx, X + 1, bottom - 17, 14, 17, '#1f1a16');
      }
    });
    return facadeTop;
  }

  function noren(ctx, b, color, text) {
    const bottom = (b.y + b.h) * T;
    (b.door || []).forEach(dx => {
      const X = dx * T;
      rect(ctx, X, bottom - 18, 16, 1, '#5a3d22');
      for (let i = 0; i < 3; i++) rect(ctx, X + 1 + i * 5, bottom - 17, 4, 9, color);
      rect(ctx, X + 1, bottom - 17, 14, 2, color);
    });
  }

  function lantern(ctx, x, y) {
    rect(ctx, x + 1, y, 4, 1, '#1a1a1a');
    rect(ctx, x, y + 1, 6, 7, '#d9381e');
    rect(ctx, x + 1, y + 2, 1, 5, '#f07a5a');
    rect(ctx, x, y + 3, 6, 1, '#a82a15');
    rect(ctx, x, y + 6, 6, 1, '#a82a15');
    rect(ctx, x + 1, y + 8, 4, 1, '#1a1a1a');
  }

  const FACADE = 30;
  function facadeHeight(b) {
    if (b.style === 'booth') return 22;
    if (b.style === 'hall' || b.style === 'shrine') return 26;
    return FACADE;
  }

  function drawBuilding(ctx, b) {
    const X = b.x * T;
    const Y = b.y * T;
    const w = b.w * T;
    const h = b.h * T;
    const fh = facadeHeight(b);
    const roofH = h - fh;
    const ft = Y + roofH; // facade top
    const bottom = Y + h;

    const wall = (c, trim) => {
      rect(ctx, X, ft, w, fh, c);
      if (trim) rect(ctx, X, bottom - 3, w, 3, trim);
    };

    switch (b.style) {
      case 'house':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#e7dcc6', '#9b8e78');
        rect(ctx, X + 4, ft + 6, 10, 8, '#6d7d88');
        rect(ctx, X + 5, ft + 7, 8, 6, '#a9cbe0');
        rect(ctx, X + 19, bottom - 16, 10, 16, '#7a5a40');
        break;
      case 'hotel':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 8, Y + 8); acUnit(ctx, X + 20, Y + 8); acUnit(ctx, X + 96, Y + 10);
        rect(ctx, X + 50, Y + 18, 26, 18, '#bdb6a8');
        rect(ctx, X + 52, Y + 20, 22, 14, '#d6d0c4');
        wall('#e9e1d2', '#8a7b66');
        windowRow(ctx, X, ft + 5, w, xx => Math.abs(xx - (b.door[0] * T)) < 14);
        rect(ctx, b.door[0] * T - 10, ft + 1, 36, 3, '#1f3a5f');
        doorAt(ctx, b, 'glass');
        break;
      case 'conbini':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 6, Y + 6); acUnit(ctx, X + 70, Y + 6);
        wall('#f7f7f4', '#9a9a96');
        rect(ctx, X, ft, w, 3, '#1b5fa8');
        rect(ctx, X, ft + 3, w, 2, '#f2c230');
        rect(ctx, X, ft + 5, w, 1, '#1b5fa8');
        rect(ctx, X + 3, ft + 9, w - 6, bottom - ft - 12, '#6a7780');
        rect(ctx, X + 4, ft + 10, w - 8, bottom - ft - 13, '#b4d3e6');
        for (let xx = X + 4; xx < X + w - 4; xx += 10) rect(ctx, xx, ft + 10, 1, bottom - ft - 13, '#6a7780');
        for (let xx = X + 8; xx < X + w - 8; xx += 5) rect(ctx, xx, bottom - 8, 3, 3, ['#e05d44', '#f2c230', '#5aa64a', '#ffffff'][Math.floor(hash(xx, 3) * 4)]);
        doorAt(ctx, b, 'glass');
        break;
      case 'station':
        roof(ctx, X, Y, w, roofH, 'station');
        acUnit(ctx, X + 10, Y + 20); acUnit(ctx, X + w - 20, Y + 20);
        wall('#e3d9c4', '#8c7f69');
        rect(ctx, X, ft, w, 4, '#c9bca2');
        {
          const d0 = b.door[0] * T;
          const dw = b.door.length * T;
          windowRow(ctx, X, ft + 7, w, xx => xx > d0 - 20 && xx < d0 + dw + 8);
          rect(ctx, d0 - 4, bottom - 20, dw + 8, 20, '#59646d');
          doorAt(ctx, b, 'glass');
          // Clock above the entrance.
          const cx = d0 + dw / 2;
          rect(ctx, cx - 4, ft - 9, 8, 8, '#ffffff');
          rect(ctx, cx - 4, ft - 9, 8, 1, '#333');
          rect(ctx, cx, ft - 7, 1, 3, '#333');
          rect(ctx, cx, ft - 5, 2, 1, '#333');
        }
        break;
      case 'cafe':
        roof(ctx, X, Y, w, roofH, 'brown');
        wall('#efe2c6', '#6e4c33');
        for (let xx = X; xx < X + w; xx += 6) rect(ctx, xx, ft, 3, 6, '#2f5e3b');
        for (let xx = X + 3; xx < X + w; xx += 6) rect(ctx, xx, ft, 3, 6, '#efe2c6');
        rect(ctx, X, ft + 6, w, 1, '#21452a');
        rect(ctx, X + 4, ft + 10, 22, 14, '#5b4030');
        rect(ctx, X + 5, ft + 11, 20, 12, '#f6d58e');
        rect(ctx, X + 8, ft + 19, 5, 4, '#4f8a3c');
        rect(ctx, X + 60, ft + 10, 14, 12, '#5b4030');
        rect(ctx, X + 61, ft + 11, 12, 10, '#f6d58e');
        doorAt(ctx, b, 'wood');
        break;
      case 'pharmacy':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 10, Y + 10); acUnit(ctx, X + 70, Y + 14);
        wall('#f4f6f3', '#8d958c');
        rect(ctx, X, ft, w, 3, '#1f8a4c');
        windowRow(ctx, X, ft + 8, w, xx => Math.abs(xx - b.door[0] * T) < 12, '#d5ecdc');
        doorAt(ctx, b, 'glass');
        break;
      case 'apartment':
      case 'apartment2':
        roof(ctx, X, Y, w, roofH, 'flatDark');
        acUnit(ctx, X + 6, Y + 6); acUnit(ctx, X + 20, Y + 30);
        rect(ctx, X + w - 22, Y + 8, 14, 14, '#bfc3c7');
        rect(ctx, X + w - 20, Y + 10, 10, 10, '#a5aaaf');
        wall(b.style === 'apartment' ? '#e8dcc4' : '#dfe3e6', '#8b8f93');
        for (let xx = X + 3; xx + 12 <= X + w; xx += 16) {
          rect(ctx, xx, ft + 5, 12, 9, '#6d7d88');
          rect(ctx, xx + 1, ft + 6, 10, 7, '#a9cbe0');
          rect(ctx, xx - 1, ft + 13, 14, 2, '#9aa0a5');
        }
        rect(ctx, X + 6, bottom - 12, 9, 12, '#7a6a58');
        break;
      case 'ramen':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#3a2a20', '#1f1712');
        rect(ctx, X, ft, w, 2, '#b3261e');
        rect(ctx, X + 6, ft + 9, 24, 12, '#1f1712');
        rect(ctx, X + 7, ft + 10, 22, 10, '#f1c27a');
        for (let i = 0; i < 4; i++) rect(ctx, X + 9 + i * 5, ft + 12, 3, 3, '#e8e2d0');
        doorAt(ctx, b, 'dark');
        noren(ctx, b, '#b3261e');
        break;
      case 'izakaya':
        roof(ctx, X, Y, w, roofH, 'kawaraDark');
        wall('#3b2618', '#1c120b');
        for (let xx = X + 2; xx < X + w; xx += 4) rect(ctx, xx, ft + 6, 1, fh - 9, '#2c1c12');
        rect(ctx, X + 70, ft + 8, 30, 12, '#1c120b');
        rect(ctx, X + 71, ft + 9, 28, 10, '#f2b35c');
        for (let xx = X + 72; xx < X + 98; xx += 4) rect(ctx, xx, ft + 9, 1, 10, '#3b2618');
        doorAt(ctx, b, 'slide');
        noren(ctx, b, '#1d2f4f');
        lantern(ctx, (b.door[0] + 1) * T + 3, ft + 7);
        break;
      case 'sushi':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#dcc59a', '#8a6d44');
        rect(ctx, X, ft, w, 2, '#5a4128');
        rect(ctx, X + 42, ft + 8, 40, 13, '#5a4128');
        for (let xx = X + 43; xx < X + 82; xx += 3) rect(ctx, xx, ft + 9, 2, 11, '#efe3c8');
        rect(ctx, X + 4, ft + 8, 18, 13, '#5a4128');
        rect(ctx, X + 5, ft + 9, 16, 11, '#efe3c8');
        doorAt(ctx, b, 'slide');
        noren(ctx, b, '#1d2f4f');
        break;
      case 'koban':
        roof(ctx, X, Y, w, roofH, 'flatWarm');
        wall('#f0ede6', '#8a8578');
        rect(ctx, X, ft, w, 2, '#1d3f8f');
        rect(ctx, X + 38, ft + 8, 18, 12, '#6d7d88');
        rect(ctx, X + 39, ft + 9, 16, 10, '#a9cbe0');
        doorAt(ctx, b, 'glass');
        // Red lamp: the sign of every kōban.
        rect(ctx, b.door[0] * T + 5, Y + roofH - 9, 6, 6, '#e32b2b');
        rect(ctx, b.door[0] * T + 6, Y + roofH - 8, 2, 2, '#ff8a8a');
        break;
      case 'souvenir':
        roof(ctx, X, Y, w, roofH, 'red');
        wall('#fbf3e3', '#a52a2a');
        rect(ctx, X, ft, w, 3, '#a52a2a');
        rect(ctx, X + 4, ft + 8, 22, 15, '#7b3a2a');
        rect(ctx, X + 5, ft + 9, 20, 13, '#fff2d5');
        for (let i = 0; i < 4; i++) rect(ctx, X + 7 + i * 5, ft + 15, 4, 5, ['#e05d44', '#f2c230', '#6aa0d6', '#e88fb0'][i]);
        rect(ctx, X + 58, ft + 8, 30, 15, '#7b3a2a');
        rect(ctx, X + 59, ft + 9, 28, 13, '#fff2d5');
        for (let i = 0; i < 5; i++) rect(ctx, X + 61 + i * 5, ft + 14, 4, 6, ['#6aa0d6', '#e05d44', '#f2c230', '#5aa64a', '#e88fb0'][i]);
        doorAt(ctx, b, 'glass');
        break;
      case 'shutter':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 30, Y + 12);
        wall('#d8d4cc', '#8a8578');
        rect(ctx, X + 4, ft + 7, w - 8, fh - 7, '#a7aaad');
        for (let yy = ft + 8; yy < bottom; yy += 2) rect(ctx, X + 4, yy, w - 8, 1, '#909396');
        break;
      case 'onsen':
        roof(ctx, X, Y, w, roofH, 'kawaraDark');
        rect(ctx, X + 40, Y + 2, 60, 3, '#262a2e');
        wall('#5a4330', '#2b1f15');
        for (let xx = X + 2; xx < X + w; xx += 5) rect(ctx, xx, ft + 4, 1, fh - 7, '#4a3524');
        rect(ctx, X + 90, ft + 8, 40, 12, '#2b1f15');
        rect(ctx, X + 91, ft + 9, 38, 10, '#f2d7a0');
        doorAt(ctx, b, 'dark');
        (b.door || []).forEach(dx => {
          rect(ctx, dx * T - 6, bottom - 18, 28, 1, '#2b1f15');
          rect(ctx, dx * T - 6, bottom - 17, 13, 10, '#24508f');
          rect(ctx, dx * T + 9, bottom - 17, 13, 10, '#b3261e');
          rect(ctx, dx * T + 2, bottom - 17, 12, 10, '#24508f');
        });
        break;
      case 'booth':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#7a5236', '#4a2f1d');
        rect(ctx, X + 8, ft + 5, 32, 10, '#3a2416');
        rect(ctx, X + 9, ft + 6, 30, 8, '#f6e6c4');
        rect(ctx, X + 6, ft + 15, 36, 2, '#4a2f1d');
        break;
      case 'hall':
        roof(ctx, X, Y, w, roofH, 'kawaraDark');
        rect(ctx, X, Y + 2, 4, 4, '#c9a54a');
        rect(ctx, X + w - 4, Y + 2, 4, 4, '#c9a54a');
        wall('#8a3d2b', '#3a2416');
        for (let xx = X + 6; xx < X + w - 4; xx += 18) rect(ctx, xx, ft + 2, 4, fh - 4, '#6d2c1e');
        rect(ctx, X + 40, ft + 8, 48, 14, '#3a2416');
        rect(ctx, X + 42, ft + 10, 44, 12, '#d9b26a');
        rect(ctx, X + 46, bottom - 6, 36, 6, '#b5ad9c');
        rect(ctx, X + 48, bottom - 3, 32, 3, '#9e9584');
        break;
      case 'post':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 8, Y + 8); acUnit(ctx, X + w - 18, Y + 12);
        wall('#f4f2ec', '#8a8578');
        rect(ctx, X, ft, w, 3, '#d62828');
        windowRow(ctx, X, ft + 8, w, xx => Math.abs(xx - b.door[0] * T) < 12);
        doorAt(ctx, b, 'glass');
        // 〒 emblem on the roof edge.
        rect(ctx, X + 6, ft - 12, 10, 10, '#d62828');
        rect(ctx, X + 8, ft - 10, 6, 1, '#ffffff'); rect(ctx, X + 8, ft - 8, 6, 1, '#ffffff'); rect(ctx, X + 10, ft - 8, 2, 5, '#ffffff');
        break;
      case 'karaoke':
        roof(ctx, X, Y, w, roofH, 'flatDark');
        acUnit(ctx, X + 8, Y + 6); acUnit(ctx, X + 30, Y + 6); acUnit(ctx, X + 60, Y + 14);
        wall('#3b2357', '#1c1030');
        rect(ctx, X, ft + 1, w, 2, '#ff4fa3');
        rect(ctx, X, ft + 4, w, 1, '#ffe14d');
        for (let xx = X + 4; xx + 12 <= X + w - 2; xx += 16) {
          if (Math.abs(xx - b.door[0] * T) < 14) continue;
          rect(ctx, xx, ft + 9, 12, 10, '#1c1030');
          rect(ctx, xx + 1, ft + 10, 10, 8, '#e88fd0');
          rect(ctx, xx + 4, ft + 12, 2, 4, '#3b2357'); rect(ctx, xx + 4, ft + 12, 4, 1, '#3b2357');
        }
        doorAt(ctx, b, 'glass');
        break;
      case 'okonomiyaki':
        roof(ctx, X, Y, w, roofH, 'kawaraDark');
        wall('#4a3222', '#24180f');
        for (let xx = X + 2; xx < X + w; xx += 4) rect(ctx, xx, ft + 6, 1, fh - 9, '#3a2618');
        rect(ctx, X + 52, ft + 8, 36, 13, '#24180f');
        rect(ctx, X + 53, ft + 9, 34, 11, '#f2b35c');
        rect(ctx, X + 57, ft + 14, 10, 4, '#a8642e'); rect(ctx, X + 72, ft + 13, 10, 5, '#a8642e');
        doorAt(ctx, b, 'slide');
        noren(ctx, b, '#7a3a1a');
        lantern(ctx, (b.door[0] + 1) * T + 3, ft + 7);
        break;
      case 'stand': {
        roof(ctx, X, Y, w, roofH, 'flatWarm');
        wall('#efe6d2', '#8a7b66');
        for (let xx = X; xx < X + w; xx += 6) { rect(ctx, xx, ft, 3, 7, b.color); rect(ctx, xx + 3, ft, 3, 7, '#ffffff'); }
        rect(ctx, X, ft + 7, w, 1, '#5a4a3a');
        rect(ctx, X + 3, ft + 9, w - 6, 14, '#2b211a');
        drawPerson(ctx, X + w / 2, ft + 22, 'down', 0, { top: '#ffffff', bottom: '#2b2b2b', hair: '#1a1a1a', apron: b.color, cap: '#ffffff' });
        rect(ctx, X + 2, ft + 19, w - 4, 6, '#b07a45');
        rect(ctx, X + 2, ft + 19, w - 4, 1, '#d29a62');
        rect(ctx, X + 5, ft + 17, w - 10, 3, '#3a3a3a');
        for (let xx = X + 6; xx < X + w - 6; xx += 4) rect(ctx, xx, ft + 17, 2, 2, b.color === '#c8321f' ? '#d9a441' : '#c98a3a');
        // Steam.
        rect(ctx, X + 12, ft + 11, 1, 3, 'rgba(255,255,255,0.6)'); rect(ctx, X + 30, ft + 10, 1, 4, 'rgba(255,255,255,0.6)');
        break;
      }
      case 'hyakuen':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 6, Y + 8); acUnit(ctx, X + 64, Y + 10);
        wall('#fff7ec', '#9a8a76');
        rect(ctx, X, ft, w, 4, '#f28c28');
        rect(ctx, X + 3, ft + 8, w - 6, bottom - ft - 11, '#6a7780');
        rect(ctx, X + 4, ft + 9, w - 8, bottom - ft - 13, '#cfe3ee');
        for (let yy = ft + 11; yy < bottom - 6; yy += 5) for (let xx = X + 6; xx < X + w - 6; xx += 4) rect(ctx, xx, yy, 3, 3, ['#e05d44', '#f2c230', '#5aa64a', '#6aa0d6', '#e88fb0', '#ffffff'][Math.floor(hash(xx, yy) * 6)]);
        doorAt(ctx, b, 'glass');
        break;
      case 'yaoya':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#e9e1d2', '#7a6a58');
        for (let xx = X; xx < X + w; xx += 6) { rect(ctx, xx, ft, 3, 6, '#3f7a3a'); rect(ctx, xx + 3, ft, 3, 6, '#ffffff'); }
        rect(ctx, X + 2, ft + 8, w - 4, 10, '#2b211a');
        // Crates of produce tilted out onto the street.
        [['#e05d44', '#c8402a'], ['#5aa64a', '#3f7a3a'], ['#f28c28', '#d9701e'], ['#f2d23a', '#d4b21e'], ['#8a3a8a', '#6a2a6a']].forEach(([c1, c2], i) => {
          const xx = X + 3 + i * 12;
          if (xx + 10 > X + w - 2) return;
          rect(ctx, xx, bottom - 12, 11, 9, '#a5835f');
          for (let j = 0; j < 3; j++) rect(ctx, xx + 1 + j * 3, bottom - 12, 3, 3, j % 2 ? c2 : c1);
          rect(ctx, xx + 1, bottom - 9, 9, 1, '#7a5a40');
        });
        break;
      case 'clothes':
        roof(ctx, X, Y, w, roofH, 'flat');
        acUnit(ctx, X + 10, Y + 8);
        wall('#ffffff', '#b5446e');
        rect(ctx, X, ft, w, 3, '#b5446e');
        [X + 6, X + 64].forEach(wx => {
          rect(ctx, wx, ft + 7, 24, 18, '#6a7780');
          rect(ctx, wx + 1, ft + 8, 22, 16, '#f6eef2');
          [['#e88fb0', 4], ['#6aa0d6', 12]].forEach(([c, dx]) => {
            rect(ctx, wx + dx + 1, ft + 10, 4, 3, '#f1c9a5');
            rect(ctx, wx + dx, ft + 13, 6, 7, c);
            rect(ctx, wx + dx + 1, ft + 20, 1, 4, '#888'); rect(ctx, wx + dx + 4, ft + 20, 1, 4, '#888');
          });
        });
        doorAt(ctx, b, 'glass');
        break;
      case 'sakanaya':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#e9e1d2', '#5a6a7a');
        for (let xx = X; xx < X + w; xx += 6) { rect(ctx, xx, ft, 3, 6, '#1d3f8f'); rect(ctx, xx + 3, ft, 3, 6, '#ffffff'); }
        rect(ctx, X + 2, ft + 8, w - 4, 9, '#2b2b2b');
        rect(ctx, X + 3, bottom - 12, w - 6, 9, '#e4f2f8');
        for (let xx = X + 5; xx < X + w - 10; xx += 9) {
          rect(ctx, xx, bottom - 10, 7, 3, '#8fa9bb');
          rect(ctx, xx + 7, bottom - 11, 2, 5, '#6d8394');
          rect(ctx, xx + 1, bottom - 10, 1, 1, '#1a1a1a');
        }
        rect(ctx, X + 3, bottom - 4, w - 6, 1, '#9ab0bc');
        break;
      case 'ryokan':
        roof(ctx, X, Y, w, roofH, 'kawaraDark');
        rect(ctx, X - 2, Y + roofH - 4, w + 4, 3, '#262a2e');
        wall('#5a4330', '#2b1f15');
        for (let xx = X + 3; xx < X + w - 3; xx += 3) rect(ctx, xx, ft + 6, 1, 12, '#3a2a1c');
        rect(ctx, X + 3, ft + 6, w - 6, 1, '#3a2a1c'); rect(ctx, X + 3, ft + 12, w - 6, 1, '#3a2a1c');
        rect(ctx, X + 12, ft + 8, 30, 8, '#f2d7a0');
        rect(ctx, X + w - 42, ft + 8, 30, 8, '#f2d7a0');
        doorAt(ctx, b, 'slide');
        noren(ctx, b, '#1d2f4f');
        // Stepping stones and a little stone lantern by the entrance.
        rect(ctx, b.door[0] * T - 14, bottom - 7, 8, 7, '#8a877e'); rect(ctx, b.door[0] * T - 12, bottom - 12, 4, 5, '#b0aa9e');
        break;
      case 'wagashi':
        roof(ctx, X, Y, w, roofH, 'kawara');
        wall('#f3e8d2', '#7a5a40');
        rect(ctx, X, ft, w, 2, '#5a3a5a');
        rect(ctx, X + 8, ft + 8, 40, 14, '#5a4128');
        rect(ctx, X + 9, ft + 9, 38, 12, '#fff8ec');
        for (let i = 0; i < 6; i++) rect(ctx, X + 11 + i * 6, ft + 14, 4, 4, ['#f4b6c8', '#7a9a5a', '#5a3a2a', '#ffffff', '#f2d23a', '#a8452f'][i]);
        rect(ctx, X + 64, bottom - 17, 16, 17, '#3b2a1d');
        for (let i = 0; i < 3; i++) rect(ctx, X + 65 + i * 5, bottom - 17, 4, 9, '#5a3a5a');
        break;
      case 'shrine': {
        roof(ctx, X, Y, w, roofH, 'green');
        rect(ctx, X - 3, Y + roofH - 4, w + 6, 4, '#4a6a45');
        rect(ctx, X + 4, Y + 2, w - 8, 2, '#c9a54a');
        // Crossed roof beams (chigi) at each end.
        rect(ctx, X + 2, Y - 4, 2, 8, '#3a2416'); rect(ctx, X + 6, Y - 4, 2, 8, '#3a2416');
        rect(ctx, X + w - 8, Y - 4, 2, 8, '#3a2416'); rect(ctx, X + w - 4, Y - 4, 2, 8, '#3a2416');
        wall('#f6efe0', '#3a2416');
        for (let xx = X + 2; xx < X + w - 2; xx += 20) rect(ctx, xx, ft, 4, fh, '#c0392b');
        rect(ctx, X + w - 6, ft, 4, fh, '#c0392b');
        rect(ctx, X, ft, w, 3, '#c0392b');
        // Sacred straw rope with zigzag paper streamers.
        rect(ctx, X + 10, ft + 4, w - 20, 3, '#d8c38a');
        for (let xx = X + 16; xx < X + w - 14; xx += 14) { rect(ctx, xx, ft + 7, 2, 2, '#ffffff'); rect(ctx, xx + 1, ft + 9, 2, 2, '#ffffff'); rect(ctx, xx, ft + 11, 2, 2, '#ffffff'); }
        // The bell and its rope over the offering box.
        const cx = X + w / 2;
        rect(ctx, cx - 3, ft + 6, 6, 5, '#c9a54a');
        rect(ctx, cx - 1, ft + 11, 2, 13, '#e8d8a8');
        rect(ctx, cx - 1, ft + 13, 2, 2, '#c0392b'); rect(ctx, cx - 1, ft + 18, 2, 2, '#c0392b');
        break;
      }
      default:
        roof(ctx, X, Y, w, roofH, 'flat');
        wall('#e0d8c8');
    }
  }

  function drawSignBoard(ctx, s) {
    const r = s.box;
    const x = Math.round(r.x);
    const y = Math.round(r.y);
    const w = Math.round(r.w);
    const h = Math.round(r.h);
    if (s.post) {
      rect(ctx, x + 2, y + h, 1, 6, '#555');
      rect(ctx, x + w - 3, y + h, 1, 6, '#555');
    }
    rect(ctx, x - 1, y - 1, w + 2, h + 2, 'rgba(0,0,0,0.35)');
    rect(ctx, x, y, w, h, s.bg);
  }

  // Sign rectangles in world pixels.
  const SIGNS = [];
  function addSign(key, box) {
    const def = C.SIGNS[key];
    if (!def) return;
    SIGNS.push({ key, ...def, box });
  }
  C.BUILDINGS.forEach(b => {
    if (!b.sign) return;
    const def = C.SIGNS[b.sign];
    if (def.rect) return;
    const fh = facadeHeight(b);
    const top = (b.y + b.h) * T - fh;
    const inset = b.w >= 6 ? 10 : 5;
    addSign(b.sign, { x: b.x * T + inset, y: top - 6, w: b.w * T - inset * 2, h: 11 });
  });
  Object.entries(C.SIGNS).forEach(([key, def]) => {
    if (def.rect) addSign(key, { x: def.rect.x * T, y: def.rect.y * T, w: def.rect.w * T, h: def.rect.h * T });
  });

  function buildBase() {
    const ctx = base.getContext('2d');
    for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) drawGroundTile(ctx, x, y);
    C.BUILDINGS.forEach(b => drawBuilding(ctx, b));
    // Bicycles in the bike parking.
    C.PROPS.filter(p => p.type === 'bikes').forEach(p => {
      for (let i = 0; i < 3; i++) {
        const x = p.x * T + 2 + i * 5;
        const y = p.y * T + 4;
        rect(ctx, x, y, 2, 2, '#333'); rect(ctx, x, y + 8, 2, 2, '#333');
        rect(ctx, x, y + 2, 2, 6, ['#c0392b', '#2c3e50', '#7f8c8d'][i]);
      }
    });
    SIGNS.forEach(s => drawSignBoard(ctx, s));
  }

  // ---------- sprites ----------

  const LOOKS = [
    { top: '#5b7db1', bottom: '#2f3a4f', hair: '#1d1a17' },
    { top: '#c75b5b', bottom: '#3b3b3b', hair: '#2b1d12' },
    { top: '#efefef', bottom: '#1f2d4a', hair: '#1a1a1a', tie: true },
    { top: '#7a9a5a', bottom: '#4a3b2a', hair: '#5a3a1a' },
    { top: '#d9a441', bottom: '#2f2f2f', hair: '#141414' },
    { top: '#9b6bb3', bottom: '#2b2b3b', hair: '#3a2a1a', skirt: true },
    { top: '#2b2b2b', bottom: '#2b2b2b', hair: '#141414', tie: true },
  ];
  const PLAYER_LOOK = { top: '#2a9d8f', bottom: '#264653', hair: '#4a2f1d', pack: '#e76f51', cap: '#e9c46a' };

  // x, y: feet position in world pixels.
  function drawPerson(ctx, x, y, dir, frame, look, scale = 1) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    const skin = look.skin || '#f1c9a5';
    const step = frame % 2 === 1 ? 1 : 0;
    const walking = frame > 0;
    rect(ctx, -5, -1, 10, 2, 'rgba(0,0,0,0.18)');
    // Legs
    if (look.skirt) {
      rect(ctx, -3, -6, 2, 5, skin); rect(ctx, 1, -6, 2, 5, skin);
    } else if (dir === 'left' || dir === 'right') {
      rect(ctx, -2 + (walking ? (step ? -1 : 1) : 0), -6, 2, 6, look.bottom);
      rect(ctx, 0 - (walking ? (step ? -1 : 1) : 0), -6, 2, 6, look.bottom);
    } else {
      rect(ctx, -3, -6 - (walking && step ? 1 : 0), 2, 6, look.bottom);
      rect(ctx, 1, -6 - (walking && !step ? 1 : 0), 2, 6, look.bottom);
    }
    rect(ctx, -3, -1, 2, 1, '#222'); rect(ctx, 1, -1, 2, 1, '#222');
    // Body
    const bodyW = dir === 'left' || dir === 'right' ? 6 : 8;
    rect(ctx, -bodyW / 2, -12, bodyW, 7, look.top);
    if (look.skirt) rect(ctx, -4, -7, 8, 2, look.bottom);
    if (look.apron) rect(ctx, -3, -10, 6, 5, look.apron);
    if (look.tie && dir === 'down') rect(ctx, 0, -12, 1, 4, '#8a1f1f');
    // Arms
    if (dir === 'down' || dir === 'up') {
      rect(ctx, -bodyW / 2 - 2, -12 + (walking && step ? 1 : 0), 2, 6, look.top);
      rect(ctx, bodyW / 2, -12 + (walking && !step ? 1 : 0), 2, 6, look.top);
      rect(ctx, -bodyW / 2 - 2, -7 + (walking && step ? 1 : 0), 2, 1, skin);
      rect(ctx, bodyW / 2, -7 + (walking && !step ? 1 : 0), 2, 1, skin);
    } else {
      rect(ctx, -1 + (walking ? (step ? 1 : -1) : 0), -12, 2, 6, look.top);
    }
    // Backpack
    if (look.pack) {
      if (dir === 'up') rect(ctx, -3, -12, 6, 6, look.pack);
      else if (dir === 'left') rect(ctx, 2, -12, 3, 6, look.pack);
      else if (dir === 'right') rect(ctx, -5, -12, 3, 6, look.pack);
      else { rect(ctx, -3, -12, 1, 5, look.pack); rect(ctx, 2, -12, 1, 5, look.pack); }
    }
    // Head
    rect(ctx, -4, -19, 8, 7, skin);
    rect(ctx, -4, -20, 8, 3, look.hair);
    if (dir === 'up') rect(ctx, -4, -19, 8, 6, look.hair);
    else if (dir === 'left') { rect(ctx, 1, -19, 3, 5, look.hair); rect(ctx, -3, -16, 1, 1, '#222'); }
    else if (dir === 'right') { rect(ctx, -4, -19, 3, 5, look.hair); rect(ctx, 2, -16, 1, 1, '#222'); }
    else { rect(ctx, -4, -19, 1, 4, look.hair); rect(ctx, 3, -19, 1, 4, look.hair); rect(ctx, -2, -16, 1, 1, '#222'); rect(ctx, 1, -16, 1, 1, '#222'); }
    if (look.cap) {
      rect(ctx, -4, -21, 8, 3, look.cap);
      if (dir === 'down') rect(ctx, -4, -18, 8, 1, look.cap);
      if (dir === 'left') rect(ctx, -6, -19, 3, 1, look.cap);
      if (dir === 'right') rect(ctx, 3, -19, 3, 1, look.cap);
    }
    ctx.restore();
  }

  function drawTree(ctx, x, y) {
    const cx = x * T + 8;
    const by = y * T + 15;
    rect(ctx, cx - 6, by - 1, 12, 2, 'rgba(0,0,0,0.18)');
    rect(ctx, cx - 1, by - 7, 3, 7, '#6b4a2f');
    const leaf = { spring: ['#f4b6c8', '#e993ad', '#fbd3df'], autumn: ['#d9702e', '#b8541e', '#eb9a4f'], winter: ['#5f7f52', '#4c6a41', '#77956a'], summer: ['#4f8f3f', '#3e7531', '#68a854'] }[SEASON];
    rect(ctx, cx - 7, by - 19, 15, 12, leaf[0]);
    rect(ctx, cx - 5, by - 22, 11, 3, leaf[0]);
    rect(ctx, cx - 7, by - 10, 15, 3, leaf[1]);
    rect(ctx, cx - 4, by - 18, 4, 3, leaf[2]);
    rect(ctx, cx + 2, by - 14, 3, 2, leaf[2]);
  }

  function drawProp(ctx, p) {
    const X = p.x * T;
    const Y = p.y * T;
    switch (p.type) {
      case 'vending':
        rect(ctx, X + 2, Y - 6, 12, 21, '#1e5aa8');
        rect(ctx, X + 3, Y - 5, 10, 9, '#dfe9f2');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rect(ctx, X + 4 + i * 3, Y - 4 + j * 4, 2, 3, ['#e05d44', '#f2c230', '#5aa64a'][(i + j) % 3]);
        rect(ctx, X + 4, Y + 7, 8, 3, '#0f2f5a');
        rect(ctx, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,0.25)');
        break;
      case 'bench':
        rect(ctx, X + 1, Y + 6, 14, 3, '#8a5a33');
        rect(ctx, X + 1, Y + 3, 14, 2, '#6e4527');
        rect(ctx, X + 2, Y + 9, 1, 4, '#444'); rect(ctx, X + 13, Y + 9, 1, 4, '#444');
        break;
      case 'stonelantern':
        rect(ctx, X + 5, Y + 10, 6, 5, '#9a958a');
        rect(ctx, X + 6, Y + 2, 4, 8, '#b0aa9e');
        rect(ctx, X + 4, Y - 1, 8, 3, '#8c877c');
        rect(ctx, X + 7, Y + 4, 2, 2, '#f2d27a');
        break;
      case 'omikuji':
        rect(ctx, X + 1, Y + 4, 14, 10, '#7a5236');
        rect(ctx, X + 2, Y + 5, 12, 2, '#f6efe0');
        for (let i = 0; i < 5; i++) rect(ctx, X + 2 + i * 3, Y + 8, 1, 3, '#ffffff');
        break;
      case 'taxisign':
      case 'bussign':
        rect(ctx, X + 7, Y - 2, 2, 16, '#666');
        rect(ctx, X + 5, Y + 13, 6, 2, '#555');
        break;
      case 'postbox':
        rect(ctx, X + 4, Y + 1, 8, 13, '#d62828');
        rect(ctx, X + 4, Y + 1, 8, 2, '#a61e1e');
        rect(ctx, X + 5, Y + 5, 6, 1, '#3a0d0d');
        rect(ctx, X + 6, Y + 8, 4, 3, '#ffffff');
        break;
      case 'chimney':
        rect(ctx, X + 4, Y - 26, 8, 30, '#8a4b38');
        rect(ctx, X + 3, Y - 28, 10, 3, '#5e3226');
        for (let yy = Y - 22; yy < Y + 2; yy += 4) rect(ctx, X + 4, yy, 8, 1, '#73402f');
        break;
      case 'gacha':
        rect(ctx, X + 2, Y - 4, 12, 18, '#d62828');
        rect(ctx, X + 3, Y - 3, 10, 8, '#e4f2f8');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rect(ctx, X + 4 + i * 3, Y - 2 + j * 3, 2, 2, ['#f2c230', '#5aa64a', '#6aa0d6', '#e88fb0'][(i + j * 2) % 4]);
        rect(ctx, X + 6, Y + 7, 4, 3, '#ffffff'); rect(ctx, X + 7, Y + 8, 2, 1, '#555');
        rect(ctx, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,0.25)');
        break;
      case 'seisanki':
        rect(ctx, X + 4, Y - 2, 8, 16, '#c9cdd2');
        rect(ctx, X + 5, Y, 6, 4, '#2d6a4f');
        rect(ctx, X + 5, Y + 6, 6, 2, '#333');
        rect(ctx, X + 4, Y + 14, 8, 1, 'rgba(0,0,0,0.25)');
        break;
      case 'arch': {
        const w = (p.w || 4) * T;
        rect(ctx, X - 4, Y - 21, w + 8, 4, '#7a1e14');
        rect(ctx, X - 6, Y - 22, w + 12, 2, '#3a1a10');
        rect(ctx, X - 3, Y - 5, 3, 20, '#9a9a96');
        rect(ctx, X + w, Y - 5, 3, 20, '#9a9a96');
        rect(ctx, X - 3, Y - 5, 3, 2, '#b3261e'); rect(ctx, X + w, Y - 5, 3, 2, '#b3261e');
        break;
      }
      case 'saisen': {
        const w = (p.w || 1) * T;
        rect(ctx, X + 2, Y + 3, w - 4, 11, '#6e4527');
        rect(ctx, X + 1, Y + 2, w - 2, 2, '#4a2f1d');
        for (let xx = X + 4; xx < X + w - 4; xx += 3) rect(ctx, xx, Y + 4, 2, 3, '#3a2416');
        rect(ctx, X + 2, Y + 13, w - 4, 1, 'rgba(0,0,0,0.3)');
        break;
      }
      case 'chozuya': {
        const w = (p.w || 1) * T;
        rect(ctx, X + 2, Y - 6, 2, 18, '#7a1e14'); rect(ctx, X + w - 4, Y - 6, 2, 18, '#7a1e14');
        rect(ctx, X - 2, Y - 12, w + 4, 6, '#3d434a'); rect(ctx, X - 2, Y - 7, w + 4, 1, '#262a2e');
        rect(ctx, X + 3, Y + 3, w - 6, 9, '#9a958a');
        rect(ctx, X + 4, Y + 4, w - 8, 4, '#6aa0d6');
        rect(ctx, X + 7, Y + 3, 5, 1, '#c9a54a'); rect(ctx, X + 11, Y + 2, 1, 2, '#c9a54a');
        rect(ctx, X + 17, Y + 3, 5, 1, '#c9a54a'); rect(ctx, X + 21, Y + 2, 1, 2, '#c9a54a');
        break;
      }
      case 'ema': {
        const w = (p.w || 1) * T;
        rect(ctx, X + 1, Y - 2, 2, 16, '#6e4527'); rect(ctx, X + w - 3, Y - 2, 2, 16, '#6e4527');
        rect(ctx, X, Y - 3, w, 2, '#4a2f1d');
        for (let row = 0; row < 3; row++) for (let xx = X + 3; xx < X + w - 4; xx += 4) rect(ctx, xx, Y + row * 4, 3, 3, hash(xx, row) > 0.3 ? '#e2c48e' : '#f3e2c4');
        break;
      }
      case 'komainu':
        rect(ctx, X + 3, Y + 8, 10, 6, '#8c877c');
        rect(ctx, X + 4, Y + 2, 8, 7, '#b0aa9e');
        rect(ctx, X + (p.flip ? 4 : 7), Y - 2, 5, 5, '#b0aa9e');
        rect(ctx, X + (p.flip ? 5 : 9), Y, 1, 1, '#555');
        rect(ctx, X + 3, Y + 14, 10, 1, 'rgba(0,0,0,0.25)');
        break;
      case 'torii': {
        const w = (p.w || 2) * T;
        const red = '#d0412c';
        rect(ctx, X - 4, Y - 20, 4, 35, red); rect(ctx, X + w, Y - 20, 4, 35, red);
        rect(ctx, X - 4, Y + 12, 4, 3, '#2b2b2b'); rect(ctx, X + w, Y + 12, 4, 3, '#2b2b2b');
        rect(ctx, X - 9, Y - 30, w + 18, 4, '#1f1f1f');
        rect(ctx, X - 8, Y - 26, w + 16, 4, red);
        rect(ctx, X - 6, Y - 17, w + 12, 3, red);
        rect(ctx, X + w / 2 - 4, Y - 24, 8, 7, '#1f1f1f');
        rect(ctx, X + w / 2 - 3, Y - 23, 6, 5, '#c9a54a');
        break;
      }
      case 'shinboku': {
        const cx = X + 8;
        const by = Y + 15;
        rect(ctx, cx - 9, by - 1, 18, 3, 'rgba(0,0,0,0.2)');
        rect(ctx, cx - 3, by - 14, 6, 14, '#5a3d26');
        rect(ctx, cx - 4, by - 11, 8, 2, '#d8c38a');
        rect(ctx, cx - 1, by - 9, 2, 3, '#ffffff');
        const leaf = SEASON === 'autumn' ? ['#b8702e', '#9a5a1e'] : ['#2f6b2a', '#24561f'];
        rect(ctx, cx - 13, by - 34, 27, 21, leaf[0]);
        rect(ctx, cx - 10, by - 38, 21, 5, leaf[0]);
        rect(ctx, cx - 13, by - 17, 27, 4, leaf[1]);
        rect(ctx, cx - 6, by - 30, 6, 4, '#3f8a38');
        break;
      }
      default:
    }
  }

  function propDepth(p) {
    if (p.type === 'chimney') return p.y * T - 26;
    if (p.type === 'torii') return (p.y + 1) * T + 2;
    return p.y * T + 14;
  }

  function drawGate(ctx) {
    const X = C.GATE.x * T + 8;
    const Y = C.GATE.y * T;
    rect(ctx, X, Y - 2, 3, 18, '#5a3a22');
    rect(ctx, X + 37, Y - 2, 3, 18, '#5a3a22');
    rect(ctx, X - 4, Y - 10, 48, 6, '#3d434a');
    rect(ctx, X - 6, Y - 5, 52, 2, '#262a2e');
    if (!gateOpen()) {
      for (let xx = X + 4; xx < X + 36; xx += 6) rect(ctx, xx, Y + 6, 4, 1, '#c9a54a');
      rect(ctx, X + 3, Y + 7, 34, 1, '#a8452f');
    }
  }

  function drawPoleTop(ctx, x, y) {
    rect(ctx, x * T + 7, y * T - 26, 2, 40, '#8a8a86');
    rect(ctx, x * T + 3, y * T - 22, 10, 1, '#6f6f6b');
  }

  // ---------- train and cars ----------

  const train = { x: -400, dir: 1, wait: 6 };
  function updateTrain(dt) {
    if (train.wait > 0) {
      train.wait -= dt;
      if (train.wait <= 0) {
        train.dir = Math.random() < 0.5 ? 1 : -1;
        train.x = train.dir > 0 ? -170 : WPX + 10;
      }
      return;
    }
    train.x += train.dir * 110 * dt;
    if ((train.dir > 0 && train.x > WPX + 20) || (train.dir < 0 && train.x < -180)) train.wait = 25 + Math.random() * 25;
  }
  function drawTrain(ctx) {
    if (train.wait > 0) return;
    const y = (train.dir > 0 ? 0 : 1) * T + 2;
    for (let c = 0; c < 4; c++) {
      const x = train.x + c * 42;
      rect(ctx, x, y, 40, 12, '#e8e8e4');
      rect(ctx, x, y + 9, 40, 2, '#2d6a4f');
      for (let i = 0; i < 5; i++) rect(ctx, x + 3 + i * 7, y + 3, 5, 4, '#4f6b80');
      rect(ctx, x, y, 40, 1, '#bdbdb8');
    }
  }

  const cars = (C.CARS || []).map(c => ({ ...c, y: c.y * T + 8 }));
  function updateCars(dt) {
    cars.forEach(car => {
      const ahead = car.x + car.dir * 16;
      const blocked = Math.abs(player.y - 4 - car.y) < 10 && (car.dir > 0 ? player.x > car.x && player.x - ahead < 18 : player.x < car.x && ahead - player.x < 18);
      car.v = blocked ? 0 : car.speed;
      car.x += car.dir * car.v * dt;
      if (car.dir > 0 && car.x > WPX + 30) car.x = -30;
      if (car.dir < 0 && car.x < -30) car.x = WPX + 30;
    });
  }
  function drawCar(ctx, car) {
    const x = Math.round(car.x - 12);
    const y = Math.round(car.y - 6);
    rect(ctx, x + 1, y + 11, 22, 2, 'rgba(0,0,0,0.25)');
    rect(ctx, x, y, 24, 12, car.taxi ? '#2c3e50' : car.color);
    rect(ctx, x + (car.dir > 0 ? 13 : 4), y + 2, 7, 8, '#7d98ab');
    rect(ctx, x + (car.dir > 0 ? 3 : 15), y + 2, 6, 8, '#6d8394');
    if (car.taxi) { rect(ctx, x + 10, y + 4, 4, 4, '#f2c230'); rect(ctx, x, y + 5, 24, 1, '#f2c230'); }
    rect(ctx, car.dir > 0 ? x + 23 : x, y + 1, 1, 3, '#fff6c2');
    rect(ctx, car.dir > 0 ? x + 23 : x, y + 8, 1, 3, '#fff6c2');
  }

  // ---------- people ----------

  const player = { x: C.START.x * T, y: C.START.y * T + 4, dir: 'down', frame: 0, anim: 0, path: null, pending: null };
  if (typeof state.x === 'number' && typeof state.y === 'number') {
    player.x = state.x;
    player.y = state.y;
  }

  const WALKER_TILES = new Set(['S', 'P', 'G', 'K', 'A']);
  function walkerTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= C.W || ty >= C.H) return false;
    return !isSolidTile(tx, ty) && WALKER_TILES.has(ground[ty][tx][0]);
  }

  const walkers = [];
  (C.WALKERS || []).forEach(([x, y], i) => {
    walkers.push({ x: x * T + 8, y: y * T + 12, dir: 'down', frame: 0, anim: 0, path: null, wait: Math.random() * 3, look: LOOKS[i % LOOKS.length], line: null, lineTime: 0 });
  });

  const encounters = C.ENCOUNTERS.map(e => ({ ...e, px: e.x * T + 8, py: e.y * T + 12, frame: 0, anim: 0 }));

  // ---------- pathfinding ----------

  function bfs(sx, sy, tx, ty, passable) {
    if (sx === tx && sy === ty) return [];
    const prev = new Map();
    const MW = world.w;
    const key = (x, y) => y * MW + x;
    const q = [[sx, sy]];
    prev.set(key(sx, sy), null);
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        const k = key(nx, ny);
        if (prev.has(k) || !passable(nx, ny)) continue;
        prev.set(k, key(x, y));
        if (nx === tx && ny === ty) {
          const path = [];
          let cur = k;
          while (cur !== key(sx, sy)) {
            path.unshift([cur % MW, Math.floor(cur / MW)]);
            cur = prev.get(cur);
          }
          return path;
        }
        q.push([nx, ny]);
      }
    }
    return null;
  }

  const tileOf = (px, py) => [Math.floor(px / T), Math.floor((py - 3) / T)];

  function nearestWalkable(tx, ty) {
    if (!world.isSolid(tx, ty)) return [tx, ty];
    for (let r = 1; r < 4; r++) {
      for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) {
        if (!world.isSolid(tx + dx, ty + dy)) return [tx + dx, ty + dy];
      }
    }
    return null;
  }

  function walkTo(tx, ty, pending = null) {
    const target = nearestWalkable(tx, ty);
    if (!target) return;
    const [sx, sy] = tileOf(player.x, player.y);
    const path = bfs(sx, sy, target[0], target[1], (x, y) => !world.isSolid(x, y));
    if (!path) { toast('You can’t get there from here.'); return; }
    player.path = path;
    player.pending = pending;
    if (!path.length && pending) { player.path = null; tryPending(); }
  }

  // ---------- interactions ----------

  const interactables = [];
  C.BUILDINGS.filter(b => b.place).forEach(b => {
    const place = C.PLACES[b.place];
    const doors = b.door;
    const cx = (doors[0] + doors[doors.length - 1]) / 2 * T + 8;
    interactables.push({
      kind: 'place', id: b.place, x: cx, y: (b.y + b.h) * T + 8, tile: [doors[0], b.y + b.h],
      label: `Enter ${place.name}`, hit: { x: b.x * T, y: b.y * T, w: b.w * T, h: b.h * T },
      act: () => openPlace(b.place),
    });
  });
  C.PROPS.filter(p => p.act).forEach(p => {
    const labels = {
      vending: 'Use the vending machine', omikuji: 'Draw a fortune (¥100)', taxi: 'Take a taxi', postbox: 'Look at the post box',
      pray: 'Pray at the hall', chozu: 'Purify your hands (手水)', ema: 'Write a wish (絵馬)', gacha: 'Gachapon (¥300)', parking: 'Parking machine',
    };
    const pw = p.w || 1;
    const below = p.solid ? [p.x, p.y + 1] : [p.x, p.y];
    interactables.push({
      kind: 'prop', id: p.act, x: (p.x + pw / 2) * T, y: below[1] * T + 8, tile: below,
      label: labels[p.act], hit: { x: p.x * T, y: p.y * T - 8, w: pw * T, h: T + 8 },
      act: () => (p.act === 'taxi' ? openPlace('taxi') : openProp(p.act)),
    });
  });
  if (C.GATE) {
    const G = C.GATE;
    interactables.push({
      kind: 'gate', id: 'gate', x: (G.x + 1.5) * T + 8, y: (G.y + 1) * T + 8, tile: [G.x + 1, G.y + 1], label: 'Temple gate',
      hit: { x: (G.x + 0.5) * T, y: (G.y - 1) * T, w: 3 * T, h: 2 * T }, when: () => !gateOpen(),
      act: () => toast('The gate is roped off. Buy a ticket at the 受付 booth on the left first.'),
    });
  }

  function npcInteractables() {
    const list = encounters.map(e => ({
      kind: 'npc', id: e.id, x: e.px, y: e.py, label: state.day.met.includes(e.id) ? 'Say hello' : 'Talk',
      act: () => (state.day.met.includes(e.id) ? greet(e) : openEncounter(e)), npc: e,
    }));
    walkers.forEach(wk => list.push({ kind: 'walker', x: wk.x, y: wk.y, label: 'Say hello', act: () => greet(wk), npc: wk }));
    return list;
  }

  function nearestInteractable() {
    let best = null;
    let bestD = 20;
    const all = [...world.statics().filter(i => !i.when || i.when()), ...world.npcs()];
    all.forEach(it => {
      const d = Math.hypot(it.x - player.x, it.y - (player.y - 4)) - ((it.reach || 20) - 20) + (it.kind === 'door' ? 10 : 0);
      if (d < bestD) { bestD = d; best = it; }
    });
    return best;
  }

  function tryPending() {
    const it = player.pending;
    player.pending = null;
    if (!it) return;
    const d = Math.hypot(it.x - player.x, it.y - (player.y - 4));
    if (d < Math.max(26, it.reach || 0)) {
      if (it.npc) facePlayer(it.npc);
      it.act();
    }
  }

  function facePlayer(npc) {
    const nx = npc.px ?? npc.x;
    const ny = npc.py ?? npc.y;
    const dx = player.x - nx;
    const dy = player.y - ny;
    npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'up' : 'down');
  }

  function timeGreeting() {
    const h = new Date().getHours();
    if (h < 10) return { ja: 'おはようございます。', kana: 'おはようございます。', en: 'Good morning.' };
    if (h >= 18) return { ja: 'こんばんは。', kana: 'こんばんは。', en: 'Good evening.' };
    return { ja: 'こんにちは。', kana: 'こんにちは。', en: 'Hello.' };
  }

  function greet(npc) {
    facePlayer(npc);
    const line = Math.random() < 0.4 ? timeGreeting() : C.GREETINGS[Math.floor(Math.random() * C.GREETINGS.length)];
    npc.line = line;
    npc.lineTime = 4;
    npc.wait = Math.max(npc.wait || 0, 4);
    npc.path = null;
    const node = el('div', 'toast-line');
    node.append(el('div', 'toast-ja', line.ja), el('div', 'toast-sub', `${line.kana} · ${line.en}`));
    toast(node, 4500);
    if (window.Voice && Voice.available()) Voice.speak(line.kana);
  }

  // ---------- the outdoor world ----------

  const outdoor = {
    kind: 'outdoor',
    w: C.W,
    h: C.H,
    wpx: WPX,
    hpx: HPX,
    base,
    bg: '#4a8dbd',
    signs: SIGNS,
    isSolid: isSolidTile,
    statics: () => interactables,
    npcs: npcInteractables,
    people: () => [...walkers, ...encounters],
    update(dt) {
      walkers.forEach(wk => {
        if (wk.lineTime > 0) wk.lineTime -= dt;
        if (wk.path && wk.path.length) {
          followPath(wk, 30, dt);
          wk.anim += dt;
          wk.frame = 1 + (Math.floor(wk.anim * 6) % 2);
          return;
        }
        wk.frame = 0;
        wk.wait -= dt;
        if (wk.wait > 0) return;
        wk.wait = 1 + Math.random() * 4;
        const [sx, sy] = tileOf(wk.x, wk.y);
        const tx = sx + Math.round((Math.random() - 0.5) * 12);
        const ty = sy + Math.round((Math.random() - 0.5) * 6);
        if (!walkerTile(tx, ty)) return;
        const path = bfs(sx, sy, tx, ty, walkerTile);
        if (path && path.length < 20) wk.path = path;
      });
      encounters.forEach(e => { if (e.lineTime > 0) e.lineTime -= dt; });

      updateCars(dt);
      updateTrain(dt);

    },
    drawWorld(ctx) {
      drawTrain(ctx);
      cars.forEach(car => drawCar(ctx, car));

      // Depth-sorted sprites: trees, props and people by their base line.
      const items = [];
      C.TREES.forEach(([x, y]) => items.push({ y: y * T + 15, draw: () => drawTree(ctx, x, y) }));
      C.PROPS.filter(p => p.type !== 'bikes').forEach(p => items.push({ y: propDepth(p), draw: () => drawProp(ctx, p) }));
      if (C.GATE) items.push({ y: C.GATE.y * T + 15, draw: () => drawGate(ctx) });
      walkers.forEach(wk => items.push({ y: wk.y, draw: () => drawPerson(ctx, wk.x, wk.y, wk.dir, wk.frame, wk.look) }));
      encounters.forEach(e => items.push({ y: e.py, draw: () => drawPerson(ctx, e.px, e.py, e.dir, 0, e.look) }));
      items.push({ y: player.y, draw: () => drawPerson(ctx, player.x, player.y, player.dir, player.frame, PLAYER_LOOK) });
      items.sort((a, b) => a.y - b.y).forEach(i => i.draw());

      // Utility poles and wires sit above everything: a very Japanese skyline.
      C.POLES.forEach(([x, y]) => drawPoleTop(ctx, x, y));
      ctx.strokeStyle = 'rgba(40,40,40,0.55)';
      ctx.lineWidth = 0.6;
      (C.WIRES || []).forEach(([a, b]) => {
        ctx.beginPath();
        for (let i = a; i < b; i++) {
          const [x1, y1] = C.POLES[i];
          const [x2, y2] = C.POLES[i + 1];
          ctx.moveTo(x1 * T + 8, y1 * T - 22);
          ctx.quadraticCurveTo((x1 + x2) / 2 * T + 8, y1 * T - 16, x2 * T + 8, y2 * T - 22);
        }
        ctx.stroke();
      });

      // Speech marks over people.
      encounters.forEach(e => {
        if (!state.day.met.includes(e.id)) {
          const bob = Math.sin(performance.now() / 250) * 1.5;
          rect(ctx, e.px - 4, e.py - 33 + bob, 8, 10, '#ffffff');
          rect(ctx, e.px - 4, e.py - 33 + bob, 8, 1, '#b8452f');
          rect(ctx, e.px - 1, e.py - 31 + bob, 2, 4, '#b8452f');
          rect(ctx, e.px - 1, e.py - 26 + bob, 2, 2, '#b8452f');
        }
      });

    },
  };
  let world = outdoor;

  // ---------- canvas, input and loop ----------

  const canvas = document.getElementById('city');
  const ctx = canvas.getContext('2d');
  let zoom = 2;
  let dpr = 1;
  let viewW = 0;
  let viewH = 0;
  const cam = { x: 0, y: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    computeZoom();
  }
  function computeZoom() {
    if (world.kind === 'interior') {
      zoom = Math.max(2, Math.min(4, Math.round(Math.min(viewW, viewH) / (8 * T))));
    } else {
      zoom = Math.max(2, Math.min(4, Math.round(Math.min(viewW, viewH) / (12.5 * T))));
    }
  }
  window.addEventListener('resize', resize);

  const keys = new Set();
  const overlayOpen = () => !sceneEl.hidden || !sheetEl.hidden || !talkEl.hidden;
  window.addEventListener('keydown', e => {
    if (overlayOpen()) {
      if (e.key === 'Escape') { if (!sheetEl.hidden) closeSheet(); else if (!talkEl.hidden) closeTalk(); else leaveScene(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      keys.add(k);
      player.path = null;
      player.pending = null;
      e.preventDefault();
    }
    if (k === 'enter' || k === ' ') {
      const it = nearestInteractable();
      if (it) { if (it.npc) facePlayer(it.npc); it.act(); }
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  const joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0, moved: false };
  const joyEl = document.getElementById('joystick');
  const knobEl = joyEl.querySelector('.joy-knob');

  canvas.addEventListener('pointerdown', e => {
    if (joy.id !== null || overlayOpen()) return;
    joy.id = e.pointerId;
    joy.sx = e.clientX;
    joy.sy = e.clientY;
    joy.dx = 0;
    joy.dy = 0;
    joy.moved = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return;
    const dx = e.clientX - joy.sx;
    const dy = e.clientY - joy.sy;
    if (!joy.moved && Math.hypot(dx, dy) > 12) {
      joy.moved = true;
      joy.active = true;
      player.path = null;
      player.pending = null;
      joyEl.hidden = false;
      joyEl.style.left = `${joy.sx}px`;
      joyEl.style.top = `${joy.sy}px`;
    }
    if (joy.active) {
      const len = Math.hypot(dx, dy);
      const max = 44;
      const k = len > max ? max / len : 1;
      joy.dx = (dx * k) / max;
      joy.dy = (dy * k) / max;
      knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    }
  });
  function endPointer(e) {
    if (e.pointerId !== joy.id) return;
    if (!joy.moved) handleTap(e.clientX, e.clientY);
    joy.id = null;
    joy.active = false;
    joy.dx = 0;
    joy.dy = 0;
    joyEl.hidden = true;
    knobEl.style.transform = '';
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  function screenToWorld(sx, sy) {
    return { x: cam.x + sx / zoom, y: cam.y + sy / zoom };
  }

  function handleTap(sx, sy) {
    const p = screenToWorld(sx, sy);
    const inBox = (b, pad = 0) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;

    const sign = world.signs.find(s => inBox(s.box, 2));
    if (sign) { openSign(sign); return; }

    const npc = world.npcs().find(it => Math.abs((it.sx ?? it.x) - p.x) < 9 && p.y < (it.sy ?? it.y) + 6 && p.y > (it.sy ?? it.y) - 22);
    if (npc) {
      const near = Math.hypot(npc.x - player.x, npc.y - (player.y - 4)) < Math.max(26, npc.reach || 0);
      if (near) { facePlayer(npc.npc); npc.act(); return; }
      if (npc.tile) { walkTo(npc.tile[0], npc.tile[1], npc); return; }
      const [tx, ty] = tileOf(npc.x, npc.y + 4);
      const spot = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [tx + dx, ty + dy]).find(([x, y]) => !world.isSolid(x, y));
      if (spot) walkTo(spot[0], spot[1], npc);
      return;
    }

    const it = world.statics().find(i => (!i.when || i.when()) && i.hit && inBox(i.hit));
    if (it) {
      const near = Math.hypot(it.x - player.x, it.y - (player.y - 4)) < 26;
      if (near) { it.act(); return; }
      walkTo(it.tile[0], it.tile[1], it);
      return;
    }

    walkTo(Math.floor(p.x / T), Math.floor(p.y / T));
  }

  // Collision for free movement: a small box at the feet.
  function blockedAt(x, y) {
    const pts = [[x - 4, y - 3], [x + 4, y - 3], [x - 4, y], [x + 4, y]];
    return pts.some(([px, py]) => px < 0 || py < 0 || px >= world.wpx || py >= world.hpx || world.isSolid(Math.floor(px / T), Math.floor(py / T)));
  }

  function moveFree(mover, vx, vy, dt) {
    const nx = mover.x + vx * dt;
    const ny = mover.y + vy * dt;
    if (!blockedAt(nx, mover.y)) mover.x = nx;
    if (!blockedAt(mover.x, ny)) mover.y = ny;
  }

  function dirOf(vx, vy, fallback) {
    if (Math.abs(vx) < 0.01 && Math.abs(vy) < 0.01) return fallback;
    return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
  }

  // Follows a tile path; returns true while moving.
  function followPath(mover, speed, dt) {
    if (!mover.path || !mover.path.length) return false;
    const [tx, ty] = mover.path[0];
    const gx = tx * T + 8;
    const gy = ty * T + 12;
    const dx = gx - mover.x;
    const dy = gy - mover.y;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    mover.dir = dirOf(dx, dy, mover.dir);
    if (dist <= step) {
      mover.x = gx;
      mover.y = gy;
      mover.path.shift();
    } else {
      mover.x += (dx / dist) * step;
      mover.y += (dy / dist) * step;
    }
    return true;
  }

  const SPEED = 64;
  let saveTimer = 0;

  function update(dt) {
    let vx = 0;
    let vy = 0;
    if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
    if (keys.has('arrowright') || keys.has('d')) vx += 1;
    if (keys.has('arrowup') || keys.has('w')) vy -= 1;
    if (keys.has('arrowdown') || keys.has('s')) vy += 1;
    if (joy.active) { vx = joy.dx; vy = joy.dy; }
    const len = Math.hypot(vx, vy);
    let moving = false;
    if (len > 0.15) {
      const k = Math.min(1, len) / len;
      moveFree(player, vx * k * SPEED, vy * k * SPEED, dt);
      player.dir = dirOf(vx, vy, player.dir);
      moving = true;
    } else if (player.path) {
      moving = followPath(player, SPEED, dt);
      if (!player.path.length) {
        player.path = null;
        tryPending();
      }
    }
    player.anim += moving ? dt : 0;
    player.frame = moving ? 1 + (Math.floor(player.anim * 8) % 2) : 0;

    player.moving = moving;
    world.update(dt);

    const it = (world.action && world.action()) || nearestInteractable();
    if (it) {
      actionBtn.hidden = false;
      if (actionBtn.textContent !== it.label) actionBtn.textContent = it.label;
      actionBtn._it = it;
    } else {
      actionBtn.hidden = true;
      actionBtn._it = null;
    }

    saveTimer += dt;
    if (saveTimer > 3 && world === outdoor) {
      saveTimer = 0;
      state.x = Math.round(player.x);
      state.y = Math.round(player.y);
      persist();
    }
  }

  function render() {
    const scale = zoom * dpr;
    const side = talkOpen() && window.innerWidth >= 900;
    const visH = talkOpen() && !side ? Math.max(120, viewH - talkEl.offsetHeight) : viewH;
    const visW = side ? Math.max(200, viewW - talkEl.offsetWidth - 16) : viewW;
    const vw = visW / zoom;
    const vh = visH / zoom;
    const WP = world.wpx;
    const HP = world.hpx;
    cam.x = vw >= WP ? (WP - vw) / 2 : Math.max(0, Math.min(WP - vw, player.x - vw / 2));
    cam.y = vh >= HP ? (HP - vh) / 2 : Math.max(0, Math.min(HP - vh, player.y - 10 - vh / 2));
    cam.x = Math.round(cam.x * scale) / scale;
    cam.y = Math.round(cam.y * scale) / scale;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = world.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, -cam.x * scale, -cam.y * scale);
    ctx.drawImage(world.base, 0, 0);
    world.drawWorld(ctx);

    // Sign text, drawn at screen resolution so the Japanese stays crisp.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    world.signs.forEach(s => {
      const x = (s.box.x - cam.x) * scale;
      const y = (s.box.y - cam.y) * scale;
      const w = s.box.w * scale;
      const h = s.box.h * scale;
      if (x > canvas.width || y > canvas.height || x + w < 0 || y + h < 0) return;
      ctx.fillStyle = s.fg;
      const chars = [...s.ja];
      if (s.vertical) {
        const size = Math.min(w * 0.82, (h * 0.92) / chars.length);
        ctx.font = `700 ${size}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif`;
        const startY = y + (h - size * chars.length) / 2 + size / 2;
        chars.forEach((ch, i) => ctx.fillText(ch, x + w / 2, startY + i * size));
      } else {
        let size = h * 0.78;
        ctx.font = `700 ${size}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif`;
        const tw = ctx.measureText(s.ja).width;
        if (tw > w * 0.92) {
          size *= (w * 0.92) / tw;
          ctx.font = `700 ${size}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif`;
        }
        ctx.fillText(s.ja, x + w / 2, y + h / 2 + size * 0.04);
      }
    });

    // Speech bubbles for passers-by who just said something.
    world.people().forEach(p => {
      if (!(p.lineTime > 0) || !p.line) return;
      let px = ((p.px ?? p.x) - cam.x) * scale;
      const py = ((p.py ?? p.y) - 24 - cam.y) * scale;
      const size = 6 * scale;
      ctx.font = `600 ${size}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
      const tw = ctx.measureText(p.line.ja).width;
      const bw = tw + size;
      const bh = size * 1.6;
      px = Math.max(bw / 2 + 4, Math.min(canvas.width - bw / 2 - 4, px));
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.roundRect(px - bw / 2, py - bh, bw, bh, size * 0.4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2b2620';
      ctx.fillText(p.line.ja, px, py - bh / 2);
    });
  }

  let last = performance.now();
  let running = true;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) update(dt);
    if (sceneEl.hidden) render();
    requestAnimationFrame(frame);
  }

  function pauseWorld(paused) {
    running = !paused;
    keys.clear();
    if (!paused) last = performance.now();
  }

  // ---------- HUD ----------

  const actionBtn = document.getElementById('action-btn');
  actionBtn.addEventListener('click', () => {
    const it = actionBtn._it;
    if (!it) return;
    if (it.npc) facePlayer(it.npc);
    it.act();
  });

  const yenEl = document.getElementById('hud-yen');
  const tasksBtn = document.getElementById('hud-tasks');
  function refreshHud() {
    yenEl.textContent = yenText(state.yen);
    const tasks = todaysTasks();
    const done = tasks.filter(t => state.day.done.includes(t.id)).length;
    tasksBtn.textContent = `Tasks ${done}/${tasks.length}`;
    tasksBtn.classList.toggle('all-done', done === tasks.length);
    const bb = document.getElementById('hud-basket');
    const items = visit ? visit.basket : [];
    bb.hidden = !items.length;
    if (items.length) bb.textContent = `🛒${items.length} ¥${items.reduce((a, x) => a + x.price, 0).toLocaleString('en-US')}`;
    document.getElementById('hud-map').hidden = !!visit;
  }

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function toast(content, ms = 3000) {
    toastEl.replaceChildren(typeof content === 'string' ? document.createTextNode(content) : content);
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }

  // ---------- sheets (small pop-ups) ----------

  const sheetEl = document.getElementById('sheet');
  const sheetBody = document.getElementById('sheet-body');
  document.getElementById('sheet-close').addEventListener('click', () => closeSheet());
  sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeSheet(); });

  function openSheet(title, nodes) {
    sheetBody.replaceChildren(el('h2', 'sheet-title', title), ...nodes);
    sheetEl.hidden = false;
    pauseWorld(true);
  }
  function closeSheet() {
    sheetEl.hidden = true;
    if (window.Voice) Voice.stop();
    if (sceneEl.hidden && talkEl.hidden) pauseWorld(false);
  }

  function kanjiInfo(ch) {
    if (KANJI[ch]) return KANJI[ch];
    for (const a of Object.values(AREAS)) if (a.EXTRA_KANJI && a.EXTRA_KANJI[ch]) return a.EXTRA_KANJI[ch];
    return null;
  }

  function openSign(s) {
    const nodes = [];
    const big = el('div', 'sign-big', s.ja);
    big.style.background = s.bg;
    big.style.color = s.fg;
    nodes.push(big);
    nodes.push(el('div', 'sign-kana', s.kana), el('div', 'sign-romaji', s.romaji), el('div', 'sign-en', s.en));
    if (s.note) nodes.push(el('p', 'sign-note', s.note));
    const kanji = [...new Set([...s.ja].filter(ch => /[一-鿿]/.test(ch)))];
    if (kanji.length) {
      const list = el('div', 'sign-kanji');
      kanji.forEach(ch => {
        const info = kanjiInfo(ch);
        const row = el('div', 'sign-kanji-row');
        row.append(el('span', 'sign-kanji-char', ch));
        const text = el('div', 'sign-kanji-text');
        if (info) {
          const [on, kun, meaning] = info;
          text.append(el('div', 'sign-kanji-meaning', meaning));
          const reads = [];
          if (on) reads.push(`on ${on}`);
          if (kun) reads.push(`kun ${kun}`);
          text.append(el('div', 'sign-kanji-reads', reads.join(' · ')));
        } else {
          text.append(el('div', 'sign-kanji-reads', 'Not in your decks yet'));
        }
        row.append(text);
        list.append(row);
      });
      nodes.push(list);
    }
    if (window.Voice && Voice.available()) {
      const listen = el('button', 'btn', 'Listen');
      listen.addEventListener('click', () => Voice.speak(s.kana));
      nodes.push(listen);
    }
    openSheet('Sign', nodes);
  }

  function addYen(delta) {
    state.yen = Math.max(0, state.yen + delta);
    persist();
    refreshHud();
    yenEl.classList.remove('flash');
    void yenEl.offsetWidth;
    yenEl.classList.add('flash');
  }

  function openProp(kind) {
    if (kind === 'vending') {
      const drinks = [
        { ja: 'お茶', kana: 'おちゃ', en: 'Green tea', price: 140, temp: 'つめた〜い', tempEn: 'cold' },
        { ja: 'コーヒー', kana: 'こーひー', en: 'Canned coffee', price: 130, temp: 'あったか〜い', tempEn: 'hot' },
        { ja: '水', kana: 'みず', en: 'Water', price: 110, temp: 'つめた〜い', tempEn: 'cold' },
        { ja: 'コーンスープ', kana: 'こーんすーぷ', en: 'Corn soup', price: 150, temp: 'あったか〜い', tempEn: 'hot' },
      ];
      const grid = el('div', 'vend-grid');
      drinks.forEach(d => {
        const b = el('button', `vend-btn ${d.tempEn}`);
        b.append(el('div', 'vend-ja', d.ja), el('div', 'vend-temp', d.temp), el('div', 'vend-price', `¥${d.price}`));
        b.addEventListener('click', () => {
          if (state.yen < d.price) { toast('Not enough cash. Find an ATM at the convenience store.'); return; }
          addYen(-d.price);
          closeSheet();
          const node = el('div', 'toast-line');
          node.append(el('div', 'toast-ja', `ガコン！ ${d.ja}`), el('div', 'toast-sub', `${d.kana} · ${d.en} (${d.tempEn}) · −¥${d.price}`));
          toast(node, 3500);
        });
        grid.append(b);
      });
      openSheet('自動販売機 Vending machine', [
        grid,
        el('p', 'sign-note', 'Blue labels つめた〜い are cold, red あったか〜い are hot. 自動販売機 (じどうはんばいき), often just 自販機 (じはんき).'),
      ]);
    } else if (kind === 'omikuji') {
      if (state.yen < 100) { toast('Fortunes cost ¥100. You are out of cash.'); return; }
      const fortunes = [
        { ja: '大吉', kana: 'だいきち', en: 'Great blessing! The best possible fortune.' },
        { ja: '中吉', kana: 'ちゅうきち', en: 'Middle blessing.' },
        { ja: '小吉', kana: 'しょうきち', en: 'Small blessing.' },
        { ja: '吉', kana: 'きち', en: 'Blessing.' },
        { ja: '末吉', kana: 'すえきち', en: 'Future blessing: good luck is on its way.' },
        { ja: '凶', kana: 'きょう', en: 'Bad luck. Tie it to the rack and leave it behind!' },
      ];
      const f = fortunes[Math.floor(Math.random() * fortunes.length)];
      addYen(-100);
      openSheet('おみくじ Fortune', [
        el('div', 'fortune-big', f.ja),
        el('div', 'sign-kana', f.kana),
        el('div', 'sign-en', f.en),
        el('p', 'sign-note', '吉 (きち) means good fortune and 凶 (きょう) bad fortune. 大 big, 中 middle, 小 small, 末 end/future.'),
      ]);
    } else if (kind === 'pray') {
      openOrderGame({
        title: '拝殿 · Praying at the shrine',
        intro: state.day.chozu
          ? 'Your hands are purified. Now pray the shrine way: tap the steps in the right order.'
          : 'Tip: people purify their hands at the 手水舎 first. You can still pray: tap the steps in the right order.',
        steps: [
          { ja: 'お賽銭を入れる', kana: 'おさいせんをいれる', en: 'Toss a coin in the box' },
          { ja: '鈴を鳴らす', kana: 'すずをならす', en: 'Ring the bell' },
          { ja: '二礼', kana: 'にれい', en: 'Bow deeply twice' },
          { ja: '二拍手', kana: 'にはくしゅ', en: 'Clap twice, then pray silently' },
          { ja: '一礼', kana: 'いちれい', en: 'Bow once more' },
        ],
        hint: '二礼二拍手一礼 (にれい・にはくしゅ・いちれい): bow twice, clap twice, bow once. A ¥5 coin (五円, ごえん) is lucky because it sounds like ご縁, a good connection.',
        done: () => {
          addYen(-5);
          const node = el('div', 'toast-line');
          node.append(el('div', 'toast-ja', '🙏 お参りしました'), el('div', 'toast-sub', 'おまいりしました · You prayed at the shrine (−¥5)'));
          toast(node, 3500);
          if (state.day.chozu) tickSpecial('pray');
        },
      });
    } else if (kind === 'chozu') {
      openOrderGame({
        title: '手水舎 · Purify your hands',
        intro: 'Before praying, purify yourself with the water. Tap the steps in the right order.',
        steps: [
          { ja: '左手を清める', kana: 'ひだりてをきよめる', en: 'Hold the ladle in your right hand and rinse your left hand' },
          { ja: '右手を清める', kana: 'みぎてをきよめる', en: 'Switch hands and rinse your right hand' },
          { ja: '口をすすぐ', kana: 'くちをすすぐ', en: 'Pour water into your left palm and rinse your mouth (never drink from the ladle)' },
          { ja: '柄を清める', kana: 'えをきよめる', en: 'Tilt the ladle up so the water rinses the handle' },
        ],
        hint: '清める (きよめる) means to purify. 左 (ひだり) left, 右 (みぎ) right, 手 (て) hand, 口 (くち) mouth.',
        done: () => {
          state.day.chozu = true;
          persist();
          const node = el('div', 'toast-line');
          node.append(el('div', 'toast-ja', '💧 清めました'), el('div', 'toast-sub', 'きよめました · Purified. Now go and pray at the 拝殿.'));
          toast(node, 3500);
        },
      });
    } else if (kind === 'ema') {
      const wishes = [
        { ja: '旅行安全', kana: 'りょこうあんぜん', en: 'A safe trip' },
        { ja: '家内安全', kana: 'かないあんぜん', en: 'Safety and health for my family' },
        { ja: '合格祈願', kana: 'ごうかくきがん', en: 'Passing my exams' },
        { ja: '商売繁盛', kana: 'しょうばいはんじょう', en: 'Success in business' },
        { ja: '恋愛成就', kana: 'れんあいじょうじゅ', en: 'Finding love' },
        { ja: '無病息災', kana: 'むびょうそくさい', en: 'Good health, free of illness' },
      ];
      const list = el('div', 'scene-options');
      wishes.forEach(wi => {
        const b = el('button', 'scene-option');
        b.append(el('div', 'scene-option-title', wi.ja), el('div', 'scene-option-desc', `${wi.kana} · ${wi.en}`));
        b.addEventListener('click', () => {
          if (state.yen < 500) { toast('An ema costs ¥500 and you are out of cash.'); return; }
          addYen(-500);
          closeSheet();
          const node = el('div', 'toast-line');
          node.append(el('div', 'toast-ja', `絵馬：${wi.ja}`), el('div', 'toast-sub', `You wrote “${wi.en}” on an ema and hung it up (−¥500)`));
          toast(node, 4000);
        });
        list.append(b);
      });
      openSheet('絵馬 · Write a wish (¥500)', [
        el('p', null, 'Pick a wish to write on your wooden plaque. Each one is a classic four-kanji phrase (四字熟語).'),
        list,
        el('p', 'sign-note', '祈願 (きがん) is a prayer for something, 安全 (あんぜん) safety, 成就 (じょうじゅ) fulfilment.'),
      ]);
    } else if (kind === 'gacha') {
      const prizes = [
        { ja: 'ミニ寿司キーホルダー', kana: 'みにすし きーほるだー', en: 'Mini sushi keyring' },
        { ja: '招き猫', kana: 'まねきねこ', en: 'Beckoning lucky cat' },
        { ja: 'たこ焼きストラップ', kana: 'たこやき すとらっぷ', en: 'Takoyaki phone charm' },
        { ja: 'ミニ自動販売機', kana: 'みに じどうはんばいき', en: 'Tiny vending machine' },
        { ja: 'だるま', kana: 'だるま', en: 'Daruma wishing doll' },
        { ja: '電車のフィギュア', kana: 'でんしゃの ふぃぎゅあ', en: 'Little train figure' },
      ];
      const turn = el('button', 'btn btn-primary', 'Insert ¥300 and turn the handle');
      const out = el('div', 'gacha-out');
      turn.addEventListener('click', () => {
        if (state.yen < 300) { toast('Gachapon takes ¥100 coins: ¥300 needed.'); return; }
        addYen(-300);
        const pz = prizes[Math.floor(Math.random() * prizes.length)];
        out.replaceChildren(el('div', 'fortune-big', '🟡'), el('div', 'sign-big', pz.ja), el('div', 'sign-kana', pz.kana), el('div', 'sign-en', pz.en));
      });
      openSheet('ガチャガチャ · Capsule toys', [
        el('p', null, 'ガチャ ガチャ! Put in three ¥100 coins, turn the handle, and see what comes out.'),
        turn, out,
        el('p', 'sign-note', 'Named after the sound the handle makes. Also called ガチャポン or カプセルトイ.'),
      ]);
    } else if (kind === 'parking') {
      openSheet('精算機 · Parking machine', [
        el('div', 'sign-big', '30分 200円'),
        el('div', 'sign-kana', 'さんじゅっぷん にひゃくえん'),
        el('div', 'sign-en', '¥200 per 30 minutes'),
        el('p', 'sign-note', '精算機 (せいさんき) is the machine where you settle the fee before driving out: enter your space number (駐車番号), then pay. 最大料金 (さいだいりょうきん) is the daily maximum.'),
      ]);
    } else if (kind === 'postbox') {
      openSheet('ポスト Post box', [
        el('div', 'sign-big postbox', '〒'),
        el('div', 'sign-kana', 'ゆうびん ・ ぽすと'),
        el('p', 'sign-note', '〒 is the symbol of Japan Post (郵便, ゆうびん). Red post boxes take letters and postcards; stamps are sold at post offices and convenience stores.'),
      ]);
    }
  }

  // Tap the steps of a ritual in the right order (praying, purifying hands).
  function openOrderGame(cfg) {
    const order = cfg.steps;
    let next = 0;
    const done = el('div', 'order-done');
    const status = el('p', 'sign-note', cfg.intro);
    const grid = el('div', 'order-grid');
    Convo.shuffled(order.map((st, i) => ({ ...st, i }))).forEach(st => {
      const b = el('button', 'order-btn');
      b.append(el('div', 'order-ja', st.ja), el('div', 'order-kana', st.kana));
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (st.i !== next) {
          status.textContent = `Not yet: 「${st.ja}」 comes later. What do you do first?`;
          b.classList.add('wrong');
          setTimeout(() => b.classList.remove('wrong'), 400);
          return;
        }
        b.disabled = true;
        b.classList.add('ok');
        done.append(el('div', 'order-step', `${next + 1}. ${st.ja}: ${st.en}`));
        next += 1;
        status.textContent = next < order.length ? 'Right! What comes next?' : 'Well done!';
        if (next === order.length) {
          done.append(el('p', 'sign-note', cfg.hint));
          cfg.done();
        }
      });
      grid.append(b);
    });
    openSheet(cfg.title, [status, grid, done]);
  }

  function tickSpecial(kind) {
    const task = todaysTasks().find(t => t.special === kind && !state.day.done.includes(t.id));
    if (!task) return;
    state.day.done.push(task.id);
    persist();
    refreshHud();
    setTimeout(() => toast('Task done!', 2500), 3600);
  }

  // ---------- あさひ町 fixtures: number tickets, karaoke, fitting room, genkan ----------

  function stepStaffId(stepId) {
    return (visit && visit.staffFor && visit.staffFor[stepId]) || visit.room.steps[stepId].staff;
  }

  function lineToast(ja, sub, ms = 4000) {
    const node = el('div', 'toast-line');
    node.append(el('div', 'toast-ja', ja), el('div', 'toast-sub', sub));
    toast(node, ms);
  }

  function takeNumber() {
    if (visit.number) { lineToast(`${visit.number}番`, `Your number is ${visit.number}. ${visit.called ? 'It has been called: go to the counter!' : 'Wait until it is called.'}`); return; }
    visit.number = 31 + Math.floor(Math.random() * 40);
    lineToast(`番号札：${visit.number}番`, `ばんごうふだ · You took number ${visit.number}. Wait on the bench until it shows on the screen or is called.`, 4500);
    addTimer(6, () => {
      const windows = [['clerk', 1], ['clerk2', 2]];
      const [id, n] = windows[Math.floor(Math.random() * windows.length)];
      visit.called = true;
      visit.calledTo = id;
      visit.staffFor = { send: id };
      const st = staffById(id);
      if (st) say(st, {
        ja: `${visit.number}番の番号札をお持ちのお客様、${n}番窓口へどうぞ。`,
        kana: `${visit.number}ばんの ばんごうふだを おもちの おきゃくさま、${n}ばん まどぐちへ どうぞ。`,
        en: `Customer holding number ${visit.number}, please come to counter ${n}.`,
      });
    });
  }

  function ringPhone() {
    if (!visit || visit.done.has('extend') || visit.phoneRinging) return;
    visit.phoneRinging = true;
    lineToast('📞 プルルルル…', 'The room phone is ringing! It’s the front desk. Pick it up and say はい.', 5000);
  }

  function answerPhone() {
    if (!visit.phoneRinging) {
      lineToast('フロント直通', 'ふろんと ちょくつう · A direct line to the front desk. They will call you when your time is nearly up.');
      return;
    }
    visit.phoneRinging = false;
    startStage('extend');
    if (talkWho && !talkEl.hidden) talkWho.textContent = 'On the phone with the front desk';
  }

  function openSongMenu() {
    if (!visit.done.has('reception')) { toast('Book a room at the 受付 first.', 3000); return; }
    const genres = [
      { ja: 'J-POP', kana: 'じぇいぽっぷ', en: 'Japanese pop' },
      { ja: 'アニメソング', kana: 'あにめそんぐ', en: 'Anime songs (アニソン)' },
      { ja: '演歌', kana: 'えんか', en: 'Enka (traditional ballads)' },
      { ja: '洋楽', kana: 'ようがく', en: 'Western songs' },
    ];
    const list = el('div', 'scene-options');
    genres.forEach(g => {
      const b = el('button', 'scene-option');
      b.append(el('div', 'scene-option-title', g.ja), el('div', 'scene-option-desc', `${g.kana} · ${g.en}`));
      b.addEventListener('click', () => { closeSheet(); lineToast('予約しました ♪', 'よやくしました · Song booked! It starts after the one playing now.'); });
      list.append(b);
    });
    const words = el('div', 'song-words');
    [['曲名', 'きょくめい', 'song title'], ['歌手名', 'かしゅめい', 'singer'], ['予約', 'よやく', 'book a song'], ['演奏停止', 'えんそうていし', 'stop the song'], ['採点', 'さいてん', 'scoring'], ['音量', 'おんりょう', 'volume']]
      .forEach(([ja, kana, en]) => words.append(el('span', 'song-word', `${ja} (${kana}) ${en}`)));
    openSheet('曲を選ぶ · Pick a song', [
      el('p', null, 'The touch-screen remote (デンモク) lets you search by song title or singer. Pick a genre:'),
      list,
      el('p', 'sign-note', 'Words on the remote:'), words,
    ]);
  }

  function drinkBar() {
    if (!visit.done.has('reception')) { toast('Book a room at the 受付 first.', 3000); return; }
    const drinks = [['ウーロン茶', 'うーろんちゃ', 'Oolong tea'], ['メロンソーダ', 'めろんそーだ', 'Melon soda'], ['カルピス', 'かるぴす', 'Calpis'], ['コーラ', 'こーら', 'Cola']];
    const [ja, kana, en] = drinks[Math.floor(Math.random() * drinks.length)];
    lineToast(`🥤 ${ja}`, `${kana} · You poured yourself a ${en}. With the drink-bar plan (飲み放題), refills are free.`);
  }

  function openFitting() {
    if (!visit.basket.length) { toast('Pick something from the racks first, then try it on.', 3500); return; }
    const item = visit.basket[visit.basket.length - 1];
    const fits = [
      { ja: 'ちょうどいい！', kana: 'ちょうどいい', en: 'It fits just right!' },
      { ja: 'ちょっと大きい…', kana: 'ちょっとおおきい', en: 'A bit big… Ask for a smaller size: 小さいサイズはありますか？' },
      { ja: 'ちょっと小さい…', kana: 'ちょっとちいさい', en: 'A bit small… Ask for a bigger size: 大きいサイズはありますか？' },
      { ja: '似合う！', kana: 'にあう', en: 'It suits you!' },
    ];
    const f = fits[Math.floor(Math.random() * fits.length)];
    openSheet('試着室 · Fitting room', [
      el('p', null, `You take off your shoes (靴を脱ぐ), step in and try on the ${item.en.toLowerCase()} (${item.ja}).`),
      el('div', 'sign-big', f.ja),
      el('div', 'sign-kana', f.kana),
      el('div', 'sign-en', f.en),
      el('p', 'sign-note', 'The assistant may ask いかがですか？ (How is it?). Answer with ちょうどいいです, ちょっと大きいです or ちょっと小さいです.'),
    ]);
  }

  function takeOffShoes() {
    if (visit.shoesOff) { toast('Your shoes are already in the cupboard. Slippers are on!', 2500); return; }
    visit.shoesOff = true;
    lineToast('靴を脱ぎました', 'くつをぬぎました · You took off your shoes, put them in the cupboard and stepped into slippers (スリッパ). Leave the slippers at the edge of the tatami: walk on tatami in socks.', 5500);
  }

  // ATM mini-game: pick the right Japanese buttons.
  function openAtm() {
    const body = el('div', 'atm');
    const screen = el('div', 'atm-screen');
    const hint = el('p', 'sign-note');
    body.append(screen, hint);
    const show = (title, buttons, note) => {
      screen.replaceChildren(el('div', 'atm-title', title));
      const grid = el('div', 'atm-grid');
      buttons.forEach(b => {
        const btn = el('button', 'atm-btn', b.ja);
        btn.addEventListener('click', b.go);
        grid.append(btn);
      });
      screen.append(grid);
      hint.textContent = note;
    };
    const wrong = text => () => { hint.textContent = text; };
    const amounts = () => show('金額を選んでください', [
      { ja: '1万円', go: () => done(10000) },
      { ja: '2万円', go: () => done(20000) },
      { ja: '3万円', go: () => done(30000) },
      { ja: '取消', go: start },
    ], 'Choose an amount: 金額 (きんがく). 万 (まん) is 10,000, so 1万円 is ¥10,000.');
    const done = amount => {
      addYen(amount);
      screen.replaceChildren(el('div', 'atm-title', 'お取り引きありがとうございました'), el('div', 'atm-cash', `+${yenText(amount)}`));
      hint.textContent = 'お取り引きありがとうございました: “Thank you for your transaction.” Don’t forget your card (カード) and cash!';
    };
    const start = () => show('お取り引きを選んでください', [
      { ja: 'お引き出し', go: amounts },
      { ja: 'お預け入れ', go: wrong('お預け入れ (おあずけいれ) is a deposit. You want to take money out.') },
      { ja: '残高照会', go: wrong('残高照会 (ざんだかしょうかい) is a balance check. You want to take money out.') },
      { ja: '振込', go: wrong('振込 (ふりこみ) is a bank transfer. You want to take money out.') },
    ], 'Choose a transaction: お取り引き. You want to withdraw cash. Which button is it?');
    start();
    openSheet('ATM', [body]);
  }

  function showTasks() {
    const tasks = todaysTasks();
    const list = el('div', 'task-list');
    tasks.forEach(t => {
      const done = state.day.done.includes(t.id);
      const row = el('div', `task-row${done ? ' done' : ''}`);
      row.append(el('span', 'task-check', done ? '✓' : ''), el('span', null, t.text));
      list.append(row);
    });
    openSheet('Today’s tasks', [list, el('p', 'sign-note', 'New tasks every day. Finish the conversation at each place (the staff will wrap it up) to tick it off and collect a stamp.')]);
  }

  function showStamps() {
    const nodes = [];
    [C, ...Object.values(AREAS).filter(a => a !== C)].forEach(area => {
      const ids = Object.keys(area.PLACES);
      const got = ids.filter(id => state.stamps[id]).length;
      nodes.push(el('div', 'stamp-area', `${area.NAME} · ${got} of ${ids.length}`));
      const grid = el('div', 'stamp-grid');
      ids.forEach(id => {
        const p = area.PLACES[id];
        const n = state.stamps[id] || 0;
        const cell = el('div', `stamp-cell${n ? ' got' : ''}`);
        cell.append(el('div', 'stamp', p.stamp), el('div', 'stamp-name', p.en), el('div', 'stamp-count', n ? `×${n}` : '—'));
        grid.append(cell);
      });
      nodes.push(grid);
    });
    const metHere = encounters.filter(e => state.day.met.includes(e.id)).length;
    nodes.push(el('p', 'sign-note', `People you talked to today in ${C.NAME}: ${metHere} of ${encounters.length}. Look for someone with a speech mark.`));
    openSheet('Stamp book', nodes);
  }

  function showMap() {
    const wrap = el('div', 'map-wrap');
    const mc = el('canvas', 'map-canvas');
    const pr = window.devicePixelRatio || 1;
    const s = Math.min(2, (Math.min(window.innerWidth, 560) - 48) / WPX) * pr;
    mc.width = Math.round(WPX * s);
    mc.height = Math.round(HPX * s);
    mc.style.width = `${mc.width / pr}px`;
    const m = mc.getContext('2d');
    m.imageSmoothingEnabled = false;
    m.drawImage(base, 0, 0, mc.width, mc.height);
    m.fillStyle = 'rgba(0,0,0,0.15)';
    m.fillRect(0, 0, mc.width, mc.height);
    const fs = 9.5 * pr;
    m.font = `700 ${fs}px -apple-system, sans-serif`;
    m.textAlign = 'center';
    C.BUILDINGS.filter(b => b.place).forEach(b => {
      const x = (b.x + b.w / 2) * T * s;
      const y = (b.y + b.h / 2) * T * s;
      const label = C.PLACES[b.place].short;
      const tw = m.measureText(label).width;
      m.fillStyle = 'rgba(255,255,255,0.9)';
      m.fillRect(x - tw / 2 - 3, y - fs * 0.75, tw + 6, fs * 1.3);
      m.fillStyle = '#2b2620';
      m.fillText(label, x, y + fs * 0.3);
    });
    m.fillStyle = '#e76f51';
    m.beginPath();
    m.arc(player.x * s, (player.y - 6) * s, 6 * pr, 0, Math.PI * 2);
    m.fill();
    m.strokeStyle = '#fff';
    m.lineWidth = 2 * pr;
    m.stroke();
    wrap.append(mc);
    const other = (C.TRAIN_TO || []).map(t => t.ja).join(', ');
    openSheet(`Map of ${C.NAME}`, [wrap, el('p', 'sign-note', `The orange dot is you. Tap a building on the street to walk to its door.${other ? ` Trains from the station go to ${other}.` : ''}`)]);
  }

  function showSettings() {
    const seg = (label, options, current, onPick) => {
      const row = el('div', 'pr-row');
      row.append(el('span', 'pr-label', label));
      const box = el('div', 'pr-seg');
      Object.entries(options).forEach(([key, opt]) => {
        const b = el('button', `btn btn-small pr-seg-btn${key === current ? ' active' : ''}`, opt.label);
        b.addEventListener('click', () => {
          onPick(key);
          box.querySelectorAll('.pr-seg-btn').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
        });
        box.append(b);
      });
      row.append(box);
      return row;
    };
    const voiceLink = el('a', 'btn btn-small', 'Voice settings');
    voiceLink.href = 'index.html#voice';
    const voiceRow = el('div', 'pr-row');
    voiceRow.append(el('span', 'pr-label', 'Listen voice'), voiceLink);
    const reset = el('button', 'btn btn-small', 'Reset city progress');
    reset.addEventListener('click', () => {
      if (!confirm('Reset your cash, stamps and today’s tasks in the city?')) return;
      try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ }
      location.reload();
    });
    const resetRow = el('div', 'pr-row');
    resetRow.append(el('span', 'pr-label', 'Cash, stamps, tasks'), reset);
    const help = el('button', 'btn btn-small', 'How to play');
    help.addEventListener('click', showHelp);
    const helpRow = el('div', 'pr-row');
    helpRow.append(el('span', 'pr-label', 'Controls and tips'), help);
    openSheet('Settings', [
      helpRow,
      seg('Level', Convo.LEVELS, Convo.level(), k => save(Convo.LEVEL_STORE, k)),
      seg('Surprises', Convo.SURPRISES, Convo.surpriseLevel(), k => save(Convo.SURPRISE_STORE, k)),
      voiceRow,
      resetRow,
      el('p', 'sign-note', 'These are the same settings as Practice with AI.'),
    ]);
  }

  function showAreaIntro() {
    openSheet(`Welcome to ${C.NAME}`, [el('ul', 'pr-list', undefined)]);
    const ul = sheetBody.querySelector('.pr-list');
    (C.INTRO || []).forEach(t => ul.append(el('li', null, t)));
  }

  function showHelp() {
    openSheet('Welcome to さくら町', [
      el('p', null, 'You just arrived at さくら駅 (Sakura Station). Explore the neighbourhood and get through a day in Japanese.'),
      el('ul', 'pr-list', undefined),
    ]);
    const ul = sheetBody.querySelector('.pr-list');
    [
      'Walk: drag anywhere on the screen (or use the arrow keys / WASD).',
      'Tap a shop, a person or any spot to walk there.',
      'Tap any Japanese sign to read it.',
      'Go into shops, the station, the hotel and more to talk with the staff.',
      'People with a speech mark want to talk to you.',
      'Check Tasks for today’s goals and collect a stamp at every place.',
      'Take the train from the station (through the ticket gates) to visit あさひ町, one stop away.',
    ].forEach(t => ul.append(el('li', null, t)));
  }

  document.getElementById('hud-tasks').addEventListener('click', showTasks);
  document.getElementById('hud-stamps').addEventListener('click', showStamps);
  document.getElementById('hud-map').addEventListener('click', showMap);
  document.getElementById('hud-settings').addEventListener('click', showSettings);

  // ---------- inside a place: the conversation scene ----------

  const sceneEl = document.getElementById('scene');
  const sceneTitle = document.getElementById('scene-title');
  const sceneSub = document.getElementById('scene-sub');
  const sceneArt = document.getElementById('scene-art');
  const sceneBody = document.getElementById('scene-body');
  const leaveBtn = document.getElementById('scene-leave');
  leaveBtn.addEventListener('click', () => leaveScene());

  let session = null;
  let sceneCtx = null;

  const CITY_SCHEMA = JSON.parse(JSON.stringify(Convo.TURN_SCHEMA));
  CITY_SCHEMA.properties.paid_yen = { type: 'INTEGER' };

  function cityPrompt() {
    return `WHERE THIS HAPPENS: ${C.MAP_DESCRIPTION}
If the learner asks how to get somewhere, give directions that match this map. The learner is in ${C.NAME} right now.

MONEY: The learner is carrying ${yenText(state.yen)} in cash and also has a credit card and an IC train card. Use realistic prices for this kind of place in Japan. When the learner pays with cash in their latest message (or clearly agrees to pay in cash), set paid_yen to what the cash payment costs them (the price, after any change you give back); otherwise set paid_yen to 0. Card and IC card payments are 0. If they do not have enough cash, react the way staff really would.`;
  }

  function hasKey() { return !!Gemini.getKey(); }

  function noKeySheet() {
    const link = el('a', 'btn btn-primary', 'Add my Gemini key');
    link.href = 'index.html#practice';
    openSheet('Connect your free Gemini key', [
      el('p', null, 'Conversations in the city use the same free Gemini key as Practice with AI. Add it there once, then come back.'),
      link,
      el('p', 'sign-note', 'You can still walk around, read signs, use the ATM, vending machines and fortunes without a key.'),
    ]);
  }

  function openScene(title, sub, interior, look) {
    sceneTitle.textContent = title;
    sceneSub.textContent = sub || '';
    sceneEl.hidden = false;
    sceneEl.dataset.interior = interior;
    state.x = Math.round(player.x);
    state.y = Math.round(player.y);
    persist();
    pauseWorld(true);
    drawInterior(interior, look);
  }

  function leaveScene() {
    if (session) { session.stop(); session = null; }
    if (window.Voice) Voice.stop();
    sceneEl.hidden = true;
    sceneBody.replaceChildren();
    // Step back out of the doorway.
    player.dir = 'down';
    refreshHud();
    pauseWorld(false);
  }

  function openPlace(placeId) {
    const place = C.PLACES[placeId];
    if (!place) return;
    if (window.CITY_INTERIORS.ROOMS[placeId]) { enterInterior(placeId); return; }
    openScene(place.name, place.en, place.interior, place.look);
    const opts = place.options;
    if (opts.length === 1 && opts[0].scenario) { startPlaceConversation(placeId, opts[0]); return; }
    sceneBody.replaceChildren();
    const list = el('div', 'scene-options');
    list.append(el('div', 'scene-prompt', 'What would you like to do?'));
    opts.forEach(o => {
      const scenario = o.scenario ? SCENARIOS.find(s => s.id === o.scenario) : null;
      const btn = el('button', 'scene-option');
      btn.append(el('div', 'scene-option-title', o.label || (scenario && scenario.title)));
      if (scenario) btn.append(el('div', 'scene-option-desc', scenario.blurb));
      const task = todaysTasks().find(t => t.place === placeId && t.scenario === o.scenario && !state.day.done.includes(t.id));
      if (task) btn.append(el('div', 'scene-option-task', 'Today’s task'));
      btn.addEventListener('click', () => {
        if (o.special === 'atm') { openAtm(); return; }
        startPlaceConversation(placeId, o);
      });
      list.append(btn);
    });
    sceneBody.append(list);
  }

  function startConversation(scenario, cfg) {
    if (!hasKey()) {
      sceneBody.replaceChildren(el('div', 'scene-prompt', 'Add your Gemini key to talk here.'));
      noKeySheet();
      return;
    }
    const { setup, twists } = Convo.pickSituation(scenario);
    sceneBody.replaceChildren();
    session = Convo.start({
      mount: sceneBody,
      scenario,
      setup,
      twists,
      schema: CITY_SCHEMA,
      extraPrompt: cityPrompt,
      staffName: cfg.staffName,
      finishLabel: 'Review',
      doneLabel: 'Back to the street',
      onDone: () => leaveScene(),
      onTurn: turn => handlePaid(turn),
      onSceneFinished: (turn, api) => {
        const msg = cfg.onComplete();
        api.addNotice(`${msg} Tap Leave to go back outside, Review for feedback, or keep talking.`);
      },
    });
  }

  function startPlaceConversation(placeId, option) {
    const place = C.PLACES[placeId];
    const baseScenario = SCENARIOS.find(s => s.id === option.scenario);
    if (!baseScenario) return;
    const scenario = option.override ? { ...baseScenario, ...option.override } : baseScenario;
    startConversation(scenario, {
      staffName: place.staff,
      onComplete: () => {
        state.stamps[placeId] = (state.stamps[placeId] || 0) + 1;
        const task = todaysTasks().find(t => t.place === placeId && t.scenario === option.scenario);
        let msg = `Stamp collected: 「${place.stamp}」.`;
        if (task && !state.day.done.includes(task.id)) {
          state.day.done.push(task.id);
          msg += ' Task done!';
        }
        if (placeId === 'temple') {
          state.day.gate = true;
          msg += ' The temple gate is open for you today.';
        }
        persist();
        refreshHud();
        toast(msg, 3500);
        return msg;
      },
    });
  }

  function openEncounter(e) {
    openScene(e.scenario.title, 'On the street', 'street', e.look);
    startConversation(e.scenario, {
      staffName: e.scenario.staffName,
      onComplete: () => {
        if (!state.day.met.includes(e.id)) state.day.met.push(e.id);
        persist();
        refreshHud();
        return 'Nice chat!';
      },
    });
  }

  // ---------- interior art ----------

  const ART_W = 240;
  const ART_H = 80;
  const art = document.createElement('canvas');
  art.width = ART_W;
  art.height = ART_H;

  const INTERIORS = {
    ramen: { wall: '#3a2a20', floor: '#5a4636', counter: '#c99a5b', staff: { top: '#ffffff', bottom: '#2b2b2b', hair: '#1a1a1a', apron: '#1f1712', cap: '#ffffff' } },
    izakaya: { wall: '#3b2618', floor: '#4a3626', counter: '#b07a45', staff: { top: '#1d2f4f', bottom: '#1c1c1c', hair: '#2a1d14', apron: '#1c1c1c' } },
    sushi: { wall: '#e3cfa5', floor: '#8a6d44', counter: '#efe0bf', staff: { top: '#ffffff', bottom: '#ffffff', hair: '#141414', cap: '#ffffff' } },
    cafe: { wall: '#efe2c6', floor: '#8a6448', counter: '#6e4c33', staff: { top: '#f4f1ea', bottom: '#3b2a20', hair: '#3b2a1a', apron: '#2f5e3b' } },
    conbini: { wall: '#f4f6f6', floor: '#d9dcdc', counter: '#cfd4d6', staff: { top: '#1b5fa8', bottom: '#2b2b2b', hair: '#141414' } },
    hotel: { wall: '#e9e1d2', floor: '#b39b7a', counter: '#7a5a40', staff: { top: '#1f3a5f', bottom: '#1f2d4a', hair: '#141414', tie: true } },
    station: { wall: '#dfe4e6', floor: '#b9bdbf', counter: '#8fa0aa', staff: { top: '#2d4f6a', bottom: '#1f2d4a', hair: '#141414', cap: '#2d4f6a' } },
    pharmacy: { wall: '#f4f6f3', floor: '#dfe5df', counter: '#ffffff', staff: { top: '#ffffff', bottom: '#4a5a6a', hair: '#2a1d14' } },
    souvenir: { wall: '#fbf3e3', floor: '#c9a77a', counter: '#a52a2a', staff: { top: '#a52a2a', bottom: '#2b2b2b', hair: '#3a2a1a', apron: '#fbf3e3' } },
    koban: { wall: '#eeeae2', floor: '#bfb9ad', counter: '#9aa3ab', staff: { top: '#2b3f66', bottom: '#1d2a44', hair: '#141414', cap: '#1d2a44' } },
    onsen: { wall: '#6b5038', floor: '#c9b38f', counter: '#8a6a4a', staff: { top: '#5a7a9a', bottom: '#3a3a3a', hair: '#d0d0d0' } },
    booth: { wall: '#7a5236', floor: '#d8cfb8', counter: '#5a3a22', staff: { top: '#3a3a5a', bottom: '#2b2b2b', hair: '#141414' } },
    taxi: { wall: '#9cc3e0', floor: '#2b2b2b', counter: '#3a3a3a', staff: { top: '#2b2b2b', bottom: '#2b2b2b', hair: '#141414', cap: '#2b2b2b' } },
    street: { wall: '#bfe0f2', floor: '#d9d3c7', counter: null },
    takoyaki: { wall: '#e9dcc3', floor: '#c98a6a', counter: '#b07a45', staff: { top: '#ffffff', bottom: '#2b2b2b', hair: '#1a1a1a', apron: '#c8321f', cap: '#ffffff' } },
    taiyaki: { wall: '#e9dcc3', floor: '#c98a6a', counter: '#b07a45', staff: { top: '#ffffff', bottom: '#2b2b2b', hair: '#1a1a1a', apron: '#2f5e8a', cap: '#ffffff' } },
    juyosho: { wall: '#f6efe0', floor: '#d8cfb8', counter: '#7a1e14', staff: { top: '#ffffff', bottom: '#c0392b', hair: '#141414' } },
  };

  function drawInterior(kind, look) {
    const def = INTERIORS[kind] || INTERIORS.street;
    const a = art.getContext('2d');
    a.clearRect(0, 0, ART_W, ART_H);
    rect(a, 0, 0, ART_W, ART_H, def.wall);
    rect(a, 0, 58, ART_W, 22, def.floor);
    const staffLook = look || def.staff;

    switch (kind) {
      case 'ramen':
        rect(a, 0, 0, ART_W, 8, '#b3261e');
        for (let i = 0; i < 9; i++) { rect(a, 12 + i * 12, 14, 9, 22, '#f1e3c2'); rect(a, 14 + i * 12, 17, 5, 1, '#3a2a20'); rect(a, 14 + i * 12, 21, 5, 1, '#3a2a20'); }
        rect(a, 188, 18, 30, 36, '#d9d9d9'); rect(a, 190, 20, 26, 12, '#3b5a7a');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rect(a, 191 + i * 8, 35 + j * 7, 6, 5, '#f2c230');
        break;
      case 'izakaya':
        for (let i = 0; i < 6; i++) lantern(a, 16 + i * 38, 4);
        for (let i = 0; i < 10; i++) { rect(a, 20 + i * 20, 20, 12, 22, '#f1e3c2'); rect(a, 23 + i * 20, 24, 6, 1, '#3b2618'); }
        for (let i = 0; i < 8; i++) rect(a, 30 + i * 22, 44, 5, 10, ['#2f6b3a', '#8a3a2a', '#e8e2d0'][i % 3]);
        break;
      case 'sushi':
        rect(a, 0, 0, ART_W, 6, '#5a4128');
        for (let i = 0; i < 8; i++) { rect(a, 16 + i * 26, 12, 18, 26, '#fff8e8'); rect(a, 19 + i * 26, 16, 12, 1, '#1d2f4f'); rect(a, 19 + i * 26, 20, 12, 1, '#1d2f4f'); }
        break;
      case 'cafe':
        for (let i = 0; i < 3; i++) { rect(a, 14, 12 + i * 14, 70, 2, '#6e4c33'); for (let j = 0; j < 6; j++) rect(a, 18 + j * 11, 6 + i * 14, 7, 6, ['#ffffff', '#c9a77a', '#7a9a5a'][(i + j) % 3]); }
        rect(a, 170, 22, 40, 30, '#c0c4c8'); rect(a, 176, 28, 28, 8, '#3a3a3a'); rect(a, 182, 40, 6, 6, '#6e4c33');
        rect(a, 220, 30, 12, 26, '#3f7a3a');
        break;
      case 'conbini':
        for (let i = 0; i < 3; i++) for (let j = 0; j < 20; j++) rect(a, 6 + j * 7, 8 + i * 15, 6, 10, ['#e05d44', '#f2c230', '#5aa64a', '#6aa0d6', '#ffffff', '#e88fb0'][(i * 3 + j) % 6]);
        rect(a, 160, 12, 30, 42, '#3b5a7a'); rect(a, 164, 16, 22, 14, '#9ec3db'); rect(a, 164, 34, 22, 3, '#dfe9f2');
        rect(a, 196, 10, 38, 44, '#e9eef0'); for (let i = 0; i < 4; i++) rect(a, 200, 14 + i * 10, 30, 7, '#b4d3e6');
        break;
      case 'hotel':
        rect(a, 20, 10, 50, 30, '#7a5a40'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) rect(a, 24 + i * 12, 14 + j * 8, 8, 5, '#c9a54a');
        rect(a, 180, 10, 20, 20, '#ffffff'); rect(a, 189, 13, 1, 8, '#333'); rect(a, 189, 20, 6, 1, '#333');
        rect(a, 214, 26, 14, 30, '#3f7a3a');
        break;
      case 'station':
        for (let i = 0; i < 4; i++) { rect(a, 20 + i * 52, 8, 44, 40, '#7d8f9a'); rect(a, 22 + i * 52, 10, 40, 36, '#cfe3ee'); rect(a, 36 + i * 52, 34, 12, 4, '#7d8f9a'); }
        rect(a, 0, 0, ART_W, 6, '#2d6a4f');
        break;
      case 'pharmacy':
        for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) rect(a, 8 + j * 10, 8 + i * 15, 8, 10, ['#ffffff', '#d5ecdc', '#f2f2a0', '#f5c6c6'][(i + j) % 4]);
        rect(a, 190, 12, 30, 30, '#1f8a4c'); rect(a, 202, 16, 6, 22, '#ffffff'); rect(a, 194, 24, 22, 6, '#ffffff');
        break;
      case 'souvenir':
        for (let i = 0; i < 3; i++) for (let j = 0; j < 11; j++) { rect(a, 8 + j * 20, 10 + i * 15, 16, 10, ['#e05d44', '#f2c230', '#6aa0d6', '#5aa64a', '#e88fb0'][(i + j) % 5]); rect(a, 15 + j * 20, 10 + i * 15, 2, 10, '#fff6e0'); }
        break;
      case 'koban':
        rect(a, 20, 8, 70, 44, '#ffffff'); rect(a, 22, 10, 66, 40, '#e6efe0');
        for (let i = 0; i < 5; i++) rect(a, 24, 14 + i * 8, 62, 2, '#c9b38f');
        rect(a, 50, 12, 2, 36, '#c9b38f');
        rect(a, 200, 8, 10, 10, '#e32b2b');
        break;
      case 'onsen':
        rect(a, 30, 8, 60, 30, '#24508f'); rect(a, 150, 8, 60, 30, '#b3261e');
        a.fillStyle = '#ffffff';
        for (let i = 0; i < 4; i++) rect(a, 8 + i * 6, 40, 5, 16, '#d6c3a0');
        break;
      case 'booth':
        rect(a, 0, 0, ART_W, 10, '#3d434a');
        rect(a, 30, 16, 180, 40, '#3a2416'); rect(a, 34, 20, 172, 32, '#f6e6c4');
        break;
      case 'taxi':
        rect(a, 0, 0, ART_W, 40, '#9cc3e0');
        rect(a, 0, 30, ART_W, 14, '#5a5d63');
        for (let i = 0; i < 6; i++) rect(a, 10 + i * 42, 36, 20, 2, '#f2f2f2');
        rect(a, 0, 44, ART_W, 36, '#2b2b2b');
        rect(a, 150, 46, 40, 14, '#1a1a1a'); rect(a, 154, 49, 32, 8, '#3fbf6a');
        break;
      case 'takoyaki':
      case 'taiyaki': {
        const c = kind === 'takoyaki' ? '#c8321f' : '#2f5e8a';
        for (let x = 0; x < ART_W; x += 16) { rect(a, x, 0, 8, 12, c); rect(a, x + 8, 0, 8, 12, '#ffffff'); }
        rect(a, 0, 12, ART_W, 2, '#5a4a3a');
        rect(a, 16, 18, 60, 34, '#2b211a'); rect(a, 18, 20, 56, 30, '#fff4d6');
        for (let i = 0; i < 4; i++) { rect(a, 22, 24 + i * 6, 30, 2, '#3a2a20'); rect(a, 58, 24 + i * 6, 12, 2, c); }
        rect(a, 168, 18, 56, 34, '#2b211a'); rect(a, 170, 20, 52, 30, '#fff4d6');
        if (kind === 'takoyaki') {
          for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { rect(a, 176 + i * 11, 26 + j * 11, 8, 8, '#d9a441'); rect(a, 177 + i * 11, 27 + j * 11, 3, 2, '#7a3a1a'); }
        } else {
          for (let i = 0; i < 3; i++) { rect(a, 176 + i * 15, 28, 12, 7, '#c98a3a'); rect(a, 186 + i * 15, 29, 3, 5, '#c98a3a'); rect(a, 178 + i * 15, 30, 1, 1, '#5a3a1a'); }
        }
        // Steam over the griddle in front of the counter.
        for (let i = 0; i < 6; i++) rect(a, 96 + i * 10, 36 + (i % 2) * 4, 2, 8, 'rgba(255,255,255,0.7)');
        break;
      }
      case 'juyosho':
        rect(a, 0, 0, ART_W, 8, '#3d434a');
        rect(a, 0, 8, ART_W, 3, '#c0392b');
        for (let i = 0; i < 3; i++) {
          rect(a, 14, 16 + i * 13, 74, 2, '#6e4527');
          for (let j = 0; j < 8; j++) { rect(a, 16 + j * 9, 8 + i * 13, 6, 8, ['#c0392b', '#24508f', '#5aa64a', '#e88fb0', '#c9a54a'][(i + j) % 5]); rect(a, 18 + j * 9, 6 + i * 13, 2, 2, '#ffffff'); }
        }
        rect(a, 160, 14, 66, 40, '#6e4527');
        for (let r = 0; r < 3; r++) for (let x = 164; x < 222; x += 9) rect(a, x, 18 + r * 12, 7, 9, '#e2c48e');
        break;
      case 'street':
        rect(a, 0, 0, ART_W, 30, '#bfe0f2');
        for (let i = 0; i < 6; i++) { const c = ['#e9e1d2', '#3a2a20', '#f7f7f4', '#dcc59a', '#a52a2a', '#dfe3e6'][i]; rect(a, i * 40, 10 + (i % 2) * 6, 40, 48, c); rect(a, i * 40 + 8, 30, 24, 16, '#9ec3db'); }
        rect(a, 0, 56, ART_W, 3, '#e8c53a');
        break;
      default:
    }

    if (def.counter) {
      // Staff stand behind the counter.
      drawPerson(a, 120, 76, 'down', 0, staffLook, 2.9);
      if (kind === 'taxi') {
        rect(a, 92, 44, 56, 36, '#3a3a3a');
        rect(a, 96, 48, 48, 32, '#d9d9d9');
      } else {
        rect(a, 0, 57, ART_W, ART_H - 57, def.counter);
        rect(a, 0, 57, ART_W, 2, 'rgba(255,255,255,0.25)');
        rect(a, 0, 69, ART_W, 2, 'rgba(0,0,0,0.25)');
      }
    } else {
      drawPerson(a, 120, 80, 'down', 0, staffLook, 3.1);
    }

    sceneCtx = a;
    const dprA = window.devicePixelRatio || 1;
    const cssW = sceneArt.clientWidth || Math.min(window.innerWidth, 640);
    const cssH = Math.round(cssW * ART_H / ART_W);
    sceneArt.style.height = `${Math.min(cssH, 150)}px`;
    sceneArt.width = Math.round(cssW * dprA);
    sceneArt.height = Math.round(Math.min(cssH, 150) * dprA);
    const g = sceneArt.getContext('2d');
    g.imageSmoothingEnabled = false;
    const sc = sceneArt.width / ART_W;
    const visibleH = sceneArt.height / sc;
    g.drawImage(art, 0, ART_H - visibleH, ART_W, visibleH, 0, 0, sceneArt.width, sceneArt.height);
  }

  // ---------- inside buildings: walkable rooms and step-by-step visits ----------

  const RI = window.CITY_INTERIORS;
  const talkEl = document.getElementById('talk');
  const talkWho = document.getElementById('talk-who');
  const talkBody = document.getElementById('talk-body');
  const talkSkip = document.getElementById('talk-skip');
  const basketBtn = document.getElementById('hud-basket');
  document.getElementById('talk-close').addEventListener('click', () => closeTalk());
  talkSkip.addEventListener('click', () => {
    if (visit && visit.currentStage && !visit.done.has(visit.currentStage)) stageDone(visit.currentStage, true);
  });
  basketBtn.addEventListener('click', () => showBasket());

  function talkOpen() { return !talkEl.hidden; }

  let visit = null;
  let outdoorReturn = null;

  const ROOM_WALK = new Set(['.', 's', 'u', ',', 'D', 'B', 'b']);
  const STAFF_WALK = new Set(['.', 'k', 's', ',', 'D']);
  const SEATS = new Set(['s', 'u']);
  const TABLES = new Set(['T', 'I']);

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, v + amt));
    return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
  }

  function drawFloor(ctx, style, X, Y, x, y) {
    switch (style) {
      case 'wood':
        rect(ctx, X, Y, T, T, '#b88a5a');
        for (let i = 0; i < 4; i++) rect(ctx, X, Y + i * 4 + 3, T, 1, '#a57a4d');
        rect(ctx, X + ((x + y) % 2 ? 5 : 11), Y, 1, T, '#a57a4d');
        break;
      case 'tile':
        rect(ctx, X, Y, T, T, '#e9ecec');
        rect(ctx, X, Y, T, 1, '#d3d8d8');
        rect(ctx, X, Y, 1, T, '#d3d8d8');
        rect(ctx, X, Y + 8, T, 1, '#dde1e1');
        rect(ctx, X + 8, Y, 1, T, '#dde1e1');
        break;
      case 'tatami':
        rect(ctx, X, Y, T, T, '#c9c08a');
        rect(ctx, X, Y, T, 1, '#5a4a2a');
        if ((x + y) % 2) rect(ctx, X + 7, Y, 2, T, '#b3aa74');
        else rect(ctx, X, Y + 7, T, 2, '#b3aa74');
        rect(ctx, X, Y, 1, T, '#5a4a2a');
        break;
      case 'carpet':
        rect(ctx, X, Y, T, T, '#8a4040');
        if ((x + y) % 2 === 0) rect(ctx, X + 6, Y + 6, 4, 4, '#9a4c4c');
        break;
      case 'stone':
      default:
        rect(ctx, X, Y, T, T, '#d3d5d6');
        rect(ctx, X, Y, T, 1, '#bfc3c5');
        rect(ctx, X + (y % 2 ? 0 : 8), Y, 1, T, '#bfc3c5');
    }
  }

  function seatFacingIn(at, x, y) {
    if (at(x, y - 1) === 'C') return 'up';
    if (TABLES.has(at(x + 1, y))) return 'right';
    if (TABLES.has(at(x - 1, y))) return 'left';
    if (TABLES.has(at(x, y + 1))) return 'down';
    if (TABLES.has(at(x, y - 1))) return 'up';
    return 'up';
  }
  // The table or counter tile in front of a seat, where food goes.
  function seatTableIn(at, x, y) {
    const dir = seatFacingIn(at, x, y);
    return { up: [x, y - 1], down: [x, y + 1], left: [x - 1, y], right: [x + 1, y] }[dir];
  }

  function drawRoomTile(ctx, room, at, w, h, x, y) {
    const c = at(x, y);
    const X = x * T;
    const Y = y * T;
    const face = c === '#' && (y === 0 || (at(x, y - 1) === '#' && y < h - 1 && x > 0 && x < w - 1 && at(x, y + 1) !== '#'));
    if (c === '#') {
      if (face) {
        rect(ctx, X, Y, T, T, room.wall);
        rect(ctx, X, Y, T, 2, shade(room.wall, -30));
        rect(ctx, X, Y + 13, T, 3, shade(room.wall, -45));
      } else {
        rect(ctx, X, Y, T, T, '#2b2620');
        if (x === 0) rect(ctx, X + 13, Y, 3, T, '#463d33');
        if (x === w - 1) rect(ctx, X, Y, 3, T, '#463d33');
        if (y === h - 1) rect(ctx, X, Y, T, 3, '#463d33');
      }
      return;
    }
    if (c === 'k') {
      rect(ctx, X, Y, T, T, room.kitchen);
      rect(ctx, X, Y, T, 1, shade(room.kitchen, -18));
      rect(ctx, X, Y, 1, T, shade(room.kitchen, -18));
      return;
    }
    if (c === 'p') {
      rect(ctx, X, Y, T, T, '#b9b9b4');
      rect(ctx, X, Y + 12, T, 3, '#e8c53a');
      return;
    }
    if (c === ',') {
      // Genkan: the stone entrance floor, a step below the tatami.
      rect(ctx, X, Y, T, T, '#a8a49a');
      rect(ctx, X + (y % 2 ? 0 : 8), Y, 1, T, '#8f8b82');
      rect(ctx, X, Y + 8, T, 1, '#8f8b82');
      if (at(x, y - 1) !== ',' && at(x, y - 1) !== '#' && at(x, y - 1) !== 'L') rect(ctx, X, Y, T, 3, '#6e4527');
      return;
    }
    drawFloor(ctx, room.floor, X, Y, x, y);
    switch (c) {
      case 'C':
      case 'R':
      case 'W':
        rect(ctx, X, Y, T, T, room.counter);
        rect(ctx, X, Y, T, 2, shade(room.counter, 30));
        rect(ctx, X, Y + 12, T, 4, shade(room.counter, -40));
        if (c === 'R') {
          rect(ctx, X + 3, Y + 1, 10, 8, '#555b61');
          rect(ctx, X + 4, Y + 2, 8, 4, '#3fbf6a');
          rect(ctx, X + 4, Y + 7, 8, 1, '#888');
        }
        if (c === 'W') {
          rect(ctx, X + 1, Y - 6, 14, 8, 'rgba(190,225,245,0.75)');
          rect(ctx, X + 1, Y - 6, 14, 1, '#7d8f9a');
        }
        break;
      case 'T':
        rect(ctx, X + 1, Y + 13, 14, 2, 'rgba(0,0,0,0.2)');
        rect(ctx, X + 1, Y + 1, 14, 12, room.floor === 'tatami' ? '#5a3820' : '#8a5a33');
        rect(ctx, X + 1, Y + 1, 14, 2, room.floor === 'tatami' ? '#6e4527' : '#a8723f');
        break;
      case 'I':
        // A table with a hot iron plate (teppan) set into it.
        rect(ctx, X + 1, Y + 13, 14, 2, 'rgba(0,0,0,0.2)');
        rect(ctx, X, Y + 1, T, 12, '#8a5a33');
        rect(ctx, X + 2, Y + 3, 12, 8, '#2b2b2b');
        rect(ctx, X + 3, Y + 4, 10, 1, '#4a4a4a');
        break;
      case 'u':
        rect(ctx, X, Y + 2, T, 12, '#c43d7a');
        rect(ctx, X, Y + 2, T, 3, '#9a2d5f');
        rect(ctx, X + 1, Y + 6, 14, 1, '#d8679a');
        break;
      case 'h':
        // Clothes rack: a rail of hanging shirts.
        rect(ctx, X, Y + 1, T, 1, '#8a8a8a');
        rect(ctx, X + 1, Y + 1, 1, 14, '#8a8a8a'); rect(ctx, X + 14, Y + 1, 1, 14, '#8a8a8a');
        for (let i = 0; i < 4; i++) rect(ctx, X + 2 + i * 3, Y + 2, 3, 10, ['#e88fb0', '#6aa0d6', '#f4f4f0', '#2b3f66', '#7a9a5a', '#f2c230'][Math.floor(hash(x * 4 + i, y) * 6)]);
        break;
      case 'Z':
        rect(ctx, X, Y, T, T, '#e6d8de');
        rect(ctx, X + 1, Y + 1, 14, 14, '#b5446e');
        for (let i = 0; i < 4; i++) rect(ctx, X + 2 + i * 3.5, Y + 2, 2, 12, '#9a3a5e');
        break;
      case 'N':
        rect(ctx, X + 3, Y, 10, 15, '#f4f4f0');
        rect(ctx, X + 3, Y, 10, 2, '#d62828');
        rect(ctx, X + 5, Y + 4, 6, 3, '#1a1a1a');
        rect(ctx, X + 6, Y + 5, 4, 1, '#ff6b5a');
        rect(ctx, X + 6, Y + 9, 4, 2, '#f2c230');
        break;
      case 'V':
        rect(ctx, X, Y, T, T, '#1a1124');
        rect(ctx, X, Y + 2, T, 10, '#2d6fb0');
        rect(ctx, X + 2, Y + 8, 12, 2, '#ffe14d');
        break;
      case 'Y':
        rect(ctx, X + 4, Y + 1, 8, 10, '#e9e4d8');
        rect(ctx, X + 5, Y + 2, 6, 3, '#555');
        rect(ctx, X + 5, Y + 6, 6, 4, '#c9c4b8');
        break;
      case 'J':
        rect(ctx, X, Y, T, T, '#c9cdd2');
        rect(ctx, X + 1, Y + 1, 14, 6, '#ffe14d');
        for (let i = 0; i < 4; i++) rect(ctx, X + 2 + i * 3.5, Y + 8, 2, 4, ['#e05d44', '#f28c28', '#5aa64a', '#6a3a22'][i]);
        break;
      case 's': {
        const dir = seatFacingIn(at, x, y);
        if (dir === 'up' && at(x, y - 1) === 'C') {
          rect(ctx, X + 4, Y + 10, 8, 4, 'rgba(0,0,0,0.2)');
          rect(ctx, X + 7, Y + 7, 2, 6, '#555');
          rect(ctx, X + 3, Y + 3, 10, 5, '#8a2a20');
          rect(ctx, X + 3, Y + 3, 10, 1, '#a8443a');
        } else {
          rect(ctx, X + 2, Y + 2, 12, 12, '#6e4527');
          rect(ctx, X + 3, Y + 3, 10, 10, room.floor === 'carpet' ? '#c9a54a' : '#9b6b45');
          if (dir === 'right') rect(ctx, X + 1, Y + 1, 3, 14, '#5a3820');
          if (dir === 'left') rect(ctx, X + 12, Y + 1, 3, 14, '#5a3820');
        }
        break;
      }
      case 'S': {
        rect(ctx, X, Y, T, T, '#6b5a48');
        for (let row = 0; row < 3; row++) {
          rect(ctx, X + 1, Y + 1 + row * 5, 14, 4, '#f3efe6');
          for (let i = 0; i < 4; i++) rect(ctx, X + 2 + i * 3.5, Y + 1 + row * 5, 3, 3, ['#e05d44', '#f2c230', '#5aa64a', '#6aa0d6', '#e88fb0', '#ffffff'][Math.floor(hash(x * 5 + i, y * 3 + row) * 6)]);
        }
        break;
      }
      case 'F':
        rect(ctx, X, Y, T, T, '#c9d0d4');
        rect(ctx, X + 1, Y + 1, 14, 13, '#dff1fb');
        for (let i = 0; i < 4; i++) rect(ctx, X + 2 + i * 3.5, Y + 3, 2, 8, ['#5aa64a', '#6aa0d6', '#f2c230', '#e05d44'][(x + i) % 4]);
        rect(ctx, X + 8, Y + 1, 1, 13, '#a9b4ba');
        break;
      case 'A':
        rect(ctx, X + 1, Y, 14, 15, '#10324f');
        rect(ctx, X + 3, Y + 2, 10, 5, '#9ec3db');
        rect(ctx, X + 3, Y + 9, 10, 4, '#c9d0d4');
        break;
      case 'M':
        rect(ctx, X + 1, Y, 14, 15, '#f2f2ee');
        rect(ctx, X + 1, Y, 14, 2, '#b3261e');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rect(ctx, X + 3 + i * 4, Y + 3 + j * 3, 3, 2, ['#f2c230', '#ffffff', '#e05d44'][(i + j) % 3]);
        rect(ctx, X + 4, Y + 12, 8, 2, '#333');
        break;
      case 'Q':
        rect(ctx, X + 1, Y, 14, 15, '#e9eef0');
        rect(ctx, X + 3, Y + 2, 10, 6, '#2d6a4f');
        rect(ctx, X + 4, Y + 3, 8, 4, '#9ed8b8');
        rect(ctx, X + 4, Y + 10, 8, 2, '#333');
        break;
      case 'P':
        rect(ctx, X + 4, Y + 9, 8, 6, '#8a5a33');
        rect(ctx, X + 3, Y + 1, 10, 9, '#3f7a3a');
        rect(ctx, X + 5, Y + 2, 3, 3, '#5aa64a');
        break;
      case 'O':
        rect(ctx, X, Y + 1, T, 14, '#5a6f8a');
        rect(ctx, X, Y + 1, T, 4, '#4a5d75');
        break;
      case 'E':
        rect(ctx, X, Y, T, T, '#9aa3ab');
        rect(ctx, X + 2, Y + 1, 12, 15, '#c3cad0');
        rect(ctx, X + 8, Y + 1, 1, 15, '#7d868e');
        rect(ctx, X + 6, Y, 4, 1, '#f2c230');
        break;
      case 'L':
        rect(ctx, X, Y, T, T, '#8a6a4a');
        for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
          rect(ctx, X + 1 + i * 7.5, Y + 1 + j * 5, 6, 4, '#a5835f');
          rect(ctx, X + 3 + i * 7.5, Y + 2 + j * 5, 2, 1, '#f3e2c4');
        }
        break;
      case 'B':
      case 'b':
        rect(ctx, X, Y, T, T, '#2b211a');
        for (let i = 0; i < 3; i++) rect(ctx, X + 1 + i * 5, Y, 4, 9, c === 'B' ? '#24508f' : '#b3261e');
        break;
      case 'G':
        rect(ctx, X + 1, Y + 2, 5, 13, '#9aa3ab');
        rect(ctx, X + 10, Y + 2, 5, 13, '#9aa3ab');
        rect(ctx, X + 2, Y + 3, 3, 2, '#3fbf6a');
        rect(ctx, X + 6, Y + 8, 4, 2, '#f2c230');
        break;
      case 'D':
        rect(ctx, X + 1, Y + 2, 14, 12, '#4a4a4a');
        rect(ctx, X + 2, Y + 3, 12, 10, '#5c5c5c');
        break;
      default:
    }
  }

  function drawDecor(ctx, room) {
    (room.decor || []).forEach(d => {
      const X = d.x * T;
      switch (d.type) {
        case 'lanterns':
          for (let i = 0; i < d.w; i += 1.5) lantern(ctx, X + i * T + 4, 3);
          break;
        case 'tags':
          for (let xx = X; xx < X + d.w * T; xx += 7) {
            rect(ctx, xx, 3, 5, 10, d.light ? '#fff8e8' : '#f1e3c2');
            rect(ctx, xx + 1, 5, 3, 1, '#3a2a20');
            rect(ctx, xx + 1, 8, 3, 1, '#3a2a20');
          }
          break;
        case 'noren':
          for (let xx = X; xx < X + d.w * T; xx += 6) rect(ctx, xx, 10, 5, 8, '#1d2f4f');
          break;
        case 'shelfwall':
          rect(ctx, X, 9, d.w * T, 2, '#6e4c33');
          for (let xx = X + 2; xx < X + d.w * T - 4; xx += 6) rect(ctx, xx, 5, 4, 4, ['#ffffff', '#c9a77a', '#7a9a5a'][(xx / 6) % 3 | 0]);
          break;
        case 'window':
          rect(ctx, X, 2, d.w * T, 10, '#6e4c33');
          rect(ctx, X + 1, 3, d.w * T - 2, 8, '#bfe0f2');
          break;
        case 'stripe':
          rect(ctx, X, 11, d.w * T, 2, d.color);
          break;
        case 'cross':
          rect(ctx, X + 6, 2, 4, 11, '#1f8a4c');
          rect(ctx, X + 2, 6, 12, 4, '#1f8a4c');
          break;
        case 'clock':
          rect(ctx, X + 4, 2, 9, 9, '#ffffff');
          rect(ctx, X + 8, 3, 1, 4, '#333');
          rect(ctx, X + 8, 6, 3, 1, '#333');
          break;
        case 'keys':
          rect(ctx, X, 4, d.w * T, 7, '#7a5a40');
          for (let xx = X + 3; xx < X + d.w * T - 2; xx += 5) rect(ctx, xx, 6, 2, 3, '#c9a54a');
          break;
        case 'board':
          rect(ctx, X, 2, d.w * T, 10, '#1a1a1a');
          for (let row = 0; row < 3; row++) for (let xx = X + 2; xx < X + d.w * T - 6; xx += 9) rect(ctx, xx, 3 + row * 3, 6, 1, row === 0 ? '#f2a33a' : '#7ee08a');
          break;
        case 'map':
          rect(ctx, X, 2, d.w * T, 11, '#ffffff');
          rect(ctx, X + 1, 3, d.w * T - 2, 9, '#e6efe0');
          rect(ctx, X + 4, 7, d.w * T - 8, 1, '#c9b38f');
          rect(ctx, X + 20, 3, 1, 9, '#c9b38f');
          break;
        default:
      }
    });
  }

  function drawFood(ctx, kind, tx, ty, eaten, small, lift = 0) {
    const X = tx * T;
    const Y = ty * T - lift;
    const s = small ? 0.7 : 1;
    const box = (x, y, w, h, c) => rect(ctx, X + x * s + (small ? 4 : 0), Y + y * s + (small ? 3 : 0), w * s, h * s, c);
    if (kind === 'izakaya') {
      box(2, 3, 5, 8, '#f2c230');
      box(2, 2, 5, 2, eaten ? '#f2c230' : '#ffffff');
      if (eaten) box(3, 5, 3, 5, '#fdf3cf');
      box(8, 6, 7, 6, '#ffffff');
      if (!eaten) { box(9, 8, 5, 1, '#8a4b2a'); box(9, 10, 5, 1, '#8a4b2a'); }
    } else if (kind === 'sushi') {
      box(1, 5, 14, 7, '#c49a5e');
      if (!eaten) for (let i = 0; i < 4; i++) { box(2 + i * 3.4, 6, 3, 4, '#ffffff'); box(2 + i * 3.4, 6, 3, 2, ['#e05d44', '#f28a6a', '#f2c230', '#e05d44'][i]); }
      box(12, 1, 3, 4, '#5aa64a');
    } else if (kind === 'ramen') {
      box(3, 3, 10, 10, '#ffffff');
      box(3, 3, 10, 2, '#b3261e');
      if (!eaten) { box(5, 6, 6, 5, '#d9a441'); box(6, 6, 3, 2, '#f2e2a0'); box(9, 8, 2, 2, '#f2c230'); }
      else box(5, 6, 6, 5, '#eee6d6');
    } else if (kind === 'cafe') {
      box(4, 5, 8, 7, '#ffffff');
      box(5, 6, 6, 4, eaten ? '#e9dfd0' : '#6b3e22');
      box(12, 7, 2, 3, '#ffffff');
    } else if (kind === 'tea') {
      box(6, 6, 4, 5, '#7a9a5a');
    } else if (kind === 'okonomiyaki') {
      if (!eaten) {
        box(2, 3, 12, 10, '#c98a3a');
        box(3, 4, 10, 8, '#a8642e');
        for (let i = 0; i < 3; i++) box(4 + i * 3, 5 + (i % 2) * 2, 2, 1, '#f2e2a0');
        box(5, 9, 6, 1, '#5aa64a');
        box(8, 4, 3, 1, '#e8b4c8');
      } else {
        box(4, 6, 5, 4, '#a8642e');
      }
      box(13, 3, 2, 10, '#c9cdd2');
    }
  }

  const FOOD_SMALL = { izakaya: 'izakaya', sushi: 'tea', cafe: 'cafe', ramen: 'ramen', okonomiyaki: 'okonomiyaki' };

  function makeInterior(placeId) {
    const room = RI.ROOMS[placeId];
    const map = room.map;
    const w = map[0].length;
    const h = map.length;
    const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? map[y][x] : '#');
    const patrons = (room.patrons || []).map(([x, y], i) => ({ x, y, look: RI.PATRONS[i % RI.PATRONS.length], px: x * T + 8, py: y * T + 12, dir: seatFacingIn(at, x, y) }));
    const occupied = new Set(patrons.map(p => `${p.x},${p.y}`));
    const staff = room.staff.map(st => ({ ...st, px: st.x * T + 8, py: st.y * T + 12, path: null, frame: 0, anim: 0, line: null, lineTime: 0, onArrive: null }));

    const roomBase = document.createElement('canvas');
    roomBase.width = w * T;
    roomBase.height = h * T;
    const bctx = roomBase.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) drawRoomTile(bctx, room, at, w, h, x, y);
    drawDecor(bctx, room);
    const signs = (room.signs || []).map(sg => ({ ...sg, box: { x: sg.rect.x * T, y: sg.rect.y * T, w: sg.rect.w * T, h: sg.rect.h * T } }));
    signs.forEach(sg => drawSignBoard(bctx, sg));

    const isSolid = (tx, ty) => {
      const c = at(tx, ty);
      if (!ROOM_WALK.has(c)) return true;
      return SEATS.has(c) && occupied.has(`${tx},${ty}`);
    };
    const staffPassable = (tx, ty) => STAFF_WALK.has(at(tx, ty)) && !occupied.has(`${tx},${ty}`);

    // Fixtures you can use: shelves, machines, the door.
    const fixtures = [];
    const spotNear = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => ROOM_WALK.has(at(a, b)) && at(a, b) !== 'D' && !SEATS.has(at(a, b)));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = at(x, y);
        let label = null;
        let act = null;
        if (c === 'S' || c === 'F' || c === 'h') {
          const group = room.shelves && room.shelves[c === 'F' ? 'F' : `${x},${y}`];
          if (!group) continue;
          label = `Look: ${RI.SHELVES[group].title}`;
          act = () => openShelf(group);
        } else if (c === 'A') { label = 'Use the ATM'; act = () => openAtm(); }
        else if (c === 'M') { label = 'Buy a meal ticket (食券)'; act = () => openTicketMachine(); }
        else if (c === 'Q') { label = 'Use the ticket machine'; act = () => openFareMachine(); }
        else if (c === 'E') { label = 'Lift'; act = () => toast(visit && visit.checkedIn ? 'Your room is on the 5th floor (5階, ごかい). Enjoy your stay!' : 'The rooms are upstairs. Check in at the フロント first to get your key card (カードキー).', 4000); }
        else if (c === 'G') {
          label = (C.TRAIN_TO || []).length ? 'Go through the ticket gates (改札)' : 'Ticket gates (改札)';
          act = () => ((C.TRAIN_TO || []).length ? openGates() : toast('改札 (かいさつ): touch your IC card or put your ticket in to go through to the platforms (のりば).', 4500));
        }
        else if (c === 'L' && room.flow === 'ryokan') { label = 'Take off your shoes (靴を脱ぐ)'; act = () => takeOffShoes(); }
        else if (c === 'L') { label = 'Shoe lockers (下駄箱)'; act = () => toast('下駄箱 (げたばこ): take off your shoes, lock them in and keep the wooden key.', 4500); }
        else if (c === 'Z') { label = 'Fitting room (試着室)'; act = () => openFitting(); }
        else if (c === 'N') { label = 'Take a number (番号札)'; act = () => takeNumber(); }
        else if (c === 'V') { label = 'Pick a song'; act = () => openSongMenu(); }
        else if (c === 'Y') { label = 'Room phone'; act = () => answerPhone(); }
        else if (c === 'J') { label = 'Drink bar (ドリンクバー)'; act = () => drinkBar(); }
        if (!act) continue;
        const spot = spotNear(x, y);
        if (!spot) continue;
        fixtures.push({ kind: 'fixture', x: spot[0] * T + 8, y: spot[1] * T + 8, tile: spot, label, act, hit: { x: x * T, y: y * T - 4, w: T, h: T + 4 } });
      }
    }
    const doorX = map[h - 1].indexOf('D');
    fixtures.push({ kind: 'door', x: doorX * T + 8, y: (h - 2) * T + 8, tile: [doorX, h - 2], label: 'Leave', act: () => tryExit(), hit: { x: doorX * T, y: (h - 1) * T, w: T, h: T } });

    const staffSpot = st => {
      if (st.talk) return { x: st.talk[0] * T + 8, y: st.talk[1] * T + 8, tile: st.talk, reach: 20 };
      const sx = Math.floor(st.px / T);
      const sy = Math.floor((st.py - 3) / T);
      const tile = [[0, 1], [0, 2], [1, 0], [-1, 0], [0, -1], [1, 2], [-1, 2]].map(([dx, dy]) => [sx + dx, sy + dy]).find(([x, y]) => !isSolid(x, y) && at(x, y) !== 'D') || null;
      return { x: st.px, y: st.py - 4, tile, reach: 36 };
    };

    return {
      kind: 'interior',
      placeId,
      room,
      at,
      w,
      h,
      wpx: w * T,
      hpx: h * T,
      base: roomBase,
      bg: '#1c1a17',
      signs,
      staff,
      patrons,
      occupied,
      doorX,
      isSolid,
      staffPassable,
      statics: () => fixtures,
      npcs: () => staff.map(st => {
        const spot = staffSpot(st);
        return { kind: 'npc', npc: st, x: spot.x, y: spot.y, tile: spot.tile, reach: spot.reach, sx: st.px, sy: st.py, label: `Talk to the ${st.label}`, act: () => talkTo(st) };
      }),
      people: () => staff,
      update: dt => updateVisit(dt),
      action: () => visitAction(),
      drawWorld(c2) {
        const items = [];
        patrons.forEach(p => {
          const table = seatTableIn(at, p.x, p.y);
          items.push({ y: table[1] * T + 9, draw: () => drawFood(c2, FOOD_SMALL[room.food] || 'tea', table[0], table[1], false, true, at(table[0], table[1]) === 'C' ? 6 : 0) });
          items.push({ y: p.py, draw: () => drawPerson(c2, p.px, p.py, p.dir, 0, p.look) });
        });
        staff.forEach(st => items.push({ y: st.py, draw: () => drawPerson(c2, st.px, st.py, st.dir, st.frame, st.look) }));
        if (visit && visit.food) {
          const f = visit.food;
          items.push({ y: f.y * T + 9, draw: () => drawFood(c2, f.kind, f.x, f.y, f.eaten, false, at(f.x, f.y) === 'C' ? 7 : 0) });
        }
        items.push({ y: player.y, draw: () => drawPerson(c2, player.x, player.y, player.dir, player.frame, PLAYER_LOOK) });
        items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
      },
    };
  }

  // ---------- entering and leaving ----------

  function enterInterior(placeId) {
    const place = C.PLACES[placeId];
    outdoorReturn = { x: player.x, y: player.y };
    state.x = Math.round(player.x);
    state.y = Math.round(player.y);
    persist();
    world = makeInterior(placeId);
    const room = world.room;
    player.x = world.doorX * T + 8;
    player.y = (world.h - 2) * T + 12;
    player.dir = 'up';
    player.path = null;
    player.pending = null;
    visit = {
      placeId,
      place,
      room,
      mount: el('div', 'visit-mount'),
      session: null,
      currentStage: null,
      done: new Set(),
      seated: false,
      seat: null,
      tickets: [],
      basket: [],
      basketPaid: false,
      food: null,
      ordered: false,
      paid: false,
      stamped: false,
      timers: [],
      setup: room.setups ? room.setups[Math.floor(Math.random() * room.setups.length)] : '',
      twists: {},
    };
    // Spread this visit's surprises over its steps.
    const stepIds = Object.keys(room.steps || {});
    if (room.flow) {
      let n = Convo.SURPRISES[Convo.surpriseLevel()].count;
      const used = new Set();
      while (n > 0 && stepIds.length) {
        n -= 1;
        const id = stepIds[Math.floor(Math.random() * stepIds.length)];
        const pool = stepTwists(id).filter(t => !used.has(t));
        if (!pool.length) continue;
        const t = pool[Math.floor(Math.random() * pool.length)];
        used.add(t);
        (visit.twists[id] = visit.twists[id] || []).push(t);
      }
    }
    computeZoom();
    refreshHud();
    const welcome = el('div', 'toast-line');
    const lines = {
      restaurant: 'Wait by the door: the staff will come and seat you.',
      ramen: 'Buy a meal ticket at the 食券 machine first, then sit at the counter.',
      cafe: 'Order at the counter (ご注文はこちら), then find a seat.',
      post: 'Take a number (番号札) from the machine by the door, then wait to be called.',
      karaoke: 'Book a room at the 受付 (front desk).',
      ryokan: 'Take off your shoes in the 玄関 (use the shoe cupboard) before you step up.',
    };
    const hint = lines[room.flow] || (room.shelves ? 'Tap the shelves to pick things up, then pay at the register (レジ).' : 'Walk up to the staff and talk to them.');
    welcome.append(el('div', 'toast-ja', 'いらっしゃいませ！'), el('div', 'toast-sub', `${place.name} · ${hint}`));
    toast(welcome, 4000);
    if (room.flow === 'restaurant') {
      addTimer(0.9, () => {
        const host = staffById('host');
        if (host) { host.dir = 'down'; say(host, { ja: 'いらっしゃいませ！', kana: 'いらっしゃいませ', en: 'Welcome!' }, false); }
        startStage('seat');
      });
    }
  }

  function tryExit() {
    if (!visit) return;
    const room = visit.room;
    const nag = (line) => {
      const st = room.staff[room.staff.length - 1];
      const who = staffById('cashier') || staffById('clerk') || staffById('shop') || world.staff[0];
      if (who) say(who, line, true);
      player.y -= 12;
      player.path = null;
      player.dir = 'up';
    };
    if (room.flow === 'restaurant' && visit.ordered && !visit.paid) {
      nag({ ja: 'お客様！お会計がまだです！', kana: 'おきゃくさま！おかいけいがまだです！', en: 'Excuse me! You haven’t paid yet!' });
      return;
    }
    if (visit.basket.length && !visit.basketPaid) {
      nag({ ja: 'お客様、お会計をお願いします！', kana: 'おきゃくさま、おかいけいをおねがいします！', en: 'Excuse me, please pay for those first!' });
      return;
    }
    exitInterior();
  }

  function exitInterior() {
    if (!visit) return;
    const v = visit;
    if (v.session) v.session.stop();
    closeTalk();
    const bye = v.food && v.food.eaten
      ? { ja: 'ごちそうさまでした！', kana: 'ごちそうさまでした', en: 'Thank you for the meal! (you say this as you leave)' }
      : { ja: 'ありがとうございました！', kana: 'ありがとうございました', en: 'Thank you very much! (the staff say this as you leave)' };
    visit = null;
    world = outdoor;
    if (outdoorReturn) { player.x = outdoorReturn.x; player.y = outdoorReturn.y; }
    player.dir = 'down';
    player.path = null;
    player.pending = null;
    computeZoom();
    refreshHud();
    const node = el('div', 'toast-line');
    node.append(el('div', 'toast-ja', bye.ja), el('div', 'toast-sub', `${bye.kana} · ${bye.en}`));
    toast(node, 3500);
  }

  // ---------- staff ----------

  function staffById(id) { return world.staff ? world.staff.find(s => s.id === id) : null; }

  function say(st, line, withToast = true) {
    st.line = { ja: line.ja.length > 18 ? `${line.ja.slice(0, 17)}…` : line.ja };
    st.lineTime = 4;
    if (withToast) {
      const node = el('div', 'toast-line');
      node.append(el('div', 'toast-ja', line.ja), el('div', 'toast-sub', `${line.kana} · ${line.en}`));
      toast(node, 4500);
      if (window.Voice && Voice.available()) Voice.speak(line.kana);
    }
  }

  function moveStaff(st, tx, ty, onArrive) {
    const sx = Math.floor(st.px / T);
    const sy = Math.floor((st.py - 3) / T);
    const path = bfs(sx, sy, tx, ty, world.staffPassable);
    if (!path) { st.px = tx * T + 8; st.py = ty * T + 12; if (onArrive) onArrive(); return; }
    st.path = path;
    st.onArrive = onArrive;
    if (!path.length) { st.path = null; if (onArrive) onArrive(); }
  }

  function addTimer(t, fn) { if (visit) visit.timers.push({ t, fn }); }

  function updateVisit(dt) {
    if (!visit) return;
    world.staff.forEach(st => {
      if (st.lineTime > 0) st.lineTime -= dt;
      if (st.path && st.path.length) {
        const m = { x: st.px, y: st.py, dir: st.dir, path: st.path };
        followPath(m, 42, dt);
        st.px = m.x;
        st.py = m.y;
        st.dir = m.dir;
        st.anim += dt;
        st.frame = 1 + (Math.floor(st.anim * 7) % 2);
        if (!st.path.length) {
          st.path = null;
          st.frame = 0;
          const cb = st.onArrive;
          st.onArrive = null;
          if (cb) cb();
        }
      }
    });
    for (let i = visit.timers.length - 1; i >= 0; i--) {
      const tm = visit.timers[i];
      tm.t -= dt;
      if (tm.t <= 0) { visit.timers.splice(i, 1); tm.fn(); if (!visit) return; }
    }
    const [tx, ty] = tileOf(player.x, player.y);
    const c = world.at(tx, ty);
    if (c === 'D' && player.dir === 'down') { tryExit(); return; }
    if (c === 'B' || c === 'b') { enterBath(c); return; }
    if (visit.room.flow === 'ryokan' && !visit.shoesOff) {
      if (c === ',' || c === 'D') visit.lastGenkan = [player.x, player.y];
      else if (visit.lastGenkan && !visit.shoeNag) {
        [player.x, player.y] = visit.lastGenkan;
        player.path = null;
        player.dir = 'down';
        visit.shoeNag = true;
        const okami = staffById('okami');
        if (okami) say(okami, { ja: 'お客様、靴をお脱ぎください！', kana: 'おきゃくさま、くつをおぬぎください！', en: 'Excuse me, please take off your shoes! (Use the shoe cupboard in the genkan.)' });
        addTimer(2.5, () => { if (visit) visit.shoeNag = false; });
        return;
      } else if (visit.lastGenkan) {
        [player.x, player.y] = visit.lastGenkan;
        player.path = null;
        return;
      }
    }
    const resting = !player.moving && !player.path;
    if (SEATS.has(c) && resting && !visit.seated) {
      visit.seated = true;
      visit.seat = [tx, ty];
      player.x = tx * T + 8;
      player.y = ty * T + 12;
      player.dir = seatFacingIn(world.at, tx, ty);
      onSit();
    } else if (visit.seated && player.moving) {
      visit.seated = false;
    }
  }

  function visitAction() {
    if (!visit) return null;
    if (visit.phoneRinging) return { label: 'Answer the phone (はい)', act: answerPhone };
    if (!visit.food || visit.food.eaten || visit.eating || !visit.seated) return null;
    return { label: visit.food.kind === 'tea' ? 'Drink: いただきます' : 'Eat: いただきます', act: eat };
  }

  // ---------- flows: restaurant, ramen, café ----------

  function orderStepStaff() { return visit.room.steps.order ? staffById(visit.room.steps.order.staff) : null; }

  function onSit() {
    const room = visit.room;
    if (room.flow === 'restaurant') {
      if (!visit.done.has('seat')) {
        toast('In Japan you usually wait to be seated. Talk to the staff by the door first.', 4000);
        return;
      }
      if (!visit.done.has('order') && !visit.serverComing) callServer();
    } else if (room.flow === 'ramen') {
      const chef = orderStepStaff();
      if (!visit.tickets.length) {
        if (chef) say(chef, { ja: '食券をお願いします。', kana: 'しょっけんをおねがいします。', en: 'Your meal ticket, please. (Buy one at the machine by the door.)' });
        return;
      }
      if (!visit.done.has('order') && !visit.serverComing) callServer();
    } else if (room.flow === 'karaoke') {
      if (!visit.done.has('reception')) {
        toast('Book a room at the 受付 (front desk) first.', 3500);
        return;
      }
      if (!visit.singing) {
        visit.singing = true;
        const node = el('div', 'toast-line');
        node.append(el('div', 'toast-ja', '🎤 いえーい！'), el('div', 'toast-sub', 'Pick a song on the screen (曲を選ぶ) and sing! The front desk will call when your time is nearly up.'));
        toast(node, 4500);
        addTimer(14, ringPhone);
      }
    } else if (room.flow === 'ryokan') {
      if (!visit.done.has('checkin')) {
        toast('Check in with the okami at the desk first.', 3500);
        return;
      }
      if (!visit.food) {
        const table = seatTableIn(world.at, visit.seat[0], visit.seat[1]);
        visit.food = { kind: 'tea', x: table[0], y: table[1], eaten: false };
        const okami = staffById('okami');
        if (okami) say(okami, { ja: 'お茶をどうぞ。', kana: 'おちゃをどうぞ。', en: 'Here is some tea for you. (A green tea and a little wagashi sweet.)' });
      }
    } else if (room.flow === 'cafe') {
      if (!visit.done.has('order')) {
        toast('Here you order at the counter first (ご注文はこちら), then sit down.', 4000);
        return;
      }
      if (!visit.food) {
        const table = seatTableIn(world.at, visit.seat[0], visit.seat[1]);
        visit.food = { kind: 'cafe', x: table[0], y: table[1], eaten: false };
        const barista = staffById('barista');
        if (barista) say(barista, { ja: 'ごゆっくりどうぞ。', kana: 'ごゆっくりどうぞ。', en: 'Please take your time and enjoy.' });
      }
    }
  }

  // The spot next to the learner's seat where staff stand to talk or serve.
  function serveSpot() {
    const [sx, sy] = visit.seat;
    if (world.at(sx, sy - 1) === 'C' && world.at(sx, sy - 2) === 'k') return [sx, sy - 2];
    const options = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1]].map(([dx, dy]) => [sx + dx, sy + dy]).filter(([x, y]) => world.at(x, y) === '.');
    return options[0] || [sx, sy + 1];
  }

  function callServer() {
    const server = orderStepStaff();
    if (!server || !visit.seat) return;
    visit.serverComing = true;
    const [tx, ty] = serveSpot();
    moveStaff(server, tx, ty, () => {
      server.dir = dirOf(player.x - server.px, player.y - server.py, 'down');
      visit.serverComing = false;
      if (visit.seated) startStage('order');
      else say(server, { ja: 'お席でお待ちください。', kana: 'おせきでおまちください。', en: 'Please wait at your seat.' });
    });
  }

  function goToSeat() {
    closeTalk();
    const room = visit.room;
    const at = world.at;
    const seats = [];
    for (let y = 0; y < world.h; y++) for (let x = 0; x < world.w; x++) {
      if (at(x, y) !== 's' || world.occupied.has(`${x},${y}`)) continue;
      const counter = at(x, y - 1) === 'C';
      seats.push({ x, y, counter });
    }
    const wantCounter = room.counterOnly || /counter|alone/i.test(visit.setup);
    let pool = seats.filter(st => st.counter === wantCounter);
    if (!pool.length) pool = seats;
    const seat = pool[Math.floor(Math.random() * pool.length)];
    if (!seat) return;
    const host = staffById('host');
    const side = [[0, 1], [1, 0], [-1, 0]].map(([dx, dy]) => [seat.x + dx, seat.y + dy]).find(([x, y]) => at(x, y) === '.') || [seat.x, seat.y + 1];
    if (host) {
      say(host, { ja: 'こちらへどうぞ。', kana: 'こちらへどうぞ。', en: 'This way, please.' });
      moveStaff(host, side[0], side[1], () => {
        say(host, { ja: 'こちらのお席です。', kana: 'こちらのおせきです。', en: 'Here is your seat.' }, false);
        addTimer(1.5, () => moveStaff(host, host.home[0], host.home[1], () => { host.dir = 'up'; }));
      });
    }
    walkTo(seat.x, seat.y);
    toast('Follow the staff to your seat.', 2500);
  }

  function serveFood() {
    closeTalk();
    const server = orderStepStaff();
    if (!server || !visit.seat) return;
    const home = server.home || [server.x, server.y];
    const [sx, sy] = visit.seat;
    const table = seatTableIn(world.at, sx, sy);
    const [tx, ty] = serveSpot();
    moveStaff(server, home[0], home[1], () => {
      addTimer(2.2, () => moveStaff(server, tx, ty, () => {
        visit.food = { kind: visit.room.food, x: table[0], y: table[1], eaten: false };
        say(server, { ja: 'お待たせしました！', kana: 'おまたせしました！', en: 'Sorry to keep you waiting! (Here is your food.)' });
        addTimer(2, () => moveStaff(server, home[0], home[1], () => { server.dir = 'down'; }));
      }));
    });
  }

  function eat() {
    if (!visit || !visit.food || visit.eating) return;
    visit.eating = true;
    const node = el('div', 'toast-line');
    node.append(el('div', 'toast-ja', 'いただきます！'), el('div', 'toast-sub', 'itadakimasu · said before you start eating'));
    toast(node, 3000);
    if (window.Voice && Voice.available()) Voice.speak('いただきます');
    addTimer(3.2, () => {
      visit.food.eaten = true;
      visit.eating = false;
      const after = el('div', 'toast-line');
      const next = visit.room.flow === 'restaurant' ? 'Now pay at the お会計 register by the door.' : 'You can leave whenever you like.';
      after.append(el('div', 'toast-ja', 'ごちそうさまでした！'), el('div', 'toast-sub', `gochisōsama deshita · thanks for the meal. ${next}`));
      toast(after, 5000);
    });
  }

  function enterBath(c) {
    player.y += 14;
    player.dir = 'down';
    player.path = null;
    if (!visit.done.has('reception')) {
      toast('Pay at the 受付 (reception) first.', 3000);
      return;
    }
    openSheet(c === 'B' ? '男湯 · Men’s bath' : '女湯 · Women’s bath', [
      el('div', 'fortune-big', '♨'),
      el('p', null, 'You wash at the shower stools first, then slowly sink into the hot water.'),
      el('div', 'sign-big bath-line', '気持ちいい！'),
      el('div', 'sign-kana', 'きもちいい'),
      el('div', 'sign-en', 'That feels great!'),
      el('p', 'sign-note', 'Bath manners: wash before you get in, keep your towel out of the water (many people fold it on their head), and don’t swim.'),
    ]);
  }

  // ---------- talking to staff ----------

  function talkTo(st) {
    if (!visit) return;
    const room = visit.room;
    const done = id => visit.done.has(id);
    const resumeOr = stepId => {
      if (visit.currentStage === stepId && !done(stepId) && visit.session && !visit.session.ended) openTalk(st.label);
      else startStage(stepId);
    };
    if (room.flow === 'restaurant') {
      if (st.id === 'host') {
        if (!done('seat')) resumeOr('seat');
        else say(st, { ja: 'ごゆっくりどうぞ。', kana: 'ごゆっくりどうぞ。', en: 'Please enjoy your time.' });
      } else if (st.id === room.steps.order.staff) {
        if (!done('seat')) say(st, { ja: 'いらっしゃいませ！入口でお待ちください。', kana: 'いらっしゃいませ！いりぐちでおまちください。', en: 'Welcome! Please wait at the entrance.' });
        else if (!done('order')) resumeOr('order');
        else say(st, { ja: '少々お待ちください。', kana: 'しょうしょうおまちください。', en: 'One moment, please.' });
      } else if (st.id === room.steps.pay.staff) {
        if (done('pay')) say(st, { ja: 'ありがとうございました！', kana: 'ありがとうございました！', en: 'Thank you very much!' });
        else if (done('order')) resumeOr('pay');
        else say(st, { ja: 'お会計はお食事の後でお願いします。', kana: 'おかいけいはおしょくじのあとでおねがいします。', en: 'Please pay after your meal.' });
      }
      return;
    }
    if (room.flow === 'ramen') {
      if (!visit.tickets.length) say(st, { ja: '食券をお願いします。', kana: 'しょっけんをおねがいします。', en: 'Your meal ticket, please. The machine is by the door.' });
      else if (!visit.seated) say(st, { ja: 'お好きな席へどうぞ。', kana: 'おすきなせきへどうぞ。', en: 'Please sit anywhere you like.' });
      else if (!done('order')) resumeOr('order');
      else say(st, { ja: 'ありがとうございます！', kana: 'ありがとうございます！', en: 'Thank you!' });
      return;
    }
    if (room.flow === 'cafe') {
      if (!done('order')) resumeOr('order');
      else say(st, { ja: 'ごゆっくりどうぞ。', kana: 'ごゆっくりどうぞ。', en: 'Please enjoy.' });
      return;
    }
    if (room.flow === 'post') {
      if (done('send')) say(st, { ja: 'ありがとうございました。', kana: 'ありがとうございました。', en: 'Thank you very much.' });
      else if (!visit.number) say(st, { ja: '番号札をお取りください。', kana: 'ばんごうふだをおとりください。', en: 'Please take a number ticket. (The machine is by the door.)' });
      else if (!visit.called) say(st, { ja: '番号でお呼びしますので、少々お待ちください。', kana: 'ばんごうでおよびしますので、しょうしょうおまちください。', en: 'We will call your number, so please wait a moment.' });
      else if (st.id !== visit.calledTo) say(st, { ja: `${visit.number}番の方は、隣の窓口へどうぞ。`, kana: `${visit.number}ばんのかたは、となりのまどぐちへどうぞ。`, en: `Number ${visit.number}? Please go to the next counter.` });
      else resumeOr('send');
      return;
    }
    if (room.flow === 'karaoke') {
      if (!done('reception')) resumeOr('reception');
      else if (visit.currentStage === 'extend' && !done('extend')) resumeOr('extend');
      else if (done('extend')) say(st, { ja: 'ありがとうございました。またお越しください！', kana: 'ありがとうございました。またおこしください！', en: 'Thank you very much. Please come again!' });
      else say(st, { ja: '3番のお部屋へどうぞ。', kana: 'さんばんのおへやへどうぞ。', en: 'Please go to room 3. (Down the corridor on the left.)' });
      return;
    }
    if (room.flow === 'ryokan') {
      if (!done('checkin')) resumeOr('checkin');
      else say(st, { ja: 'どうぞ、ごゆっくりお過ごしください。', kana: 'どうぞ、ごゆっくりおすごしください。', en: 'Please relax and enjoy your stay. (Sit at the low table for tea.)' });
      return;
    }
    const options = st.options || [];
    if (options.length === 1) { resumeOr(options[0].step); return; }
    const list = el('div', 'scene-options');
    options.forEach(o => {
      const scenario = SCENARIOS.find(x => x.id === room.steps[o.step].scenario);
      const b = el('button', 'scene-option');
      b.append(el('div', 'scene-option-title', o.label));
      if (scenario) b.append(el('div', 'scene-option-desc', scenario.blurb));
      const task = todaysTasks().find(t => t.place === visit.placeId && scenario && t.scenario === scenario.id && !state.day.done.includes(t.id));
      if (task) b.append(el('div', 'scene-option-task', 'Today’s task'));
      b.addEventListener('click', () => { closeSheet(); resumeOr(o.step); });
      list.append(b);
    });
    openSheet(`Talk to the ${st.label}`, [list]);
  }

  function stepTwists(stepId) {
    const st = visit.room.steps[stepId];
    if (st.twists) return st.twists;
    const sc = SCENARIOS.find(x => x.id === st.scenario);
    return sc ? sc.twists || [] : [];
  }

  function visitPrompt() {
    return `${cityPrompt()}

THIS VISIT HAPPENS IN STAGES inside the building. Messages that begin with [STAGE] come from the game, not from the learner. Follow them: play the staff member they name, start that stage, and use its STAGE GOAL (not the overall goal) to decide scene_finished. Keep everything from earlier in the visit consistent (how many people, what was ordered, what was paid).`;
  }

  function startStage(stepId) {
    if (!visit) return;
    if (!hasKey()) { noKeySheet(); return; }
    const room = visit.room;
    const st = room.steps[stepId];
    const scenario = SCENARIOS.find(x => x.id === st.scenario);
    const staff = staffById(stepStaffId(stepId));
    if (!scenario || !staff) return;

    if (st.basket && !st.optionalBasket && !visit.basket.length && visit.placeId !== 'pharmacy') {
      say(staff, { ja: 'いらっしゃいませ。', kana: 'いらっしゃいませ。', en: 'Welcome.' }, false);
      toast('Your basket is empty. Tap a shelf to pick something first.', 3500);
      return;
    }

    let situation = visit.setup;
    let twists = visit.twists[stepId] || [];
    if (!room.flow) {
      const pick = Convo.pickSituation(scenario);
      situation = st.setups ? st.setups[Math.floor(Math.random() * st.setups.length)] : pick.setup;
      twists = st.twists ? Convo.shuffled(st.twists).slice(0, Convo.SURPRISES[Convo.surpriseLevel()].count) : pick.twists;
    }
    const goal = st.goal || scenario.goal;
    const extra = [];
    extra.push(`The learner now has ${yenText(state.yen)} in cash.`);
    if (st.basket) {
      if (visit.basket.length) {
        const total = visit.basket.reduce((a, b) => a + b.price, 0);
        if (st.keepBasket) extra.push(`The learner is holding these items from the racks and wants to ask about them: ${visit.basket.map(b => `${b.ja} (¥${b.price})`).join(', ')}. They pay later at the register, so paid_yen stays 0 in this stage.`);
        else extra.push(`The learner brings these items: ${visit.basket.map(b => `${b.ja} (¥${b.price})`).join(', ')}. Total ¥${total}. Use exactly these items and prices.`);
      } else {
        extra.push(st.optionalBasket ? 'The learner did not pick anything from the shelves.' : 'The learner has not picked anything from the shelves yet.');
      }
    }
    if (room.flow === 'ramen') {
      extra.push(`The learner hands over meal tickets for: ${visit.tickets.map(t => t.ja).join(', ')}. These were already paid at the machine, so paid_yen stays 0 unless they pay cash for something extra.`);
    }
    if (room.flow === 'restaurant' && stepId === 'order' && visit.seat) {
      extra.push(world.at(visit.seat[0], visit.seat[1] - 1) === 'C' ? 'The learner is sitting at the counter.' : 'The learner is sitting at a table.');
    }
    if (scenario.focus) extra.push(`KEY EXPRESSIONS for this stage: ${scenario.focus}`);
    const twistText = twists.length
      ? `REAL LIFE IS NOT ALWAYS SMOOTH. During this stage, bring in ${twists.length === 1 ? 'this realistic problem' : 'these realistic problems, one at a time,'} at a natural moment, adapted to the situation:\n${twists.map(t => `- ${t}`).join('\n')}\nReact the way real staff in Japan would: apologise politely, explain briefly, offer realistic alternatives, and let the learner work out what to do. Never say the problem was planned.`
      : 'Nothing goes wrong in this stage.';
    const text = `[STAGE] ${st.desc}
You now play: ${st.role}.
STAGE GOAL (what the learner should do now): ${goal}
${situation ? `LEARNER'S SITUATION: ${situation}\n` : ''}${extra.join('\n')}
${twistText}
Start this stage now with your first line in character, and fill briefing with 4 to 6 key phrases for this stage (what the staff say and what the learner will need). scene_finished must become true only when this STAGE GOAL is done and you have given a natural closing line for it. This message comes from the game, not the learner, so correction.needed must be false.`;

    visit.currentStage = stepId;
    if (!visit.session || visit.session.ended) {
      const vocab = [...new Set(Object.values(room.steps).flatMap(x => (SCENARIOS.find(y => y.id === x.scenario) || {}).vocab || []))];
      visit.mount.replaceChildren();
      visit.session = Convo.start({
        mount: visit.mount,
        scenario: {
          id: `visit-${visit.placeId}`,
          title: visit.place.name,
          setting: room.setting,
          goal: room.visitGoal,
          role: `the staff of ${visit.place.name} (${visit.place.en}); each [STAGE] message says which staff member you are playing`,
          vocab,
        },
        setup: situation,
        twists: null,
        firstTurn: text,
        schema: CITY_SCHEMA,
        extraPrompt: visitPrompt,
        staffName: staff.label,
        finishLabel: 'Review',
        doneLabel: 'Close',
        finishedNotice: 'This step is done. Keep chatting, or tap Review for feedback.',
        onDone: () => closeTalk(),
        onTurn: turn => {
          const who = staffById(stepStaffId(visit.currentStage));
          if (who && turn.reply_ja) say(who, { ja: turn.reply_ja }, false);
          handlePaid(turn);
        },
        onSceneFinished: () => stageDone(visit.currentStage, false),
      });
      visit.session.setGoal(goal, situation);
    } else {
      visit.session.stage(text, { goal, situation, staffName: staff.label });
    }
    staff.dir = dirOf(player.x - staff.px, player.y - staff.py, staff.dir);
    openTalk(staff.label);
  }

  function handlePaid(turn) {
    const paid = Math.round(Number(turn.paid_yen) || 0);
    if (paid > 0 && paid < 200000) {
      const spent = Math.min(paid, state.yen);
      addYen(-spent);
      toast(`Paid ${yenText(spent)} in cash · ${yenText(state.yen)} left`);
      const s = visit ? visit.session : session;
      if (s) s.addNotice(`You paid ${yenText(spent)} in cash. ${yenText(state.yen)} left.`);
    }
  }

  function stageDone(stepId, skipped) {
    if (!visit || visit.done.has(stepId)) return;
    visit.done.add(stepId);
    const room = visit.room;
    const st = room.steps[stepId];
    const s = visit.session;
    let msg = skipped ? 'Step skipped.' : 'Step done!';
    if (!skipped) {
      const task = todaysTasks().find(t => t.place === visit.placeId && t.scenario === st.scenario);
      if (task && !state.day.done.includes(task.id)) { state.day.done.push(task.id); msg += ' Task done!'; }
      if (st.stamp && !visit.stamped) {
        visit.stamped = true;
        state.stamps[visit.placeId] = (state.stamps[visit.placeId] || 0) + 1;
        msg += ` Stamp collected: 「${visit.place.stamp}」.`;
      }
      persist();
      refreshHud();
      toast(msg, 3000);
    }
    if (st.basket && !st.keepBasket && visit.basket.length) {
      visit.basketPaid = true;
      visit.basket = [];
      refreshHud();
    }
    if (stepId === 'checkin') visit.checkedIn = true;
    talkSkip.hidden = true;

    const notice = (text, label, fn) => { if (s && !s.ended) s.addNotice(text, fn, label); else fn(); };
    if (room.flow === 'restaurant') {
      if (stepId === 'seat') notice(`${msg} Follow the staff to your seat.`, 'Go to my seat', goToSeat);
      else if (stepId === 'order') { visit.ordered = true; notice(`${msg} Your order is in.`, 'Wait for my food', serveFood); }
      else if (stepId === 'pay') { visit.paid = true; notice(`${msg} Thank you! You can leave whenever you like.`, 'Leave', () => exitInterior()); }
    } else if (room.flow === 'ramen') {
      visit.ordered = true;
      visit.paid = true;
      notice(`${msg} The cook starts on your bowl.`, 'Wait for my food', serveFood);
    } else if (room.flow === 'cafe') {
      notice(`${msg} Take a seat at any table and your drink will come over.`, 'Find a seat', () => closeTalk());
    } else if (room.flow === 'karaoke') {
      if (stepId === 'reception') notice(`${msg} Your room is number 3, down the corridor. Sit on the sofa to start singing.`, 'Go to room 3', () => { closeTalk(); walkTo(2, 5); });
      else notice(`${msg} Back to singing! (In this game the bill is already settled, so you can leave whenever you like.)`, 'Hang up', () => closeTalk());
    } else if (room.flow === 'ryokan') {
      notice(`${msg} Sit at the low table and the okami will bring you some tea.`, 'Sit down for tea', () => { closeTalk(); walkTo(3, 4); });
    } else {
      notice(`${msg} Keep talking if you like, tap Review for feedback, or step away.`, 'Step away', () => closeTalk());
    }
  }

  function openTalk(who) {
    talkWho.textContent = `Talking to the ${who}`;
    if (!talkBody.contains(visit.mount)) talkBody.replaceChildren(visit.mount);
    talkSkip.hidden = !(visit.currentStage && !visit.done.has(visit.currentStage));
    talkEl.hidden = false;
    actionBtn.hidden = true;
    pauseWorld(true);
  }

  function closeTalk() {
    if (talkEl.hidden) return;
    talkEl.hidden = true;
    if (window.Voice) Voice.stop();
    if (sheetEl.hidden && sceneEl.hidden) pauseWorld(false);
  }

  // ---------- shelves, basket and machines ----------

  function openShelf(groupId) {
    const g = RI.SHELVES[groupId];
    const list = el('div', 'shelf-list');
    const status = el('p', 'sign-note');
    const updateStatus = () => {
      const total = visit.basket.reduce((a, b) => a + b.price, 0);
      status.textContent = visit.basket.length ? `In your basket: ${visit.basket.length} item(s), ¥${total}. Take it to the register to pay.` : 'Tap an item to put it in your basket.';
    };
    g.items.forEach(item => {
      const row = el('button', 'shelf-item');
      const left = el('div', 'shelf-item-text');
      left.append(el('div', 'shelf-ja', item.ja), el('div', 'shelf-kana', item.kana), el('div', 'shelf-en', item.en));
      if (item.note) left.append(el('div', 'shelf-note', item.note));
      row.append(left, el('div', 'shelf-price', `¥${item.price.toLocaleString('en-US')}`));
      row.addEventListener('click', () => {
        visit.basket.push(item);
        visit.basketPaid = false;
        refreshHud();
        updateStatus();
        row.classList.add('added');
        setTimeout(() => row.classList.remove('added'), 400);
      });
      list.append(row);
    });
    updateStatus();
    openSheet(`${g.title} · ${g.en}`, [list, status]);
  }

  function showBasket() {
    if (!visit) return;
    const list = el('div', 'task-list');
    const render = () => {
      list.replaceChildren();
      if (!visit.basket.length) list.append(el('p', 'sign-note', 'Your basket is empty.'));
      visit.basket.forEach((item, i) => {
        const row = el('div', 'task-row');
        const remove = el('button', 'chip', 'Remove');
        remove.addEventListener('click', () => { visit.basket.splice(i, 1); refreshHud(); render(); });
        row.append(el('span', null, `${item.ja} · ¥${item.price}`), el('span', 'chat-spacer'), remove);
        list.append(row);
      });
      const total = visit.basket.reduce((a, b) => a + b.price, 0);
      if (visit.basket.length) list.append(el('div', 'sign-en', `Total ¥${total.toLocaleString('en-US')} (before tax)`));
    };
    render();
    openSheet('Your basket', [list, el('p', 'sign-note', 'Take your basket to the register and talk to the staff to pay.')]);
  }

  function openTicketMachine() {
    const grid = el('div', 'atm-grid ticket-grid');
    const status = el('div', 'ticket-status');
    const updateStatus = () => {
      status.textContent = visit.tickets.length ? `Your tickets: ${visit.tickets.map(t => t.ja).join('、')}` : 'No tickets yet. Most people pick one ラーメン and maybe a topping.';
    };
    RI.RAMEN_TICKETS.forEach(t => {
      const b = el('button', `atm-btn ticket-btn${t.main ? ' main' : ''}`);
      b.append(el('div', 'ticket-ja', t.ja), el('div', 'ticket-kana', t.kana), el('div', 'ticket-en', t.en), el('div', 'ticket-price', `¥${t.price}`));
      b.addEventListener('click', () => {
        if (state.yen < t.price) { status.textContent = 'Not enough cash! There is an ATM at the convenience store.'; return; }
        addYen(-t.price);
        visit.tickets.push(t);
        updateStatus();
      });
      grid.append(b);
    });
    const readings = el('button', 'chip', 'Show readings');
    readings.addEventListener('click', () => grid.classList.toggle('show-kana'));
    updateStatus();
    const screen = el('div', 'atm-screen ticket-machine');
    screen.append(el('div', 'atm-title', '食券機 · 現金のみ'), grid);
    openSheet('食券機 Meal-ticket machine', [
      screen,
      readings,
      status,
      el('p', 'sign-note', 'Put money in, press the button for what you want, and take the ticket. Then sit down and hand it to the cook. 現金のみ = cash only.'),
    ]);
  }

  function openFareMachine() {
    const grid = el('div', 'atm-grid ticket-grid');
    const status = el('div', 'ticket-status', 'Pick a destination (行き先, いきさき). Prices are for one adult (大人, おとな).');
    const fares = [
      ...(C.TRAIN_TO || []).map(t => ({ ja: t.ja, kana: t.kana, en: `${AREAS[t.area].NAME_EN} (next stop)`, price: t.fare, area: t.area })),
      ...RI.TRAIN_FARES,
    ];
    fares.forEach(f => {
      const b = el('button', 'atm-btn ticket-btn');
      b.append(el('div', 'ticket-ja', f.ja), el('div', 'ticket-kana', f.kana), el('div', 'ticket-en', f.en), el('div', 'ticket-price', `¥${f.price.toLocaleString('en-US')}`));
      b.addEventListener('click', () => {
        if (state.yen < f.price) { status.textContent = 'Not enough cash! There is an ATM at the convenience store.'; return; }
        addYen(-f.price);
        status.textContent = `きっぷを買いました: a ticket to ${f.ja} (${f.kana}) for ¥${f.price.toLocaleString('en-US')}.`;
        if (f.area) {
          state.ticket = f.area;
          persist();
          status.textContent += ' Now go through the ticket gates (改札).';
        } else {
          status.textContent += ' (That trip is not in the game yet, but now you know how to buy the ticket!)';
        }
      });
      grid.append(b);
    });
    const readings = el('button', 'chip', 'Show readings');
    readings.addEventListener('click', () => grid.classList.toggle('show-kana'));
    const screen = el('div', 'atm-screen');
    screen.append(el('div', 'atm-title', 'きっぷ · 行き先を選んでください'), grid);
    openSheet('券売機 Ticket machine', [screen, readings, status]);
  }



  // ---------- trains between neighbourhoods ----------

  function openGates() {
    const list = el('div', 'scene-options');
    (C.TRAIN_TO || []).forEach(d => {
      const ticket = state.ticket === d.area;
      const b = el('button', 'scene-option');
      b.append(
        el('div', 'scene-option-title', `${d.ja} · ${AREAS[d.area].NAME_EN}`),
        el('div', 'scene-option-desc', ticket ? 'Put your ticket (きっぷ) into the gate' : `Touch your IC card on the reader (ピッ！) · ¥${d.fare} is charged to the card`),
      );
      b.addEventListener('click', () => rideTrain(d, ticket));
      list.append(b);
    });
    openSheet('改札 · Ticket gates', [
      el('p', null, 'Where are you going?'),
      list,
      el('p', 'sign-note', 'Most people just touch an IC card such as Suica or PASMO. With a paper ticket (切符), put it in the slot and take it back out on the other side.'),
    ]);
  }

  function rideTrain(d, usedTicket) {
    const dest = AREAS[d.area];
    if (usedTicket) state.ticket = null;
    else {
      addYen(-d.fare);
      toast(`ピッ！ ¥${d.fare} charged to your IC card`, 2500);
    }
    persist();
    const lines = [
      { ja: 'まもなく、1番線に電車が参ります。黄色い線の内側までお下がりください。', kana: 'まもなく、いちばんせんに でんしゃが まいります。きいろい せんの うちがわまで おさがりください。', en: 'A train will soon arrive at platform 1. Please stand behind the yellow line.' },
      { ja: 'ドアが閉まります。ご注意ください。', kana: 'どあが しまります。ごちゅういください。', en: 'The doors are closing. Please be careful.' },
      { ja: `次は、${dest.NAME}、${dest.NAME}です。お出口は左側です。`, kana: `つぎは、${d.kana}、${d.kana}です。おでぐちは ひだりがわです。`, en: `The next stop is ${dest.NAME_EN}. The doors on the left side will open.` },
      { ja: `${dest.NAME}、${dest.NAME}です。ご乗車ありがとうございました。`, kana: `${d.kana}、${d.kana}です。ごじょうしゃ ありがとうございました。`, en: `This is ${dest.NAME_EN}. Thank you for riding with us.` },
    ];
    const view = el('canvas', 'ride-canvas');
    const box = el('div', 'ride-lines');
    const off = el('button', 'btn btn-primary ride-off', `降りる · Get off at ${dest.NAME}`);
    off.hidden = true;
    off.addEventListener('click', () => arriveIn(d.area));
    openSheet('電車 · On the train', [view, box, off]);

    // A little window view of the town rolling past.
    const pr = window.devicePixelRatio || 1;
    const VW = 160;
    const VH = 48;
    view.width = VW;
    view.height = VH;
    view.style.width = '100%';
    const v = view.getContext('2d');
    v.imageSmoothingEnabled = false;
    let offset = 0;
    let lastT = performance.now();
    const houses = Array.from({ length: 12 }, (_, i) => ({ x: i * 26, h: 10 + Math.floor(hash(i, 3) * 14), c: ['#e9e1d2', '#dcc59a', '#dfe3e6', '#a8574a', '#f7f7f4'][i % 5] }));
    const draw = now => {
      if (!view.isConnected) return;
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const moving = box.childElementCount >= 2 && box.childElementCount < 4;
      offset += (moving ? 60 : 4) * dt;
      rect(v, 0, 0, VW, VH, '#bfe0f2');
      houses.forEach(hs => {
        const x = ((hs.x - offset) % 312 + 312) % 312 - 26;
        rect(v, x, 34 - hs.h, 20, hs.h, hs.c);
        rect(v, x, 34 - hs.h, 20, 3, '#5f6873');
        rect(v, x + 4, 38 - hs.h, 5, 4, '#9ec3db');
      });
      rect(v, 0, 34, VW, 14, '#8f8576');
      for (let x = -((offset * 2) % 12); x < VW; x += 12) rect(v, x, 40, 8, 2, '#5f4a37');
      // Window frames of the carriage.
      rect(v, 0, 0, VW, 4, '#d9d9d4');
      rect(v, 0, 44, VW, 4, '#d9d9d4');
      for (let x = 0; x < VW; x += 53) rect(v, x, 0, 4, VH, '#d9d9d4');
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);

    lines.forEach((ln, i) => {
      setTimeout(() => {
        if (!box.isConnected) return;
        const row = el('div', 'ride-line');
        const listen = el('button', 'chip', 'Listen');
        listen.addEventListener('click', () => { if (window.Voice) Voice.speak(ln.kana); });
        row.append(el('div', 'ride-ja', ln.ja), el('div', 'ride-kana', ln.kana), el('div', 'ride-en', ln.en), listen);
        box.append(row);
        if (i === lines.length - 1) off.hidden = false;
        (i === lines.length - 1 ? off : row).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 600 + i * 2600);
    });
  }

  function arriveIn(areaId) {
    if (window.Voice) Voice.stop();
    state.area = areaId;
    const S = AREAS[areaId].START;
    state.x = Math.round(S.x * T);
    state.y = Math.round(S.y * T + 4);
    state.arrived = true;
    persist();
    location.reload();
  }

  // ---------- start ----------

  resize();
  buildBase();
  refreshHud();
  requestAnimationFrame(frame);
  if (!load('kc_city_seen', '')) {
    save('kc_city_seen', '1');
    showHelp();
  }
  state.seen = state.seen || {};
  if (state.arrived) {
    state.arrived = false;
    const node = el('div', 'toast-line');
    node.append(el('div', 'toast-ja', `${C.NAME}に着きました！`), el('div', 'toast-sub', `${C.NAME_EN}: you got off the train and walked out of the station.`));
    setTimeout(() => toast(node, 2600), 300);
    if (!state.seen[AREA_ID] && C.INTRO) setTimeout(showAreaIntro, 3000);
  }
  state.seen[AREA_ID] = true;
  persist();
})();
