# AGENTS.md: PinSay docs

Static HTML pages served at https://pinsay.dev/docs/ (and docs.pinsay.dev). No build step.

## Rules
- `pages.json` is the page list: every page is listed, every listed file exists. Nav blocks in each page are
  regenerated with `node build-shell.mjs` after editing `pages.json`.
- Shared header, fonts and scripts come from the site (`../assets/…`): never copy them here.
- `mcp.html`'s client block (between `<!-- mcp-clients:start -->` and `<!-- mcp-clients:end -->`) is generated
  from `mcp-clients.json` by the site's tooling: edit `mcp-clients.json`, not the block.
- `extension-changelog.html`: one `<h2 id="v<version>">` entry per extension release, newest first.
- Public text only: no internal hostnames, private repositories, keys or people's names. Examples use
  `example.com` and the sample user "Malik M.".
- `main` is what pinsay.dev serves at its next release: docs for a feature that is not released yet stay on a branch.
