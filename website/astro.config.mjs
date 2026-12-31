import { readFileSync } from 'node:fs';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import starlightLlmsTxt from 'starlight-llms-txt';

const mcp = JSON.parse(readFileSync(new URL('../packages/mcp/package.json', import.meta.url), 'utf8'));

// https://astro.build/config
export default defineConfig({
    site: 'https://meta-cloud-api.site',
    // Every page is static except /mcp and /d, which answer requests.
    adapter: vercel(),
    vite: { plugins: [tailwindcss()], define: { __VERSION__: JSON.stringify(mcp.version) } },
    integrations: [
        react(),
        sitemap(),
        starlight({
            title: 'meta-cloud-api',
            description: 'Open-source TypeScript SDK for the official WhatsApp Cloud API',
            plugins: [
                starlightLlmsTxt({
                    projectName: 'meta-cloud-api',
                    description:
                        'Open-source TypeScript SDK for the official WhatsApp Cloud API: typed messages, templates, Flows, calls and webhooks. Install with `npm install meta-cloud-api`.',
                    exclude: ['index'],
                }),
            ],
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
            sidebar: [
                {
                    label: 'Getting Started',
                    items: [
                        { label: 'Introduction', link: '/getting-started/introduction' },
                        { label: 'Why meta-cloud-api?', link: '/getting-started/why-meta-cloud-api' },
                        { label: 'Installation', link: '/getting-started/installation' },
                        { label: 'Quick Start', link: '/getting-started/quick-start' },
                        { label: 'create-whatsapp-app', link: '/getting-started/create-whatsapp-app' },
                        { label: 'Configuration', link: '/getting-started/configuration' },
                        { label: 'Build with an AI agent', link: '/getting-started/ai-agents' },
                        { label: 'Template and Flow builder', link: '/builder' },
                        {
                            label: 'Migrate from WhatsApp-Nodejs-SDK',
                            link: '/getting-started/migrate-from-whatsapp-nodejs-sdk',
                        },
                    ],
                },
                {
                    label: 'Core Concepts',
                    items: [
                        { label: 'Architecture', link: '/core-concepts/architecture' },
                        { label: 'Authentication', link: '/core-concepts/authentication' },
                        { label: 'Error Handling', link: '/core-concepts/error-handling' },
                    ],
                },
                {
                    label: 'API Reference',
                    collapsed: true,
                    items: [
                        {
                            label: 'Messaging',
                            items: [
                                { label: 'Messages', link: '/api/messages' },
                                { label: 'Message History', link: '/api/message-history' },
                                { label: 'Direct Send', link: '/api/direct-send' },
                                { label: 'Media', link: '/api/media' },
                                { label: 'Templates', link: '/api/templates' },
                                { label: 'Marketing Messages', link: '/api/marketing-messages' },
                            ],
                        },
                        {
                            label: 'Account',
                            items: [
                                { label: 'Phone Numbers', link: '/api/phone-numbers' },
                                { label: 'Registration', link: '/api/registration' },
                                { label: 'Two-Step Verification', link: '/api/two-step-verification' },
                                { label: 'Business Profile', link: '/api/business-profile' },
                                { label: 'WABA', link: '/api/waba' },
                            ],
                        },
                        {
                            label: 'Advanced',
                            items: [
                                { label: 'Flows', link: '/api/flows' },
                                { label: 'Groups', link: '/api/groups' },
                                { label: 'Calling', link: '/api/calling' },
                                { label: 'QR Codes', link: '/api/qr-codes' },
                                { label: 'Commerce Settings', link: '/api/commerce-settings' },
                                { label: 'Payments', link: '/api/payments' },
                                { label: 'Block Users', link: '/api/block-users' },
                                { label: 'Thread Control', link: '/api/thread-control' },
                                { label: 'Contact Book', link: '/api/contact-book' },
                                { label: 'Encryption', link: '/api/encryption' },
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
                        { label: 'Customer Support Bot', link: '/use-cases/customer-support' },
                        { label: 'E-Commerce', link: '/use-cases/ecommerce' },
                        { label: 'Marketing Campaigns', link: '/use-cases/marketing' },
                        { label: 'Appointment Booking', link: '/use-cases/appointment-booking' },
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
            ],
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
