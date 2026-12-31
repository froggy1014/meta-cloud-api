#!/usr/bin/env node
// Starts the built server the way a client does: stdout may carry nothing but the protocol.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('../dist/index.mjs', import.meta.url))],
    env: { ...process.env, CLOUD_API_ACCESS_TOKEN: 'x', WA_BUSINESS_ACCOUNT_ID: '1' },
    stderr: 'ignore',
});
const client = new Client({ name: 'smoke', version: '1' }, { capabilities: { elicitation: {} } });
let answer = async () => ({ action: 'cancel' });
client.setRequestHandler(ElicitRequestSchema, () => answer());
const noise = [];
client.onerror = (error) => noise.push(error);
await client.connect(transport);
const { tools } = await client.listTools();
assert.equal(tools.length, 11);
const call = async (name, args) => (await client.callTool({ name, arguments: args })).content[0].text;
await call('design_template', { name: 'hi', category: 'UTILITY', language: 'en_US', body: 'Your order is ready.' });
// Creates the SDK client, which prints a banner.
assert.match(await call('submit_template', { draft: 'hi' }), /Nothing was sent yet/);
assert.deepEqual(noise, []);

// The client leaves while a question is open. close() would kill the process after 2 s, so see that it left before.
const asked = new Promise((resolve) => {
    answer = () => new Promise(() => resolve());
});
call('submit_template', { draft: 'hi' }).catch(() => {});
await asked;
const start = Date.now();
await client.close();
assert.ok(Date.now() - start < 1500, 'the server kept running after its client left');
console.log(`Server answers over stdio: ${tools.length} tools.`);
