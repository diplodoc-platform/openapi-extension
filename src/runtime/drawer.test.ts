// @vitest-environment jsdom
import {ThemeProvider} from '@gravity-ui/uikit';
import MarkdownIt from 'markdown-it';
import {act, createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {assert, expect, it, vi} from 'vitest';

import {transform} from '../plugin';

import {Runtime} from './index';

it('opens an opt-in drawer and sends the documented operation directly', async () => {
    const markdown = [
        '```openapi-sandbox',
        'presentation: drawer',
        'path: "items/{id}?key=sample-query#sample-fragment"',
        'method: get',
        'host: https://api.example',
        'security:',
        '  - {type: apiKey, name: X-Key, in: header}',
        '  - {type: oauth2, x-inline: true}',
        'pathParams: [{name: id, in: path, required: true, example: "a/b"}]',
        '```',
        '',
        '## Request',
    ].join('\n');
    document.body.innerHTML = new MarkdownIt().use(transform()).render(markdown);
    const root = createRoot(document.body.appendChild(document.createElement('div')));
    const fetch = vi.fn().mockResolvedValue(Response.json({item: 'found'}));
    const onRequestResult = vi.fn().mockRejectedValue(new Error('Observer failed'));
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => new EventTarget());

    try {
        await act(async () =>
            root.render(
                createElement(ThemeProvider, {
                    theme: 'light',
                    children: createElement(Runtime, {onRequestResult}),
                }),
            ),
        );
        await act(() => vi.dynamicImportSettled());

        const trigger = document.querySelector<HTMLButtonElement>('.yfm-openapi-sandbox-js button');
        assert(trigger, 'Expected a button in the drawer placeholder');
        expect(trigger.textContent).toBe('Test API');
        expect(fetch).not.toHaveBeenCalled();

        const slot = document.body.appendChild(document.createElement('aside'));
        await act(() =>
            root.render(
                createElement(ThemeProvider, {
                    theme: 'light',
                    children: createElement(Runtime, {
                        onRequestResult,
                        drawerTriggerContainer: slot,
                    }),
                }),
            ),
        );
        expect(document.querySelector('.yfm-openapi-sandbox-js button')).toBeNull();
        const sidebarTrigger = slot.querySelector('button');
        assert(sidebarTrigger);
        await act(() => sidebarTrigger.click());
        const form = document.querySelector('[role="dialog"] form');
        assert(form instanceof HTMLFormElement);
        const section = (title: string) => {
            const button = Array.from(form.querySelectorAll('button')).find(
                (item) => item.textContent === title,
            );
            assert(button, 'Expected section ' + title);
            return button;
        };
        const response = section('Response');
        expect(response.disabled).toBe(true);

        const credentialField = () => {
            const field = form.querySelector('input[type="password"]');
            assert(field instanceof HTMLInputElement);
            return field;
        };
        const switchTo = async (type: string) => {
            const radio = form.querySelector<HTMLInputElement>(
                `input[type="radio"][value="${type}"]`,
            );
            assert(radio);
            await act(() => radio.click());
        };
        const enterCredential = async (value: string) => {
            const field = credentialField();
            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value',
            )?.set;
            await act(() => {
                setter?.call(field, value);
                field.dispatchEvent(new Event('input', {bubbles: true}));
            });
        };

        await enterCredential('sample-key');
        await switchTo('oauth2');
        expect(credentialField().value).toBe('');
        await enterCredential('sample-token');
        await switchTo('apiKey');
        expect(credentialField().value).toBe('sample-key');

        await act(() => section('Request code').click());
        const code = () => form.querySelector('section pre')?.textContent;
        expect(code()).toContain("--header 'X-Key: sample-key'");
        expect(code()).not.toContain('sample-token');

        await switchTo('oauth2');
        expect(credentialField().value).toBe('sample-token');
        expect(code()).toContain("--header 'Authorization: Bearer sample-token'");
        expect(code()).not.toContain('sample-key');
        await enterCredential('');
        await switchTo('apiKey');
        await switchTo('oauth2');
        expect(credentialField().value).toBe('');
        await switchTo('apiKey');
        expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);

        await act(() => section('Request parameters').click());
        await act(async () => {
            form.requestSubmit();
        });

        expect(fetch).toHaveBeenCalledExactlyOnceWith(
            'https://api.example/items/a%2Fb?key=sample-query#sample-fragment',
            {method: 'get', headers: {'X-Key': 'sample-key'}},
        );
        expect(response.textContent).toContain('200');
        expect(response.getAttribute('aria-expanded')).toBe('true');
        expect(form.textContent).toContain('"item": "found"');
        expect(onRequestResult).toHaveBeenCalledExactlyOnceWith({
            method: 'get',
            path: 'items/{id}',
            statusCode: 200,
            apiRoot: 'https://api.example',
            documentUrl: window.location.origin + window.location.pathname,
        });
    } finally {
        await act(() => root.unmount());
        document.body.replaceChildren();
        sessionStorage.clear();
        vi.unstubAllGlobals();
    }
});
