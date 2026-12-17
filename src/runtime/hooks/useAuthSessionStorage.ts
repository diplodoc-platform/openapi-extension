import type {V3SecurityType} from '../../includer/models';

import {createContext, useCallback, useState} from 'react';

import {getSelectedAuth, setAuth as setAuthFromUtils} from '../utils';

// A null scope marks indistinguishable copies that cannot persist across reloads.
export const SandboxScope = createContext<string | null>(null);

const statePrefix = 'yfm-sandbox:oauth:';

// Only the operation that started an implicit flow may consume its URL fragment.
export function createOAuthState(scope: string) {
    const state = statePrefix + crypto.getRandomValues(new Uint32Array(4)).join('-');
    sessionStorage.setItem(statePrefix + scope, state);
    return state;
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

    const target = targets.find(({scope}) => sessionStorage.getItem(statePrefix + scope) === state);
    if (!target) {
        return;
    }

    sessionStorage.removeItem(statePrefix + target.scope);
    const url = new URL(window.location.href);
    url.hash = '';
    window.history.replaceState(window.history.state, document.title, url);
    if (!target.temporaryScope) {
        setAuthFromUtils(target.scope, {type: 'oauth2', value: token});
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
