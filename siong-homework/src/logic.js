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

  const api = { HOMEWORK, REASONS, DIFFICULTY, createRng, generateDay, doneCount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  globalThis.SiongLogic = api;
})();
