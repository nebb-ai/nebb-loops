# Nebb Official Loops

This public repository is the reviewed source and release channel for Nebb Official Agents and Loops.

Nebb consumes only immutable GitHub Release assets. It never consumes files from `main` directly. Each release contains the exact reviewed bytes from `pack/nebb-official-pack.json` and an Ed25519 signature:

- `nebb-official-pack.json`
- `nebb-official-pack.sig`

## Contributing

1. Edit `pack/nebb-official-pack.json`.
2. Increase both `releaseSequence` and `releaseVersion`. Increase each changed resource's `contentVersion`.
3. Run `npm ci && npm test`.
4. Open a pull request. The validation workflow checks the schema, stable keys, references, prohibited local data, canonical bytes, and monotonic release metadata.

Merging a valid Pack change to `main` creates a signed release through the protected `official-release` GitHub Environment. Released versions and sequences must never be reused.

## Nebb Publisher

Nebb Publisher creates one temporary `official-publisher/**` branch from the exact current `main` commit and changes only `pack/nebb-official-pack.json`. After the commit, the App sends the fixed `official-pack-publish` repository dispatch. The workflow definition on `main` validates the actor, exact branch/commit/base/digest, canonical Pack, schema, versions, resource references, and prohibited data. It then fast-forwards `main` with the repository-scoped Publisher GitHub App token. It never rebases or retries an external mutation when `main` has moved.

Repository setup requires:

- a GitHub App installed only on `nebb-ai/nebb-loops`, with Device Flow enabled and `Contents: write`, `Actions: read`, and `Administration: read` repository permissions;
- `NEBB_OFFICIAL_PUBLISHER_APP_ID` as an `official-release` Environment variable;
- `NEBB_OFFICIAL_PUBLISHER_PRIVATE_KEY` as an `official-release` Environment secret;
- a repository ruleset that keeps pull-request validation for human changes and grants only the Publisher GitHub App bypass permission for direct `main` promotion;
- release immutability and the existing signing secret for `.github/workflows/release.yml`.

The desktop application contains only the public OAuth client ID. User and refresh tokens remain in the operating-system credential store and are never written to the Pack repository.
