---
status: À merge
type: feature
order: 15
depends_on:
  - "[[F4 — Édition des champs]]"
epic:
spec: §4, §8
branch: feat/features-pretes
---

# F15 — Deux champs de plus : vu en vrai, commentaire

**Valeur.** Tenir la galerie comme un carnet : savoir ce qu'on a vu de ses yeux
et garder, sous l'œuvre, la phrase qu'elle a laissée.

**Stockage (décidé le 2026-12-09).** `specs.md` §4 accueille les deux champs ;
le préalable est levé. « Vu en vrai » n'a pas de booléen XMP standard distinct
de `XMP-xmp:Marked` : il s'écrit comme le mot-clé réservé `Vu en vrai` dans
`XMP-dc:Subject` et `IPTC:Keywords`, avec les autres tags. Il apparaît donc dans
l'éditeur de tags, le menu des filtres et la recherche : c'est le prix, assumé,
d'un stockage transportable. Le commentaire s'écrit dans `XMP-dc:Description`.

## S1 — Marquer une œuvre vue en vrai

**En tant qu'**amateur, **quand** j'ai vu l'œuvre dans un musée ou chez
quelqu'un, **je veux** le noter dans son panneau, **afin de** distinguer l'œuvre
rencontrée de sa reproduction.

**Particularités.**
- Une case discrète dans le panneau d'informations, libellée « Vu en vrai »,
  distincte du favori ; ni étoile, ni cœur, ni étiquette couleur. Elle se place
  après les tags, avant le commentaire.
- Lecture : la case est cochée si le mot-clé réservé est présent, sans tenir
  compte de la casse. Écriture : cocher ajoute `Vu en vrai` aux tags existants
  sans toucher aux autres ; décocher retire ce seul mot-clé. Aucune écriture si
  l'état ne change pas, et aucune autre métadonnée n'est touchée.
- Une seule source de vérité : si l'utilisateur retire le mot-clé depuis
  l'éditeur de tags, la case se décoche ; s'il l'ajoute, elle se coche. La case
  n'est qu'une autre vue du même mot-clé. Une œuvre qui portait déjà ce tag
  avant cette story est donc vue comme « vue en vrai ».
- Le mot-clé est un tag comme un autre : il apparaît dans les tags, le filtre
  générique par tag, la recherche et l'autocomplétion. Aucun filtre dédié,
  aucun regroupement, aucun compteur, aucun badge dans cette story.
- Le mot-clé vit dans des champs standard et voyage avec le fichier : il ne
  dépend ni de macOS ni de Windows, et ne se confond jamais avec
  `XMP-xmp:Marked`.
- Panneau seulement : aucun indice dans la grille, aucune légende modifiée.

**Critère observable.** J'ouvre une œuvre, j'active « Vu en vrai » : le fichier
porte le mot-clé réservé, lisible dans un outil de métadonnées, et les autres
tags n'ont pas bougé. Je la désactive : le mot-clé disparaît, les autres tags
restent, et les autres métadonnées n'ont pas changé.

## S2 — Commenter une œuvre

**En tant qu'**amateur, **quand** une œuvre me laisse une pensée, **je veux**
l'écrire sous elle, **afin de** garder aussi ce que j'en ai dit.

**Particularités.**
- Un texte libre court, une à trois lignes, sans mise en forme, dans le panneau
  d'informations, sous « Vu en vrai » et avant le favori : pas de titre de
  commentaire, pas d'auteur, pas d'horodatage.
- Écriture à la sortie du champ par `Entrée` ou par perte du focus, sans
  bouton « Enregistrer » ; un commentaire vidé efface la propriété du fichier.
  Pas d'écriture à chaque frappe. `Échap` annule la saisie en cours, comme les
  autres champs du panneau ; fermer le panneau autrement sort du champ et
  enregistre.
- Adossé à la description standard du fichier (`XMP-dc:Description`), donc
  lisible ailleurs ; il ne remplace ni le titre ni la légende de la grille.
  Une seule description, sans versions par langue. Une description déjà
  présente, venue d'un autre logiciel, est lue comme le commentaire ; la
  modifier depuis l'app la remplace.
- Un échec d'écriture suit le comportement de F4 : signalé discrètement, avec
  réessai, sans perdre le texte saisi.
- Aucune icône ni badge sur la vignette : le commentaire se découvre dans le
  panneau, pas dans la grille.
- Le commentaire n'entre pas dans la recherche de F5 dans cette story.
- Hors périmètre : commentaires multiples, fil de discussion, citations,
  mise en forme riche.

**Critère observable.** J'écris « Vue à Orsay, plus grande que je ne croyais »,
je quitte le champ : le fichier porte le commentaire dans sa description ; je
le vide : la propriété disparaît. Rien ne change dans la grille.

**Dépend de.** [[F4 — Édition des champs]] (panneau d'édition et écriture
immédiate), livré.

## Synthèse de session

**2026-12-09** — État : revue signée sans réserve bloquante ; branche
`feat/features-pretes`, jusqu'à `1573754`, 349 tests et build verts.
Tranché : « Vu en vrai » = mot-clé réservé dans `XMP-dc:Subject` et
`IPTC:Keywords`, seule source de vérité, tag ordinaire ; le commentaire vit dans
`XMP-dc:Description`, écrit à `Entrée` ou à la perte du focus.
Tranché, assumé : après un échec d'écriture, changer d'œuvre détruit le brouillon
de commentaire ; le réessai ne vaut que sur l'œuvre affichée.
Ouvert : rien de bloquant ; les réserves de favoris sont consignées en F10.
Ensuite : fusion dans `main`, puis critère constaté sur le tronc avant `Livrée`.
