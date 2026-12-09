# PinSay docs

The pages served at https://pinsay.dev/docs/. This repository is their home: edits, issues and history happen here, and each pinsay.dev release serves main.

## What is here

- `*.html`: one file per docs page, as served at `https://pinsay.dev/docs/<page>`.
- `assets/`: the docs styles and scripts.
- `pages.json`, `mcp-clients.json`: the page list and the MCP client table the pages are built from; `build-shell.mjs` regenerates the nav blocks from `pages.json`.

**Preview:** pages load the site header from `../assets/` on pinsay.dev, so a local file view has no header styles.

## Licence

The text and code here are under the [MIT licence](LICENSE). The PinSay name and logo are not covered by it.
