import type {FC, PropsWithChildren} from 'react';
import type {RuntimeProps} from './types';

import {Component, Suspense, lazy} from 'react';
import {createPortal} from 'react-dom';

import {OAuthScope} from './hooks/useAuthSessionStorage';
import {useSandboxTargets} from './hooks/useSandboxTargets';
import {Sandbox} from './sandbox';
import {getCustomHostStorageKey} from './utils';
import './index.scss';

export type {RequestResult, RuntimeProps} from './types';

const SandboxDrawer = lazy(() => import('./drawer'));

// A malformed nested schema can fail while rendering a field, after parsing has succeeded.
class SandboxBoundary extends Component<PropsWithChildren> {
    static getDerivedStateFromError() {
        return {failed: true};
    }

    state = {failed: false};

    render() {
        return this.state.failed ? null : this.props.children;
    }
}

export const Runtime: FC<RuntimeProps> = ({onRequestResult, drawerTriggerContainer}) => {
    const targets = useSandboxTargets();
    if (!targets.length) {
        return null;
    }

    const projectName =
        window.__DATA__?.props?.pageProps?.data?.viewerConfigParams?.['project-name'] ??
        'unknown-project';
    const drawers = targets.filter(({props}) => props.presentation === 'drawer');
    const trigger = drawers.length === 1 ? drawerTriggerContainer : null;

    return targets.map(({container, props, id, isolated}) => {
        let operationKey = projectName;
        if (isolated || props.customHost) {
            try {
                operationKey = getCustomHostStorageKey({...props, projectName});
            } catch {
                // JSON strings can contain unpaired surrogates that cannot be URI-encoded.
                return null;
            }
        }

        // Authorization and custom hosts use the project name as their storage namespace.
        const scope = isolated ? JSON.stringify([operationKey, props.host, id]) : undefined;
        const sandboxProps = {...props, projectName: scope ?? projectName, onRequestResult};

        return createPortal(
            <SandboxBoundary>
                <OAuthScope.Provider value={scope}>
                    {props.presentation === 'drawer' ? (
                        <Suspense fallback={null}>
                            <SandboxDrawer {...sandboxProps} drawerTriggerContainer={trigger} />
                        </Suspense>
                    ) : (
                        <Sandbox {...sandboxProps} />
                    )}
                </OAuthScope.Provider>
            </SandboxBoundary>,
            container,
            JSON.stringify([id, operationKey]),
        );
    });
};
