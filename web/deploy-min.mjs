// minified copy of dist/index.html for upload (the source stays readable)
import fs from 'fs'; import { transformSync } from 'esbuild';
let h = fs.readFileSync('dist/index.html', 'utf8');
h = h.replace(/<style>([\s\S]*?)<\/style>/g, (_, c) => '<style>' + transformSync(c, { loader: 'css', minify: true }).code.trim() + '</style>');
h = h.replace(/<script>([\s\S]*?)<\/script>/g, (_, c) => '<script>' + transformSync(c, { loader: 'js', minify: true }).code.trim() + '</script>');
fs.writeFileSync('dist/index.min.html', h.replace(/\n\s*/g, '\n'));
console.log(fs.statSync('dist/index.min.html').size);
