# meta-cloud-api-mcp

## 2.0.0

### Major Changes

- 5220141: Rewritten for agents that design. `design_template` and `design_flow` check a draft against Meta's rules and return a preview link, `open_draft` reads back edits from the builder, and `get_code` writes the TypeScript. Submitting, publishing and sending ask the user first. The tools for media, business profiles, phone numbers, webhook subscriptions and deletion are gone; use the SDK or stay on `meta-cloud-api-mcp@1`.

### Patch Changes

- Updated dependencies [5220141]
  - meta-cloud-api@3.17.1
