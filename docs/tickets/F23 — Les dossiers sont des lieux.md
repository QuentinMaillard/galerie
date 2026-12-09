---
status: Prête
type: feature
order: 23
depends_on: []
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §3, §6.2, §7
branch:
branch_url:
---

# F23 — Les dossiers sont des lieux

**Valeur.** Retrouver une section de sa collection sans la réorganiser, et
laisser une arborescence déjà en place aider à décrire les œuvres — sans jamais
écrire à ma place.

**Vocabulaire.**

- Un dossier est un **lieu**, pas une étiquette : il dit *où* vit une œuvre, pas
  *ce qu'elle est*. Les tags restent le seul outil transversal.
- La hiérarchie est lue, jamais recopiée : renommer un dossier sur le disque se
  répercute au rescan, sans métadonnée périmée.
- Une suggestion est une proposition ; elle ne s'écrit que si l'amateur
  l'accepte.

> Décision de périmètre. Les dossiers ne deviennent ni des albums, ni des
> collections : pas d'ordre manuel, pas de couverture, pas de renommage depuis
> l'app. On ajoute un axe de lecture (« où ») et une aide à la saisie, rien de
> plus.

## S1 — Filtrer par dossier

**En tant qu'**amateur dont les images sont déjà rangées, **quand** je cherche
une section, **je veux** la filtrer d'un geste, **afin de** ne pas parcourir
toute la collection.

**Particularités.**

- Le menu de filtres existant (artistes, types, mouvements, tags) gagne une
  entrée « Dossier », visible seulement si le coffre contient au moins un
  sous-dossier portant des images.
- L'arbre est rendu par simple indentation, sans glyphes ni lignes : nom du
  dossier, puis nombre d'œuvres, descendants compris. Les dossiers sans image
  n'apparaissent pas.
- Une seule section à la fois ; « Tout le coffre » reste le défaut. Choisir un
  dossier filtre sur lui et ses descendants.
- Le filtre se combine avec les autres (ET) et s'applique à la grille, à la
  timeline et au diaporama.
- Quand un dossier est actif, son chemin se lit en fil d'Ariane discret
  au-dessus de la grille (`Impressionnisme / Monet`) ; cliquer un segment remonte
  d'un niveau. C'est la seule apparition de la hiérarchie, et seulement à la
  demande.
- Au changement de coffre, le filtre dossier repart à zéro comme les autres
  filtres.
- Les dossiers cachés (nom commençant par un point) ne sont ni scannés ni
  listés.
- Aucune écriture, aucun déplacement : le filtre ne fait que lire le chemin
  relatif déjà connu de l'index.

**Critère observable.** J'ouvre un coffre qui contient `Impressionnisme/Monet`
et des œuvres à la racine. Je filtre « Monet » : seules les œuvres du dossier et
de ses descendants restent, dans la grille, la timeline et le diaporama ; « Tout
le coffre » les rouvre toutes. Je renomme le dossier sur le disque : au rescan,
le filtre affiche le nouveau nom, sans rien réécrire.

**Dépend de.** Rien. S'entend avec F18 pour le mot « coffre » ; avant F18, lire
« dossier source ».

## S2 — Lire le chemin d'une œuvre

**En tant qu'**amateur, **quand** j'ouvre une œuvre, **je veux** savoir d'où elle
vient, **afin de** retrouver son contexte sans quitter la contemplation.

**Particularités.**

- Le panneau `I` affiche le chemin relatif du dossier de l'œuvre, en petit et
  non éditable, sous la date d'ajout.
- Cliquer ce chemin révèle l'œuvre dans le Finder (« dans l'Explorateur » sous
  Windows) ; aucune sélection, aucune écriture.
- Si le dossier a disparu, le chemin reste affiché et l'action est inerte.
- Rien dans la grille : le chemin n'apparaît ni au survol ni dans la légende.

**Critère observable.** J'ouvre une œuvre de `Impressionnisme/Monet`, presse
`I` : je lis le chemin ; je clique : le Finder s'ouvre sur l'œuvre.

**Dépend de.** Rien (panneau `I` livré avec F2 et F4).

## S3 — Suggérer depuis le nom du dossier

**En tant qu'**amateur devant une œuvre peu renseignée, **quand** le dossier qui
la contient porte un nom parlant, **je veux** que l'app me le propose, **afin
de** compléter le fichier d'un geste — sans qu'elle décide à ma place.

**Particularités.**

- La proposition vit dans le panneau `I`, à côté du champ vide concerné,
  discrète et sans fenêtre.
- Artiste : le nom du dossier parent immédiat est proposé si le champ artiste
  est vide. Une œuvre à la racine du coffre ne reçoit aucune proposition : le nom
  du coffre n'est pas un artiste.
- Mouvement : le nom de l'ancêtre le plus proche est proposé si le champ
  mouvement est vide et que ce nom correspond, sans casse, à la base des
  mouvements déjà connue de l'app.
- Type : aucune suggestion depuis le dossier (trop ambigu) ; le champ reste
  manuel.
- Un champ déjà renseigné n'est jamais proposé en remplacement.
- Accepter écrit la valeur comme une édition manuelle (mêmes champs, mêmes
  règles de conservation, renommage dérivé) ; ignorer ne laisse aucune trace
  dans le fichier et fait disparaître la proposition pour la session. Elle peut
  revenir au prochain lancement, sans qu'aucune valeur n'ait été écrite.
- Aucun traitement en lot, aucune écriture au scan, aucune proposition dans la
  grille.
- Aucun réseau, aucune clé : la suggestion est déterministe et locale. Les
  propositions assistées par IA restent dans F19, distinctes.
- Un nom de dossier peut être trompeur (`Divers`, `2024`, `Scans`) : c'est
  admis, puisqu'il ne s'agit que d'une proposition, et qu'elle reste dans le
  panneau sans rompre le silence de la galerie.

**Critère observable.** Une œuvre sans artiste dans `Monet` : le panneau propose
« Monet » ; j'accepte, le champ et le nom de fichier se mettent à jour. Une autre
dans `Divers` : j'ignore la proposition, le fichier reste intact. Une œuvre déjà
signée ne reçoit aucune proposition d'artiste.

**Dépend de.** Rien. Distinct de F19, qui garde les propositions assistées (IA,
clé API).

## Hors périmètre

- Auto-taguer ou écrire en masse depuis l'arborescence.
- Un arbre de fichiers permanent, un explorateur latéral, des glyphes de
  pliage.
- Le dossier comme album : ordre manuel, couverture, renommage ou déplacement
  depuis l'app.
- Un tri « par dossier » : la liste des tris reste close.
- Multi-sélection de dossiers, favoris de dossiers, vignettes de dossiers.
- Normaliser, fusionner ou renommer les dossiers : la structure appartient à
  l'utilisateur.
- Coffres imbriqués.

## À vérifier

- [ ] Le filtre « Dossier » apparaît si un sous-dossier contient des images ; il montre l'arbre indenté avec le nombre d'œuvres descendants.
- [ ] Filtrer `Impressionnisme/Monet` restreint la grille, la timeline et le diaporama aux œuvres du dossier et de ses descendants ; « Tout le coffre » les rouvre.
- [ ] Le fil d'Ariane permet de remonter ; changer de coffre remet le filtre à zéro.
- [ ] Le panneau `I` affiche le chemin relatif sous la date d'ajout ; cliquer révèle l'œuvre dans le Finder, et reste inerte si le dossier a disparu.
- [ ] Une œuvre sans artiste dans `Monet` propose « Monet » ; accepter écrit le champ et renomme le fichier, ignorer ne laisse aucune trace.
- [ ] Un champ déjà rempli ne reçoit aucune proposition ; le type n'est jamais proposé ; une œuvre à la racine ne reçoit pas le nom du coffre comme artiste.
- [ ] Aucune écriture ne part au scan, et les dossiers cachés sont absents.
