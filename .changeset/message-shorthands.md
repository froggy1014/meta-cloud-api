---
"meta-cloud-api": minor
---

Send interactive messages without the nested payload: `messages.buttons`, `messages.list`, `messages.ctaUrl` and `messages.flow`. The `interactive*` methods stay as they are.

Template messages:

- `language` accepts a plain code (`'en_US'`), and component, parameter and button types accept plain strings in either case.
- Fix the types of image, video and document header parameters. They now match what Meta accepts: `{ type: 'image', image: { link } }`. The old flat shape was always rejected by Meta.
- Fix the type of date and time parameters, and add location headers, named parameters, coupon codes and Flow button parameters.
- `index` of a button accepts a number. `ButtonPositionEnum` is deprecated because its values start at 1 while Meta counts from 0, so `First` addressed the second button.

Template management: `createTemplate` accepts plain language and category codes and checks authentication templates (body, footer and `otp_type` with the fields each type needs). Also `parameter_format`, `VOICE_CALL` buttons, GIF headers, and `after`/`before` cursors in `getTemplates`.
