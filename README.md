# Galerie contemplative

Une application de bureau locale pour regarder, ranger et contempler une
collection de peintures. Un dossier, des images, et le silence autour.

## Le produit

Galerie contemplative ouvre un dossier de peintures — un « coffre » — et le
présente comme une galerie privée. Elle ne cherche pas à remplacer le dossier :
elle le regarde. Les fichiers image sont la seule source de vérité ; titre,
artiste, types, mouvements, année, tags et favori vivent dans leurs métadonnées
XMP/IPTC/EXIF. L'index n'est qu'un cache reconstructible.

Rien n'est déplacé ni supprimé. Le renommage dérivé — artiste, titre, année —
reste une exception explicite, dans le même dossier et sans écrasement.

## L'esthétique

Le papier, pas l'écran. L'interface s'efface devant les œuvres : pas de tableau
de bord, pas de notification d'arrivée, pas de spectacle.

- Pas de thème sombre, pas de palette alternative : le papier, le contraste et
  le rythme sont l'identité de l'application, pas une préférence.
- Pas de modal. Rien ne doit interrompre la contemplation ; le panneau
  d'informations rétrécit la zone image, il ne la recouvre pas.
- Une seule serif, réservée aux titres d'œuvres et aux libellés de mois. Tout le
  reste en sans-serif.
- Pas de gras décoratif, pas d'ombre portée, pas de couleur d'accent. Le
  contraste, l'espace et le rythme font le travail.
- Le chargement est progressif : la grille se remplit au fil des miniatures.
- Une seule grammaire d'animation, sans rebond ni mouvement décoratif ;
  `prefers-reduced-motion` ramène toutes les durées à zéro.
- Le silence est une interface. Les échecs d'écriture font exception : discrets,
  visibles, avec réessai.

## Fonctionnalités majeures

- **Coffres** : ouvrir un dossier de peintures, en changer sans redémarrer.
- **Grille** : miniatures, légende au survol, sélection multiple.
- **Visionneuse** : plein écran, feuilletage, balayage horizontal, entrée et
  sortie de l'œuvre.
- **Panneau d'informations** : métadonnées, favori, édition des champs.
- **Métadonnées dans le fichier** : titre, artiste, types, mouvements, année,
  tags, favori ; le nom de fichier peut servir de métadonnée.
- **Recherche, tri et filtres** : retrouver une œuvre par son contenu, son
  artiste, son lieu ou sa date d'ajout.
- **Timeline** : parcourir la collection dans le temps.
- **Diaporama** : contempler sans geste, au rythme du tri en cours.
- **Surveillance du dossier** : les ajouts et retraits apparaissent sans
  rescanner à la main.
- **Raccourcis clavier** : la liste est convoquée d'un geste.

## Utilisation

1. Lancer l'application.
2. Choisir un coffre, c'est-à-dire un dossier de peintures.
3. Cliquer une œuvre pour entrer dans la visionneuse.
4. `Échap` pour en sortir ; les flèches pour feuilleter ; `Espace` pour le
   diaporama.
5. Ouvrir le panneau pour lire et modifier les métadonnées, ou marquer un
   favori.
6. Utiliser la recherche et les filtres pour retrouver une œuvre.
7. Convoquer la liste des raccourcis pour les gestes moins fréquents.

Les modifications s'écrivent dans le fichier image. L'application ne tient pas
de base de données : le dossier reste lisible par d'autres outils.

## Installation

Prérequis : macOS, Node.js et npm.

```bash
npm install
npm run dev
```

Tests :

```bash
npm test
```

Version packagée macOS :

```bash
npm run package:mac
npm run open:mac
```

Le dossier `oeuvres/` contient des images d'essai locales, non versionnées. Ne
jamais tester une écriture de métadonnées sur la vraie collection : copier
d'abord les fichiers dans un dossier temporaire.

## Documentation

- `docs/WORKFLOW.md` — le parcours d'un ticket, les portes et leurs raisons.
- `_gestion/pilotage/tickets.base` — le tableau de bord du travail vivant.
- `AGENTS.md` — les règles de travail des agents.
- `docs/PRODUIT.md` — la référence fonctionnelle, à lire sur demande explicite.

Ce README est une présentation stable. Il n'est pas mis à jour à chaque ticket
et ne change que sur demande explicite.
