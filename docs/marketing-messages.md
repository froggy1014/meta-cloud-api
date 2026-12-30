# Marketing Messages API

## Overview
Send marketing template messages via `/marketing_messages`.

## Endpoints
- POST /{PHONE_NUMBER_ID}/marketing_messages

## Notes
- Only marketing templates are supported on this endpoint.
- Address the user by phone number (`to`) **or** by business-scoped user ID (`recipient`) — exactly one is required. `recipient` accepts a user BSUID or a parent BSUID.
- `message_activity_sharing` controls message analytics sharing.
- `product_policy` accepts `'CLOUD_API_FALLBACK'` or `'STRICT'`.

### Click and landing page view webhooks (`user_actions`)
Marketing Messages API for WhatsApp (and Ads Manager) only; both features are in limited availability. Meta reports what a user did with a marketing message as a `messages` field change whose value carries a `user_actions` array instead of `messages` or `statuses` — no subscription beyond `messages` is needed. Register `Whatsapp.processor.onUserAction(...)`; each action arrives as a `ProcessedUserAction` (`wabaId`, `phoneNumberId`, `displayPhoneNumber`, `action`).

- `action.action_type: 'marketing_messages_link_click'` — the user tapped the body or call-to-action. `marketing_messages_link_click_data` carries `click_component` (`cta` | `body`), `product_id` (when assigned in Ads Manager or the Marketing API), `click_id`, and `tracking_token`. Click events are only available for messages sent in the last 7 days.
- `action.action_type: 'landing_page_view'` (documented September 23, 2026) — the tapped link opened its landing page in the WhatsApp In-App Browser, so you can measure users who reached the page, not just those who tapped. `marketing_messages_link_click_data` carries only `click_id` and `tracking_token`; `click_component` and `product_id` are never present. Only tracking links created in the last 7 days produce the event.
- Correlate a landing page view with its click event through `tracking_token`, falling back to `click_id` (shared by both payloads). Either key is **omitted**, not `null`, when unavailable — check for presence. Meta does not guarantee order: the view can arrive before, after, or without its click event, so do not require the click first. When neither key is present, the view cannot be correlated.
- `action_type` is an open enum. The SDK delivers every action to your handler; ignore values you do not recognize rather than treating them as errors.
- `timestamp` is a Unix timestamp in seconds, as a string.

```typescript
Whatsapp.processor.onUserAction(async (wa, { action }) => {
    const data = action.marketing_messages_link_click_data;
    switch (action.action_type) {
        case 'marketing_messages_link_click':
            recordClick(data?.tracking_token ?? data?.click_id, data?.click_component);
            break;
        case 'landing_page_view':
            recordLandingPageView(data?.tracking_token ?? data?.click_id);
            break;
        default:
            // Open enum — Meta may add action types without notice
            break;
    }
});
```

See Meta's [Tracking click events](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/track-click-events) and [Tracking landing page view events](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/track-landing-page-views). The separate `tracking_events` webhook field (`onTrackingEvents`) is unchanged.

### Routing template messages by category
Meta's routing guidance (September 24, 2026): pick the send endpoint from the template's **latest** category — `MARKETING` goes through `client.marketingMessages.sendTemplateMessage` (`/marketing_messages`), every other category through `client.messages` (`/messages`).

- Keep a persistent, cached mapping of Messaging account ID, template ID, name, language, and latest category. Seed it from `client.templates.getTemplate(...)` / the template list.
- Update the mapping from `processor.onTemplateCategoryUpdate(...)` using `new_category`, only after the completed notification. Treat `onTemplateCorrectCategoryDetection` (impending change) as monitoring only — do not route on `correct_category`.
- Once the Messaging account is fully onboarded and `disable_marketing_messages_on_cloud_api` is set, `/messages` rejects marketing templates with error `131063`: refresh the category and retry via `/marketing_messages`. If an appeal turns a marketing template into utility, `/marketing_messages` rejects it; refresh and retry via `/messages`. Retry only after a confirmed failure, and make retries idempotent.
- See Meta's [Route template messages by category](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/route-template-messages). The SDK recognizes `131063` as a send-message error code; routing itself stays in your code.

### Max price (`optimization_spec`)
- Max price is set per template via `optimization_spec` on `client.templates.createTemplate`. It takes `bid_strategy` (only `'LOWEST_COST_WITH_BID_CAP'` is accepted) and `bid_amount`, the maximum price per **1,000** deliveries in the smallest unit of the WABA's currency — multiply the desired per-delivery price by 1,000 after converting it.
- Per-country multipliers: `optimization_spec.bid_country_multiplier_overrides` is a map of ISO 3166-1 alpha-2 country code to multiplier (`{ IN: 1.2, MX: 0.8 }`). Meta reads the recipient's country from their phone number and uses `bid_amount × multiplier` as that message's max price; unlisted countries use `1.0`. Each multiplier must be greater than 0 and at most 10, and a template holds up to **240** entries (raised from 50 on October 19, 2026). Typed on `TemplateOptimizationSpec`.
- `bid_spec` was the original field name on template create/update; Meta deprecated it on July 31, 2026. The SDK still types it, marked deprecated — use `optimization_spec`.
- Omitting `optimization_spec` leaves the template on standard rate card pricing.
- Since August 31, 2026 an eligible template can be switched between rate card pricing and max price **without creating a new template** — pass `optimization_spec` to `client.templates.updateTemplate(templateId, ...)` (`POST /{TEMPLATE_ID}`). The same call updates the cap on a template that already has one. Approved templates allow up to 100 edits per hour and 2,400 per day.
- Read the current setting back with `client.templates.getTemplate(templateId)`; the response carries `optimization_spec`.
- Duplicate an approved marketing template at another max price (July 17, 2026) with `client.templates.duplicateTemplate({ source_template_id, name, optimization_spec })`. Content, category, and language are cloned, and the duplicate is `APPROVED` without another review. Meta allows up to 25 duplicates per source depending on trust level, and deleting the source removes its duplicates. See [Duplicate a template with a new max price](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/duplicate-templates).
- Show or hide the max price experience in WhatsApp Manager (August 5, 2026) with `client.waba.updateWabaAccount({ whatsapp_manager_marketing_messages_max_price_enroll_status: 'OPT_OUT' })`; use `'OPT_IN'` to show it. See [WABA](waba.md#notes).
- Templates carrying a max price must be sent through `/marketing_messages`. Sending one through the Cloud API `/messages` endpoint fails with error `131061`; sending one to a BSUID `recipient` fails with error `131062`. Since October 5, 2026, sending one to a WhatsApp user in a country where max price delivery is unavailable fails with error `131065` ("Templates using bid_spec are not supported for recipients in this country"); send to a supported country or use a rate-card template without `optimization_spec`. The SDK maps `131065` to `WhatsAppSendMessageError`.
- Meta's recommendation (September 11, 2026): set the template's `bid_amount` to the **highest** price you are willing to pay per 1,000 deliveries, then scale individual sends **down** with `bid_spec.per_message_bid_multiplier`. That gives the delivery system the widest range to optimize against.
- Rollout: Limited Beta since May 15, 2026 — a Solution Partner can enable the max price feature for up to 500 end-businesses (raised from 100 on September 7, 2026). **Open Beta starts October 1, 2026** (announced September 15, 2026): the per-partner client cap goes away; eligible shared clients can use max price once the partner beta agreement is accepted. Max price stays optional through 2026 and becomes generally available — and required in eligible geographies — in Q2 2027. See [Set a max price for marketing messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing). No SDK surface changes with the beta phase: the SDK does not expose end-business enrollment.

#### Max price billing SKU (from November 1, 2026)
Meta separates max price traffic from published-rate traffic in billing and reporting from November 1, 2026 (documented October 15, 2026). Sending, template configuration, analytics requests, and webhook subscriptions do not change; only identifiers do.

- Status webhooks: max price messages arrive with `pricing.category: 'marketing_lite_dynamic'`; published-rate messages keep `'marketing_lite'`. The SDK types the new value on `StatusWebhook['pricing']`.
- Pricing Analytics (`pricing_analytics`): `pricing_category` gains `MARKETING_LITE_DYNAMIC` beside `MARKETING_LITE`. Template Analytics: `cost[].type` gains `amount_spent_publish_rate`, `amount_spent_max_price`, and (coming soon) `cost_per_delivered_publish_rate` / `cost_per_delivered_max_price`; `amount_spent` and `cost_per_delivered` keep reporting totals. The SDK does not wrap either analytics endpoint.
- Invoices show separate `List` and `Max Price` line items starting with the December 2026 invoice for November usage; a small amount of max price traffic may still land under `List` during the cutover. The invoice remains the source of truth for charges.
- Treat all of these as additive enum values and keep a default branch. See Meta's [Max price billing SKU](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/max-price-billing-sku/).

### Max price enrollment (October 1, 2026)

Solution Partners no longer explicitly allowlist each client. Once the partner's beta agreement is accepted, eligible clients whose WhatsApp accounts and Messaging accounts are shared with that partner can use max price without separate client agreements. Direct integrators sign for their own business. Meta documents agreement submission and status lookup at `POST` / `GET /{BUSINESS_ID}/max_price_agreements`, with the `business_management` permission; these agreement operations are not currently wrapped by this SDK. This enrollment change does not alter `optimization_spec` or `bid_spec` send payloads. See [Enroll in the max price feature](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/enroll-max-price/).

Access scope (clarified October 1, 2026): for a Solution Partner, max price applies only to Messaging accounts that the client **owns** and that are **shared with or managed by** the partner's business. Client Messaging accounts that are neither shared with nor managed by the partner do not get max price access through the partner's agreement. When the agreement is accepted, Meta automatically allowlists the self-owned and internally owned Messaging accounts of the signing business.

### WhatsApp Manager max price experience (October 7, 2026)

Max price entered open beta on October 1, 2026 for partners and businesses globally (geographic restrictions apply); enrollment is still required. In WhatsApp Manager (Templates > Manage templates), the Pricing section of a marketing template offers **Set maximum price** (pick the country where most recipients are, enter a maximum price per 1,000 deliveries, and read the estimated cost and delivery per 1,000 people from a selectable historical window) or **Use default price** (published rate per recipient country). The Manage templates table shows `Maximum price` or `Varies by country · Default price` per template, and template insights show the maximum price under *Cost per message delivered*. Meta's stated benefits: delivery comparable to today's campaigns at potentially lower cost, cheaper re-engagement of dormant cohorts below the fixed rate, and higher delivery to high-demand users at a higher cap. The API equivalent is `optimization_spec` on `createTemplate` / `updateTemplate`; no SDK surface change. See [WhatsApp Manager experience](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/whatsapp-manager-experience/).

### Pause and resume marketing campaigns (October 29, 2026)

Messaging campaigns (beta in Meta Business Suite) can be paused and resumed after publishing, as long as the campaign has not completed. On the campaign insights page select **Pause** or **Resume** and confirm the dialog, or flip the campaign's Off/On switch in the Campaigns table (no confirmation dialog). Resuming does not bypass template review: messages send only after approval and within the applicable delivery schedule. A published campaign that has not completed can also be edited, but only its name, maximum price, and budget. This is a Meta Business Suite feature with no documented Cloud API endpoint, so the SDK adds no method. See [Manage marketing campaigns](https://developers.facebook.com/documentation/business-messaging/whatsapp-messaging-campaigns/marketing-campaigns/manage-campaigns/#pause-and-resume-a-campaign).

### Per-message max price (`bid_spec.per_message_bid_multiplier`)
- `sendTemplateMessage` accepts `bid_spec: { per_message_bid_multiplier }` — a positive float applied to the template's `bid_amount` for that one send, so the max price changes without editing the template. Default is `1`.
- `1.5` raises the effective max price by 50% (template `bid_amount` 2000 becomes 3000 for that message); `0.5` halves it.
- The send call keeps Meta's `bid_spec` object name even though template create/update moved to `optimization_spec`. Meta flags the message-level multiplier as subject to change during the beta.
- Error code change (announced November 20, 2026): starting February 2027, Meta returns `131066` instead of `131049` when a marketing message is not delivered because of template quality or, for max price templates, price. `131049` keeps meaning the message was not delivered to support a healthy messaging experience. The SDK maps `131066` to `WhatsAppSendMessageError` ahead of time, so handle both codes in retry logic. Raising template quality or the max price can improve later sends but does not guarantee delivery.

## Example
```ts
import WhatsApp, { CategoryEnum, LanguagesEnum } from 'meta-cloud-api';

const client = new WhatsApp({
  accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
  phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
  businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID!,
});

// Optional: cap the price at $0.25 per delivery — 25000 cents per 1,000 deliveries.
const promo = await client.templates.createTemplate({
  name: 'promo_template',
  language: LanguagesEnum.English_US,
  category: CategoryEnum.Marketing,
  optimization_spec: { bid_strategy: 'LOWEST_COST_WITH_BID_CAP', bid_amount: 25000 },
  components: [{ type: 'BODY', text: 'Our summer sale starts today.' }],
});

// Switch an eligible template onto max price, or raise the cap, in place.
await client.templates.updateTemplate(promo.id, {
  optimization_spec: { bid_strategy: 'LOWEST_COST_WITH_BID_CAP', bid_amount: 40000 },
});

await client.marketingMessages.sendTemplateMessage({
  to: '15551234567',
  template: {
    name: 'promo_template',
    language: { policy: 'deterministic', code: LanguagesEnum.English_US },
  },
  message_activity_sharing: true,
});

// Scale this one send down to half the template's max price.
await client.marketingMessages.sendTemplateMessage({
  to: '15551234567',
  template: {
    name: 'promo_template',
    language: { policy: 'deterministic', code: LanguagesEnum.English_US },
  },
  bid_spec: { per_message_bid_multiplier: 0.5 },
});

// Same send, addressed by BSUID instead of phone number.
await client.marketingMessages.sendTemplateMessage({
  recipient: 'US.13491208655302741918',
  template: {
    name: 'promo_template',
    language: { policy: 'deterministic', code: LanguagesEnum.English_US },
  },
});
```

## Example Details
- `sendTemplateMessage` requires `template.name` with `language.code`, plus exactly one of `to` or `recipient`; passing both or neither throws a `WhatsAppValidationError`.
- `message_activity_sharing` toggles analytics sharing for the message.
- `bid_spec.per_message_bid_multiplier` only takes effect when the template already carries a max price via `optimization_spec`.
