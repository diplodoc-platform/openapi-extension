import type {OpenAPIV3} from 'openapi-types';

import {describe, expect, it} from 'vitest';

import {DocumentBuilder, run} from './__helpers__/run';

const recordSchema = {
    type: 'object',
    properties: {
        label: {type: 'string'},
        internal: {type: 'string', 'x-hidden': true},
        id: {type: 'integer', readOnly: true},
    },
} as const;

async function renderParameter(parameter: Partial<OpenAPIV3.ParameterObject>) {
    const spec = new DocumentBuilder('example-test')
        .component('Limit', {type: 'integer', example: 99})
        .component('Record', recordSchema)
        .parameter({name: 'input', in: 'query', ...parameter})
        .response(200, {description: 'OK'})
        .build();

    const files = await run(spec);

    const page = files.match('example-test').split('<div class="openapi-entity">')[0];

    return page.slice(page.indexOf('#|'), page.lastIndexOf('|#'));
}

describe('parameter examples', () => {
    it.each([
        {type: 'integer', example: 42},
        {type: 'number', example: 1.5},
        {type: 'boolean', example: true},
        {type: 'integer', example: 0},
        {type: 'boolean', example: false},
        {type: 'string', example: 'hello-world'},
        {type: 'string', nullable: true, example: null},
    ] as const)('renders $type example $example', async (schema) => {
        const table = await renderParameter({schema});

        expect(table).toContain(
            `_Example:_{.json-schema-reset .json-schema-example} \`${schema.example}\``,
        );
    });

    it.each([
        {type: 'string'},
        {type: 'string', format: 'uuid'},
        {type: 'integer', default: 42},
        {type: 'array', items: {type: 'string'}},
    ] as const)('omits missing examples for %j', async (schema) => {
        const table = await renderParameter({schema});

        expect(table).toContain('_input_');
        expect(table).not.toContain('json-schema-example');
    });

    it('uses the parameter value instead of the schema example', async () => {
        const table = await renderParameter({
            in: 'header',
            schema: {type: 'boolean', example: true},
            example: false,
        });

        expect(table).toContain('`false`');
        expect(table).not.toContain('`true`');
    });

    it('inherits a referenced schema example without an empty entry', async () => {
        const table = await renderParameter({schema: DocumentBuilder.ref('Limit')});

        expect(table).toContain('_Example:_');
        expect(table).toContain('`99`');
        expect(table).not.toContain('``');
    });

    it('uses named values instead of referenced schema examples', async () => {
        const table = await renderParameter({
            schema: DocumentBuilder.ref('Limit'),
            examples: {first: {value: 0}, second: {value: 42}, repeat: {value: 0}},
        });

        expect(table).toContain('**Examples**');
        expect(table.match(/`\d+`/g)).toEqual(['`0`', '`42`']);
    });

    it.each(['allOf', 'oneOf', 'anyOf'])(
        'overrides %s examples in the parameter row',
        async (key) => {
            const table = await renderParameter({
                schema: {[key]: [DocumentBuilder.ref('Limit')]},
                example: 42,
            });

            expect(table).toContain('[Limit](#entity-Limit)');
            expect(table.match(/`\d+`/g)).toEqual(['`42`']);
        },
    );

    it('keeps variant examples if the parameter has no override', async () => {
        const table = await renderParameter({schema: {allOf: [DocumentBuilder.ref('Limit')]}});

        expect(table).toContain('`99`');
    });

    it.each([
        {kind: 'inline', schema: recordSchema},
        {kind: 'referenced', schema: DocumentBuilder.ref('Record')},
        {kind: 'allOf', schema: {allOf: [DocumentBuilder.ref('Record')]}},
        {
            kind: 'oneOf',
            schema: {oneOf: [DocumentBuilder.ref('Record'), {type: 'string' as const}]},
        },
        {kind: 'anyOf', schema: {anyOf: [recordSchema, {type: 'string' as const}]}},
    ])('filters named examples against the $kind schema', async ({schema}) => {
        const value = {label: 'visible', id: 17, internal: 'hidden'};
        const table = await renderParameter({schema, examples: {sample: {value}}});

        expect(table).toContain('"label": "visible"');
        expect(table).not.toContain('"internal"');
        expect(table).not.toContain('"id"');
    });

    it('filters named dictionary examples without declared properties', async () => {
        const table = await renderParameter({
            schema: {type: 'object', additionalProperties: DocumentBuilder.ref('Record')},
            examples: {sample: {value: {first: {label: 'visible', id: 17, internal: 'hidden'}}}},
        });

        expect(table).toContain('"label": "visible"');
        expect(table).not.toContain('"internal"');
        expect(table).not.toContain('"id"');
    });

    it('filters nested array items without dropping undeclared properties', async () => {
        const table = await renderParameter({
            schema: {
                type: 'object',
                properties: {items: {type: 'array', items: DocumentBuilder.ref('Record')}},
            },
            example: {items: [{label: 'visible', id: 17, internal: 'hidden', extra: 0}]},
        });

        expect(table).toContain('"label": "visible"');
        expect(table).toContain('"extra": 0');
        expect(table).not.toContain('"internal"');
        expect(table).not.toContain('"id"');
    });

    it.each(['disabled', 'schema'])(
        'resolves a named example "%s" in OpenAPI 3.1',
        async (name) => {
            const files = await run(`
openapi: 3.1.0
info: {title: API, version: 1.0.0}
components:
  examples:
    off: {value: false}
paths:
  /test:
    get:
      operationId: sample
      parameters:
        - name: limit
          in: query
          schema: {type: integer, examples: [0, 42]}
        - name: enabled
          in: query
          schema: {type: boolean, examples: [true]}
          examples:
            ${name}: {$ref: '#/components/examples/off'}
      responses:
        '200': {description: OK}
`);

            const page = files.match('sample');

            expect(page).toContain('`0`');
            expect(page).toContain('`42`');
            expect(page).toContain('`false`');
            expect(page).not.toContain('`true`');
        },
    );

    it('preserves structured examples and omits external values', async () => {
        const table = await renderParameter({
            schema: {type: 'object', properties: {flag: {type: 'boolean'}}},
            examples: {
                local: {value: {flag: false}},
                remote: {externalValue: 'https://example.org'},
            },
        });

        expect(table).toContain('"flag": false');
        expect(table).not.toContain('[object Object]');
        expect(table).not.toContain('undefined');
    });
});
