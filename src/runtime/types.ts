import type {SandboxProps} from '../includer/models';

export type RequestResult = {
    method: string;
    path: string;
    statusCode: number | null;
    apiRoot?: string;
    documentUrl?: string;
};

export type RuntimeProps = {
    drawerTriggerContainer?: HTMLElement | null;
    onRequestResult?: (result: RequestResult) => void | Promise<void>;
};

export type SandboxRuntimeProps = SandboxProps & RuntimeProps;

export interface Field<T = unknown, E = unknown> {
    validate(): Nullable<E>;

    value(): Nullable<T>;
}

export type FormState = {
    path: Record<string, string>;
    search: Record<string, string>;
    headers: Record<string, string>;
    bodyJson?: string;
    bodyFormData?: FormData;
};

export type ResponseState = {
    url: string;
    status: number;
    text?: string;
    file?: {
        blob: Blob;
        name: string;
    };
};

export type ErrorState = {
    message: string;
};

export type Nullable<T> = T | null | undefined;
