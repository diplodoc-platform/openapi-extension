import type {SandboxProps} from '../includer/models';
import type {SandboxRequest} from './sandbox';

import {useRef, useState} from 'react';
import {Button, ClipboardButton, Dialog} from '@gravity-ui/uikit';

import {yfmSandbox} from '../plugin/constants';

import {requestExample} from './request-example';
import {Sandbox} from './sandbox';

export default function SandboxDrawer(props: SandboxProps) {
    const [open, setOpen] = useState(false);
    const [example, setExample] = useState<{language: string; code: string} | null>(null);
    const [exampleError, setExampleError] = useState('');
    const codeRef = useRef<HTMLPreElement>(null);
    const label = document.documentElement.lang.toLowerCase().startsWith('ru')
        ? 'Протестировать API'
        : 'Test API';

    const showExample = (request: SandboxRequest, language: 'cURL' | 'JavaScript') => {
        try {
            const url = new URL(request.url, document.baseURI).href;
            setExample({language, code: requestExample({...request, url}, language)});
            setExampleError('');
        } catch {
            setExampleError('Enter a valid request URL.');
        }
    };

    const examples = (getRequest: () => SandboxRequest) => (
        <div className={yfmSandbox('examples')}>
            {(['cURL', 'JavaScript'] as const).map((language) => (
                <Button
                    key={language}
                    type="button"
                    onClick={() => showExample(getRequest(), language)}
                >
                    {language}
                </Button>
            ))}
            {exampleError && <span role="alert">{exampleError}</span>}
        </div>
    );

    return (
        <>
            <Button view="action" size="l" aria-haspopup="dialog" onClick={() => setOpen(true)}>
                {label}
            </Button>
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                aria-label={label}
                className={yfmSandbox('drawer')}
                modalClassName={yfmSandbox('drawer-modal')}
                contentOverflow="auto"
                keepMounted
            >
                <Dialog.Header caption={label} />
                <Dialog.Body>
                    <p className={yfmSandbox('endpoint')}>
                        <code>
                            {props.method.toUpperCase()} /{props.path}
                        </code>
                    </p>
                    <Sandbox {...props} renderExamples={examples} />
                </Dialog.Body>
                {example && (
                    <Dialog
                        open
                        initialFocus={codeRef}
                        aria-label={example.language}
                        onClose={() => setExample(null)}
                    >
                        <Dialog.Header caption={example.language} />
                        <Dialog.Body>
                            <pre ref={codeRef} tabIndex={-1} className={yfmSandbox('example-code')}>
                                {example.code}
                            </pre>
                            <ClipboardButton text={example.code} />
                        </Dialog.Body>
                    </Dialog>
                )}
            </Dialog>
        </>
    );
}
