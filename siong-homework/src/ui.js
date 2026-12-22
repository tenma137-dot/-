// 시옹이는 오늘 숙제를 했을까? — 화면
(function () {
  'use strict';
  const L = globalThis.SiongLogic;
  const ICONS = globalThis.SiongIcons || {};
  const CREDITS = globalThis.SiongIconCredits || [];
  const ACTIONS_PER_TURN = 3;
  const MAX_PLAYERS = 5;

  // ---------- DOM 도우미 ----------
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'disabled') el.disabled = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  // 아이콘: 생성된 SVG 문자열(신뢰된 빌드 산출물) 또는 이모지
  function icon(key, cls) {
    const span = h('span', { class: cls || 'ic', 'aria-hidden': 'true' });
    const v = ICONS[key] || '';
    if (v.startsWith('<svg')) span.innerHTML = v; else span.textContent = v;
    return span;
  }

  // ---------- 상태 ----------
  let root;
  const state = {
    screen: 'setup',
    names: ['', ''],
    difficulty: 'normal',
    error: '',
    players: [],      // {name, notes:[], seenPlaces:Set, askedHw:Set, actionsLeft, guess, score}
    current: 0,
    phase: 'turns',   // 'turns' | 'guess'
    day: null,
    rng: null,
    lastResult: null, // 마지막 조사 결과 (turn 화면에 표시)
    inGame: false,
  };

  function go(screen) {
    state.screen = screen;
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    root.innerHTML = '';
    const view = SCREENS[state.screen]();
    view.setAttribute('data-screen', state.screen);
    view.classList.add('screen');
    root.append(view);
  }

  // ---------- 시작 화면 ----------
  function validateNames(names) {
    const trimmed = names.map(n => n.trim());
    if (trimmed.some(n => !n)) return '빈 이름이 있어요. 이름을 모두 적어 주세요.';
    if (trimmed.length < 2) return '최소 2명이 필요해요.';
    if (new Set(trimmed).size !== trimmed.length) return '같은 이름이 있어요. 서로 다르게 적어 주세요.';
    return '';
  }

  function startGame() {
    const err = validateNames(state.names);
    if (err) { state.error = err; render(); return; }
    state.error = '';
    state.players = state.names.map(n => ({ name: n.trim() }));
    newDay();
  }

  function newDay() {
    state.rng = L.createRng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    state.day = L.generateDay(state.rng, state.difficulty);
    for (const p of state.players) {
      Object.assign(p, { notes: [], seenPlaces: new Set(), askedHw: new Set(), actionsLeft: ACTIONS_PER_TURN, guess: {}, score: 0 });
    }
    state.current = 0;
    state.phase = 'turns';
    state.lastResult = null;
    state.inGame = true;
    go('handoff');
  }

  const SCREENS = {
    setup() {
      const names = state.names.map((n, i) =>
        h('input', {
          type: 'text', id: `player-name-${i}`, value: n, maxlength: '10',
          placeholder: `${i + 1}번 탐정 (예: ${['엄마', '아빠', '누나', '형', '할머니'][i]})`,
          oninput: e => { state.names[i] = e.target.value; },
        }));
      return h('section', {},
        h('div', { class: 'hero' }, icon('house', 'hero-ic')),
        h('h1', {}, '시옹이는 오늘 숙제를 했을까?'),
        h('p', { class: 'sub' }, '집안 곳곳의 단서와 시옹이의 말로 추리해요. 누가 시옹이를 제일 잘 알까?'),
        h('div', { class: 'card' },
          h('label', {}, '탐정 이름 (2~5명)'),
          h('div', { class: 'names' }, names),
          h('div', { class: 'row', style: 'margin-top:8px' },
            h('button', {
              id: 'add-player', disabled: state.names.length >= MAX_PLAYERS,
              onclick: () => { state.names.push(''); render(); },
            }, '+ 탐정 추가'),
            h('button', {
              id: 'remove-player', disabled: state.names.length <= 2,
              onclick: () => { state.names.pop(); render(); },
            }, '- 빼기'))),
        h('div', { class: 'card' },
          h('label', { for: 'difficulty' }, '난이도'),
          h('select', { id: 'difficulty', onchange: e => { state.difficulty = e.target.value; } },
            Object.entries(L.DIFFICULTY).map(([id, d]) =>
              h('option', { value: id, selected: id === state.difficulty }, `${d.name}${id === 'easy' ? ' (헷갈리는 단서 없음)' : id === 'hard' ? ' (시옹이가 잘 둘러대요)' : ''}`)))),
        state.error ? h('p', { class: 'error', id: 'start-error', role: 'alert' }, state.error) : null,
        h('button', { class: 'primary', id: 'start', onclick: startGame }, '추리 시작!'),
        h('button', { class: 'link', id: 'credits-link', onclick: () => go('credits') }, '만든 사람들 · 아이콘 출처'));
    },

    credits() {
      return h('section', {},
        h('h2', {}, '만든 사람들'),
        h('div', { class: 'card' },
          h('p', {}, '기획: 시옹이네 가족 · 개발: Claude'),
          h('p', {}, '아이콘: game-icons.net (CC BY 3.0 라이선스)'),
          h('ul', { class: 'credits' },
            CREDITS.map(c => h('li', {}, `${c.author} — `, h('a', { href: c.url, target: '_blank', rel: 'noopener' }, c.url.replace('https://', ''))))),
          h('p', { class: 'empty' }, '라이선스: https://creativecommons.org/licenses/by/3.0/')),
        h('button', { id: 'back', onclick: () => go('setup') }, '← 돌아가기'));
    },

    handoff() {
      const p = state.players[state.current];
      const msg = state.phase === 'turns' ? '조사할 차례예요' : '최종 추리할 차례예요';
      return h('section', { class: 'handoff' },
        h('p', { class: 'sub' }, '다른 사람은 화면을 보지 마세요 🙈'),
        h('div', { class: 'who' }, `${p.name}님`),
        h('p', { class: 'center' }, msg),
        h('button', { class: 'primary', id: 'reveal', onclick: () => go(state.phase === 'turns' ? 'turn' : 'guess') },
          `${p.name}님 차례 — 터치해서 시작`));
    },
  };

  // ---------- 조사 ----------
  const hwName = id => L.HOMEWORK.find(x => x.id === id).name;
  const placeName = id => L.PLACES.find(x => x.id === id).name;

  function doInvestigate(placeId) {
    const p = state.players[state.current];
    if (p.actionsLeft <= 0 || p.seenPlaces.has(placeId)) return;
    const clues = L.investigate(state.day, placeId);
    p.seenPlaces.add(placeId);
    p.actionsLeft--;
    for (const c of clues) p.notes.push({ where: placeName(placeId), text: c.text });
    state.lastResult = { type: 'place', title: placeName(placeId), lines: clues.map(c => c.text) };
    state.askOpen = false;
    render();
  }

  function doAsk(hwId) {
    const p = state.players[state.current];
    if (p.actionsLeft <= 0 || p.askedHw.has(hwId)) return;
    const a = L.askSiong(state.day, hwId, state.rng);
    p.askedHw.add(hwId);
    p.actionsLeft--;
    p.notes.push({ where: `시옹이에게 물음 (${hwName(hwId)})`, text: `Q: ${a.question} / 시옹이: "${a.answer}"` });
    state.lastResult = { type: 'ask', question: a.question, answer: a.answer };
    state.askOpen = false;
    render();
  }

  function endTurn() {
    state.lastResult = null;
    state.askOpen = false;
    state.current++;
    if (state.current >= state.players.length) {
      state.current = 0;
      state.phase = 'guess';
    }
    go('handoff');
  }

  function notebookView(p) {
    return h('div', { class: 'card' },
      h('h2', {}, '📒 내 수첩'),
      h('div', { id: 'notebook' },
        p.notes.length
          ? p.notes.map(n => h('div', { class: 'note' }, h('span', { class: 'where' }, n.where), n.text))
          : h('p', { class: 'empty' }, '아직 모은 단서가 없어요.')));
  }

  SCREENS.turn = function () {
    const p = state.players[state.current];
    const allAsked = L.HOMEWORK.every(x => p.askedHw.has(x.id));
    const places = L.PLACES.map(pl => {
      const seen = pl.id === 'ask' ? allAsked : p.seenPlaces.has(pl.id);
      return h('button', {
        class: 'place' + (seen ? ' seen' : ''), 'data-place': pl.id,
        disabled: p.actionsLeft <= 0 || seen,
        onclick: () => {
          if (pl.id === 'ask') { state.askOpen = !state.askOpen; render(); } else doInvestigate(pl.id);
        },
      }, icon(pl.icon), pl.name, seen && pl.id !== 'ask' ? h('small', {}, '조사함') : null);
    });

    let result = null;
    if (state.lastResult && state.lastResult.type === 'place') {
      result = h('div', { class: 'card result-box' }, h('h2', {}, `🔍 ${state.lastResult.title}`),
        state.lastResult.lines.map(t => h('p', { class: 'clue' }, t)));
    } else if (state.lastResult && state.lastResult.type === 'ask') {
      result = h('div', { class: 'card result-box' },
        h('div', { class: 'bubble q' }, state.lastResult.question),
        h('div', { class: 'bubble' }, `시옹이: "${state.lastResult.answer}"`));
    }

    const ask = state.askOpen && p.actionsLeft > 0
      ? h('div', { class: 'card' }, h('h2', {}, '무엇을 물어볼까요?'),
        h('div', { class: 'ask-list' }, L.HOMEWORK.map(x =>
          h('button', { class: 'ask-hw', 'data-hw': x.id, disabled: p.askedHw.has(x.id), onclick: () => doAsk(x.id) }, x.name))))
      : null;

    return h('section', {},
      h('div', { class: 'turn-head' },
        h('h2', {}, `🕵️ ${p.name}님의 조사`),
        h('span', { class: 'badge' }, '남은 조사 ', h('span', { id: 'actions-left' }, String(p.actionsLeft)))),
      h('div', { class: 'places' }, places),
      ask,
      result,
      notebookView(p),
      h('button', { class: 'primary', id: 'end-turn', disabled: p.actionsLeft > 0, onclick: endTurn },
        p.actionsLeft > 0 ? `조사를 ${p.actionsLeft}번 더 할 수 있어요` : '조사 끝! 다음 사람에게'));
  };

  // ---------- 최종 추리 ----------
  const guessComplete = g => L.HOMEWORK.every(x => g[x.id] && (g[x.id].done === true || (g[x.id].done === false && g[x.id].reason)));

  function submitGuess() {
    const p = state.players[state.current];
    if (!guessComplete(p.guess)) return;
    p.score = L.scoreGuess(state.day, p.guess).total;
    state.current++;
    if (state.current >= state.players.length) {
      state.inGame = false;
      go('result');
    } else {
      go('handoff');
    }
  }

  SCREENS.guess = function () {
    const p = state.players[state.current];
    const g = p.guess;
    const rows = L.HOMEWORK.map(x => {
      const cur = g[x.id];
      const setDone = done => { g[x.id] = done ? { done: true } : { done: false, reason: cur && cur.done === false ? cur.reason : null }; render(); };
      return h('div', { class: 'card guess', 'data-hw': x.id },
        h('h2', {}, x.name),
        h('div', { class: 'opts' },
          h('button', { 'data-done': 'yes', class: cur && cur.done === true ? 'sel-yes' : '', onclick: () => setDone(true) }, '⭕ 했다'),
          h('button', { 'data-done': 'no', class: cur && cur.done === false ? 'sel-no' : '', onclick: () => setDone(false) }, '❌ 안 했다')),
        cur && cur.done === false
          ? h('div', { class: 'reason', 'data-hw': x.id },
            L.REASONS.map(r => h('button', {
              'data-reason': r.id, class: cur.reason === r.id ? 'sel' : '',
              onclick: () => { cur.reason = r.id; render(); },
            }, r.name)))
          : null);
    });
    return h('section', {},
      h('h2', {}, `🧠 ${p.name}님의 최종 추리`),
      h('p', { class: 'sub' }, '숙제마다 했는지 고르고, 안 했다면 이유도 골라요.'),
      rows,
      notebookView(p),
      h('button', { class: 'primary', id: 'submit-guess', disabled: !guessComplete(g), onclick: submitGuess },
        guessComplete(g) ? '추리 제출!' : '모두 골라야 제출할 수 있어요'));
  };

  // ---------- 결과 ----------
  SCREENS.result = function () {
    const day = state.day;
    const n = L.doneCount(day);
    const reasonName = id => L.REASONS.find(r => r.id === id).name;
    const ranked = L.rankPlayers(state.players.map(p => ({ name: p.name, score: p.score })));
    const cheer = n === 4 ? '와, 오늘은 완벽한 하루! 시옹이 최고 👍'
      : n === 0 ? '오늘은 쉬어 가는 날이었나 봐요. 내일은 같이 해 볼까? 💪'
        : '조금 남았지만 괜찮아요. 남은 건 내일 같이 해요! 😊';
    const decoyNotes = day.decoys.map(id => ({
      'pe-mud': '현관 운동화 흙은 사실 체육 시간 때문이었어요.',
      'phone-english': '휴대폰을 오래 본 건 영어 듣기 숙제 때문이었어요.',
      'earphones-homerun': '이어폰은 홈런 강의를 들을 때 쓴 거였어요.',
      'art-crumple': '책상 밑 구겨진 종이는 종이접기 연습이었어요.',
      'snack-pause': '홈런이 멈춘 건 간식 먹으러 갔던 거였어요.',
    })[id]);
    return h('section', {},
      h('div', { class: 'hero' }, icon('trophy', 'hero-ic')),
      h('p', { id: 'headline' }, `시옹이는 오늘 숙제를 ${n}개 했다!`),
      h('p', { class: 'sub' }, cheer),
      h('div', { class: 'card' },
        h('h2', {}, '오늘의 진실'),
        L.HOMEWORK.map(x => {
          const t = day.homework[x.id];
          return h('div', { class: 'truth', 'data-hw': x.id },
            h('strong', {}, x.name),
            h('span', {}, t.done ? '⭕ 했다' : `❌ 안 했다 — ${reasonName(t.reason)}${t.topic ? ` (${t.topic})` : ''}`));
        }),
        decoyNotes.length ? h('p', { class: 'empty' }, '🪤 헷갈리는 단서: ', decoyNotes.join(' ')) : null),
      h('div', { class: 'card' },
        h('h2', {}, '탐정 순위'),
        ranked.map(r => h('div', { class: 'score-row' + (r.rank === 1 ? ' first' : '') },
          h('span', {}, `${r.rank}위 ${r.name}`),
          r.rank === 1 ? h('span', { class: 'title' }, '🏅 오늘의 시옹이 박사') : null,
          h('strong', {}, `${r.score} / 8점`)))),
      h('button', { class: 'primary', id: 'again', onclick: newDay }, '같은 탐정들로 새 하루'),
      h('button', { id: 'home', onclick: () => { state.inGame = false; go('setup'); } }, '처음으로'));
  };

  window.addEventListener('beforeunload', e => {
    if (!state.inGame) return;
    e.preventDefault();
    e.returnValue = '';
  });

  // 페이지가 새 버전으로 다시 열려도 진행 중인 판을 이어가도록 (Set → 배열로 저장)
  function snapshot() {
    return JSON.parse(JSON.stringify({
      ...state, rng: null,
      players: state.players.map(p => ({ ...p, seenPlaces: [...(p.seenPlaces || [])], askedHw: [...(p.askedHw || [])] })),
    }));
  }
  function restore(d) {
    if (!d || !d.screen || !SCREENS[d.screen]) return;
    Object.assign(state, d);
    state.players = (d.players || []).map(p => ({ ...p, seenPlaces: new Set(p.seenPlaces), askedHw: new Set(p.askedHw) }));
    state.rng = L.createRng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  }

  globalThis.SiongUI = {
    start(el, saved) {
      root = el;
      try { restore(saved); } catch (e) { /* 저장본이 깨졌으면 처음부터 */ }
      render();
    },
    snapshot,
  };
})();
