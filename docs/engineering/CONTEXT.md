# Engineering contract

Read this file before writing or reviewing code. It holds the working rules that
the root `AGENTS.md` router deliberately does not carry. The product workflow
(kanban, ticket states, session memory) lives in `docs/WORKFLOW.md`.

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
- At the end of each phase, close any running instance and run `npm run dev` to
  confirm the app opens.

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
- Commit small and often: as soon as an increment is demonstrable on the
  ticket branch, record it, even if imperfect or debatable. `npm test` must
  pass for what the commit claims, never leave red on `main`.
- No `WIP`, `fixup!` or red commits on `main`.
- No tool or AI attribution (no "Generated with …", no assistant `Co-authored-by`).
- Stage files explicitly and review `git diff --staged` before committing. Never `git add -A` as a reflex.
- Never overwrite unrelated user changes.
- When a ticket moves to `Livrée`, a dedicated commit records `docs/` on `main`
  (`docs: enregistrer la livraison du ticket <ID>`). The delivery request
  authorizes that commit; it contains no code file.
- Commit at every demonstrable increment on the ticket branch without asking;
  the user keeps the right to criticize it afterwards. Never commit to `main`
  without explicit authorization.
- Never push without explicit authorization.

### Branches

- `main` is the trunk and stays green.
- Work on a short-lived branch off `main`, named `<type>/<slug>` (`feat/metadata-writer`, `fix/scanner-casing`).
- As soon as a ticket enters `En cours`, create its branch, write its name in the
  ticket `branch` field (and its GitHub URL in `branch_url` once pushed), then
  switch to it before the first change: never work on `main`.
- Trivial changes (typo, comment) may go straight to `main`, still subject to explicit authorization.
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
