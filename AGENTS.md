# AGENTS.md

## Status

Pre-implementation. This repo contains no code, no `package.json`, and no build/test/lint config. The only sources of truth are `specs.md` (French) and the sample images in `oeuvres/`.

## What this project is

A local Electron desktop app (TypeScript) for viewing, organizing, and contemplating a folder of paintings ("galerie contemplative"). The authoritative spec is `specs.md` — read it before writing code.

## Non-obvious architectural constraints (from specs.md)

- **The image file is the source of truth.** Title, artist, genre, tags, favorite, and note are written into the image's own metadata (XMP/IPTC/EXIF). There is no authoritative database.
- **The index is a cache only** (JSON or SQLite), always reconstructible by rescanning the folder. It additionally stores each file's first-detection date.
- **Never move, rename, or delete image files.** The app only reads and writes metadata in place.
- **Write metadata atomically via exiftool `-overwrite_original`** — never leave `_original` backup files in the source folder.
- **Touch only the spec'd fields** (`XMP-dc:Title`, `XMP-dc:Creator`, `XMP-dc:Subject`, `XMP-dc:Description`, `IPTC:IntellectualGenre`, `IPTC:Keywords`, `XMP-xmp:Label`). Preserve all other pre-existing metadata.
- **Thumbnails are cached in `app.getPath('userData')`, never in the source folder.**
- Supported formats: `.jpg`, `.jpeg`, `.png`, `.webp`, `.tiff`. Recursive scan, live folder watching (chokidar).
- "Date added" = file `birthtime`, falling back to the first-detection date recorded in the index (because `birthtime` shifts on copy/move).

## Repo layout

- `specs.md` — authoritative spec (French). §11 lists acceptance criteria; §12 lists open questions (renderer framework, stable file identity strategy, read-only/network-volume behavior).
- `oeuvres/` — the sample image collection (likely the source `Art` folder). Treat as test data; prefer copies when testing metadata writes so the collection isn't corrupted.

## Scope (deliberately excluded)

No dark theme, no accounts, no cloud sync, no sharing, no image editing, no file rename/move, no albums/collections (tags suffice). Minimalist "paper" aesthetic. When in doubt, don't add the feature.
