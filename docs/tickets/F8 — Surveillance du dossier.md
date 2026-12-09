---
status: À merge
type: feature
order: 8
branch: feat/features-pretes
depends_on:
  - "[[F6 — Index et date d'ajout]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §3, §5, §11.5
---

# F8 — Surveillance du dossier

**Valeur.** Déposer une image et la voir entrer dans la galerie comme on accroche
un tableau : sans relancer, sans cérémonie.

## S1 — Voir arriver une image sans relancer

**En tant qu'amateur, quand je dépose une image dans mon dossier, je veux la
voir apparaître sans relancer l'application.**

**Particularités.**
- La surveillance est récursive et active tant que l'app tourne. Les rafales
  d'événements d'un même fichier sont traitées une fois, après un court délai.
  Une écriture de l'app ne provoque ni rechargement visible ni doublon.
- Ajout : l'œuvre apparaît dans la grille et la timeline sans relancer, à sa
  date d'ajout selon §5 — une image créée à l'instant arrive donc en tête. Ses
  métadonnées se lisent en arrière-plan comme au préchauffage, et la vignette
  se génère à la demande. Aucune notification, aucune animation, aucun
  changement de sélection. Si un filtre actif la retient, elle n'apparaît pas :
  c'est la règle de F5, pas une exception.
- Modification externe : la taille ou le `mtime` ont changé ; la métadonnée en
  cache est invalidée et relue. La légende, le panneau, le favori et la
  vignette suivent, sans confirmation. La date d'ajout ne bouge pas. Aucun
  renommage n'est déclenché par une modification externe : le nom dérivé ne
  suit que les écritures de l'app (F4.5). Un brouillon ouvert dans le panneau
  n'est pas écrasé par la relecture.
- Suppression externe : l'œuvre quitte la grille et la timeline sans message.
  Si elle était sélectionnée, elle quitte la sélection ; si elle était ouverte
  en plein écran, la visionneuse revient à la vue d'origine, sans erreur. Les
  autres œuvres ne bougent pas.
- Déplacement ou renommage externe dans le dossier : l'œuvre est reconnue à son
  empreinte (taille et `mtime`) et conserve sa date ; son identifiant change,
  l'œuvre reste la même. Si elle était sélectionnée, la sélection suit son
  nouvel identifiant ; si elle était ouverte en plein écran, la visionneuse la
  suit, sans revenir en arrière. Un fichier déplacé hors du dossier surveillé
  est traité comme une suppression.
- Rescan partiel : un sous-dossier illisible ne fait pas disparaître ses œuvres
  ni leurs dates ; les entrées absentes d'un scan incomplet sont conservées.
  Une suppression n'est confirmée que par un événement de suppression constaté
  ou par un scan complet du dossier racine où le fichier manque. Ce cas se
  règle ici, pas en F6.
- Fichier illisible ou dossier inaccessible : l'œuvre reste affichée avec ce
  que l'app sait d'elle ; pas de message, pas de blocage, et le cache de
  miniatures n'est jamais écrit dans le dossier source.
- L'app ne déplace, ne renomme et ne supprime jamais un fichier.

**Critère observable.** App ouverte, tous filtres éteints, je glisse une image
créée à l'instant : elle apparaît en tête de la timeline en quelques secondes,
sans relancer. Je
change son titre dans un autre outil : la légende et le panneau suivent, sans
confirmation. Je la supprime : elle disparaît sans message, et les autres
œuvres gardent leur place. (Spec §11.5)

**Dépend de.** [[F6 — Index et date d'ajout]] (index, date d'ajout et timeline),
livré.

## Synthèse de session

**2026-12-09** — État : revue signée sans réserve bloquante ; branche
`feat/features-pretes`, jusqu'à `1573754`, 349 tests et build verts.
Tranché : surveillance récursive par chokidar, rafales dédupliquées, écritures de
l'app ignorées ; ajout en tête de timeline, modification relue sans écraser un
brouillon, suppression silencieuse, déplacement reconnu à l'empreinte.
Tranché : une suppression n'est confirmée que sur événement constaté ou scan
complet ; un scan partiel conserve les entrées absentes et leurs dates.
Ouvert : rien de bloquant ; la revue n'a relevé aucune dette propre à ce ticket.
Ensuite : fusion dans `main`, puis critère constaté sur le tronc avant `Livrée`.
