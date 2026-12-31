import { expect, it } from 'vitest';
import { toTurns } from '../lib/claude';
import type { Message } from '../lib/types';

const message = (from: Message['from'], type: string, body: object): Message => ({ id: '', at: 0, from, type, body });

it('starts with the customer, joins messages of one side and skips reactions', () => {
    expect(
        toTurns([
            message('business', 'text', { body: 'Old answer' }),
            message('customer', 'text', { body: 'Hi' }),
            message('customer', 'reaction', { emoji: '👍', message_id: 'x' }),
            message('customer', 'image', { id: '1' }),
            message('business', 'interactive', { type: 'list', body: { text: 'Pick one' } }),
        ]),
    ).toEqual([
        { role: 'user', content: 'Hi\n📷 Photo' },
        { role: 'assistant', content: 'Pick one' },
    ]);
});
