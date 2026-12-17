import type {V3SecurityType} from '../../includer/models';

import {createContext, useCallback, useContext, useState} from 'react';

import {getSelectedAuth, setAuth as setAuthFromUtils} from '../utils';

export const OAuthScope = createContext<string | undefined>(undefined);

const statePrefix = 'yfm-sandbox:oauth:';

// Only the operation that started an implicit flow may consume its URL fragment.
export function createOAuthState(scope: string) {
    const state = statePrefix + crypto.getRandomValues(new Uint32Array(4)).join('-');
    sessionStorage.setItem(statePrefix + scope, state);
    return state;
}

function matchesOAuthState(scope: string | undefined, state: string | null) {
    if (!scope) {
        return !state?.startsWith(statePrefix);
    }

    if (!state || sessionStorage.getItem(statePrefix + scope) !== state) {
        return false;
    }

    sessionStorage.removeItem(statePrefix + scope);
    return true;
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
    const scope = useContext(OAuthScope);
    const [state, setState] = useState<{type: V3SecurityType | undefined; value: string}>(
        createGetInitialAuthFunction(props, scope),
    );

    const setAuth = useCallback(
        (newAuth: {type: V3SecurityType; value: string}) => {
            setState(newAuth);
            setAuthFromUtils(projectName, newAuth);
        },
        [projectName],
    );

    return [state, setAuth];
};

function createGetInitialAuthFunction(
    {projectName, initialType}: UseAuthSessionStorageProps,
    scope?: string,
) {
    return () => {
        const hash = window.location.hash;
        if (hash.includes('access_token=')) {
            const searchParams = new URLSearchParams(hash.slice(1));
            const tokenValue = searchParams.get('access_token');
            if (tokenValue && matchesOAuthState(scope, searchParams.get('state'))) {
                if (!scope) {
                    document
                        .querySelector('.openapi')
                        ?.querySelector<HTMLDivElement>('.yfm-tab:nth-child(2)')
                        ?.click();
                }
                const newUrl = new URL(window.location.toString());
                newUrl.hash = '';
                window.history.replaceState(null, document.title, newUrl);
                const auth = {type: 'oauth2' as const, value: tokenValue};
                setAuthFromUtils(projectName, auth);
                return auth;
            }
        }

        return {
            type: getSelectedAuth(projectName).type ?? initialType,
            value: getSelectedAuth(projectName).value ?? '',
        };
    };
}
