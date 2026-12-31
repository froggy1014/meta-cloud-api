/** Covers the redirects and refusals of the sign-in pages too, not only the pages. */
import { defineMiddleware } from 'astro:middleware';
import { protect } from './lib/account.ts';

export const onRequest = defineMiddleware(async ({ url }, next) => {
    const response = await next();
    if (/^\/(account|oauth)(\/|$)/.test(url.pathname)) protect(response.headers);
    return response;
});
