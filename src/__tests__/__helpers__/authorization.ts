import {act} from 'react';
import {assert, vi} from 'vitest';

export async function fillAuthorization(block: Element, value: string, action: 'Save' | 'Request') {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe = vi.fn();
            disconnect = vi.fn();
        },
    );
    const button = Array.from(block.querySelectorAll('button')).find(
        (item) => item.textContent?.trim() === 'Authorization',
    );
    assert(button);
    await act(() => button.click());
    const client = document.querySelector<HTMLTextAreaElement>('[role=dialog] textarea');
    assert(client);
    await act(() => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
            client,
            value,
        );
        client.dispatchEvent(new Event('input', {bubbles: true}));
    });

    const request = [...document.querySelectorAll('button')].find(
        (item) => item.textContent === action,
    );
    assert(request);
    return request;
}
