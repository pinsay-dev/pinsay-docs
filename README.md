# PinSay Docs

The source of the [PinSay documentation](https://pinsay.dev/docs/): installing PinSay, pinning comments, applying
them with any AI agent, the MCP server, integrations, and the rest of the guides on pinsay.dev/docs.

This repository is a **read-only mirror** of the docs folder in PinSay's main (private) repository, updated when
the docs change on pinsay.dev. Changes are not taken here: to report a mistake or ask for a page, write to
[pinsay.dev/support](https://pinsay.dev/support/).

## What is here

- `*.html`: one file per docs page, as served at `https://pinsay.dev/docs/<page>`.
- `assets/`: the docs styles and scripts.
- `pages.json`, `mcp-clients.json`: the page list and the MCP client table the pages are built from;
  `build-shell.mjs`, `build-mcp-guide.mjs`: the generators that keep the shared header and the MCP guide in step.

The pages also use the site's shared assets (`../assets/…`: header styles, logo, fonts), which are not in this
repository, so they render fully only on [pinsay.dev/docs](https://pinsay.dev/docs/).

## Licence

The text and code here are under the [MIT licence](LICENSE). The PinSay name and logo are not covered by it.
