import { build } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';

const result = await build({
  base: './',
  build: {
    write: false, modulePreload: false, assetsInlineLimit: Infinity,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const { output } = result;
const page = output.find(item => item.fileName === 'index.html').source;
const script = output.find(item => item.type === 'chunk' && item.isEntry).code;
const css = output.find(item => item.fileName.endsWith('.css')).source;
const embed = (name, mime) => 'data:' + mime + ';base64,' + readFileSync('public/' + name).toString('base64');
const review = page
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('href="./sun.svg"', () => 'href="' + embed('sun.svg', 'image/svg+xml') + '"')
  .replace('src="./surf.jpg"', () => 'src="' + embed('surf.jpg', 'image/jpeg') + '"')
  .replace(/srcset="(?:\.\/)?portrait\.jpg"/, () => 'srcset="' + embed('portrait.jpg', 'image/jpeg') + '"')
  .replace('</body>', () => '<script type="module">' + script.replace(/<\/script/gi, '<\\/script') + '</script></body>');
if (/<(?:img|source|script) [^>]*?src(?:set)?="(?!data:)/.test(review.split('<script type="module">')[0])) {
  throw new Error('The offline review still references an external asset.');
}
writeFileSync('review.html', review);
