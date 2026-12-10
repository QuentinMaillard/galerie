# AGENTS.md

## Status

Implementation in progress: an Electron + Svelte + TypeScript skeleton exists (`npm run dev`, `npm test` with Vitest). `specs.md` (French) remains the authoritative spec, read only on explicit request, and `oeuvres/` holds local sample images that are deliberately untracked.

## What this project is

A local Electron desktop app (TypeScript) for viewing, organizing, and contemplating a folder of paintings ("galerie contemplative"). The authoritative spec is `specs.md` — read and update it only when the user explicitly asks; it is too large to be a daily read.

## Non-obvious architectural constraints (from specs.md)

- **The image file is the source of truth.** Title, artist, types, movements, year, tags and favorite are written into the image's own metadata (XMP/IPTC/EXIF). There is no authoritative database.
- **The index is a cache only** (JSON or SQLite), always reconstructible by rescanning the folder. It additionally stores each file's first-detection date.
- **Never move or delete image files.** A file may be renamed only as the derived filename of artist, title and year (ticket 6): same folder, no overwrite, metadata written first. No other rename is allowed.
- **Write metadata atomically via exiftool `-overwrite_original`** — never leave `_original` backup files in the source folder.
- **Touch only the spec'd fields** (`XMP-dc:Title`, `XMP-dc:Creator`, `XMP-dc:Type`, `XMP-iptcCore:IntellectualGenre`, `XMP-dc:Date`, `XMP-dc:Subject`, `IPTC:Keywords`, `XMP-xmp:Marked`). Preserve all other pre-existing metadata.
- **Thumbnails are cached in `app.getPath('userData')`, never in the source folder.**
- Supported formats: `.jpg`, `.jpeg`, `.png`, `.webp`, `.tiff`. Recursive scan, live folder watching (chokidar).
- "Date added" = file `birthtime`, falling back to the first-detection date recorded in the index (because `birthtime` shifts on copy/move).

## Repo layout

- `specs.md` — authoritative functional spec (French). §11 lists acceptance criteria; §12 lists open questions. Read and update it only on explicit request.
- `README.md` — product presentation, aesthetic, major features, usage and install. Read it only when the user explicitly mentions it; modify it only on explicit request.
- `docs/` — product documentation, piloted from Obsidian. `workflow.md` holds the path and its rationale; `tickets/` holds one file per ticket (feature, doc, gestion, bug, refacto), named `<ID>-<Type> • <nom>.md`, with its stories inside and a closing `## Synthèse de session` (see « Mémoire de session »); delivered and refused ones are moved to `tickets/Archives/`. `comptes-rendus/` holds one note per lean retrospective, named `AAAA-MM-JJ — <thème>.md`. `.obsidian/` is local-only and gitignored; `tickets.base` is the Kanban board grouped by the `status` frontmatter property; `epics/` and `epics.base` hold the larger intentions; `templates/` holds the ticket, story, epic and retrospective templates. The ticket frontmatter (`status`, `top_prio`, `depends_on`, `epic`, `branch`, `branch_url`) is a contract read by the base: never rename its keys nor invent status values. The type lives in the filename, not in the frontmatter. `depends_on` and `epic` hold Obsidian links, never bare identifiers.
- `oeuvres/` — the local sample image collection (likely the source `Art` folder), gitignored and never committed. Treat as test data; copy files to a temp directory before testing metadata writes so the collection isn't corrupted.

## Workflow produit (kanban)

The Kanban board is the source of truth for delivery state: `docs/tickets.base`
reads the `status` frontmatter of each `docs/tickets/<ID>-<Type> • <nom>.md` file. The
statuses, in order, are exactly:

| Statut | Ce qu'il affirme | Qui le décide |
| --- | --- | --- |
| Backlog | L'idée existe ; la story n'est pas tranchée. | product-owner |
| Next up | Story, particularités, critère observable et section `## À vérifier` écrits ; le périmètre est clos. | product-owner |
| En cours | L'implémentation a commencé. Un seul ticket à la fois. | Implémenteur |
| En pause | L'implémentation est commencée puis suspendue volontairement ; la branche et la synthèse restent en l'état. Un autre ticket peut alors être `En cours`. | Implémenteur y entre et en sort |
| À vérifier | L'implémentation est finie ; la liste `## À vérifier` attend d'être suivie à la main par l'utilisateur. | Implémenteur y entre |
| À review | L'expérience est validée ; le ticket attend une revue technique qui ne se déclenche que sur demande explicite de l'utilisateur. | product-owner y entre |
| À merge | Revue signée et corrections faites ; dernière vérification humaine avant fusion. | Implémenteur y entre |
| Livrée | Fusionné dans `main`, branche supprimée, liste `## À vérifier` constatée sur le tronc, état `docs/` commité ; fichier archivé. | product-owner |
| Refusée | Hors périmètre, ou idée écartée. On garde la trace, puis le fichier est archivé dans la même foulée. | product-owner |

Le type, porté par le nom du fichier, dit la nature du ticket, sans changer
le parcours : `feature`, `doc`, `gestion`, `bug`, `refacto`. Les valeurs
admises sont closes ; le frontmatter ne le répète pas.

L'ID est un entier attribué une fois, dans l'ordre de création, sans trou ni
réutilisation. `top_prio` est une case à cocher qui signale le ticket à
regarder en premier, sans renuméroter personne. Renumérotation unique le
2026-12-10.

- **Aucun ticket n'entre en `Next up` sans satisfaire la Definition of Ready.**
  Le product-owner vérifie cinq lignes : valeur en une phrase, story en une
  phrase, critère observable en une phrase, `## À vérifier` de trois à sept
  cases, dépendances et hors-périmètre nommés. Il complète ce qui manque et ne
  réécrit pas un ticket déjà clair. La passe reste obligatoire ; elle est
  proportionnée. L'implémenteur ne passe `En cours` qu'ensuite.
- **Un ticket tient en une session d'agent et livre un incrément démontrable.**
  Au-delà de trois stories ou d'une journée estimée, il est découpé avant
  `Next up`. Les lots d'audit ou de refacto nomment leur exception.
- **Chaque ticket porte sa vérification.** À `Next up`, la section `## À vérifier`
  liste les gestes et les constats qui valident le ticket. À `À vérifier`,
  l'utilisateur la suit dans l'app ; le product-owner coche les cases au constat
  et n'ouvre `À review` que lorsqu'elles sont toutes cochées. Une case qui ne
  tient pas renvoie le ticket en `En cours`.
- **La revue ne se déclenche que sur demande explicite de l'utilisateur.** Un
  ticket en `À review` attend ; aucun reviewer n'est lancé automatiquement,
  même si la vérification est complète. Avant de lancer la revue, le
  product-owner vérifie que toutes les cases de `## À vérifier` sont cochées ;
  si une case reste vide, il signale le warning, nomme la case et ne lance pas
  le reviewer. Quand la revue est demandée, le ticket porte un packet de cinq
  lignes — fichiers touchés, risques, tests exécutés, vérifications manuelles,
  questions ouvertes. Le packet cadre le diff ; il ne le remplace pas.
- **Chaque étape franchie déclenche l'invocation du product-owner pour mettre à
  jour le kanban** (le `status` du fichier de ticket), dans la même foulée que
  le constat. Le tableau ne doit jamais rester en retard sur l'état réel.
- `En pause` n'est pas une porte du parcours : c'est une parenthèse quand une
  implémentation commencée doit attendre. La branche et la synthèse restent en
  l'état ; reprendre le ticket le ramène à `En cours`. Un ticket en pause ne
  compte pas comme le ticket `En cours`, ce qui permet d'en avancer un autre
  sans perdre le fil.
- L'implémenteur déplace lui-même `En cours`, `En pause` et `À vérifier`, dans
  la même foulée que le constat : le ticket passe `En cours` **avant la première
  ligne de code**, pas après coup. Le product-owner écrit les autres transitions
  et tient le tableau ; il ne passe à `Livrée` qu'après vérification manuelle de
  la liste `## À vérifier` et commit de l'état du pilotage.
- **La livraison enregistre l'état du pilotage.** Une fois la fusion faite et le
  ticket passé `Livrée`, un commit dédié sur `main` enregistre `docs/`
  (ticket, archive, tableau). Ce commit ne contient aucun
  fichier de code ; la demande de livraison vaut autorisation pour lui.
- **Tous les cinq tickets livrés, une rétrospective lean.** Une note dans
  `docs/comptes-rendus/` (une note par rétro, `AAAA-MM-JJ — <thème>.md`), dix
  lignes au plus : ce qui a coûté, ce qui a produit de la valeur, une seule
  expérience. Les propositions sont soumises à l'utilisateur ; lui seul les
  valide et modifie la documentation.
- Ne jamais renommer les clés du frontmatter (`status`, `top_prio`,
  `depends_on`, `epic`, `branch`, `branch_url`) ni inventer une valeur de
  statut : les
  statuts sont les colonnes définies dans `groupOrder` de `docs/tickets.base`.
  La colonne vide (statut absent ou mal orthographié) doit le rester.
- Un ticket refusé ne se supprime pas : il passe `Refusée` puis rejoint
  `docs/tickets/Archives/` dans la même foulée. Un ticket livré ne se rouvre
  pas sans story nouvelle ; son fichier rejoint `docs/tickets/Archives/` et
  quitte le kanban.
- Les epics vivent dans `docs/epics/`, tenus par `docs/epics.base` (colonnes
  `Backlog`, `Next up`, `En cours`, `Livrée` seulement). Un ticket désigne son
  epic par la propriété `epic`, jamais l'inverse ; un ticket sans epic est
  admissible.

## Mémoire de session (plugin dcp)

Le plugin dcp compresse la conversation. La synthèse n'est pas jetable : son
distillat se dépose dans le fichier du ticket concerné, section
`## Synthèse de session`, pour qu'un agent — ou soi-même — reprenne le dossier
après un `clear` sans relire le fil.

- **Compresser, puis déposer, dans la même foulée.** Jamais l'un sans l'autre :
  une compression qui n'a rien laissé dans le fichier est une perte sèche.
- **On réécrit, on n'empile pas.** Dix lignes au plus, datées, dans l'ordre
  `État` / `Tranché` / `Ouvert` / `Ensuite`. L'historique est dans git ; le
  fichier dit l'état présent.
- **Une compression, plusieurs tickets.** On dépose dans chaque fichier ce qui
  le concerne ; une décision transverse se range dans le ticket concerné, ou
  dans `docs/workflow.md` si elle engage le parcours ; le `README.md` ne bouge
  que sur demande explicite.
- **Les changements techniques du dev se documentent dans le ticket.** Outillage,
  packaging, correction transverse ou verrou d'instance ajoutés pendant qu'un
  ticket est en cours se notent dans sa synthèse, sous une ligne « pendant le
  dev du ticket <ID> (hors story) », pour que l'écart avec la story reste lisible.
- **Le frontmatter n'est jamais concerné.** Il reste le contrat du tableau ; la
  section vit en fin de fichier, après les stories.
- **Pas de section vide.** Un ticket qui n'a pas vécu n'en porte pas
  l'en-tête.

Le test de la synthèse : elle doit suffire à écrire la prochaine story sans
rouvrir la conversation. Une phrase qui donne le *pourquoi* d'un refus ou d'une
ambiguïté vaut de l'or ; une phrase qui raconte les allers-retours s'efface.

## Scope (deliberately excluded)

No dark theme, no accounts, no cloud sync, no sharing, no image editing, no manual file rename/move (only the derived filename from metadata), no albums/collections (tags suffice). Minimalist "paper" aesthetic. When in doubt, don't add the feature.

# Règles
- Commande de lancement : npm run dev. Tests : npm test.
- À la fin de chaque phase, fermer toute instance de l'application encore
  ouverte, puis lancer `npm run dev` pour vérifier l'application.
- Version packagée macOS : npm run package:mac, puis npm run open:mac (ou le
  `.app` dans `release/Galerie-darwin-arm64/`). Une seule instance peut tourner :
  relancer ramène la fenêtre existante au premier plan.
- Ne jamais déplacer ni supprimer un fichier du dossier source. Le renommage
  n'est permis que pour refléter artiste, titre et année (ticket 6), dans le même
  dossier et sans écrasement ; les métadonnées s'écrivent via exiftool.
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

### Commits

[Conventional Commits](https://www.conventionalcommits.org/), written in French:

```
<type>(<scope>): <subject>
```

- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `build`. Do not invent new ones.
- `scope` is optional and names the affected module (`scanner`, `metadata`, `index`, `thumbnails`, `protocol`, `ui`). Omit it for repo-wide changes.
- `subject`: imperative present, lowercase, no trailing period, 72 characters max. Describe the effect, not the files touched.
- Body (optional): wrap at 72 columns and explain *why*, including non-obvious trade-offs; the diff already says *what*.
- One logical change per commit. Never mix a refactor with a behavior change.
- No `WIP`, `fixup!` or red commits on `main`: `npm test` must pass before committing.
- No tool or AI attribution (no "Generated with …", no assistant `Co-authored-by`).
- Stage files explicitly and review `git diff --staged` before committing. Never `git add -A` as a reflex.
- Never overwrite unrelated user changes.
- À chaque ticket qui passe `Livrée`, un commit dédié enregistre `docs/`
  sur `main` (`docs: enregistrer la livraison du ticket <ID>`). La demande de
  livraison vaut autorisation pour ce commit ; il ne contient aucun fichier de
  code.
- Never commit without explicit authorization.
- Never push without explicit authorization.

### Branches

- `main` is the trunk and stays green.
- Work on a short-lived branch off `main`, named `<type>/<slug>` (`feat/metadata-writer`, `fix/scanner-casing`).
- Dès qu'une feature passe à `En cours`, créer immédiatement sa branche, y
  inscrire son nom dans `branch` (et son URL GitHub dans `branch_url` une fois
  poussée), puis s'y placer avant la première modification : ne jamais
  travailler sur `main`.
- Trivial changes (typo, comment) may go straight to `main`.
- Rebase your branch on `main`; do not merge `main` into it.
- Integrate with a fast-forward when the branch is a single clean commit, otherwise squash. No merge commits.
- Delete the branch once integrated.
- Never rewrite history on `main` or force-push it. `--force-with-lease` is only for your own unshared branch.

### Never commit

- Generated output: `node_modules/`, `out/`, `dist/`, logs, `.DS_Store`.
- `oeuvres/` and any metadata written to its images: the collection is local-only. Test metadata writes on a copy in a temp directory; a modified image in the real folder means a test wrote to the real collection — investigate, do not commit.
- Secrets or absolute local paths.

## 9. Definition of Done

A task is complete only when:

- All acceptance criteria are satisfied.
- Tests have been written and executed.
- Existing tests still pass.
- Linter and type checks pass, when applicable.
- No obvious architectural or code quality issues remain.
- The implementation is consistent with the project specification.
