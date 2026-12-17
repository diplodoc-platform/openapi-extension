// @vitest-environment jsdom
import type {Root} from 'react-dom/client';
import type {RuntimeProps} from './index';

import {ThemeProvider} from '@gravity-ui/uikit';
import MarkdownIt from 'markdown-it';
import {act, createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, assert, beforeEach, expect, it, vi} from 'vitest';

import {fillAuthorization} from '../__tests__/__helpers__/authorization';
import {transform} from '../plugin';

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

async function openDrawer(index = 0) {
    const triggers = article.querySelectorAll<HTMLButtonElement>('[aria-haspopup="dialog"]');
    await act(() => triggers[index].click());
    const form = document.querySelector<HTMLFormElement>('.g-drawer_open form');
    assert(form);
    return form;
}

async function remount(...blocks: object[]) {
    await act(() => root.render(null));
    if (blocks.length) {
        article.innerHTML = renderBlocks(...blocks);
    }
    await renderRuntime();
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

function createPage() {
    article = document.body.appendChild(document.createElement('article'));
    root = createRoot(document.body.appendChild(document.createElement('div')));
}

beforeEach(() => {
    fetch.mockReset();
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => new EventTarget());
    createPage();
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
    await enter(first, '[name=host]', 'https://first.example');
    await enter(first, '[type=password]', 'first-key');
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

    await act(async () => article.children[0].remove());
    expect(Object.values(sessionStorage)).not.toContain('first-key');
    expect(Object.values(sessionStorage)).toContain('second-key');
    await act(() => root.render(null));
    expect(Object.values(sessionStorage)).not.toContain('second-key');
});

const secured = {
    host: 'https://api.example',
    method: 'get',
    path: '/items',
    security: [
        {
            type: 'oauth2',
            flows: {implicit: {authorizationUrl: 'https://auth.example', scopes: {}}},
        },
    ],
};

async function startOAuth(block: Element): Promise<string | null> {
    const request = await fillAuthorization(block, 'example-client', 'Request');
    // Capture the real authorization URL without navigating away from jsdom.
    let state: string | null = null;
    const redirect = vi.spyOn(URL.prototype, 'toString').mockImplementation(function (this: URL) {
        if (this.origin === 'https://auth.example') {
            state = this.searchParams.get('state');
            return window.location.href;
        }
        return this.href;
    });
    try {
        await act(() => request.click());
    } finally {
        redirect.mockRestore();
    }
    return state;
}

async function reloadWithToken(state: string | null, ...blocks: object[]) {
    assert(state);
    await act(() => root.render(null));
    window.history.replaceState(
        null,
        '',
        '#access_token=sample&state=' + encodeURIComponent(state),
    );
    article.innerHTML = renderBlocks(...blocks);
    await renderRuntime();
}

async function submitForms() {
    fetch.mockClear().mockImplementation(async () => new Response('ok'));
    for (const form of article.querySelectorAll('form')) {
        await act(async () => form.requestSubmit());
    }
    return fetch.mock.calls.map(([, options]) =>
        new Headers(options?.headers).get('Authorization'),
    );
}

it.each([
    ['different paths', {path: '/alpha'}, {path: '/beta'}],
    [
        'different examples',
        {headers: [{name: 'X-Panel', in: 'header', example: 'A'}]},
        {headers: [{name: 'X-Panel', in: 'header', example: 'B'}]},
    ],
    ['explicit IDs', {sandboxId: 'first'}, {sandboxId: 'second'}],
] as const)(
    'restores OAuth to the initiating block after reordering %s',
    async (_, left, right) => {
        const first = {...secured, ...left};
        const second = {...secured, ...right};
        article.innerHTML = renderBlocks(first, second);
        await renderRuntime();
        const block = article.children[1];
        await act(async () => article.prepend(block));
        const state = await startOAuth(block);

        await reloadWithToken(state, second, first);

        expect(await submitForms()).toEqual(['Bearer sample', null]);
        expect(window.location.hash).toBe('');
    },
);

it('restores only the second matching operation when the markup does not move', async () => {
    const first = {...secured, sandboxId: 'first'};
    const second = {...secured, sandboxId: 'second'};
    article.innerHTML = renderBlocks(first, second);
    await renderRuntime();
    const state = await startOAuth(article.children[1]);

    await reloadWithToken(state, first, second);

    expect(await submitForms()).toEqual([null, 'Bearer sample']);
    expect(window.location.hash).toBe('');
});

it('requires distinct sandbox IDs before redirecting identical copies', async () => {
    article.innerHTML = renderBlocks(secured, secured);
    await renderRuntime();

    expect(await startOAuth(article.children[1])).toBeNull();
    expect(document.body.textContent).toContain('unique sandboxId');
});

it('isolates identical copies added after the first form was authorized', async () => {
    article.innerHTML = renderBlocks(secured);
    await renderRuntime();
    const state = await startOAuth(article.children[0]);
    await reloadWithToken(state, secured);
    expect(await submitForms()).toEqual(['Bearer sample']);

    await act(async () => article.insertAdjacentHTML('beforeend', renderBlocks(secured)));
    expect(await submitForms()).toEqual([null, null]);
    await act(async () => article.children[0].remove());
    expect(await submitForms()).toEqual([null]);

    await remount();
    expect(await submitForms()).toEqual([null]);
    // Recreate both the article and React root with the same tab storage.
    await act(() => root.unmount());
    document.body.replaceChildren();
    createPage();
    article.innerHTML = renderBlocks(secured);
    await renderRuntime();
    expect(await submitForms()).toEqual([null]);
});

it('invalidates an outstanding OAuth redirect even if the duplicate disappears before return', async () => {
    article.innerHTML = renderBlocks(secured);
    await renderRuntime();
    const state = await startOAuth(article.children[0]);

    await act(async () => article.insertAdjacentHTML('beforeend', renderBlocks(secured)));
    await act(async () => article.children[0].remove());
    await reloadWithToken(state, secured);

    expect(await submitForms()).toEqual([null]);
});

it('forgets active and inactive drawer credentials only for the ambiguous block', async () => {
    const block = {
        ...drawer,
        security: [
            {type: 'apiKey', in: 'header', name: 'X-Key'},
            {type: 'oauth2', 'x-inline': true},
        ],
    };
    const sibling = {...block, sandboxId: 'other'};
    article.innerHTML = renderBlocks(block, sibling);
    await renderRuntime();
    const other = await openDrawer(1);
    await enter(other, '[type=password]', 'keep');
    await act(() => other.querySelector<HTMLButtonElement>('[aria-label="Close"]')?.click());
    const original = await openDrawer();
    await enter(original, '[type=password]', 'first-key');
    await act(() => original.querySelector<HTMLInputElement>('[value=oauth2]')?.click());
    await enter(original, '[type=password]', 'first-token');

    await act(async () => article.insertAdjacentHTML('beforeend', renderBlocks(block)));
    await remount(block, sibling);
    const copy = await openDrawer();
    fetch.mockImplementation(async () => new Response('ok'));
    await act(async () => copy.requestSubmit());
    await act(() => copy.querySelector<HTMLInputElement>('[value=apiKey]')?.click());
    await act(async () => copy.requestSubmit());
    await act(() => copy.querySelector<HTMLButtonElement>('[aria-label="Close"]')?.click());
    const kept = await openDrawer(1);
    await act(async () => kept.requestSubmit());

    expect(fetch.mock.calls.map(([, options]) => options?.headers)).toEqual([
        {},
        {},
        {'X-Key': 'keep'},
    ]);
    expect(Object.values(sessionStorage)).not.toContain('first-key');
    expect(Object.values(sessionStorage)).not.toContain('first-token');
});

it('keeps bearer credentials on the same origin and excludes them after changing hosts', async () => {
    const block = {...secured, customHost: true};
    article.innerHTML = renderBlocks(block);
    await renderRuntime();
    const state = await startOAuth(article.children[0]);
    await reloadWithToken(state, block);
    const form = article.querySelector('form');
    assert(form);
    await enter(form, '[name=host]', 'https://API.example:443/v2');
    expect(await submitForms()).toEqual(['Bearer sample']);

    await enter(form, '[name=host]', 'https://other.example');
    expect(await submitForms()).toEqual([null]);
    expect(fetch.mock.calls[0][0]).toBe('https://other.example/items');
    await remount(block);
    expect(await submitForms()).toEqual([null]);
});

it('keeps a custom origin selected for OAuth separate from the configured host', async () => {
    const block = {...secured, customHost: true};
    article.innerHTML = renderBlocks(block);
    await renderRuntime();
    const form = article.querySelector('form');
    assert(form);
    await enter(form, '[name=host]', 'https://selected.example');
    const state = await startOAuth(article.children[0]);
    await reloadWithToken(state, block);

    const returned = article.querySelector('form');
    assert(returned);
    expect(returned.querySelector<HTMLInputElement>('[name=host]')?.value).toBe(
        'https://selected.example',
    );
    expect(await submitForms()).toEqual(['Bearer sample']);
    expect(fetch.mock.calls[0][0]).toBe('https://selected.example/items');
    await enter(returned, '[name=host]', '');
    expect(await submitForms()).toEqual([null]);
});

it('does not attach a pending token to a different host restored on return', async () => {
    const block = {...secured, customHost: true};
    article.innerHTML = renderBlocks(block);
    await renderRuntime();
    const form = article.querySelector('form');
    assert(form);
    await enter(form, '[name=host]', 'https://selected.example');
    const state = await startOAuth(article.children[0]);
    // Another tab can change the stored host while the provider is open.
    localStorage.clear();

    await reloadWithToken(state, block);
    expect(await submitForms()).toEqual([null]);
    expect(fetch.mock.calls[0][0]).toBe('https://api.example/items');
    expect(window.location.hash).toBe('');
});

it('does not copy an API key to another port, scheme or host in the drawer', async () => {
    const block = {
        ...drawer,
        customHost: true,
        security: [{type: 'apiKey', in: 'query', name: 'key'}],
    };
    article.innerHTML = renderBlocks(block);
    fetch.mockImplementation(async () => new Response('ok'));
    await renderRuntime();
    const form = await openDrawer();
    await enter(form, '[type=password]', 'only-first');
    const examples = [...form.querySelectorAll('button')].find(
        (item) => item.textContent === 'Request code',
    );
    assert(examples);
    await act(() => examples.click());
    const code = () => form.querySelector('section pre')?.textContent;
    expect(code()).toContain('key=only-first');
    await act(async () => form.requestSubmit());
    expect(fetch.mock.calls[0][0]).toBe('https://api.example/items/initial?key=only-first');

    for (const host of [
        'https://api.example:8443',
        'http://api.example',
        'https://other.example',
    ]) {
        await enter(form, '[name=host]', host);
        expect(form.querySelector<HTMLInputElement>('[type=password]')?.value).toBe('');
        expect(code()).toContain(host);
        expect(code()).not.toContain('only-first');
        await act(async () => form.requestSubmit());
        expect(fetch.mock.calls.at(-1)?.[0]).toBe(host + '/items/initial');
    }
    await enter(form, '[type=password]', 'only-other');
    await act(async () => form.requestSubmit());
    expect(fetch.mock.calls.at(-1)?.[0]).toBe('https://other.example/items/initial?key=only-other');
});

it('discards the token if the initiating block became ambiguous during OAuth', async () => {
    article.innerHTML = renderBlocks(secured);
    await renderRuntime();
    const state = await startOAuth(article.children[0]);

    await reloadWithToken(state, secured, secured);

    expect(await submitForms()).toEqual([null, null]);
    expect(window.location.hash).toBe('');
});

it('ignores a foreign OAuth state and only consumes a matching one once', async () => {
    article.innerHTML = renderBlocks(secured);
    await renderRuntime();
    const state = await startOAuth(article.children[0]);
    assert(state);

    await reloadWithToken(state + '-foreign', secured);
    expect(await submitForms()).toEqual([null]);
    expect(window.location.hash).toContain('foreign');

    await reloadWithToken(state, secured);
    expect(await submitForms()).toEqual(['Bearer sample']);
    expect(window.location.hash).toBe('');

    await reloadWithToken(state, secured);
    expect(window.location.hash).toContain('access_token=sample');
});

it('restores a custom host and API key to the same drawer after reordering', async () => {
    const first = {
        ...drawer,
        customHost: true,
        sandboxId: 'first',
        security: [{type: 'apiKey', in: 'header', name: 'X-Key'}],
    };
    const second = {...first, sandboxId: 'second'};
    article.innerHTML = renderBlocks(first, second);
    fetch.mockImplementation(async () => new Response('ok'));
    await renderRuntime();
    const form = await openDrawer(1);
    await enter(form, '[name=host]', 'https://second.example');
    await enter(form, '[type=password]', 'second-key');
    await act(async () => form.requestSubmit());

    await act(() => root.render(null));
    article.innerHTML = renderBlocks(second, first);
    await renderRuntime();
    fetch.mockClear();
    for (const index of [0, 1]) {
        const current = await openDrawer(index);
        await act(async () => current.requestSubmit());
        await act(() => current.querySelector<HTMLButtonElement>('[aria-label="Close"]')?.click());
    }
    expect(fetch.mock.calls).toEqual([
        ['https://second.example/items/initial', {method: 'get', headers: {'X-Key': 'second-key'}}],
        ['https://api.example/items/initial', {method: 'get', headers: {}}],
    ]);
});

it('keeps the first block isolated when another block is added after mount', async () => {
    sessionStorage.setItem('unknown-project_type', 'oauth2');
    sessionStorage.setItem('unknown-project_value', 'project-token');
    const sibling = {...secured, path: '/second'};
    article.innerHTML = renderBlocks(secured);
    await renderRuntime();
    const form = article.querySelector('form');
    await act(async () => article.insertAdjacentHTML('beforeend', renderBlocks(sibling)));
    expect(article.querySelector('form')).toBe(form);
    expect(await submitForms()).toEqual([null, null]);

    const state = await startOAuth(article.children[0]);
    await reloadWithToken(state, secured, sibling);
    expect(await submitForms()).toEqual(['Bearer sample', null]);
    await act(async () => article.children[1].remove());
    expect(await submitForms()).toEqual(['Bearer sample']);
});

it('displays the submitted drawer endpoint with one slash at the host boundary', async () => {
    article.innerHTML = renderBlocks({
        presentation: 'drawer',
        host: 'https://api.example/',
        path: '/users',
        method: 'get',
        customHost: true,
    });
    await renderRuntime();
    await act(() => article.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')?.click());
    const form = document.querySelector<HTMLFormElement>('.g-drawer_open form');
    assert(form);
    const label = form.querySelector('pre code');
    fetch.mockImplementation(async () => new Response('ok'));

    for (const [host, expected] of [
        ['https://api.example/', 'https://api.example/users'],
        ['https://custom.example/v1///', 'https://custom.example/v1/users'],
    ]) {
        await enter(form, '[name=host]', host);
        await act(async () => form.requestSubmit());
        const url = fetch.mock.calls.at(-1)?.[0];
        expect(url).toBe(expected);
        expect(label?.textContent).toBe('GET ' + url);
    }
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
