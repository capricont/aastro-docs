# Aastro documentation

## Update the documented release

Edit only `release.json` for current release references:

- `version`: exact published Aastro Docker/Go version without the leading `v`.
- `goVersion`: exact Go toolchain required for that tagged gateway release.

Then run:

```bash
npm run test:release
npm run build
```

Use these explicit tokens in documentation prose, inline code, and fenced code:

- `@@AASTRO_VERSION@@` (write `v@@AASTRO_VERSION@@` when a Go tag or display label needs `v`).
- `@@AASTRO_GO_VERSION@@`.

Docusaurus replaces the tokens at build time, including in copyable code snippets; the navbar reads the same release metadata. Raw Markdown intentionally retains the tokens. Keep historical release notes (e.g. "Starting in Aastro 0.14.0") and version-specific output snapshots literal. Do not update the Go toolchain number unless it matches the documented release. Review behavior changes and new features separately.
