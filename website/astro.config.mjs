import { readFileSync } from 'node:fs';
import node from '@astrojs/node';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import starlightLlmsTxt from 'starlight-llms-txt';
import { hasGitHistory, lastModified } from './src/lib/last-modified.mjs';
import { isTranslated, locales, splitPath } from './src/lib/locales.mjs';
import { translateSidebar } from './src/lib/sidebar-labels.mjs';

const mcp = JSON.parse(readFileSync(new URL('../packages/mcp/package.json', import.meta.url), 'utf8'));

// https://astro.build/config
export default defineConfig({
    site: 'https://meta-cloud-api.site',
    // Every page is static except /mcp, /d and the sign-in pages under /account and /oauth, which answer requests.
    // server.mjs runs the Node.js build. Vercel sets VERCEL and keeps working, as the way back.
    adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
    // Without this, requests seem to come in for http://localhost and Astro refuses every form.
    security: { allowedDomains: [{ protocol: 'https', hostname: 'meta-cloud-api.site' }] },
    vite: { plugins: [tailwindcss()], define: { __VERSION__: JSON.stringify(mcp.version) } },
    integrations: [
        react(),
        sitemap({
            filter: (page) => {
                if (/\/(account|oauth)\//.test(page)) return false;
                // Pages without a translation show the English text, which is listed under its own URL.
                const { locale, slug } = splitPath(new URL(page).pathname);
                return isTranslated(locale, slug);
            },
            serialize: (item) => ({ ...item, lastmod: lastModified(item.url) }),
        }),
        starlight({
            title: 'meta-cloud-api',
            description: 'Open-source TypeScript SDK for the official WhatsApp Cloud API',
            plugins: [
                starlightLlmsTxt({
                    projectName: 'meta-cloud-api',
                    description:
                        'Open-source TypeScript SDK for the official WhatsApp Cloud API: typed messages, templates, Flows, calls and webhooks. Install with `npm install meta-cloud-api`.',
                    details: [
                        'Facts:',
                        '',
                        '- Open source (MIT), written in TypeScript, no runtime dependencies. Not affiliated with Meta or WhatsApp.',
                        '- Uses the official WhatsApp Cloud API, not WhatsApp Web automation.',
                        '- Runs on Node.js 22 or later, Bun, Deno, Cloudflare Workers and Vercel Edge.',
                        '- Hosted MCP server that writes and checks templates and Flows, without an account: https://meta-cloud-api.site/mcp',
                        '- Webhooks on any server: `fetchWebhookHandler` takes a web `Request`, and `toNodeHandler` turns it into a `(req, res)` handler for Express, NestJS, Fastify and other Node.js servers.',
                        '',
                        'Start here:',
                        '',
                        '- [Quick start](https://meta-cloud-api.site/getting-started/quick-start.md): install and send a first message',
                        '- [Messages](https://meta-cloud-api.site/api/messages.md): every message type with its payload',
                        '- [Webhooks](https://meta-cloud-api.site/webhooks/overview.md): receive messages and statuses',
                        '- [SDK comparison](https://meta-cloud-api.site/getting-started/why-meta-cloud-api.md): the archived official SDK and other libraries',
                        '- [FAQ](https://meta-cloud-api.site/getting-started/faq.md): cost, limits and choosing a library',
                        '',
                        'Every documentation page is also plain Markdown: replace the last `/` of its URL with `.md`.',
                    ].join('\n'),
                    customSets: [
                        {
                            label: 'Getting started',
                            paths: ['getting-started/**', 'core-concepts/**'],
                            description: 'installation, configuration, authentication, comparison and migration',
                        },
                        {
                            label: 'API reference',
                            paths: ['api/**'],
                            description: 'every module of the client, with requests, responses and errors',
                        },
                        {
                            label: 'Webhooks and frameworks',
                            paths: ['webhooks/**', 'guides/**'],
                            description: 'receiving messages, framework guides, testing and deployment',
                        },
                        {
                            label: 'Use cases',
                            paths: ['use-cases/**'],
                            description: 'support, e-commerce, marketing and booking bots',
                        },
                        {
                            label: 'Type reference',
                            paths: ['types/**'],
                            description: 'TypeScript types and enums',
                        },
                    ],
                    exclude: ['index'],
                }),
            ],
            defaultLocale: 'root',
            locales,
            lastUpdated: hasGitHistory,
            logo: {
                src: './public/logo.svg',
            },
            favicon: '/favicon.ico',
            social: {
                github: 'https://github.com/froggy1014/meta-cloud-api',
            },
            editLink: {
                baseUrl: 'https://github.com/froggy1014/meta-cloud-api/edit/main/website/',
            },
            sidebar: translateSidebar([
                {
                    label: 'Getting Started',
                    items: [
                        { label: 'Introduction', link: '/getting-started/introduction/' },
                        { label: 'Why meta-cloud-api?', link: '/getting-started/why-meta-cloud-api/' },
                        { label: 'FAQ', link: '/getting-started/faq/' },
                        { label: 'Installation', link: '/getting-started/installation/' },
                        { label: 'Quick Start', link: '/getting-started/quick-start/' },
                        { label: 'create-whatsapp-app', link: '/getting-started/create-whatsapp-app/' },
                        { label: 'Configuration', link: '/getting-started/configuration/' },
                        { label: 'Build with an AI agent', link: '/getting-started/ai-agents/' },
                        { label: 'Template and Flow builder', link: '/builder/' },
                        {
                            label: 'Migrate from WhatsApp-Nodejs-SDK',
                            link: '/getting-started/migrate-from-whatsapp-nodejs-sdk/',
                        },
                    ],
                },
                {
                    label: 'Core Concepts',
                    items: [
                        { label: 'Architecture', link: '/core-concepts/architecture/' },
                        { label: 'Authentication', link: '/core-concepts/authentication/' },
                        { label: 'Error Handling', link: '/core-concepts/error-handling/' },
                    ],
                },
                {
                    label: 'API Reference',
                    collapsed: true,
                    items: [
                        {
                            label: 'Messaging',
                            items: [
                                { label: 'Messages', link: '/api/messages/' },
                                { label: 'Message History', link: '/api/message-history/' },
                                { label: 'Direct Send', link: '/api/direct-send/' },
                                { label: 'Media', link: '/api/media/' },
                                { label: 'Templates', link: '/api/templates/' },
                                { label: 'Marketing Messages', link: '/api/marketing-messages/' },
                            ],
                        },
                        {
                            label: 'Account',
                            items: [
                                { label: 'Phone Numbers', link: '/api/phone-numbers/' },
                                { label: 'Registration', link: '/api/registration/' },
                                { label: 'Two-Step Verification', link: '/api/two-step-verification/' },
                                { label: 'Business Profile', link: '/api/business-profile/' },
                                { label: 'WABA', link: '/api/waba/' },
                            ],
                        },
                        {
                            label: 'Advanced',
                            items: [
                                { label: 'Flows', link: '/api/flows/' },
                                { label: 'Groups', link: '/api/groups/' },
                                { label: 'Calling', link: '/api/calling/' },
                                { label: 'QR Codes', link: '/api/qr-codes/' },
                                { label: 'Commerce Settings', link: '/api/commerce-settings/' },
                                { label: 'Payments', link: '/api/payments/' },
                                { label: 'Block Users', link: '/api/block-users/' },
                                { label: 'Thread Control', link: '/api/thread-control/' },
                                { label: 'Contact Book', link: '/api/contact-book/' },
                                { label: 'Encryption', link: '/api/encryption/' },
                            ],
                        },
                    ],
                },
                {
                    label: 'Webhooks',
                    autogenerate: { directory: 'webhooks' },
                },
                {
                    label: 'Framework Guides',
                    autogenerate: { directory: 'guides' },
                },
                {
                    label: 'Use Cases',
                    items: [
                        { label: 'Customer Support Bot', link: '/use-cases/customer-support/' },
                        { label: 'E-Commerce', link: '/use-cases/ecommerce/' },
                        { label: 'Marketing Campaigns', link: '/use-cases/marketing/' },
                        { label: 'Appointment Booking', link: '/use-cases/appointment-booking/' },
                    ],
                },
                {
                    label: 'Playground',
                    items: [
                        {
                            label: 'Try the SDK',
                            link: 'https://playground.meta-cloud-api.site',
                            attrs: { target: '_blank' },
                        },
                    ],
                },
                {
                    label: 'Type Reference',
                    autogenerate: { directory: 'types' },
                },
            ]),
            customCss: [
                '@fontsource-variable/mona-sans/standard.css',
                '@fontsource/jetbrains-mono/latin-400.css',
                '@fontsource/jetbrains-mono/latin-500.css',
                './src/styles/custom.css',
            ],
            expressiveCode: {
                themes: ['github-dark', 'github-light'],
                styleOverrides: {
                    borderRadius: '0.625rem',
                    borderColor: 'var(--line)',
                    codeFontSize: '0.84375rem',
                    frames: { shadowColor: 'transparent' },
                },
            },
            components: {
                Head: './src/components/Head.astro',
                Header: './src/components/Header.astro',
                Hero: './src/components/Hero.astro',
            },
        }),
    ],
});
