// 브라우저 스모크 테스트: node tests/ui.e2e.cjs (먼저 npm run build)
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');

const URL = 'file://' + path.resolve(__dirname, '../index.html');

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const external = [];
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) external.push(r.url()); });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  const screen = () => page.getAttribute('[data-screen]', 'data-screen');
  const noHScroll = async (where) => {
    const ok = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.ok(ok, `horizontal scroll on ${where}`);
  };

  await page.goto(URL);
  assert.strictEqual(await screen(), 'setup');
  await noHScroll('setup');

  // --- 이름 검증 ---
  const fillNames = async (names) => {
    for (let i = 0; i < 5; i++) {
      if (await page.locator(`#player-name-${i}`).count()) await page.fill(`#player-name-${i}`, names[i] ?? '');
    }
  };
  await fillNames(['엄마']);
  await page.click('#start');
  assert.ok(await page.isVisible('#start-error'), 'error for single player');
  assert.strictEqual(await screen(), 'setup');

  await fillNames(['엄마', '엄마']);
  await page.click('#start');
  assert.ok(await page.isVisible('#start-error'), 'error for duplicate');

  await fillNames(['엄마', '  ']);
  await page.click('#start');
  assert.ok(await page.isVisible('#start-error'), 'error for blank');
  assert.strictEqual(await screen(), 'setup');

  // 인원 추가는 최대 5명
  for (let i = 0; i < 5; i++) if (await page.isEnabled('#add-player')) await page.click('#add-player');
  assert.strictEqual(await page.locator('[id^=player-name-]').count(), 5);

  // --- 크레딧 ---
  await page.click('#credits-link');
  assert.strictEqual(await screen(), 'credits');
  const credits = await page.textContent('[data-screen]');
  assert.ok(credits.includes('CC BY 3.0') && credits.includes('Lorc') && credits.includes('Delapouite'));
  await noHScroll('credits');
  await page.click('#back');
  assert.strictEqual(await screen(), 'setup');

  // --- 시작 ---
  await page.reload();
  await fillNames(['엄마', '아빠']);
  await page.selectOption('#difficulty', 'normal');
  await page.click('#start');
  assert.strictEqual(await screen(), 'handoff');
  assert.ok((await page.textContent('[data-screen]')).includes('엄마'));
  await noHScroll('handoff');

  // --- 차례 진행 (Task 6) ---
  const left = async () => Number(await page.textContent('#actions-left'));
  await page.click('#reveal');
  assert.strictEqual(await screen(), 'turn');
  await noHScroll('turn');
  assert.strictEqual(await left(), 3);
  assert.ok(!(await page.isEnabled('#end-turn')), 'end-turn disabled while actions left');

  await page.click('.place[data-place=desk]');
  assert.strictEqual(await left(), 2);
  assert.ok((await page.locator('.note').count()) >= 1);
  assert.ok(!(await page.isEnabled('.place[data-place=desk]')), 'desk disabled after seen');

  await page.click('.place[data-place=ask]');
  await page.click('.ask-hw[data-hw=math]');
  assert.strictEqual(await left(), 1);
  await page.click('.place[data-place=ask]');
  assert.ok(!(await page.isEnabled('.ask-hw[data-hw=math]')), 'same question disabled');
  await page.click('.ask-hw[data-hw=english]');
  assert.strictEqual(await left(), 0);
  for (const p of ['homerun', 'bookshelf', 'entrance', 'living', 'ask']) {
    assert.ok(!(await page.isEnabled(`.place[data-place=${p}]`)), `${p} disabled at 0`);
  }
  const momNotes = await page.locator('.note').allTextContents();
  assert.ok(momNotes.length >= 3);
  await noHScroll('turn-after');

  // 진행 중 이탈 확인
  const prevented = await page.evaluate(() => {
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  });
  assert.ok(prevented, 'beforeunload guard during game');

  await page.click('#end-turn');
  assert.strictEqual(await screen(), 'handoff');
  const handoffText = await page.textContent('#app');
  assert.ok(handoffText.includes('아빠'));
  for (const n of momNotes) assert.ok(!handoffText.includes(n.slice(-12)), 'mom notes hidden');

  // 아빠 차례: 3번 조사
  await page.click('#reveal');
  for (const p of ['homerun', 'bookshelf', 'living']) await page.click(`.place[data-place=${p}]`);
  assert.strictEqual(await left(), 0);
  await page.click('#end-turn');

  // --- 최종 추리 (Task 7) ---
  const HW = ['english', 'math', 'homerun', 'reading'];
  async function guessAll(pattern) {
    await page.click('#reveal');
    assert.strictEqual(await screen(), 'guess');
    await noHScroll('guess');
    assert.ok(await page.locator('#notebook').count(), 'notebook visible in guess');
    assert.ok(!(await page.isEnabled('#submit-guess')), 'submit disabled initially');
    for (let i = 0; i < HW.length; i++) {
      const hw = HW[i];
      assert.ok(!(await page.isVisible(`.reason[data-hw=${hw}]`)), 'reason hidden before no');
      if (pattern[i] === 'yes') {
        await page.click(`.guess[data-hw=${hw}] [data-done=yes]`);
        assert.ok(!(await page.isVisible(`.reason[data-hw=${hw}]`)), 'reason hidden for yes');
      } else {
        await page.click(`.guess[data-hw=${hw}] [data-done=no]`);
        assert.ok(await page.isVisible(`.reason[data-hw=${hw}]`), 'reason shown for no');
        assert.ok(!(await page.isEnabled('#submit-guess')), 'submit disabled without reason');
        await page.click(`.reason[data-hw=${hw}] [data-reason=${pattern[i]}]`);
      }
    }
    assert.ok(await page.isEnabled('#submit-guess'));
    await page.click('#submit-guess');
  }
  await guessAll(['yes', 'hard', 'yes', 'friend']);
  assert.strictEqual(await screen(), 'handoff');
  await guessAll(['yes', 'yes', 'phone', 'yes']);

  assert.strictEqual(await screen(), 'result');
  await noHScroll('result');
  assert.match((await page.textContent('#headline')).trim(), /^시옹이는 오늘 숙제를 [0-4]개 했다!$/);
  assert.strictEqual(await page.locator('.truth').count(), 4);
  assert.strictEqual(await page.locator('.score-row').count(), 2);
  assert.ok((await page.textContent('[data-screen]')).includes('오늘의 시옹이 박사'));

  const notPrevented = await page.evaluate(() => {
    const e = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    return !e.defaultPrevented;
  });
  assert.ok(notPrevented, 'no unload guard on result screen');

  await page.click('#again');
  assert.strictEqual(await screen(), 'handoff');
  assert.ok((await page.textContent('#app')).includes('엄마'));

  assert.deepStrictEqual(external, [], 'external requests');
  assert.deepStrictEqual(errors, [], 'page errors');
  await browser.close();
  console.log('e2e OK');
}

main().catch(e => { console.error(e); process.exit(1); });
