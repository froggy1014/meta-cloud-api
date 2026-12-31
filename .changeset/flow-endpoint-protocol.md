---
'meta-cloud-api': patch
---

Answer Flow endpoint requests the way Meta specifies.

- A request that cannot be decrypted gets `421` instead of `500`, so WhatsApp fetches your new public key and tries again after you change keys.
- A request with a wrong or missing signature gets `432` instead of `401`. Webhooks still answer `401`.
- Meta's error notifications reach your `FlowTypeEnum.Error` handler even without `error_key` and `screen`, and the SDK always sends the acknowledgement Meta requires, encrypted.
- A signed request that is not a Flow payload gets `400` instead of `500`.
- `INIT` and `BACK` requests without `data` reach your handler.

Two types now match what Meta sends and expects: `screen` is optional in `FlowErrorNotificationRequest`, and `FlowErrorNotificationResponse` is `{ data: { acknowledged } }`.
