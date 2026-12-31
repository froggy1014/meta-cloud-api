<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="README.id.md">Bahasa Indonesia</a> · <a href="README.hi.md">हिन्दी</a> · <strong>العربية</strong> · <a href="README.tr.md">Türkçe</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

> هذه ترجمة [لملف README الإنجليزي](../../README.md)، الذي قد يكون أحدث. هل وجدت خطأ؟ أرسل pull request.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>حزمة TypeScript SDK لواجهة WhatsApp Cloud API الرسمية، وتُصان باستمرار.</strong></p>
  <p>في عام 2023 <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">أرشفت Meta حزمة Node.js SDK الخاصة بها</a>. أما هذه فواصلت طريقها.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">التوثيق</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/getting-started/installation">البدء</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="فيلم مدته 26 ثانية بلا كلام. يضغط أحد العملاء على Confirm في محادثة WhatsApp، فيُنفَّذ سطر واحد من الشيفرة المكتوبة ويصل الرد. يتكرر الأمر نفسه مع طرد بريدي ومحل زهور وعيادة، ثم يظهر أمر التثبيت."></a>

</div>

## البدء السريع

**مشروع جديد؟** أنشئ هيكل تطبيق WhatsApp يعمل خلال 30 ثانية. لا تحتاج إلى حساب Meta لتبدأ:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

يفتح التطبيق في وضع المحاكاة (mock): تؤدي أنت دور العميل في المتصفح، وتمر رسالتك عبر SDK على هيئة payload حقيقي من webhook، ويرد `lib/bot.ts`. أضف بيانات الاعتماد إلى `.env.local` وسيتواصل الكود نفسه مع WhatsApp الحقيقي. راجع [create-whatsapp-app](../../packages/create-whatsapp-app).

**تفضّل أن يتولى الذكاء الاصطناعي ذلك؟** أعطِ Claude أو ChatGPT هذا العنوان بوصفه موصّلًا مخصصًا (custom connector). لا شيء لتثبيته، ولا حاجة إلى حساب Meta:

```text
https://meta-cloud-api.site/mcp
```

اذكر ما تريد إرساله. سيصمم لك الـ template أو الـ Flow ويعطيك معاينة والكود. ولكي تتيح له أيضًا التقديم للمراجعة والإرسال من حسابك، ثبّت الخادم في المكان الذي تكتب فيه الكود:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[أضِفه إلى VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25403%2522%255D%257D)، أو [أضِفه إلى Cursor](https://meta-cloud-api.site/getting-started/ai-agents/#install-to-submit-and-send)، أو شغّل `npx -y meta-cloud-api-mcp@3` في أي عميل MCP. راجع [التطوير باستخدام وكيل ذكاء اصطناعي](https://meta-cloud-api.site/getting-started/ai-agents).

**لديك مشروع قائم؟**

```bash
pnpm add meta-cloud-api
```

```typescript
import WhatsApp from 'meta-cloud-api';

const wa = new WhatsApp({
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
    phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
});

// Send a text message
await wa.messages.text({ to: '1234567890', body: 'Hello from TypeScript!' });

// Send a template message
await wa.messages.template({
    to: '1234567890',
    body: {
        name: 'hello_world',
        language: { code: 'en_US', policy: 'deterministic' },
    },
});

// Send an image
await wa.messages.image({ to: '1234567890', body: { link: 'https://example.com/image.png' } });
```

## لماذا meta-cloud-api؟

> **حزمة WhatsApp Node.js SDK الخاصة بشركة Meta نفسها [مؤرشفة منذ يونيو 2023](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — لا إصلاحات ولا تحديثات ولا دعم لـ OpenAPI v23. أما meta-cloud-api فبديل تجري صيانته ويوفر أمان الأنواع، ومبني على Cloud API الرسمية نفسها.

| | meta-cloud-api | SDK الرسمية | مكتبات WhatsApp Web (whatsapp-web.js, Baileys) |
|---|---|---|---|
| الواجهة المعتمدة | Cloud API الرسمية | Cloud API الرسمية | WhatsApp Web عبر الهندسة العكسية |
| خطر حظر الحساب | لا يوجد | لا يوجد | نعم — يخالف شروط خدمة WhatsApp |
| الصيانة | نشطة (تواكب OpenAPI v23) | **مؤرشفة منذ 2023** | متفاوتة |
| TypeScript | وضع صارم، وأنواع كاملة للطلبات والاستجابات | جزئي | متفاوت |
| تغطية API | 22 وحدة (Messages وFlows وCalling وPayments وغيرها) | تتركز على المراسلة | ميزات الحسابات الشخصية |
| Webhooks | handler واحد لأي خادم: كائن الويب `Request` أو `(req, res)` في Node | يدوية | نظام أحداث خاص |

إذا كنت تبني على Cloud API الرسمية ولا تريد المراهنة على SDK بلا صيانة، فهذا ما كانت ستبدو عليه الحزمة المؤرشفة لو واصلت Meta إصدارها.

عملاء TypeScript آخرون تجري صيانتهم للواجهة الرسمية نفسها:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| الرسائل والوسائط وwebhooks الموقّعة | نعم | نعم | نعم | نعم |
| إدارة الـ templates | نعم | نعم | نعم | لا |
| Flows: الإنشاء والنشر وendpoint مشفّر | نعم | لا | نعم | لا |
| Calling | نعم | لا | نعم | نعم |
| المجموعات ورموز QR والمستخدمون المحظورون | نعم | لا | لا | نعم |
| Marketing Messages API | نعم | لا | لا | لا |
| المدفوعات في الهند وإعدادات التجارة | نعم | لا | لا | لا |
| التحكم في سلاسل المحادثات ودفتر جهات الاتصال | نعم | لا | لا | لا |
| إزالة تكرار webhook | نعم | لا | لا | لا |
| صندوق وارد وأرقام هواتف مستضافة | لا | لا | مع حساب Kapso | لا |
| دعم خوادم webhook | أي خادم يقبل كائن الويب `Request` أو `(req, res)` في Node | تحضر المحوّل بنفسك | تحضر المحوّل بنفسك | 11 هدفًا |
| اعتماديات وقت التشغيل | لا يوجد | ky, openapi-fetch | zod | لا يوجد |
| الحد الأدنى لإصدار Node.js | 22 | 22 | 20.19 | 22.13 |

جُمعت هذه المعلومات بتاريخ 31 ديسمبر 2026 من الحزم المنشورة على npm (4.0.0 و9.2.0 و0.4.0 و6.4.1). وتعني "لا" أن الحزمة لا توفر دالة لذلك. كما تصدّر @great-detail/whatsapp عميلًا تجريبيًا مولَّدًا من ملف OpenAPI الخاص بشركة Meta، ولم يُحتسب هنا. وجدت خطأ؟ [افتح issue](https://github.com/froggy1014/meta-cloud-api/issues).

**هل تنتقل من حزمة `whatsapp`؟** يربط [دليل الترحيل](https://meta-cloud-api.site/getting-started/migrate-from-whatsapp-nodejs-sdk) كل API في الحزمة المؤرشفة (الإعداد والرسائل والـ templates والـ webhooks والأخطاء) بما يقابلها في meta-cloud-api، مع قائمة تحقق.

## تغطية API

```
wa.messages              // Text, image, video, document, audio, sticker, location, contact, template, interactive, reaction
wa.media                 // Upload, get, delete media
wa.templates             // Create, list, delete message templates
wa.flows                 // WhatsApp Flows management
wa.groups                // Group management
wa.calling               // Voice calling
wa.payments              // Payment processing (India)
wa.businessProfile       // Business profile management
wa.phoneNumbers          // Phone number management
wa.commerce              // Commerce settings
wa.marketingMessages     // Marketing message management
wa.qrCode               // QR code generation
wa.registration          // Phone registration
wa.twoStepVerification   // 2FA management
wa.encryption            // End-to-end encryption
wa.blockUsers            // Block/unblock users
wa.contactBook           // Check or delete a BSUID contact book entry
wa.threadControl         // Conversation Routing: pass, release, take threads
wa.waba                  // WhatsApp Business Account management
wa.business              // Business portfolio, pre-verified phone numbers, owned/client WABAs, credit lines
wa.messageHistory        // Message history and history events
wa.solutions             // Multi-Partner Solutions management
```

## Webhooks

```typescript
import express from 'express';
import { fetchWebhookHandler, toNodeHandler } from 'meta-cloud-api';

const app = express();

// Handler is automatically cached per phoneNumberId — safe against HMR re-evaluation
const Whatsapp = fetchWebhookHandler({
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
    phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
    webhookVerificationToken: process.env.WEBHOOK_VERIFICATION_TOKEN,
    // Reject forged POSTs: require a valid X-Hub-Signature-256 from Meta
    appSecret: process.env.APP_SECRET,
    verifyWebhookSignature: true,
});

// Handle incoming text messages — echo back to sender
Whatsapp.processor.onText(async (wa, processed) => {
    const { message } = processed;
    await wa.messages.text({ to: message.from, body: `Echo: ${message.text.body}` });
});

// Handle message status updates
Whatsapp.processor.onStatus((wa, processed) => {
    const { status } = processed;
    console.log(`Message ${status.id}: ${status.status}`);
});

// Handle template status changes
Whatsapp.processor.onMessageTemplateStatusUpdate((wa, { value }) => {
    console.log(`Template "${value.message_template_name}" is now ${value.event}`);
});

// Mount before express.json(): the signature covers the exact bytes Meta sent
app.all('/webhook', toNodeHandler(Whatsapp.webhook));
```

استخدم خادمك الخاص. يستقبل الـ handler كائن الويب `Request` ويعيد `Response`، وتحوّله `toNodeHandler` إلى صيغة `(req, res)` في Node:

| الخادم | طريقة الربط | الدليل |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` على `request.raw` و`reply.raw` | [Fastify](https://meta-cloud-api.site/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | سطر أو سطران | [استخدم خادمك الخاص](https://meta-cloud-api.site/guides/any-framework/) |

أزال الإصدار 4 `expressWebhookHandler` والـ handlers الأخرى الخاصة بكل framework. [الانتقال](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers) لا يغيّر سوى الـ route.

جميع أنواع حقول webhook، وعددها أكثر من 30، مدعومة — الرسائل والحالات والـ templates والـ flows والمجموعات والمكالمات وغيرها. راجع [توثيق Webhooks](https://meta-cloud-api.site/) للاطلاع على القائمة الكاملة للـ handlers.

## المتطلبات

- **Node.js** 22+ أو **Bun** أو **Deno** أو **Cloudflare Workers** أو **Vercel Edge** — بلا اعتماديات وقت التشغيل، وبلا استيراد من `node:*` ([دليل الـ runtime](https://meta-cloud-api.site/guides/runtimes))
- **TypeScript** 4.5+ (لمشاريع TypeScript)

## الموارد

- **[التوثيق](https://meta-cloud-api.site/)** — أدلة ومرجع API وأمثلة
- **[البدء](https://meta-cloud-api.site/getting-started/installation)** — الإعداد في 5 دقائق
- **[مرجع API](https://meta-cloud-api.site/api/messages)** — كل endpoint موثّق
- **[الأمثلة](../../examples/)** — Express وNext.js App Router وPages Router

## الأمثلة

| المثال | الوصف |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | صندوق وارد مشترك مع bot يسلّم المحادثة إلى أشخاص. يعمل بلا مفاتيح، على Vercel أو باستخدام `docker compose up`. [عرض توضيحي](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | تكامل أساسي مع Express.js |
| [express-production](../../examples/express-production/) | جاهز للإنتاج، مع مسارات محادثة وقاعدة بيانات وطوابير |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | تكامل مع Next.js App Router |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | تكامل مع Next.js Pages Router |

## المساهمة

نرحب بمساهماتكم! راجع [دليل المساهمة](../../CONTRIBUTING.md) لمعرفة التفاصيل.

## الترخيص

ترخيص MIT - راجع ملف [LICENSE](../../LICENSE) للتفاصيل.
