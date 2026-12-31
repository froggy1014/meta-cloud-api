<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <strong>Português (Brasil)</strong> · <a href="README.id.md">Bahasa Indonesia</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.ar.md">العربية</a> · <a href="README.tr.md">Türkçe</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

> Esta é uma tradução do [README em inglês](../../README.md), que pode estar mais atualizado. Encontrou um erro? Envie um pull request.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>O SDK TypeScript com manutenção ativa para a WhatsApp Cloud API oficial.</strong></p>
  <p>A Meta <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">arquivou o próprio SDK Node.js</a> em 2023. Este seguiu em frente.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Documentação</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/pt-br/getting-started/installation">Primeiros passos</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="Um filme de 26 segundos sem falas. Um cliente toca em Confirmar em uma conversa do WhatsApp, uma linha de código é digitada e executada, e a resposta chega. O mesmo acontece com uma encomenda, uma floricultura e uma clínica, e então aparece o comando de instalação."></a>

</div>

## Início rápido

**Projeto novo?** Gere um app de WhatsApp funcionando em 30 segundos. Não precisa de conta da Meta para começar:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

Ele abre em modo mock: você faz o papel do cliente no navegador, sua mensagem passa pelo SDK como um payload de webhook real, e `lib/bot.ts` responde. Adicione as credenciais em `.env.local` e o mesmo código passa a conversar com o WhatsApp de verdade. Veja [create-whatsapp-app](../../packages/create-whatsapp-app).

**Prefere que uma IA faça isso?** Informe este endereço ao Claude ou ao ChatGPT como um conector personalizado. Nada para instalar, sem necessidade de conta da Meta:

```text
https://meta-cloud-api.site/mcp
```

Diga o que você quer enviar. Ele cria o modelo ou o Flow e mostra uma prévia e o código. Para permitir que ele também submeta e envie pela sua própria conta, instale-o onde você programa:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[Adicionar ao VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25402%2522%255D%257D), [adicionar ao Cursor](https://meta-cloud-api.site/pt-br/getting-started/ai-agents/#instalar-para-submeter-e-enviar) ou execute `npx -y meta-cloud-api-mcp@2` em qualquer cliente MCP. Veja [Criar com um agente de IA](https://meta-cloud-api.site/pt-br/getting-started/ai-agents).

**Projeto existente?**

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

## Por que meta-cloud-api?

> **O SDK Node.js para WhatsApp da própria Meta está [arquivado desde junho de 2023](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — sem correções, sem atualizações, sem suporte ao OpenAPI v23. meta-cloud-api é uma alternativa mantida e com tipagem segura, construída sobre a mesma Cloud API oficial.

| | meta-cloud-api | SDK oficial | Bibliotecas do WhatsApp Web (whatsapp-web.js, Baileys) |
|---|---|---|---|
| Base da API | Cloud API oficial | Cloud API oficial | Engenharia reversa do WhatsApp Web |
| Risco de banimento da conta | Nenhum | Nenhum | Sim — viola os Termos de Serviço do WhatsApp |
| Manutenção | Ativa (acompanha o OpenAPI v23) | **Arquivado desde 2023** | Varia |
| TypeScript | Strict, tipos completos de requisição/resposta | Parcial | Varia |
| Cobertura da API | 22 módulos (Messages, Flows, Calling, Payments e outros) | Focado em mensagens | Recursos de conta pessoal |
| Webhooks | Um handler para qualquer servidor: `Request` da web ou `(req, res)` do Node | Manual | Sistema de eventos próprio |

Se você está desenvolvendo sobre a Cloud API oficial e não quer apostar em um SDK sem manutenção, este é o que o SDK arquivado seria se a Meta tivesse continuado a publicá-lo.

Outros clientes TypeScript mantidos para a mesma API oficial:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Mensagens, mídia, webhooks assinados | Sim | Sim | Sim | Sim |
| Gerenciamento de modelos | Sim | Sim | Sim | Não |
| Flows: criação, publicação, endpoint criptografado | Sim | Não | Sim | Não |
| Calling | Sim | Não | Sim | Sim |
| Grupos, códigos QR, usuários bloqueados | Sim | Não | Não | Sim |
| Marketing Messages API | Sim | Não | Não | Não |
| Pagamentos na Índia, configurações de comércio | Sim | Não | Não | Não |
| Controle de thread, agenda de contatos | Sim | Não | Não | Não |
| Desduplicação de webhooks | Sim | Não | Não | Não |
| Caixa de entrada e números de telefone hospedados | Não | Não | Com uma conta Kapso | Não |
| Suporte a servidores de webhook | Qualquer um que aceite um `Request` da web ou o `(req, res)` do Node | Traga seu próprio adaptador | Traga seu próprio adaptador | 11 alvos |
| Dependências de runtime | Nenhuma | ky, openapi-fetch | zod | Nenhuma |
| Node.js mínimo | 22 | 22 | 20.19 | 22.13 |

Dados lidos dos pacotes npm publicados em 31 de dezembro de 2026 (4.0.0, 9.2.0, 0.4.0 e 6.4.1). "Não" significa que o pacote não tem um método para isso. @great-detail/whatsapp também exporta um cliente experimental gerado a partir do arquivo OpenAPI da Meta, que não é contado aqui. Encontrou um erro? [Abra uma issue](https://github.com/froggy1014/meta-cloud-api/issues).

**Vindo do pacote `whatsapp`?** O [guia de migração](https://meta-cloud-api.site/pt-br/getting-started/migrate-from-whatsapp-nodejs-sdk) mapeia cada API do SDK arquivado (configuração, mensagens, modelos, webhooks, erros) para o meta-cloud-api, com uma checklist.

## Cobertura da API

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

Traga seu próprio servidor. O handler recebe um `Request` da web e retorna um `Response`; o `toNodeHandler` o transforma no `(req, res)` do Node:

| Servidor | Como montar | Guia |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/pt-br/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/pt-br/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/pt-br/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/pt-br/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` em `request.raw` e `reply.raw` | [Fastify](https://meta-cloud-api.site/pt-br/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/pt-br/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | Uma ou duas linhas | [Traga seu próprio servidor](https://meta-cloud-api.site/pt-br/guides/any-framework/) |

A versão 4 removeu o `expressWebhookHandler` e os outros handlers por framework. [Migrar](https://meta-cloud-api.site/pt-br/guides/any-framework/#vindo-dos-handlers-por-framework) muda só a rota.

Todos os mais de 30 tipos de campo de webhook são compatíveis — mensagens, status, modelos, Flows, grupos, chamadas e outros. Veja a [documentação de webhooks](https://meta-cloud-api.site/) para a lista completa de handlers.

## Requisitos

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** ou **Vercel Edge** — sem dependências de runtime, sem imports `node:*` ([guia de runtimes](https://meta-cloud-api.site/pt-br/guides/runtimes))
- **TypeScript** 4.5+ (para projetos TypeScript)

## Recursos

- **[Documentação](https://meta-cloud-api.site/)** — Guias, referência da API e exemplos
- **[Primeiros passos](https://meta-cloud-api.site/pt-br/getting-started/installation)** — Configuração em 5 minutos
- **[Referência da API](https://meta-cloud-api.site/pt-br/api/messages)** — Todos os endpoints documentados
- **[Exemplos](../../examples/)** — Express, Next.js App Router, Pages Router

## Exemplos

| Exemplo | Descrição |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Caixa de entrada compartilhada com um bot que transfere o atendimento para pessoas. Roda sem chaves, na Vercel ou com `docker compose up`. [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Integração básica com Express.js |
| [express-production](../../examples/express-production/) | Pronto para produção, com fluxos de conversa, banco de dados e filas |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Integração com Next.js App Router |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Integração com Next.js Pages Router |

## Contribuindo

Contribuições são bem-vindas! Veja o nosso [guia de contribuição](../../CONTRIBUTING.md) para mais detalhes.

## Licença

Licença MIT - veja o arquivo [LICENSE](../../LICENSE) para mais detalhes.
