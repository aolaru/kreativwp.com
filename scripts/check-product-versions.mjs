import { readFile } from 'node:fs/promises';

// Diagnostic only: a mismatch needs editorial review, not an automatic content update.
const products = [
  ['kreativ-report-broken-link', 'kreativ-report-broken-link'],
  ['kreativ-broken-image-finder', 'kreativ-broken-image-finder'],
  ['kreativ-smart-related-posts', 'kreativ-smart-related-posts'],
  ['kreativ-internal-links-audit', 'kreativ-link-audit-suggestions']
];
let problems = 0;
async function json(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'KreativWP-product-version-check' }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
for (const [file, slug] of products) {
  try {
    const local = JSON.parse(await readFile(`src/content/plugins/${file}.json`, 'utf8'));
    const remote = await json(`https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request%5Bslug%5D=${slug}`);
    if (!remote.version) throw new Error(remote.error || 'Directory returned no version');
    const expected = { version: remote.version, wordpress: remote.requires, php: remote.requires_php, tested: remote.tested };
    const changed = Object.entries(expected).filter(([key, value]) => value && String(local.release?.[key] || '').replace(/\+$/, '') !== value);
    console.log(`${local.name}: ${changed.length ? changed.map(([key, value]) => `${key}: site ${local.release?.[key] || 'missing'}, directory ${value}`).join('; ') : 'metadata matches directory'}`);
    if (changed.length || !local.live) problems++;
  } catch (error) { console.error(`${slug}: check failed: ${error.message}`); problems++; }
}
try {
  const remote = await json('https://api.wordpress.org/themes/info/1.2/?action=theme_information&request%5Bslug%5D=kreativ-core');
  if (!remote.version) throw new Error(remote.error || 'Directory returned no version');
  const source = await json('https://api.github.com/repos/aolaru/kreativ-oceania-theme/contents/style.css?ref=main');
  const sourceVersion = Buffer.from(source.content, 'base64').toString('utf8').match(/^Version:\s*(\S+)/m)?.[1];
  if (!sourceVersion) throw new Error('GitHub source version was not found');
  const page = await readFile('src/pages/products/kreativ-core.astro', 'utf8');
  const directoryMatch = page.includes(`<dt>Directory version</dt><dd>${remote.version}</dd>`);
  const sourceMatch = page.includes(`<dt>GitHub source</dt><dd>${sourceVersion}</dd>`);
  console.log(`Kreativ Core: directory ${remote.version} ${directoryMatch ? 'matches' : 'differs from page'}; GitHub ${sourceVersion} ${sourceMatch ? 'matches' : 'differs from page'}`);
  if (!directoryMatch || !sourceMatch) problems++;
} catch (error) { console.error(`Kreativ Core: check failed: ${error.message}`); problems++; }
if (problems) { console.error(`${problems} product check(s) need attention.`); process.exitCode = 1; }
