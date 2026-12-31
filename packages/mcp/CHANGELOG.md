# meta-cloud-api-mcp

## 3.0.0

### Major Changes

- 3a78f90: Node.js 22 or later is required. The hosted server is unchanged.

### Patch Changes

- Updated dependencies [3a78f90]
  - meta-cloud-api@4.0.0

## 2.3.0

### Minor Changes

- 266c994: `get_code` with `all: true` also writes a template as the input of Meta's own WhatsApp MCP server, where you sign in with Meta instead of copying a token.

### Patch Changes

- 0ebc3d4: Generated webhook code uses `fetchWebhookHandler` instead of the deprecated `nextjsAppWebhookHandler`.
- Updated dependencies [0ebc3d4]
  - meta-cloud-api@3.18.0

## 2.2.0

### Minor Changes

- 0ecbba5: Flows with live choices: mark a question `live` in `design_flow` and its choices come from your own server, such as the times that are free on the date picked one screen earlier. `get_code` writes the endpoint, which also checks the answer again before the Flow closes, and `submit_flow` takes its address as `endpoint`. `publish_flow` shows the address that gets the answers, and `send_message` takes a `token` for the endpoint.

### Patch Changes

- Updated dependencies [4afd746]
  - meta-cloud-api@3.17.2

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
