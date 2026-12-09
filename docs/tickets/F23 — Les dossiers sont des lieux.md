---
status: À merge
type: feature
order: 23
depends_on: []
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §3, §6.2, §7, §8
branch: feat/dossiers-lieux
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
  répercute au rescan, sans métadonnée périmée. Si le dossier filtré a disparu,
  le filtre retombe sur tout le coffre.
- Une suggestion est une proposition ; elle ne s'écrit que si l'amateur choisit
  « Utiliser » — « Ignorer » la congédie sans trace.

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
  au-dessus de la grille, précédé du nom du coffre
  (`oeuvres / Impressionnisme / Monet`) ; cliquer le nom du coffre revient à
  tout le coffre, cliquer un segment remonte d'un niveau. C'est la seule
  apparition de la hiérarchie, et seulement à la demande.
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
le filtre affiche le nouveau nom, sans rien réécrire. Si le dossier filtré a
disparu, le filtre retombe sur tout le coffre.

**Dépend de.** Rien. S'entend avec F18 pour le mot « coffre » ; avant F18, lire
« dossier source ».

## S2 — Lire le chemin d'une œuvre

**En tant qu'**amateur, **quand** j'ouvre une œuvre, **je veux** savoir d'où elle
vient, **afin de** retrouver son contexte sans quitter la contemplation.

**Particularités.**

- Le panneau d'informations affiche le chemin relatif du dossier de l'œuvre, en petit et
  non éditable, sous la date d'ajout.
- Cliquer ce chemin révèle l'œuvre dans le Finder (« dans l'Explorateur » sous
  Windows) ; aucune sélection, aucune écriture.
- Si le dossier a disparu, le chemin reste affiché et l'action est inerte.
- Rien dans la grille : le chemin n'apparaît ni au survol ni dans la légende.

**Critère observable.** J'ouvre une œuvre de `Impressionnisme/Monet`, presse
`⌘⇧E` : je lis le chemin ; je clique : le Finder s'ouvre sur l'œuvre.

**Dépend de.** Rien (panneau d'informations livré avec F2 et F4).

## S3 — Suggérer depuis le nom du dossier

**En tant qu'**amateur devant une œuvre peu renseignée, **quand** le lieu qui la
contient porte un nom parlant, **je veux** que l'app me le propose, **afin
de** compléter le fichier d'un geste — sans qu'elle décide à ma place.

**Particularités.**

- La proposition vit dans le panneau d'informations, dans le champ concerné, discrète et
  sans fenêtre. Elle n'apparaît qu'au moment où le champ reçoit le focus et
  disparaît quand il le perd, après « Utiliser » ou après « Ignorer » : au repos,
  le panneau reste silencieux.
- Un seul lieu de suggestion, jamais une remontée d'arborescence : par défaut le
  dossier parent immédiat du fichier ; si un filtre de dossier est actif dans la
  vue d'où l'œuvre a été ouverte, ce dossier filtré lui-même.
- La valeur proposée est le dernier segment de ce lieu — son nom —, jamais le
  chemin complet.
- Artiste, Type, Mouvement, Tag : ce nom est proposé si le champ est vide
  (pour le tag, si ce tag n'est pas déjà présent, comparaison normalisée).
  C'est une étiquette libre : le chemin n'est jamais recopié.
- Année : le millésime présent dans ce même nom (1000–2099) est proposé si le
  champ est vide ; si le nom n'en porte pas, rien n'est proposé. L'année n'est
  jamais cherchée dans un ancêtre.
- Aucune inférence : l'app ne compare plus le nom du dossier à une base de
  mouvements, ne saute plus un dossier qui n'est qu'une année (`1888`) et ne
  remonte plus la hiérarchie. À la racine du coffre, aucune suggestion : le
  coffre lui-même n'est pas un dossier parent nommé.
- Un champ déjà renseigné n'est jamais proposé en remplacement ; pour les tags,
  une valeur déjà présente n'est jamais reproposée.
- « Utiliser » écrit la valeur comme une édition manuelle (mêmes champs, mêmes
  règles de conservation, renommage dérivé) ; « Ignorer » ne laisse aucune trace
  dans le fichier et fait disparaître la proposition pour la session, mémorisée
  par coffre + œuvre + champ + valeur. Elle peut revenir au prochain lancement,
  sans qu'aucune valeur n'ait été écrite.
- Aucune suggestion en lot, aucune écriture au scan, aucune proposition dans la
  grille.
- Aucun réseau, aucune clé : la suggestion est déterministe et locale. Les
  propositions assistées par IA restent dans F19, distinctes.
- Un nom de dossier peut être trompeur (`Divers`, `2024`, `Scans`) : c'est
  admis, puisqu'il ne s'agit que d'une proposition, et qu'elle reste dans le
  panneau sans rompre le silence de la galerie.

**Critère observable.** Une œuvre sans artiste dans `Monet` : cliquer dans le
champ propose « Monet » ; j'utilise, le champ et le nom de fichier se mettent à
jour. Une autre dans `Divers` : j'ignore la proposition, le fichier reste
intact. Une œuvre déjà signée ne reçoit aucune proposition d'artiste. Dans
`Impressionnisme/Monet/1888`, tous les champs vides proposent « 1888 » — y
compris l'artiste et le type, sans remonter à « Monet » ni à
« Impressionnisme » ; l'année propose « 1888 » ; le tag propose « 1888 » s'il
est absent. Depuis la vue filtrée sur `Impressionnisme/Monet`, la même œuvre
propose « Monet » dans tous les champs, et l'année ne propose rien. Une œuvre à
la racine du coffre ne reçoit aucune suggestion.

**Dépend de.** Rien. Distinct de F19, qui garde les propositions assistées (IA,
clé API).

## S4 — Étendre la sélection au dossier filtré

**En tant qu'**amateur qui vient de filtrer un dossier, **quand** je veux
appliquer un tag ou un champ à toutes ses œuvres, **je veux** sélectionner d'un
geste les œuvres visibles, **afin de** éviter de les cocher une à une.

**Particularités.**

- Une fois une œuvre sélectionnée, la barre de masse propose « Tout
  sélectionner » tant que la sélection ne couvre pas toutes les œuvres visibles.
- `⌘A` (`Ctrl+A` hors macOS) fait de même depuis la grille, hors champ de saisie.
- La sélection porte sur les œuvres visibles : recherche, tri et filtres en
  cours, donc le dossier filtré et ses descendants. Changer un filtre remet la
  sélection à zéro, comme aujourd'hui : on filtre d'abord, on sélectionne
  ensuite.
- Les actions de masse s'appliquent ensuite à cette sélection ; une œuvre qui
  échoue reste sélectionnée pour la reprise.
- Aucun traitement en lot ne part au scan, et rien n'est écrit sans l'action
  explicite de l'amateur.

**Critère observable.** Je filtre `Impressionnisme/Monet`, je sélectionne une
œuvre, je clique « Tout sélectionner » : le compteur affiche toutes les œuvres
visibles du dossier ; j'ajoute un tag, et chacune le reçoit, descendants
compris.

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

- [x] Le filtre « Dossier » apparaît si un sous-dossier contient des images ; il montre l'arbre indenté avec le nombre d'œuvres descendants.
- [x] Filtrer `Impressionnisme/Monet` restreint la grille, la timeline et le diaporama aux œuvres du dossier et de ses descendants ; « Tout le coffre » les rouvre.
- [x] Le fil d'Ariane commence par le nom du coffre ; le cliquer rouvre tout le coffre ; un segment remonte d'un niveau. Changer de coffre remet le filtre à zéro.
- [x] Le panneau d'informations affiche le chemin relatif sous la date d'ajout ; cliquer révèle l'œuvre dans le Finder, et reste inerte si le dossier a disparu.
- [x] Cliquer dans Artiste, Type, Mouvement, Année ou Tags fait apparaître la proposition dans le champ ; elle disparaît au blur, après « Utiliser » ou « Ignorer ».
- [x] Un champ déjà rempli ne reçoit aucune proposition ; à la racine du coffre, aucune suggestion n'apparaît.
- [x] Filtrer `Impressionnisme/Monet`, sélectionner une œuvre, cliquer « Tout sélectionner » (ou `⌘A`), puis appliquer un tag : toutes les œuvres visibles du dossier et de ses descendants le reçoivent.
- [ ] Aucune écriture ne part au scan, et les dossiers cachés sont absents, y compris lors d'un ajout à chaud.

## Synthèse de session

**État.** 2026-12-09, branche `feat/dossiers-lieux` : S1, S2, S3 et S4 implémentées. `52` fichiers / `390` tests, build et typecheck renderer OK. Revue appliquée : watcher filtré sur les dossiers cachés, callbacks de visionneuse gardés par le coffre, caches vidés avant bascule, `relativePath` recalculé au renommage. Vérifié par CDP sur un coffre temporaire : arbre des dossiers avec comptes et indentation, filtre `Impressionnisme/Monet`, fil d'Ariane, chemin `Impressionnisme/Monet`, suggestion de type utilisée, suggestion ignorée, et `⌘A` sur deux œuvres filtrées avec tag appliqué aux deux fichiers. Le coffre temporaire a été retiré et les coffres restaurés.

**Pendant le dev de F23 (hors story).** Champ texte « Collection » ajouté dans le panneau, écrit dans `XMP-dc:Relation` et supprimé quand il est vide ; aucun regroupement ni album.

**Tranché.** Le filtre dossier est unique et inclut les descendants ; `Tout le coffre` le remet à zéro. Le fil d'Ariane commence par le nom du coffre, qui rouvre tout le coffre. Les suggestions vivent dans le champ concerné et n'apparaissent qu'au focus, avec un lieu unique : le dossier filtré s'il est actif dans la vue d'où l'œuvre est ouverte, sinon le parent immédiat ; la valeur est le dernier segment de ce lieu, jamais le chemin, et sert identiquement Artiste, Type, Mouvement et Tag. L'année se lit dans ce même nom (1000–2099) et nulle part ailleurs : aucune remontée d'arborescence, aucune base de mouvements, aucun dossier-année sauté. La sélection de masse suit exactement les œuvres visibles : filtrer un dossier puis `⌘A` sélectionne le dossier et ses descendants. L'ignorance est une clé de session `coffre + œuvre + champ + valeur`. Le chemin vient de `relativePath`, jamais du chemin absolu. Les dossiers cachés sont ignorés au scan et à chaud. Un déplacement ou renommage ne mute plus l'ancienne entrée d'index : l'ancienne identité reste lisible pour que le renderer retire l'œuvre déplacée, et un filtre dossier disparu revient à tout le coffre.

**Ouvert.** La révélation dans le Finder n'a pas été cliquée à la main ; l'utilisation d'une suggestion d'artiste et le renommage dérivé restent à constater sur une copie. `tsconfig.node.json` conserve ses erreurs préexistantes (`comment` absent de littéraux de test, DOM absent).

**Ensuite.** Revue signée le 2026-12-09 ; fusion sur `main`, puis commit de livraison `.obsidian/` + `docs/`. Le constat manuel du dossier caché à chaud reste à faire après livraison.
