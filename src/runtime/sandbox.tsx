import type {FC, SyntheticEvent} from 'react';
import type {FormState, SandboxRuntimeProps} from './types';

import {useRef, useState} from 'react';
import {Button, TextInput, Text as UIKitText} from '@gravity-ui/uikit';

import {Text, yfmSandbox} from '../plugin/constants';

import {BodyFormData, BodyJson, Column, Params, Result, Security} from './components';
import {
    collectErrors,
    collectValues,
    getCustomHost,
    getCustomHostStorageKey,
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

function getApiRoot(host: string) {
    try {
        const {origin, pathname, protocol} = new URL(host || '/', document.baseURI);

        return protocol === 'http:' || protocol === 'https:'
            ? origin + pathname.replace(/\/+$/, '')
            : undefined;
    } catch {
        return undefined;
    }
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
    const hostStorageKey = props.customHost ? getCustomHostStorageKey(props) : null;
    const [host, setHost] = useState(() =>
        hostStorageKey ? getCustomHost(hostStorageKey, defaultHost) : defaultHost,
    );

    const requestHost = props.customHost ? host.trim() || defaultHost : defaultHost;

    const getRequest = (): SandboxRequest => {
        const values = collectValues(refs) as FormState;
        const {url, headers, body} = prepareRequest(
            requestHost + '/' + props.path,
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

        if (props.customHost && hostStorageKey) {
            setHost(requestHost);
            storeCustomHost(hostStorageKey, requestHost);
        }

        const {url, ...options} = getRequest();
        const request = fetch(url, options);
        const {method, onRequestResult} = props;

        if (onRequestResult) {
            const [path] = props.path.split(/[?#]/, 1);
            const apiRoot = requestHost === defaultHost ? getApiRoot(defaultHost) : undefined;
            const {origin, pathname} = window.location;
            const report = (statusCode: number | null) =>
                onRequestResult({
                    method,
                    path,
                    statusCode,
                    apiRoot,
                    documentUrl: origin + pathname,
                });

            request
                .then(
                    (response) => report(response.status || null),
                    () => report(null),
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

    return {hostField, parameters, requestHost, getRequest, submit};
}

export const Sandbox: FC<SandboxRuntimeProps> = (props) => {
    const {hostField, parameters, submit} = useSandboxForm(props);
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
                <Security security={props.security} projectName={props.projectName} />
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
