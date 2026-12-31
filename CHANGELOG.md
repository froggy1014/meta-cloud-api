# meta-cloud-api

## 4.0.0

### Major Changes

- 3a78f90: Node.js 22 or later is required. Node.js 20 reached end of life in April 2026. Bun, Deno, Cloudflare Workers and Vercel Edge are unchanged.

  `expressWebhookHandler`, `fastifyWebhookHandler`, `honoWebhookHandler`, `nextjsAppWebhookHandler`, `nextjsPagesWebhookHandler` and their types are removed. Use `fetchWebhookHandler`, with `toNodeHandler` on servers that hand you `(req, res)`:

  ```ts
  const whatsapp = fetchWebhookHandler(config);
  app.all("/webhook", toNodeHandler(whatsapp.webhook));
  ```

  A signed webhook that is not JSON is answered with 400 instead of 500.

  Your config and `processor.on*` code stay as they are. Both functions are also in 3.18, so you can move over before you upgrade. [How to move over](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers).

## 3.18.0

### Minor Changes

- 0ebc3d4: Bring your own server. The new `toNodeHandler` turns `fetchWebhookHandler` into a `(req, res)` handler for Express, NestJS, Fastify, Koa, the Next.js Pages Router and plain `node:http`:

  ```ts
  const whatsapp = fetchWebhookHandler(config);
  app.all("/webhook", toNodeHandler(whatsapp.webhook));
  ```

  Mounted before the body parser, it reads the raw body itself, so signature checks need no extra setup.

  `expressWebhookHandler`, `fastifyWebhookHandler`, `honoWebhookHandler`, `nextjsAppWebhookHandler` and `nextjsPagesWebhookHandler` keep working and are now marked `@deprecated`. They may be removed in the next major version. [How to move over](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers).

## 3.17.2

### Patch Changes

- 4afd746: Answer Flow endpoint requests the way Meta specifies.

  - A request that cannot be decrypted gets `421` instead of `500`, so WhatsApp fetches your new public key and tries again after you change keys.
  - A request with a wrong or missing signature gets `432` instead of `401`. Webhooks still answer `401`.
  - Meta's error notifications reach your `FlowTypeEnum.Error` handler even without `error_key` and `screen`, and the SDK always sends the acknowledgement Meta requires, encrypted.
  - A signed request that is not a Flow payload gets `400` instead of `500`.
  - `INIT` and `BACK` requests without `data` reach your handler.

  Two types now match what Meta sends and expects: `screen` is optional in `FlowErrorNotificationRequest`, and `FlowErrorNotificationResponse` is `{ data: { acknowledged } }`.

## 3.17.1

### Patch Changes

- 5220141: Debug output no longer prints the first characters of the access token and the webhook verification token.

## 3.17.0

### Minor Changes

- 3a03cf7: Add `fetchWebhookHandler`, a webhook handler that takes a web `Request` and returns a `Response`. It connects the SDK to Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Elysia, Nitro and any other framework built on those types, with the same `GET`, `POST`, `webhook`, `flow`, `processor` and `destroy` as the other adapters.
- 3927176: Send interactive messages without the nested payload: `messages.buttons`, `messages.list`, `messages.ctaUrl` and `messages.flow`. The `interactive*` methods stay as they are.

  Template messages:

  - `language` accepts a plain code (`'en_US'`), and component, parameter and button types accept plain strings in either case.
  - Fix the types of image, video and document header parameters. They now match what Meta accepts: `{ type: 'image', image: { link } }`. The old flat shape was always rejected by Meta.
  - Fix the type of date and time parameters, and add location headers, named parameters, coupon codes and Flow button parameters.
  - `index` of a button accepts a number. `ButtonPositionEnum` is deprecated because its values start at 1 while Meta counts from 0, so `First` addressed the second button.

  Template management: `createTemplate` accepts plain language and category codes and checks authentication templates (body, footer and `otp_type` with the fields each type needs). Also `parameter_format`, `VOICE_CALL` buttons, GIF headers, and `after`/`before` cursors in `getTemplates`.

## 3.16.0

### Minor Changes

- 8ce49ae: Apply the remaining Cloud API changelog entries (#427 to #436): add `contactBook.checkEntry`, `templates.duplicateTemplate`, `messagingAccountId` on every method that sends messages through `/messages`, the incoming product message webhook type with `isProductMessage`, and the WhatsApp Manager max price visibility field on WABA accounts. `InteractiveMessage` gains a member whose `context` is optional, so strict TypeScript code reading `message.context.id` before narrowing needs `message.context?.id`.

  TypeScript-only migration notes:

  - Exhaustive handling of `InteractiveMessage` needs a branch for `interactive.type === 'product'`.
  - Custom classes or test doubles that implement `ContactBookClass` or `TemplateClass` need the new `checkEntry` and `duplicateTemplate` methods.

## 3.15.1

### Patch Changes

- 0cf7bbd: Apply Cloud API changelog entries #519 to #523: add Indonesian (`'id'`) to `CallAnnouncementLanguage` for voicemail preset greetings and call recording and transcription announcements. Entries #519, #521, and #522 need no SDK change.

## 3.15.0

### Minor Changes

- 53d2a3b: Apply Cloud API changelog entries #510 to #518: add voicemail to calling settings and the `account_settings_update` webhook (`VoicemailSettings`, including announcement presets), add `useCase` and `description` to `uploadMedia` options for voicemail announcements, add the `service_pricing_policy_info` WABA field and deprecate `service_pricing_policy`, and add the `SERVICE_PRICING_POLICY_UPDATE` and `CALLING_VOICEMAIL_AUTO_ENABLED` account update events, and the `general_purpose_ai` pricing category on status webhooks. On `messaging_handovers` webhooks, add `sender.user_id` and make `sender.phone_number` optional, because Meta omits it when the number is unavailable. Make `audio.voice` optional on inbound audio messages, because voicemail payloads omit it. TypeScript code that reads either field as always present needs a check.

## 3.14.0

### Minor Changes

- ba7cf6e: Apply Cloud API changelog entries #502, #507, #508, and #509: add `call_permission_mode` to calling settings (`CallPermissionMode`), add the `calling_quality_rating` phone number field and the `CALLING_QUALITY_UPDATE` account update event with `calling_quality_info`, add the `free_tier` pricing subtype on status webhooks, and map errors `138039` (calling opt-in not eligible) and `131066` (marketing message not delivered for template quality or price) to `WhatsAppCallingError` and `WhatsAppSendMessageError`.

## 3.13.0

### Minor Changes

- e42fadc: Apply Cloud API changelog entries #498-#499: send messages and place or query calls by business-scoped user ID (`recipient`, with `to` now optional) across `messages.*` and `calling.initiateCall` / `calling.getCallPermissions`, add BSUID fields to call webhook types, add the `CALLING_TIER_UPDATE` account update event with `calling_limit_info`, and map error `138037` (business-initiated calling limit reached) to `WhatsAppCallingError`.

## 3.12.1

### Patch Changes

- 585d676: Add Direct Send one-tap autofill and zero-tap OTP buttons (`OtpButtonObject.otp` is now a union of `OtpCopyCodeParams`, `OtpOneTapParams`, and `OtpZeroTapParams` with `supported_apps`, `autofill_text`, and `zero_tap_terms_accepted`), static WebP for image messages (`ImageMediaTypesEnum.Webp`), and an optional `messaging_account_id` on every Calling API call action (`initiateCall`, `preAcceptCall`, `acceptCall`, `rejectCall`, `terminateCall`).

## 3.12.0

### Minor Changes

- 5ae8acb: Add a `fetch` config option so every Graph API request goes through a caller-supplied `fetch`: route traffic through a proxy (for example `undici`'s `ProxyAgent`), add tracing, or intercept a single client in tests with `createMockCloudApi().fetch`. Defaults to the global `fetch`, resolved at call time.
- 9a77585: Add `onRequest` and `onResponse` config hooks. `onRequest` receives the method, URL, headers (`Authorization` redacted), body and attempt number before each request is sent; `onResponse` receives the same plus `statusCode`, `responseHeaders` and `durationMs` after each response, including error statuses and retried attempts. Hooks are awaited and errors they throw are ignored.
- c6a25bf: Add text formatting helpers for outgoing message bodies: `bold`, `italic`, `strikethrough`, `inlineCode`, `monospace`, `quote`, `bulletList` and `numberedList` write WhatsApp's markup, keep surrounding whitespace outside the markers and apply inline markers per line. Exported from `meta-cloud-api` and `meta-cloud-api/utils`.

## 3.11.2

### Patch Changes

- eb8d8de: Add Direct Send authentication OTP copy code buttons (`OtpButtonObject` on interactive `action.buttons`, plus `client.messages.interactiveOtp` which defaults `category` to `'authentication'`), and type `bid_country_multiplier_overrides` on `TemplateOptimizationSpec` for per-country max price multipliers (up to 240 entries).
- eb8d8de: Type the `service_pricing_policy` WABA field (`WabaServicePricingPolicy`: `'PAID_EXEMPT' | 'REGULAR' | 'UNKNOWN'`) on `WabaAccount` and accept it in `getWabaAccount` field lists, to check government and non-profit service pricing coverage.

## 3.11.1

### Patch Changes

- 62f19ae: Type the `marketing_lite_dynamic` pricing category on status webhooks for Marketing Messages API max price traffic (from November 1, 2026), and add the optional Pix App-Switch `flow_type` (`'APPSWITCH' | 'COPYPASTE'`) to `pix_dynamic_code` in payment request CTA template messages.

## 3.11.0

### Minor Changes

- 7de2492: Add `resolveMessageStatus`, `compareMessageStatus` and `isMessageStatusAdvance` so status webhook handlers never move a stored message status backwards. Meta does not guarantee webhook order, and a `delivered` that arrives after `read` used to turn blue ticks grey again.

### Patch Changes

- a730360: Fix `messages.showTypingIndicator`: send `status: 'read'` with `typing_indicator` instead of `status: 'typing'`, which the Cloud API rejects (enum `["read", null]`). Showing the indicator also marks the message read. `StatusObject['status']` is now `'read'` only, and the mock Cloud API no longer accepts `'typing'`.

## 3.10.3

### Patch Changes

- b7b7ccd: Type the `pricing.subtype` field (`'paid_exempt'`) on status webhooks, which marks service messages that are free under the pricing policy for eligible governments and non-profits (Cloud API changelog #475).

## 3.10.2

### Patch Changes

- ac7c14b: Apply Cloud API changelog entries #472-#474: recognize thread ownership error `131070` as a `WhatsAppSendMessageError` and document the Conversation Routing Terms of Service prerequisite, Direct Send utility eligibility (100,000 or unlimited messaging limit), and the WhatsApp Manager max price open beta experience.

## 3.10.1

### Patch Changes

- 2cde6c2: Apply Cloud API changelog entry #471: mark the Payment request CTA templates (Brazil) one-click payment entry as a duplicate of #470. `offsite_card_pay`, `currency`, and `total_amount` are already typed and documented; no SDK surface change.

## 3.10.0

### Minor Changes

- 1a2c9d0: Apply Cloud API changelog entries #469-#470: type payment request CTA templates for Brazil, including one-click payment (`offsite_card_pay`) with the conditional `currency` and `total_amount` fields (`PaymentRequestButton`, `PaymentRequestObject`, `PaymentRequestActionParametersObject`, `SubTypeEnum.PaymentRequest`); let template button components carry non-text parameters; recognize error `131065` (max price unavailable in the recipient's country) as a send-message error and `138038` (call action from a responder other than the Conversation Routing Call primary) as a calling error; document the Call entry point rename.

## 3.9.1

### Patch Changes

- e8b2d60: Document Cloud API changelog entries #466–#467: the restructured October 1, 2026 pricing page and rate cards (16 currencies, archived deprecated page), and the clarified max price access scope for Solution Partners (only client-owned accounts shared with or managed by the partner). Existing SDK endpoints, message payloads, and webhook types remain unchanged.
- 13771f9: Apply Cloud API changelog entry #468: document the `account_update` webhook `phone_number` field (business display phone number, sent only for events about a single business phone number such as `ACCOUNT_VIOLATION` and calling-related `ACCOUNT_RESTRICTION`), and add the documented `RestrictionType` values for calling and utility-template restrictions plus the correct `RESTRICTED_ADD_PHONE_NUMBER_ACTION` spelling (the old spelling stays as deprecated).

## 3.9.0

### Minor Changes

- c7898f9: Run on Bun, Deno, Cloudflare Workers and Vercel Edge as well as Node.js. The bundle no longer has static `node:*` imports: webhook signatures and Flow encryption use Web Crypto, logging no longer needs `node:util`, and the unused `https.Agent` is gone.

  New async helpers that work on every runtime: `verifyWebhookSignature`, `generateXHub256SigAsync`, `decryptFlowRequestAsync` and `encryptFlowResponseAsync`. The existing sync helpers keep working on Node.js 20.16+, Bun and Deno and now load `node:crypto` on demand. On runtimes without `node:crypto`, Flow private keys must be unencrypted PKCS#8.

  Fix the User-Agent and `version()` always reporting `unknown`: the version is now inlined at build time, and the User-Agent names the actual runtime.

  `profilePictureFile` and Flow JSON uploads accept any `Uint8Array` (a `Buffer` still works).

- 598619f: Add Hono and Fastify webhook adapters. `honoWebhookHandler(config)` takes a Hono `Context` and returns a web `Response`, so it runs on Node.js, Bun, Deno, Cloudflare Workers and Vercel Edge. `fastifyWebhookHandler(config)` takes `(request, reply)`; for `verifyWebhookSignature: true`, keep the raw body as `request.rawBody` (a content-type parser or `fastify-raw-body`), otherwise it falls back to `JSON.stringify(request.body)`. Both return `{ GET, POST, webhook, flow, processor, destroy }`, are cached per `phoneNumberId`, and need no new dependencies. NestJS works with `expressWebhookHandler` (or `fastifyWebhookHandler` on the Fastify platform).
- 95760c3: Add production helpers and rate limit telemetry. Server-paced retry delays are enabled by default; set `retry.respectServerDelay: false` to preserve backoff-only timing.

  - **Customer service window:** `getCustomerServiceWindow`, `canSendFreeformMessage` and `getFreeEntryPointWindow` (exported from the root and `meta-cloud-api/utils`). They return `{ isOpen, expiresAt, remainingMs }` for the 24-hour window that opens on the user's last inbound message, and for the free entry point window (72 hours by default, up to 7 days for click-to-WhatsApp ads). They accept webhook Unix-seconds strings, numbers, `Date` or ISO strings.
  - **Rate limit awareness:** the SDK parses `X-App-Usage`, `X-Business-Use-Case-Usage` and `Retry-After` on every response. Read them with `whatsapp.getLastRateLimitInfo()`, a new `onRateLimitInfo` config callback, `error.rateLimit` on API errors, or `parseRateLimitHeaders()`.
  - **Server-paced retries:** throttling retries now wait as long as Meta asks (`Retry-After` or `estimated_time_to_regain_access`) when that is longer than the backoff delay, capped by the new `retry.maxServerDelayMs` (default 30 s). The number of attempts is unchanged. Set `retry.respectServerDelay: false` to keep the backoff delay only.
  - **Media uploads:** `media.uploadMedia` also accepts `Blob`, `Uint8Array`, `ArrayBuffer` and web `ReadableStream` input with `{ type, filename, messagingProduct }` options, on every runtime. Streams are buffered into memory before the upload because Meta's endpoint needs a multipart body. `uploadMedia(file, messagingProduct)` still works.

- 0e3b6e6: Add `meta-cloud-api/testing` for testing bots without a Meta account:

  - Webhook payload factories typed with the SDK's webhook types: `createTextMessageWebhook`, `createImageMessageWebhook`, `createButtonReplyWebhook`, `createListReplyWebhook`, `createReactionWebhook`, `createLocationWebhook`, `createStatusWebhook`, `createMessageWebhook` and `createWebhookPayload(field, value)` for every other field, with `value` typed by `WebhookFieldValueMap`.
  - `createSignedWebhookRequest()` builds a `Request` with a valid `X-Hub-Signature-256`.
  - `createFlowRequest()`, `decryptFlowResponse()` and `generateFlowKeyPair()` encrypt Flow endpoint requests the way Meta does and read the encrypted reply.
  - `createMockCloudApi()` is an in-memory Graph API installed on `globalThis.fetch`: it records every request, answers messages, media and template calls with realistic responses, and takes per-route overrides and Meta-shaped errors that surface as the SDK's `WhatsAppError` subclasses.

  The subpath uses Web APIs only and imports the main bundle instead of copying it. `WebhookFieldType` and `WebhookFieldValue` are now exported as types, and `typesVersions` entries are arrays so subpath types resolve under `moduleResolution: node`.

- 20772d1: Add `processor.on(field, handler)` and `processor.off(field)` for every webhook field except `messages`. The type of `processed.value` follows from the field name, so `on('calls', (wa, { value }) => ...)` gets `CallsWebhookValue['value']`. The existing `onXxx` field methods now call `on()` and behave the same. `on('messages')` throws: use `onMessage`, `onStatus` or `onUserAction` for that field. New exported types: `WebhookFieldValueMap`, `NonMessageWebhookField`, `WebhookFieldHandler` and `ProcessedWebhookField`.

  Add opt-in webhook deduplication with the `dedupe` config option. Meta retries deliveries, so the same message or status can arrive twice; with `dedupe` on, handlers are skipped for deliveries already seen and the response is still 200. Messages are keyed by message id, statuses by message id and status, and `calls`, `smb_message_echoes` and `message_echoes` by their ids; other fields are not deduped. `dedupe: true` uses the new `MemoryDedupeStore` (bounded, single instance only). Pass `{ store, ttlSeconds }` with your own `DedupeStore`, whose `setIfAbsent(key, ttlSeconds)` maps 1:1 to Redis `SET NX EX`. Store errors are logged and the webhook is processed anyway.

  `processWebhookMessages` accepts a `fieldHandlers` map and a `dedupe` option; its existing named handler options keep working.

### Patch Changes

- 4cd9ee2: Fix `media.downloadMedia()`: it parsed the media URL's response as JSON, so downloading real media (JPEG, PDF, …) failed. It now returns the bytes as a `Blob` with the response's content type; Meta error responses still throw `WhatsAppError`s.

  Fix a type error in the published declarations under `skipLibCheck: false` (`Logger` did not match `LoggerInterface`; it now has a `debug()` method). `businessProfile.uploadMedia()` accepts any `Uint8Array` (a `Buffer` still works).

- 9ec278f: Fix a type regression from 3.8.0: the handlers returned by `nextjsAppWebhookHandler` accept a plain `Request` again (a `NextRequest` still works). Apps that forward a `Request` to `handler.POST(...)`, including those generated by `create-whatsapp-app`, failed to typecheck.
- 3e88525: Preserve synchronous crypto helpers and encrypted PKCS8/PKCS1 Flow handling on the supported Node.js 20.12 floor through Node-specific package entries, while keeping the universal edge bundle free of Node imports.

## 3.8.0

### Minor Changes

- 8d15ad0: Apply Cloud API changelog entries #461-#462 (landing page view webhook, service message exemptions)

  - **Landing page view webhook (#461)**: Added `WebhookProcessor.onUserAction(handler)` / `offUserAction()` for the `user_actions` array Meta delivers on the `messages` webhook field for Marketing Messages API traffic. New types `UserActionsWebhookValue` (added to the `WebhookValue` union), `UserAction`, `UserActionType` (open enum: `marketing_messages_link_click`, `landing_page_view`), `MarketingMessagesLinkClickData`, `ProcessedUserAction`, and `UserActionHandler`. `processWebhookMessages` previously ignored these payloads; it now dispatches every action (including unknown `action_type` values) to the registered handler. Documented click/landing-page-view correlation rules in `docs/marketing-messages.md`.
  - **Service message exemptions (#462)**: `docs/messages.md` and the `StatusWebhook['pricing']['type']` JSDoc note that from October 1, 2026 reaction messages are never charged and do not count toward the 1,000 free monthly service messages, and that eligible governments and non-profits keep service messages free beyond the tier through December 31, 2027. Billing policy only; no endpoint, payload, or webhook type change.

- 13141ca: Webhook security and typing fixes.

  - New `verifyWebhookSignature` config option. When `true`, webhook POSTs without a valid `X-Hub-Signature-256` are rejected with 401 before any handler runs. The HMAC is keyed with `appSecret`. It is off by default, so existing apps are unaffected. Turn it on in production. Express apps must keep the raw body, see the README.
  - The Flow endpoint now verifies signatures with `appSecret`, which is the key Meta signs with. It previously used `webhookVerificationToken`, so real Meta Flow requests failed verification. The token is still used as a fallback when no `appSecret` is set.
  - The signature check no longer throws on malformed or wrong-length headers.
  - New export `isValidWebhookSignature(rawBody, header, appSecret)`.
  - `nextjsAppWebhookHandler` returned `any` because of its internal cache. `processor.onText((wa, processed) => …)` now infers its parameter types again. The new `NextJsAppWebhookHandlers` type is exported.

### Patch Changes

- c6680b1: Apply Cloud API changelog entry #460 (Meta Business Agent usage analytics)

  - **Meta Business Agent analytics (#460)**: `docs/messages.md` documents that Meta Business Agent message usage (billable messages, billed tokens, cost) comes from Meta's Business Agent Usage Insights API on the Meta Business Agent Platform host, while service messages stay on `pricing_analytics`. The 7-day free entry point window in the same entry was already documented for #459. No endpoint, payload, or webhook type change.

- 954e522: Document Cloud API changelog entries #463–#465: preparing existing integrations before assigning another partner or enabling Meta Business Agent, and automatic max-price eligibility for shared clients after the partner beta agreement is accepted. Existing SDK endpoints, message payloads, and webhook types remain unchanged; service-message exemptions repeat the policy already documented for #462.
- aaaca41: Add a default export for the `WhatsApp` class. `import WhatsApp from 'meta-cloud-api'`, the form used in the README Quick Start and the docs, previously threw `does not provide an export named 'default'` in plain Node ESM. The named export `{ WhatsApp }` is unchanged.

## 3.7.1

### Patch Changes

- 89f7024: Apply Cloud API changelog entry #459 (free entry point window up to 7 days)

  - **Free entry point windows (#459)**: `docs/messages.md` documents that an FEP window opened from an ad that clicks to WhatsApp may now stay open for up to 7 days instead of 72 hours, shared across Messaging accounts on the phone number. `StatusWebhook['pricing']['type']` JSDoc updated. No endpoint, payload, or webhook type change.

## 3.7.0

### Minor Changes

- aec391b: Apply Cloud API changelog entries #454-#458 (Conversation Routing thread control, business username webhook, template routing guidance)

  - **Thread control (#455, #458)**: new `client.threadControl` with `pass`, `release`, and `take` for `POST /{PHONE_NUMBER_ID}/thread_control`. Responses type `request_id` for support. `messaging_handovers` webhook types now carry `type` (`control_passed`/`control_taken`), `control_taken`, `previous_owner_role`/`new_owner_role`, and `conversation_context`; incoming message handlers expose `processed.conversationContext`. See `docs/conversation-routing.md`.
  - **Business username updates (#457)**: new `business_username_updates` webhook field with `processor.onBusinessUsernameUpdates`, including the `context: 'revoked'` value for Meta revocations.
  - **Template routing (#456)**: `docs/marketing-messages.md` documents routing sends by latest template category; error `131063` is recognized as a send-message error.
  - **Onboarding and SIP (#454)**: documented the new account model Phase 1 rollout dates and SIP mTLS client certificate guidance.

## 3.6.2

### Patch Changes

- aaf9d7c: Apply Cloud API changelog entry #450 (Calling integration guidance recommends the new account model for sharing one phone number across providers)

  - **Sharing one phone number across providers (#450)**: `docs/calling.md` documents Meta's September 16, 2026 guidance update — when a business uses one Solution Partner for messaging and another for calling on the same number, Meta now recommends the new WhatsApp account model (Multi-Solution Conversations) instead of pointing two apps at one WABA. Each partner gets its own shared account, templates, and billing; the calling app subscribes to the `calls` webhook field (`processor.onCalls`) and to `account_update` (`processor.onAccountUpdate`) for the shared-account lifecycle events that `AccountUpdateEvent` already types. Onboarding happens in Embedded Signup and `client.calling.*` is unchanged.

  Documentation only; no endpoint, payload, or webhook type changes.

## 3.6.1

### Patch Changes

- b7314dc: Apply Cloud API changelog entries #447-#449 (service message free tier, max price Open Beta, category review clarification)

  - **Service message free tier (#447)**: `docs/messages.md` records the free tier behind the October 1, 2026 status webhook pricing values — one shared allowance of 1,000 delivered service messages per business phone number per month, drawn on by both 1:1 and group deliveries, with no roll-over. Inside the tier a delivery reports `free_customer_service` / `free_group_customer_service`; past it the same traffic reports `regular`. `StatusWebhook['pricing']` already carries every value (added in #444), and Meta's `pricing_analytics` values are unchanged.
  - **Max price Open Beta (#448)**: `docs/marketing-messages.md` records the rollout phases — Open Beta on October 1, 2026 removes the 500 end-business per-partner cap of the Limited Beta, max price stays optional through 2026, and it becomes generally available (and required in eligible geographies) in Q2 2027. `optimization_spec` and `bid_spec.per_message_bid_multiplier` are unchanged.
  - **Category review clarification (#449)**: `docs/templates.md` documents that a template whose category was confirmed by a review remains subject to automatic category updates, and points at the `template_correct_category_detection` and `template_category_update` webhook handlers the SDK already exposes.

  Documentation only; no endpoint, payload, or webhook type changes.

## 3.6.0

### Minor Changes

- 1f581a1: Apply Cloud API changelog entries #444-#446 (October 1, 2026 pricing webhook values, calling rate cards, coexistence onboarding)

  - **Status webhook pricing (#444)**: `StatusWebhook['pricing'].type` adds `free_group_customer_service`, and `.category` adds `group_marketing`, `group_service`, `group_utility`, and the hyphenated `authentication-international` that Meta documents for the pricing category (the underscored `authentication_international` is kept for payloads that still send it). Inline docs record the October 1, 2026 meaning shifts — `free_customer_service` becomes a 1:1 service delivery inside the free tier, `free_group_customer_service` the group equivalent, and `regular` absorbs utility messages inside customer service windows plus service messages past the free tier — and Meta's deprecation of `pricing.billable` in favor of `type` + `category`.
  - **Docs**: `docs/messages.md` gains a status webhook pricing section for the October 1, 2026 change; `docs/calling.md` records the Calling API rate cards effective October 1, 2026 (#445), where 9 markets become standalone entries at the rate of the region they leave; `docs/registration.md` documents coexistence onboarding on the new account model (#446) — the converted Messaging account keeps its ID in `waba_id`, and partners must subscribe to `account_update` for lifecycle events on both shared accounts.

  Entries #445 and #446 are billing data and onboarding integration changes; `AccountUpdateEvent` already covers the coexistence lifecycle events, so neither needs an endpoint, payload, or webhook type change.

## 3.5.0

### Minor Changes

- d5c618c: Apply Cloud API changelog entry #443 (per-message max price multiplier)

  - **Marketing Messages send-time max price**: `sendTemplateMessage` accepts `bid_spec: { per_message_bid_multiplier }`, a positive float that scales the template's `bid_amount` for a single send without editing the template (`1.5` raises the effective max price 50%, `0.5` halves it, default `1`). Adds the `MarketingMessageBidSpec` type. Meta keeps the `bid_spec` object name on the send call even though template create/update moved to `optimization_spec`, and flags the message-level multiplier as subject to change during the beta.
  - **Docs**: `docs/marketing-messages.md` records Meta's September 11, 2026 recommendation — set the template's `bid_amount` to the highest acceptable price and scale individual messages down with the multiplier.

  Entry #442 (WhatsApp Manager max price experience) is a WhatsApp Manager UI guide with no API surface; no SDK change.

## 3.4.0

### Minor Changes

- d188fc4: Apply August 2026 Cloud API changelog entries (#424–#426, #430, #433)

  - **Contact Book API** (new `contactBook` module): `deleteEntry({ bsuid })` removes a user's phone-number/BSUID pairing from the Meta-hosted contact book via `DELETE /{PHONE_NUMBER_ID}/contact_book`. Adds the `DeleteContactBookEntryParams` and `DeleteContactBookEntryResponse` types.
  - **BSUID identity system messages**: `SystemMessage.system` gains `user_id` and `parent_user_id`, and its `type` now covers `user_changed_number`, `user_identity_changed`, and `user_changed_user_id`. `SystemChangeTypesEnum` / `SystemChangeTypes` gain `UserChangedNumber`, `UserIdentityChanged`, and `UserChangedUserId`; the old `customer_changed_number` / `customer_identity_changed` members are deprecated but still exported. There is no subscribable `user_id_update` webhook field — BSUID changes arrive as these system messages on the `messages` field.
  - **user_preferences webhook**: `UserPreferenceEntry` gains `parent_user_id` and accepts `'resume'` alongside `'stop'`; `UserPreferencesContact` gains `parent_user_id`. Preferences are always scoped to the individual BSUID and are never applied at the parent BSUID level.
  - **Marketing Messages BSUID sends**: `sendTemplateMessage` accepts `recipient` (user BSUID or parent BSUID) in place of `to`. Exactly one of the two is required; passing both or neither throws a `WhatsAppValidationError`.
  - **Template max price**: `TemplateRequestBody` gains `bid_spec` (`{ bid_amount }`, the max price per 1,000 deliveries in the WABA currency's smallest unit) plus the new `TemplateBidSpec` type. Adds error codes `131061` (bid_spec template sent through the Cloud API) and `131062` (bid_spec template sent to a BSUID recipient) to `WHATSAPP_ERROR_CODES` and `SEND_MESSAGE_ERROR_CODES`.

  Type-level breaking change: `UserPreferenceEntry.wa_id` and `UserPreferenceEntry.user_id` are now optional, since BSUID-only payloads may omit either. Readers of those fields need a null check.

## 3.3.0

### Minor Changes

- bb1cc0e: Apply July 2026 Cloud API changelog entries (#421, #422)

  - **Direct Send** (`messages`): new optional `category` (`'utility' | 'authentication' | 'service'`) and `directSendConfig` (`direct_send_config.template_name`) parameters on every send method, letting you send business-initiated messages without a pre-approved template. Adds `MessageCategoryEnum` / `MessageCategory` and the `DirectSendCategory`, `DirectSendConfig`, and `DirectSendOptions` types.
  - **Call on WhatsApp button**: new `messages.interactiveVoiceCall` method and `voice_call` interactive type (`display_text`, `ttl_minutes`), plus `InteractiveTypesEnum.VoiceCall` / `InteractiveTypes.VoiceCall`. The method defaults `category` to `'utility'`, as required by Direct Send.
  - **Status webhooks**: new optional `template_id` field on `StatusWebhook`, identifying the template used for a Direct Send message.

## 3.2.0

### Minor Changes

- 2c6cc55: Apply June 2026 Cloud API changelog entries (#411–#418)

  - **Username API** (`phoneNumbers`): new `getUsername`, `updateUsername`, `deleteUsername`, and `getUsernameSuggestions` methods with `transfer_action` (`'none' | 'force_transfer'`) support, plus the new `147005` error code (username transfer required) in `WHATSAPP_ERROR_CODES`.
  - **Calling API**: per-call `recording` and `transcription` configuration on `initiateCall` and `acceptCall`, and new `call_recording_available` / `call_transcription_available` webhook events with `call_recording` / `call_transcript` payload types.
  - **SIP call webhooks**: new `call_created` call event type; business-scoped user ID fields (`from_user_id`, `from_parent_user_id`) on call entries.
  - **Coexistence webhooks**: new `edit` and `revoke` message webhook types (`EditMessage`, `RevokeMessage`) with business-scoped user ID fields, and matching `MessageTypesEnum.Edit` / `MessageTypesEnum.Revoke` members.

## 3.1.1

### Patch Changes

- 1ba0fea: Add missing `PhoneNumber` to `SubTypeEnum`

  `SubTypeEnum` was missing `PHONE_NUMBER` even though `PhoneNumberButton` type and the template factory already use this value. This caused a type mismatch when constructing `ButtonComponentObject.sub_type` for template messages with phone number buttons.

- 27401c8: Fix request/response types to match OpenAPI v23 spec

  - EncryptedMessageRequest: use `encrypted_contents` instead of `to`/`jwe`
  - MessageHistory events: use `status_filter` query param instead of `delivery_status`
  - WABA assigned_users: add required `business` param, make `tasks` required
  - SharePreVerifiedPhoneNumber: rename `preverified_phone_number_id` to `preverified_id`
  - SetSolutionMigrationIntent: rename `intent` to `migration_intent`, add required fields
  - UpdatePhoneNumberStatus: rename `status` to `connection_status`

## 3.1.0

### Minor Changes

- 6c7aacf: Expand groups and WABA API with v23 endpoints (user management, assigned users, message templates, phone numbers)
- 28d3742: Add business, solutions, and message history API modules with WhatsApp class registration
- 4781f3c: Add phone number v23 endpoints (health status, name certificate, compliance info) and message status update API

### Patch Changes

- cc1869d: Extract shared config defaults, normalize API version format, and support absolute media URLs in request routing

## 3.0.0

### Major Changes

- Correct message status update methods to return `StatusResponse` (`{ success: boolean }`) and tighten read/typing status request typing.

### Minor Changes

- Add message type coverage for group recipients, interactive catalog messages, call permission requests, list action buttons, header `sub_text`, and message status responses.
- Add Marketing Messages `product_policy` support and expand Phone Number list/query/response types for the latest official fields.

### Patch Changes

- Send Flow create, metadata update, and migration requests as multipart form data according to the official Meta OpenAPI schema.
- Vendor Meta's official WhatsApp Business Platform OpenAPI v23.0 snapshot under `docs/reference` and document it as the first reference for API updates.
- Add optional business-scoped user ID and username fields to shared and calling webhook contact types.

## 2.7.0

### Minor Changes

- fa5d09d: Add `as const` object and union type alternatives for all enums

  - Every enum in `enums.ts` now has a matching `as const` object and union type in `constants.ts`
  - Available via `meta-cloud-api/types` import path
  - Use whichever style you prefer: `CategoryEnum.Marketing` (enum) or `Category.Marketing` (as const)
  - Union types available for type narrowing: `CategoryType`, `LanguagesType`, `MessageTypesType`, etc.

## 2.6.0

### Minor Changes

- a408393: Add singleton caching to webhook framework handlers and handler removal methods

  - **Singleton caching**: `expressWebhookHandler`, `nextjsPagesWebhookHandler`, and `nextjsAppWebhookHandler` now cache instances per `phoneNumberId`. Repeated calls with the same config return the cached instance, preventing duplicate handler registration during Next.js HMR re-evaluation.
  - **`destroy()` method**: All framework handlers now expose a `destroy()` method to clear the cached instance and remove all registered handlers.
  - **Handler removal**: `WebhookProcessor` now provides `offMessage()`, `offMessagePreProcess()`, `offMessagePostProcess()`, `offStatus()`, `offRaw()`, `offFlow()`, and `removeAllHandlers()` methods for handler cleanup.

## 2.5.0

### Minor Changes

- 0cfa459: feat: add production middleware layer (retry, validation, tests)

  **Retry/Exponential Backoff**

  - New `retry` option in `WhatsAppConfig` for automatic retry on throttling errors
  - `WhatsAppThrottlingError` triggers retry with exponential backoff (1s → 2s → 4s)
  - Configurable `maxAttempts` (default: 3), `backoff`, and `initialDelayMs`

  **Input Validation**

  - New `WhatsAppValidationError` for client-side validation errors
  - `assertPhoneNumber()` validates E.164 format on all `messages.*` calls
  - `assertNonEmpty()` validates arrays in `blockUsers.block/unblock` and `groups.removeParticipants`

  **Tests**

  - Added unit tests for `blockUsers` module (was the only untested module)
  - Added tests for `validate.ts` utility functions
  - Added retry loop integration tests

  **README**

  - Updated webhook example with real API usage and correct export names

- 15f5137: - Add webhook handler context with original request headers, raw body, method, and URL.
  - Preserve raw webhook request bodies across Express and Next.js Page Router adapters.

## 2.4.0

### Minor Changes

- c16d4b5: feat: add onRaw handler with WebhookField filter support

  Add `onRaw(handler, fields?)` to `WebhookProcessor` for bypassing raw
  Meta webhook payloads to external URLs while preserving the original
  `WebhookPayload` interface.

  When `fields` is provided, only matching `entry.changes` entries are
  forwarded; if no changes match, the handler is skipped entirely.

  Add `WebhookField` as-const object and `WebhookFieldType` union type
  for type-safe field filtering, covering all 32 supported webhook fields.

  ```ts
  import { WebhookField } from "meta-cloud-api";

  processor.onRaw(
    async (whatsapp, payload) => {
      await fetch("https://your-service.com/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    },
    [WebhookField.AccountUpdate, WebhookField.Calls]
  );
  ```

## 2.3.0

### Minor Changes

- e3df37e: feat: add Calls webhook types

  Add TypeScript interfaces for the `calls` webhook field, based on the
  official Meta webhook sample payload. Includes `CallEntry` with all
  lifecycle event types (connect, call_status, media_update, terminate),
  `CallsValue` with metadata and contacts, and supporting enums.

- a84749c: feat: add Group API webhook types

  Add TypeScript interfaces for all four group lifecycle webhook fields:

  - `group_lifecycle_update` (group_create, group_delete)
  - `group_participants_update` (add, remove, join requests)
  - `group_settings_update` (subject, description, profile picture)
  - `group_status_update` (suspend, suspend_cleared)

  All types are based on official Meta webhook sample payloads.

- 4ad4c46: feat: add Marketing webhook types

  Add TypeScript interfaces for marketing-related webhook fields:

  - `automatic_events`: Meta ML-detected lead gen / purchase events from
    Click-to-WhatsApp ads (requires Embedded Signup opt-in)
  - `tracking_events`: Message delivery and click tracking events, with
    `events[]` array containing `event_name`, `timestamp`, and `tracking_data`

- 3fb48f0: feat: add Messaging handover webhook types

  Add TypeScript interfaces for messaging handover webhook fields:

  - `messaging_handovers`: WhatsApp handover protocol events with
    `control_passed`, `sender`, and `recipient` fields
  - `standby`: Delivered when the app is not the current thread owner
  - `user_preferences`: User opt-out events with `user_preferences[]`
    array containing category, value ("stop"), and contact profile info

- 875a862: feat: add Partner and Payment webhook types

  Add TypeScript interfaces for partner and payment webhook fields:

  - `partner_solutions`: Partner solution lifecycle events with
    `event`, `solution_id`, and `solution_status`
  - `payment_configuration_update`: Payment provider configuration
    changes with provider name, MID, status, and timestamps

- 81e46eb: feat: add handlers for 17 missing webhook fields

  Wire up handlers for all previously unsupported webhook fields in
  `WebhookProcessor` and `processWebhookMessages`:

  Groups: group_lifecycle_update, group_participants_update,
  group_settings_update, group_status_update

  Calls: calls

  Account: account_settings_update

  Business: business_status_update

  Marketing: automatic_events, tracking_events

  Messaging: message_echoes, messaging_handovers, standby, user_preferences

  Template: message_template_components_update,
  template_correct_category_detection

  Partner/Payment: partner_solutions, payment_configuration_update

  Each field has a corresponding on\*() registration method and
  type-safe handler/processed types.

- 50725c0: feat: expand existing webhook type definitions

  Update existing webhook type files based on official Meta API docs:

  - `account.ts`: Expand `account_update` with 10 new event types
    (ACCOUNT_OFFBOARDED, PARTNER_CLIENT_CERTIFICATION_STATUS_UPDATE,
    VOLUME_BASED_PRICING_TIER_UPDATE, etc.) and add
    `account_settings_update` with phone number calling configuration
  - `business.ts`: Add `business_status_update` webhook type
  - `messageEchoes.ts`: Add `message_echoes` types (distinct from
    `smb_message_echoes`)
  - `template.ts`: Add `message_template_components_update` and
    `template_correct_category_detection` webhook types

## 2.1.0

### Minor Changes

- Add comprehensive JSDoc with @see reference links to all 17 API modules, fix type safety issues (as any casts, showTypingIndicator status, MediaApi method call, config NaN), and add missing WABA account fields from official Graph API reference.

## 2.0.0

### Major Changes

- 8174951: # v2.0.0 - Complete Documentation Site & Production Examples

  This major release introduces a comprehensive documentation website, production-ready examples, and improved project structure with pnpm workspace.

  ## 🚨 Breaking Changes

  - **Workspace Migration**: Project now uses pnpm workspace for better monorepo management
  - **Examples Structure**: `express-example` renamed to `express-simple` for clarity

  ## ✨ New Features

  ### 📚 Complete Documentation Site (37 pages)

  - **Getting Started**: Installation, quick start, configuration guides
  - **API Reference**: Complete documentation for all 17 API modules
  - **Webhook Guides**: Express, Next.js, and custom webhook implementations
  - **Framework Guides**: Express, Next.js App/Pages Router integration
  - **Type Reference**: TypeScript types, enums, and interfaces
  - Built with Astro + Starlight theme
  - Full-text search with Pagefind
  - Mobile responsive design

  ### 🏗️ Production-Ready Express Example

  - Complete customer support bot with conversation flows
  - PostgreSQL database with Prisma ORM
  - Redis session management
  - BullMQ background job processing
  - Comprehensive error handling and logging
  - Full test suite (unit, integration, e2e)
  - Docker deployment ready
  - 57 files, 4,500+ lines of production code

  ### 🔄 CI/CD Workflows

  - Automated documentation deployment to Vercel
  - Example validation on pull requests
  - Type checking and build verification

  ### 📦 Improved Package Structure

  - pnpm workspace for efficient dependency management
  - Examples use `workspace:*` protocol for local SDK linking
  - Shared tooling configuration across packages

  ## 🎯 Documentation

  Visit the new documentation site at https://meta-cloud-api.site

  ## 📝 Examples

  - `express-simple`: Basic Express.js integration
  - `express-production`: Production-ready example with full features
  - `nextjs-app-router-example`: Next.js 15 App Router
  - `nextjs-page-router-example`: Next.js Pages Router

  ## 🙏 Credits

  Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>

## 1.7.3

### Patch Changes

- a926c52: Improve PKCS#1 private key handling with automatic format conversion
  - Add automatic conversion of PKCS#1 format keys to PKCS#8 format when decryption fails
  - Support legacy keys encrypted with DES-EDE3-CBC algorithm by converting to AES-256-CBC
  - Export additional encryption utilities: `decryptFlowRequest` and `encryptFlowResponse`
  - Enhance error logging with detailed format detection and conversion attempt tracking
  - Improve error messages with helpful instructions for manual key conversion

## 1.7.2

### Patch Changes

- c0ed913: Implement comprehensive webhook field support with type-safe handlers

  Add full support for Meta Cloud API webhook fields with granular field-level type definitions and handler registration. This update introduces a robust webhook processing system that allows developers to handle specific webhook fields (messages, account updates, flows, etc.) with complete type safety.

  **Features:**

  - Add WebhookProcessor class for field-specific handler registration and processing
  - Add comprehensive type definitions for all webhook fields:
    - Account updates (account_update, account_alerts)
    - App state sync (app_state_sync)
    - Business updates (business_capability_update, business_account_review_update, business_status_update)
    - Flows (flows)
    - Message history (history)
    - Messages (messages)
    - Message echoes (message_echoes)
    - Phone number updates (phone_number_name_update, phone_number_quality_update)
    - Security (security)
    - Status updates (statuses)
    - Template updates (message_template_status_update, template_category_update)
  - Add webhook field type guards and utilities for runtime validation
  - Add example implementations for account updates, flows, and message history handlers

  **Type System Improvements:**

  - Organize webhook types into modular files by field category
  - Add detailed TypeScript interfaces for all webhook notification structures
  - Add proper type exports and re-exports for better developer experience
  - Improve type safety with discriminated unions for different field types

  **Examples:**

  - Add Express example demonstrating field-specific webhook handler registration
  - Add handler implementations for common webhook scenarios
  - Show best practices for processing different webhook field types

  **Breaking Changes:**
  None - this is an additive change that maintains backward compatibility with existing webhook handlers.

## 1.6.1

### Patch Changes

- 219650b: Improve Flow encryption utilities with validation and better logging
  - Add validation for required environment variables (FLOW_API_PRIVATE_PEM, FLOW_API_PASSPHRASE) in decryptFlowRequest
  - Enhance all log messages with function context prefixes ([generateEncryption], [decryptFlowRequest], [encryptFlowResponse])
  - Remove sensitive information (PEM preview) from error logs for better security
  - Clean up and standardize logging messages throughout encryption utilities

## 1.6.0

### Minor Changes

- 0677594: ## Features

  ### Type-Safe Specialized Handlers

  Add 13 specialized handler methods for better type safety and developer experience:

  - `onText()`, `onImage()`, `onVideo()`, `onAudio()`, `onDocument()`, `onSticker()`
  - `onInteractive()`, `onButton()`, `onLocation()`, `onContacts()`
  - `onReaction()`, `onOrder()`, `onSystem()`

  These methods provide automatic type narrowing, eliminating the need for optional chaining.

  **Example:**

  ```typescript
  bot.processor.onText(async (whatsapp, processed) => {
    const { message } = processed;
    console.log(message.text.body); // ✅ No optional chaining needed!
  });
  ```

  ### Consistent Message ID Access

  Add `messageId` property to `ProcessedMessage` type for consistent message ID access across all message types:

  - Automatically extracts ID from the correct location based on message type
  - For most messages: uses `message.id`
  - For interactive/button replies (e.g., `nfm_reply`): uses `message.context.id`

  **Example:**

  ```typescript
  bot.processor.onMessagePreProcess(async (whatsapp, processed) => {
    // Works for all message types, including nfm_reply
    await whatsapp.messages.markAsRead({ messageId: processed.messageId });
  });
  ```

  ### Flow Response Support

  Add support for WhatsApp Flow responses (`nfm_reply` message type):

  - New `InteractiveNfmReplyMessage` type for Flow response messages
  - Proper type definitions for Flow webhook data

  ## Documentation

  - Update README with comprehensive examples of specialized handlers
  - Add examples showing messageId usage across different message types
  - Document TypeScript discriminated union approach for type narrowing

  console.log("🚀 ~ ## Features

  ### Type-Safe Specialized Handlers

  Add 13 specialized handler methods for better type safety and developer experience:

  - `onText()`, `onImage()`, `onVideo()`, `onAudio()`, `onDocument()`, `onSticker()`
  - `onInteractive()`, `onButton()`, `onLocation()`, `onContacts()`
  - `onReaction()`, `onOrder()`, `onSystem()`

  These methods provide automatic type narrowing, eliminating the need for optional chaining.

  **Example:**

  ```typescript
  bot.processor.onText(async (whatsapp, processed) => {
    const { message } = processed;
    console.log(message.text.body); // ✅ No optional chaining needed!
  });
  ```

  ### Consistent Message ID Access

  Add `messageId` property to `ProcessedMessage` type for consistent message ID access across all message types:

  - Automatically extracts ID from the correct location based on message type
  - For most messages: uses `message.id`
  - For interactive/button replies (e.g., `nfm_reply`): uses `message.context.id`

  **Example:**

  ```typescript
  bot.processor.onMessagePreProcess(async (whatsapp, processed) => {
    // Works for all message types, including nfm_reply
    await whatsapp.messages.markAsRead({ messageId: processed.messageId });
  });
  ```

  ### Flow Response Support

  Add support for WhatsApp Flow responses (`nfm_reply` message type):

  - New `InteractiveNfmReplyMessage` type for Flow response messages
  - Proper type definitions for Flow webhook data

  ## Documentation

  - Update README with comprehensive examples of specialized handlers
  - Add examples showing messageId usage across different message types
  - Document TypeScript discriminated union approach for type narrowing
    :", ## Features

  ### Type-Safe Specialized Handlers

  Add 13 specialized handler methods for better type safety and developer experience:

  - `onText()`, `onImage()`, `onVideo()`, `onAudio()`, `onDocument()`, `onSticker()`
  - `onInteractive()`, `onButton()`, `onLocation()`, `onContacts()`
  - `onReaction()`, `onOrder()`, `onSystem()`

  These methods provide automatic type narrowing, eliminating the need for optional chaining.

  **Example:**

  ```typescript
  bot.processor.onText(async (whatsapp, processed) => {
    const { message } = processed;
    console.log(message.text.body); // ✅ No optional chaining needed!
  });
  ```

  ### Consistent Message ID Access

  Add `messageId` property to `ProcessedMessage` type for consistent message ID access across all message types:

  - Automatically extracts ID from the correct location based on message type
  - For most messages: uses `message.id`
  - For interactive/button replies (e.g., `nfm_reply`): uses `message.context.id`

  **Example:**

  ```typescript
  bot.processor.onMessagePreProcess(async (whatsapp, processed) => {
    // Works for all message types, including nfm_reply
    await whatsapp.messages.markAsRead({ messageId: processed.messageId });
  });
  ```

  ### Flow Response Support

  Add support for WhatsApp Flow responses (`nfm_reply` message type):

  - New `InteractiveNfmReplyMessage` type for Flow response messages
  - Proper type definitions for Flow webhook data

  ## Documentation

  - Update README with comprehensive examples of specialized handlers
  - Add examples showing messageId usage across different message types
  - Document TypeScript discriminated union approach for type narrowing
    )

## 1.5.0

### Minor Changes

- 0bf91c0: ## Features

  ### Type-Safe Specialized Handlers

  Add 13 specialized handler methods for better type safety and developer experience:

  - `onText()`, `onImage()`, `onVideo()`, `onAudio()`, `onDocument()`, `onSticker()`
  - `onInteractive()`, `onButton()`, `onLocation()`, `onContacts()`
  - `onReaction()`, `onOrder()`, `onSystem()`

  These methods provide automatic type narrowing, eliminating the need for optional chaining.

  **Example:**

  ```typescript
  bot.processor.onText(async (whatsapp, processed) => {
    const { message } = processed;
    console.log(message.text.body); // ✅ No optional chaining needed!
  });
  ```

  ### Consistent Message ID Access

  Add `messageId` property to `ProcessedMessage` type for consistent message ID access across all message types:

  - Automatically extracts ID from the correct location based on message type
  - For most messages: uses `message.id`
  - For interactive/button replies (e.g., `nfm_reply`): uses `message.context.id`

  **Example:**

  ```typescript
  bot.processor.onMessagePreProcess(async (whatsapp, processed) => {
    // Works for all message types, including nfm_reply
    await whatsapp.messages.markAsRead({ messageId: processed.messageId });
  });
  ```

  ### Flow Response Support

  Add support for WhatsApp Flow responses (`nfm_reply` message type):

  - New `InteractiveNfmReplyMessage` type for Flow response messages
  - Proper type definitions for Flow webhook data

  ## Documentation

  - Update README with comprehensive examples of specialized handlers
  - Add examples showing messageId usage across different message types
  - Document TypeScript discriminated union approach for type narrowing

## 1.4.1

### Patch Changes

- 49d462f: Consolidate encryption utilities and clean up verbose logging

  - Merge generateEncryption into flowEncryptionUtils for better code organization
  - Remove duplicate encryption functions from webhookUtils
  - Remove verbose debug logging from webhook processing

- 49d462f: Add dedicated status handler with improved type system

  **New Feature:**

  - Add `onStatus(handler)` method to WebhookProcessor for handling status updates
  - Introduce new types: `ProcessedMessage`, `ProcessedStatus`, `StatusHandler`

  **Breaking Change:**

  - `MessageTypesEnum.Statuses` is now deprecated
  - Using `onMessage(MessageTypesEnum.Statuses, handler)` will throw an error
  - Migrate to `onStatus(handler)` for better type safety

  **Migration:**

  ```typescript
  // Before (deprecated)
  processor.onMessage(MessageTypesEnum.Statuses, (whatsapp, message) => {
    // handle status
  });

  // After (recommended)
  processor.onStatus((whatsapp, processed) => {
    // processed.status: StatusWebhook
    console.log(processed.status);
  });
  ```

## 1.4.0

### Minor Changes

- bc8b13d: Add Conversational Automation API support for WhatsApp Business Phone Numbers

  This release adds support for configuring conversational components on WhatsApp Business phone numbers:

  - **Welcome Messages**: Configure automatic welcome messages for first-time users
  - **Ice Breakers (Prompts)**: Set up to 4 tappable prompts (max 80 characters each) to help users start conversations
  - **Commands**: Define up to 30 slash commands (max 32 chars name, 256 chars description) for easy user interactions

  New API methods:

  - `phoneNumber.setConversationalAutomation()` - Configure conversational components (POST)
  - `phoneNumber.getConversationalAutomation()` - Retrieve current configuration (GET)

  New TypeScript types:

  - `ConversationalAutomationRequest` - Request payload for configuration
  - `ConversationalAutomationResponse` - Response with current settings
  - `ConversationalCommand` - Command configuration object
  - `ConversationalPrompt` - Ice breaker prompt string

  For more details, see: https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers/conversational-components

### Patch Changes

- 34c7fc6: Add getThroughput API for phone number throughput monitoring

  - Add `getThroughput()` method to PhoneNumberApi class
  - Returns current throughput level (STANDARD, HIGH, or NOT_APPLICABLE)
  - Add comprehensive unit tests for throughput API
  - Add example file demonstrating throughput monitoring and eligibility checking
  - Support for checking phone number messaging capacity (80 mps default, up to 1,000 mps)

- 8ccdaa4: Add block user API for managing blocked WhatsApp users

  - Add `blockUsers` API with block, unblock, and list methods
  - Support for blocking/unblocking users by phone number or WhatsApp ID
  - Pagination support for listing blocked users
  - Comprehensive unit tests and examples included

- 8144883: Enhanced type exports for improved type inference in onMessage webhook handler

  **Changes:**

  - Exported all specific message type interfaces (TextMessage, ImageMessage, VideoMessage, etc.) from the main package
  - Exported discriminated union types for webhook values (MessageWebhookValue, StatusWebhookValue, ErrorWebhookValue)
  - Exported complete webhook payload types (WebhookValue, StatusWebhook, WebhookPayload)

  **Benefits:**

  - Better TypeScript IntelliSense when working with `onMessage` callback parameters
  - Proper type narrowing based on message type discriminators
  - Users can now import and use specific message types for type annotations
  - Improved developer experience with autocomplete for all message properties

  **Example:**

  ```typescript
  import { TextMessage, ImageMessage, WhatsAppMessage } from "meta-cloud-api";

  client.onMessage((message: WhatsAppMessage) => {
    if (message.type === "text") {
      // TypeScript now knows this is a TextMessage
      console.log(message.text.body);
    } else if (message.type === "image") {
      // TypeScript now knows this is an ImageMessage
      console.log(message.image.id);
    }
  });
  ```

  **Migration:**
  No breaking changes - existing code continues to work. The new exports simply provide better type support for developers who want explicit type annotations.

- 82665d1: remove builder pattern for ease
- 0ebca06: Improve webhook types based on WhatsApp official documentation

  **Changes:**

  - Added discriminated union types for webhook values (MessageWebhookValue, StatusWebhookValue, ErrorWebhookValue)
  - Added specific message type interfaces for all WhatsApp message types (Text, Image, Video, Audio, Document, Sticker, Interactive, Button, Location, Contacts, Reaction, Order, System, Unsupported)
  - Added context types for forwarded messages, product inquiries, and interactive replies (ForwardedContext, ProductContext, ReplyContext)
  - Added Click to WhatsApp ad referral tracking support (ReferralInfo)
  - Added support for group messages with group_id field
  - Added Unsupported message type to MessageTypesEnum
  - Interactive messages now properly discriminated between list_reply and button_reply

  **Migration:**
  No changes required - existing code continues to work as before. The new types provide better IntelliSense and type checking internally.

## 1.3.0

### Minor Changes

- 6c8d8df: # Flow Webhook Handler Enhancements

  ## 🎯 Major Features

  ### Flow Type-Specific Handler Registration

  Introduced granular Flow webhook handler registration with support for three distinct flow types:

  - **Ping (Health Check)**: Automatic endpoint health verification from WhatsApp
  - **Error Notification**: Error notifications from WhatsApp client
  - **Data Exchange**: Interactive flow data exchanges with end users

  Users can now register handlers for specific flow types using `FlowTypeEnum.Ping`, `FlowTypeEnum.Error`, and `FlowTypeEnum.Change`, enabling more organized and maintainable code structure.

  ### Automatic Default Handlers for Ping and Error

  Ping and Error handlers are now **automatically handled by default** if not explicitly registered. This significantly reduces boilerplate code - users only need to register the `FlowTypeEnum.Change` handler for their business logic. The library automatically returns standard-compliant responses for Ping and Error requests, while still allowing custom handlers to be registered when needed.

  ### TypeScript Type Safety Improvements

  Eliminated all `any` types from webhook handlers, replacing them with explicit `WebhookResponse` return types:

  - `handleGet`, `handlePost`, and `handleFlow` now return `Promise<WebhookResponse>`
  - Improved error handling with proper type propagation
  - Better IntelliSense and compile-time type checking

  ## 🏗️ Breaking Changes

  ### Framework Handler Naming Clarification

  Renamed framework-specific handlers for better clarity:

  - `nextjsWebhookHandler` → `nextjsPagesWebhookHandler` (Next.js Pages Router)
  - `nextjsAppWebhookHandler` remains unchanged (Next.js App Router)
  - `expressWebhookHandler` remains unchanged

  **Migration:**

  ```typescript
  // Before
  import { nextjsWebhookHandler } from "meta-cloud-api";

  // After
  import { nextjsPagesWebhookHandler } from "meta-cloud-api";
  ```

  ### Removed Backward Compatibility Aliases

  Removed `webhookHandler` aliases from all framework handlers to prevent confusion. Each framework now has a single, explicit handler name.

  ### Internal-Only Type Guards

  Removed public exports of flow type guard functions (`isFlowPingRequest`, `isFlowErrorRequest`, `isFlowDataExchangeRequest`). These are now internal implementation details as the library automatically handles flow type detection.

  ## 🐛 Bug Fixes

  ### Next.js API Handler Return Value Fix

  Fixed "API handler should not return a value" error in Next.js Pages Router. Handlers now properly send responses without returning values, conforming to Next.js API route specifications.

  ### Improved Error Handling

  Enhanced error handling across all webhook handlers:

  - Properly throw errors instead of returning response objects in catch blocks
  - Added response sending before throwing to ensure clients receive error responses
  - Consistent error response format across all frameworks

  ## 🧹 Code Quality Improvements

  ### Removed Debug Logging

  Cleaned up all `console.log` statements from production code, reducing noise in production environments while maintaining proper error logging through the Logger utility.

  ### Directory Structure Reorganization

  Renamed internal directory structure for consistency:

  - `src/core/webhook/frameworks/nextjs/` → `src/core/webhook/frameworks/nextjs-page/`
  - Corresponding file renames: `nextjs.ts` → `nextjs-page.ts`

  ## 📝 Developer Experience Improvements

  ### Simplified Flow Handler Registration

  **Before:**

  ```typescript
  flowHandler.processor.onFlow(FlowTypeEnum.Ping, createFlowPingResponse);
  flowHandler.processor.onFlow(FlowTypeEnum.Error, createFlowErrorResponse);
  flowHandler.processor.onFlow(
    FlowTypeEnum.Change,
    async (_whatsapp, request) => {
      // Custom logic
    }
  );
  ```

  **After:**

  ```typescript
  // Ping and Error are automatically handled!
  flowHandler.processor.onFlow(
    FlowTypeEnum.Change,
    async (_whatsapp, request) => {
      // Only implement your business logic
    }
  );
  ```

  ### Cleaner Imports

  Reduced necessary imports:

  ```typescript
  // Before
  import {
    createFlowErrorResponse,
    createFlowPingResponse,
    isFlowPingRequest,
    isFlowErrorRequest,
    nextjsWebhookHandler,
  } from "meta-cloud-api";

  // After
  import { nextjsPagesWebhookHandler } from "meta-cloud-api";
  ```

  ## 🔄 Handler Priority Logic

  Refined handler selection priority for better predictability:

  **For Ping and Error types:**

  1. Use registered specific handler if available
  2. Fallback to automatic default handler (does NOT fallback to `All` handler)

  **For Data Exchange (Change) type:**

  1. Use registered `Change` handler if available
  2. Fallback to `All` handler
  3. Return 404 if no handler found

  This ensures Ping and Error always receive proper responses while giving developers flexibility for data exchange handling.

  ## 📦 Internal Improvements

  - Enhanced type safety throughout the webhook processing pipeline
  - Improved code organization and readability
  - Better separation of concerns between framework-specific and core logic
  - Consistent error handling patterns across all implementations

## 1.2.0

### Minor Changes

- 34f780a: add missing debug check on logger class and parsing object correctly with inspect

## 1.1.0

### Minor Changes

- df83318: implement nextjs app router webhook handler and refactoring architecture of handlers

### Patch Changes

- bcccf06: export flow related types
