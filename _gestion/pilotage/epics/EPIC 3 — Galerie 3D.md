---
status: Backlog
order: 3
depends_on:
  - "[[EPIC 0 — La galerie contemplative]]"
  - "[[EPIC 4 — Vues et modules]]"
---

# EPIC 3 — Galerie 3D

**Valeur.** Parcourir sa collection comme on traverse des salles : sentir les
œuvres autour de soi, regroupées par mouvement, époque, auteur ou style, sans
perdre la trace de ce qu'on a déjà vu.

**Description.**

- Un environnement 3D généré aléatoirement à chaque ouverture, pour que la
  déambulation ne devienne jamais un plan fixe.
- Des sections demandées au départ : par mouvement, par époque, par auteur, par
  style. Chaque section se nourrit des métadonnées existantes ; aucune
  métadonnée n'est inventée pour peupler une salle.
- Un rendu confié à la technique (Three.js ou équivalent), pas au produit : la
  valeur est la déambulation, pas la prouesse.
- La galerie 3D est un module d'EPIC 4 : on y entre comme dans un onglet, on en
  sort sans perdre sa place dans la grille.

Ce que l'epic exclut : un moteur de jeu, des avatars, des interactions
physiques, un éditeur de salle, et la génération d'images ou de textures par
IA. Le mode « Galerie » reste le regard par défaut ; la 3D est une visite, pas
un remplacement.

L'epic est abouti quand on peut entrer, marcher, reconnaître une œuvre et
revenir à la grille sans que l'app demande de régler quoi que ce soit.

**Dépend de.** [[EPIC 0 — La galerie contemplative]] (métadonnées, tri, filtres)
et [[EPIC 4 — Vues et modules]] (le module qui accueille la visite).

## Tickets

![[tickets.base#Tickets de l'EPIC]]
