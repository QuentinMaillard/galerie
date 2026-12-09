---
depends_on:
  - "[[3-Feature • Panneau d'informations en lecture]]"
  - "[[5-Feature • Édition des champs]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
status: Livrée
top_prio: false
---

# 6-Feature • Utiliser le nom de fichier comme métadonnée

## Story

En ouvrant une œuvre dont le nom respecte la convention `Artiste_Nom-Oeuvre_Annee`,
je veux que les métadonnées absentes soient complétées automatiquement à partir
du nom, pour ne pas ressaisir ce que le fichier sait déjà.

La convention retenue :

- le tiret bas (`_`) sépare les champs ;
- dans le titre, le tiret du 6 (`-`) représente un espace ; dans l'artiste, il
  est conservé (`Jean-Paul_Sartre` → `Jean-Paul Sartre`) ;
- l'artiste est formé des segments avant le titre, joints par des espaces
  (`Maurits_Cornelis_Escher` → `Maurits Cornelis Escher`) ;
- le titre est le dernier segment avant l'année, ses tirets du 6 devenant des
  espaces (`Relativity-Lattice` → `Relativity Lattice`) ;
- l'année est un suffixe de quatre chiffres, facultatif.

Exemples : `Claude_Monet_Impression-Sunrise_1872.jpg` → artiste « Claude
Monet », titre « Impression Sunrise » ; `Derek_Fordjour_Half-Mast.webp` →
artiste « Derek Fordjour », titre « Half Mast ».

Règles :

- Seuls les champs **vides** sont remplis : titre, artiste, année. Une
  métadonnée déjà présente, même venant d'un autre logiciel, n'est jamais
  écrasée.
- Un nom qui ne suit pas la convention (pas de séparateur, pas d'artiste et de
  titre distincts, année numérique qui n'a pas quatre chiffres) ne déclenche
  aucune écriture.
- L'absence d'année n'empêche pas de remplir l'artiste et le titre ; le champ
  année reste vide.
- Le remplissage se produit à l'ouverture de l'œuvre dans la galerie. Une
  lecture de métadonnées ultérieure (panneau `I`) complète le cas échéant les
  champs encore absents.
- Écriture via exiftool, sans `_original`, sans toucher aux autres champs. Un
  échec est consigné et ne doit pas empêcher de contempler l'œuvre.
- Aucune écriture pendant le scan : les fichiers jamais ouverts restent
  intacts.
- Limite connue : un titre contenant lui-même des `_` est ambigu et n'est pas
  reconnu ; les espaces doivent être écrits avec des `-`, jamais avec des `_`.

Le trajet inverse :

- Après une écriture réussie de l'artiste, du titre ou de l'année, le fichier
  est renommé pour suivre la convention `Artiste_Titre_Annee` : espaces
  remplacés par `-`, `_` internes remplacés par `-`, année omise si vide.
- Seuls ces trois champs déclenchent un renommage ; modifier un tag, un type ou
  un mouvement ne touche pas au nom.
- Le renommage reste dans le même dossier et n'écrase jamais : si le nom calculé
  existe déjà, l'opération est refusée et signalée sur le champ, sans perte de
  métadonnées.
- L'écriture des métadonnées précède le renommage. Si le renommage échoue, les
  métadonnées restent écrites ; le champ affiche l'échec et un nouvel essai
  reprend le renommage.
- Le renommage change l'identifiant technique dérivé du chemin : la grille, le
  favori et les caches suivent la même œuvre sans la perdre.
- Un nom déjà conforme n'est pas touché ; un simple changement de casse est
  géré sans perdre le fichier.

## Critère observable

Je copie dans le dossier source un JPEG nommé
`Claude_Monet_Impression-Sunrise_1872.jpg` sans métadonnées. J'ouvre l'app et
l'œuvre : le fichier porte désormais `XMP-dc:Title = Impression Sunrise`,
`XMP-dc:Creator = Claude Monet` et `XMP-dc:Date = 1872`. Un fichier déjà
renseigné n'est pas modifié ; un fichier nommé `Half-Mast.jpg` reste intact.

Dans l'autre sens, je corrige le titre d'une œuvre en « Impression Sunrise » et
l'artiste en « Claude Monet » : après validation, le fichier est renommé
`Claude-Monet_Impression-Sunrise_1872.jpg`, sans écrasement. Si ce nom existe
déjà, le champ signale l'échec et le fichier garde son nom.

## Synthèse de session

- État : implémentée le 2026-12-08 ; trajet nom → métadonnées et trajet inverse métadonnées → nom. 142 tests verts, typechecks, `svelte-check` et build verts. Vérifiée au runtime sur une copie pour les deux trajets : remplissage depuis le nom, puis renommage après modification du titre.
- Tranché : convention `Artiste_Nom_Oeuvre_Annee` ; `_` sépare les champs,
  `-` vaut espace dans le titre et reste un tiret dans l'artiste ; artiste
  multi-segments, année facultative à quatre
  chiffres ; seuls les champs vides sont remplis ; déclenchement à l'ouverture
  de l'œuvre et à la lecture des métadonnées ; aucune écriture au scan.
- Ouvert : titre contenant des `_` non reconnu ; volume réseau et fichier en
  lecture seule non testés pour ce remplissage automatique.
- Ensuite : livrée après constat manuel ; F5 prend la suite.
