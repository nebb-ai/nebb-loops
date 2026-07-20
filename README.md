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
