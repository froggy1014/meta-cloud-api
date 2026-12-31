---
'meta-cloud-api-mcp': minor
---

Flows with live choices: mark a question `live` in `design_flow` and its choices come from your own server, such as the times that are free on the date picked one screen earlier. `get_code` writes the endpoint, which also checks the answer again before the Flow closes, and `submit_flow` takes its address as `endpoint`.
