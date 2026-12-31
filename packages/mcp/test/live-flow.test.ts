import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import * as sdk from '../../../src/index.ts';
import { createFlowRequest, generateFlowKeyPair } from '../../../src/testing/index.ts';
import { flowCode } from '../../../website/src/builder/code.ts';
import type { FlowDraft } from '../../../website/src/builder/flow.ts';
import { flowStarters } from '../../../website/src/builder/starters.ts';

const live = flowStarters.find(({ id }) => id === 'live')?.draft as FlowDraft;
const SECRET = 'app-secret';

/** Runs the endpoint the builder writes, and talks to it encrypted and signed as Meta does. */
async function run(draft: FlowDraft, edit = (code: string) => code) {
    const { publicPem, privatePem } = await generateFlowKeyPair();
    const env = {
        CLOUD_API_ACCESS_TOKEN: 'token',
        WA_PHONE_NUMBER_ID: '555',
        M4D_APP_SECRET: SECRET,
        FLOW_API_PRIVATE_PEM: privatePem,
        FLOW_API_PASSPHRASE: '',
    };
    const source = edit(flowCode(draft).find(({ id }) => id === 'endpoint')?.code ?? '');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const route = {} as { POST: (request: Request) => Promise<Response> };
    new Function('require', 'exports', 'process', outputText)(() => sdk, route, { env });
    return async (screen: string, data: object, appSecret = SECRET) => {
        const sent = await createFlowRequest(
            { screen, data: data as Record<string, unknown>, flow_token: 'ana' },
            { publicKey: publicPem, appSecret },
        );
        const response = await route.POST(sent.request);
        return response.ok ? sent.decryptResponse(response) : response.status;
    };
}

describe('the endpoint of a Flow with live choices', () => {
    const first = { date: '2027-01-08', barber: 'mina' };

    it('fills the next screen, then finishes with every answer', async () => {
        const send = await run(live);
        expect(await send('BOOK_A_CUT', first)).toEqual({
            screen: 'FREE_TIMES',
            data: {
                time: [
                    { id: '10_00', title: '10:00' },
                    { id: '11_30', title: '11:30' },
                    { id: '15_00', title: '15:00' },
                ],
            },
        });
        const all = { ...first, time: '11_30', name: 'Ana' };
        expect(await send('FREE_TIMES', all)).toEqual({
            screen: 'SUCCESS',
            data: { extension_message_response: { params: { ...all, flow_token: 'ana' } } },
        });
    });

    it('offers the remaining choices when one was taken', async () => {
        const send = await run(live);
        expect(await send('FREE_TIMES', { ...first, time: '09_00', name: 'Ana' })).toMatchObject({
            screen: 'FREE_TIMES',
            data: { time: [{ id: '10_00' }, {}, {}], error_message: 'That was just taken. Pick another.' },
        });
    });

    it('stays on the screen when nothing is free', async () => {
        const send = await run(live, (code) => code.replace(/time: \[\n[\s\S]*?\n {8}\]/, 'time: [] as never[]'));
        expect(await send('BOOK_A_CUT', first)).toEqual({
            screen: 'BOOK_A_CUT',
            data: { error_message: 'Nothing is free then. Try something else.' },
        });
    });

    it('checks lists and optional answers', async () => {
        const [start, end] = live.screens;
        const pick = { ...end.fields[0], required: false };
        const send = await run({
            ...live,
            screens: [start, { ...end, fields: [pick, { ...pick, kind: 'checkbox', label: 'Extras' }] }],
        });
        expect(await send('FREE_TIMES', first)).toMatchObject({ screen: 'SUCCESS' });
        expect(await send('FREE_TIMES', { ...first, extras: ['10_00', '15_00'] })).toMatchObject({ screen: 'SUCCESS' });
        expect(await send('FREE_TIMES', { ...first, extras: ['10_00', 'gone'] })).toMatchObject({
            screen: 'FREE_TIMES',
        });
    });

    it('refuses an empty list for a required question', async () => {
        const [start, end] = live.screens;
        const send = await run({
            ...live,
            screens: [start, { ...end, fields: [{ ...end.fields[0], kind: 'checkbox' }] }],
        });
        for (const time of [undefined, []]) {
            expect(await send('FREE_TIMES', { ...first, time })).toMatchObject({ screen: 'FREE_TIMES' });
        }
        expect(await send('FREE_TIMES', { ...first, time: ['10_00'] })).toMatchObject({ screen: 'SUCCESS' });
    });

    it('refuses requests that Meta did not sign', async () => {
        expect(await (await run(live))('BOOK_A_CUT', first, 'other')).toBe(401);
    });
});
