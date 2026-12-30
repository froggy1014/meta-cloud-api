import { describe, expect, it } from 'vitest';
import { MessageTypesEnum } from '../../../../types/enums';
import type { InteractiveProductMessage } from '../../types/message';
import { extractMessageText } from '../extractMessageText';
import { getInteractiveReply, isProductMessage } from '../messageHelpers';

describe('incoming product messages', () => {
    const message: InteractiveProductMessage = {
        from: '16505551234',
        id: 'wamid.product',
        timestamp: '1750025136',
        type: MessageTypesEnum.Interactive,
        interactive: {
            type: 'product',
            product: {
                retailer_id: '2lc20305pt',
                title: 'Classic T-Shirt',
                description: '100% cotton, unisex fit',
                currency_code: 'USD',
                price_amount: 1000,
                sale_price_amount: 800,
                url: 'https://example.com/products/classic-t-shirt',
            },
        },
    };

    it('is recognized and uses the product title as display text', () => {
        expect(isProductMessage(message)).toBe(true);
        expect(extractMessageText(message)).toBe('Classic T-Shirt');
    });

    it('accepts BSUID sender metadata on product messages', () => {
        const bsuidMessage: InteractiveProductMessage = {
            ...message,
            from_user_id: 'US.13491208655302741918',
        };
        expect(isProductMessage(bsuidMessage)).toBe(true);
        expect(bsuidMessage.from_user_id).toBe('US.13491208655302741918');
    });

    it('falls back to [Product] when title is empty', () => {
        const emptyTitle: InteractiveProductMessage = {
            ...message,
            interactive: {
                type: 'product',
                product: { ...message.interactive.product, title: '' },
            },
        };
        expect(extractMessageText(emptyTitle)).toBe('[Product]');
    });

    it('is not treated as a reply', () => {
        expect(getInteractiveReply(message)).toBeNull();
    });
});
