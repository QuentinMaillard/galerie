---
status: Prête
type: feature
order: 10
depends_on:
  - "[[F4 — Édition des champs]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §6.1
---

# F10 — Sélection multiple dans la grille

**Valeur.** Ranger plusieurs œuvres d'un même geste, sans répéter le même
formulaire ni perdre le fil de la collection.

## S1 — Ranger plusieurs œuvres d'un geste

**En tant qu'amateur qui range, je veux appliquer un tag ou un artiste à
plusieurs œuvres d'un coup, afin de ne pas répéter le même geste.**

**Particularités.**
- Sélection par `Cmd`/`Ctrl` + clic, conformément à la spec. Pas de sélection
  au lasso, pas de case à cocher permanente.
- Actions : ajouter ou retirer un tag, définir un artiste ou un genre. Rien
  d'autre — pas d'édition en masse, pas de suppression.
- Barre d'action discrète en bas, visible seulement quand une sélection existe.
- Sélection lisible par un voile léger et un filet intérieur d'un pixel. Pas de
  coche, pas de badge.
- Le geste doit rester excusable : une action de masse ne se déclenche pas par
  simple survol, et l'erreur d'écriture est signalée par lot, avec réessai.

**Critère observable.** Je sélectionne trois œuvres, j'ajoute un tag : les trois
fichiers le portent, les autres métadonnées sont intactes.

**Dépend de.** [[F4 — Édition des champs]] (écriture des métadonnées et
traitement de l'erreur), livré.
