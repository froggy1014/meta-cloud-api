---
'meta-cloud-api': patch
---

Answer Flow endpoint requests the way Meta specifies.

- A request that cannot be decrypted gets `421` instead of `500`, so WhatsApp fetches your new public key and tries again after you change keys.
- A request with a wrong or missing signature gets `432` instead of `401`. Webhooks still answer `401`.
- Meta's error notifications reach your `FlowTypeEnum.Error` handler even without `error_key` and `screen`, and the acknowledgement is encrypted.
- `INIT` and `BACK` requests without `data` reach your handler.
