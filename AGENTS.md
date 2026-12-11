# AGENTS.md

Local Electron + Svelte + TypeScript desktop app for viewing, organizing and
contemplating a folder of paintings. `docs/PRODUIT.md` is the authoritative
functional spec: read and update it only on explicit request.

This file is a router. Load only the contract the current task names.

## Where to go

| Task | Load |
| --- | --- |
| Write or review code | `docs/engineering/CONTEXT.md` |
| Move a ticket through the kanban | `docs/WORKFLOW.md`, then the ticket file |
| Change product behaviour, UI or docs | the ticket, then `docs/PRODUIT.md` on explicit request |
| Understand the repo shape | the layout below |

## Non-obvious constraints

- **The image file is the source of truth.** Title, artist, types, movements, year, tags and favorite are written into the image's own metadata (XMP/IPTC/EXIF). There is no authoritative database.
- **The index is a cache only**, always reconstructible by rescanning; it also stores each file's first-detection date.
- **Never move or delete image files.** A rename is allowed only as the derived filename of artist, title and year (ticket 6): same folder, no overwrite, metadata written first.
- **Write metadata atomically with exiftool `-overwrite_original`**; never leave `_original` backups in the source folder.
- **Touch only the spec'd fields** (`XMP-dc:Title`, `XMP-dc:Creator`, `XMP-dc:Type`, `XMP-iptcCore:IntellectualGenre`, `XMP-dc:Date`, `XMP-dc:Subject`, `IPTC:Keywords`, `XMP-xmp:Marked`). Preserve all other metadata.
- **Thumbnails live in `app.getPath('userData')`**, never in the source folder.
- Supported formats: `.jpg`, `.jpeg`, `.png`, `.webp`, `.tiff`; recursive scan, live folder watching with chokidar.
- "Date added" = file `birthtime`, falling back to the index's first-detection date.

## Repo layout

- `src/main`, `src/preload`, `src/renderer` — the Electron processes; `src/shared/types.ts` holds shared types; tests in `test/`.
- `docs/` — reference: `WORKFLOW.md` (parcours), `PRODUIT.md` (spec), `engineering/CONTEXT.md` (code contract), and this router.
- `_gestion/` — Obsidian-piloted pilotage: `pilotage/tickets/` (one file per ticket), `pilotage/tickets.base` (kanban), `pilotage/epics/`, `pilotage/epics.base`, `pilotage/_templates/`, `comptes-rendus/`.
- `README.md` — presentation; explicit request only.
- `oeuvres/` — local sample images, gitignored; test data, copy to a temp directory before writing metadata.

## Rules

- Launch with `npm run dev`; run `npm test` before claiming a change is done.
- Package macOS with `npm run package:mac`, then `npm run open:mac`; one instance only.
- Never move or delete a file in the source folder; metadata writes go through exiftool.
- Test metadata writes on a copy in a temp directory, never on the real folder.
- One step at a time; no unrequested dependency or feature.
- Scope: no dark theme, accounts, cloud sync, sharing, image editing, albums, manual rename; minimalist paper aesthetic.
- Commit on the ticket's branch at every demonstrable increment, without asking;
  never push, and never commit to `main`, without explicit authorization.

## Session memory

After every compression, rewrite `## Synthèse de session` in the ticket: ten lines
at most, dated, in the order `État` / `Tranché` / `Ouvert` / `Ensuite`. Rewrite,
never append. The file is the memory; the conversation is not.
