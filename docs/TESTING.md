# Verification / v0.3.0 / 2026-10-31

Evidence applies to the stated environment and test scope, not universal compatibility.

| Layer | Observed result | Boundary |
|---|---|---|
| TypeScript | Typecheck passed | Static types, not app behavior |
| Node core/plugin tests | 39 passed | Includes stubbed Obsidian API; not native acceptance |
| Chromium interaction checks | 15 passed | Shared renderer, fictional demo only |
| Chromium style checks | 12 passed | Contrast checks, focus, layout, reduced motion, forced colors and scope; not full WCAG/reader certification |
| Native Obsidian | Windows, Obsidian 1.14.5 | Chinese UI, synthetic 11-paper vault |
| Record persistence | Saved 55%, page 7 and text; restored after plugin reload | Not a full OS/app restart |
| Plan | 9 eligible papers, weekday dates; excluded completed/paused; original table restored | Fixed budget heuristic |
| Settings | Autodetected and saved four synthetic paths | Unusual layouts need manual paths |
| PDF continuation | Actual PDF page control showed 7 of 8 | Manually recorded page, no automatic tracking |
| View reuse | Repeated open left one desk view | Not every lifecycle/platform |
| Source protection | Demo source path/size/mtime unchanged during native actions | Not a cryptographic proof of all filesystem writes |
| Native screenshots | 20 captures, all from fictional demo | Narrow desktop pane is not mobile support |

No acceptance claimed for mobile, macOS/Linux, every supported Obsidian version, very large libraries, full application restart or screen readers. GitHub Actions configuration is supplied; local success must not be described as a remotely completed CI run.

## Reproduce local checks

Node.js 22+; `npm ci`, then:

```sh
npm run typecheck
npm test
npm run test:ui
npm run test:style
npm run package
```

Browser checks use an installed Chromium browser. Set `BROWSER_EXECUTABLE` if detection fails. Browser screenshots stay in ignored `.build/ui` and `.build/style`; they are not confused with the native gallery.

## Reproduce native screenshots & acceptance

1. Build the plugin.
2. Run `npm run demo:vault -- /absolute/path/to/ResearchDeskDemo` with a **new empty directory outside any real vault**.
3. Open that folder as an Obsidian vault, enable Research Desk and open its view. Enable Obsidian CLI and developer commands as required by your installed Obsidian version.
4. Set `OBSIDIAN_CLI` to your executable if `obsidian` is not on PATH.
5. Run `npm run screenshots:native`, then `npm run test:native`.

The scripts target **ResearchDeskDemo** only. They perform actual UI actions, save synthetic progress, generate/restore a plan and use native CDP screenshots. The generator refuses a nonempty target. The acceptance script writes an ignored `.build/native-acceptance.json`; gallery images intentionally update tracked documentation.

The fixture PDFs are original eight-page demo documents, not copied articles. They have no academic findings and must not be cited as literature.
