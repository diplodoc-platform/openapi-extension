import type {JSONSchema, RenderContext} from './jsonSchema';

import {block, code, cut} from '../../common';

import {decorate, has, overridesSchemaExamples, traverseSchemaRefs} from './utils';
import {normalizeSchema} from './normalizeSchema';

const FORMAT_SAMPLES: Record<string, string> = {
    email: 'user@example.com',
    'date-time': '2025-01-01T00:00:00Z',
    date: '2025-01-01',
    time: '12:00:00',
    uri: 'https://example.com',
    url: 'https://example.com',
    hostname: 'example.com',
    ipv4: '192.168.0.1',
    ipv6: '2001:db8::1',
    uuid: '123e4567-e89b-12d3-a456-426614174000',
};

const MAX_DEPTH = 5;

// Common pattern examples for better readability
const PATTERN_EXAMPLES: Record<string, string> = {
    '^[0-9]{5}$': '12345',
    '^[0-9]{5}(-[0-9]{4})?$': '12345-6789',
    '^[A-Z]{2}[0-9]{5}$': 'AB12345',
    '^[A-Z]+$': 'EXAMPLE',
    '^[0-9]+$': '123',
    '^[a-zA-Z0-9]+$': 'abc123',
    '^\\d{4}-\\d{2}-\\d{2}$': '2025-01-15',
    '^#[0-9a-fA-F]{6}$': '#FF5733',
    '^\\+?[0-9\\s-()]+$': '+7 (555) 123-4567',
};

function generatePatternExample(pattern: string): string | undefined {
    // Check for exact match in known patterns
    if (PATTERN_EXAMPLES[pattern]) {
        return PATTERN_EXAMPLES[pattern];
    }

    // Try to generate simple examples from common pattern elements
    // This is a simplified heuristic, not a full regex generator

    // Numbers: ^[0-9]{N}$ or ^\d{N}$
    const digitMatch = pattern.match(/^\^?\\?d?\[0-9\]\{(\d+)\}\$?$/);
    if (digitMatch) {
        const length = parseInt(digitMatch[1], 10);
        return '1'.repeat(Math.min(length, 10));
    }

    // Letters: ^[a-z]{N}$ or ^[A-Z]{N}$
    const letterMatch = pattern.match(/^\^?\[([a-zA-Z]-[a-zA-Z])\]\{(\d+)\}\$?$/);
    if (letterMatch) {
        const length = parseInt(letterMatch[2], 10);
        const isUpper = letterMatch[1].includes('A-Z');
        return (isUpper ? 'A' : 'a').repeat(Math.min(length, 10));
    }

    // Alphanumeric: ^[a-zA-Z0-9]{N}$
    const alphanumMatch = pattern.match(/^\^?\[a-zA-Z0-9\]\{(\d+)\}\$?$/);
    if (alphanumMatch) {
        const length = parseInt(alphanumMatch[1], 10);
        return 'abc123'.slice(0, Math.min(length, 10)).padEnd(Math.min(length, 10), 'x');
    }

    return undefined;
}

interface GenerationState {
    depth: number;
    seenRefs: Set<string>;
    /**
     * When true, direct examples may be taken from `default` / `const`
     * in addition to `example` / `examples` / `enum`.
     * Used when generating composite (object) examples, but not for
     * top-level scalar examples to avoid noisy duplication with defaults.
     */
    useDefaultConst: boolean;
}

interface Collector {
    list: unknown[];
    keys: Set<string>;
}

function createCollector(): Collector {
    return {
        list: [],
        keys: new Set<string>(),
    };
}

function stableStringify(value: unknown): string {
    return JSON.stringify(value, (_key, current) => {
        if (current && typeof current === 'object' && !Array.isArray(current)) {
            const sorted: Record<string, unknown> = {};
            for (const key of Object.keys(current as Record<string, unknown>).sort()) {
                sorted[key] = (current as Record<string, unknown>)[key];
            }
            return sorted;
        }
        return current;
    });
}

function addExample(collector: Collector, value: unknown): void {
    if (value === undefined) {
        return;
    }

    const key = stableStringify(value);
    if (collector.keys.has(key)) {
        return;
    }

    collector.keys.add(key);
    collector.list.push(value);
}

function isPropertyVisible(property: JSONSchema | undefined, context: RenderContext): boolean {
    if (!property) {
        return true;
    }

    if (property['x-hidden'] === true) {
        return false;
    }

    if (context.writeOnly && property.readOnly === true) {
        return false;
    }

    if (context.readOnly && property.writeOnly === true) {
        return false;
    }

    return true;
}

function inferType(schema: JSONSchema | undefined): string | undefined {
    if (!schema) {
        return undefined;
    }

    if (typeof schema.type === 'string') {
        return schema.type;
    }

    if (Array.isArray(schema.type) && schema.type.length > 0) {
        const first = schema.type.find(
            (candidate): candidate is string => typeof candidate === 'string',
        );
        if (first) {
            return first;
        }
    }

    if (schema.properties || schema.patternProperties || schema.additionalProperties) {
        return 'object';
    }

    if (schema.items) {
        return 'array';
    }

    return undefined;
}

function incrementNumeric(base: number, isInteger: boolean): number {
    if (isInteger) {
        return Math.trunc(base) + 1;
    }

    return base + 0.1;
}

function ensureUniqueValue(base: unknown, index: number): unknown {
    if (index === 0) {
        return base;
    }

    if (typeof base === 'number') {
        return base + index;
    }

    if (typeof base === 'string') {
        return `${base}${index}`;
    }

    if (typeof base === 'boolean') {
        return index % 2 === 0 ? base : !base;
    }

    if (Array.isArray(base)) {
        return [...base, index];
    }

    if (base && typeof base === 'object') {
        return {...(base as Record<string, unknown>), _index: index};
    }

    return base;
}

function pickDirectExample(schema: JSONSchema, useDefaultConst: boolean): unknown | undefined {
    if (schema.example !== undefined) {
        return schema.example;
    }

    if (Array.isArray(schema.examples) && schema.examples.length > 0) {
        return schema.examples[0];
    }

    if (useDefaultConst) {
        if (schema.const !== undefined) {
            return schema.const;
        }

        if (schema.default !== undefined) {
            return schema.default;
        }
    }

    if (Array.isArray(schema.enum) && schema.enum.length > 0) {
        return schema.enum[0];
    }

    return undefined;
}

function incrementDepth(state: GenerationState): GenerationState {
    return {
        depth: state.depth + 1,
        seenRefs: state.seenRefs,
        useDefaultConst: state.useDefaultConst,
    };
}

function resolveRefExample(
    schema: JSONSchema,
    context: RenderContext,
    state: GenerationState,
): unknown | undefined {
    if (!schema.$ref) {
        return undefined;
    }

    if (state.seenRefs.has(schema.$ref)) {
        return undefined;
    }

    state.seenRefs.add(schema.$ref);
    const resolved = context.ref(schema.$ref);
    if (!resolved) {
        return undefined;
    }

    const normalized = normalizeSchema(resolved.schema, {
        resolveRef: context.ref,
        preserveHiddenProperties: true,
    });
    return generateExampleInternal(normalized, context, state);
}

function generateFromCombinators(
    schema: JSONSchema,
    context: RenderContext,
    state: GenerationState,
): unknown | undefined {
    if (Array.isArray(schema.allOf)) {
        // For allOf, we need to combine all variants
        // If all variants are objects, merge their properties
        const examples: unknown[] = [];
        let allObjects = true;

        for (const variant of schema.allOf) {
            const value = generateExampleInternal(variant, context, incrementDepth(state));
            if (value !== undefined) {
                examples.push(value);
                if (typeof value !== 'object' || value === null || Array.isArray(value)) {
                    allObjects = false;
                }
            }
        }

        if (examples.length === 0) {
            return undefined;
        }

        // If all examples are objects, merge them
        if (allObjects && examples.length > 0) {
            const merged: Record<string, unknown> = {};
            for (const example of examples) {
                if (example && typeof example === 'object' && !Array.isArray(example)) {
                    Object.assign(merged, example as Record<string, unknown>);
                }
            }
            return Object.keys(merged).length > 0 ? merged : undefined;
        }

        // If not all objects, return the first non-undefined example
        // (fallback behavior for mixed types)
        return examples[0];
    }

    if (Array.isArray(schema.oneOf)) {
        const [variant] = schema.oneOf;
        if (variant) {
            return generateExampleInternal(variant, context, incrementDepth(state));
        }
    }

    if (Array.isArray(schema.anyOf)) {
        const [variant] = schema.anyOf;
        if (variant) {
            return generateExampleInternal(variant, context, incrementDepth(state));
        }
    }

    return undefined;
}

function stringSample(schema: JSONSchema) {
    return (
        (schema.pattern ? generatePatternExample(schema.pattern) : undefined) ??
        (schema.format ? FORMAT_SAMPLES[schema.format] : undefined)
    );
}

function generateStringExample(
    schema: JSONSchema,
    sample = stringSample(schema) ?? 'example',
): string {
    let value = sample;

    const min = schema.minLength ?? 0;
    const max = schema.maxLength;

    if (value.length < min) {
        value = value.padEnd(min, 'a');
    }

    if (typeof max === 'number' && value.length > max) {
        value = value.slice(0, max);
    }

    return value;
}

function generateNumericExample(schema: JSONSchema, isInteger: boolean): number {
    const min = schema.minimum ?? schema.exclusiveMinimum ?? undefined;
    const max = schema.maximum ?? schema.exclusiveMaximum ?? undefined;

    if (typeof schema.minimum === 'number') {
        return schema.minimum;
    }

    if (typeof schema.exclusiveMinimum === 'number') {
        return incrementNumeric(schema.exclusiveMinimum, isInteger);
    }

    if (typeof schema.maximum === 'number') {
        return schema.maximum;
    }

    if (typeof schema.exclusiveMaximum === 'number') {
        if (isInteger) {
            return Math.trunc(schema.exclusiveMaximum) - 1;
        }

        return schema.exclusiveMaximum - 0.1;
    }

    if (typeof min === 'number') {
        return min;
    }

    if (typeof max === 'number') {
        return max;
    }

    return isInteger ? 0 : 0.5;
}

function generateArrayExample(
    schema: JSONSchema,
    context: RenderContext,
    state: GenerationState,
): unknown[] {
    const count = Math.max(1, schema.minItems ?? 1);
    const itemSchema = Array.isArray(schema.items) ? schema.items[0] : schema.items;
    const child = generateExampleInternal(itemSchema, context, incrementDepth(state));
    const base = child === undefined ? null : child;

    const result: unknown[] = [];
    for (let index = 0; index < count; index += 1) {
        result.push(schema.uniqueItems ? ensureUniqueValue(base, index) : base);
    }

    return result;
}

function generateObjectExample(
    schema: JSONSchema,
    context: RenderContext,
    state: GenerationState,
): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    if (schema.properties) {
        for (const [key, value] of Object.entries(schema.properties)) {
            if (!isPropertyVisible(value, context)) {
                continue;
            }

            const childState: GenerationState = {
                ...incrementDepth(state),
                // For object properties we want to respect default/const
                // when choosing direct examples.
                useDefaultConst: true,
            };

            const child = generateExampleInternal(value, context, childState);
            if (child !== undefined) {
                result[key] = child;
            }
        }
    }

    return Object.keys(result).length > 0 ? result : {};
}

// A literal tag can rule out an alternative without validating the whole example.
// For ambiguous examples keep the visibility restrictions of all possible variants.
function matchesExampleTags(value: unknown, variant: JSONSchema, context: RenderContext): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return true;
    }

    const record = value as Record<string, unknown>;
    let matches = true;
    traverseSchemaRefs(variant, context.ref, ({properties}) => {
        for (const [key, property] of Object.entries(properties ?? {})) {
            if (!has(record, key) || typeof record[key] === 'object') {
                continue;
            }

            if (
                (property.const !== undefined && property.const !== record[key]) ||
                (property.enum && !property.enum.includes(record[key]))
            ) {
                matches = false;
                return;
            }
        }
    });

    return matches;
}

function sanitizeExample(
    value: unknown,
    schema: JSONSchema,
    context: RenderContext,
    seenRefs = new Set<string>(),
): unknown {
    if (value === undefined) {
        return undefined;
    }

    let result: unknown = value;
    traverseSchemaRefs(
        schema,
        context.ref,
        (current) => {
            if (!isPropertyVisible(current, context)) {
                result = undefined;
                return;
            }

            result = sanitizeChildren(result, current, context);

            for (const variant of current.allOf ?? []) {
                result = sanitizeExample(result, variant, context, seenRefs);
            }

            for (const variants of [current.oneOf, current.anyOf]) {
                if (!variants) {
                    continue;
                }

                const matching = variants.filter((variant) =>
                    matchesExampleTags(value, variant, context),
                );
                // Unknown tags must not bypass visibility filtering.
                for (const variant of matching.length ? matching : variants) {
                    result = sanitizeExample(result, variant, context, seenRefs);
                }
            }
        },
        seenRefs,
    );

    return result;
}

function sanitizeChildren(value: unknown, schema: JSONSchema, context: RenderContext): unknown {
    if (!value || typeof value !== 'object') {
        return value;
    }

    if (Array.isArray(value)) {
        const {items} = schema;
        if (!items) {
            return value;
        }

        return value
            .map((item, index) => {
                const child = Array.isArray(items) ? items[index] : items;
                return child ? sanitizeExample(item, child, context) : item;
            })
            .filter((item) => item !== undefined);
    }

    const {properties, additionalProperties} = schema;
    const fallback = typeof additionalProperties === 'object' ? additionalProperties : undefined;
    if (!properties && !fallback) {
        return value;
    }

    const sanitized = {...value} as Record<string, unknown>;
    for (const key of Object.keys(sanitized)) {
        const property = has(properties, key) ? properties[key] : fallback;
        if (!property) {
            continue;
        }

        const child = sanitizeExample(sanitized[key], property, context);
        if (child === undefined) {
            delete sanitized[key];
        } else {
            sanitized[key] = child;
        }
    }

    return sanitized;
}

function generateExampleByType(
    schema: JSONSchema,
    context: RenderContext,
    state: GenerationState,
): unknown {
    const type = inferType(schema);

    switch (type) {
        case 'string': {
            return generateStringExample(schema);
        }
        case 'integer':
        case 'number': {
            return generateNumericExample(schema, type === 'integer');
        }
        case 'boolean': {
            return true;
        }
        case 'array': {
            return generateArrayExample(schema, context, state);
        }
        case 'object': {
            return generateObjectExample(schema, context, state);
        }
        default:
            return null;
    }
}

function generateExampleInternal(
    schema: JSONSchema | undefined,
    context: RenderContext,
    state: GenerationState,
): unknown {
    if (!schema || state.depth > MAX_DEPTH) {
        return undefined;
    }

    const direct = pickDirectExample(schema, state.useDefaultConst);
    if (direct !== undefined) {
        const type = inferType(schema);

        if (direct && typeof direct === 'object') {
            return sanitizeExample(direct, schema, context);
        }

        // Respect declared type when direct example has different JS type.
        // For example, for string properties with `example: 10` (parsed as number)
        // we still want `"10"` in generated object examples.
        if (type === 'string' && typeof direct !== 'string') {
            return String(direct);
        }

        if ((type === 'number' || type === 'integer') && typeof direct === 'string') {
            const numeric = Number(direct);
            if (!Number.isNaN(numeric)) {
                return numeric;
            }
        }

        return direct;
    }

    const refExample = resolveRefExample(schema, context, state);
    if (refExample !== undefined) {
        return refExample;
    }

    const combinatorExample = generateFromCombinators(schema, context, state);
    if (combinatorExample !== undefined) {
        return combinatorExample;
    }

    return generateExampleByType(schema, context, state);
}

function generateExample(schema: JSONSchema, context: RenderContext): unknown {
    return generateExampleInternal(schema, context, {
        depth: 0,
        seenRefs: new Set<string>(),
        // For top-level examples (including scalar schemas) we don't want
        // to treat default/const as separate examples – they already have
        // their own blocks. They are only used when composing object examples.
        useDefaultConst: false,
    });
}

function escapeBackticks(value: string): string {
    return value.replace(/`/g, '\\`');
}

export function formatExample(value: unknown): string {
    if (value === null) {
        return '`null`';
    }

    if (typeof value === 'string') {
        return `\`${escapeBackticks(value)}\``;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return `\`${String(value)}\``;
    }

    if (typeof value === 'object') {
        return code(JSON.stringify(value, null, 2), 'json');
    }

    return `\`${String(value)}\``;
}

function collectExplicitExamples(context: RenderContext, schema: JSONSchema) {
    const collector = createCollector();
    const localOverride = overridesSchemaExamples(schema, context);

    traverseSchemaRefs(schema, context.ref, (current, {refId}) => {
        if (refId && localOverride) {
            return;
        }

        const values = Array.isArray(current.examples) ? current.examples : [];
        for (const value of [current.example, ...values]) {
            addExample(collector, sanitizeExample(value, schema, context));
        }
    });

    return collector.list;
}

export function collectExamples(
    context: RenderContext,
    schema: JSONSchema,
    mode: 'body' | 'field' = 'body',
) {
    const explicit = collectExplicitExamples(context, schema);
    if (explicit.length || context.explicitExamplesOnly) {
        return explicit;
    }

    let field = schema;
    if (mode === 'field' && schema.$ref) {
        traverseSchemaRefs(schema, context.ref, (current) => {
            if (current !== schema) {
                field = {...current, ...field};
            }
        });
    }

    const type = inferType(field);
    if (field.default !== undefined && type !== 'object' && type !== 'array') {
        return [];
    }

    if (mode === 'field' && type === 'string') {
        const sample = stringSample(field);
        return sample && !field.enum && field.const === undefined
            ? [generateStringExample(field, sample)]
            : [];
    }

    // References and combinators can produce structured samples even without a type.
    // Generic scalar placeholders belong only in generated bodies.
    const generated = generateExample(schema, context);
    if (mode === 'field' && (generated === null || typeof generated !== 'object')) {
        return [];
    }

    return generated === undefined ? [] : [generated];
}

export function renderExamples(schema: JSONSchema, context: RenderContext): string {
    if (context.suppressExamples) {
        return '';
    }

    const examples = collectExamples(context, schema, 'field').map(formatExample);

    if (examples.length === 0) {
        return '';
    }

    const labelSource = examples.length === 1 ? context.i18n.example : context.i18n.examples;

    if (examples.length === 1) {
        const [single] = examples;
        if (!single.includes('\n')) {
            const labelText = labelSource.endsWith(':') ? labelSource : `${labelSource}:`;
            const label = decorate(labelText, 'json-schema-example');
            return `${label} ${single}`;
        }
    }

    return cut(block(examples), `**${labelSource}**`, ['.json-schema-example']);
}
