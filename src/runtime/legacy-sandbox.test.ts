// @vitest-environment jsdom
import type {Root} from 'react-dom/client';
import type {RuntimeProps} from './index';

import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ThemeProvider} from '@gravity-ui/uikit';
import {act, createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {Runtime} from './index';

let root: Root;

// These containers were rendered by the 5.3.0 includer and Markdown plugin.
// Keep them independent of the current producer to exercise already published HTML.
async function openPage(fixture: string, props: RuntimeProps = {}) {
    document.body.innerHTML = readFileSync(join(__dirname, '__fixtures__', fixture), 'utf8');
    root = createRoot(document.body.appendChild(document.createElement('div')));

    await act(() =>
        root.render(
            createElement(ThemeProvider, {theme: 'light', children: createElement(Runtime, props)}),
        ),
    );

    const form = document.querySelector('form');
    assert(form, 'Expected the runtime to mount the sandbox form');

    return form;
}

describe('published sandbox pages', () => {
    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.stubGlobal('matchMedia', () => new EventTarget());
    });

    afterEach(async () => {
        await act(() => root.unmount());
        document.body.replaceChildren();
        sessionStorage.clear();
        localStorage.clear();
        vi.unstubAllGlobals();
    });

    it('submits path, query, headers, API key and JSON from a legacy form', async () => {
        let completeRequest!: (response: Response) => void;
        const pending = new Promise<Response>((resolve) => {
            completeRequest = resolve;
        });
        const fetch = vi.fn<typeof globalThis.fetch>().mockReturnValue(pending);
        const onRequestResult = vi.fn();
        vi.stubGlobal('fetch', fetch);
        sessionStorage.setItem('unknown-project_type', 'apiKey');
        sessionStorage.setItem('unknown-project_value', 'test-key');

        const form = await openPage('editItem-5.3.0.html', {onRequestResult});
        expect(form.querySelector<HTMLInputElement>('[name="host"]')?.value).toBe(
            'https://api.example',
        );

        const originalUrl = window.location.href;
        window.history.replaceState(null, '', '/guide/items?revision=test#operation');
        try {
            await act(() => form.requestSubmit());
            window.history.replaceState(null, '', '/guide/another-page');
            await act(() => completeRequest(Response.json({saved: true})));
        } finally {
            window.history.replaceState(null, '', originalUrl);
        }

        expect(fetch).toHaveBeenCalledExactlyOnceWith(
            'https://api.example/items/a%2Fb?q=two+words',
            {
                method: 'post',
                headers: {
                    'X-Trace': 'test',
                    'X-API-Key': 'test-key',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({name: 'sample'}, null, 2),
            },
        );
        expect(form.textContent).toContain('"saved": true');
        expect(onRequestResult).toHaveBeenCalledExactlyOnceWith({
            method: 'post',
            path: 'items/{id}',
            apiRoot: 'https://api.example',
            documentUrl: window.location.origin + '/guide/items',
            statusCode: 200,
        });
    });

    it('reports a rejected request without an HTTP status', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Connection lost')));
        const onRequestResult = vi.fn();
        const form = await openPage('editItem-5.3.0.html', {onRequestResult});

        await act(() => form.requestSubmit());

        expect(onRequestResult).toHaveBeenCalledExactlyOnceWith({
            method: 'post',
            path: 'items/{id}',
            apiRoot: 'https://api.example',
            documentUrl: window.location.origin + window.location.pathname,
            statusCode: null,
        });
        expect(form.textContent).toContain('Connection lost');
    });

    it('submits the selected file as multipart form data', async () => {
        const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('uploaded'));
        vi.stubGlobal('fetch', fetch);

        const form = await openPage('uploadFile-5.3.0.html');
        const input = form.querySelector<HTMLInputElement>('input[type=file]');
        assert(input, 'Expected a file input for the binary property');

        const file = new File(['hello'], 'example.txt', {type: 'text/plain'});
        Object.defineProperty(input, 'files', {value: [file]});
        await act(() => {
            input.dispatchEvent(new Event('change', {bubbles: true}));
        });
        await act(() => form.requestSubmit());

        expect(fetch).toHaveBeenCalledExactlyOnceWith('https://api.example/upload', {
            method: 'post',
            headers: {},
            body: expect.any(FormData),
        });
        const body = fetch.mock.calls[0][1]?.body as FormData;
        expect(body.get('file')).toBe(file);
        expect(form.textContent).toContain('uploaded');
    });
});
