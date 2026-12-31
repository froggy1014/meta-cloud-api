#!/usr/bin/env node
// Check the translated docs pages and READMEs against their English originals.
//
// Usage: node scripts/check-translations.mjs [--accept [file...]]
//
// A translation must keep the code blocks, inline code, headings, components and links of its original, and its
// links must lead to pages and headings that exist. scripts/translations.json holds the hash of the original each
// translation was made from. When the original has changed since, the translation is reported as out of date and only
// its links are checked. That is a warning, so an English fix never waits for a translation, but an error for a
// translation this branch edits: it has to be brought up to date first. The branch is compared with TRANSLATIONS_BASE,
// or with where it left origin/main.
//
// --accept records the current originals for the given translations (all of them without a list), after updating them.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docs = 'website/src/content/docs';
const site = 'https://meta-cloud-api.site';
const siteLocales = ['es', 'pt-br', 'id', 'hi'];
// The API and type reference stay in English.
const translatedSections = ['getting-started', 'core-concepts', 'guides', 'webhooks', 'use-cases'];
const manifestFile = join(root, 'scripts/translations.json');

const read = (file) => readFileSync(join(root, file), 'utf8');
const hash = (file) => createHash('sha256').update(read(file)).digest('hex').slice(0, 12);

/** The files in a folder and its subfolders that end with a suffix, as paths from the root. */
function list(folder, suffix) {
    if (!existsSync(join(root, folder))) return [];
    return readdirSync(join(root, folder), { recursive: true })
        .filter((file) => file.endsWith(suffix))
        .map((file) => `${folder}/${file.replaceAll('\\', '/')}`);
}

/** Every translation as { file, source, locale }. READMEs in languages the site does not have get no locale. */
function translations() {
    const pages = siteLocales.flatMap((locale) =>
        list(`${docs}/${locale}`, '.mdx').map((file) => ({
            file,
            source: file.replace(`${docs}/${locale}/`, `${docs}/`),
            locale,
        })),
    );
    const readmes = list('docs/i18n', '.md').map((file) => {
        const code = file.match(/README\.(.+)\.md$/)[1].toLowerCase();
        return { file, source: 'README.md', locale: siteLocales.includes(code) ? code : undefined };
    });
    return [...pages, ...readmes].sort((a, b) => a.file.localeCompare(b.file));
}

/** Splits a page into its code blocks and the text around them. */
function parse(file) {
    const code = [];
    const text = [];
    let fence;
    // The language links and the note about the translation differ in every README.
    const body = read(file).replace(/<!-- languages -->[\s\S]*?<!-- \/languages -->/, '');
    for (const line of body.split('\n')) {
        const mark = line.match(/^\s*(`{3,})/)?.[1];
        if (!fence && mark) {
            fence = mark;
            code.push(line);
        } else if (fence) {
            code[code.length - 1] += `\n${line}`;
            if (mark && mark.length >= fence.length && line.trim() === mark) fence = undefined;
        } else {
            text.push(line);
        }
    }
    const prose = text.join('\n');
    return {
        code,
        inlineCode: [...prose.matchAll(/`[^`\n]+`/g)].map(([span]) => span),
        headings: text.filter((line) => /^#{1,6} /.test(line)),
        components: [...prose.replace(/`[^`\n]+`/g, '').matchAll(/<\/?[A-Z]\w*/g)].map(([tag]) => tag),
        links: [...prose.matchAll(/\]\(([^)\s]+)\)|\b(?:href|src)="([^"]+)"/g)].map((match) => match[1] ?? match[2]),
    };
}

/** The heading ids Astro gives a page. */
function anchors(file) {
    const seen = new Map();
    return parse(file).headings.map((line) => {
        const id = line
            .replace(/^#+ /, '')
            .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/[`*]/g, '')
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
            .replace(/ /g, '-');
        const count = seen.get(id) ?? 0;
        seen.set(id, count + 1);
        return count ? `${id}-${count}` : id;
    });
}

/** Where a link in a file leads: the page or path without its locale, and the docs file and heading behind it. */
function resolveLink(link, file, locale) {
    const [address, heading] = link.split('#');
    const path = address.split('?')[0];
    const local = path.startsWith(`${site}/`) ? path.slice(site.length) : path;
    if (!local) return { path: '', target: file, heading };
    if (/^[a-z]+:/.test(local)) return { path: address, external: true, heading };
    if (!local.startsWith('/')) return { path: relative(root, resolve(root, dirname(file), local)), relative: true, heading };
    const inLocale = Boolean(locale) && local.startsWith(`/${locale}/`);
    const english = inLocale ? local.slice(locale.length + 1) : local;
    const slug = english.replace(/^\/|\/$/g, '');
    const page = `${docs}/${slug}.mdx`;
    const translated = `${docs}/${locale}/${slug}.mdx`;
    const target = inLocale && existsSync(join(root, translated)) ? translated : page;
    return { path: english, slug, inLocale, target: existsSync(join(root, page)) ? target : undefined, heading };
}

/** A link in a form that is the same in the original and the translation: headings count by position. */
function normalize(link, file, locale) {
    const { path, target, heading } = resolveLink(link, file, locale);
    if (heading === undefined) return path;
    return `${path}#${target ? anchors(target).indexOf(decodeURIComponent(heading)) : heading}`;
}

/** Problems with the internal links of a translation: a page in the wrong language, or a missing page or heading. */
function linkProblems({ file, locale }, links) {
    const problems = [];
    for (const link of links) {
        const { path, slug, target, heading, inLocale, external, relative } = resolveLink(link, file, locale);
        if (external) continue;
        if (relative) {
            if (!existsSync(join(root, path))) problems.push(`missing file: ${link}`);
            continue;
        }
        // The home page, the builder and files such as the film have no docs page.
        if (!target && slug.includes('/') && !/\.\w+$/.test(slug)) problems.push(`missing page: ${link}`);
        if (target && path && locale && !inLocale) problems.push(`leaves the ${locale} site: ${link}`);
        if (target && heading && !anchors(target).includes(decodeURIComponent(heading))) {
            problems.push(`missing heading: ${link}`);
        }
    }
    return problems;
}

/** The files this branch changes, committed or not, new files included. Only a warning when the base is not known. */
function changedFiles() {
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
    try {
        const base = process.env.TRANSLATIONS_BASE || git('merge-base', 'origin/main', 'HEAD');
        const files = git('-c', 'core.quotePath=false', 'diff', '--name-only', base);
        const untracked = git('-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard');
        return new Set([...files.split('\n'), ...untracked.split('\n')]);
    } catch (error) {
        // CI names its base, so there a failure is a mistake in the workflow.
        if (process.env.TRANSLATIONS_BASE) throw error;
        console.warn('No origin/main to compare with, so edited translations that are out of date are only warnings.');
        console.warn('Fetch it, or set TRANSLATIONS_BASE to the commit this branch started from.');
        return new Set();
    }
}

/** What is only in one of two lists, as text. */
function difference(expected, actual) {
    const left = [...actual];
    const missing = expected.filter((item) => {
        const index = left.indexOf(item);
        if (index < 0) return true;
        left.splice(index, 1);
        return false;
    });
    return [...missing.map((item) => `missing ${item}`), ...left.map((item) => `extra ${item}`)];
}

function compare({ file, source, locale }) {
    const from = parse(source);
    const to = parse(file);
    const problems = [];
    const add = (what, list) => list.length && problems.push(`${what}: ${list.slice(0, 5).join(', ')}`);
    if (from.code.length !== to.code.length) {
        problems.push(`${to.code.length} code blocks, the original has ${from.code.length}`);
    } else {
        from.code.forEach((block, i) => {
            if (block !== to.code[i]) problems.push(`code block ${i + 1} differs from the original`);
        });
    }
    const levels = (headings) => headings.map((line) => line.match(/^#+/)[0]).join(' ');
    if (levels(from.headings) !== levels(to.headings)) problems.push('headings differ from the original');
    add('components', difference(from.components, to.components));
    add('inline code', difference(from.inlineCode, to.inlineCode));
    add(
        'links',
        difference(
            from.links.map((link) => normalize(link, source)),
            to.links.map((link) => normalize(link, file, locale)),
        ),
    );
    return problems;
}

const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {};
const all = translations();
const [flag, ...files] = process.argv.slice(2);
const accept = flag === '--accept';
let recorded = manifest;
const changed = changedFiles();

if (accept) {
    const accepted = files.map((file) => relative(root, resolve(file)));
    const unknown = accepted.filter((file) => !all.some((translation) => translation.file === file));
    if (unknown.length) {
        console.error(`not a translation: ${unknown.join(', ')}`);
        process.exit(2);
    }
    recorded = {};
    for (const { file, source } of all) {
        const update = accepted.length === 0 || accepted.includes(file);
        if (existsSync(join(root, source))) recorded[file] = update ? hash(source) : manifest[file];
    }
}

const ci = process.env.GITHUB_ACTIONS === 'true';
let failed = 0;
let outdated = 0;
const fail = (file, problem) => {
    failed++;
    console.error(ci ? `::error file=${file}::${problem}` : `error  ${file}: ${problem}`);
};
const warn = (file, problem) => {
    outdated++;
    console.warn(ci ? `::warning file=${file}::${problem}` : `warn   ${file}: ${problem}`);
};

for (const translation of all) {
    const { file, source } = translation;
    if (!existsSync(join(root, source))) {
        fail(file, `the original ${source} is gone`);
        continue;
    }
    for (const problem of linkProblems(translation, parse(file).links)) fail(file, problem);
    if (!recorded[file]) fail(file, 'not in scripts/translations.json, run pnpm docs:check-translations --accept');
    else if (recorded[file] !== hash(source) && changed.has(file))
        fail(file, `edited while out of date, bring it up to date with ${source} and run --accept ${file}`);
    else if (recorded[file] !== hash(source)) warn(file, `out of date, ${source} has changed`);
    else for (const problem of compare(translation)) fail(file, problem);
}
for (const file of Object.keys(recorded)) {
    if (!existsSync(join(root, file))) fail(file, 'is in scripts/translations.json but does not exist');
}
// The links between the READMEs are left out of the comparison above.
for (const file of ['README.md', ...all.filter(({ source }) => source === 'README.md').map((readme) => readme.file)]) {
    const links = read(file).match(/<!-- languages -->([\s\S]*?)<!-- \/languages -->/)?.[1] ?? '';
    for (const [, link] of links.matchAll(/href="([^"]+)"/g)) {
        if (!existsSync(resolve(root, dirname(file), link))) fail(file, `missing file: ${link}`);
    }
}
for (const section of translatedSections) {
    for (const source of list(`${docs}/${section}`, '.mdx')) {
        const missing = siteLocales.filter((locale) => !existsSync(join(root, source.replace(docs, `${docs}/${locale}`))));
        if (missing.length) warn(source, `no translation in ${missing.join(', ')}`);
    }
}
if (accept && !failed) writeFileSync(manifestFile, `${JSON.stringify(recorded, null, 4)}\n`);
if (accept && failed) console.error('scripts/translations.json was not changed');
console.log(`${all.length} translations: ${failed} errors, ${outdated} warnings`);
process.exit(failed ? 1 : 0);
