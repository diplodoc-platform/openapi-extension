import type {MarkdownIt, Token} from 'markdown-it';
import type {SandboxProps} from '../includer/models';

import {createHash} from 'node:crypto';
import {load} from 'js-yaml';

function isSandboxBlock(token: Token) {
    return token.type === 'fence' && token.info.match(/^\s*openapi-sandbox(\s*|$)/);
}

function applyTransforms({tokens}: {tokens: Token[]}) {
    const blocks = tokens.filter(isSandboxBlock);

    if (blocks.length) {
        blocks.forEach((token) => {
            const props = load(token.content) as (SandboxProps & {sandboxId?: string}) | null;

            // Keep examples and schemas out of storage keys. A distinct sandboxId in the
            // source also distinguishes otherwise identical fences.
            if (props?.security?.length || props?.customHost) {
                props.sandboxId = createHash('sha256').update(JSON.stringify(props)).digest('hex');
            }

            token.type =
                props?.presentation === 'drawer'
                    ? 'openapi_sandbox_drawer'
                    : 'openapi_sandbox_block';
            token.tag = 'div';
            token.attrSet('class', 'yfm-openapi-sandbox-js');
            token.attrSet('data-props', encodeURIComponent(JSON.stringify(props)));
            token.content = '';
        });
    }

    return true;
}

const openapiSandboxPlugin = (md: MarkdownIt) => {
    md.renderer.rules.openapi_sandbox_drawer = (tokens, index, _options, _env, renderer) =>
        `<div${renderer.renderAttrs(tokens[index])}></div>\n`;
    md.renderer.rules.openapi_sandbox_block = md.renderer.rules.openapi_sandbox_drawer;

    try {
        md.core.ruler.after('fence', 'openapi-sandbox', applyTransforms);
    } catch {
        md.core.ruler.push('openapi-sandbox', applyTransforms);
    }
};

export function transform() {
    return openapiSandboxPlugin;
}
