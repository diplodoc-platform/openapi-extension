import type {FC, PropsWithChildren} from 'react';
import type {RuntimeProps} from './types';

import {Component, Suspense, lazy} from 'react';
import {createPortal} from 'react-dom';

import {SandboxScope} from './hooks/useAuthSessionStorage';
import {useSandboxTargets} from './hooks/useSandboxTargets';
import {Sandbox} from './sandbox';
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
    const drawers = targets.filter(({props}) => props.presentation === 'drawer');
    const trigger = drawers.length === 1 ? drawerTriggerContainer : null;

    return targets.map(({container, props, id, scope, temporaryScope}) => {
        const sandboxProps = {...props, projectName: temporaryScope ?? scope, onRequestResult};

        return createPortal(
            <SandboxBoundary>
                <SandboxScope.Provider value={temporaryScope ? null : scope}>
                    {props.presentation === 'drawer' ? (
                        <Suspense fallback={null}>
                            <SandboxDrawer {...sandboxProps} drawerTriggerContainer={trigger} />
                        </Suspense>
                    ) : (
                        <Sandbox {...sandboxProps} />
                    )}
                </SandboxScope.Provider>
            </SandboxBoundary>,
            container,
            id,
        );
    });
};
