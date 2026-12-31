#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.ts';

// stdout carries the protocol, and the SDK prints a banner with console.log.
console.log = console.error;

const server = createServer();
await server.connect(new StdioServerTransport());
// The client is gone: stop waiting for an answer, so the process can end.
process.stdin.once('end', () => server.close());
