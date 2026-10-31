# Privacy & permissions

## What the plugin reads
- Vault file paths to locate PDFs and linked assets.
- Markdown text only within configured task/note/library folders or the configured timeline.
- Native file-open events to maintain a small recent-history list (up to 80 entries).

It does not extract PDF text, index external disks, scrape websites, download papers, run an LLM or send telemetry. The plugin runtime implements no outbound HTTP/network requests. README badges and links are GitHub/web-page content, not runtime requests.

## What it writes
Only its own `data.json`: relative paths, startup preference, manually confirmed reading records, recent opens and optional generated plan. It does not update source frontmatter, PDFs, notes or original timeline. The export action creates a user-requested Markdown download.

Autodetection fills proposed relative paths; saving is explicit. Startup is opt-in and does not disable other plugins.

## Your responsibilities
- `data.json` is private research data, not a public contribution. It may contain unpublished questions and evidence.
- Back up your vault and plugin state privately. Removing the plugin folder removes independent progress.
- Sync/backup services and other plugins have separate behavior and policies.
- Do not upload licensed paper PDFs, full private notes, credentials or screenshots of your personal vault with a bug report. Use the fictional demo or a minimal redacted example.
- Path-based records do not yet migrate when PDFs are moved or renamed.

## Public repository boundary
Only source code, documentation, examples and native screenshots of original fictional fixtures are published. No personal vault, real PDF collection, plugin state, pasted chat or user-supplied screenshot is included. Public release history begins with the sanitized publication snapshot, not earlier private development commits.
