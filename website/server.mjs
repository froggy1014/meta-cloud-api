/** Serves the built site outside Vercel: the redirects of vercel.json first, then the files and routes of Astro. */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { pathToRegexp } from 'path-to-regexp';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler } = await import('./dist/server/entry.mjs');

const { redirects } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
const rules = redirects.map(({ source, destination, permanent, has = [] }) => {
    if (has.some(({ type }) => type !== 'host')) throw new Error(`Only "host" conditions are supported: ${source}`);
    const keys = [];
    // The options Vercel uses. Without "strict", /builder would match /builder/ and redirect to itself.
    const pattern = pathToRegexp(source, keys, { strict: true, sensitive: true });
    return { pattern, keys, destination, status: permanent ? 308 : 307, hosts: has.map(({ value }) => value) };
});

function redirect({ url, headers }) {
    const [path, ...query] = url.split('?');
    for (const { pattern, keys, destination, status, hosts } of rules) {
        const match = hosts.every((host) => host === headers.host) && pattern.exec(path);
        if (!match) continue;
        const values = Object.fromEntries(keys.map(({ name }, i) => [name, match[i + 1] ?? '']));
        const location = destination.replace(/:(\w+)/g, (_, name) => values[name]);
        return { status, location: [location, ...query].join('?') };
    }
}

const server = createServer((req, res) => {
    res.setHeader('strict-transport-security', 'max-age=63072000');
    const found = redirect(req);
    if (!found) return handler(req, res);
    res.writeHead(found.status, { location: found.location }).end();
});

server.listen(Number(process.env.PORT ?? 8080), () => console.log('Listening on', server.address().port));

// Kubernetes stops the container with SIGTERM: finish the open requests first.
process.on('SIGTERM', () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
});
