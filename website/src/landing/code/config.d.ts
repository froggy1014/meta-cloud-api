declare const config: import('meta-cloud-api').WhatsAppConfig;
declare module 'fastify-raw-body';
declare function configFrom(env: Env): import('meta-cloud-api').WhatsAppConfig;

// The runtimes' own globals, as far as the samples use them.
interface Env {
    CLOUD_API_ACCESS_TOKEN: string;
}
type FetchHandler = (request: Request) => Promise<Response>;
declare const Bun: { serve(options: { routes: Record<string, FetchHandler> }): void };
declare const Deno: { serve(handler: FetchHandler): void };
declare module 'npm:meta-cloud-api' {
    export * from 'meta-cloud-api';
}
declare module '@sveltejs/kit' {
    export interface RequestEvent {
        request: Request;
    }
}
