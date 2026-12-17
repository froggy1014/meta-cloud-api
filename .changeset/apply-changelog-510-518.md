---
'meta-cloud-api': minor
---

Apply Cloud API changelog entries #510 to #518: add voicemail to calling settings and the `account_settings_update` webhook (`VoicemailSettings`, including announcement presets), add `useCase` and `description` to `uploadMedia` options for voicemail announcements, add the `service_pricing_policy_info` WABA field and deprecate `service_pricing_policy`, and add the `SERVICE_PRICING_POLICY_UPDATE` and `CALLING_VOICEMAIL_AUTO_ENABLED` account update events. On `messaging_handovers` webhooks, add `sender.user_id` and make `sender.phone_number` optional, because Meta omits it when the number is unavailable; TypeScript code that reads it as a `string` needs a check.
