---
'meta-cloud-api': minor
---

Apply Cloud API changelog entries #510 to #518: add voicemail to calling settings and the `account_settings_update` webhook (`VoicemailSettings`, including announcement presets), add `useCase` and `description` to `uploadMedia` options for voicemail announcements, add the `service_pricing_policy_info` WABA field and deprecate `service_pricing_policy`, and add the `SERVICE_PRICING_POLICY_UPDATE` and `CALLING_VOICEMAIL_AUTO_ENABLED` account update events, and the `general_purpose_ai` pricing category on status webhooks. On `messaging_handovers` webhooks, add `sender.user_id` and make `sender.phone_number` optional, because Meta omits it when the number is unavailable. Make `audio.voice` optional on inbound audio messages, because voicemail payloads omit it. TypeScript code that reads either field as always present needs a check.
