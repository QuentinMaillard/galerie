---
status: À affiner
type: feature
order: 18
depends_on:
epic: "[[EPIC 1 - Créer des modes différents]]"
spec: §3, §9
---

# F18 — Coffres à la Obsidian

**Valeur.** Passer d'un dossier à l'autre comme on ouvre un carnet différent,
chaque dossier gardant son regard et son histoire.

## S1 — Choisir le coffre qu'on regarde

**En tant qu'**amateur qui a plusieurs collections, **quand** j'ouvre l'app,
**je veux** choisir le dossier que je contemple, **afin de** ne pas mélanger mes
images ni refaire le choix à chaque lancement.

**Particularités.**
- Un coffre = un dossier source + un nom + un mode. Le mode dit le regard, pas
  le contenu : « Galerie » pour l'instant.
- Le nom du coffre courant se lit discrètement dans la barre du haut ; un clic
  ouvre la liste simple des coffres connus. Choisir un coffre bascule toute la
  galerie sans redémarrage.
- Ajouter un coffre : choisir un dossier, lui donner un nom, choisir son mode.
  Retirer un coffre oublie seulement le lien ; l'app ne touche jamais aux
  fichiers.
- Chaque coffre garde son index et ses réglages ; les filtres, le tri et la
  recherche repartent à zéro au changement de coffre.
- Pas de comptes, pas de synchronisation, pas de coffre réseau imposé ; un
  dossier devenu inaccessible est signalé et le coffre précédent reste affiché.
- Hors périmètre : les modes « Galerie perso » et « Journal » (ils appartiennent
  à l'epic), le partage de coffres, les coffres imbriqués, la migration
  automatique d'un dossier existant.

**Critère observable.** J'ajoute deux dossiers comme coffres, je passe de l'un
à l'autre : la galerie change sans redémarrage ; je relance l'app : les deux
coffres sont là ; aucun fichier n'a été déplacé.

**Dépend de.** Rien. Mais l'epic [[EPIC 1 - Créer des modes différents]] doit
d'abord définir la liste et le comportement des modes : cette story ne peut pas
être `Prête` avant lui.
