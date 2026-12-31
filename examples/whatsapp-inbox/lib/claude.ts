import Anthropic from '@anthropic-ai/sdk';
import { business } from './business';
import { previewOf } from './preview';
import type { Message } from './types';

const DEFAULT_MODEL = 'claude-sonnet-5-5';

export const hasClaude = Boolean(process.env.ANTHROPIC_API_KEY);
const client = hasClaude ? new Anthropic() : undefined;
const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;

const system = `You answer customers of ${business.name}, ${business.about}, on WhatsApp.

What you know:
${business.topics.map(({ title, answer }) => `- ${title}: ${answer}`).join('\n')}

- Reply in the customer's language.
- Keep it to a few sentences. WhatsApp shows plain text, *bold* and _italic_ only.
- If you do not know something, say so and offer to pass the question to a person: they only have to write "person".
- Never ask for passwords or card numbers.`;

/** The chat as Claude expects it: starts with the customer, and the two sides take turns. */
export function toTurns(messages: Message[]) {
    const turns: { role: 'user' | 'assistant'; content: string }[] = [];
    for (const message of messages.slice(-20)) {
        const content = message.type === 'reaction' ? '' : previewLong(message);
        if (!content) continue;
        const role = message.from === 'customer' ? 'user' : 'assistant';
        const last = turns.at(-1);
        if (last?.role === role) last.content += `\n${content}`;
        else if (turns.length || role === 'user') turns.push({ role, content });
    }
    return turns;
}
const previewLong = (message: Message) => (message.type === 'text' ? message.body.body : previewOf(message));

/** `undefined` without an API key, or when Claude has no answer: the bot shows its menu. */
export async function askClaude(messages: Message[]): Promise<string | undefined> {
    if (!client) return undefined;
    const response = await client.messages.create({
        model,
        max_tokens: 1024,
        system,
        messages: toTurns(messages),
        // Tuned for the default model: chat needs quick answers, not deep reasoning.
        ...(model === DEFAULT_MODEL && { output_config: { effort: 'low' as const } }),
    });
    if (response.stop_reason === 'refusal') return undefined;
    const text = response.content
        .flatMap((block) => (block.type === 'text' ? [block.text] : []))
        .join('')
        .trim();
    // WhatsApp refuses longer texts.
    return text.slice(0, 4096) || undefined;
}
