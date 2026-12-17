// @vitest-environment jsdom
import type {Root} from 'react-dom/client';
import type {RuntimeProps} from './index';

import {ThemeProvider} from '@gravity-ui/uikit';
import MarkdownIt from 'markdown-it';
import {act, createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, assert, beforeEach, expect, it, vi} from 'vitest';

import {transform} from '../plugin';

import {createOAuthState} from './hooks/useAuthSessionStorage';
import {getCustomHostStorageKey} from './utils';

import {Runtime} from './index';

const markdown = new MarkdownIt().use(transform());
const operation = {
    host: 'https://api.example',
    method: 'get',
    path: 'items/{id}',
    pathParams: [{name: 'id', in: 'path', example: 'initial'}],
};
const drawer = {...operation, presentation: 'drawer'};
const fetch = vi.fn<typeof globalThis.fetch>();
let root: Root;
let article: HTMLElement;

function renderBlocks(...blocks: object[]) {
    return markdown.render(
        blocks
            .map((block) => '```openapi-sandbox\n' + JSON.stringify(block) + '\n```')
            .join('\n\n'),
    );
}

async function renderRuntime(props: RuntimeProps = {}) {
    await act(() =>
        root.render(
            createElement(ThemeProvider, {theme: 'light', children: createElement(Runtime, props)}),
        ),
    );
    await act(() => vi.dynamicImportSettled());
}

async function enter(form: HTMLFormElement, selector: string, value: string) {
    const input = form.querySelector<HTMLInputElement>(selector);
    assert(input);
    await act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
            input,
            value,
        );
        input.dispatchEvent(new Event('input', {bubbles: true}));
    });
}

beforeEach(() => {
    fetch.mockReset();
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => new EventTarget());
    article = document.body.appendChild(document.createElement('article'));
    root = createRoot(document.body.appendChild(document.createElement('div')));
});

afterEach(async () => {
    await act(() => root.unmount());
    window.history.replaceState(null, '', window.location.pathname);
    document.body.replaceChildren();
    sessionStorage.clear();
    localStorage.clear();
    vi.unstubAllGlobals();
});

it('keeps repeated inline operations in document order with independent fields and results', async () => {
    article.innerHTML = renderBlocks(operation, operation);
    const onRequestResult = vi.fn();
    fetch.mockResolvedValueOnce(new Response('second response', {status: 201}));
    fetch.mockRejectedValueOnce(new Error('first failed'));

    await renderRuntime({onRequestResult});
    const forms = article.querySelectorAll<HTMLFormElement>(
        ':scope > .yfm-openapi-sandbox-js > form',
    );
    expect(forms).toHaveLength(2);
    await enter(forms[0], '[name=id]', 'one');
    await enter(forms[1], '[name=id]', 'two');
    await renderRuntime({onRequestResult});
    expect(fetch).not.toHaveBeenCalled();
    await act(() => forms[1].requestSubmit());
    await act(() => forms[0].requestSubmit());

    expect(fetch.mock.calls).toEqual([
        ['https://api.example/items/two', {method: 'get', headers: {}}],
        ['https://api.example/items/one', {method: 'get', headers: {}}],
    ]);
    expect(onRequestResult.mock.calls).toEqual([
        [{method: 'get', path: operation.path, statusCode: 201}],
        [{method: 'get', path: operation.path, statusCode: null}],
    ]);
    expect(forms[0].textContent).toContain('first failed');
    expect(forms[0].textContent).not.toContain('second response');
    expect(forms[1].textContent).toContain('second response');
    expect(forms[1].textContent).not.toContain('first failed');
});

it('submits once through nested legacy placeholders and uses the latest callback', async () => {
    // Older inline fences produced opening tags without matching closing tags.
    article.innerHTML = renderBlocks(operation, {
        ...operation,
        method: 'post',
        path: 'orders/{id}?debug=yes#fragment',
    }).replaceAll('</div>', '');
    const previous = vi.fn();
    const onRequestResult = vi.fn();
    fetch.mockResolvedValueOnce(new Response('created', {status: 201}));
    await renderRuntime({onRequestResult: previous});
    const nested = article.querySelector<HTMLFormElement>(
        '.yfm-openapi-sandbox-js > .yfm-openapi-sandbox-js > form',
    );
    const forms = article.querySelectorAll('form');
    expect(forms).toHaveLength(2);
    expect(forms[1]).toBe(nested);
    assert(nested);
    await enter(nested, '[name=id]', 'second');
    await renderRuntime({onRequestResult});
    await act(async () => nested.querySelector<HTMLButtonElement>('[type=submit]')?.click());

    expect(fetch).toHaveBeenCalledExactlyOnceWith(
        'https://api.example/orders/second?debug=yes#fragment',
        {method: 'post', headers: {}},
    );
    expect(previous).not.toHaveBeenCalled();
    expect(onRequestResult).toHaveBeenCalledExactlyOnceWith({
        method: 'post',
        path: 'orders/{id}',
        statusCode: 201,
    });
});

it('retains the input of an existing operation when siblings move or disappear', async () => {
    article.innerHTML = renderBlocks(operation, operation);
    await renderRuntime();
    const [first, second] = article.children;
    const form = second.querySelector('form');
    assert(form);
    await enter(form, '[name=id]', 'edited');

    await act(async () => article.prepend(second));
    expect(article.querySelector('form')).toBe(form);
    await act(async () => first.remove());
    expect(article.querySelector('form')).toBe(form);
    expect(form.querySelector('input')?.value).toBe('edited');
});

it('skips broken placeholders and routes the only drawer trigger to the supplied slot', async () => {
    article.innerHTML = renderBlocks(
        {},
        operation,
        {method: 42, path: 'bad'},
        {...operation, pathParams: {}},
        {...drawer, security: [null]},
        drawer,
    );
    const invalidPath = encodeURIComponent(JSON.stringify({...operation, path: '\uD800'}));
    for (const encoded of [undefined, '%zz', '%7B', 'null', invalidPath]) {
        const broken = document.createElement('div');
        broken.className = 'yfm-openapi-sandbox-js';
        if (encoded) {
            broken.dataset.props = encoded;
        }
        article.prepend(broken);
    }
    const slot = document.body.appendChild(document.createElement('aside'));
    await renderRuntime({drawerTriggerContainer: slot});

    expect(article.querySelectorAll('form')).toHaveLength(1);
    expect(slot.querySelectorAll('button')).toHaveLength(1);
    expect(article.querySelector('[aria-haspopup="dialog"]')).toBeNull();
    await act(() => slot.querySelector('button')?.click());
    expect(document.querySelector('.g-drawer_open form')).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
});

it('keeps triggers, credentials and requests local to each drawer even for identical endpoints', async () => {
    const secured = {
        ...drawer,
        customHost: true,
        security: [{type: 'apiKey', in: 'header', name: 'X-Key'}],
    };
    article.innerHTML = renderBlocks(secured, secured, {
        ...operation,
        method: 'post',
        path: 'orders/{id}',
        security: secured.security,
    });
    const slot = document.body.appendChild(document.createElement('aside'));
    const onRequestResult = vi.fn();
    fetch.mockResolvedValueOnce(new Response('second result'));
    fetch.mockResolvedValueOnce(new Response('first result'));
    fetch.mockResolvedValueOnce(new Response('inline result', {status: 201}));
    await renderRuntime({drawerTriggerContainer: slot, onRequestResult});
    const triggers = article.querySelectorAll<HTMLButtonElement>('[aria-haspopup="dialog"]');
    expect(triggers).toHaveLength(2);
    expect(slot.children).toHaveLength(0);

    await act(() => triggers[0].click());
    const first = document.querySelector<HTMLFormElement>('.g-drawer_open form');
    assert(first);
    await enter(first, '[type=password]', 'first-key');
    await enter(first, '[name=host]', 'https://first.example');
    await act(() => first.querySelector<HTMLButtonElement>('[aria-label="Close"]')?.click());
    await act(() => triggers[1].click());
    const second = document.querySelector<HTMLFormElement>('.g-drawer_open form');
    assert(second);
    expect(second).not.toBe(first);
    await enter(second, '[type=password]', 'second-key');
    expect(fetch).not.toHaveBeenCalled();
    await act(async () => second.requestSubmit());
    await act(() => second.querySelector<HTMLButtonElement>('[aria-label="Close"]')?.click());
    await act(() => triggers[0].click());
    await act(async () => first.requestSubmit());
    const inline = article.querySelector('form');
    assert(inline);
    await act(async () => inline.requestSubmit());

    expect(fetch.mock.calls).toEqual([
        ['https://api.example/items/initial', {method: 'get', headers: {'X-Key': 'second-key'}}],
        ['https://first.example/items/initial', {method: 'get', headers: {'X-Key': 'first-key'}}],
        ['https://api.example/orders/initial', {method: 'post', headers: {}}],
    ]);
    expect(first.textContent).toContain('first result');
    expect(first.textContent).not.toContain('second result');
    expect(second.textContent).toContain('second result');
    expect(second.textContent).not.toContain('first result');
    expect(inline.textContent).toContain('inline result');
    expect(onRequestResult.mock.calls).toEqual([
        [{method: 'get', path: operation.path, statusCode: 200}],
        [{method: 'get', path: operation.path, statusCode: 200}],
        [{method: 'post', path: 'orders/{id}', statusCode: 201}],
    ]);
});

it('only applies an implicit OAuth return to the initiating operation', async () => {
    const secured = {
        ...operation,
        method: 'get' as const,
        security: [
            {
                type: 'oauth2',
                flows: {implicit: {authorizationUrl: 'https://auth.example', scopes: {}}},
            },
        ],
    };
    const storageKey = getCustomHostStorageKey({...secured, projectName: 'unknown-project'});
    const state = createOAuthState(JSON.stringify([storageKey, secured.host, 1]));
    window.history.replaceState(
        null,
        '',
        '#access_token=sample&state=' + encodeURIComponent(state),
    );
    article.innerHTML = renderBlocks(secured, secured);
    fetch
        .mockResolvedValueOnce(new Response('first'))
        .mockResolvedValueOnce(new Response('second'));

    await renderRuntime();
    const [first, second] = article.querySelectorAll('form');
    await act(async () => first.requestSubmit());
    await act(async () => second.requestSubmit());

    expect(window.location.hash).toBe('');
    expect(fetch.mock.calls.map(([, options]) => options?.headers)).toEqual([
        {},
        {Authorization: 'Bearer sample'},
    ]);
});

it('reconciles replaced articles and changed data and removes portals on unmount', async () => {
    const slot = document.body.appendChild(document.createElement('aside'));
    await renderRuntime({drawerTriggerContainer: slot});
    await act(async () => {
        article.innerHTML = renderBlocks(drawer, operation);
    });
    await act(() => vi.dynamicImportSettled());
    const oldForm = article.querySelector('form');
    assert(oldForm);
    await enter(oldForm, '[name=id]', 'previous');
    await act(() => slot.querySelector('button')?.click());

    await act(async () => {
        article.innerHTML = renderBlocks(operation);
    });
    expect(slot.children).toHaveLength(0);
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(oldForm.parentNode).toBeNull();
    const form = article.querySelector('form');
    assert(form);
    expect(form.querySelector('input')?.value).toBe('initial');

    await act(async () => {
        article.firstElementChild?.setAttribute(
            'data-props',
            encodeURIComponent(JSON.stringify(drawer)),
        );
    });
    await act(() => vi.dynamicImportSettled());
    expect(slot.querySelectorAll('button')).toHaveLength(1);
    expect(article.querySelector('form')).toBeNull();
    await act(() => root.render(null));
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(slot.children).toHaveLength(0);
    await act(async () => {
        article.innerHTML = renderBlocks(operation);
    });
    expect(article.querySelector('form')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
});

it('uses the documented server for Markdown blocks and joins operation paths once', async () => {
    article.innerHTML = renderBlocks(
        {method: 'get', server: 'https://api.example', path: '/users'},
        {
            method: 'post',
            host: 'https://api.example/v1/',
            server: 'https://other.example',
            path: '/users',
        },
        {method: 'get', path: '/local'},
    );
    fetch.mockImplementation(async () => new Response('ok'));

    await renderRuntime();
    const forms = article.querySelectorAll('form');
    expect(forms).toHaveLength(3);

    for (const form of forms) {
        await act(() => form.requestSubmit());
    }

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
        'https://api.example/users',
        'https://api.example/v1/users',
        '/local',
    ]);
});
