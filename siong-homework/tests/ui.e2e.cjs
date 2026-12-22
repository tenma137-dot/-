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

  if (global.__more) await global.__more(page, { screen, noHScroll });

  assert.deepStrictEqual(external, [], 'external requests');
  assert.deepStrictEqual(errors, [], 'page errors');
  await browser.close();
  console.log('e2e OK');
}

main().catch(e => { console.error(e); process.exit(1); });
