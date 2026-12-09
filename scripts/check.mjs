import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(join(root, 'pages.json'), 'utf8'));
const pages = Array.isArray(manifest.pages) ? manifest.pages : [];

const localPages = pages.filter((p) => {
  const target = p.file ?? p.href ?? '';
  return !p.external && !target.startsWith('/');
});

const listedFiles = new Set(localPages.map((p) => p.file ?? p.href));
const problems = [];

for (const file of listedFiles) {
  if (!existsSync(join(root, file))) {
    problems.push(`missing listed page: ${file}`);
  }
}

const htmlFiles = readdirSync(root)
  .filter((f) => f.endsWith('.html'))
  .sort();

for (const file of htmlFiles) {
  if (file === 'index.html' && !listedFiles.has('index.html')) continue;
  if (!listedFiles.has(file)) {
    problems.push(`unlisted html file: ${file}`);
  }
}

for (const file of htmlFiles) {
  const html = readFileSync(join(root, file), 'utf8');
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1];
    if (/^([a-z][a-z0-9+.-]*:|#|\/|\.\.\/)/i.test(href)) continue;
    const target = href.split('#')[0].split('?')[0];
    if (!target) continue;
    if (!existsSync(join(root, target))) {
      problems.push(`${file}: broken relative link "${href}"`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(problem);
  }
  process.exit(1);
}

console.log(`docs ok: ${localPages.length} pages`);
