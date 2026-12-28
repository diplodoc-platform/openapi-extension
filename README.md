**english** | [русский](https://github.com/diplodoc-platform/openapi-extension/blob/master/README.ru.md)

---

[![NPM version](https://img.shields.io/npm/v/@diplodoc/openapi-extension.svg?style=flat)](https://www.npmjs.org/package/@diplodoc/openapi-extension)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=diplodoc-platform_openapi-extension&metric=alert_status)](https://sonarcloud.io/summary/overall?id=diplodoc-platform_openapi-extension)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=diplodoc-platform_openapi-extension&metric=coverage)](https://sonarcloud.io/summary/overall?id=diplodoc-platform_openapi-extension)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=diplodoc-platform_openapi-extension&metric=sqale_rating)](https://sonarcloud.io/summary/overall?id=diplodoc-platform_openapi-extension)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=diplodoc-platform_openapi-extension&metric=reliability_rating)](https://sonarcloud.io/summary/overall?id=diplodoc-platform_openapi-extension)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=diplodoc-platform_openapi-extension&metric=security_rating)](https://sonarcloud.io/summary/overall?id=diplodoc-platform_openapi-extension)

# @diplodoc/openapi-extension

OpenAPI extension for the Diplodoc platform. Provides:

- A MarkdownIt transform plugin for `openapi-sandbox` fenced blocks.
- An includer that turns OpenAPI specs into a set of Markdown pages.
- A browser runtime (React UI) to render the interactive OpenAPI sandbox.

## Features

- **YFM syntax support**
- **Schema rendering**: `oneOf` / `allOf`, enums, cyclic references
- **Sandbox UI**: interactive request/response UI rendered in browser
- **Includer pipeline**: generates Markdown files from OpenAPI definitions

## Installation

```bash
npm install @diplodoc/openapi-extension
```

Version 6 requires `markdown-it` ^15.0.3 and uses its built-in TypeScript types.

## Usage

### Transform plugin (`openapi-sandbox` blocks)

Add the plugin to the transformer:

```js
import transform from '@diplodoc/transform';
import {transform as openapiSandbox} from '@diplodoc/openapi-extension';

const markdown = `
\`\`\`openapi-sandbox
method: post
path: /test
server: http://localhost:8080
\`\`\`
`;

const {result} = await transform(markdown, {
  plugins: [openapiSandbox()],
});
```

The plugin converts `openapi-sandbox` fences into DOM nodes that the runtime can hydrate in browser.
For fenced blocks the runtime accepts `server` as the base URL. An explicit `host`
takes precedence. Without either value the request targets the current origin.

### Includer (OpenAPI → Markdown)

The includer entry point is exported as `@diplodoc/openapi-extension/includer`. It is used by the docs build pipeline to:

- Validate OpenAPI specs
- Resolve and normalize references
- Generate Markdown pages for endpoints and schema sections

Parameter tables show only explicit examples. A parameter's `example` or named
`examples` values take precedence over examples in its schema, including a referenced
schema. The includer preserves `0`, `false` and `null` and does not fetch `externalValue` URLs.
Object examples omit hidden properties, read-only request fields and write-only response
fields. This also applies to nested arrays, dictionary values described by
`additionalProperties` and variants of `allOf`, `oneOf` and `anyOf`.
Plain string fields no longer get a placeholder example. Request and response
bodies still include generated JSON samples.

The `sandbox` option accepts `host` and `customHost`. YFM preset variables in `host` are
resolved while the pages are generated. Set `customHost: true` to show a host input in each
sandbox. Submitting a request or starting implicit OAuth saves the selected host per project,
specification revision and operation. Submitting an empty value restores the configured `host`.

```yaml
sandbox:
  host: '{{apiHost}}'
  customHost: true
```

By default, enabling `sandbox` adds a tab to the endpoint page. Set
`sandbox.presentation: drawer` to show a **Test API** button above the operation
description. The resizable side panel includes editable parameters and JSON,
inline cURL and JavaScript (Axios) examples, and the API response.

```yaml
sandbox:
  presentation: drawer
  host: 'https://api.example.com'
```

When embedding the React runtime, pass a DOM element as `drawerTriggerContainer` to
place the **Test API** button in the host layout. Omitting it or passing `null`
renders the button at the operation in the article. The legacy sandbox tab ignores this option.
If a page has several drawers, each button stays beside its operation so readers can tell
which request it opens. A single drawer can use the external container alongside inline forms.

The panel sends the request from the reader's browser. On a static HTML site,
a cross-origin API must allow requests from the documentation site's origin
through CORS. Build the site with a CLI and client that include this extension version.

#### Preset variables in conditions

The `noindex`, `filter`, and `hidden` options accept Liquid expressions in their
`endpoint` and `tag` fields. Endpoint or tag properties are available directly;
preset variables are available under `vars`. Do not wrap these expressions in `{{ }}`.

```yaml
# presets.yaml
default:
  noIndexOperations: [deletePet]
```

```yaml
# toc.yaml
items:
  - name: API
    include:
      path: api
      mode: link
      includers:
        - name: openapi
          input: petstore.yaml
          noindex:
            endpoint: vars.noIndexOperations contains operationId
```

This generates the `deletePet` endpoint page with `noIndex: true` in its frontmatter;
other endpoint pages remain indexable. The page is still generated and included in the TOC.
A tag condition can use `tag: vars.noIndexTags contains name` instead.
Matching tags also receive `noIndex: true` on their generated landing pages.
An endpoint-only condition does not change indexing of its tag's landing page.

Variables are resolved for the TOC containing the include, using its directory and
ancestor `presets.yaml` files, rather than the specification or generated output directory.
`--vars-preset` selects a preset that overrides `default` within each file; closer
preset files take precedence over ancestor files. `--vars` overrides preset values.
Arrays, booleans, numbers, and nested objects are supported as well as strings.
An empty `noIndexOperations` array matches no endpoints.

Programmatic callers of `includer(run, params, tocPath)` must initialize their variable
service before invoking the includer. The CLI does this before processing TOCs.

For details about the processing stages, see:

- `adr/ADR-002-openapi-processing-pipeline.md`

### Runtime (browser UI)

The runtime is exported as `@diplodoc/openapi-extension/runtime`. It renders the interactive UI into `.yfm-openapi-sandbox-js` placeholders produced by the transform plugin.

Mount one `Runtime` per document. Each valid block gets its own form, including repeated
operations and mixed inline and drawer layouts. The runtime skips malformed blocks and
updates the forms when navigation replaces the article.

Credentials and custom hosts are scoped to a block even when it is the only one on the page.
Each HTTP(S) origin (scheme, hostname and port) has independent credentials. Changing only
the path keeps the current credentials. An OAuth redirect stays bound to the origin selected
at sign-in, even if the saved host changes before the provider returns.
The plugin fingerprints the block definition, so moving a block preserves its settings.
Changing the definition or upgrading from project-wide credentials may require signing in
and entering a custom host again. Implicit OAuth providers must return the supplied
`state` so the token reaches the initiating form.

For identical fences, add a distinct `sandboxId` to each definition (for example,
`sandboxId: primary` and `sandboxId: secondary`). Without distinct IDs, identical blocks
keep independent live forms but cannot restore credentials or hosts across reloads.
As soon as a duplicate appears, the runtime discards that block's saved credentials for all
origins and pending OAuth state. Removing the duplicate does not restore them.
Implicit OAuth is unavailable for these ambiguous blocks. Regenerate older HTML with
the updated plugin if it contains multiple blocks for the same endpoint.

The runtime requires Gravity UI UIKit 8 and React/React DOM 18 or 19.

Import runtime entry and styles in your bundle:

```js
import '@diplodoc/openapi-extension/runtime';
import '@diplodoc/openapi-extension/runtime/styles';
```

The optional `onRequestResult` prop on `Runtime` receives `{method, path, statusCode}` once
for each submitted request in either sandbox presentation. `path` is the OpenAPI path
template before parameter substitution, with the query string and fragment removed.
`statusCode` is `null` when the browser has no HTTP status. The sandbox displays the API
result independently of the callback.

## Development

```bash
npm install
npm run typecheck
npm test
npm run lint
npm run build
```

## Documentation

- ADRs: `adr/`
- Agent notes: `AGENTS.md`

## License

See `LICENSE`.
