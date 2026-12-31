/** Tells an agent where people sign in. */
import type { APIRoute } from 'astro';
import { metadata } from '../../../../../../packages/mcp/src/login/server.ts';

export const prerender = false;

export const GET: APIRoute = () => metadata();
