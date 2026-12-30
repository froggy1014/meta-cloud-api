# WABA API

## Overview
Manage WABA metadata and webhook subscriptions.

## Endpoints
- GET /{WABA_ID}?fields
- POST /{WABA_ID}
- GET /{WABA_ID}/subscribed_apps
- POST /{WABA_ID}/subscribed_apps
- DELETE /{WABA_ID}/subscribed_apps

## Notes
- Use `fields` to select specific WABA properties.
- Webhook subscriptions require `override_callback_uri` and `verify_token`.
- Max price visibility (August 5, 2026): `whatsapp_manager_marketing_messages_max_price_enroll_status` shows (`OPT_IN`) or hides (`OPT_OUT`) the max price experience in WhatsApp Manager. Read it with `getWabaAccount`, set it with `updateWabaAccount`. Non-shared accounts default to `OPT_IN`, accounts shared with a partner to `OPT_OUT`. It does not affect max price eligibility or API settings, and setting it alone returns `{ id }` instead of `{ success }`. The account must be onboarded to the Marketing Messages API and the token needs `business_management`. On an account shared with a partner, only the partner can read or change it (with Messaging or Template Management permission when two or more partners share it); an end-business gets HTTP 403. See [Control max price visibility](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/whatsapp-manager-visibility).
- Service pricing policy (updated December 2, 2026): request the `service_pricing_policy_info` field to check whether an account is covered by the service pricing policy for eligible governments and non-profits. It returns `{ policy, start_time?, end_time? }` (typed as `WabaServicePricingPolicyInfo`): `policy` is `'PAID_EXEMPT'` (service messages are free) or `'REGULAR'`, `start_time` is omitted when Meta has no start time (for example, accounts already eligible before December 2, 2026), and `end_time` is omitted when no end is scheduled. It replaces `service_pricing_policy`, which returns only the policy and is now deprecated. For the accounts a business portfolio owns or manages for clients, pass the same field to `client.business.getOwnedWhatsAppBusinessAccounts(businessId, { fields: ['service_pricing_policy_info'] })` or `getClientWhatsAppBusinessAccounts`. Covered accounts' free service messages carry `pricing.subtype: 'paid_exempt'` on status webhooks (see [Messages](messages.md)).
- Service pricing policy webhook (December 2, 2026): the `account_update` event `SERVICE_PRICING_POLICY_UPDATE` carries `service_pricing_policy_info: { policy, effective_time }` when an account becomes eligible, when its eligibility is scheduled to end (`policy: 'REGULAR'`, at least 30 days ahead), and when a scheduled end is cancelled. Meta sends nothing when a scheduled end takes effect, so store `effective_time`.
- Eligibility review (December 7, 2026): if your organization qualifies but its accounts are not eligible yet, submit a public sector eligibility review request in Meta Business Suite. There is no API for it. See Meta's [Request a review of eligibility](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing#request-a-review-of-eligibility).
- `conversation_analytics` deprecated (October 27, 2026): Meta stops serving the WABA `conversation_analytics` field beginning November 1, 2026, since conversation-based pricing ended on June 30, 2025. The SDK never typed it (`WabaAccountFields` has no `conversation_analytics`). Use `pricing_analytics` for cost and volume reporting, and `analytics` for sent and delivered counts. See Meta's [Conversation analytics](https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics#conversation-analytics).

## Example
```ts
import WhatsApp from 'meta-cloud-api';

const client = new WhatsApp({
  accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
  phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
  businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID!,
});

const account = await client.waba.getWabaAccount([
  'id',
  'name',
  'status',
  'timezone_id',
  'primary_business_location',
  'service_pricing_policy_info',
]);

const subscriptions = await client.waba.getAllWabaSubscriptions();

await client.waba.updateWabaSubscription({
  override_callback_uri: 'https://example.com/webhook',
  verify_token: 'verify-token',
});

await client.waba.unsubscribeFromWaba();
```

## Example Details
- `getWabaAccount` accepts a fields array to select account metadata.
- `updateWabaSubscription` requires `override_callback_uri` and `verify_token` for webhook setup.
- `unsubscribeFromWaba` removes the current app subscription.
