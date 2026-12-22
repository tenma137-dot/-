// 시옹이는 오늘 숙제를 했을까? — 게임 로직 (DOM 없음, 브라우저/Node 공용)
(function () {
  'use strict';

  const HOMEWORK = [
    { id: 'english', name: '영어' },
    { id: 'math', name: '수학' },
    { id: 'homerun', name: '홈런' },
    { id: 'reading', name: '독서' },
  ];

  const REASONS = [
    { id: 'friend', name: '친구랑 놀기', topics: ['축구', '놀이터', '술래잡기'] },
    { id: 'hard', name: '어려워서', topics: [] },
    { id: 'phone', name: '휴대폰', topics: ['게임', '유튜브 영상'] },
    { id: 'music', name: '음악', topics: ['노래', '춤'] },
  ];

  const DIFFICULTY = {
    easy: { name: '쉬움', decoys: 0, bluffRate: 0, happyRambleRate: 0 },
    normal: { name: '보통', decoys: 1, bluffRate: 0.2, happyRambleRate: 0 },
    hard: { name: '어려움', decoys: 2, bluffRate: 0.4, happyRambleRate: 0.3 },
  };

  // 하루에 완료한 숙제 개수(0~4)의 가중치: 극단(0개, 4개)은 드물게
  const DONE_COUNT_WEIGHTS = [0.05, 0.2, 0.35, 0.3, 0.1];

  // mulberry32
  function createRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function weightedIndex(rng, weights) {
    let r = rng() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r < 0) return i;
    }
    return weights.length - 1;
  }

  function generateDay(rng, difficultyId) {
    const count = weightedIndex(rng, DONE_COUNT_WEIGHTS);
    const doneIds = new Set(shuffle(rng, HOMEWORK.map(h => h.id)).slice(0, count));
    const homework = {};
    for (const h of HOMEWORK) {
      if (doneIds.has(h.id)) {
        homework[h.id] = { done: true };
      } else {
        const r = pick(rng, REASONS);
        homework[h.id] = { done: false, reason: r.id, topic: r.topics.length ? pick(rng, r.topics) : null };
      }
    }
    return { difficulty: difficultyId, homework, decoys: [] };
  }

  const doneCount = day => Object.values(day.homework).filter(h => h.done).length;

  // ---------- 장소와 단서 ----------
  const PLACES = [
    { id: 'desk', name: '책상', icon: 'desk' },
    { id: 'homerun', name: '홈런 학습기', icon: 'laptop' },
    { id: 'bookshelf', name: '책장', icon: 'bookshelf' },
    { id: 'entrance', name: '현관', icon: 'shoe' },
    { id: 'living', name: '거실', icon: 'phone' },
    { id: 'ask', name: '시옹이에게 묻기', icon: 'talk' },
  ];

  const hasReason = (day, reasonId) => Object.values(day.homework).some(h => !h.done && h.reason === reasonId);
  const topicOf = (day, reasonId) => {
    const h = Object.values(day.homework).find(x => !x.done && x.reason === reasonId);
    return h ? h.topic : null;
  };

  // 헷갈리는 단서: mislead 단서는 진짜 신호처럼 보이고, resolve 단서가 다른 장소에서 진실을 알려준다
  const DECOYS = [
    {
      id: 'pe-mud', misleadPlace: 'entrance', resolvePlace: 'desk',
      eligible: day => !hasReason(day, 'friend'),
      mislead: '운동화에 흙이 잔뜩 묻어 있다. 밖에서 뛰어놀았나?',
      resolve: '알림장: "오늘 체육 — 운동장 달리기 🏃"',
    },
    {
      id: 'phone-english', misleadPlace: 'living', resolvePlace: 'desk',
      eligible: day => !hasReason(day, 'phone') && day.homework.english.done,
      mislead: '휴대폰 오늘 사용 시간: 2시간 5분. 꽤 오래 봤는데?',
      resolve: '영어 단어장 귀퉁이: "휴대폰으로 듣기 숙제 ✔"',
    },
    {
      id: 'earphones-homerun', misleadPlace: 'living', resolvePlace: 'homerun',
      eligible: day => !hasReason(day, 'music') && day.homework.homerun.done,
      mislead: '거실 탁자 위에 이어폰이 놓여 있다. 음악을 들었나?',
      resolve: '학습 기록: "강의 듣기 — 이어폰 연결됨 🎧"',
    },
    {
      id: 'art-crumple', misleadPlace: 'desk', resolvePlace: 'living',
      eligible: () => true,
      mislead: '책상 밑에 구겨진 종이가 잔뜩 있다. 어려워서 포기했나?',
      resolve: '거실 탁자 위에 종이접기 작품들 — 구겨진 종이는 종이접기 연습한 거였다 🦢',
    },
    {
      id: 'snack-pause', misleadPlace: 'homerun', resolvePlace: 'living',
      eligible: () => true,
      mislead: '학습 기록: 중간에 30분 동안 멈춰 있었다. 막혀서 멈췄나?',
      resolve: '거실에 빈 간식 접시와 쪽지: "간식 먹고 다시 할게요 🍪"',
    },
  ];

  function chooseDecoys(rng, day, max) {
    const chosen = [];
    for (const d of shuffle(rng, DECOYS)) {
      if (chosen.length >= max) break;
      // 같은 장소를 두 번 속이지 않도록 (거실 단서 충돌 방지)
      if (d.eligible(day) && !chosen.some(c => c.misleadPlace === d.misleadPlace)) chosen.push(d);
    }
    return chosen.map(d => d.id);
  }

  const _generateDayBase = generateDay;
  function generateDayWithDecoys(rng, difficultyId) {
    const day = _generateDayBase(rng, difficultyId);
    day.decoys = chooseDecoys(rng, day, DIFFICULTY[difficultyId].decoys);
    day.homerunProgress = pick(rng, [0, 20, 40, 60]);
    return day;
  }

  function workbookClue(day, hwId, label) {
    const h = day.homework[hwId];
    if (h.done) return { text: `${label}: 오늘 페이지에 동그라미 채점 표시가 있다 ⭕`, signal: `${hwId}:done` };
    if (h.reason === 'hard') {
      return { text: `${label}: 반쯤 풀다 멈춘 페이지, 옆에 구겨진 연습장 📄`, signal: `${hwId}:not-done:hard` };
    }
    return { text: `${label}: 오늘 페이지가 새것처럼 깨끗하다`, signal: `${hwId}:not-done` };
  }

  function investigate(day, placeId) {
    const clues = [];
    const add = (text, signal) => clues.push({ place: placeId, text, signal });
    const decoysAt = (field) => day.decoys.map(id => DECOYS.find(d => d.id === id)).filter(d => d[field] === placeId);
    const hw = day.homework;

    if (placeId === 'desk') {
      for (const [id, label] of [['math', '수학 문제집'], ['english', '영어 단어장']]) {
        const c = workbookClue(day, id, label);
        add(c.text, c.signal);
      }
    } else if (placeId === 'homerun') {
      const h = hw.homerun;
      if (h.done) add('오늘 진도: 100% 완료 ✅', 'homerun:done');
      else if (h.reason === 'hard') add('오늘 진도: 40%… 같은 문제에서 여러 번 멈춘 기록이 있다', 'homerun:not-done:hard');
      else add(`오늘 진도: ${day.homerunProgress || 0}%`, 'homerun:not-done');
    } else if (placeId === 'bookshelf') {
      const h = hw.reading;
      if (h.done) add('책갈피가 어제보다 한참 뒤쪽에 꽂혀 있다 📖', 'reading:done');
      else if (h.reason === 'hard') add('책갈피는 그대로, 어려운 단어에 물음표 포스트잇이 붙어 있다', 'reading:not-done:hard');
      else add('책갈피가 어제 그 자리 그대로다', 'reading:not-done');
    } else if (placeId === 'entrance') {
      if (hasReason(day, 'friend')) {
        add(`흙 묻은 운동화, 그리고 주머니에서 나온 쪽지: "내일도 ${topicOf(day, 'friend')} 하자!"`, 'friend');
      } else if (!decoysAt('misleadPlace').length) {
        add('운동화가 가지런히 놓여 있다', 'entrance:clean');
      }
    } else if (placeId === 'living') {
      if (hasReason(day, 'phone')) add('휴대폰 오늘 사용 시간: 2시간 47분, 충전기가 아직 따뜻하다 📱', 'phone');
      if (hasReason(day, 'music')) add(`소파 위에 이어폰, 재생 목록에 ${topicOf(day, 'music')} 플레이리스트가 반복 재생됐다 🎵`, 'music');
      if (!hasReason(day, 'phone') && !hasReason(day, 'music') && !decoysAt('misleadPlace').length) {
        add('휴대폰 오늘 사용 시간: 20분. 거실은 조용하다', 'living:clean');
      }
    }
    for (const d of decoysAt('misleadPlace')) add(d.mislead, 'decoy:' + d.id);
    for (const d of decoysAt('resolvePlace')) add(d.resolve, 'resolve:' + d.id);
    return clues;
  }

  // ---------- 시옹이에게 묻기 ----------
  const QUESTIONS = {
    english: '시옹아, 오늘 영어 숙제 다 했어?',
    math: '시옹아, 오늘 수학 숙제 다 했어?',
    homerun: '시옹아, 오늘 홈런 다 했어?',
    reading: '시옹아, 오늘 책 읽었어?',
  };

  // 숙제별 구체적인 대답 (했을 때)
  const CONCRETE = {
    english: ['응! 단어 20개 외우고 듣기까지 했어.', '했지~ 오늘은 동물 단어였어. elephant!', '응, 3과 끝냈어. 문장 따라 읽기도 했어.'],
    math: ['응, 분수 나오는 데까지 다 풀었어.', '했어! 마지막 문제 좀 어려웠는데 풀었어.', '응, 오늘 거 두 장 다 했어.'],
    homerun: ['응, 홈런 오늘 거 다 했어! 3단원이었어.', '했지~ 퀴즈도 다 맞았어!', '응, 강의 보고 문제까지 다 했어.'],
    reading: ['응! 오늘 두 챕터 읽었어. 주인공이 숲에 들어갔어.', '읽었어~ 30쪽까지 갔어.', '응, 이제 거의 반 읽었어.'],
  };

  // 논 이야기 (topic 반드시 포함)
  const RAMBLE = [
    t => `음… 근데 있잖아, 오늘 ${t} 진짜 재밌었어! 처음엔 별로였는데 하다 보니까 완전 빠져서, 그리고 또…`,
    t => `아 맞다! ${t} 얘기 들어볼래? 오늘 내가 진짜 대박이었거든. 막 이렇게 했는데 다들 놀랐어!`,
    t => `그거? 응… 그런데 오늘 ${t} 말이야, 내일 또 하기로 했어. 그게 어떻게 됐냐면…`,
  ];

  // 엉뚱한 말 (어려워서 못 했을 때)
  const OFFTOPIC = [
    '근데 오늘 급식에 돈가스 나왔어! 소스가 엄청 많았어.',
    '어… 근데 고양이는 왜 상자를 좋아할까?',
    '아 그거… 근데 오늘 하늘에 구름이 공룡 모양이었어!',
    '음… 내일 비 온대? 우산 어디 있지?',
  ];

  // 둘러대기 (안 했는데 그럴듯하게)
  const BLUFF = ['응… 거의 다 했어!', '응! 했…지? 응, 했어.', '어어, 그거 아까 했어~'];

  function askSiong(day, homeworkId, rng) {
    const conf = DIFFICULTY[day.difficulty] || DIFFICULTY.normal;
    const h = day.homework[homeworkId];
    const question = QUESTIONS[homeworkId];
    if (h.done) {
      const base = pick(rng, CONCRETE[homeworkId]);
      if (conf.happyRambleRate > 0 && rng() < conf.happyRambleRate) {
        const topics = REASONS.flatMap(r => r.topics);
        return { question, answer: `${base} ${pick(rng, RAMBLE)(pick(rng, topics))}`, kind: 'concrete+ramble' };
      }
      return { question, answer: base, kind: 'concrete' };
    }
    if (conf.bluffRate > 0 && rng() < conf.bluffRate) return { question, answer: pick(rng, BLUFF), kind: 'bluff' };
    if (h.topic) return { question, answer: pick(rng, RAMBLE)(h.topic), kind: 'ramble' };
    return { question, answer: pick(rng, OFFTOPIC), kind: 'offtopic' };
  }

  // ---------- 채점 ----------
  function scoreGuess(day, guess) {
    const perHomework = {};
    let total = 0;
    for (const h of HOMEWORK) {
      const truth = day.homework[h.id], g = guess[h.id];
      const doneCorrect = !!g && g.done === truth.done;
      const reasonCorrect = doneCorrect && !truth.done && g.reason === truth.reason;
      perHomework[h.id] = { doneCorrect, reasonCorrect };
      total += (doneCorrect ? 1 : 0) + (reasonCorrect ? 1 : 0);
    }
    return { total, perHomework };
  }

  function rankPlayers(list) {
    const sorted = list.slice().sort((a, b) => b.score - a.score); // stable: 동점은 입력 순서 유지
    return sorted.map(p => ({ ...p, rank: 1 + sorted.filter(q => q.score > p.score).length }));
  }

  const api = {
    HOMEWORK, REASONS, DIFFICULTY, PLACES, DECOYS,
    createRng, generateDay: generateDayWithDecoys, doneCount, investigate, askSiong, scoreGuess, rankPlayers,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalThis.SiongLogic = api;
})();
