// @vitest-environment jsdom
import {ThemeProvider} from '@gravity-ui/uikit';
import {act, createElement, createRef} from 'react';
import {createRoot} from 'react-dom/client';
import {assert, expect, it, vi} from 'vitest';

import {BodyJson} from './BodyJson';

it('validates the submitted JSON and displays the error for the latest edit', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => new EventTarget());
    const container = document.createElement('div');
    const root = createRoot(container);
    const ref = createRef<BodyJson>();

    try {
        await act(() =>
            root.render(
                createElement(ThemeProvider, {
                    theme: 'light',
                    children: createElement(BodyJson, {
                        ref,
                        editor: true,
                        bodyType: 'application/json',
                        value: '{',
                    }),
                }),
            ),
        );

        const field = ref.current;
        assert(field);
        await act(() => {
            field.setState({value: '{}'});
            expect(field.validate()).toBe('Invalid JSON');
        });

        expect(field.value()).toBe('{}');
        expect(container.textContent).not.toContain('Invalid JSON');
        await act(() => {
            expect(field.validate()).toBeUndefined();
        });
    } finally {
        await act(() => root.unmount());
        vi.unstubAllGlobals();
    }
});
