# meta-cloud-api-mcp

## 2.1.0

### Minor Changes

- f441858: `open_draft` reads preview links of the hosted server at `https://meta-cloud-api.site/mcp`, so a draft made in Claude or ChatGPT can be submitted from your computer. The package also names its entry in the MCP Registry.

## 2.0.2

### Patch Changes

- 592db9a: `send_message` can send templates with an image, video or document header. Meta returns a new link to the sample file on every read, which looked like the template had changed during approval.

## 2.0.1

### Patch Changes

- 2e23e44: Placeholders left from a copied `.env.sample`, such as `<YOUR_CLOUD_API_VERSION>`, count as not filled in instead of stopping every tool that reaches the account.

## 2.0.0

### Major Changes

- 5220141: Rewritten for agents that design. `design_template` and `design_flow` check a draft against Meta's rules and return a preview link, `open_draft` reads back edits from the builder, and `get_code` writes the TypeScript. Submitting, publishing and sending ask the user first. The tools for media, business profiles, phone numbers, webhook subscriptions and deletion are gone; use the SDK or stay on `meta-cloud-api-mcp@1`.

### Patch Changes

- Updated dependencies [5220141]
  - meta-cloud-api@3.17.1
