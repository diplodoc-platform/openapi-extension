import type {V3SecurityType} from '../../includer/models';

import {createContext, useCallback, useState} from 'react';

import {authPrefix, getSelectedAuth, setAuth as setAuthFromUtils} from '../utils';

// A null scope marks indistinguishable copies that cannot persist across reloads.
export const SandboxScope = createContext<string | null>(null);

const statePrefix = 'yfm-sandbox:oauth:';

// Only the operation that started an implicit flow may consume its URL fragment.
export function createOAuthState(scope: string, authScope: string) {
    const state = statePrefix + crypto.getRandomValues(new Uint32Array(4)).join('-');
    const prefix = authPrefix(scope);
    sessionStorage.setItem(prefix + 'state', state);
    sessionStorage.setItem(prefix + 'destination', authScope);
    return state;
}

// Drop all origins, inactive drawer schemes and pending redirects for these blocks only.
export function forgetSandboxAuth(scopes: ReadonlySet<string>) {
    if (!scopes.size) {
        return;
    }

    const prefixes = Array.from(scopes, authPrefix);
    try {
        for (const key of Object.keys(sessionStorage)) {
            if (prefixes.some((prefix) => key.startsWith(prefix))) {
                sessionStorage.removeItem(key);
            }
        }
    } catch {
        // Storage access can be disabled for embedded pages.
    }
}

// Resolve callbacks before mounting any form, including lazy drawers.
export function restoreOAuth(
    targets: {scope: string; temporaryScope?: string; element: HTMLElement}[],
) {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('access_token');
    const state = params.get('state');
    if (!token || !state?.startsWith(statePrefix)) {
        return;
    }

    const target = targets.find(
        ({scope}) => sessionStorage.getItem(authPrefix(scope) + 'state') === state,
    );
    if (!target) {
        return;
    }

    const prefix = authPrefix(target.scope);
    const destination = sessionStorage.getItem(prefix + 'destination');
    sessionStorage.removeItem(prefix + 'state');
    sessionStorage.removeItem(prefix + 'destination');
    const url = new URL(window.location.href);
    url.hash = '';
    window.history.replaceState(window.history.state, document.title, url);
    if (!target.temporaryScope && destination?.startsWith(prefix)) {
        setAuthFromUtils(destination, {type: 'oauth2', value: token});
        target.element
            .closest('.openapi')
            ?.querySelector<HTMLElement>('.yfm-tab:nth-child(2)')
            ?.click();
    }
}

type UseAuthSessionStorageProps = {
    initialType: V3SecurityType | undefined;
    projectName: string;
};

type UseAuthSessionStorageResult = [
    {type: V3SecurityType | undefined; value: string},
    (params: {type: V3SecurityType; value: string}) => void,
];

export const useAuthSessionStorage = (
    props: UseAuthSessionStorageProps,
): UseAuthSessionStorageResult => {
    const {projectName} = props;
    const [state, setState] = useState<{type: V3SecurityType | undefined; value: string}>(() => {
        const saved = getSelectedAuth(projectName);
        return {type: saved.type ?? props.initialType, value: saved.value ?? ''};
    });

    const setAuth = useCallback(
        (newAuth: {type: V3SecurityType; value: string}) => {
            setState(newAuth);
            setAuthFromUtils(projectName, newAuth);
        },
        [projectName],
    );

    return [state, setAuth];
};
