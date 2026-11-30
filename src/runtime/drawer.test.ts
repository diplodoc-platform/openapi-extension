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
        'path: items/{id}',
        'method: get',
        'host: https://api.example',
        'security: [{type: apiKey, name: X-Key, in: header}]',
        'pathParams: [{name: id, in: path, required: true, example: "a/b"}]',
        '```',
        '',
        '## Request',
    ].join('\n');
    document.body.innerHTML = new MarkdownIt().use(transform()).render(markdown);
    const root = createRoot(document.body.appendChild(document.createElement('div')));
    const fetch = vi.fn().mockResolvedValue(Response.json({item: 'found'}));
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => new EventTarget());

    try {
        await act(async () =>
            root.render(
                createElement(ThemeProvider, {theme: 'light', children: createElement(Runtime)}),
            ),
        );
        await act(() => vi.dynamicImportSettled());

        const trigger = document.querySelector<HTMLButtonElement>('.yfm-openapi-sandbox-js button');
        assert(trigger, 'Expected a button in the drawer placeholder');
        expect(trigger.textContent).toBe('Test API');
        expect(fetch).not.toHaveBeenCalled();

        await act(() => trigger.click());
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

        const credential = form.querySelector('input[type="password"]');
        assert(credential instanceof HTMLInputElement);
        await act(() => {
            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value',
            )?.set;
            setter?.call(credential, 'sample-key');
            credential.dispatchEvent(new Event('input', {bubbles: true}));
        });
        await act(() => section('Request code').click());
        expect(form.querySelector('section pre')?.textContent).toContain(
            "--header 'X-Key: sample-key'",
        );
        expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);

        await act(() => section('Request parameters').click());
        await act(async () => {
            form.requestSubmit();
        });

        expect(fetch).toHaveBeenCalledExactlyOnceWith('https://api.example/items/a%2Fb', {
            method: 'get',
            headers: {'X-Key': 'sample-key'},
        });
        expect(response.textContent).toContain('200');
        expect(response.getAttribute('aria-expanded')).toBe('true');
        expect(form.textContent).toContain('"item": "found"');
    } finally {
        await act(() => root.unmount());
        document.body.replaceChildren();
        sessionStorage.clear();
        vi.unstubAllGlobals();
    }
});
