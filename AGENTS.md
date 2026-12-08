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

# Règles
- Commande de lancement : npm run dev. Tests : npm test.
- Ne jamais modifier, renommer ou supprimer un fichier du dossier source
  en dehors du module de métadonnées (écriture via exiftool uniquement).
- Toujours tester les écritures de métadonnées sur une copie dans /tmp,
  jamais sur le vrai dossier.
- Une étape à la fois, ne pas anticiper les suivantes.
- Rester minimaliste : pas de dépendance ni de fonctionnalité non demandée.

# Engineering Guidelines

## 1. General principles

- Prioritize code quality over implementation speed.
- Favor simplicity over unnecessary abstraction.
- Follow SOLID principles when they improve maintainability.
- Apply DRY without introducing premature abstractions.
- Follow the Single Responsibility Principle.
- Write explicit, readable and self-documenting code.
- Avoid overengineering.
- Do not introduce dependencies without justification.

## 2. Architecture

- Respect the existing project architecture.
- Keep business logic separated from infrastructure concerns.
- Maintain clear boundaries between modules.
- Avoid unnecessary coupling.
- Prefer dependency injection where it improves testability.
- Do not introduce architectural patterns without a concrete need.
- Discuss significant architectural changes before implementation.

## 3. Implementation

- Understand existing code before modifying it.
- Reuse existing patterns and conventions.
- Keep functions and classes focused.
- Avoid duplicated logic.
- Avoid unnecessary comments; document complex decisions instead.
- Handle errors explicitly.
- Never silently swallow exceptions.
- Do not leave TODOs or placeholder implementations without explicit justification.

## 4. Testing

- Every new feature must include appropriate tests.
- Every bug fix must include a regression test.
- Test business behavior rather than implementation details.
- Cover edge cases and failure scenarios.
- Never modify or remove tests just to make the test suite pass.
- Do not claim tests pass without actually executing them.

## 5. Refactoring

- Refactor when it improves readability, maintainability or reduces complexity.
- Avoid unrelated refactoring.
- Preserve existing behavior during refactoring.
- Run relevant tests after every significant refactoring.
- Do not introduce abstractions without a clear benefit.

## 6. Code review

Before considering a task complete, review:

- Correctness and business logic.
- Architecture and separation of concerns.
- SOLID principles.
- Naming and readability.
- Duplication and unnecessary complexity.
- Error handling and edge cases.
- Security implications.
- Test coverage and quality.
- Potential regressions.

Fix identified issues before declaring the task complete.

## 7. Development workflow

For every non-trivial task:

1. Analyze the existing codebase.
2. Read the relevant specifications.
3. Propose an implementation plan.
4. Identify potential architectural implications.
5. Wait for approval before significant implementation.
6. Implement in small, coherent steps.
7. Write and execute tests.
8. Review the changes critically.
9. Refactor where necessary.
10. Run all relevant quality checks.

## 8. Git

- Never overwrite unrelated user changes.
- Never commit without explicit authorization.
- Never push without explicit authorization.
- Keep changes focused and easy to review.

## 9. Definition of Done

A task is complete only when:

- All acceptance criteria are satisfied.
- Tests have been written and executed.
- Existing tests still pass.
- Linter and type checks pass, when applicable.
- No obvious architectural or code quality issues remain.
- The implementation is consistent with the project specification.
