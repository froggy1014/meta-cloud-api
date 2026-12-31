---
name: whatsapp
description: Build WhatsApp message templates, Flows (forms inside a chat), bots and webhooks on the official WhatsApp Cloud API. Use when someone wants to send WhatsApp messages from an app, such as reminders, delivery updates, login codes or offers, collect bookings or answers in WhatsApp, get a template approved or fix a rejected one, or add WhatsApp to a project.
---

# WhatsApp

You do the work: write the message, design the form, get it checked, put the code in the project. The user says what they need, looks at a preview, and approves.

The `whatsapp` MCP server has the tools. If they are missing, tell the user to run `claude mcp add whatsapp -- npx -y meta-cloud-api-mcp@2`, or to add the same command to their client.

## Choose what to build

| The user wants to | Build |
|---|---|
| Write first, or more than 24 hours after the customer's last message | A template. Meta reviews it. |
| Answer someone who wrote in the last 24 hours | A plain message from code. No template, no review. |
| Collect several answers: a booking, a sign-up, a survey | A Flow, and a template with a FLOW button if you write first |
| Answer customers automatically | A webhook. A new project can start with `npm create whatsapp-app@latest`. |

## Work in this order

1. **Read the project first**: the framework, the business, the language its customers read, an existing WhatsApp client. Ask only for what you cannot find and cannot sensibly choose. Never invent facts customers will rely on, such as prices, addresses, opening hours or links; use an obvious placeholder and say so.
2. **Draft** with `design_template` or `design_flow`. Fix what it reports and call it again until it passes.
3. **Show** the preview link and the text. If the user edits it in the builder, they paste the link back and you call `open_draft`.
4. **Submit** when the user says so: `submit_template`, or `submit_flow` and then `publish_flow`. Run `check_setup` first if you have not.
5. **Write the code** from `get_code`, fitted to the project: its client, its webhook route, its style. Handle every quick reply and every Flow answer you designed. Then run the project's type check and tests.
6. **Try it**: once `list_templates` says APPROVED, offer to send one to the user's own number with `send_message`.

## Get through review

- **Category.** UTILITY is about something the customer did or booked: a confirmation, a reminder, a receipt. One promotional sentence makes it MARKETING, and Meta refiles it at another price. Do not disguise promotion.
- **Variables.** Give a realistic example for each one. Keep more fixed words than variables, and never start or end with a variable.
- **Links** go to the business's own domain, not to a link shortener.
- **Marketing** needs the customer's earlier consent and a way to stop.
- **Never ask for** full card numbers, ID numbers or passwords, in a template or a Flow.
- **Rejected?** `list_templates` gives the reason. Change what it names and submit again with `templateId`.

## Design a Flow

- Ask only what the business will use. Three to five questions on one or two screens is typical.
- Use a dropdown, a date or a choice before free text.
- Flows made here have fixed choices. Live data, such as free time slots, needs a Flow endpoint: https://meta-cloud-api.site/api/flows/

## Rules

- Never ask for an access token in the chat, and never print or commit one. The user puts it in `.env.local` themselves.
- A tool may answer that nothing was sent yet. Then show the user its question, and pass the `approval` code it gave you only after they say yes.
- "Accepted" is not "delivered". Delivery arrives at the webhook as a status.

SDK reference for agents: https://meta-cloud-api.site/llms.txt
