---
status: Backlog
top_prio: false
depends_on:
  - "[[8-Feature • Tri, filtres, recherche]]"
  - "[[13-Feature • Réglages]]"
  - "[[26-Feature • Les dossiers sont des lieux]]"
epic: "[[EPIC 4 — Vues et modules]]"
branch:
branch_url:
---

# 28-Feature • Onglets et vues

**Valeur.** Retrouver d'un geste la manière de regarder qui me convient : un
onglet pour la galerie, un pour le temps, un pour le canevas, et des vues
nommées pour ne pas refaire mes réglages chaque matin.

## S1 — Des onglets par défaut, désactivables comme des modules

**En tant qu'**amateur, **je veux** passer d'un onglet à l'autre — galerie,
timeline, moodboard — et désactiver ceux dont je ne me sers pas, **afin que**
l'app me montre la manière de regarder que j'ai choisie, pas toutes à la fois.

**Particularités.**
- Trois onglets par défaut : Galerie, Timeline, Moodboard. L'onglet Galerie est
  inamovible ; les deux autres sont des modules désactivables depuis les
  réglages (13).
- Le « réseau » évoqué dans la note initiale n'est pas défini : il reste hors
  périmètre tant qu'une story ne dit pas ce qu'il montre.
- Chaque onglet garde pendant la session son tri, ses filtres et sa position de
  défilement ; après relance, il revient à sa vue neutre (S3).
- Aucun onglet ne duplique le panneau d'informations : le panneau reste un
  volet de l'œuvre, pas un onglet.
- Changer d'onglet ne recharge pas la collection et ne perd pas la sélection en
  cours.

**Critère observable.** J'ouvre l'app : trois onglets sont proposés. Je désactive
Moodboard dans les réglages : il disparaît de la barre. Je passe de Galerie à
Timeline : mon tri et ma position sont conservés pendant la session.

## S2 — Sauvegarder une vue nommée

**En tant qu'**amateur, **je veux** sauvegarder un tri et des filtres sous un nom,
**afin de** retrouver en un clic la vue « paysages du XIXe » ou « favoris non
vus ».

**Particularités.**
- Une vue appartient à un onglet et à un coffre ; elle porte un nom, un tri, des
  filtres et, pour la timeline, une périodicité.
- Le menu des vues liste les vues sauvegardées de l'onglet courant ; « Vue
  neutre » figure en tête.
- La création part de la barre de tri/filtre : un bouton discret demande un nom,
  puis enregistre. Un nom vide ou déjà pris est refusé, sans dialogue d'erreur
  lourd.
- Renommer et supprimer une vue sont possibles depuis le même menu, avec
  confirmation pour la suppression.
- Le format de persistance est un fichier JSON lisible, dans l'esprit
  d'Obsidian ; la réutilisation exacte du format open source d'Obsidian reste à
  vérifier techniquement, pas à trancher ici.
- Hors périmètre : les vues partagées entre coffres, les vues publiques, les
  filtres composés par expression, et les albums.

**Critère observable.** Je sauvegarde « Portraits » avec le filtre type =
portrait : la vue apparaît dans le menu. Je relance l'app : elle est toujours
là. Je la renomme, puis la supprime après confirmation : elle disparaît.

## S3 — Revenir à la vue neutre

**En tant qu'**amateur, **je veux** une vue sans mémoire, **afin de** regarder la
collection sans retrouver les réglages de la dernière fois.

**Particularités.**
- Chaque onglet a une vue neutre, sandbox : tri par défaut, filtres vides,
  périodicité par défaut.
- Les paramètres de la vue neutre ne persistent pas : ils se réinitialisent à la
  fermeture de l'app.
- On y revient par le menu des vues ou par un geste discret ; aucun raccourci
  global nouveau n'est introduit pour cela.
- Une vue sauvegardée ne se modifie pas quand on ajuste la vue neutre.

**Critère observable.** Je modifie le tri dans la vue neutre, je ferme et
rouvre : le tri par défaut est revenu. Mes vues sauvegardées, elles, n'ont pas
bougé.

## S4 — Le moodboard comme vue, pas comme album

**En tant qu'**amateur, **je veux** disposer des œuvres sur un canevas selon des
paramètres, **afin de** composer une planche de travail sans créer un album.

**Particularités.**
- Un moodboard est une vue sauvegardée de l'onglet Moodboard : un canevas sur
  lequel les œuvres sont disposées selon des paramètres (regroupement, ordre,
  espacement).
- Les œuvres restent les fichiers du coffre ; le moodboard ne les copie pas, ne
  les déplace pas et n'écrit aucune métadonnée.
- La disposition est automatique dans un premier temps ; le déplacement libre
  d'une œuvre sur le canevas n'est pas acquis et doit être tranché.
- Un moodboard vide est un canevas vide, pas une erreur.
- Hors périmètre : un éditeur graphique riche, du texte libre, des formes, et
  l'export d'une planche.

**Critère observable.** Je crée un moodboard « Hiver » : les œuvres filtrées
apparaissent disposées selon les paramètres. Je ferme l'app : le moodboard est
toujours là. Aucun fichier image n'a été copié, déplacé ou modifié.

## Questions ouvertes à trancher

1. La liste close des onglets par défaut : « réseau » est-il un onglet, un
   module, ou rien ?
2. Le format exact des vues : JSON propre à l'app, ou format Obsidian compatible ?
3. Une vue appartient-elle au coffre, à l'onglet, ou aux deux ? Le ticket penche
   pour le couple coffre + onglet.
4. Le moodboard autorise-t-il le déplacement libre, ou seulement une disposition
   automatique ?
5. Les onglets sont-ils communs à tous les coffres, ou chaque coffre a-t-il sa
   barre ?

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up, quand les
arbitrages ci-dessus sont rendus. -->

- [ ] Trois onglets par défaut ; Galerie est inamovible, Timeline et Moodboard se désactivent dans les réglages.
- [ ] Le tri et la position d'un onglet sont conservés pendant la session, puis remis à zéro après relance.
- [ ] Je sauvegarde une vue nommée, je relance : elle est là ; je la renomme et la supprime après confirmation.
- [ ] La vue neutre se réinitialise à la fermeture et ne modifie pas les vues sauvegardées.
- [ ] Un moodboard se crée, se retrouve après relance, et ne copie, ne déplace ni ne modifie aucun fichier image.
