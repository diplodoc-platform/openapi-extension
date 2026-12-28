import type {JSONSchema} from '../index';

import {describe, expect, it, vi} from 'vitest';
import dedent from 'ts-dedent';

import {renderSchema} from '../index';

describe('renderSchema - references', () => {
    it.each([
        {format: 'uuid', sample: '123e4567-e89b-12d3-a456-426614174000'},
        {pattern: '^[0-9]{5}$', sample: '12345'},
    ])(
        'keeps the same field sample through a reference for $sample',
        ({sample, ...constraints}) => {
            const schema = {type: 'string', ...constraints};
            const options = {ref: (href: string) => ({href, schema}), readOnly: true};
            const field = renderSchema({$ref: '#/defs/Identifier'}, options);

            expect(field).toContain(`\`${sample}\``);
            expect(field.split('_Example:_')[1]).toEqual(
                renderSchema(schema, options).split('_Example:_')[1],
            );
        },
    );

    it('filters a response example through a reference without changing the source', () => {
        const example = {id: 42, password: 'secret', internal: 'private'};
        const schema = {
            type: 'object',
            properties: {
                id: {readOnly: true},
                password: {writeOnly: true},
                internal: {'x-hidden': true},
            },
        };
        const content = renderSchema(
            {$ref: '#/defs/User', example},
            {ref: (href) => ({href, schema}), readOnly: true},
        );

        expect(content).toContain('"id": 42');
        expect(content).not.toContain('secret');
        expect(content).not.toContain('private');
        expect(example).toEqual({id: 42, password: 'secret', internal: 'private'});
    });

    it('uses ref callback to format $ref label', () => {
        const ref = vi.fn((refId: string) => ({
            label: refId.split('/').pop() ?? refId,
            href: '#' + refId.slice(2).replace(/\//g, '-'),
            schema: {},
        }));

        const schema: JSONSchema = {
            type: 'object',
            properties: {
                address: {
                    $ref: '#/definitions/Address',
                    description: 'Ссылка на адрес',
                },
            },
        };

        const content = renderSchema(schema, {ref, suppressExamples: true});

        expect(ref).toHaveBeenCalledWith('#/definitions/Address');
        expect(content).toBe(dedent`
          {% cut "**Type**: object" %}

          #|
          || **Name** | **Description** ||
          ||

          _address_{.json-schema-reset .json-schema-property}
          {.table-cell}|
          **Type**: [Address](#definitions-Address)

          Ссылка на адрес
          {.table-cell}
          ||
          |#{.json-schema-properties}

          {% endcut %}
        `);
    });

    it('renders array of $ref using resolver', () => {
        const ref = vi.fn((refId: string) => ({
            label: refId.split('/').pop() ?? refId,
            href: '#' + refId.slice(2).replace(/\//g, '-'),
            schema: {},
        }));

        const schema: JSONSchema = {
            type: 'array',
            description: 'Коллекция адресов',
            items: {
                $ref: '#/definitions/Address',
            },
        };

        const content = renderSchema(schema, {ref, suppressExamples: true});

        expect(ref).toHaveBeenCalledWith('#/definitions/Address');
        expect(content).toBe(dedent`
          **Type**: [Address](#definitions-Address)[]

          Коллекция адресов
        `);
    });

    it('renders nested array of $ref with bracket notation', () => {
        const ref = vi.fn((refId: string) => ({
            label: refId.split('/').pop() ?? refId,
            href: '#' + refId.slice(2).replace(/\//g, '-'),
            schema: {},
        }));

        const schema: JSONSchema = {
            type: 'array',
            description: 'Матрица ссылок',
            items: {
                type: 'array',
                items: {
                    $ref: '#/definitions/Node',
                },
            },
        };

        const content = renderSchema(schema, {ref, suppressExamples: true});

        expect(ref).toHaveBeenCalledWith('#/definitions/Node');
        expect(content).toBe(dedent`
          **Type**: [Node](#definitions-Node)[][]

          Матрица ссылок
        `);
    });

    it('renders top-level $ref with before/after', () => {
        const ref = vi.fn((refId: string) => ({
            label: refId.split('/').pop() ?? refId,
            href: '#' + refId.slice(2).replace(/\//g, '-'),
            schema: {},
        }));

        const schema: JSONSchema = {
            $ref: '#/definitions/Address',
            description: 'Ссылка на определение адреса',
        };

        const content = renderSchema(schema, {
            before: '# Header',
            after: '---',
            ref,
            suppressExamples: true,
        });

        expect(content).toBe(dedent`
          # Header

          **Type**: [Address](#definitions-Address)

          Ссылка на определение адреса

          ---
        `);
    });

    it('falls back to description provided by ref metadata', () => {
        const ref = vi.fn((_refId: string) => ({
            label: 'Address',
            href: '#address',
            schema: {description: 'Описание адреса'},
        }));

        const schema: JSONSchema = {
            $ref: '#/definitions/Address',
        };

        const content = renderSchema(schema, {ref, suppressExamples: true});

        expect(content).toBe(dedent`
          **Type**: [Address](#address)

          Описание адреса
        `);
    });

    it('renders nullable $ref as union with null', () => {
        const ref = vi.fn((_refId: string) => ({
            label: 'User',
            href: '#user',
            schema: {},
        }));

        const schema: JSONSchema = {
            $ref: '#/definitions/User',
            nullable: true,
        };

        const content = renderSchema(schema, {ref, suppressExamples: true});

        expect(content).toBe(dedent`
          **Type**: [User](#user) | null
        `);
    });
});
