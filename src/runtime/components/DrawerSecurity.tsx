import type {OpenAPIV3} from 'openapi-types';
import type {V3SecurityType} from '../../includer/models';

import {SegmentedRadioGroup, Text, TextInput} from '@gravity-ui/uikit';

import {useAuthSessionStorage} from '../hooks/useAuthSessionStorage';
import {isV3SecurityApiKey, isV3SecurityOAuthInline} from '../utils';

import {Column} from './Column';
import {SecurityTab} from './Security';

interface DrawerSecurityProps {
    security: OpenAPIV3.SecuritySchemeObject[];
    projectName: string;
    startOAuth?: () => string;
    onUpdate: () => void;
}

export function DrawerSecurity({
    security,
    projectName,
    startOAuth,
    onUpdate,
}: Readonly<DrawerSecurityProps>) {
    const [auth, setAuth] = useAuthSessionStorage({projectName, initialType: security[0]?.type});
    const scheme = security.find(({type}) => type === auth.type) ?? security[0];
    const value = auth.type === scheme.type ? auth.value : '';

    const save: typeof setAuth = (next) => {
        setAuth(next);
        onUpdate();
    };

    const selectScheme = (type: V3SecurityType) => {
        if (type === auth.type) {
            return;
        }

        const keyFor = (schemeType: V3SecurityType) => `${projectName}:drawer:${schemeType}`;
        if (auth.type) {
            sessionStorage.setItem(keyFor(auth.type), auth.value);
        }

        const selectedKey = keyFor(type);
        save({type, value: sessionStorage.getItem(selectedKey) ?? ''});
        sessionStorage.removeItem(selectedKey);
    };

    return (
        <Column gap={8}>
            {security.length > 1 && (
                <SegmentedRadioGroup<V3SecurityType>
                    value={scheme.type}
                    options={security.map(({type}) => ({value: type, content: type}))}
                    onUpdate={selectScheme}
                />
            )}
            {isV3SecurityApiKey(scheme) || isV3SecurityOAuthInline(scheme) ? (
                <label>
                    <Text variant="body-1">
                        {isV3SecurityApiKey(scheme) ? scheme.name : 'Bearer token'}
                    </Text>
                    <TextInput
                        type="password"
                        autoComplete="off"
                        value={value}
                        onUpdate={(credential) => save({type: scheme.type, value: credential})}
                    />
                </label>
            ) : (
                <SecurityTab
                    key={scheme.type}
                    startOAuth={startOAuth}
                    security={scheme}
                    initialValue={value}
                    setAuth={save}
                    close={() => {}}
                />
            )}
        </Column>
    );
}
