import { readFileSync } from 'node:fs';
import { defineConfig } from 'tsdown';

const { version } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')) as { version: string };

// The drafts, their checks and the generated code are the website builder's own modules, bundled in.
export default defineConfig({
    entry: ['src/index.ts'],
    format: ['esm'],
    platform: 'node',
    target: 'node20',
    dts: false,
    clean: true,
    fixedExtension: true,
    define: { __VERSION__: JSON.stringify(version) },
});
