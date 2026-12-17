# Conversation Routing & Thread Control

## Overview
Conversation Routing (documented September 23, 2026) decides which responder receives each inbound message when more than one responder — several partners, or a partner alongside Meta Business Agent — shares a WhatsApp account. Each thread (a business phone number plus a WhatsApp user) has exactly one owner, or none (idle). Thread control lets a responder pass, release, or take that ownership.

Routing is not enabled through the API: it becomes active once the account has more than one responder and the business has a routing configuration in Meta Business Suite. The account must be enrolled for thread control before the endpoint accepts requests.

## Prepare existing integrations before changing routing

Before assigning another partner, check Conversation Routing in Meta Business Suite. If the account has no configuration, the assignment can create one and change inbound delivery for existing integrations. An existing configuration is preserved; agency-only access does not change routing. Review every integration across the account's phone numbers, including direct integrations, and confirm readiness before creating the initial configuration. Account defaults apply unless a phone-number-specific configuration overrides them. Existing owned threads are not immediately transferred: changes take effect when a thread becomes idle or is routed again. Review primary responders, standby visibility, and escalation roles afterward. See [Prepare before assigning another partner](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/prepare-before-assigning-a-partner/).

Enabling Meta Business Agent for live conversations changes routing even when a configuration already exists. The agent becomes primary for new messaging conversations; previous primary responders move to standby and receive `standby` instead of `messages` when they do not own the thread. Incoming-call routing is preserved. Agent setup and the Agent Test API do not change live routing. Check account-default versus phone-number-specific scope, confirm every affected integration supports the required webhook fields and ownership changes, then test delivery and handoffs after enablement. See [Prepare before enabling Meta Business Agent](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/prepare-before-enabling-meta-business-agent/).

If an effective routing configuration already exists and more than one partner or direct integration remains, enabling Meta Business Agent requires an explicit routing choice in Meta Business Suite (clarified November 3, 2026). The enablement attempt returns *Conversation routing setup required* and does not replace the existing routing; WhatsApp Manager can instead open Conversation Routing directly when you turn on *Allow AI agent to respond*. In that explicit setup you choose the messaging entry points the agent handles, the escalation partner, and standby visibility. Configuration stays UI-only: there is no public API for configuring Conversation Routing. See [Get started](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/get-started/).

The SDK already exposes `onStandby`, `onMessagingHandovers`, and `threadControl`. These September 29–30, 2026 updates clarify operational readiness; they introduce no new endpoint or payload fields. Standby handlers must not automatically reply to traffic they do not own.

### Alternate routing group (November 3, 2026)

An alternate routing group applies one shared configuration (primary responders per entry point, escalation partner, and standby visibility) to selected phone numbers, overriding the account default for those numbers only; numbers outside the group keep the account default. Creating one manually needs an existing routing configuration and at least two phone numbers on the account (a single-number account can still get one through [automatic setup](#automatic-setup-with-an-alternate-routing-group-december-7-2026)). Create or manage it in Meta Business Suite under the WhatsApp account's Conversation routing. Saving changes live routing for the selected numbers (the word "test" in the UI does not limit it to test traffic): a new primary receives messages once the thread is idle, existing owned threads follow the thread lifecycle, and call routing is configured separately. Selecting every number replaces the account routing and deletes the group; numbers removed from the group return to the account default. Assigning an integration in the UI does not subscribe its app, so confirm each role's webhook subscriptions (`messages`, `standby`, `messaging_handovers`, `calls`) and verify on an idle or new thread. See [Create an alternate routing group](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/create-an-alternate-routing-group/).

### Automatic setup with an alternate routing group (December 7, 2026)

On eligible accounts that do not use coexistence, enabling Meta Business Agent can create or join an alternate routing group, even when the account has only one number. A new group makes the agent the messaging primary and moves previous messaging primaries to standby; joining an existing group keeps that group's responders. Call routing is not rewritten. After enablement, check which configuration applies to the number. Newly added numbers start on the account default, so they inherit the agent only if the default names it as primary. See [Routing configuration levels](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/entry-points-and-routing/#routing-configuration-levels).

## Endpoints
- POST /{PHONE_NUMBER_ID}/thread_control

## Notes
- Identify the WhatsApp user with exactly one of `to` (phone number or wa_id) or `recipient` (BSUID, preferred). Both or neither is rejected; the SDK throws a `WhatsAppValidationError` before sending.
- `pass` — the current owner hands the thread to another responder. Without `control_pass` it goes to the escalation partner; with `control_pass.target_role` it goes to `ai_agent`, `ctwa`, `customer_service`, `escalation`, `marketing`, or `utility`. `ai_agent` exists only where Meta Business Agent is enabled.
- `release` — the owner returns the thread to idle; the next inbound message is re-routed by entry point. Releasing an idle thread succeeds. No webhook fires.
- `take` — only the escalation partner may call it (other callers get error `2494191`). The escalation partner also takes a thread implicitly by sending a Service message.
- Sending a Service message without owning the thread fails with error `131070` ("Message failed to send because another app is controlling this thread now", documented October 8, 2026). It also fires while the thread is idle, because an idle thread has no owner; receive ownership through routing or a `pass` first. The escalation partner is exempt (its Service message takes the thread). The SDK maps `131070` to `WhatsAppSendMessageError`.
- Standby visibility, the escalation partner, and thread control all require the business to have accepted the Meta Business Agents and Platform Terms of Service (clarified October 8, 2026). Until then Meta Business Suite shows only entry points, inbound messages still route to each entry point's primary responder, and `pass`/`take` and standby copies are unavailable. Only the business can accept the terms; if standby or the escalation partner is missing from its settings, confirm the terms were signed before debugging. See [Terms of Service requirement](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/get-started/#terms-of-service-requirement).
- `metadata` (optional, max 2,000 characters) is forwarded verbatim on the resulting `messaging_handovers` event.
- Every successful action returns `{ messaging_product, request_id }`. Since September 25, 2026 `request_id` is included so you can quote it when contacting support about a specific call; failed requests still carry `fbtrace_id` on the error.
- There is no endpoint that reports the current owner. Track ownership locally from inbound messages, `messaging_handovers` events, standby events, and rejected Service sends, and reconcile after 24 hours of user inactivity, when the thread returns to idle on its own.

### Webhooks
- `processor.onMessagingHandovers(...)` — `value.type` is `control_passed` (delivered to the new owner, `value.control_passed`) or `control_taken` (delivered to the previous owner, `value.control_taken`). Both carry `previous_owner_role`, `new_owner_role`, and `metadata`; `control_passed` can also carry `conversation_context`.
- Identify the user on handover events with `value.sender.phone_number` or `value.sender.user_id` (the BSUID, added December 7, 2026). Both are optional: the phone number is omitted when it is unavailable, for example when the user adopted a username.
- `conversation_context` (`{ type: 'summary', summary: { text } }`) is an AI-generated recap of the conversation. It also arrives on the `messages` field alongside the `messages` array; the SDK surfaces it as `processed.conversationContext` in message handlers. It is sent only when you are not receiving standby events and the business is eligible, so treat it as optional and do not parse `summary.text`.
- `processor.onStandby(...)` — standby partners receive copies of threads they do not own and must not reply.
- Calls route separately through the **Call** entry point (renamed from Incoming Call on October 5, 2026): its primary, the Call primary, handles both user-initiated and business-initiated calls and receives call webhooks on `calls`, while call permission replies arrive on `messages` as `interactive.type: 'call_permission_reply'`, so subscribe to both. Calls never create, transfer, or clear thread ownership, and thread control does not apply to calls. Only the Call primary can initiate, pre-accept, accept, reject, or terminate calls on that number; any other responder (messaging primary, escalation partner, or standby partner) gets error `138038`, which the SDK maps to `WhatsAppCallingError`. Standby partners receive every lifecycle webhook for user-initiated calls but only `terminate` for business-initiated calls, and never recordings, transcripts, or voicemail. See Meta's [Calling webhooks](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/calling-webhooks/).

## Example
```ts
import WhatsApp from 'meta-cloud-api';

const client = new WhatsApp({
  accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
  phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
  businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID!,
});

// Hand the thread to the customer service responder
const { request_id } = await client.threadControl.pass({
  recipient: 'US.13491208655302741918',
  metadata: 'WhatsApp user requested human agent',
  control_pass: { target_role: 'customer_service' },
});

// Return the thread to idle
await client.threadControl.release({ to: '15551234567' });

// Escalation partner only
await client.threadControl.take({ to: '15551234567', metadata: 'Human agent stepping in' });
```

```ts
Whatsapp.processor.onMessagingHandovers(async (wa, { value }) => {
  if (value.type === 'control_passed') {
    console.log('Now owner as', value.control_passed?.new_owner_role);
    console.log(value.control_passed?.conversation_context?.summary.text);
  } else if (value.type === 'control_taken') {
    console.log('Lost thread to', value.control_taken?.new_owner_role);
  }
});

Whatsapp.processor.onText(async (wa, processed) => {
  console.log(processed.conversationContext?.summary.text);
});
```

## Example Details
- All three methods send `messaging_product: 'whatsapp'` and `action` to `POST /{PHONE_NUMBER_ID}/thread_control`.
- The SDK rejects `control_pass` on `release`/`take` and `metadata` longer than 2,000 characters before sending.
- See Meta's [Conversation Routing overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/overview/) and [Thread control](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/thread-control/).
