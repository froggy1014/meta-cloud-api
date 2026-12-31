#!/usr/bin/env node
// Type-check the code the website's template and Flow builder writes, against src/.
// Covers every starter, plus drafts that use every button, header and field.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flowCode, templateCode } from '../website/src/builder/code.ts';
import { checkFlow, emptyField, FIELD_KINDS, flowJson, hasOptions } from '../website/src/builder/flow.ts';
import { fromHash, toHash } from '../website/src/builder/share.ts';
import { flowStarters, templateStarters } from '../website/src/builder/starters.ts';
import { BUTTONS, checkTemplate, emptyButton, HEADERS } from '../website/src/builder/template.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.builder-code');
const problems = [];

const [{ draft: base }] = templateStarters;
const everyButton = BUTTONS.map(emptyButton).map((b) => (b.type === 'FLOW' ? { ...b, value: '1234' } : b));
const templates = [
    ...templateStarters.map(({ id, draft }) => [id, draft]),
    ...HEADERS.map((type) => [
        `header-${type}`,
        { ...base, header: { type, text: 'Order {{1}}' }, body: 'It\'s "here", {{1}}: {{2}}\nok', samples: { 1: "Ana's", 2: 'C:\\x' }, buttons: everyButton },
    ]),
];
const [{ draft: flow }] = flowStarters;
const flows = [
    ...flowStarters.map(({ id, draft }) => [id, draft]),
    ['optional-only', { ...flow, screens: [{ title: 'Ask', button: 'Send', fields: ['checkbox', 'optin'].map((kind) => ({ ...emptyField(kind), required: false })) }] }],
    [
        'every-live-field',
        {
            ...flow,
            screens: ['Start', 'Class', 'Between', 'End'].map((title, s) => ({
                title,
                button: 'Next',
                fields: Object.keys(FIELD_KINDS).map((kind) => ({
                    ...emptyField(kind),
                    ...(kind === 'radio' && { required: false }),
                    ...(s === 3 && { label: `Error message` }),
                    ...(hasOptions(kind) && s === 3 && { live: true }),
                })),
            })),
        },
    ],
    [
        'every-field',
        {
            ...flow,
            screens: ['예약', '2nd step', '2nd step'].map((title) => ({
                title,
                button: "Let's go",
                fields: Object.keys(FIELD_KINDS).map(emptyField),
            })),
        },
    ],
];

// What a compiler cannot see: each of these went wrong once.
const expect = (what, ok) => ok || problems.push(`expected ${what}`);
const paths = (list) => list.map(({ path }) => path);
const code = (tabs, id) => tabs.find((tab) => tab.id === id).code;
const plain = { ...base, body: 'Your order is ready.', header: { type: 'none', text: '' }, samples: {}, buttons: [] };
const field = (kind, label, required = true) => ({ ...emptyField(kind), label, required });
const oneScreen = (...fields) => ({ ...flow, screens: [{ title: 'Ask', button: 'Send', fields }] });

expect('a missing example for {{constructor}}', paths(checkTemplate({ ...plain, body: 'Hi {{constructor}}.' })).includes('samples.constructor'));
expect('text that looks like a handle to stay text', code(templateCode({ ...plain, body: '<HEADER_HANDLE>' }), 'create').includes("text: '<HEADER_HANDLE>'"));
expect('the handle in the header', code(templateCode({ ...plain, header: { type: 'image', text: '' } }), 'create').includes('header_handle: [handle]'));
const link = (sample) => ({ ...plain, buttons: [{ ...emptyButton('URL'), value: 'https://example.com/{{1}}', sample }] });
expect('a link example to need encoding', paths(checkTemplate(link('INV #204'))).includes('buttons.0.sample'));
expect('an encoded link example to pass', checkTemplate(link('INV%20%23204')).length === 0);
expect('six agreements to be too many', checkFlow(oneScreen(...Array(6).fill(emptyField('optin')))).length === 1);
expect('five agreements to pass', checkFlow(oneScreen(...Array(5).fill(emptyField('optin')))).length === 0);
expect('the reply to repeat the required answer', code(flowCode(oneScreen(field('input', 'Name', false), field('input', 'City'))), 'receive').includes('${answers.city}'));
expect('a fallback for an optional answer', code(flowCode(oneScreen(field('input', 'Name', false))), 'receive').includes("answers.name ? `Got it: ${answers.name}` : 'Got it.'"));
const live = flowStarters.find(({ id }) => id === 'live').draft;
expect('live choices without a screen before them to be refused', checkFlow({ ...live, screens: live.screens.slice(1) }).length === 1);
expect('live choices before the last screen to be refused', checkFlow({ ...live, screens: [...live.screens, flow.screens[0]] }).length === 1);
expect('a live Flow to route every screen', JSON.stringify(flowJson(live).routing_model) === '{"BOOK_A_CUT":["FREE_TIMES"],"FREE_TIMES":[]}');
expect('a plain Flow to need no server', !JSON.stringify(flowJson(flow)).includes('data_exchange') && !('data_api_version' in flowJson(flow)));
expect('an endpoint only for live choices', !flowCode(flow).some(({ id }) => id === 'endpoint'));
expect('signed webhooks only', code(flowCode(flow), 'receive').includes('verifyWebhookSignature: true'));
for (const shared of [...templates.map(([, draft]) => ({ mode: 'template', draft })), ...flows.map(([, draft]) => ({ mode: 'flow', draft }))]) {
    expect(`${shared.draft.name} to survive its link`, JSON.stringify(fromHash(toHash(shared))) === JSON.stringify(shared));
}
expect('a cut link to be reported', fromHash('#flow=eyJ') === 'broken');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [kind, drafts, write, check] of [
    ['template', templates, templateCode, checkTemplate],
    ['flow', flows, flowCode, checkFlow],
]) {
    for (const [id, draft] of drafts) {
        for (const { path, message } of check(draft)) problems.push(`${kind} ${id}: ${path}: ${message}`);
        for (const tab of write(draft)) writeFileSync(join(out, `${kind}-${id}-${tab.id}.${tab.lang}`), `${tab.code}\n`);
    }
}
writeFileSync(
    join(out, 'tsconfig.json'),
    JSON.stringify({
        extends: '../tsconfig.json',
        compilerOptions: {
            noEmit: true,
            rootDir: '..',
            module: 'ESNext',
            moduleDetection: 'force',
            declaration: false,
            declarationMap: false,
            paths: {
                'meta-cloud-api': ['../src/index.ts'],
                '@core/*': ['../src/core/*'],
                '@api/*': ['../src/api/*'],
                '@shared/*': ['../src/shared/*'],
            },
        },
        include: ['*.ts'],
    }),
);
try {
    execFileSync(join(root, 'node_modules/.bin/tsc'), ['-p', out], { stdio: 'pipe', cwd: root });
} catch (error) {
    problems.push(error.stdout.toString());
}
if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
rmSync(out, { recursive: true, force: true });
console.log(`Builder code type-checks: ${templates.length} templates, ${flows.length} Flows.`);
