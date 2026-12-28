# Changelog

## [7.3.2](https://github.com/diplodoc-platform/openapi-extension/compare/v7.3.1...v7.3.2) (2026-12-28)


### Bug Fixes

* **includer:** filter example fields in alternatives and dictionary values ([27a773a](https://github.com/diplodoc-platform/openapi-extension/commit/27a773a123c8f3a222d58d8732463a5c934d5ccc))
* **includer:** preserve explicit parameter examples and omit scalar placeholders ([c11d59b](https://github.com/diplodoc-platform/openapi-extension/commit/c11d59bd96413e3cd1269009f487cefac5f54b33))
* **includer:** respect example overrides and visibility across schema references ([776b029](https://github.com/diplodoc-platform/openapi-extension/commit/776b029cd273f749b45daebbcff0cda7d6a43050))

## [7.3.1](https://github.com/diplodoc-platform/openapi-extension/compare/v7.3.0...v7.3.1) (2026-12-17)


### Bug Fixes

* **runtime:** invalidate ambiguous credentials and bind them to API origins ([d62f4c3](https://github.com/diplodoc-platform/openapi-extension/commit/d62f4c31466a09e9b841b2301021ffd109b3b555))
* **runtime:** keep sandbox credentials stable across navigation ([9d1532b](https://github.com/diplodoc-platform/openapi-extension/commit/9d1532bfa95bde6645790a921e09f924a9934ce6))
* **runtime:** render each OpenAPI sandbox at its operation ([6e84064](https://github.com/diplodoc-platform/openapi-extension/commit/6e84064f672633ec0613932607c32c9873abf1fa))

## [7.3.0](https://github.com/diplodoc-platform/openapi-extension/compare/v7.2.0...v7.3.0) (2026-12-09)


### Features

* support placing the OpenAPI drawer trigger in a host container ([082b866](https://github.com/diplodoc-platform/openapi-extension/commit/082b8668d3a60bf201c7440b438cc173bb0365a4))

## [7.2.0](https://github.com/diplodoc-platform/openapi-extension/compare/v7.1.0...v7.2.0) (2026-12-08)


### Features

* **runtime:** expose sandbox request results ([#207](https://github.com/diplodoc-platform/openapi-extension/issues/207)) ([ffec633](https://github.com/diplodoc-platform/openapi-extension/commit/ffec6334a53ca350690a87209f04fe635b1c15da))


### Bug Fixes

* **deps:** keep Vitest coverage out of the runtime ([88ea9ff](https://github.com/diplodoc-platform/openapi-extension/commit/88ea9ff51f99ae65bffc5471b859c1b21f9d3731))
* **deps:** update fast-uri to 3.1.9 ([3ce1959](https://github.com/diplodoc-platform/openapi-extension/commit/3ce195969bd869e491efe858b08e559c3aa6e10b))
* **deps:** update js-yaml and lodash resolutions ([f4c8913](https://github.com/diplodoc-platform/openapi-extension/commit/f4c89131b931c99e4709dd568826d5dd2a6bc2e1))

## [7.1.0](https://github.com/diplodoc-platform/openapi-extension/compare/v7.0.0...v7.1.0) (2026-12-03)


### Features

* **sandbox:** add an opt-in API testing drawer ([03b3afb](https://github.com/diplodoc-platform/openapi-extension/commit/03b3afbe309f972d277053bac5c60f7bbd4945ad))
* **sandbox:** use the resizable Cloud playground layout ([9f288eb](https://github.com/diplodoc-platform/openapi-extension/commit/9f288eb2e91594ef1cd1e62a0e97569acbfce923))


### Bug Fixes

* **sandbox:** restore switched credentials and preserve multipart MIME types ([f796dc4](https://github.com/diplodoc-platform/openapi-extension/commit/f796dc47c6bb9e0c85a4f01d4b7af1f576cba637))
* **sandbox:** validate the latest JSON state and address Sonar findings ([8f1bb08](https://github.com/diplodoc-platform/openapi-extension/commit/8f1bb08b9baadcdb3775c36296e6b91deebe664e))

## [7.0.0](https://github.com/diplodoc-platform/openapi-extension/compare/v6.0.0...v7.0.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* **openapi:** The sandbox requires UIKit 8 and React/React DOM 18 or 19.

### Features

* **openapi:** migrate the sandbox to UIKit 8 ([54a1ab3](https://github.com/diplodoc-platform/openapi-extension/commit/54a1ab3dae9e93f766fbd9481c1139f90a123bcf))

## [6.0.0](https://github.com/diplodoc-platform/openapi-extension/compare/v5.3.2...v6.0.0) (2026-11-26)


### ⚠ BREAKING CHANGES

* **markdown-it:** OpenAPI plugin hosts must use Markdown-it 15.0.3 or newer within major 15. Public declarations use the bundled Markdown-it types.

### Features

* **markdown-it:** require Markdown-it 15 ([34ae740](https://github.com/diplodoc-platform/openapi-extension/commit/34ae74053730ebb2efd6cb342a7b131152e95177))

## [5.3.2](https://github.com/diplodoc-platform/openapi-extension/compare/v5.3.1...v5.3.2) (2026-11-11)


### Bug Fixes

* **openapi:** apply tag noindex to generated landing pages ([91e6705](https://github.com/diplodoc-platform/openapi-extension/commit/91e6705eaf8ef2a779deec04bf9d0240ddcd4ac1))
* **test:** use platform paths for tag landing pages ([a681112](https://github.com/diplodoc-platform/openapi-extension/commit/a6811124fa7aad91c09b0a14582a5bb581b602a9))

## [5.3.1](https://github.com/diplodoc-platform/openapi-extension/compare/v5.3.0...v5.3.1) (2026-11-06)


### Bug Fixes

* **openapi:** support structured preset variables in conditions ([54a9f35](https://github.com/diplodoc-platform/openapi-extension/commit/54a9f35faad2c07f77d642dbfbb861b9f429d38b))

## [5.3.0](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.7...v5.3.0) (2026-11-02)


### Features

* **openapi:** support custom sandbox host ([909aae7](https://github.com/diplodoc-platform/openapi-extension/commit/909aae7ef94ac5b841a6da2d56a99021251b342f))


### Bug Fixes

* **openapi:** satisfy quality checks for custom host ([5239ef2](https://github.com/diplodoc-platform/openapi-extension/commit/5239ef220ca745b7013643f4d2fc5300803491f0))
* **openapi:** support publish TypeScript target ([fe8b5ff](https://github.com/diplodoc-platform/openapi-extension/commit/fe8b5ff980d136784e2743eb87d66db9cdfaf52f))

## [5.2.7](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.6...v5.2.7) (2026-10-02)


### Bug Fixes

* inherit request line height for method labels ([#175](https://github.com/diplodoc-platform/openapi-extension/issues/175)) ([23011c9](https://github.com/diplodoc-platform/openapi-extension/commit/23011c95680ea81ac04bdad7a6e33f871cacd572))

## [5.2.6](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.5...v5.2.6) (2026-09-30)


### Bug Fixes

* fixed buttons styles ([#173](https://github.com/diplodoc-platform/openapi-extension/issues/173)) ([6fa2f69](https://github.com/diplodoc-platform/openapi-extension/commit/6fa2f69076a6bf905b748d4ffdb027bc7bb6f176))

## [5.2.5](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.4...v5.2.5) (2026-09-30)


### Bug Fixes

* fixed openapi bar styles ([#171](https://github.com/diplodoc-platform/openapi-extension/issues/171)) ([86c6e28](https://github.com/diplodoc-platform/openapi-extension/commit/86c6e28988d212bfaa554faa91ce96de8a927470))

## [5.2.4](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.3...v5.2.4) (2026-08-06)


### Bug Fixes

* Upgrade typescript to 5.9.3 DOCSTOOLS-6357 ([472f71b](https://github.com/diplodoc-platform/openapi-extension/commit/472f71b206f02367b67887f9f231b040ff949d6b))
* Upgrade typescript to 6.0.3 DOCSTOOLS-6359 ([55b1500](https://github.com/diplodoc-platform/openapi-extension/commit/55b150074f02cff102eb8515a23b76b16e13b652))

## [5.2.3](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.2...v5.2.3) (2026-07-22)


### Bug Fixes

* use FormEvent insted SubmitEvent ([#165](https://github.com/diplodoc-platform/openapi-extension/issues/165)) ([87bb8eb](https://github.com/diplodoc-platform/openapi-extension/commit/87bb8ebcfd9aa39af139eb80d17ba1a33bba92a1))

## [5.2.2](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.1...v5.2.2) (2026-07-21)


### Bug Fixes

* update react ([#163](https://github.com/diplodoc-platform/openapi-extension/issues/163)) ([80e7b12](https://github.com/diplodoc-platform/openapi-extension/commit/80e7b12e4a1106f677951266429340c619edf266))

## [5.2.1](https://github.com/diplodoc-platform/openapi-extension/compare/v5.2.0...v5.2.1) (2026-06-19)


### Bug Fixes

* ref ([178aea1](https://github.com/diplodoc-platform/openapi-extension/commit/178aea13b5c080f106d0a31e2850506569152e55))

## [5.2.0](https://github.com/diplodoc-platform/openapi-extension/compare/v5.1.5...v5.2.0) (2026-06-19)


### Features

* add openapi companion DOCSTOOLS-5791 ([31025f2](https://github.com/diplodoc-platform/openapi-extension/commit/31025f2c317dffcefb810b1ce273abebbd17acfb))

## [5.1.5](https://github.com/diplodoc-platform/openapi-extension/compare/v5.1.4...v5.1.5) (2026-05-28)


### Bug Fixes

* **deps:** Update @diplodoc/liquid@1.5.2 ([#149](https://github.com/diplodoc-platform/openapi-extension/issues/149)) ([96db961](https://github.com/diplodoc-platform/openapi-extension/commit/96db961aa5e76bf4261b3d5b8693150b195f1c2f))

## [5.1.4](https://github.com/diplodoc-platform/openapi-extension/compare/v5.1.3...v5.1.4) (2026-05-28)


### Bug Fixes

* **deps:** updated node to 24 ([#147](https://github.com/diplodoc-platform/openapi-extension/issues/147)) ([ecfb7b1](https://github.com/diplodoc-platform/openapi-extension/commit/ecfb7b13b88a74d1337daf7a3d09ed3da9883f48))

## [5.1.3](https://github.com/diplodoc-platform/openapi-extension/compare/v5.1.2...v5.1.3) (2026-03-18)


### Bug Fixes

* Hide entities and hide with ref links DOCSTOOLS-5202 ([7359e74](https://github.com/diplodoc-platform/openapi-extension/commit/7359e749805b22a8ce0ada6b305bc4036bf4a7e7))

## [5.1.2](https://github.com/diplodoc-platform/openapi-extension/compare/v5.1.1...v5.1.2) (2026-02-17)


### Bug Fixes

* **runtime:** support diplodoc/transform v4.69.0 and higher ([#133](https://github.com/diplodoc-platform/openapi-extension/issues/133)) ([7b45696](https://github.com/diplodoc-platform/openapi-extension/commit/7b45696e44c894c797e28fd57b91aa36904bbcce))
* **test:** avoid running bundled CJS tests on release ([3efcafd](https://github.com/diplodoc-platform/openapi-extension/commit/3efcafd2b496dd8bd65abf3e663929954008f06e))
* Update infra to 1.14.1 ([6ef218b](https://github.com/diplodoc-platform/openapi-extension/commit/6ef218b3baac422abfbd333155b530ff68f1e295))

## [5.1.1](https://github.com/diplodoc-platform/openapi-extension/compare/v5.1.0...v5.1.1) (2026-01-20)


### Bug Fixes

* Extend syntax highlight chars limit ([5227eec](https://github.com/diplodoc-platform/openapi-extension/commit/5227eec219b64723b5da4f02f54c6749eec19e7d))
* **schema:** respect x-hidden in refs and examples ([690117a](https://github.com/diplodoc-platform/openapi-extension/commit/690117a98808e57e9104551f6bff3faa2f5e0d63))
* **tests:** make temp paths and refs cross-platform ([133d03b](https://github.com/diplodoc-platform/openapi-extension/commit/133d03ba33d5bd5e453ad2a78c01ec80bd460477))

## [5.1.0](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.7...v5.1.0) (2025-12-25)


### Features

* **normalize:** filter out properties with x-hidden during normalization ([91c44e0](https://github.com/diplodoc-platform/openapi-extension/commit/91c44e0dc9e9fae66c52180f0751a6ad2125353c))


### Bug Fixes

* **examples:** combine examples from all allOf variants ([01c8ee4](https://github.com/diplodoc-platform/openapi-extension/commit/01c8ee4a50812a55e08838987212287a7d91f3b1))
* **types:** add x-hidden property to JSONSchema interface ([2befd35](https://github.com/diplodoc-platform/openapi-extension/commit/2befd353f4eb1e83f0e1057694f94566cea3a08e))

## [5.0.8](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.7...v5.0.8) (2025-12-25)


### Bug Fixes

* **examples:** combine examples from all allOf variants ([01c8ee4](https://github.com/diplodoc-platform/openapi-extension/commit/01c8ee4a50812a55e08838987212287a7d91f3b1))

## [5.0.7](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.6...v5.0.7) (2025-12-25)


### Bug Fixes

* update common.ts formatting ([c689617](https://github.com/diplodoc-platform/openapi-extension/commit/c689617f31e6c9d33ec6f2030fddcf34b5b9f0f1))

## [5.0.6](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.5...v5.0.6) (2025-12-25)


### Bug Fixes

* **renderer:** render combinators (allOf/oneOf/anyOf) in response body schemas ([138f281](https://github.com/diplodoc-platform/openapi-extension/commit/138f281e28473863912379b2fad0c3bdf1148d13))

## [5.0.5](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.4...v5.0.5) (2025-12-24)


### Bug Fixes

* **config:** exclude build and esbuild directories from TypeScript compilation ([70f0434](https://github.com/diplodoc-platform/openapi-extension/commit/70f0434b191d4ca2f5197b9122b69b58cda0fba4))
* **schema:** prevent duplicate examples and description in combinator-based arrays ([ffa55bd](https://github.com/diplodoc-platform/openapi-extension/commit/ffa55bd018d382dda88e72558c91d8e798b3b98a))
* **schema:** render type labels in combinator variants ([4e7fefa](https://github.com/diplodoc-platform/openapi-extension/commit/4e7fefa93b20e5fadd293ee93f2aa45f9577418d))

## [5.0.4](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.3...v5.0.4) (2025-12-23)


### Bug Fixes

* Infer object and array types in normalizeSchema ([6e3185b](https://github.com/diplodoc-platform/openapi-extension/commit/6e3185b83a17a672ee09aac3b54006db71e43e9f))

## [5.0.3](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.2...v5.0.3) (2025-12-05)


### Bug Fixes

* Split main page rendering ([3fcdd2d](https://github.com/diplodoc-platform/openapi-extension/commit/3fcdd2de7ec89abeecfc7b2f5e54f57e66a24bc2))

## [5.0.2](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.1...v5.0.2) (2025-12-03)


### Bug Fixes

* Fix ref file loading ([6908624](https://github.com/diplodoc-platform/openapi-extension/commit/690862462f605c427f0d092af8298b7b391141e3))
* Fix transform autotitle resolfing ([e2511c3](https://github.com/diplodoc-platform/openapi-extension/commit/e2511c3bdad8456fd9c14a3a00ea0496f1000aac))

## [5.0.1](https://github.com/diplodoc-platform/openapi-extension/compare/v5.0.0...v5.0.1) (2025-12-03)


### Bug Fixes

* Normalize local $ref paths ([0bdfd39](https://github.com/diplodoc-platform/openapi-extension/commit/0bdfd3913aa93dfcbc14674ab0910a3ac0798cf0))

## [5.0.0](https://github.com/diplodoc-platform/openapi-extension/compare/v4.0.0...v5.0.0) (2025-12-03)


### ⚠ BREAKING CHANGES

* Replace json schema renderer

### chore

* trigger release 4.0.0 ([#109](https://github.com/diplodoc-platform/openapi-extension/issues/109)) ([eb7835b](https://github.com/diplodoc-platform/openapi-extension/commit/eb7835b83d30cf350b9a04dcf65f43b0d07dc7e3))
* Trigger release 5.0.0 ([#109](https://github.com/diplodoc-platform/openapi-extension/issues/109)) ([b0714f6](https://github.com/diplodoc-platform/openapi-extension/commit/b0714f6ce06e9675856bde2a38917c11cf935a03))


### Features

* Replace json schema renderer ([553d38f](https://github.com/diplodoc-platform/openapi-extension/commit/553d38f7b3bdf74461a922d6c475054ab68706c4))


### Bug Fixes

* Fix deps ([85c670d](https://github.com/diplodoc-platform/openapi-extension/commit/85c670de023a21fa96dce4be74d201e67bf618d5))
* Fix rendering shcema bugs ([de24461](https://github.com/diplodoc-platform/openapi-extension/commit/de24461ad8357243fbc1bb3245decfae35a51d4e))
* Fix sandbox empty security rendering ([eee6d22](https://github.com/diplodoc-platform/openapi-extension/commit/eee6d2271df6365af7a8a5d6d260bec39ab58a05))

## [4.0.0](https://github.com/diplodoc-platform/openapi-extension/compare/v3.1.0...v4.0.0) (2025-11-27)


### ⚠ BREAKING CHANGES

* updated to UIKit 7.26.0 ([#101](https://github.com/diplodoc-platform/openapi-extension/issues/101))

### Features

* updated to UIKit 7.26.0 ([#101](https://github.com/diplodoc-platform/openapi-extension/issues/101)) ([a7bebc9](https://github.com/diplodoc-platform/openapi-extension/commit/a7bebc91aaaa297a71d18ec6edcac0a2219f20b9))

## [3.1.0](https://github.com/diplodoc-platform/openapi-extension/compare/v3.0.0...v3.1.0) (2025-11-01)


### Features

* Render inline object info ([197be2e](https://github.com/diplodoc-platform/openapi-extension/commit/197be2edaad1a6058ccc5d2b3345a45318b7c1b9))

## [3.0.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.8.1...v3.0.0) (2025-10-13)


### ⚠ BREAKING CHANGES

* Remove old includer interface

### Features

* Filter readOnly/writeOnly props ([4b6fe82](https://github.com/diplodoc-platform/openapi-extension/commit/4b6fe82ca5997ebfd204ef4f496792ff5f688243))
* Remove old includer interface ([457ad7c](https://github.com/diplodoc-platform/openapi-extension/commit/457ad7cf52dc7c3d207c3eff87688ab95e438a85))


### Bug Fixes

* Fix additionalProps render ([9694680](https://github.com/diplodoc-platform/openapi-extension/commit/96946806e9dd1d3adbd59bb26631bc9feb8c29ec))
* Fix descrition complex examples render ([38cb222](https://github.com/diplodoc-platform/openapi-extension/commit/38cb222b6dc774e5af6813b04328e5da66a38f2c))
* update version actions, node 22 ([5098a6a](https://github.com/diplodoc-platform/openapi-extension/commit/5098a6a8bd00a97a17970a1516a832d7464cb908))

## [2.8.1](https://github.com/diplodoc-platform/openapi-extension/compare/v2.8.0...v2.8.1) (2025-07-21)


### Bug Fixes

* update test helper, read from tmp file ([fa82447](https://github.com/diplodoc-platform/openapi-extension/commit/fa82447e7c02dd833b20dc04aea4c751f6fa7805))
* Use vars.for instead of private vars.load ([6012b89](https://github.com/diplodoc-platform/openapi-extension/commit/6012b89cfe9f323a7c3001a9e3b3b9c5bb1a2244))

## [2.8.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.7.1...v2.8.0) (2025-04-14)


### Features

* add multi security types ([5422d16](https://github.com/diplodoc-platform/openapi-extension/commit/5422d167d1ff73ac70d67d6dd4cdf4305814791b))
* Add security support ([a9a696a](https://github.com/diplodoc-platform/openapi-extension/commit/a9a696a2d69d4ae038327c4df39068d2d1f59791))


### Bug Fixes

* refactor useEffect to only state ([24251eb](https://github.com/diplodoc-platform/openapi-extension/commit/24251eb0a16989df72eda00aeb1c0ba5e6a6f693))
* set real projectName ([387ff5a](https://github.com/diplodoc-platform/openapi-extension/commit/387ff5af838f7dadeb831cab3a33ddcef913a707))

## [2.7.1](https://github.com/diplodoc-platform/openapi-extension/compare/v2.7.0...v2.7.1) (2025-04-03)


### Bug Fixes

* Fix default (boolean) field ([a930301](https://github.com/diplodoc-platform/openapi-extension/commit/a9303016f009430611c1e03f0ad53944d8216ba4))
* Made custom attribute "uniqueItems" without value ([65dcc4a](https://github.com/diplodoc-platform/openapi-extension/commit/65dcc4a0501e7a6a41f6aa8e63191ece12b0d1ed))

## [2.7.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.6.0...v2.7.0) (2025-01-02)


### Features

* Drop global services ([dcde7bd](https://github.com/diplodoc-platform/openapi-extension/commit/dcde7bdc02cc16890db4418f19c856cbec14efcb))
* Implement `includer` export compatible with next cli ([03e50ec](https://github.com/diplodoc-platform/openapi-extension/commit/03e50ec59f5c28b31df8d9f0256b77076487f939))


### Bug Fixes

* change order constraints for consistency ([a9c0ea2](https://github.com/diplodoc-platform/openapi-extension/commit/a9c0ea27f8419c4f94009ade8243620725ea12a9))
* Update peer deps ([cba8044](https://github.com/diplodoc-platform/openapi-extension/commit/cba8044de0284ec5c79aea606aec75c3ce08f5f8))

## [2.6.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.5.1...v2.6.0) (2024-11-21)


### Features

* add deprecated in Overview ([392b3fe](https://github.com/diplodoc-platform/openapi-extension/commit/392b3fe90ec22fa837398ffe04a5c256dbba3c25))

## [2.5.1](https://github.com/diplodoc-platform/openapi-extension/compare/v2.5.0...v2.5.1) (2024-11-20)


### Bug Fixes

* resize titles ([e12f54e](https://github.com/diplodoc-platform/openapi-extension/commit/e12f54e4e9229ccbedb8cf2fba8a2a0df4d5222c))

## [2.5.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.4.4...v2.5.0) (2024-11-19)


### Features

* add deprecated option in toc item ([05bc1eb](https://github.com/diplodoc-platform/openapi-extension/commit/05bc1eb68eb52fbfe7e9d864db247fb0dd961aba))

## [2.4.4](https://github.com/diplodoc-platform/openapi-extension/compare/v2.4.3...v2.4.4) (2024-11-13)


### Bug Fixes

* deprecated with empty schemas ([496f54f](https://github.com/diplodoc-platform/openapi-extension/commit/496f54f2371647bb36892a820d1fa881a3e138b7))

## [2.4.3](https://github.com/diplodoc-platform/openapi-extension/compare/v2.4.2...v2.4.3) (2024-10-25)


### Bug Fixes

* styles ([4e39346](https://github.com/diplodoc-platform/openapi-extension/commit/4e393462500d1ed82382a6c5957beeb3aec9c758))

## [2.4.2](https://github.com/diplodoc-platform/openapi-extension/compare/v2.4.1...v2.4.2) (2024-10-23)


### Bug Fixes

* inline request ([e22357d](https://github.com/diplodoc-platform/openapi-extension/commit/e22357da51bb9badee2b9a90689f8251ea9f0de0))

## [2.4.1](https://github.com/diplodoc-platform/openapi-extension/compare/v2.4.0...v2.4.1) (2024-10-21)


### Bug Fixes

* add 'translate=no' for code ([4bb3490](https://github.com/diplodoc-platform/openapi-extension/commit/4bb3490ecff3e1d87b3f8b1fb880b79a97a2002e))
* deprecated ([492364d](https://github.com/diplodoc-platform/openapi-extension/commit/492364db050b3038d4d49a091b6560370bbb24e0))
* Fix complex descriptions (with constraints) ([b4526d0](https://github.com/diplodoc-platform/openapi-extension/commit/b4526d0a65ce4da72625f98ec11fa7e891e5b243))
* update snapshots ([566ea7d](https://github.com/diplodoc-platform/openapi-extension/commit/566ea7d8b683341f4347269d52c40e105631ecd9))

## [2.4.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.3.4...v2.4.0) (2024-10-07)


### Features

* support deprecated field ([3fec1a3](https://github.com/diplodoc-platform/openapi-extension/commit/3fec1a34e584773a2bec26dd5ed94fb205efc3e3))


### Bug Fixes

* tests update ([865b641](https://github.com/diplodoc-platform/openapi-extension/commit/865b641ca8ce42689da41f25eca60564d1703d3e))

## [2.3.4](https://github.com/diplodoc-platform/openapi-extension/compare/v2.3.3...v2.3.4) (2024-09-26)


### Bug Fixes

* figure out a way to uniquely identify shallow copies produced by `merge` ([65b497d](https://github.com/diplodoc-platform/openapi-extension/commit/65b497d16a70749bd9c07ab3e8ce1451eb001362))

## [2.3.3](https://github.com/diplodoc-platform/openapi-extension/compare/v2.3.2...v2.3.3) (2024-09-24)


### Bug Fixes

* Update transform version ([f27023f](https://github.com/diplodoc-platform/openapi-extension/commit/f27023fac344e81f2b5b37d7967520143aa160cd))

## [2.3.2](https://github.com/diplodoc-platform/openapi-extension/compare/v2.3.1...v2.3.2) (2024-09-17)


### Bug Fixes

* ensure new object creation when merging schemas ([fff50ad](https://github.com/diplodoc-platform/openapi-extension/commit/fff50add20ed55743776ee026ddd6549b69f99dd))
* Fix package main field ([27057ae](https://github.com/diplodoc-platform/openapi-extension/commit/27057ae4a4aca77c9e9413a1b0510dbc58dab4a0))

## [2.3.1](https://github.com/diplodoc-platform/openapi-extension/compare/v2.3.0...v2.3.1) (2024-07-11)


### Bug Fixes

* Fix complex descriptions (with constraints) ([e5eacec](https://github.com/diplodoc-platform/openapi-extension/commit/e5eacecc0509ca4719964ee529b746784bb06772))
* support windows paths for build includer ([f2490f0](https://github.com/diplodoc-platform/openapi-extension/commit/f2490f065876854bb2e6e2b18b50235f14286a29))

## [2.3.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.2.0...v2.3.0) (2024-06-27)


### Features

* omit parameters marked with `x-hidden` from resulting markdown ([1fc2ec1](https://github.com/diplodoc-platform/openapi-extension/commit/1fc2ec1683f7676679164cda62d4d27bec9446e1))
* sort parameters and object schema props, hoise required ones to the top ([0ce0498](https://github.com/diplodoc-platform/openapi-extension/commit/0ce04980ae4a562c0ceae8bf754bab7f69b3bf35))
* Use fence for sandbox data ([99c20d5](https://github.com/diplodoc-platform/openapi-extension/commit/99c20d536f9b33dc9d07bf31c535a7464d1b5fc8))


### Bug Fixes

* exclude `__tests__` from mainline TS build ([6208987](https://github.com/diplodoc-platform/openapi-extension/commit/6208987e48da3eadc00cbd4c4994172fb7226027))
* restore functionality to display default values for endpoint parameters ([ab77bea](https://github.com/diplodoc-platform/openapi-extension/commit/ab77bea7f344208fc51fdc7c0bb8cf26c3a017bb))
* small refactor after code review ([271fdcc](https://github.com/diplodoc-platform/openapi-extension/commit/271fdcc681241164582841ff855b643db786a249))

## [2.2.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.1.0...v2.2.0) (2024-04-22)


### Features

* new design, custom descriptions ([b217056](https://github.com/diplodoc-platform/openapi-extension/commit/b2170567d1f66be336d10630803241ed28cb122e))

## [2.1.0](https://github.com/diplodoc-platform/openapi-extension/compare/v2.0.0...v2.1.0) (2024-03-04)


### Features

* add form-data format with string, file and file Array ([fb54fa8](https://github.com/diplodoc-platform/openapi-extension/commit/fb54fa8c4a0806758c86e2e9d7df6047ded9835d))
* support multiple servers, change oneOf render ([d70a4b1](https://github.com/diplodoc-platform/openapi-extension/commit/d70a4b1f59de9435fcf347c40a6a2f6d8db20e2e))


### Bug Fixes

* add refs ([fbecfd8](https://github.com/diplodoc-platform/openapi-extension/commit/fbecfd82163aaaf35fa06fb287eed8bc7e72a0c5))
* refactor ([687c928](https://github.com/diplodoc-platform/openapi-extension/commit/687c928b9d2de06638d1b166670a8de024ec6725))
* swap send button with response section and refactor ([9c7ba51](https://github.com/diplodoc-platform/openapi-extension/commit/9c7ba51d1090780ce3c8de7e5d98bdefb18a227b))

## [2.0.0](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.13...v2.0.0) (2024-02-20)


### ⚠ BREAKING CHANGES

* **deps:** update gravity-ui/uikit v6

### Features

* **deps:** update gravity-ui/uikit v6 ([2c85d9d](https://github.com/diplodoc-platform/openapi-extension/commit/2c85d9d59938a501e299883213e5b1554b2df69d))

## [1.4.13](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.12...v1.4.13) (2024-02-06)


### Bug Fixes

* fix EOL in notes ([bcf6f2d](https://github.com/diplodoc-platform/openapi-extension/commit/bcf6f2d4058ceea3350f4db31649942a417aa1bf))
* properties + oneOf ([68d7ce2](https://github.com/diplodoc-platform/openapi-extension/commit/68d7ce299f9dc31570a5cc88aa962f1ec3e167cc))

## [1.4.12](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.11...v1.4.12) (2024-01-30)


### Bug Fixes

* array + oneOf ([df7753e](https://github.com/diplodoc-platform/openapi-extension/commit/df7753ecddb2e8a238af74d3ef65d085782bb97d))
* nested oneOf + allOf ([02e1e5e](https://github.com/diplodoc-platform/openapi-extension/commit/02e1e5e41181772a3b247028636deeee540ce58c))

## [1.4.11](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.10...v1.4.11) (2024-01-15)


### Bug Fixes

* spacing in openapi response codes ([0fb06c2](https://github.com/diplodoc-platform/openapi-extension/commit/0fb06c215ec286a4237b2dff38d1426ef1fbc73e))

## [1.4.10](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.9...v1.4.10) (2023-12-18)


### Bug Fixes

* Downgrane markdown-it peer dep ([5e4ace0](https://github.com/diplodoc-platform/openapi-extension/commit/5e4ace0a347d09711952ca585e4731a320645e0d))
* Remove unused dev deps ([b771eaf](https://github.com/diplodoc-platform/openapi-extension/commit/b771eafff7336ca6fec34427aaa53fab2dd897e9))

## [1.4.9](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.8...v1.4.9) (2023-12-18)


### Bug Fixes

* Update core deps ([3d21f10](https://github.com/diplodoc-platform/openapi-extension/commit/3d21f10766999835127ab84ce48110a88f7c5828))

## [1.4.8](https://github.com/diplodoc-platform/openapi-extension/compare/v1.4.7...v1.4.8) (2023-12-11)


### Bug Fixes

* Fix peerDeps range ([4ee050b](https://github.com/diplodoc-platform/openapi-extension/commit/4ee050b8e8bdb57e30fa9dcdadc2d8ce601242b8))

## [1.4.0](https://github.com/diplodoc-platform/openapi-extension/compare/v1.3.4...v1.4.0) (2023-10-30)


### Features

* bump node version in actions ([f608a70](https://github.com/diplodoc-platform/openapi-extension/commit/f608a7016be9b8eb3a061355a0fc6eea0bf9d328))
* lint, package ([2853ea0](https://github.com/diplodoc-platform/openapi-extension/commit/2853ea089bee41e3d9ab382d7785d9b93c665168))
* move to diplodoc configs ([f9df19c](https://github.com/diplodoc-platform/openapi-extension/commit/f9df19cb148016e73719a9219ab970562dfb77f4))


### Bug Fixes

* engines, react/react-dom overrides ([6961cb8](https://github.com/diplodoc-platform/openapi-extension/commit/6961cb880b5dd63bf90fe504b84ebba815deb6b7))
* setup release action ([020888f](https://github.com/diplodoc-platform/openapi-extension/commit/020888f5110a113e131ea7909877440c2c2875b4))
* Update @gravity-ui/uikit ([0237738](https://github.com/diplodoc-platform/openapi-extension/commit/0237738703513c6a7969e37ee341c7143c1be1d3))
