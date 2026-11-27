// Turns the 'file'-format build into a folder that works from any sub-path:
// asset URLs become relative, and root links (/start-here) are mapped to
// their .html files when clicked. Pit Wall falls back to offline mode.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('dist-preview/client');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const router = (root) => `<script>window.__SITE_ROOT=${JSON.stringify(root)};addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey)return;var a=e.target.closest&&e.target.closest('a[href^="/"]');if(!a)return;var h=a.getAttribute('href');var m=h.match(/^\\/([^#?]*)([#?].*)?$/);if(!m)return;var p=m[1].replace(/\\/$/,'');var f=p===''?'index.html':(/\\.[a-z0-9]+$/i.test(p)?p:p+'.html');e.preventDefault();location.href=window.__SITE_ROOT+f+(m[2]||'');});</script>`;

for (const file of walk(dir).filter((f) => f.endsWith('.html'))) {
  const rel = path.relative(dir, file);
  const depth = rel.split(path.sep).length - 1;
  const root = depth ? '../'.repeat(depth) : '';
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/(href|src)="\/(assets\/|favicon\.svg)/g, `$1="${root}$2`);
  html = html.replace('<head>', '<head>' + router(root));
  fs.writeFileSync(file, html);
}
// The entry page is wrapped by the host, so give it only head + body content.
const idx = path.join(dir, 'index.html');
let h = fs.readFileSync(idx, 'utf8');
const head = h.match(/<head>([\s\S]*?)<\/head>/)[1];
const body = h.match(/<body([^>]*)>([\s\S]*)<\/body>/);
fs.writeFileSync(idx, head + `<div data-page-root${body[1]}>` + body[2] + '</div>');
console.log('Preview ready in', dir);
