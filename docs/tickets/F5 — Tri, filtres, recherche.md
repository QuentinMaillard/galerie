---
status: À affiner
type: feature
order: 6
depends_on:
  - "[[F2 — Panneau d'informations en lecture]]"
  - "[[F3 — Favori]]"
  - "[[F6 — Index et date d'ajout]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §7, §11.3
---

# F5 — Tri, filtres, recherche

## S1 — Réduire la collection à une série

**En tant qu'amateur, quand la collection grandit, je veux la réduire à un
ensemble qui m'intéresse, afin de contempler une série plutôt qu'un
catalogue.**

**Particularités.**
- Tri : date d'ajout (défaut, plus récent d'abord), artiste A→Z, genre, titre,
  aléatoire.
- Filtres combinables : tags (plusieurs), artiste, genre, favoris uniquement.
  OU à l'intérieur d'une catégorie, ET entre catégories.
- Recherche libre sur titre, artiste, genre et tags ; insensible à la
  casse et aux accents (un « ete » doit trouver « Été »).
- Les filtres et le tri valent partout : grille, navigation en plein écran,
  timeline, diaporama.
- Menu des artistes, genres et tags avec le nombre d'œuvres de chacun.
- État actif visible discrètement : des puces de filtre en haut, refermables.
  Pas de barre d'outils lourde, pas de tiroir complexe.
- Les filtres ne sont pas persistés entre deux lancements : on rouvre sur la
  collection entière, triée par date.
- La grille se met à jour sans rechargement visible, sans saut de défilement
  inutile.

**Critère observable.** Je filtre par un tag et je trie par artiste : la grille
change instantanément, et la flèche droite en plein écran suit le filtre.
(Spec §11.3)

**Dépend de.** F2 (données lisibles), F3 pour le filtre favoris, F6 pour le tri
par date d'ajout (tri par défaut).
