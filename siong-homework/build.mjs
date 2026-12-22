// src/* 를 인라인해 index.html 한 파일로 만든다
import { readFileSync, writeFileSync } from 'node:fs';
const r = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const script = js => `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;
const html = r('src/template.html')
  .replace('<!--STYLE-->', () => `<style>\n${r('src/style.css')}\n</style>`)
  .replace('<!--ICONS-->', () => script(r('src/icons.js')))
  .replace('<!--LOGIC-->', () => script(r('src/logic.js')))
  .replace('<!--UI-->', () => script(r('src/ui.js')));
writeFileSync(new URL('index.html', import.meta.url), html);
console.log(`index.html ${(html.length / 1024).toFixed(1)} KB`);
