import type {SandboxProps} from '../../includer/models';

import {useEffect, useState} from 'react';

const selector = '.yfm-openapi-sandbox-js[data-props]';

type Placeholder = {
    element: HTMLElement;
    encoded: string;
    props: Omit<SandboxProps, 'projectName'>;
};

type Target = Placeholder & {id: number; isolated: boolean; container: HTMLElement};

function portalContainer(element: HTMLElement) {
    // Older inline fences left the div open. Appending a portal there would
    // put the form after the rest of the article and reverse nested operations.
    if (!element.firstElementChild && !element.textContent?.trim()) {
        return element;
    }

    const slot = document.createElement('div');
    element.prepend(slot);
    return slot;
}

function removeSlot({element, container}: Target) {
    if (container !== element) {
        container.remove();
    }
}

function validList(items: unknown, key: 'name' | 'type') {
    return (
        items === undefined ||
        (Array.isArray(items) && items.every((item) => typeof item?.[key] === 'string'))
    );
}

function readPlaceholder(element: HTMLElement): Placeholder | undefined {
    const encoded = element.dataset.props;
    if (!encoded) {
        return undefined;
    }

    try {
        const props: Placeholder['props'] & {server?: string} = JSON.parse(
            decodeURIComponent(encoded),
        );
        // Markdown fences use server; the includer supplies host.
        const host = props?.host ?? props?.server;
        const params = [props?.pathParams, props?.searchParams, props?.headers];
        if (
            typeof props?.method !== 'string' ||
            !props.method.trim() ||
            typeof props.path !== 'string' ||
            (host !== undefined && typeof host !== 'string') ||
            !params.every((items) => validList(items, 'name')) ||
            !validList(props.security, 'type')
        ) {
            return undefined;
        }

        return {element, encoded, props: {...props, host}};
    } catch {
        return undefined;
    }
}

function containsSandbox(node: Node) {
    return node instanceof Element && (node.matches(selector) || node.querySelector(selector));
}

function affectsSandboxes(record: MutationRecord) {
    if (record.type === 'attributes') {
        return record.target instanceof Element && record.target.matches('.yfm-openapi-sandbox-js');
    }

    return (
        Array.from(record.addedNodes).some(containsSandbox) ||
        Array.from(record.removedNodes).some(containsSandbox)
    );
}

export function useSandboxTargets() {
    const [targets, setTargets] = useState<Target[]>([]);

    useEffect(() => {
        let current = new Map<HTMLElement, Target>();
        let nextId = 0;

        function refresh() {
            const placeholders = Array.from(
                document.querySelectorAll<HTMLElement>(selector),
                readPlaceholder,
            ).filter((entry) => entry !== undefined);
            const next = new Map<HTMLElement, Target>();
            // A new document must use the same storage slots as a direct page load.
            if (!placeholders.some(({element}) => current.has(element))) {
                nextId = 0;
            }
            for (const placeholder of placeholders) {
                const {element, encoded} = placeholder;
                const previous = current.get(element);
                // Keep both the form and its storage scope stable when siblings move or disappear.
                const target =
                    previous?.encoded === encoded
                        ? previous
                        : {
                              ...placeholder,
                              id: nextId++,
                              isolated: placeholders.length > 1,
                              container: previous?.container ?? portalContainer(element),
                          };
                next.set(element, target);
            }

            for (const [element, target] of current) {
                if (!next.has(element)) {
                    removeSlot(target);
                }
            }

            current = next;
            setTargets([...next.values()]);
        }

        refresh();
        const observer = new MutationObserver((records) => {
            if (records.some(affectsSandboxes)) {
                refresh();
            }
        });
        observer.observe(document.body, {
            subtree: true,
            childList: true,
            attributeFilter: ['data-props'],
        });
        return () => {
            observer.disconnect();
            current.forEach(removeSlot);
        };
    }, []);

    return targets;
}
