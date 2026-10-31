# Contributing

Thank you for helping researchers read more deliberately.

## Before opening an issue
- State Research Desk and Obsidian versions, OS and the action you took.
- Include expected/actual behavior and a minimal **fictional/redacted** example.
- Never attach a private vault, plugin `data.json`, credentials or copyrighted PDFs.
- Use the [demo generator](docs/TESTING.md) for reproducible screenshots.

## Development
Use Node.js 22+. Run `npm ci`, `npm run typecheck`, `npm test`, `npm run test:ui`, `npm run test:style`, and `npm run package`. Browser checks need Chromium; set `BROWSER_EXECUTABLE` as needed.

Use a separate test vault. Never point screenshot scripts at a real research vault.

## Pull requests
Keep changes focused. Explain the user problem, implementation, actual checks and limitations. Add tests and update docs for behavior changes. Maintain read-only source files, local-only runtime operation, explicit completion and the distinction between AI-prepared material and confirmed reading.

Do not change the legacy plugin ID casually: existing installations store records under it. Avoid collecting telemetry, rewriting source notes or adding a cloud dependency without a separate, explicit design discussion.

Priorities: English UI, rename migration, reference-manager integration and broader native compatibility. These are roadmap items, not current promises.
