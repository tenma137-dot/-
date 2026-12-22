// game-icons.net (CC BY 3.0) 아이콘을 내려받아 src/icons.js 생성
import { writeFileSync } from 'node:fs';

const ICONS = {
  desk: [['delapouite/desk'], '🪑'],
  laptop: [['delapouite/laptop'], '💻'],
  bookshelf: [['delapouite/bookshelf'], '📚'],
  shoe: [['delapouite/running-shoe', 'lorc/boot-prints'], '👟'],
  phone: [['delapouite/smartphone'], '📱'],
  talk: [['lorc/conversation', 'delapouite/discussion'], '🗣️'],
  book: [['lorc/open-book'], '📖'],
  notebook: [['delapouite/notebook'], '📒'],
  headphones: [['delapouite/headphones'], '🎧'],
  house: [['delapouite/house'], '🏠'],
  trophy: [['lorc/trophy', 'delapouite/podium-winner'], '🏆'],
};
const BASE = 'https://raw.githubusercontent.com/game-icons/icons/master/';
const cap = s => s[0].toUpperCase() + s.slice(1);

const icons = {}, credits = [];
for (const [key, [paths, emoji]] of Object.entries(ICONS)) {
  let ok = false;
  for (const path of paths) {
    const res = await fetch(BASE + path + '.svg').catch(() => null);
    if (!res || !res.ok) continue;
    let svg = await res.text();
    // 검은 배경 사각형 제거, 글자색을 따라가도록
    svg = svg.replace(/<path d="M0 0h512v512H0z"\/>/, '').replace(/fill="#fff"/g, 'fill="currentColor"');
    icons[key] = svg.trim();
    const author = cap(path.split('/')[0]);
    credits.push({ key, author, url: `https://game-icons.net/1x1/${path}.html` });
    console.log(`OK   ${key} ← ${path}`);
    ok = true;
    break;
  }
  if (!ok) { icons[key] = emoji; console.log(`EMOJI ${key} → ${emoji}`); }
}
writeFileSync(new URL('../src/icons.js', import.meta.url),
  `// 생성 파일: npm run icons. 아이콘 출처 game-icons.net (CC BY 3.0)\n` +
  `globalThis.SiongIcons = ${JSON.stringify(icons, null, 1)};\n` +
  `globalThis.SiongIconCredits = ${JSON.stringify(credits, null, 1)};\n`);
