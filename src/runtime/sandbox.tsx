import type {FC, SyntheticEvent} from 'react';
import type {FormState, SandboxRuntimeProps} from './types';

import {useContext, useRef, useState} from 'react';
import {Button, TextInput, Text as UIKitText} from '@gravity-ui/uikit';

import {Text, yfmSandbox} from '../plugin/constants';

import {BodyFormData, BodyJson, Column, Params, Result, Security} from './components';
import {SandboxScope, createOAuthState} from './hooks/useAuthSessionStorage';
import {
    collectErrors,
    collectValues,
    getAuthScope,
    getCustomHost,
    prepareRequest,
    storeCustomHost,
} from './utils';
import './sandbox.scss';

export type SandboxRequest = {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string | FormData;
};

function joinEndpoint(host: string, path: string) {
    let end = host.length;
    while (end && host[end - 1] === '/') {
        end--;
    }

    return host.slice(0, end) + '/' + path.replace(/^\/+/, '');
}

export function useSandboxForm(props: SandboxRuntimeProps, onFormat?: () => void) {
    const refs = {
        path: useRef<Params>(null),
        search: useRef<Params>(null),
        headers: useRef<Params>(null),
        bodyJson: useRef<BodyJson>(null),
        bodyFormData: useRef<BodyFormData>(null),
    };
    const defaultHost = props.host ?? '';
    const scope = useContext(SandboxScope);
    const hostStorageKey = props.customHost ? scope : null;
    const [host, setHost] = useState(() =>
        hostStorageKey ? getCustomHost(hostStorageKey, defaultHost) : defaultHost,
    );

    const requestHost = props.customHost ? host.trim() || defaultHost : defaultHost;
    const endpoint = joinEndpoint(requestHost, props.path);
    const authScope = getAuthScope(props.projectName, endpoint);

    const rememberHost = () => {
        if (hostStorageKey) {
            storeCustomHost(hostStorageKey, requestHost);
        }
    };

    const startOAuth =
        scope && authScope
            ? () => {
                  // The user can authorize a custom host before submitting the first request.
                  rememberHost();
                  return createOAuthState(scope, authScope);
              }
            : undefined;

    const getRequest = (): SandboxRequest => {
        const values = collectValues(refs) as FormState;
        const {url, headers, body} = prepareRequest(
            endpoint,
            values,
            props.projectName,
            props.bodyType,
            props.security,
        );

        return {url, method: props.method, headers, ...body};
    };

    const submit = () => {
        if (collectErrors(refs)) {
            return;
        }

        if (props.customHost) {
            setHost(requestHost);
            rememberHost();
        }

        const {url, ...options} = getRequest();
        const request = fetch(url, options);
        const {method, onRequestResult} = props;

        if (onRequestResult) {
            const [path] = props.path.split(/[?#]/, 1);

            request
                .then(
                    (response) =>
                        onRequestResult({method, path, statusCode: response.status || null}),
                    () => onRequestResult({method, path, statusCode: null}),
                )
                .catch(() => undefined);
        }

        return request;
    };

    const hostField = props.customHost && (
        <Column gap={5}>
            <UIKitText variant="body-2">{Text.HOST_FIELD}</UIKitText>
            <TextInput value={host} name="host" onUpdate={setHost} />
        </Column>
    );
    const parameters = (
        <>
            <Params
                ref={refs.path}
                title={Text.PATH_PARAMS_SECTION_TITLE}
                params={props.pathParams}
            />
            <Params
                ref={refs.search}
                title={Text.QUERY_PARAMS_SECTION_TITLE}
                params={props.searchParams}
            />
            <Params
                ref={refs.headers}
                title={Text.HEADER_PARAMS_SECTION_TITLE}
                params={props.headers}
            />
            <BodyJson
                ref={refs.bodyJson}
                value={props.body}
                bodyType={props.bodyType}
                editor={props.presentation === 'drawer'}
                onFormat={onFormat}
            />
            <BodyFormData
                ref={refs.bodyFormData}
                schema={props.schema}
                example={props.body}
                bodyType={props.bodyType}
            />
        </>
    );

    return {hostField, parameters, endpoint, authScope, startOAuth, getRequest, submit};
}

export const Sandbox: FC<SandboxRuntimeProps> = (props) => {
    const {hostField, parameters, authScope, startOAuth, submit} = useSandboxForm(props);
    const [request, setRequest] = useState<Promise<Response> | null>(null);

    const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
        event.preventDefault();
        const next = submit();
        if (next) {
            setRequest(next);
        }
    };

    return (
        <form onSubmit={onSubmit} className={yfmSandbox()}>
            <Column>
                {hostField}
                {authScope && (
                    <Security
                        key={authScope}
                        security={props.security}
                        projectName={authScope}
                        startOAuth={startOAuth}
                    />
                )}
                {parameters}
                <div>
                    <Button size="l" view="action" type="submit">
                        {Text.BUTTON_SUBMIT}
                    </Button>
                </div>
                {request && <Result request={request} />}
            </Column>
        </form>
    );
};
