# User guide & behavior specification

## Connect a library

Open Research Desk → **设置**. All four paths are **vault-relative**, without a drive letter, leading slash, URI scheme or `..`.

| Setting | Required | Behavior |
|---|---|---|
| 论文 PDF 根目录 | Yes | Indexes PDFs recursively; no PDF body extraction |
| 阅读任务目录 | No | Reads Markdown tasks linking one indexed PDF |
| 精读笔记目录 | No | Reads Markdown notes linking indexed PDFs |
| 阅读时间线 Markdown 文件 | No | Imports the seven-column table shown below |
| 启动时打开阅读主页 | No | Defaults off; when enabled reuses an existing desk tab |
| 首页置顶论文（可空） | No | Exact vault-relative path to a PDF in the saved library. Choose 保存置顶; save an empty value to restore year-first recommendations |
| 自动识别 | No | Fills candidate paths; does not save until you choose 保存路径 |

Settings are also available under Obsidian Settings → Community Plugins → Research Desk. The in-desk dialog exposes the same fields; [actual capture](images/screenshots/13-library-settings.png).

Autodetection recognizes common names such as Papers, Literature, Publications and 论文库. It is a convenience, not universal discovery. Manually configure unusual layouts.

## Library & topic rules

A PDF is identified by its exact vault-relative path. The filename supplies the default title and first four-digit year. The **first subfolder beneath the PDF root** supplies the default topic, with numeric prefixes removed. A task’s `title`, `year` and `topic` override these defaults.

Any discipline is allowed. No VLN-specific topic list is required. A PDF directly under the root is uncategorized. Duplicate basenames should use full vault-relative wikilinks.

One Markdown task should link one PDF using `[[Papers/History/2026-Example.pdf]]`. The first PDF wikilink is used. Multiple tasks targeting the same PDF are reported as an index issue. The configured timeline file is not treated as a reading task even when it is in the task folder.

[Task template](../examples/reading-task.md) · [Note template](../examples/paper-note.md)

| English field | Chinese compatibility alias | Meaning |
|---|---|---|
| title / year / topic | topic: 主题 | Title, publication year, category |
| summary | 概述 | Short explanation, not generated automatically |
| stage | 阅读阶段 | See stage mapping below |
| percent / page | 阅读进度 / 当前页码 | Optional percentage and positive integer page |
| position | 当前读到 | Where you stopped |
| question | 阅读疑问 | Question to bring to the paper |
| evidence | 研究摘录.证据位置 | Evidence text and page reference |
| takeaway / next | 阅读收获 / 下一步 | Learning and next action |

Stage aliases: `unread` → 待开始; `skim` → 粗读; `reading` → 精读; `notes` → 整理笔记; `done` → 已读完; `paused` → 暂缓. Chinese stage values work too.

Ordinary linked notes are accessible, but their existence alone does **not** confirm completion. The legacy adapter recognizes an explicit “已有单篇精读笔记” remark paired with a non-prepared note. Legacy 状态=已完成 without that confirmation goes to **旧完成待复核**. A newly saved explicit reading record takes precedence over imported metadata.

Mark AI-created/unreviewed notes `status: prepared-for-review`. They remain available for reading without counting as confirmed reading.

Local PNG/JPEG/WebP wikilinks can supply a card image. Excalidraw links can open a diagram; rendering it requires the relevant optional plugin. Images/diagrams are not required for indexing.

## Reading workflow

1. Choose a research focus. The homepage queue skips 已读完, 整理笔记, 暂缓 and 旧完成待复核. Archive topics and archive folders stay out of recommendations unless you explicitly choose an archive topic.
2. An eligible pin appears first; the remaining papers are **publication-year descending**, then natural title order. Unknown years come last. A pin never overrides stage or topic filters and does not affect the library order or generated plan.
3. Use **先速览** for existing metadata, then open the native PDF or linked note.
4. Use **记录阅读** to confirm a stage, optional percentage/page, position, question, evidence, takeaway and next action.
5. **接着读 · p.N** opens that manually saved page in Obsidian’s native PDF reader.

There is no background page tracking. Opening a file is recorded only as open history; file modification time is never substituted for reading history or completion. 100% does not automatically change stage. Progress fields can be left unknown.

## Views and filters

- 图文卡片: visual overview and material links.
- 紧凑列表: denser comparison.
- 阶段看板: stage lanes, including the separate legacy-review lane. Horizontally scroll narrow panes to see later stages; cards are not drag-and-drop.
- Search covers indexed title, topic, summary, position, questions, evidence, takeaway and next action—not PDF body or every note paragraph.
- Topic, stage and material filters combine. 清空筛选 resets them. Research focus affects the hero/queue and planning; the library topic filter can be set independently.
- Opening the library, guide or preview does not complete a paper.

## Markdown timeline

Use exactly seven columns, one positive integer order per row, real ISO dates, one unique task/PDF link and nonempty phase/question/output. Headers may be renamed, but the column order is fixed.

[Copyable timeline](../examples/reading-plan.md)

Generate a plan with **调整起点 / 生成计划**:
- Choose an ISO start date, 60–90 minutes per workday and a topic.
- Fixed 180 minutes per first-pass paper, rounded up to whole workday sessions.
- Weekends are skipped. The queue may extend beyond four weeks.
- Existing questions/outputs are retained where possible.
- Plan dates never imply completed reading.
- The generated plan is saved separately in plugin data, not back to the original Markdown.
- **恢复笔记里的计划** removes the generated override and displays the original table again.
- **导出 Markdown** downloads a file only when requested; it does not overwrite an existing vault file.

## Data ownership and limitations

Plugin state is stored at `.obsidian/plugins/ljh-vln-research-desk/data.json`. Treat it as private: it includes paths, reading questions and history. Back it up privately before uninstalling. No record reset, rename migration or cross-vault merge UI is included.

Moving/renaming a PDF can leave its old path-keyed record disconnected. Keep paths stable or retain a private copy of the old data for manual recovery. No automatic claim of successful migration is made.

Desktop only, Chinese UI. Current acceptance: Windows / Obsidian 1.14.5. No mobile, complete application-restart, every-version or screen-reader certification. Large-vault performance is not benchmarked. [Test boundaries](TESTING.md) · [Privacy](PRIVACY.md)
