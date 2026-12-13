<div align="center">

# Research Desk

### Turn a folder of papers into a reading practice.

**A local-first academic reading workbench for Obsidian.**
Know what to read next, resume where you stopped, and keep questions beside evidence.

[中文说明](README.zh-CN.md) · [Download](https://github.com/lijinghai/ljh-research-desk/releases/latest) · [User guide](docs/GUIDE.md) · [Screenshot tour](docs/SCREENSHOTS.md) · [Report an issue](https://github.com/lijinghai/ljh-research-desk/issues)

![Release](https://img.shields.io/github/v/release/lijinghai/ljh-research-desk)
![License: MIT](https://img.shields.io/badge/License-MIT-orange)
![Platform: Desktop](https://img.shields.io/badge/Obsidian-Desktop-7c3aed)
![Local first](https://img.shields.io/badge/Data-Local_first-ee7e3a)

</div>

![Research Desk running inside Obsidian with fictional cross-disciplinary papers](docs/images/screenshots/01-overview.png)

> Real Obsidian captures, taken for this repository in a separate synthetic vault. Every paper, note and reading record shown is fictional. No personal vault or supplied user screenshot is published.

## Less collecting. More understanding.

A paper library should answer more than “what did I save?”

- **What should I read next?** Choose a research topic, or pin an eligible paper above the newest-year-first queue. The desk moves on when you mark it done.
- **Where did I stop?** Record a page and return to it in Obsidian’s PDF reader.
- **What did I actually learn?** Save a question, page-linked evidence, a takeaway and a next action.
- **When will I read it?** Keep your Markdown timeline or generate a practical weekday plan.

Built for **academic literature across disciplines**, from humanities and social sciences to medicine, life sciences and engineering. Topics come from your folders or metadata, not a fixed VLN taxonomy. This is an organizational tool, not medical advice or automated scientific appraisal.

## A desk, not another database to maintain

| Capability | What it does |
|---|---|
| Paper library | Local PDFs, linked Markdown tasks/notes, optional local figures and diagram links |
| Three views | Visual cards, compact list and reading-stage board |
| Find your evidence | Search indexed metadata, questions and evidence; filter by topic, stage or available material |
| Honest progress | Six explicit stages, optional percentage and page; opening a PDF is not completing it |
| Reading timeline | Import a seven-column Markdown table; generate, export or restore a separate plan |
| Research focus | Any topic, an optional homepage pin, automatic fallback by year and title; default recommendations skip archives and completed reads |
| Your Obsidian | Warm orange light/dark design and narrow desktop panes; optional startup homepage |
| Local ownership | No account, API key, telemetry or required cloud service; no Xove or Dataview dependency |

**AI-prepared notes stay “awaiting review.”** A 100% progress bar does not automatically mark a paper read. Legacy completed tasks without confirmation get a review lane.

### Read with a question. Leave with evidence.

![Reading record with stage, progress, page, question, evidence, takeaway and next action](docs/images/screenshots/09-reading-record.png)

### Plan the work, not imaginary completion

![Four-phase Markdown reading timeline](docs/images/screenshots/02-timeline.png)

Workday budget: **60–90 minutes**. Generated plans allocate a fixed 180-minute first pass per paper, skip completed/paused/review-needed items, and leave weekends for review. They can extend beyond four weeks. This is a scheduling heuristic, **not an AI difficulty estimate**.

### Pick the next paper yourself

Under **设置 → 首页置顶论文（可空）**, save a vault-relative PDF path. The pin respects your selected topic and reading stage. The homepage and “what to read next” skip finished papers (including those being written up), paused papers, and legacy completions needing review. Archives stay in the library and are opt-in as a research focus; the reading timeline is unchanged.

![Shared-renderer preview showing a manually pinned fictional paper](docs/images/screenshots/pinned-home-preview.png)

*Browser capture of the shared renderer with fictional data; not a personal vault capture.*

### See the library your way

![Paper cards and filters](docs/images/screenshots/03-library.png)

[Compact list](docs/images/screenshots/06-compact-list.png) · [Stage board](docs/images/screenshots/07-stage-board.png) · [Topic filter](docs/images/screenshots/04-topic-filter.png) · [All 20 screenshots](docs/SCREENSHOTS.md)

<details>
<summary>Dark mode and connection settings</summary>

![Native Obsidian dark mode](docs/images/screenshots/15-dark-mode.png)

![Library paths, startup option and autodetection](docs/images/screenshots/13-library-settings.png)

</details>

## Install in two minutes

**Early desktop release. Not yet listed in Obsidian’s Community Plugins catalog.**

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/lijinghai/ljh-research-desk/releases/latest), or extract the release ZIP.
2. Place the three files directly in `<your-vault>/.obsidian/plugins/ljh-vln-research-desk/`.
3. Reload Obsidian, enable **Research Desk** under Community Plugins, then open it using the library ribbon icon or the **Research Desk: 打开文献阅读工作台** command.
4. Click **设置** (Settings), choose your PDF folder and save. Other paths are optional. Autodetection only proposes paths; check them first.

The internal folder/manifest ID retains `ljh-vln-research-desk` for compatibility with earlier local installs. **The public name and functionality are general academic Research Desk.** Do not install a second copy under a different ID.

Current interface: **Chinese**. English metadata and this English documentation are supported; a localized English interface is planned. Declared minimum Obsidian version is 1.8.0; native acceptance was on **Windows / Obsidian 1.14.5**, not all versions or platforms.

## Bring your own folders

No prescribed discipline or folder hierarchy. For example:

- PDF root: `Papers`; first subfolders such as `Psychology`, `History` or `Materials` become topics.
- Optional tasks: `Reading`; each task links one PDF using an Obsidian wikilink.
- Optional notes: `Notes`; link the paper, local figures or Excalidraw files.
- Optional timeline: `Reading/reading-plan.md`.

[Copyable metadata and timeline examples](examples/) · [Detailed setup and behavior](docs/GUIDE.md)

## Private by design, with clear limits

The plugin reads file names and configured Markdown metadata, **not PDF body text**. New reading records, paths, open history and generated plans live only in its own `data.json`. Original PDFs, tasks, notes and timeline files are not rewritten. Exports are explicit downloads.

No outbound network calls are implemented in the plugin runtime. Obsidian Sync, your other plugins and your vault backup provider have their own policies. Removing the plugin folder removes its independent records; back up that file privately if needed.

Not included: PDF downloading, OCR, DOI enrichment, Zotero synchronization, citation formatting, LLM summaries or automatic page tracking. Records use PDF paths as keys; renaming/moving a PDF does **not** migrate its saved record yet. [Privacy and limitations](docs/PRIVACY.md)

## Build, test, contribute

```sh
npm ci
npm run typecheck
npm test
npm run test:ui
npm run test:style
npm run package
```

Node.js 22+ recommended. Browser checks need a local Chromium browser; set `BROWSER_EXECUTABLE` if necessary. Packaged files appear in `dist/ljh-vln-research-desk/`.

**2026-10-31 / v0.3.0 verification:** 39 core/plugin tests, 15 shared-renderer interaction checks and 12 style checks passed. Native demo acceptance verified record persistence after plugin reload, a 9-paper weekday plan and restoration, path autodetection, a single reused desk tab and PDF resume at page 7. No full application-restart, macOS/Linux or mobile acceptance is claimed.

**2026-12-13 / homepage recommendation update:** 42 core/plugin tests, 16 shared-renderer checks and 12 style checks passed. In Obsidian Desktop on Windows, saving the setting and reloading the plugin retained the pin; a temporary completion check advanced the recommendation without modifying saved reading history. No new mobile or full application-restart acceptance.

[Reproduce the tests](docs/TESTING.md) · [Architecture](docs/ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

**Next:** English UI, path-rename migration, reference-manager integrations and broader compatibility tests. These are plans, not delivered features.

## Inspiration & license

Inspired by the clear value propositions, visual tours and quick starts in [Apex Dashboard](https://github.com/PandoraReads/apex-dashboard), [Hearth](https://github.com/ondreu/Hearth) and [Obsidian Dashboard Gallery](https://github.com/InlitX/Obsidian-Dashboard-Gallery). This is an independent native ItemView implementation, not a fork or Vue application. No screenshots or code from those projects are redistributed. See [acknowledgements](ACKNOWLEDGEMENTS.md).

Made by [Lijinghai](https://github.com/lijinghai). **MIT licensed.** If Research Desk helps your reading, a star, reproducible issue or contribution is welcome.
