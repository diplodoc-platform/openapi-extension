import type {ReactNode, SyntheticEvent} from 'react';
import type {SandboxRequest} from './sandbox';
import type {ResponseState, SandboxRuntimeProps} from './types';

import {useEffect, useReducer, useState} from 'react';
import {createPortal} from 'react-dom';
import {
    ArrowToggle,
    Button,
    ClipboardButton,
    Drawer,
    Icon,
    SegmentedRadioGroup,
    Text,
} from '@gravity-ui/uikit';
import {Xmark} from '@gravity-ui/icons';

import {yfmSandbox} from '../plugin/constants';

import {DrawerSecurity} from './components/DrawerSecurity';
import {processResponse} from './components/Result';
import {ResponsePart} from './components/Response';
import {requestExample} from './request-example';
import {useSandboxForm} from './sandbox';

const captions = {
    en: {
        title: 'Test API',
        auth: 'Authorization',
        params: 'Request parameters',
        code: 'Request code',
        response: 'Response',
        run: 'Run',
        close: 'Close',
        noAuth: 'No authorization required.',
        noParams: 'This operation has no parameters.',
        invalidUrl: 'Enter a valid request URL.',
    },
    ru: {
        title: 'Протестировать API',
        auth: 'Авторизация',
        params: 'Параметры запроса',
        code: 'Код запроса',
        response: 'Ответ',
        run: 'Выполнить',
        close: 'Закрыть',
        noAuth: 'Авторизация не требуется.',
        noParams: 'У этого метода нет параметров.',
        invalidUrl: 'Введите корректный URL запроса.',
    },
};

type SectionProps = {
    title: string;
    expanded: boolean;
    onToggle: () => void;
    disabled?: boolean;
    status?: number;
    children: ReactNode;
};

function Section({title, expanded, onToggle, disabled, status, children}: Readonly<SectionProps>) {
    return (
        <section className={yfmSandbox('section')}>
            <button
                className={yfmSandbox('section-toggle')}
                type="button"
                aria-expanded={expanded}
                disabled={disabled}
                onClick={onToggle}
            >
                <Text variant="subheader-2">{title}</Text>
                {status !== undefined && (
                    <Text color={status < 300 ? 'positive' : 'danger'}>{status}</Text>
                )}
                <ArrowToggle direction={expanded ? 'top' : 'bottom'} />
            </button>
            <div hidden={!expanded} className={yfmSandbox('section-body')}>
                {children}
            </div>
        </section>
    );
}

function CodeBlock({code}: Readonly<{code: string}>) {
    return (
        <div className={yfmSandbox('code')}>
            <pre>
                <code>{code}</code>
            </pre>
            <ClipboardButton text={code} />
        </div>
    );
}

function Examples({
    getRequest,
    invalidUrl,
}: Readonly<{
    getRequest: () => SandboxRequest;
    invalidUrl: string;
}>) {
    const [language, setLanguage] = useState<'cURL' | 'JavaScript'>('cURL');
    const [code, setCode] = useState<string | null>(null);

    // Field components expose their current values through refs after React commits the form.
    useEffect(() => {
        try {
            const request = getRequest();
            const url = new URL(request.url, document.baseURI).href;
            setCode(requestExample({...request, url}, language));
        } catch {
            setCode(null);
        }
    }, [getRequest, language]);

    return (
        <>
            <SegmentedRadioGroup<'cURL' | 'JavaScript'>
                value={language}
                options={[
                    {value: 'cURL', content: 'cURL'},
                    {value: 'JavaScript', content: 'JavaScript (Axios)'},
                ]}
                onUpdate={setLanguage}
            />
            {code === null ? <Text color="danger">{invalidUrl}</Text> : <CodeBlock code={code} />}
        </>
    );
}

function DrawerForm({
    operation,
    labels,
    close,
}: Readonly<{
    operation: SandboxRuntimeProps;
    labels: typeof captions.en;
    close: () => void;
}>) {
    const [, refreshExamples] = useReducer((revision: number) => revision + 1, 0);
    const {parameters, hostField, endpoint, authScope, startOAuth, getRequest, submit} =
        useSandboxForm(operation, refreshExamples);
    const [authOpen, setAuthOpen] = useState(true);
    const [paramsOpen, setParamsOpen] = useState(true);
    const [examplesOpen, setExamplesOpen] = useState(false);
    const [responseOpen, setResponseOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<number>();
    const [response, setResponse] = useState<ResponseState>();
    const [error, setError] = useState<string>();
    const hasParams =
        operation.customHost ||
        operation.pathParams?.length ||
        operation.searchParams?.length ||
        operation.headers?.length ||
        operation.bodyType;

    async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault();
        if (loading) {
            return;
        }

        const request = submit();
        if (!request) {
            setParamsOpen(true);
            return;
        }

        setLoading(true);
        setStatus(undefined);
        setResponseOpen(false);
        setResponse(undefined);
        setError(undefined);
        try {
            const result = await request;
            setStatus(result.status);
            setResponse(await processResponse(result));
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : String(reason));
        } finally {
            setLoading(false);
            setResponseOpen(true);
        }
    }

    return (
        <form className={yfmSandbox('drawer-form')} onSubmit={onSubmit} onChange={refreshExamples}>
            <div className={yfmSandbox('drawer-scroll')}>
                <header className={yfmSandbox('drawer-header')}>
                    <Text variant="subheader-3">{labels.title}</Text>
                    <Button view="flat" type="button" aria-label={labels.close} onClick={close}>
                        <Icon data={Xmark} />
                    </Button>
                </header>
                <pre className={yfmSandbox('endpoint')}>
                    <code>
                        {operation.method.toUpperCase()} {endpoint}
                    </code>
                </pre>
                <Section
                    title={labels.auth}
                    expanded={authOpen}
                    onToggle={() => setAuthOpen(!authOpen)}
                >
                    {operation.security?.length && authScope ? (
                        <DrawerSecurity
                            key={authScope}
                            security={operation.security}
                            projectName={authScope}
                            startOAuth={startOAuth}
                            onUpdate={refreshExamples}
                        />
                    ) : (
                        labels.noAuth
                    )}
                </Section>
                <Section
                    title={labels.params}
                    expanded={paramsOpen}
                    onToggle={() => setParamsOpen(!paramsOpen)}
                >
                    {hostField}
                    {parameters}
                    {!hasParams && labels.noParams}
                </Section>
                <Section
                    title={labels.code}
                    expanded={examplesOpen}
                    onToggle={() => setExamplesOpen(!examplesOpen)}
                >
                    {examplesOpen && (
                        <Examples getRequest={getRequest} invalidUrl={labels.invalidUrl} />
                    )}
                </Section>
                <Section
                    title={labels.response}
                    status={status}
                    expanded={responseOpen && !loading}
                    disabled={!response && error === undefined}
                    onToggle={() => setResponseOpen(!responseOpen)}
                >
                    {error !== undefined && <div role="alert">{error}</div>}
                    {response?.file && <ResponsePart response={response} />}
                    {response?.text !== undefined && <CodeBlock code={response.text} />}
                </Section>
            </div>
            <footer className={yfmSandbox('drawer-footer')}>
                <Button view="action" type="submit" loading={loading}>
                    {labels.run}
                </Button>
            </footer>
        </form>
    );
}

export default function SandboxDrawer(props: Readonly<SandboxRuntimeProps>) {
    const [open, setOpen] = useState(false);
    const labels = document.documentElement.lang.toLowerCase().startsWith('ru')
        ? captions.ru
        : captions.en;

    const trigger = (
        <div className={yfmSandbox('drawer-trigger')}>
            <Button view="action" size="l" aria-haspopup="dialog" onClick={() => setOpen(true)}>
                {labels.title}
            </Button>
        </div>
    );

    return (
        <>
            {props.drawerTriggerContainer
                ? createPortal(trigger, props.drawerTriggerContainer)
                : trigger}
            <Drawer
                open={open}
                onOpenChange={setOpen}
                aria-label={labels.title}
                placement="right"
                minSize={400}
                maxSize={800}
                resizable
                hideVeil
                disableOutsideClick
                disableBodyScrollLock
                style={{position: 'fixed'}}
                keepMounted
            >
                <DrawerForm operation={props} labels={labels} close={() => setOpen(false)} />
            </Drawer>
        </>
    );
}
