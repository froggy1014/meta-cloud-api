// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/

// Endpoints:
// - GET /{PHONE_NUMBER_ID}/contact_book?messaging_product=whatsapp&bsuid={BSUID}
// - DELETE /{PHONE_NUMBER_ID}/contact_book?messaging_product=whatsapp&bsuid={BSUID}

import { WHATSAPP_MESSAGING_PRODUCT } from '../../config/defaults';
import { BaseAPI } from '../../types/base';
import { HttpMethodsEnum, WabaConfigEnum } from '../../types/enums';
import { WhatsAppValidationError } from '../../utils/isMetaError';
import { objectToQueryString } from '../../utils/objectToQueryString';

import type * as contactBook from './types/contactBook';

/**
 * API for the Meta-hosted contact book.
 *
 * The contact book pairs a WhatsApp user's phone number with their
 * business-scoped user ID (BSUID). Meta populates it automatically: any message
 * or call between a business phone number in your portfolio and a user stores
 * that pairing, which is why webhooks keep including the phone number even after
 * the user adopts a username. It is scoped to the business portfolio, not to a
 * single phone number, and only captures interactions from early April 2026
 * onward — there is no historical backfill.
 *
 * Endpoints covered:
 * - `GET /{PHONE_NUMBER_ID}/contact_book` - Check whether a user has a contact book entry
 * - `DELETE /{PHONE_NUMBER_ID}/contact_book` - Delete a user's contact book entry
 *
 * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/
 */
export default class ContactBookApi extends BaseAPI implements contactBook.ContactBookClass {
    private readonly endpoint = 'contact_book';

    /**
     * Check whether a phone number is stored in your contact book for a user.
     *
     * Read-only: the phone number itself is never returned. `present` is `false`
     * whenever there is no entry, including for a BSUID that is no longer valid
     * (it is regenerated when the user changes their phone number) or that belongs
     * to another business portfolio.
     *
     * @param params - Check parameters.
     * @param params.bsuid - BSUID to check (e.g. "US.13491208655302741918"). Parent BSUIDs
     *   ("US.ENT....") are not supported; Meta rejects them with an error.
     * @returns Response whose `contacts` array holds a single `{ bsuid, present }` entry.
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/#check-a-contact-book-entry
     *
     * @example
     * ```typescript
     * const result = await client.contactBook.checkEntry({ bsuid: 'US.13491208655302741918' });
     * console.log(result.contacts[0]?.present);
     * ```
     */
    async checkEntry(
        params: contactBook.CheckContactBookEntryParams,
    ): Promise<contactBook.CheckContactBookEntryResponse> {
        if (!params?.bsuid) {
            throw new WhatsAppValidationError('"bsuid" is required to check a contact book entry.');
        }

        const query = objectToQueryString({
            messaging_product: WHATSAPP_MESSAGING_PRODUCT,
            bsuid: params.bsuid,
        });

        return await this.sendJson<contactBook.CheckContactBookEntryResponse>(
            HttpMethodsEnum.Get,
            `${this.config[WabaConfigEnum.PhoneNumberId]}/${this.endpoint}${query}`,
            this.config[WabaConfigEnum.RequestTimeout],
        );
    }

    /**
     * Delete a user's entry from your contact book.
     *
     * Once deleted, the user's phone number and BSUID are no longer included in
     * webhook payloads for any business phone number in the portfolio — unless
     * the number is still in the 30-day cache, or a new interaction recreates the
     * entry.
     *
     * Unknown, malformed, and other-portfolio BSUIDs no longer raise an API error
     * (changed August 25, 2026): the request resolves with `deleted: false`, so
     * check that flag instead of relying on a thrown error to detect a miss.
     *
     * @param params - Delete parameters.
     * @param params.bsuid - BSUID of the entry to delete (e.g. "US.13491208655302741918").
     * @returns Response reporting whether the entry was deleted (`deleted: false` when no entry matched).
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/
     *
     * @example
     * ```typescript
     * const result = await client.contactBook.deleteEntry({ bsuid: 'US.13491208655302741918' });
     * // true when an entry was removed, false when the BSUID had no entry in the portfolio
     * console.log(result.deleted);
     * ```
     */
    async deleteEntry(
        params: contactBook.DeleteContactBookEntryParams,
    ): Promise<contactBook.DeleteContactBookEntryResponse> {
        if (!params?.bsuid) {
            throw new WhatsAppValidationError('"bsuid" is required to delete a contact book entry.');
        }

        const query = objectToQueryString({
            messaging_product: WHATSAPP_MESSAGING_PRODUCT,
            bsuid: params.bsuid,
        });

        return await this.sendJson<contactBook.DeleteContactBookEntryResponse>(
            HttpMethodsEnum.Delete,
            `${this.config[WabaConfigEnum.PhoneNumberId]}/${this.endpoint}${query}`,
            this.config[WabaConfigEnum.RequestTimeout],
        );
    }
}
