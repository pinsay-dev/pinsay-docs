# AGENTS.md: PinSay docs

Static HTML pages served at https://pinsay.dev/docs/ (and docs.pinsay.dev). No build step.

## Rules
- `pages.json` is the page list: every page is listed, every listed file exists. Nav blocks in each page are
  regenerated with `node build-shell.mjs` after editing `pages.json`.
- Arabic copies live in `ar/` under the same file names. `node build-shell.mjs` adds the `العربية` link to each
  English page that has a copy and writes the en/ar/x-default `hreflang` alternates on both; never hand-edit them.
- Shared fonts, styles and scripts come from the site (`../assets/…`): never copy them here.
- The header and footer are the site's own, the same on every page of pinsay.dev: the site writes them to
  `scripts/site-shell.json` and `node build-shell.mjs` puts them into every page, English and Arabic. Never edit them
  in a page or in that file.
- Every page in `ar/` links `../assets/docs-rtl.css` and, last, `../../assets/ar-font.css` with the two font preloads
  (copy the lines from another Arabic page); English pages never load it. `node scripts/check.mjs` checks both.
- `mcp.html`'s client block (between `<!-- mcp-clients:start -->` and `<!-- mcp-clients:end -->`) is generated
  from `mcp-clients.json` by the site's tooling: edit `mcp-clients.json`, not the block.
- `extension-changelog.html`: one `<h2 id="v<version>">` entry per extension release, newest first.
- Public text only: no internal hostnames, private repositories, keys or people's names. Examples use
  `example.com` and the sample user "Malik M.".
- `main` is what pinsay.dev serves at its next release: docs for a feature that is not released yet stay on a branch.
