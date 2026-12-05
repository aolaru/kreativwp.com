import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Export the published theme's rendered HTML from a disposable WordPress lab.
// This does not install WordPress or mutate the source site.
const [wpRoot, origin = 'http://127.0.0.1:8394'] = process.argv.slice(2);
if (!wpRoot || !['127.0.0.1', 'localhost'].includes(new URL(origin).hostname)) throw new Error('Provide an isolated WordPress root and a loopback URL.');
const theme = path.join(wpRoot, 'wp-content/themes/kreativ-core');
const header = await readFile(path.join(theme, 'style.css'), 'utf8');
if (!/^Version:\s*1\.0\.23\s*$/m.test(header)) throw new Error('This export expects the WordPress.org 1.0.23 theme release.');
const root = path.join(process.cwd(), 'public/demo/kreativ-core');
const htmlRoot = path.join(process.cwd(), 'src/demo/kreativ-core');
const mount = '/demo/kreativ-core/';
const routes = [
  ['', '/'], ['about/', '/?page_id=7'], ['journal/morning/', '/?p=4'],
  ['journal/studio/', '/?p=5'], ['journal/notes/', '/?p=6']
];
const links = [['?page_id=7', 'about/'], ['?p=4', 'journal/morning/'], ['?p=5', 'journal/studio/'], ['?p=6', 'journal/notes/'], ['?cat=2', '']];
await mkdir(path.join(root, 'assets/theme'), { recursive: true });
for (const name of ['style.css', 'css', 'js', 'img', 'license.txt']) {
  try { await cp(path.join(theme, name), path.join(root, 'assets/theme', name), { recursive: true }); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
// Copy only the demo's three known sample graphics, never unrelated uploads.
async function copySampleImages(source, relative = '') {
  for (const entry of await readdir(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const rel = path.join(relative, entry.name);
    if (entry.isDirectory()) await copySampleImages(from, rel);
    else if (/^(morning|studio|notes)(-\d+x\d+)?\.png$/.test(entry.name)) {
      const target = path.join(root, 'assets/uploads', rel);
      await mkdir(path.dirname(target), { recursive: true });
      await cp(from, target);
    }
  }
}
await copySampleImages(path.join(wpRoot, 'wp-content/uploads'));
const banner = `<aside class="demo-banner" aria-label="About this preview"><span><strong>Kreativ Core demo</strong> <span>· A read-only sample site using version 1.0.23</span></span><a href="/products/kreativ-core/">Back to Kreativ WP →</a></aside>`;
const css = `<style>.demo-banner{box-sizing:border-box;display:flex;gap:.75rem;align-items:center;justify-content:space-between;padding:.75rem max(1rem,calc((100vw - 1200px)/2));background:#0b3155;color:white;font:500 14px/1.4 system-ui,sans-serif}.demo-banner a{color:white;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}.demo-banner strong{font-weight:700}@media(max-width:600px){.demo-banner{align-items:flex-start;flex-direction:column;gap:.25rem;font-size:12px}}</style>`;
for (const [target, route] of routes) {
  const response = await fetch(new URL(route, origin), { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${route}: HTTP ${response.status}`);
  let html = await response.text();
  // Feeds, editing APIs, oEmbed and search are server features and do not belong in a static demo.
  html = html.replace(/<link\b[^>]*(?:rel=["'](?:alternate|canonical|shortlink|EditURI|https:\/\/api\.w\.org\/)["']|wp-json|rest_route|xmlrpc)[^>]*\/?\s*>/gi, '');
  html = html.replace(/<form\b[^>]*class=["'][^"']*kreativ-search-form[^"']*["'][\s\S]*?<\/form>/gi, '');
  html = html.replace(/<script id="wp-emoji-settings"[\s\S]*?<\/script>\s*<script type="module">[\s\S]*?<\/script>/, '');
  html = html.replace(/<meta\s+name=["']robots["'][^>]*\/?\s*>/gi, '');
  html = html.replace('</head>', `<meta name="robots" content="noindex,follow" />${css}</head>`);
  html = html.replace(/(<body\b[^>]*>)/i, `$1${banner}`);
  for (const [query, dest] of links) html = html.replaceAll(`${origin}/${query}`, `${mount}${dest}`);
  html = html.replaceAll(`${origin}/wp-content/themes/kreativ-core/`, `${mount}assets/theme/`);
  html = html.replaceAll(`${origin}/wp-content/uploads/`, `${mount}assets/uploads/`);
  html = html.replaceAll(`${origin}/`, mount);
  // WordPress uses single-quoted attributes; normalize formatting for the site's HTML validator.
  html = html.replace(/<[a-zA-Z/!][^>]*>/g, (tag) => tag.replace(/(\s[\w:-]+)='([^']*)'/g, (_, name, value) => `${name}="${value.replaceAll('"', '&quot;')}"`));
  html = html.replace(/[ \t]+$/gm, '');
  if (html.includes(origin) || /(?:href|src)=["'][^"']*(?:\?p=|\?page_id=|wp-includes|rest_route)/.test(html)) throw new Error(`${route}: an unexported WordPress URL remains`);
  const dir = path.join(htmlRoot, target); await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), html);
  console.log(`Exported ${mount}${target}`);
}
