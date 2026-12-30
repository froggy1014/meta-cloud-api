# Calling API

## Overview
Configure calling, check permissions, and control call sessions.

## Endpoints
- POST /{PHONE_NUMBER_ID}/settings
- GET /{PHONE_NUMBER_ID}/settings?fields&include_sip_credentials
- GET /{PHONE_NUMBER_ID}/call_permissions?user_wa_id | recipient
- POST /{PHONE_NUMBER_ID}/calls

## Notes
- Call actions use `action` values: `connect`, `pre_accept`, `accept`, `reject`, `terminate`.
- `session` must include `sdp_type` and `sdp`.
- `biz_opaque_callback_data` is optional for tracking.
- `initiateCall` and `acceptCall` accept optional per-call `recording` and `transcription` configs (`status`, `purpose`, `announcement_language`). Results arrive via the `call_recording_available` / `call_transcription_available` webhook events on the `calls` field.
- Known issue (documented August 31, 2026): a recording or transcript can be cut short when the WhatsApp user changes networks during the call. Meta is rolling out a fix, so do not assume either covers the whole call.
- `announcement_language` accepts Indonesian (`'id'`) for call recording and transcription announcements (December 23, 2026) and for voicemail presets (December 17, 2026).
- SIP-enabled numbers receive `call_created` and `terminate` call webhooks; SIP webhooks omit the `session` object since signaling is handled via SIP.
- SIP mutual TLS (clarified September 22, 2026): Meta presents a client certificate when it acts as the TLS client — subject `client.sip.fbclientcerts.com`, issued by the Meta outbound API certificate authority — but does not support mTLS when it acts as the TLS server. Configure this on your SIP server; no SDK change. See Meta's [SIP security guidance](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/sip#security).
- SIP IP allowlist (clarified October 9, 2026): SIP uses the same IP addresses as Cloud API webhooks. If your SIP server or media endpoints sit behind a firewall, allowlist those addresses for both SIP signaling and media. The mTLS alternative offered for webhooks does not apply to SIP: Meta supports mTLS only on connections it initiates to your SIP server, and mTLS does not cover media. Match firewall rules on each packet's source IP address, not on addresses in SIP headers such as `Via`, which can name hosts that are not the traffic source (RFC 3261). Network configuration only; no SDK change. See Meta's [SIP IP addresses](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/sip#ip-addresses).
- Under [Conversation Routing](./conversation-routing.md), call webhooks go to the Call entry point's primary (the Call primary, which handles both user-initiated and business-initiated calls) and call permission replies arrive on the `messages` field, so subscribe to both `calls` and `messages`. Calls never change messaging thread ownership. Since October 5, 2026, call actions (`initiateCall`, `preAcceptCall`, `acceptCall`, `rejectCall`, `terminateCall`) from any responder other than the Call primary fail with error `138038` (`WhatsAppCallingError`).
- Business-initiated call volume (corrected October 29, 2026): Meta removed the outdated statement that each business phone number can initiate only 10,000 calls per 24 hours from its [Business-initiated calls guide](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/business-initiated-calls/). There is no per-number 24-hour cap on `client.calling.initiateCall(...)` to plan around; the other calling limits, such as the per business + WhatsApp user pair limits on call permission requests and business-initiated calls, are unchanged. Documentation correction only; no SDK endpoint, payload, webhook, or error code change.
- Messaging account per call (November 2, 2026): a business phone number can have more than one Messaging account. Every call action (`initiateCall`, `preAcceptCall`, `acceptCall`, `rejectCall`, `terminateCall`) accepts an optional `messaging_account_id`, sent in the `POST /{PHONE_NUMBER_ID}/calls` body. Include it whenever the access token has messaging access to more than one Messaging account on the number, and send the same value on every request for a call; requests from a different Messaging account for a call another one is already handling aren't processed, and omitting it when the token reaches several accounts can be rejected. With access to exactly one, Meta picks it for you. See Meta's [Managing messaging accounts](https://developers.facebook.com/documentation/business-messaging/whatsapp/account-model-evolution/messaging#calling-api).
- Calling quality rating (November 19, 2026): Meta rates business phone numbers that make business-initiated calls as `GREEN`, `YELLOW`, or `RED`, a directional indicator based on several signals including user blocks and reports. Read it with `client.phoneNumbers.getPhoneNumberById('calling_quality_rating')` (typed as `calling_quality_rating?: CallingQualityRating` on `PhoneNumberResponse`; omitted for numbers without enough business-initiated calls). It is separate from the messaging `quality_rating`. Transitions arrive on the `account_update` webhook as `event: 'CALLING_QUALITY_UPDATE'` with `calling_quality_info: { current_rating, previous_rating }`; Meta only includes `calling_quality_info` when your app has `whatsapp_business_management` for the account. See [Phone Numbers](phone-numbers.md).
- Call permission mode (November 12, 2026): set `call_permission_mode` in `client.calling.updateCallingSettings({ calling: { ... } })` to opt in to (`'ALLOW_UNLESS_PERMISSION_REVOKED'`) or out of (`'ALLOW_APPROVED_PERMISSION_ONLY'`) quality-based business-initiated calling. Opting in needs an eligible number with Calling API enabled, and you can send `status: 'ENABLED'` and the mode in one request. An existing mode is kept when you omit the field, and `getCallingSettings` returns the effective mode. If the number is not eligible, or business-initiated calling was recently restricted for calling quality, Meta returns error `138039` (`WhatsAppCallingError`). Mode changes also arrive on the `account_settings_update` webhook as `phone_number_settings.calling.call_permission_mode`.
- SIP messaging account header (November 2, 2026, entry #505): for SIP calls, set the `x-wa-meta-messaging-account-id` SIP header on `INVITE` requests for business-initiated calls, on the `200 OK` for user-initiated calls, and on any `BYE`, when the token reaches more than one Messaging account on the number. This is a SIP signaling header set in your SIP stack, so there is no SDK change beyond the `messaging_account_id` body field above.
- Calling API rate cards effective **October 1, 2026** (published September 11, 2026) span 16 currencies. Bangladesh, Iraq, Kazakhstan, Kuwait, Morocco, Nepal, Oman, Sri Lanka, and Ukraine leave their "Rest of" pricing region and become standalone entries; each keeps the rate of the region it leaves, so calling rates themselves do not change. Rate cards are billing data only — no SDK endpoint, payload, or webhook change. See Meta's [Calling pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/pricing/).

## Voicemail (December 2026)
Voicemail answers user-initiated calls you reject or miss, plays an announcement, and records a message. Configure it with the `voicemail` object (`VoicemailSettings`) in `updateCallingSettings`; calling must be enabled on the number.

```ts
// Meta-authored greeting (December 16, 2026): 'STANDARD', 'REGRET', or 'BUSY'
await client.calling.updateCallingSettings({
  calling: {
    voicemail: {
      status: 'ENABLED',
      triggers: ['REJECT', 'TIMEOUT'],
      audio: {
        default: {
          announcement_source: 'preset',
          announcement_preset: 'STANDARD',
          announcement_language: 'en',
          timeout_seconds: 20,
        },
      },
    },
  },
});

// Or your own audio: OGG/Opus, under 60 seconds
const announcement = await client.media.uploadMedia(file, {
  type: 'audio/ogg',
  useCase: 'call_voicemail_announcement',
});
await client.calling.updateCallingSettings({
  calling: {
    voicemail: {
      status: 'ENABLED',
      triggers: ['REJECT'],
      audio: { default: { announcement_media_id: Number(announcement.id) } },
    },
  },
});
```

- Use one announcement source. Sending `announcement_media_id` together with preset fields, or a language the preset has no translation for, returns error `100`.
- Preset greetings support Indonesian (`announcement_language: 'id'`) since December 17, 2026.
- `timeout_seconds` (0 to 30) is required for the `TIMEOUT` trigger; without it the trigger is disabled.
- Voicemails arrive as inbound audio messages on the `messages` field, so `processor.onAudio(...)` handles them. `message.id` is the call ID (`wacid...`), not a `wamid`; use it to match the call webhooks. Delivery is best effort. Meta's sample payload has no `audio.voice`, so that field is optional.
- Automatic voicemail (December 14, 2026): Meta enables voicemail on numbers with a low call pickup rate, using a standard announcement. Numbers with an existing voicemail configuration, including one you turned off, are not changed. You receive `account_update` with `event: 'CALLING_VOICEMAIL_AUTO_ENABLED'` and `phone_number`.
- Every voicemail change, yours or Meta's, also arrives on `account_settings_update` as `phone_number_settings.calling.voicemail` (December 15, 2026).
- See Meta's [Voicemail settings](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/call-settings#voicemail).

## Quality-based business-initiated calling (November 6, 2026)
- Limited availability: eligible business phone numbers in Colombia and Mexico are enrolled automatically when the Calling API is enabled; existing eligible numbers are migrated. You can call a user without prior approval unless they declined permanent call permission or revoked a previous grant. Existing permissions stay valid; only permanent permission applies (no temporary or callback permissions).
- `getCallPermissions` returns `permission.status: 'permanent'` when no permission is stored on these numbers. That is the default callable state, not an explicit user approval. A declined permission still returns `'no_permission'`.
- Calls to users without approved permission count toward a rolling 24-hour tier limit per phone number: `CALLING_TIER_NO_ACCESS`, `CALLING_TIER_1K` (starting tier), `CALLING_TIER_15K`, `CALLING_TIER_UNLIMITED`. Meta upgrades tiers automatically. Exceeding the limit returns error `138037` (`WhatsAppCallingError`); wait for attempts to leave the 24-hour window. Poor calling quality can temporarily restrict business-initiated calling.
- Tier increases arrive on the `account_update` webhook as `event: 'CALLING_TIER_UPDATE'` with `phone_number` and `calling_limit_info: { current_limit, previous_limit }` (typed as `CallingLimitInfo`).

## Business-scoped user IDs (November 4, 2026)
- `client.calling.initiateCall({ recipient: 'US.1349...', session })` and `client.calling.getCallPermissions({ recipient })` accept a BSUID or parent BSUID instead of a phone number. `to` is optional when `recipient` is set; if both are set, `to` takes precedence. The SDK throws if neither is provided.
- Call webhooks can omit the phone number when the user has a username: `to`, `wa_id` are optional, and entries add `to_user_id`, `to_parent_user_id`, `recipient_user_id`, `recipient_parent_user_id`, and `contacts[].parent_user_id`. See [Business-scoped user IDs](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/business-scoped-user-ids).

## Per-number account restrictions (October 2, 2026)
Meta documented the `phone_number` field on the `account_update` webhook on October 2, 2026. It carries the business display phone number (for example `15550783881`) and appears only on events about a single business phone number, such as `ACCOUNT_VIOLATION` and calling-related `ACCOUNT_RESTRICTION` events; WABA-wide events omit it. Use it to tell which number on a multi-number WABA lost calling capability.

```ts
processor.onAccountUpdate(async (_wa, { value }) => {
    if (value.event !== 'ACCOUNT_RESTRICTION' || !value.phone_number) return;
    const callingBlocked = value.restriction_info?.some((r) => r.restriction_type.includes('CALLING'));
    if (callingBlocked) console.log(`Calling restricted on ${value.phone_number}`);
});
```

`AccountUpdateValue['phone_number']` is optional, and `RestrictionType` covers the documented calling restrictions: `RESTRICTED_BIZ_INITIATED_AND_USER_INITIATED_CALLING`, `RESTRICTED_BUSINESS_INITIATED_CALLING`, `RESTRICTED_USER_INITIATED_CALLING`, and `RESTRICTED_USER_INITIATED_CALLING_CALL_BUTTON_HIDDEN`. See Meta's [account_update reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/account_update/).

## Testing with a calling sandbox account (October 28, 2026)
Meta updated its [calling sandbox guide](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/sandbox/) on October 28, 2026. Sandbox accounts are available to Tech Partners only.

- Claim the sandbox account with the **Cloud API and Calling** feature (App Dashboard > WhatsApp > Partner Tools > Claim a sandbox account). An account claimed with another feature has no calling setup, and you can hold only one sandbox account at a time, so delete it and claim again. If the option is missing, the calling sandbox is not enabled for your business yet.
- The sandbox test phone number only exchanges messages and calls with numbers on its recipient list (up to 5, managed under Partner Tools > Add a recipient phone number). Add your test device before sending messages or testing business-initiated or user-initiated calls.
- Messages and business-initiated calls to a number off the list fail with error `131030` (`Recipient phone number not in allowed list`). The SDK already maps `131030` to `WhatsAppSendMessageError`, including when it comes back from `client.calling.initiateCall(...)`.
- Point the client at the sandbox WABA ID, test phone number ID, and sandbox token, then enable calling with `client.calling.updateCallingSettings({ calling: { status: 'ENABLED', ... } })` as in the example below.

Guide change only; no SDK endpoint, payload, webhook, or error code change.

## Sharing one phone number across providers
Meta updated its Calling integration guidance and FAQ on September 16, 2026 to recommend the **new WhatsApp account model** — [Multi-Solution Conversations (MSC)](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/multi-solution-conversations) — when a business uses one Solution Partner for messaging and another for calling on the same phone number. The older pattern of pointing two apps at one WABA is no longer the recommended path; the third-party voice provider pattern (a calling vendor behind a single partner, no Meta app of its own) remains a separate option and still forbids PSTN on any leg of the call.

- Onboarding runs through your Embedded Signup integration, outside this SDK. Meta creates a partner-specific account that is shared with you, so each partner keeps its own WhatsApp Business Account, templates, billing, and metrics for the shared number. Up to 5 partners or solutions can be enabled per end-business account.
- Construct the client with the `waba_id` and phone number ID returned to *your* partner from onboarding. `client.calling.*` (settings, call permissions, calls) works unchanged against them.
- Every partner the number is shared with currently receives the incoming webhooks. Subscribe your calling app only to the `calls` field and handle it with `processor.onCalls(...)`; the messaging partner subscribes to the message fields. Subscribe to `account_update` as well and handle it with `processor.onAccountUpdate(...)` — `AccountUpdateEvent` already carries the shared-account lifecycle events (`PARTNER_ADDED`, `PARTNER_REMOVED` with `disconnection_info`, `ACCOUNT_OFFBOARDED`, `ACCOUNT_RECONNECTED`).
- See Meta's [Calling integration patterns](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/integration-patterns) and [Calling FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/faq/). Guidance change only; no SDK endpoint, payload, or webhook type change.

## Example
```ts
import WhatsApp from 'meta-cloud-api';

const client = new WhatsApp({
  accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
  phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
  businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID!,
});

await client.calling.updateCallingSettings({
  calling: {
    status: 'ENABLED',
    call_icon_visibility: 'DEFAULT',
  },
});

const permissions = await client.calling.getCallPermissions({
  userWaId: '15551234567',
});

const call = await client.calling.initiateCall({
  to: '15551234567',
  session: { sdp_type: 'offer', sdp: 'v=0' },
});

await client.calling.terminateCall({ call_id: call.calls[0].id });
```

## Example Details
- `updateCallingSettings` toggles availability and icon visibility for the number.
- `getCallPermissions` checks whether a user can be called using `userWaId`.
- `initiateCall` requires `session.sdp_type` and `session.sdp` values from your SIP stack.
- `terminateCall` uses the `call_id` returned from `initiateCall`.
