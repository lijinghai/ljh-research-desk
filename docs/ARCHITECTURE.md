# Architecture & reading evidence boundary

Generated using the installed Axton **mermaid-visualizer** skill. Output: Markdown with Mermaid, selected for a precise data-flow diagram compatible with GitHub and Obsidian. This describes code paths, not a claim of remote or robot execution.

```mermaid
flowchart TB
  subgraph sourceVault["Existing vault sources - read only"]
    pdfIndex["PDF file names and paths"]
    metadata["Linked Markdown tasks and notes"]
    originalPlan["Original Markdown timeline"]
  end
  subgraph workbench["Research Desk - native Obsidian ItemView"]
    indexer["core.ts - validated snapshot and topic index"]
    ui["dashboard.ts - library, filters and timeline"]
    reader["Native PDF reader - manually saved page"]
    confirm["Explicit reading record and plan actions"]
  end
  subgraph independentState["Independent local state"]
    storage["Own plugin data.json"]
    download["Explicit Markdown download"]
  end
  pdfIndex --> indexer
  metadata --> indexer
  originalPlan --> indexer
  indexer --> ui
  storage --> ui
  ui --> reader
  ui --> confirm
  confirm --> storage
  confirm --> download
  classDef source fill:#fff4e9,stroke:#a95524,color:#382519
  classDef local fill:#f3f5f8,stroke:#697386,color:#253040
  class pdfIndex,metadata,originalPlan source
  class storage,download local
```

No write arrow points back to source PDFs, tasks, notes or the original plan. PDF body text is not extracted. An opened file contributes to history, not confirmed completion.

## Key files

| File | Responsibility |
|---|---|
| `src/core.ts` | Metadata, safe paths, stages, source links, plan parser/generator, search/sort |
| `src/main.ts` | Obsidian lifecycle, settings, file events, queued save/rollback and native file opening |
| `src/dashboard.ts` | Shared DOM renderer, cards/list/board, dialogs and user actions |
| `src/demo.ts` | Original fictional cross-disciplinary fixtures |
| `src/preview.ts` | Browser-only adapter; never the private vault |
| `styles.css` | Scoped warm-orange light/dark/responsive styles |
| `scripts/create-demo-vault.mjs` | New empty synthetic vault and original fixture PDFs |
| `scripts/native-gallery.mjs` | Native Obsidian/CDP capture from synthetic vault only |
| `scripts/native-acceptance.mjs` | Native save/reload/plan/settings/PDF acceptance |

TypeScript bundled with esbuild; native Obsidian APIs are external. No Vue runtime, dashboard framework or Xove dependency. Saves are serialized and failed writes restore prior in-memory state. The view generation counter prevents stale asynchronous refresh results from replacing newer ones.

The manifest ID/view type retains its legacy VLN spelling for local-state compatibility. Public history intentionally starts at a sanitized source snapshot; prior private development history is not published.
