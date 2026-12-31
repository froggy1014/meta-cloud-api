#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.ts';

// stdout carries the protocol, and the SDK prints a banner with console.log.
console.log = console.error;

await createServer().connect(new StdioServerTransport());
