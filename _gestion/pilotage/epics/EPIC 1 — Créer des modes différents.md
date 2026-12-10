---
status: Backlog
order: 1
depends_on:
  - "[[EPIC 0 — La galerie contemplative]]"
---

# EPIC 1 — Créer des modes différents

**Valeur.** Choisir le regard qu'on porte sur ses images — la galerie d'art, ses
propres œuvres, ses souvenirs — au lieu de subir un seul écran pour tout.

**Description.**

- Un mode « Galerie », celui que l'app propose aujourd'hui.
- Un mode « Galerie perso », pour contempler ses propres œuvres.
- Un mode « Journal », pour naviguer dans ses souvenirs.

Ces modes reposent sur les coffres livrés par 20 : un coffre est un dossier, ce
dossier porte un type. Le type reste à préciser, ainsi que la manière de passer
de l'un à l'autre sans cérémonie.

Ce qui reste à trancher avant `Next up` :
- Les trois modes suffisent-ils, ou faut-il un mode « Référence » distinct de
  « Galerie perso » ?
- Le mode change-t-il les champs proposés, les vues par défaut, les gestes, ou
  seulement le vocabulaire de l'interface ?
- Un coffre peut-il changer de mode sans perdre ses métadonnées ?
- Le mode est-il une propriété du coffre (durable) ou de la session (temporaire) ?

Ce que l'epic exclut : les onglets et vues sauvegardées (EPIC 4), qui
s'appliqueront aux modes mais ne les définissent pas ; la galerie 3D (EPIC 3).

L'epic est abouti quand on ouvre l'app et qu'on choisit son mode comme on ouvre
un carnet : sans réglage, sans redémarrage.

**Dépend de.** [[EPIC 0 — La galerie contemplative]] (coffres, grille,
visionneuse, panneau).

## Tickets

![[tickets.base#Tickets de l'EPIC]]
