import type {OpenAPIV3} from 'openapi-types';

import {describe, expect, it} from 'vitest';

import {DocumentBuilder, run} from './__helpers__/run';

const record = {
    type: 'object',
    properties: {
        label: {type: 'string'},
        internal: {type: 'string', 'x-hidden': true},
        id: {type: 'integer', readOnly: true},
        password: {type: 'string', writeOnly: true},
    },
} as const;

const value = {label: 'visible', internal: 'hidden', id: 17, password: 'request-only'};
const reference = DocumentBuilder.ref('Record');

async function renderBodies(schema: OpenAPIV3.SchemaObject, example: unknown) {
    const body = {schema: {type: 'object' as const, properties: {result: {...schema, example}}}};
    const spec = new DocumentBuilder('example-visibility')
        .component('Record', record)
        .request(body)
        .response(200, body)
        .build();
    const files = await run(spec);
    const [request, response] = files.match('example-visibility').split('## Responses');

    return {request, response};
}

describe('visibility of explicit examples', () => {
    it.each(['oneOf', 'anyOf'])('filters %s in request and response bodies', async (key) => {
        const {request, response} = await renderBodies(
            {[key]: [reference, {type: 'string'}]},
            value,
        );

        for (const body of [request, response]) {
            expect(body).toContain('"label": "visible"');
            expect(body).not.toContain('"internal"');
        }
        expect(request).toContain('"password": "request-only"');
        expect(request).not.toContain('"id": 17');
        expect(response).toContain('"id": 17');
        expect(response).not.toContain('"password": "request-only"');
    });

    it.each(['oneOf', 'anyOf'])('preserves visible fields of a tagged %s variant', async (key) => {
        const schema = {
            [key]: [
                {type: 'object', properties: {kind: {enum: ['public']}, label: {type: 'string'}}},
                {
                    type: 'object',
                    properties: {kind: {enum: ['private']}, label: {'x-hidden': true}},
                },
            ],
        };
        const {request, response} = await renderBodies(schema, {kind: 'public', label: 'visible'});

        for (const body of [request, response]) {
            expect(body).toContain('"label": "visible"');
        }
    });

    it('keeps visibility restrictions when no variant matches the tag', async () => {
        const schema = {
            oneOf: ['first', 'second'].map((kind) => ({
                ...record,
                properties: {...record.properties, kind: {type: 'string' as const, enum: [kind]}},
            })),
        };
        const {request, response} = await renderBodies(schema, {...value, kind: 'unknown'});

        for (const body of [request, response]) {
            expect(body).toContain('"kind": "unknown"');
            expect(body).not.toContain('"internal"');
        }
        expect(request).not.toContain('"id": 17');
        expect(response).not.toContain('"password": "request-only"');
    });

    it.each([
        {kind: 'inline', additionalProperties: record},
        {kind: 'referenced', additionalProperties: reference},
    ])(
        'filters each $kind dictionary value while preserving declared keys',
        async ({additionalProperties}) => {
            const schema = {
                type: 'object' as const,
                properties: {note: {type: 'object' as const}},
                additionalProperties,
            };
            const {request, response} = await renderBodies(schema, {
                note: {internal: 'declared'},
                first: value,
                second: {...value, label: 'another'},
            });

            for (const body of [request, response]) {
                expect(body).toContain('"internal": "declared"');
                expect(body).toContain('"label": "visible"');
                expect(body).toContain('"label": "another"');
                expect(body).not.toContain('"internal": "hidden"');
            }
            expect(request).toContain('"password": "request-only"');
            expect(request).not.toContain('"id": 17');
            expect(response).toContain('"id": 17');
            expect(response).not.toContain('"password": "request-only"');
        },
    );
});
