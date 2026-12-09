---
status: Backlog
order: 4
depends_on:
  - "[[EPIC 0 — La galerie contemplative]]"
---

# EPIC 4 — Vues et modules

**Valeur.** Organiser sa lecture comme on range des carnets : des onglets pour
les manières de regarder, des vues nommées pour les filtres qu'on aime, sans
répéter le même réglage chaque matin.

**Description.**

- Des onglets par défaut — galerie, timeline, moodboard — désactivables comme
  des modules dans les réglages. L'onglet galerie est inamovible.
- Dans chaque onglet, des vues sauvegardées : un nom, un tri, des filtres, une
  périodicité. On les appelle d'un petit menu, on en crée une depuis la barre de
  tri/filtre.
- Une vue « neutre » par onglet, sandbox qui se remet à zéro à la fermeture :
  aucun réglage ne s'y attache.
- Un moodboard est une vue particulière : un canevas sur lequel les œuvres sont
  disposées selon des paramètres, pas un album.

Ce que l'epic exclut : les albums et collections (le hors-périmètre reste le
hors-périmètre), un éditeur de moodboard riche, un format de vue propriétaire
fermé, et les modules qui n'ont pas encore de ticket (le « réseau » reste à
définir).

Ce qui reste à trancher avant `Next up` :
- La liste close des onglets par défaut et le sens du « réseau ».
- Le format de persistance des vues : JSON lisible, compatible avec l'esprit
  Obsidian, ou fichier propre à l'app.
- Une vue appartient-elle à un coffre, à un onglet, ou aux deux ?
- Le moodboard est-il une vue sauvegardée comme les autres, ou un objet à part ?

L'epic est abouti quand on peut changer d'onglet, sauver une vue, la retrouver
après relance, et revenir à la vue neutre sans laisser de trace.

**Dépend de.** [[EPIC 0 — La galerie contemplative]] (tri, filtres, recherche,
grille, panneau).

## Tickets

![[tickets.base#Tickets de l'EPIC]]
