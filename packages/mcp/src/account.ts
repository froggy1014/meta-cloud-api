/** The user's own WhatsApp account: credentials, the client, and uploads of sample files. */
import { constants, readFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { parseEnv } from 'node:util';
import WhatsApp, { WhatsAppApiError } from 'meta-cloud-api';

export const NAMES = {
    accessToken: 'CLOUD_API_ACCESS_TOKEN',
    businessAcctId: 'WA_BUSINESS_ACCOUNT_ID',
    phoneNumberId: 'WA_PHONE_NUMBER_ID',
} as const;
type Name = keyof typeof NAMES;

const project = () => process.env.CLAUDE_PROJECT_DIR || process.cwd();

/** Reads the environment, then the project's .env files. Read on every call, so a new token works at once. */
export function credentials(): Record<Name, string> & { apiVersion?: string } {
    const files = ['.env.local', '.env'].map((file) => {
        try {
            return parseEnv(readFileSync(join(project(), file), 'utf8'));
        } catch {
            return {};
        }
    });
    // A copied sample file still holds values like <YOUR_CLOUD_API_VERSION>, which count as not filled in.
    const read = (name: string) =>
        [process.env, ...files].map((env) => env[name]).find((value) => value && !/^<.*>$/.test(value)) ?? '';
    return {
        accessToken: read(NAMES.accessToken),
        businessAcctId: read(NAMES.businessAcctId),
        phoneNumberId: read(NAMES.phoneNumberId),
        apiVersion: read('CLOUD_API_VERSION') || undefined,
    };
}

export function client(...needs: Name[]): WhatsApp {
    const found = credentials();
    const missing = needs.filter((name) => !found[name]).map((name) => NAMES[name]);
    if (missing.length) {
        throw new Error(
            `Missing ${missing.join(', ')}. The user adds it to .env.local in ${project()} themselves, from App Dashboard > WhatsApp > API Setup. Do not ask for a token in the chat. Designing drafts needs no account.`,
        );
    }
    // Both end up in request paths, where a whole URL would send the token to another host.
    const wrong = (['businessAcctId', 'phoneNumberId'] as const).filter((name) => /\D/.test(found[name]));
    if (wrong.length) throw new Error(`${wrong.map((name) => NAMES[name]).join(' and ')} must be digits only`);
    if (found.apiVersion && !/^v\d+\.\d+$/.test(found.apiVersion)) {
        throw new Error('CLOUD_API_VERSION must look like v23.0');
    }
    return new WhatsApp({ ...found, phoneNumberId: Number(found.phoneNumberId) });
}

const FILES: Record<string, [header: string, type: string]> = {
    '.jpg': ['image', 'image/jpeg'],
    '.jpeg': ['image', 'image/jpeg'],
    '.png': ['image', 'image/png'],
    '.mp4': ['video', 'video/mp4'],
    '.pdf': ['document', 'application/pdf'],
};

/** What Meta accepts for each header, in MB. */
const MAX_MB: Record<string, number> = { image: 5, video: 16, document: 100 };

export async function sampleFile(header: string, path: string) {
    const file = resolve(project(), path);
    const [kind, type] = FILES[extname(file).toLowerCase()] ?? [];
    if (!type || kind !== header)
        throw new Error(`An ${header} header takes a jpg, png, mp4 or pdf file that matches it`);
    const limit = MAX_MB[header] * 1024 * 1024;
    // Not blocking, so that a pipe is refused instead of waited for.
    const handle = await open(file, constants.O_RDONLY | constants.O_NONBLOCK);
    try {
        const info = await handle.stat();
        if (!info.isFile()) throw new Error(`${file} is not a file`);
        if (info.size > limit) throw new Error(`Meta takes ${header} files up to ${MAX_MB[header]} MB`);
        const { buffer, bytesRead } = await handle.read(Buffer.alloc(info.size), 0, info.size, 0);
        if (bytesRead !== info.size) throw new Error(`${file} changed while it was read`);
        return { path: file, type, bytes: buffer };
    } finally {
        await handle.close();
    }
}

/**
 * Uploads the sample file of a header and returns its handle.
 * Docs: https://developers.facebook.com/docs/graph-api/guides/upload
 */
export async function uploadSample(wa: WhatsApp, file: Awaited<ReturnType<typeof sampleFile>>): Promise<string> {
    const accessToken = wa.config.CLOUD_API_ACCESS_TOKEN;
    const graph = async (path: string, init: RequestInit = {}) => {
        const response = await fetch(`https://graph.facebook.com/${path}`, {
            ...init,
            headers: { ...init.headers, authorization: `OAuth ${accessToken}` },
        });
        const body = (await response.json()) as { id?: string; h?: string; error?: { message: string } };
        if (!response.ok)
            throw new Error(`The sample file was not uploaded: ${body.error?.message ?? response.status}`);
        return body;
    };
    const version = wa.config.CLOUD_API_VERSION;
    const { id: app } = await graph(`${version}/app`);
    const query = new URLSearchParams({
        file_name: `sample${extname(file.path).toLowerCase()}`,
        file_length: String(file.bytes.length),
        file_type: file.type,
    });
    const { id: session } = await graph(`${version}/${app}/uploads?${query}`, { method: 'POST' });
    const { h } = await graph(`${version}/${session}`, {
        method: 'POST',
        headers: { file_offset: '0' },
        body: new Uint8Array(file.bytes),
    });
    if (!h) throw new Error('Meta did not return a handle for the sample file');
    return h;
}

/** The Flow JSON that Meta holds, which publishing makes final. */
export async function storedFlow(wa: WhatsApp, flowId: string): Promise<string> {
    const { data } = await wa.flows.listAssets(flowId);
    const url = data.find(({ asset_type }) => asset_type === 'FLOW_JSON')?.download_url;
    const response = url ? await fetch(url) : undefined;
    if (!response?.ok) {
        throw new Error(
            'The content of this Flow could not be read, so it cannot be shown for approval. Publish it in WhatsApp Manager.',
        );
    }
    return response.text();
}

/** What went wrong, in Meta's own words where there are any. */
export function explain(error: unknown): string {
    if (error instanceof WhatsAppApiError) {
        const meta = error.error as typeof error.error & { error_user_title?: string; error_user_msg?: string };
        const details = [meta.error_user_title, meta.error_user_msg, meta.error_data?.details].filter(Boolean);
        return `Meta answered ${meta.code}: ${[meta.message, ...details].join('. ')}`;
    }
    return error instanceof Error ? error.message : String(error);
}
