---
'meta-cloud-api': minor
---

Apply the remaining Cloud API changelog entries (#427 to #436): add `contactBook.checkEntry`, `templates.duplicateTemplate`, `messagingAccountId` on every method that sends messages through `/messages`, the incoming product message webhook type with `isProductMessage`, and the WhatsApp Manager max price visibility field on WABA accounts. `InteractiveMessage` gains a member whose `context` is optional, so strict TypeScript code reading `message.context.id` before narrowing needs `message.context?.id`.

TypeScript-only migration notes:

- Exhaustive handling of `InteractiveMessage` needs a branch for `interactive.type === 'product'`.
- Custom classes or test doubles that implement `ContactBookClass` or `TemplateClass` need the new `checkEntry` and `duplicateTemplate` methods.
