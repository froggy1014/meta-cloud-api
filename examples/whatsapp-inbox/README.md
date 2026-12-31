# WhatsApp inbox

A shared WhatsApp inbox for a small team. A bot answers first, and a person can take over any chat. Built with Next.js and [meta-cloud-api](https://github.com/froggy1014/meta-cloud-api).

![The inbox next to the customer's phone in demo mode](./public/screenshot.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ffroggy1014%2Fmeta-cloud-api%2Ftree%2Fmain%2Fexamples%2Fwhatsapp-inbox&project-name=whatsapp-inbox&repository-name=whatsapp-inbox)

It needs no keys to start. In **demo mode** you play the customer on the phone at the right and see the same chat in the inbox. Nothing is sent to WhatsApp.

## Run it

With Docker, including Redis:

```bash
npx degit froggy1014/meta-cloud-api/examples/whatsapp-inbox whatsapp-inbox
cd whatsapp-inbox
docker compose up
```

Or with Node.js 20.12 or newer and pnpm: `pnpm install && pnpm dev`. Then open http://localhost:3000.

## Connect your number

1. Create a [Meta app with WhatsApp](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started).
2. Set the variables below. On Vercel: Settings, Environment Variables, then redeploy. With Docker: `cp .env.example .env`, fill it in, then `docker compose up`.
3. Open the app at its public https address, sign in as `admin` with your password, and copy the callback URL from **Setup** into your Meta app under WhatsApp, Configuration. Subscribe to `messages`.
4. Write to your number from a phone.

| Variable | |
|---|---|
| `CLOUD_API_ACCESS_TOKEN`, `WA_PHONE_NUMBER_ID` | From WhatsApp, API Setup. Both together turn on live mode |
| `APP_SECRET` | From App settings, Basic. Webhooks without Meta's signature are refused |
| `WEBHOOK_VERIFICATION_TOKEN` | Any string you choose. Enter the same one in Meta |
| `DASHBOARD_PASSWORD` | Protects the inbox. Live mode stays closed without it |
| `REDIS_URL` | Where chats are kept. Docker Compose sets it |
| `RETENTION_DAYS` | Optional. Chats without a new message are deleted after 30 days |
| `ANTHROPIC_API_KEY` | Optional. Claude answers free text; otherwise the bot shows its menu |

**On Vercel, add Redis**, for the demo too if others will see it: Storage, Create Database, Upstash for Redis. It sets `KV_URL` or `REDIS_URL` for you. Without it, chats are in the memory of one instance: they get lost, and a second instance does not see them.

**With Docker, Meta needs a public https address.** For a test, `docker compose --profile tunnel up` prints a temporary one (`docker compose logs tunnel`). For a fixed address, set `TUNNEL_TOKEN` from a [Cloudflare tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) that points to `http://app:3000`, or put your own proxy in front.

## Make it yours

- [`lib/business.ts`](./lib/business.ts): name, topics and answers. Start here.
- [`lib/bot.ts`](./lib/bot.ts): what the bot does with a message.
- [`lib/claude.ts`](./lib/claude.ts): what Claude is told.
- [`components/ui/whatsapp`](./components/ui/whatsapp): the chat components, from [WhatsApp UI](https://ui.meta-cloud-api.site).

## Good to know

- WhatsApp accepts free text for 24 hours after the customer's last message. Then the composer closes, and only an [approved template](https://meta-cloud-api.site/api/templates/) can reopen the chat.
- Everyone on the team signs in with the same password.
- If you make the demo public, leave `ANTHROPIC_API_KEY` empty: each visitor's message would cost you.
- Tests: `pnpm test`. With `TEST_REDIS_URL` set, the Redis store is tested too.
