#!/usr/bin/env node
// Type-check the ```typescript / ```ts code blocks of selected docs pages against src/.
//
// Usage: node scripts/check-doc-snippets.mjs [--api-only] <file.mdx> [more.mdx...]
//
// Each block is written to its own module under .doc-snippets/ and compiled with
// `tsc --noEmit`, with `meta-cloud-api` resolved to src/index.ts. Blocks must be
// self-contained (imports included). Blocks in other languages (```js, ```bash) are
// ignored, which is how "before" code for other libraries is kept out of the check.
//
// --api-only accepts fragments: commonly omitted names (client, whatsapp, ...) are
// declared as SDK instances, unparseable blocks are skipped (and listed), and only
// errors that mean the docs disagree with the SDK's API are reported. Output goes to
// .doc-snippets-api/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const apiOnly = args.includes('--api-only');
const files = args.filter((arg) => arg !== '--api-only');
if (files.length === 0) {
    console.error('usage: node scripts/check-doc-snippets.mjs [--api-only] <file.mdx> [...]');
    process.exit(2);
}

// Errors that mean a snippet disagrees with the SDK: unknown member, property or
// export, wrong argument or payload shape.
const API_ERROR_CODES = new Set([
    2305, 2322, 2339, 2345, 2353, 2551, 2554, 2561, 2614, 2724, 2739, 2740, 2741, 2769, 2820,
]);
const handlerType = (factory) => `ReturnType<typeof import('meta-cloud-api').${factory}>`;
// Names fragments use without declaring them.
const AMBIENT = {
    // Without this, the DOM's global `status: string` types a fragment's `status`.
    status: 'any',
    client: "import('meta-cloud-api').WhatsApp",
    whatsapp: "import('meta-cloud-api').WhatsApp",
    wa: "import('meta-cloud-api').WhatsApp",
    // The docs use `Whatsapp` for a webhook handler: `Whatsapp.processor.onText(...)`.
    Whatsapp: handlerType('fetchWebhookHandler'),
    whatsappClient: "import('meta-cloud-api').WhatsApp",
    supportClient: "import('meta-cloud-api').WhatsApp",
    salesClient: "import('meta-cloud-api').WhatsApp",
    oldClient: "import('meta-cloud-api').WhatsApp",
    newClient: "import('meta-cloud-api').WhatsApp",
    processor: "import('meta-cloud-api').WebhookProcessor",
    webhookProcessor: "import('meta-cloud-api').WebhookProcessor",
};

// SDK values fragments use without importing them: they are imported so their use is checked.
const AUTO_IMPORTS = ['WhatsApp', 'WebhookProcessor', ...sdkFactoriesAndEnums()];

function sdkFactoriesAndEnums() {
    const sources = ['src/types/enums.ts', 'src/api/flow/types/common.ts'];
    const enums = sources.flatMap((path) =>
        [...readFileSync(join(root, path), 'utf8').matchAll(/^export enum (\w+)/gm)].map((m) => m[1]),
    );
    const frameworks = ['express', 'fastify', 'fetch', 'hono', 'nextjsApp', 'nextjsPages'];
    return [...enums, 'toNodeHandler', ...frameworks.map((name) => `${name}WebhookHandler`)];
}

/** Declare the AMBIENT names a fragment leaves undeclared (or imports from a local file). */
function addAmbientDeclarations(code, fileTypes) {
    // A later fragment on the same page reuses the handler an earlier one created.
    // A page that shows several frameworks leaves the name ambiguous, so it is `any` from there on.
    for (const [, name, factory] of code.matchAll(/\bconst (\w+) = (\w+WebhookHandler)\(/g)) {
        if (!Object.hasOwn(AMBIENT, name)) continue;
        const type = handlerType(factory);
        fileTypes[name] = fileTypes[name] && fileTypes[name] !== type ? 'any' : type;
    }
    const source = ts.createSourceFile('snippet.ts', code, ts.ScriptTarget.Latest, true);
    const declared = new Set();
    const replaced = [];
    const addBinding = (name) => {
        if (ts.isIdentifier(name)) declared.add(name.text);
        else for (const element of name.elements) if (ts.isBindingElement(element)) addBinding(element.name);
    };
    for (const statement of source.statements) {
        if (ts.isImportDeclaration(statement)) {
            const clause = statement.importClause;
            const bindings = clause?.namedBindings;
            const names = [
                clause?.name,
                ...(bindings ? (ts.isNamedImports(bindings) ? bindings.elements.map((e) => e.name) : [bindings.name]) : []),
            ].filter(Boolean);
            // `import { client } from './client'` would type client as any and hide misuse.
            const local = /^(\.|@\/|~\/)/.test(statement.moduleSpecifier.text);
            if (local && names.length > 0 && names.every((n) => Object.hasOwn(AMBIENT, n.text))) {
                replaced.push(statement);
            } else {
                for (const name of names) declared.add(name.text);
            }
        } else if (ts.isVariableStatement(statement)) {
            for (const declaration of statement.declarationList.declarations) addBinding(declaration.name);
        } else if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name) {
            declared.add(statement.name.text);
        }
    }

    let result = code;
    for (const statement of replaced.reverse()) {
        const start = statement.getStart(source);
        const blank = result.slice(start, statement.end).replace(/[^\n]/g, ' ');
        result = result.slice(0, start) + blank + result.slice(statement.end);
    }
    const declarations = Object.entries(AMBIENT)
        .filter(([name]) => !declared.has(name) && new RegExp(`\\b${name}\\b`).test(result))
        .map(([name, type]) => `declare const ${name}: ${fileTypes[name] ?? type};`);
    const imports = AUTO_IMPORTS.filter((name) => !declared.has(name) && new RegExp(`\\b${name}\\b`).test(result)).map(
        (name) =>
            name === 'WhatsApp'
                ? "import WhatsApp from 'meta-cloud-api';"
                : `import { ${name} } from 'meta-cloud-api';`,
    );
    return `${result}\n${[...imports, ...declarations].join('\n')}\nexport {};\n`;
}

/** Fragments that already did not parse when this check was added. Lower it when one is fixed. */
const MAX_SKIPPED = 53;

const outDir = join(root, apiOnly ? '.doc-snippets-api' : '.doc-snippets');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const fence = /^([ \t]*)```(typescript|ts)\b[^\n]*\n([\s\S]*?)^\1```[ \t]*$/gm;
const sources = [];
const locations = new Map();

for (const file of files) {
    const abs = resolve(file);
    const text = readFileSync(abs, 'utf8');
    const fileTypes = {};
    for (const match of text.matchAll(fence)) {
        const indent = match[1] ?? '';
        const line = text.slice(0, match.index).split('\n').length;
        const code = (match[3] ?? '')
            .split('\n')
            .map((l) => (l.startsWith(indent) ? l.slice(indent.length) : l))
            .join('\n');
        const name = `${relative(root, abs).replace(/[^a-zA-Z0-9]+/g, '_')}_L${line}.ts`;
        const body = apiOnly ? addAmbientDeclarations(code, fileTypes) : code;
        writeFileSync(join(outDir, name), `// ${relative(root, abs)}:${line}\n${body}`);
        sources.push(name);
        locations.set(name, `${relative(root, abs)}:${line}`);
    }
}

if (sources.length === 0) {
    console.error('No typescript blocks found.');
    process.exit(1);
}

writeFileSync(
    join(outDir, 'tsconfig.json'),
    JSON.stringify(
        {
            extends: '../tsconfig.json',
            compilerOptions: {
                noEmit: true,
                rootDir: '..',
                module: 'ESNext',
                declaration: false,
                declarationMap: false,
                paths: {
                    'meta-cloud-api': ['../src/index.ts'],
                    'meta-cloud-api/testing': ['../src/testing/index.ts'],
                    '@core/*': ['../src/core/*'],
                    '@api/*': ['../src/api/*'],
                    '@shared/*': ['../src/shared/*'],
                    ...(apiOnly && {
                        'meta-cloud-api/types': ['../src/types/index.ts'],
                        'meta-cloud-api/enums': ['../src/types/enums.ts'],
                        'meta-cloud-api/utils': ['../src/utils/index.ts'],
                    }),
                },
            },
            include: sources,
        },
        null,
        4,
    ),
);

if (apiOnly) {
    checkApiUsage();
} else {
    typeCheck();
}

function checkApiUsage() {
    const configPath = join(outDir, 'tsconfig.json');
    const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(config, ts.sys, outDir);
    const program = ts.createProgram(parsed.fileNames, parsed.options);

    const skipped = [];
    const failures = [];
    for (const name of sources) {
        const sourceFile = program.getSourceFile(join(outDir, name));
        if (!sourceFile) throw new Error(`Snippet missing from program: ${name}`);
        if (program.getSyntacticDiagnostics(sourceFile).length > 0) {
            skipped.push(locations.get(name));
            continue;
        }
        for (const diagnostic of program.getSemanticDiagnostics(sourceFile)) {
            const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n  ');
            // A meta-cloud-api subpath that does not resolve does not exist.
            const badSubpath = diagnostic.code === 2307 && message.includes("'meta-cloud-api");
            if (!API_ERROR_CODES.has(diagnostic.code) && !badSubpath) continue;
            const [file, startLine] = locations.get(name).split(':');
            const { line } = sourceFile.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
            // Line 0 of the module is the location comment; line 1 follows the opening fence.
            failures.push(`${file}:${Number(startLine) + line} TS${diagnostic.code}: ${message}`);
        }
    }

    const checked = sources.length - skipped.length;
    console.log(`Checked ${checked} snippet(s) from ${files.length} file(s), skipped ${skipped.length} unparseable.`);
    for (const location of skipped) console.log(`  skipped ${location}`);
    if (skipped.length > MAX_SKIPPED) {
        console.error(`\nMore than ${MAX_SKIPPED} blocks do not parse. Fix the new one, or mark it as another language.`);
        process.exit(1);
    }
    if (checked === 0) {
        console.error('Nothing was checked.');
        process.exit(1);
    }
    if (failures.length > 0) {
        console.error(`\n${failures.join('\n')}\n\n${failures.length} API mismatch(es).`);
        process.exit(1);
    }
    console.log('No API mismatches.');
}

function typeCheck() {
    console.log(`Type-checking ${sources.length} snippet(s) from ${files.length} file(s)...`);
    try {
        execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', join(outDir, 'tsconfig.json')], {
            stdio: 'inherit',
            cwd: root,
        });
        console.log('All snippets type-check.');
    } catch {
        console.error('\nSnippet type check failed. Each file in .doc-snippets/ starts with its source location.');
        process.exit(1);
    }
}
