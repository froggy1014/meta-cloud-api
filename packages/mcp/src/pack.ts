/** Links of the hosted server, which keeps nothing: the draft itself, compressed, is the last part of the path. */
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { fromHash, type Shared, toHash } from '../../../website/src/builder/share.ts';

const SHORT = 'https://meta-cloud-api.site/d/';
/** More than any draft that passes the checks, and little enough that a crafted link cannot fill the memory. */
const MAX_BYTES = 256 * 1024;

export const shortLink = (shared: Shared) =>
    SHORT + deflateRawSync(JSON.stringify(shared), { level: 9 }).toString('base64url');

/** The hash the builder opens, or null when the code is damaged. */
export function unpack(code: string): string | null {
    try {
        const json = inflateRawSync(Buffer.from(code, 'base64url'), { maxOutputLength: MAX_BYTES }).toString();
        const hash = toHash(JSON.parse(json) as Shared);
        // Reads every value, so a crafted link cannot carry anything but a draft.
        const shared = fromHash(hash);
        return shared && shared !== 'broken' ? toHash(shared) : null;
    } catch {
        return null;
    }
}
