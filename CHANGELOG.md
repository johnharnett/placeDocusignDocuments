# Changelog

All notable changes to this project will be documented in this file.

## 2.1.1 - 2025-09-19
- Refactor: inline JWT auth inside `lib/envelopeApi.ts` and remove `lib/DSJwtAuth.ts`.
- Simplify DocuSign account selection and basePath handling.
- Cleanup: remove unused `moment` dependency.

## 2.1.0 - 2025-09-19
- Types: add `CreateEnvelopeFn` for the envelope creator signature.
- Types: introduce `EnvelopesApiLike` and use it instead of `any`.
- Refactor: type `createEnvelope` and `docusignLoginAndGetEnvelope` with these.
- Note: No runtime behavior changes; type-safety improvements only.

## 2.0.0 - 2025-09-19
- Breaking: `sendDeclaration(documents, options)` now requires the `options` argument.
- Breaking: `options.recipients` is required and must include `signerEmail`, `signerName`, `ccEmail`, and `ccName`.
- Status remains optional (defaults to `created`); tabs remain optional.
- Safer logging in envelope creation (no base64 bodies; only counts/IDs).
- Stricter error handling: throws if envelope creation fails or returns no `envelopeId`.
- Tab placement supports anchor-based or explicit coordinates via `tabs`.
- Tests updated to mock envelope generation and pass required recipients.
- README updated: API, Quick Start, and change notes.
