#!/usr/bin/env node
// Rewrites the shared shell (sidebar + content wrapper) into every docs page from pages.json.
//
// The nav used to be hand-maintained in twelve files. The docs e2e suite asserts that
// every page's <!-- nav:start --> block lists every page, which caught the drift but could not fix
// it — adding a page meant editing thirteen files by hand and getting all of them right.
//
//   node build-shell.mjs [--check]   (from this folder)
//
// --check reports what would change and exits 1 if anything would, for CI.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const checkOnly = process.argv.includes('--check');

const { pages } = JSON.parse(readFileSync(join(here, 'pages.json'), 'utf8'));

/** Pages that live at the landing root (marked `external`) are linked, never rewritten. */
const local = pages.filter((p) => !p.external && p.file.endsWith('.html'));

/**
 * Sidebar markup, grouped by pages.json's `nav` field in first-appearance order.
 *
 * `index.html` is included because the docs e2e suite requires it by name; the way back to the landing page is the sidebar brand link.
 */
function navBlock(currentFile) {
  const groups = new Map();
  for (const page of pages) {
    const section = page.nav || 'Guides';
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(page);
  }

  const lines = ['<!-- nav:start -->'];
  lines.push('        <div class="nav-group">');
  lines.push('          <h2>Documentation</h2>');
  lines.push(
    `          <a href="index.html"${currentFile === 'index.html' ? ' class="active"' : ''}>All docs</a>`,
  );
  lines.push('        </div>');

  for (const [section, items] of groups) {
    lines.push('        <div class="nav-group">');
    lines.push(`          <h2>${esc(section)}</h2>`);
    for (const page of items) {
      // A root-level page ("/" or "/data.html") is linked relative to /docs/.
      const href = page.file.startsWith('/') ? `..${page.file === '/' ? '/index.html' : page.file}` : page.file;
      const active = page.file === currentFile ? ' class="active"' : '';
      const current = page.file === currentFile ? ' aria-current="page"' : '';
      lines.push(`          <a href="${href}"${active}${current}>${esc(page.title)}</a>`);
    }
    lines.push('        </div>');
  }
  lines.push('      <!-- nav:end -->');
  return lines.join('\n');
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The shell around whatever the page's <main> already contained. */
function shell(currentFile, mainInner, pageScripts) {
  return `<body>
  <a class="skip" href="#doc">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-row">
      <a href="../index.html" class="brand">
        <img class="brand-wordmark" src="../assets/pinsay-logo.svg" alt="PinSay" width="101" height="31" />
        <img class="brand-mark" src="../assets/pinsay-mark.svg" alt="" width="28" height="31" />
        <span class="brand-name">PinSay</span>
      </a>

      <nav class="nav" aria-label="Main">
        <a href="/#who">Who it's for</a>
        <a href="/#how">How it works</a>
        <a href="/#vs">Why PinSay</a>
        <a href="/#install">Install</a>
        <a href="/pricing/">Pricing</a>
        <a href="/faq/">FAQ</a>
        <a href="/about/">About</a>
        <a href="/docs/" aria-current="page">Docs</a>
      </nav>

      <div class="header-actions">
        <a class="header-login" href="https://app.pinsay.dev">Log in</a>
        <a class="btn btn-secondary btn-sm header-chrome" href="/#install" data-ext-store>Add to Chrome</a>
        <button class="icon-btn menu-btn" id="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu" title="Open menu">
          <svg class="icon icon-menu" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          <svg class="icon icon-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
    </div>

    <nav class="mobile-menu" id="mobile-menu" aria-label="Main menu" hidden>
      <div class="wrap">
        <a href="/#who">Who it's for</a>
        <a href="/#how">How it works</a>
        <a href="/#vs">Why PinSay</a>
        <a href="/#install">Install</a>
        <a href="/pricing/">Pricing</a>
        <a href="/faq/">FAQ</a>
        <a href="/about/">About</a>
        <a href="/docs/" aria-current="page">Docs</a>
        <a href="https://app.pinsay.dev">Log in</a>
        <a class="btn btn-secondary" href="/#install" data-ext-store>Add to Chrome</a>
      </div>
    </nav>
  </header>
  <div class="shell">
    <aside class="sidebar">
      <a href="index.html" class="brand"><span class="brand-tag">Docs</span></a>
      <button class="nav-btn" type="button" aria-expanded="false" aria-controls="docs-nav">Contents</button>
      <nav class="nav-links" id="docs-nav" aria-label="Documentation">
      ${navBlock(currentFile)}
      <div class="social-links social-links--menu" data-social-slot="menu" hidden></div>
      </nav>
    </aside>

    <main class="content" id="doc">
      <div class="wrap">
${mainInner}
      </div>

      <footer>
        <div class="wrap">&copy; 2026 PinSay, LLC &mdash; click-to-comment feedback for teams building with AI. <a href="/terms.html#company">Company details</a><div class="social-links social-links--footer" data-social-slot="footer" hidden></div></div>
      </footer>
    </main>
  </div>
  <script src="assets/docs.js" defer></script>
  <script src="../assets/site-header.js" defer></script>
  <script src="../assets/social-links.js?v=2" data-autoload defer></script>
${pageScripts}</body>
</html>
`;
}

const files = readdirSync(here).filter((f) => f.endsWith('.html'));
const changed = [];
const skipped = [];

for (const file of files) {
  const path = join(here, file);
  const html = readFileSync(path, 'utf8');

  const headEnd = html.indexOf('</head>');
  const mainOpen = html.indexOf('<main class="content"');
  const mainClose = html.lastIndexOf('</main>');
  if (headEnd === -1 || mainOpen === -1 || mainClose === -1) {
    // Never write a half-understood file: report it and move on.
    skipped.push(`${file}: could not locate <head>/<main> anchors`);
    continue;
  }

  let inner = html.slice(html.indexOf('>', mainOpen) + 1, mainClose);

  // A page may carry its own <script> after </main> — the index renders itself from pages.json that
  // way. An earlier revision of this generator kept only what was inside <main> and silently
  // deleted that script, which is exactly the kind of loss a "rewrites every page" tool must not
  // risk. Anything of the page's own is carried across verbatim.
  const pageScripts = (html.slice(mainClose).match(/<script\b[\s\S]*?<\/script>/g) || [])
    .filter((s) => !s.includes('assets/docs.js') && !s.includes('assets/social-links.js') && !s.includes('assets/site-header.js'))
    .map((s) => `  ${s.trim()}\n`)
    .join('');

  // Drop the old footer first (it sits after the .wrap's closing </div>, at the very end of
  // `inner`) — otherwise the "strip trailing </div>" step below never matches (the string ends in
  // </footer>, not </div>), and the wrap's real closing tag is left behind to be wrapped again next
  // run, growing by one stray </div> on every regeneration. Then unwrap the existing .wrap and
  // remove the eyebrow badge above <h1> — the sidebar now says which section you are in.
  inner = inner.replace(/<footer>[\s\S]*?<\/footer>/g, '');
  // The template below re-adds exactly one newline after `<div class="wrap">` before splicing
  // `mainInner` back in; collapse whatever leading blank line(s) survive the tag strip down to a
  // single leading newline so that round-tripping doesn't grow the gap by one blank line per run.
  inner = inner
    .replace(/^\s*<div class="wrap">/, '')
    .replace(/^\n+/, '\n')
    .replace(/(\s*<\/div>)+\s*$/, '');
  inner = inner.replace(/^\s*<(div|span) class="badge">[\s\S]*?<\/\1>\s*\n/m, '');
  inner = inner.trimEnd();

  // `no-js` is removed by docs.js on load. Without it the stylesheet's scriptless fallback (nav
  // stacked and visible instead of behind a button that cannot open) would never apply.
  let head = html
    .slice(0, headEnd + '</head>'.length)
    .replace(/<html(?![^>]*\bclass=)([^>]*)>/, '<html$1 class="no-js">');
  // The shared site header (../assets/site-header.css + site-header.js, 2026-11-07): added once, kept after.
  if (!head.includes('assets/site-header.css')) {
    head = head.replace('</head>', '  <link rel="stylesheet" href="../assets/site-header.css" />\n</head>');
  }
  const next = `${head}\n${shell(file, inner, pageScripts)}`;

  if (next !== html) {
    changed.push(file);
    if (!checkOnly) writeFileSync(path, next, 'utf8');
  }
}

for (const s of skipped) console.error(`SKIPPED ${s}`);
console.log(
  checkOnly
    ? `${changed.length} page(s) would change: ${changed.join(', ') || 'none'}`
    : `rewrote ${changed.length} page(s): ${changed.join(', ') || 'none'}`,
);
if (skipped.length) process.exit(2);
process.exit(checkOnly && changed.length ? 1 : 0);
