---
status: Livrée
type: feature
order: 0
depends_on: []
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: "§11.1"
---

# F0 — Coquille de lecture

La coquille précède ce document. Elle est consignée ici pour que le tableau dise
la vérité : ce qui est déjà là, et ce qui reste à construire.

## S1 — Ouvrir sa collection

**En tant qu'amateur, quand je désigne mon dossier d'œuvres, je veux voir mes
images apparaître en grille, afin de mesurer d'un regard ce que je possède.**

**Particularités.**
- Choix du dossier source, mémorisé d'un lancement à l'autre.
- Scan récursif des formats `.jpg`, `.jpeg`, `.png`, `.webp`, `.tiff`.
- Miniatures générées en arrière-plan et cachées hors du dossier source : la
  collection n'est jamais polluée.
- Grille masonry, remplissage progressif, aucun cadre autour des vignettes.

**Critère observable.** Je pointe l'app vers mon dossier : la grille se remplit
en quelques secondes, et rien n'a été écrit dans le dossier. (Spec §11.1)

**Dépend de.** Rien.

## Dette assumée

- Le rideau « Chargement… » plein cadre subsiste ; il doit céder la place au
  seul remplissage progressif (voir Décisions transverses).
