#!/usr/bin/env node
// Type-check the code the website's template and Flow builder writes, against src/.
// Covers every starter, plus drafts that use every button, header and field.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flowCode, templateCode } from '../website/src/builder/code.ts';
import { checkFlow, emptyField, FIELD_KINDS } from '../website/src/builder/flow.ts';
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
