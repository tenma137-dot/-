# 「시옹이는 오늘 숙제를 했을까?」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 가족 2~5명이 기기 한 대로 돌려가며 시옹이의 오늘 숙제(영어·수학·홈런·독서) 결과를 추리하는 단일 파일 브라우저 게임.

**Architecture:** 순수 게임 로직(`src/logic.js`, DOM 없음, 난수 주입)과 화면 코드(`src/ui.js`)를 분리해 작성하고, `build.mjs`가 CSS·아이콘·JS를 템플릿에 인라인해 `siong-homework/index.html` 한 파일을 만든다. 로직은 `node --test`, 화면은 Playwright 스모크 테스트로 검증한다.

**Tech Stack:** HTML/CSS/순수 JavaScript, Node 22 (`node:test`, 빌드 스크립트), Playwright(사전 설치된 Chromium), game-icons.net SVG (CC BY 3.0).

**Spec:** `docs/superpowers/specs/2026-12-22-siong-homework-mystery-design.md`

## Global Constraints

- 배포 결과물은 `siong-homework/index.html` 한 파일. 외부 네트워크 요청 0건 (아이콘·CSS·JS 모두 인라인).
- 화면 언어 한국어. 주인공 이름은 **"시옹이"** 만 사용 — 실명 문자열 금지.
- 숙제 4종 고정: 영어(`english`) · 수학(`math`) · 홈런(`homerun`) · 독서(`reading`).
- 못 한 이유 4종 고정: 친구랑 놀기(`friend`) · 어려워서(`hard`) · 휴대폰(`phone`) · 음악(`music`).
- 플레이어 2~5명, 차례당 조사 3번, 점수 최대 8점(했다/안 했다 +1, 이유 +1), 동점 공동 1등, 1등 칭호 "오늘의 시옹이 박사".
- 대사·결과 문구는 다정하고 유쾌하게: 시옹이를 놀리거나 혼내는 표현 금지 ("게으르다", "혼난다", "나쁘다" 등 사용 금지).
- 세로 휴대폰 화면 우선 (최소 폭 360px에서 가로 스크롤 없음).
- 크레딧 화면에 game-icons.net 작가명과 "CC BY 3.0" 표기.
- 외부 npm 의존성 추가 금지.

## Review Focus

1. **플레이어 이름이 비었거나 중복** — 시작 버튼이 막히고 이유가 표시되어야 한다. (Task 5 테스트)
2. **이미 조사한 장소를 다시 누름 / 같은 숙제를 두 번 질문** — 조사 횟수를 쓰지 않도록 버튼이 비활성화되어야 한다. (Task 6 테스트)
3. **"안 했다"를 골랐는데 이유를 안 고름** — 추리 제출이 막혀야 한다. 다 했다고 고른 숙제에는 이유 선택이 보이지 않아야 한다. (Task 7 테스트)
4. **좁은 화면(360×640)** — 모든 화면에서 가로 스크롤이 없어야 한다. (Task 7 e2e)
5. **게임 중 실수로 새로고침/뒤로가기** — 진행 중이면 브라우저 이탈 확인 창이 떠야 한다(`beforeunload`). (Task 6 테스트)

---

## File Structure

```
siong-homework/
  src/logic.js        # 데이터 상수 + 순수 함수 (브라우저/Node 공용, globalThis.SiongLogic & module.exports)
  src/ui.js           # 화면 상태 머신, DOM 렌더링
  src/style.css
  src/template.html   # <!--STYLE--> <!--ICONS--> <!--LOGIC--> <!--UI--> 자리표시자
  src/icons.js        # fetch-icons.mjs가 생성 (커밋함): globalThis.SiongIcons = {key: '<svg…>'}, SiongIconCredits
  scripts/fetch-icons.mjs
  build.mjs           # src → index.html
  index.html          # 빌드 결과 (커밋함)
  tests/logic.test.js # node --test
  tests/ui.e2e.cjs    # Playwright
  package.json        # scripts만: test, build, e2e, icons (의존성 없음)
```

---

### Task 1: 데이터 상수, 난수, 하루 생성

**Files:**
- Create: `siong-homework/package.json`, `siong-homework/src/logic.js`, `siong-homework/tests/logic.test.js`

**Interfaces:**
- Produces:
  - `HOMEWORK: {id, name}[]` — 순서 `english 영어, math 수학, homerun 홈런, reading 독서`
  - `REASONS: {id, name, topics: string[]}[]` — `friend 친구랑 놀기 ['축구','놀이터','술래잡기']`, `hard 어려워서 []`, `phone 휴대폰 ['게임','유튜브 영상']`, `music 음악 ['노래','춤']`
  - `DIFFICULTY: {easy|normal|hard: {decoys, bluffRate, happyRambleRate}}` = easy `{0,0,0}`, normal `{1,0.2,0}`, hard `{2,0.4,0.3}`
  - `createRng(seed: number): () => number` (mulberry32, [0,1))
  - `generateDay(rng, difficultyId): Day`
  - `Day = { difficulty, homework: { [hwId]: {done:true} | {done:false, reason: reasonId, topic: string|null} }, decoys: decoyId[] }` (이 Task에서 decoys는 항상 `[]`)
  - `doneCount(day): number`
- 모듈 끝: `const api = {...}; if (typeof module!=='undefined') module.exports = api; globalThis.SiongLogic = api;`

- [ ] **Step 1: package.json** — `{"name":"siong-homework","private":true,"scripts":{"test":"node --test tests/","build":"node build.mjs","e2e":"node tests/ui.e2e.cjs","icons":"node scripts/fetch-icons.mjs"}}`

- [ ] **Step 2: Write the failing tests**

```js
const test = require('node:test'); const assert = require('node:assert');
const L = require('../src/logic.js');
test('createRng is deterministic', () => {
  const a = L.createRng(7), b = L.createRng(7);
  assert.deepStrictEqual([a(),a(),a()], [b(),b(),b()]);
});
test('generateDay covers all 4 homework with valid shape', () => {
  const rng = L.createRng(1);
  for (let i = 0; i < 500; i++) {
    const d = L.generateDay(rng, 'normal');
    assert.deepStrictEqual(Object.keys(d.homework), ['english','math','homerun','reading']);
    for (const h of Object.values(d.homework)) {
      if (h.done) continue;
      const r = L.REASONS.find(x => x.id === h.reason); assert.ok(r);
      assert.ok(r.topics.length ? r.topics.includes(h.topic) : h.topic === null);
    }
  }
});
test('doneCount distribution avoids extremes', () => {
  const rng = L.createRng(2), counts = [0,0,0,0,0];
  for (let i = 0; i < 4000; i++) counts[L.doneCount(L.generateDay(rng,'easy'))]++;
  assert.ok(counts[0] / 4000 < 0.08 && counts[4] / 4000 < 0.15);
  assert.ok(counts[2] > counts[0] && counts[2] > counts[4]);
});
```

- [ ] **Step 3: Run** `cd siong-homework && npm test` — Expected: FAIL (`Cannot find module` / not a function).

- [ ] **Step 4: Implement** in `src/logic.js`. `generateDay`: 완료 개수를 가중치 `[0.05, 0.20, 0.35, 0.30, 0.10]`(0~4개)로 뽑고, 어떤 숙제가 완료인지 무작위 선택, 미완료마다 이유를 균등 선택하고 topics가 있으면 그중 하나를 topic으로.

- [ ] **Step 5: Run** `npm test` — Expected: PASS (3 tests).

- [ ] **Step 6: Commit** `git add siong-homework && git commit -m "Add Siong game day generation logic"`

---

### Task 2: 장소 조사 단서 + 헷갈리는 단서(decoy)

**Files:**
- Modify: `siong-homework/src/logic.js`, `siong-homework/tests/logic.test.js`

**Interfaces:**
- Consumes: Task 1의 `Day`, `generateDay`, `DIFFICULTY`
- Produces:
  - `PLACES: {id, name, icon}[]` = `desk 책상 desk`, `homerun 홈런 학습기 laptop`, `bookshelf 책장 bookshelf`, `entrance 현관 shoe`, `living 거실 phone`, `ask 시옹이에게 묻기 talk` (icon은 `SiongIcons` 키)
  - `DECOYS: {id, misleadPlace, resolvePlace, eligible(day): boolean}[]`
  - `generateDay`가 이제 `DIFFICULTY[d].decoys`개까지(적격한 것만) `day.decoys`를 채움
  - `investigate(day, placeId): Clue[]` (placeId ≠ 'ask'), `Clue = {place, text, signal}`; `signal`은 테스트용 태그 문자열 (예: `'math:done'`, `'math:not-done:hard'`, `'friend'`, `'decoy:pe-mud'`, `'resolve:pe-mud'`)

단서 규칙 (spec 6.2 표 그대로):

| place | 단서 |
|---|---|
| desk | 수학: done→`math:done` 채점 표시 / hard→`math:not-done:hard` 반쯤 풀다 만 페이지·구겨진 연습장 / 기타→`math:not-done` 깨끗한 새 페이지. 영어 단어장도 같은 규칙 (`english:…`) |
| homerun | done→`homerun:done` 진도 100% / not→`homerun:not-done` 진도 0~70% (hard면 "같은 문제에서 여러 번 멈춤" `homerun:not-done:hard`) |
| bookshelf | done→`reading:done` 책갈피가 뒤로 이동 / not→`reading:not-done` 책갈피 그대로 (hard면 "어려운 단어에 물음표 포스트잇" `reading:not-done:hard`) |
| entrance | friend 이유가 하나라도 있으면 `friend` 흙 묻은 운동화·친구 쪽지(topic 언급) / 없으면 `entrance:clean` |
| living | phone 이유 있으면 `phone` 사용 시간 2~3시간·따뜻한 충전기 / music 이유 있으면 `music` 이어폰·재생 목록 / 둘 다 없으면 `living:clean` (사용 시간 20분) |

Decoys (각각 mislead 단서는 진짜 신호와 같은 겉모습, resolve 단서가 다른 장소에서 진실을 알려줌):

| id | eligible | misleadPlace: 단서 | resolvePlace: 단서 |
|---|---|---|---|
| `pe-mud` | friend 이유 없음 | entrance: 흙 묻은 운동화 (`decoy:pe-mud`, 쪽지 없음) | desk: 알림장 "오늘 체육: 운동장 달리기" (`resolve:pe-mud`) |
| `phone-english` | phone 이유 없음 & english done | living: 휴대폰 사용 2시간 (`decoy:phone-english`) | desk: 단어장에 "휴대폰 듣기 숙제 ✔" (`resolve:phone-english`) |
| `earphones-homerun` | music 이유 없음 & homerun done | living: 책상 위 이어폰 (`decoy:earphones-homerun`) | homerun: "강의 듣기 — 이어폰 연결됨" 기록 (`resolve:earphones-homerun`) |

decoy가 living의 `living:clean`을 대체할 때는 clean 단서를 내지 않는다.

- [ ] **Step 1: Write the failing tests**

```js
const signals = (d, p) => L.investigate(d, p).map(c => c.signal);
const dayWith = (hw, decoys = [], difficulty='normal') => ({ difficulty, decoys, homework: {
  english:{done:true}, math:{done:true}, homerun:{done:true}, reading:{done:true}, ...hw } });
test('desk shows hard-math trace', () => {
  assert.ok(signals(dayWith({math:{done:false,reason:'hard',topic:null}}),'desk').includes('math:not-done:hard'));
});
test('entrance reveals friend reason', () => {
  assert.ok(signals(dayWith({reading:{done:false,reason:'friend',topic:'축구'}}),'entrance').includes('friend'));
  assert.ok(signals(dayWith({}),'entrance').includes('entrance:clean'));
});
test('easy has no decoys; hard decoys are eligible and resolvable', () => {
  const rng = L.createRng(3);
  for (let i = 0; i < 300; i++) assert.strictEqual(L.generateDay(rng,'easy').decoys.length, 0);
  for (let i = 0; i < 300; i++) {
    const d = L.generateDay(rng,'hard'); assert.ok(d.decoys.length <= 2);
    for (const id of d.decoys) {
      const dec = L.DECOYS.find(x => x.id === id); assert.ok(dec.eligible(d));
      assert.ok(signals(d, dec.misleadPlace).includes('decoy:'+id));
      assert.ok(signals(d, dec.resolvePlace).includes('resolve:'+id));
    }
  }
});
test('every place yields non-empty clue text', () => {
  const rng = L.createRng(4);
  for (let i = 0; i < 200; i++) { const d = L.generateDay(rng,'hard');
    for (const p of L.PLACES.filter(p=>p.id!=='ask')) for (const c of L.investigate(d,p.id)) assert.ok(c.text.length > 0); }
});
```

- [ ] **Step 2: Run** `npm test` — Expected: new tests FAIL.
- [ ] **Step 3: Implement** `PLACES`, `DECOYS`, decoy 선택(적격 목록을 섞어 앞에서 N개), `investigate`. 문구는 위 표의 의미를 지키며 자유 작성, 문장마다 2~3개 변형 불필요(장소 단서는 고정 문구 OK).
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Add place clues and decoys"`

---

### Task 3: 시옹이에게 묻기 (대사 생성)

**Files:**
- Modify: `siong-homework/src/logic.js`, `siong-homework/tests/logic.test.js`

**Interfaces:**
- Consumes: `Day`, `DIFFICULTY`, `REASONS`
- Produces: `askSiong(day, homeworkId, rng): {question: string, answer: string, kind: 'concrete'|'concrete+ramble'|'ramble'|'offtopic'|'bluff'}`

규칙:
- done: `concrete` ("응, 홈런 오늘 거 다 했어! 3단원이었어." 류). hard 난이도에서 `rng() < happyRambleRate`면 `concrete+ramble` (구체 답 + 아무 이유의 topic으로 신나게 수다).
- not done: `rng() < bluffRate`면 `bluff` (그럴듯한 짧은 답 "응… 거의 다 했어!"). 아니면 topic이 있으면 `ramble` (그 topic 이야기를 길게, 질문에 대한 답은 흐림), topic이 null(hard)이면 `offtopic` (상황에 안 맞는 엉뚱한 말 "근데 엄마, 오늘 급식에 돈가스 나왔어!").
- 각 kind마다 숙제 이름·topic을 끼워 넣는 문장 템플릿 최소 3개, rng로 선택. 호칭은 플레이어 중립("있잖아~").
- `ramble` 답변에는 반드시 topic 문자열이 들어간다.

- [ ] **Step 1: Write the failing tests**

```js
test('easy: not-done always shows a tell', () => {
  const rng = L.createRng(5);
  const d = dayWith({homerun:{done:false,reason:'friend',topic:'축구'}, math:{done:false,reason:'hard',topic:null}}, [], 'easy');
  for (let i = 0; i < 100; i++) {
    const a = L.askSiong(d,'homerun',rng); assert.strictEqual(a.kind,'ramble'); assert.ok(a.answer.includes('축구'));
    assert.strictEqual(L.askSiong(d,'math',rng).kind,'offtopic');
    assert.strictEqual(L.askSiong(d,'english',rng).kind,'concrete');
  }
});
test('hard: bluffs and happy rambles both occur', () => {
  const rng = L.createRng(6), kinds = new Set();
  const d = dayWith({homerun:{done:false,reason:'phone',topic:'게임'}}, [], 'hard');
  for (let i = 0; i < 300; i++) { kinds.add(L.askSiong(d,'homerun',rng).kind); kinds.add(L.askSiong(d,'english',rng).kind); }
  for (const k of ['bluff','ramble','concrete','concrete+ramble']) assert.ok(kinds.has(k), k);
});
test('answers vary between asks', () => {
  const rng = L.createRng(8), d = dayWith({}, [], 'easy');
  assert.ok(new Set(Array.from({length:30}, () => L.askSiong(d,'math',rng).answer)).size >= 2);
});
test('no scolding words in any answer', () => {
  const rng = L.createRng(9);
  for (let i = 0; i < 300; i++) { const d = L.generateDay(rng,'hard');
    for (const h of L.HOMEWORK) { const a = L.askSiong(d,h.id,rng).answer;
      for (const w of ['게으','혼나','혼날','나쁜']) assert.ok(!a.includes(w)); } }
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `askSiong`.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Add Siong dialogue generation"`

---

### Task 4: 채점과 순위

**Files:**
- Modify: `siong-homework/src/logic.js`, `siong-homework/tests/logic.test.js`

**Interfaces:**
- Produces:
  - `Guess = { [hwId]: {done:true} | {done:false, reason: reasonId} }`
  - `scoreGuess(day, guess): {total: number, perHomework: {[hwId]: {doneCorrect: boolean, reasonCorrect: boolean}}}` — reasonCorrect는 실제 미완료 & 추측 미완료 & 이유 일치일 때만 true
  - `rankPlayers(list: {name, score}[]): {name, score, rank}[]` — 점수 내림차순, 동점 같은 rank(1,1,3)

- [ ] **Step 1: Write the failing tests**

```js
test('scoreGuess max 8 and reason only counts when truly not done', () => {
  const d = dayWith({math:{done:false,reason:'hard',topic:null}, reading:{done:false,reason:'friend',topic:'축구'}});
  const perfect = {english:{done:true}, math:{done:false,reason:'hard'}, homerun:{done:true}, reading:{done:false,reason:'friend'}};
  assert.strictEqual(L.scoreGuess(d, perfect).total, 6);
  const wrongReason = {...perfect, reading:{done:false,reason:'music'}};
  assert.strictEqual(L.scoreGuess(d, wrongReason).total, 5);
  const allNot = Object.fromEntries(L.HOMEWORK.map(h=>[h.id,{done:false,reason:'phone'}]));
  assert.strictEqual(L.scoreGuess(dayWith({}), allNot).total, 0);
  const allMissed = Object.fromEntries(L.HOMEWORK.map(h=>[h.id,{done:false,reason:'music',topic:'노래'}]));
  assert.strictEqual(L.scoreGuess(dayWith(allMissed), Object.fromEntries(L.HOMEWORK.map(h=>[h.id,{done:false,reason:'music'}]))).total, 8);
});
test('rankPlayers shares rank on ties', () => {
  assert.deepStrictEqual(L.rankPlayers([{name:'아빠',score:5},{name:'엄마',score:7},{name:'누나',score:7}]).map(p=>[p.name,p.rank]),
    [['엄마',1],['누나',1],['아빠',3]]);
});
```

- [ ] **Step 2: Run** `npm test` — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `git commit -am "Add scoring and ranking"`

---

### Task 5: 아이콘, 빌드, 시작 화면

**Files:**
- Create: `siong-homework/scripts/fetch-icons.mjs`, `siong-homework/src/icons.js` (생성물), `siong-homework/build.mjs`, `siong-homework/src/template.html`, `siong-homework/src/style.css`, `siong-homework/src/ui.js`, `siong-homework/index.html` (생성물), `siong-homework/tests/ui.e2e.cjs`

**Interfaces:**
- Consumes: `globalThis.SiongLogic`
- Produces:
  - `globalThis.SiongIcons: {[key]: string /* <svg> markup, fill="currentColor" */}`, `globalThis.SiongIconCredits: {key, author, url}[]`
  - 아이콘 키 → game-icons 경로 후보 (첫 번째 200 응답 사용, 전부 실패 시 이모지 문자열을 값으로): `desk: delapouite/desk`, `laptop: delapouite/laptop`, `bookshelf: delapouite/bookshelf`, `shoe: [delapouite/running-shoe, lorc/boot-prints]`→👟, `phone: delapouite/smartphone`, `talk: [delapouite/conversation, lorc/talk]`→🗣️, `book: lorc/open-book`, `notebook: delapouite/notebook`, `headphones: delapouite/headphones`, `house: delapouite/house`, `trophy: [lorc/trophy-cup, delapouite/trophy]`→🏆. 소스: `https://raw.githubusercontent.com/game-icons/icons/master/<path>.svg`; 작가는 경로의 첫 폴더명(lorc → Lorc, delapouite → Delapouite).
  - `build.mjs`: template의 `<!--STYLE-->`, `<!--ICONS-->`, `<!--LOGIC-->`, `<!--UI-->`를 각각 `<style>…</style>`, `<script>…</script>`로 치환해 `index.html` 작성.
  - `ui.js` 진입점: `SiongUI.start(rootEl)`; 화면은 `data-screen` 속성(`setup|handoff|turn|guess|result|credits`)을 가진 단일 컨테이너에 렌더. e2e 테스트가 쓰는 선택자: `#player-name-<i>`(0~4), `#add-player`, `#difficulty` (select: easy/normal/hard, 기본 normal), `#start`, `#start-error`, `#credits-link`.

- [ ] **Step 1: Write `fetch-icons.mjs`, run** `npm run icons` — Expected: `src/icons.js` 생성, 콘솔에 키별 OK/이모지대체 출력.
- [ ] **Step 2: Write the failing e2e test** (`tests/ui.e2e.cjs`, `require('playwright')`, `file://` + 절대경로로 index.html 열기, 뷰포트 360×640):
  - 이름 1명만 입력 후 `#start` → `#start-error`가 보임, `data-screen`이 여전히 `setup`.
  - `엄마`,`엄마` 중복 → 오류. `엄마`,`  ` 공백 → 오류.
  - `엄마`,`아빠` → `#start` 후 `data-screen` = `handoff`, 화면에 "엄마" 포함.
  - 페이지 HTML에 `http://`/`https://` 로드 요청이 없음: `page.on('request')`로 file: 이외 요청 0건.
  - 실패 시 `process.exit(1)`, 성공 시 `e2e OK` 출력.
- [ ] **Step 3: Run** `npm run build && npm run e2e` — Expected: FAIL (화면 없음).
- [ ] **Step 4: Implement** template, style (세로 카드형, 큰 터치 버튼 최소 44px, 따뜻한 색감), ui.js 시작 화면 + 인원 추가(최대 5) + 검증(trim 후 비어있지 않고 중복 없음, 2~5명) + 크레딧 화면(아이콘 작가·CC BY 3.0·game-icons.net 링크, 돌아가기).
- [ ] **Step 5: Run** `npm run build && npm run e2e` — Expected: `e2e OK`.
- [ ] **Step 6: Commit** `git add siong-homework && git commit -m "Add build, icons and setup screen"`

---

### Task 6: 차례 진행 (가림 화면, 조사, 수첩)

**Files:**
- Modify: `siong-homework/src/ui.js`, `siong-homework/src/style.css`, `siong-homework/tests/ui.e2e.cjs`

**Interfaces:**
- Consumes: `generateDay`, `createRng(Date.now())`, `PLACES`, `investigate`, `askSiong`, `HOMEWORK`
- Produces (선택자): handoff 화면 `#reveal` ("○○님 차례 — 터치해서 시작"); turn 화면 `#actions-left`(남은 조사 수 숫자), `.place[data-place=<id>]`, ask 선택 시 `.ask-hw[data-hw=<id>]`, `#notebook`(본인 단서 목록, 각 항목 `.note`), `#end-turn`(남은 조사 0일 때만 활성).
- 상태: `players[i].notes: {place, text}[]`, `players[i].seenPlaces: Set`, `players[i].askedHw: Set`.

- [ ] **Step 1: Extend e2e test** (2명):
  - 엄마 차례: `#reveal` → `.place[data-place=desk]` 클릭 → `#actions-left` = 2, `.note` ≥ 1개. desk 버튼 disabled.
  - `ask` → `.ask-hw[data-hw=math]` → `#actions-left` = 1, 같은 math 버튼 disabled.
  - 하나 더 조사 → `#actions-left` = 0, 모든 장소 disabled, `#end-turn` 활성 → 클릭 → handoff 화면에 "아빠", 엄마의 단서 텍스트가 DOM에 없음.
  - 게임 진행 중 `beforeunload` 핸들러가 등록됨: `page.evaluate(() => { const e = new Event('beforeunload', {cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented; })` → `true`.
- [ ] **Step 2: Run** `npm run build && npm run e2e` — FAIL.
- [ ] **Step 3: Implement.** 시옹이 대답은 말풍선으로 표시하고 수첩에 "Q: … / 시옹이: …"로 기록. 장소 단서는 아이콘과 함께 카드로.
- [ ] **Step 4: Run** — `e2e OK`.
- [ ] **Step 5: Commit** `git commit -am "Add turn flow with handoff and notebook"`

---

### Task 7: 최종 추리, 결과, 다시 하기

**Files:**
- Modify: `siong-homework/src/ui.js`, `siong-homework/src/style.css`, `siong-homework/tests/ui.e2e.cjs`

**Interfaces:**
- Consumes: `scoreGuess`, `rankPlayers`, `doneCount`, `REASONS`
- Produces (선택자): 모든 차례 후 각 플레이어마다 handoff(`#reveal`) → guess 화면: `.guess[data-hw=<id>] [data-done=yes|no]`, 미완료 선택 시에만 보이는 `.reason[data-hw=<id>] [data-reason=<id>]`, 수첩 다시 보기 `#notebook`, `#submit-guess`(모든 숙제 선택 & 미완료마다 이유 선택 시에만 활성). result 화면: `#headline` = `시옹이는 오늘 숙제를 N개 했다!`, `.truth[data-hw]`(진실·이유), `.score-row`(이름·점수·rank, 1등은 "오늘의 시옹이 박사"), `#again`(같은 플레이어로 새 하루), `#home`.

- [ ] **Step 1: Extend e2e test** to a full 2-player game:
  - guess 화면에서 `data-done=no`를 누르기 전에는 해당 `.reason` 숨김; `no`만 누르고 이유 미선택 → `#submit-guess` disabled.
  - 둘 다 추리 제출 → `data-screen` = `result`, `#headline`이 `/^시옹이는 오늘 숙제를 [0-4]개 했다!$/`, `.score-row` 2개, "오늘의 시옹이 박사" 포함.
  - 모든 화면(setup, handoff, turn, guess, result, credits) 진입 시마다 `document.documentElement.scrollWidth <= innerWidth` 확인.
  - `#again` → handoff 화면에 첫 플레이어 이름.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** `npm test && npm run build && npm run e2e` — 둘 다 통과.
- [ ] **Step 5: 시각 확인** — Playwright로 setup/turn/result 화면 스크린샷(360×640, deviceScaleFactor 1)을 scratchpad에 저장해 레이아웃 깨짐이 없는지 직접 확인.
- [ ] **Step 6: Commit** `git commit -am "Add final deduction and results"`

---

### Task 8: 배포

**Files:**
- Create: `siong-homework/README.md` (플레이 방법 5줄, 개발 명령 `npm test / npm run build / npm run e2e`, 아이콘 크레딧)

- [ ] **Step 1:** README 작성, `npm test && npm run build && npm run e2e` 재확인.
- [ ] **Step 2:** `git add siong-homework && git commit -m "Add README"`, `git push -u origin evolution/vigilant-mayer-cqrlop`.
- [ ] **Step 3:** artifact 서버 `guide`(pages 토픽) 확인 후 `publish_files`로 `siong-homework/index.html`을 비공개 artifact로 게시(제목 "시옹이는 오늘 숙제를 했을까?", icon `game`), 링크를 기획자에게 전달.
