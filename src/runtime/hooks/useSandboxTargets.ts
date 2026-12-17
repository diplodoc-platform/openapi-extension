import type {SandboxProps} from '../../includer/models';

import {useEffect, useState} from 'react';

import {getCustomHostStorageKey} from '../utils';

import {forgetSandboxAuth, restoreOAuth} from './useAuthSessionStorage';

const selector = '.yfm-openapi-sandbox-js[data-props]';

type Placeholder = {
    element: HTMLElement;
    encoded: string;
    scope: string;
    props: Omit<SandboxProps, 'projectName'>;
};

type Target = Placeholder & {id: number; temporaryScope?: string; container: HTMLElement};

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

function releaseTargets(current: Map<HTMLElement, Target>, next?: Map<HTMLElement, Target>) {
    const discarded = new Set<string>();
    for (const [element, target] of current) {
        const replacement = next?.get(element);
        if (!replacement && target.container !== element) {
            target.container.remove();
        }
        if (target.temporaryScope && target !== replacement) {
            discarded.add(target.temporaryScope);
        }
    }

    // Only invalidate the permanent scope when entering ambiguity. Reordering
    // existing copies must leave their independent temporary credentials intact.
    next?.forEach((target, element) => {
        if (target.temporaryScope && current.get(element) !== target) {
            discarded.add(target.scope);
        }
    });
    forgetSandboxAuth(discarded);
}

function validList(items: unknown, key: 'name' | 'type') {
    return (
        items === undefined ||
        (Array.isArray(items) && items.every((item) => typeof item?.[key] === 'string'))
    );
}

function readPlaceholder(element: HTMLElement, projectName: string): Placeholder | undefined {
    const encoded = element.dataset.props;
    if (!encoded) {
        return undefined;
    }

    try {
        const props: Placeholder['props'] & {server?: string; sandboxId?: string} = JSON.parse(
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
            (props.sandboxId !== undefined && typeof props.sandboxId !== 'string') ||
            !params.every((items) => validList(items, 'name')) ||
            !validList(props.security, 'type')
        ) {
            return undefined;
        }

        // The portal ID only lasts for this mount. Storage also has to survive a redirect.
        const operation = getCustomHostStorageKey({...props, projectName});
        const scope = JSON.stringify([operation, host, props.sandboxId]);
        return {element, encoded, scope, props: {...props, host}};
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

function countScopes(placeholders: Placeholder[]) {
    const counts = new Map<string, number>();
    for (const {scope, props} of placeholders) {
        if (props.security?.length || props.customHost) {
            counts.set(scope, (counts.get(scope) ?? 0) + 1);
        }
    }
    return counts;
}

export function useSandboxTargets() {
    const [targets, setTargets] = useState<Target[]>([]);

    useEffect(() => {
        let current = new Map<HTMLElement, Target>();
        let nextId = 0;

        function refresh() {
            const projectName =
                window.__DATA__?.props?.pageProps?.data?.viewerConfigParams?.['project-name'] ??
                'unknown-project';
            const placeholders = Array.from(
                document.querySelectorAll<HTMLElement>(selector),
                (element) => readPlaceholder(element, projectName),
            ).filter((entry) => entry !== undefined);
            const next = new Map<HTMLElement, Target>();
            const counts = countScopes(placeholders);

            for (const placeholder of placeholders) {
                const {element, encoded, scope} = placeholder;
                const previous = current.get(element);
                const duplicate = (counts.get(scope) ?? 0) > 1;
                if (
                    previous?.encoded === encoded &&
                    previous.scope === scope &&
                    (!duplicate || previous.temporaryScope)
                ) {
                    next.set(element, previous);
                    continue;
                }

                // Indistinguishable blocks cannot safely reclaim stored credentials after a
                // reload. Keep their live scopes private even when one of the copies disappears.
                next.set(element, {
                    ...placeholder,
                    id: nextId++,
                    temporaryScope: duplicate
                        ? crypto.getRandomValues(new Uint32Array(4)).join('-')
                        : undefined,
                    container: previous?.container ?? portalContainer(element),
                });
            }

            const targets = [...next.values()];
            // Consume a matching callback first so an ambiguous token is removed from the URL.
            restoreOAuth(targets);
            releaseTargets(current, next);
            current = next;
            setTargets(targets);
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
            releaseTargets(current);
        };
    }, []);

    return targets;
}
