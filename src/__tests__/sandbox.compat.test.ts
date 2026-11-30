import MarkdownIt from 'markdown-it';
import {assert, describe, expect, it} from 'vitest';

import {transform} from '../plugin';

import {DocumentBuilder, run} from './__helpers__/run';

const spec = new DocumentBuilder('createItem').response(200, {schema: {type: 'string'}}).build();

describe('sandbox includer compatibility', () => {
    it('leaves the endpoint as a regular page when sandbox is omitted', async () => {
        const pages = await run(spec);
        const page = pages.match('createItem');

        expect(page).toContain('## Request');
        expect(page).not.toContain('{% list tabs %}');
        expect(page).not.toContain('openapi-sandbox');
    });

    it('places the drawer trigger before the operation without wrapping it in tabs', async () => {
        const pages = await run(spec, {sandbox: {presentation: 'drawer'}});
        const page = pages.match('createItem');
        const html = new MarkdownIt().use(transform()).render(page);

        expect(page).not.toContain('{% list tabs %}');
        expect(html).toMatch(
            /<div class="yfm-openapi-sandbox-js" data-props="[^"]*drawer[^"]*"><\/div>[\s\S]*<h2>Request/,
        );
    });

    it.each([
        [{}, 'Sandbox', {host: ''}],
        [
            {tabName: 'Try it', host: 'https://api.example', customHost: true},
            'Try it',
            {host: 'https://api.example', customHost: true},
        ],
    ] as const)(
        'renders a sandbox tab with the existing options %o',
        async (sandbox, title, settings) => {
            const pages = await run(spec, {sandbox});
            const page = pages.match('createItem');

            expect(page).toContain('{% list tabs %}');
            expect(page).toContain('- Info\n');
            expect(page).toContain('- ' + title + '\n');

            const tokens = new MarkdownIt().use(transform()).parse(page, {});
            const container = tokens.find(
                (token) => token.attrGet('class') === 'yfm-openapi-sandbox-js',
            );
            const encoded = container?.attrGet('data-props');
            assert(
                typeof encoded === 'string',
                'Expected the sandbox container to carry operation data',
            );
            const props = JSON.parse(decodeURIComponent(encoded));

            expect(props).toMatchObject({path: 'test', method: 'post', ...settings});
        },
    );
});
