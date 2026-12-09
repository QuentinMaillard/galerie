# Galerie contemplative – Spécifications

App de bureau locale (Electron) pour regarder, ranger et apprécier des peintures stockées dans un dossier `Art`. Comme une galerie photo classique, mais pensée pour la contemplation : une image à la fois, sans bruit.

## 1. Principes

- **Minimaliste.** Chaque fonctionnalité doit se justifier. En cas de doute, ne pas l'ajouter.
- **Le fichier est la source de vérité. File as database.** Tags, artiste, type, mouvement, année, favori, vu en vrai et commentaire sont écrits dans les métadonnées du fichier image lui-même. Aucune base de données ne doit être indispensable : on peut déplacer ou copier le dossier, y compris sur une clé USB, et tout suit. Les métadonnées choisies sont standard (XMP/IPTC/EXIF) et lisibles sur macOS, Windows et Linux ; aucune étiquette propre au système d'exploitation n'est utilisée comme source de vérité.
- **100 % local.** Pas de compte, pas de réseau, pas de télémétrie.
- **Ambiance papier.** Fond blanc cassé, typographie sobre, aucune ornementation.

## 2. Stack suggérée

- Electron (processus principal + renderer), TypeScript.
- Renderer : HTML/CSS + framework léger au choix (Svelte, Vue ou JS vanilla). Pas de framework UI lourd.
- Métadonnées : `exiftool-vendored` (lecture/écriture XMP/IPTC/EXIF sur JPG, PNG, WebP, TIFF).
- Miniatures : `sharp`, mises en cache dans le dossier de données de l'app (`app.getPath('userData')`), jamais dans `Art`.
- Surveillance du dossier : `chokidar`.
- Index local : simple fichier JSON ou SQLite, uniquement comme **cache** (reconstructible en rescannant le dossier), plus la date de première détection (voir §5).

## 3. Coffres et dossier source

- **Coffres.** Un coffre est un dossier existant, choisi par l'utilisateur et nommé ; l'app en connaît plusieurs et n'en ouvre qu'un à la fois. On change de coffre sans redémarrer, depuis la barre du haut ; retirer un coffre n'oublie que le lien, jamais les fichiers. Chaque coffre garde son index, ses miniatures et ses réglages ; filtres, tri et recherche repartent à zéro au changement. L'app ne crée jamais de dossier.
- Dossier du coffre : choisi à la création du coffre, jamais modifié d'autorité par l'app.
- **Sous-dossiers.** Le scan est récursif ; les sous-dossiers ne forment ni albums ni collections. Ils se lisent comme un filtre de lieu (le dossier et ses descendants) et peuvent suggérer un artiste, un type, un mouvement, une année ou un tag dans le panneau d'informations, jamais l'écrire seuls. Une suggestion n'apparaît qu'au focus du champ concerné. Le lieu proposé est le dossier parent immédiat, ou le dossier filtré si la vue en applique un ; la valeur est le dernier segment de ce lieu, sans remonter la hiérarchie ni consulter un vocabulaire. L'année ne se lit que dans ce même lieu. À la racine du coffre, aucune suggestion : le coffre n'est pas un dossier parent nommé. Les dossiers cachés (nom commençant par un point) sont ignorés.
- Scan récursif. Formats : `.jpg`, `.jpeg`, `.png`, `.webp`, `.tiff`.
- Détection automatique des fichiers ajoutés, supprimés ou modifiés pendant que l'app tourne.
- L'app ne déplace ni ne supprime jamais un fichier. Elle ne le renomme que pour refléter les métadonnées d'artiste, de titre et d'année (ticket 6, convention de nom de fichier), dans le même dossier et sans jamais écraser.

## 4. Modèle de métadonnées (« comme un fichier audio »)

Chaque œuvre se comporte comme un morceau de musique.

| Champ app | Équivalent audio | Champ dans le fichier |
| --- | --- | --- |
| Titre | Titre | `XMP-dc:Title` |
| Artiste | Artiste | `XMP-dc:Creator` |
| Collection | Collection | `XMP-dc:Relation` |
| Type | (type d’œuvre) | `XMP-dc:Type` (liste) |
| Mouvement | Mouvement | `XMP-iptcCore:IntellectualGenre` (liste séparée par `;`) |
| Année de création | Année | `XMP-dc:Date` |
| Tags | (étiquettes libres) | `XMP-dc:Subject` (+ `IPTC:Keywords` pour compatibilité) |
| Favori ♥ | Favori | `XMP-xmp:Marked` = `true` |
| Vu en vrai | (marqueur de rencontre) | `XMP-dc:Subject` + `IPTC:Keywords`, valeur réservée `Vu en vrai` |
| Commentaire | Notes | `XMP-dc:Description` |

Règles :

- Un tag est une chaîne libre, insensible à la casse, sans hiérarchie. Autocomplétion à partir des tags existants.
- Un seul artiste par œuvre, mais plusieurs types et plusieurs mouvements. Type et Mouvement sont des listes sans doublon, insensibles à la casse.
- Type et Mouvement proposent une base de départ (techniques picturales, grands mouvements de l'histoire de l'art) enrichie des valeurs déjà présentes dans les fichiers. Une valeur libre ajoutée depuis l'app rejoint cette base dès qu'elle est écrite dans une œuvre.
- L'année de création est un millésime à quatre chiffres ; vide, elle est supprimée du fichier.
- Au préchauffage du catalogue, et à l'ouverture d'une œuvre si elle n'a pas encore été traitée, si le titre, l'artiste ou l'année manquent, l'app tente de les déduire du nom de fichier `Artiste_Nom_Oeuvre_Annee` : le tiret bas `_` sépare les champs, le tiret du 6 `-` représente un espace dans le titre, l'artiste est la partie avant le dernier `_`, le titre le dernier segment avant l'année, et l'année un suffixe de quatre chiffres. Seuls les champs vides sont remplis ; un nom ambigu ou non conforme ne déclenche aucune écriture. Un titre contenant lui-même des `_` n'est pas reconnu sans ambiguïté.
- Si le titre est vide, afficher le nom du fichier sans extension.
- Écriture avec `-overwrite_original` ; ne jamais laisser de fichiers `_original` dans `Art`. Écriture atomique : en cas d'échec, le fichier d'origine reste intact.
- Les métadonnées déjà présentes dans les fichiers (venant d'autres logiciels) sont lues et conservées ; l'app ne touche que les champs du tableau ci-dessus.
- `XMP-xmp:Marked` est un booléen XMP standard, distinct de `XMP-xmp:Label` : les étiquettes couleur de macOS (Finder) ou de Windows ne sont ni lues ni modifiées. Le favori voyage donc avec le fichier, y compris après copie ou déplacement sur une clé USB, et reste lisible par tout outil XMP (exiftool, ExifToolGUI…) même si l'Explorateur Windows ne l'affiche pas dans ses colonnes.
- « Vu en vrai » ne dispose d'aucun booléen XMP standard distinct de `XMP-xmp:Marked`. Il s'écrit donc comme un mot-clé réservé, `Vu en vrai`, dans `XMP-dc:Subject` et `IPTC:Keywords`, aux côtés des autres tags. La présence du mot-clé vaut vrai, son absence vaut faux ; la comparaison est insensible à la casse. L'écriture ajoute ou retire ce seul mot-clé sans toucher aux autres tags, et n'écrit rien si l'état ne change pas. Comme tout tag, il apparaît dans l'éditeur de tags, le menu des filtres et la recherche : c'est le compromis assumé d'un stockage standard et transportable. Il ne se confond jamais avec `XMP-xmp:Marked`.
- Le commentaire est un texte brut dans `XMP-dc:Description` ; il ne remplace ni le titre ni la légende de la grille. Une seule description est lue et écrite, sans versions par langue ; vide, la propriété est supprimée du fichier.
- La collection est une étiquette texte libre dans `XMP-dc:Relation`, sans regroupement, ordre ni couverture. Vide, la propriété est supprimée du fichier.
- Le nom de fichier est dérivé des métadonnées : `Artiste_Titre_Annee`, espaces remplacés par `-`, année omise si vide. Après une écriture réussie de l'artiste, du titre ou de l'année, le fichier est renommé dans le même dossier, sans écrasement ; une collision est signalée et le nom reste inchangé. Si le renommage échoue, les métadonnées restent écrites et le renommage peut être réessayé. Le renommage change l'identifiant technique (dérivé du chemin relatif) : l'app met à jour son registre, ses favoris et ses caches dans la foulée.

## 5. Date d'ajout

- La date d'ajout d'une œuvre = date de création du fichier dans le système (`birthtime`).
- Comme `birthtime` peut changer lors d'une copie ou d'un déplacement, l'app enregistre dans son index la date de **première détection** de chaque fichier (identifié par son chemin relatif + sa taille, ou un hash). Si `birthtime` est antérieure à cette date au premier scan, c'est `birthtime` qui prévaut.
- Fallback si `birthtime` indisponible : `mtime`.
- Un scan partiel (sous-dossier illisible) ne supprime aucune date de première détection : les entrées absentes d'un scan incomplet sont conservées. Une suppression n'est confirmée que par un événement de suppression constaté ou par un scan complet du dossier racine où le fichier manque.

## 6. Écrans

### 6.1 Grille (écran principal)

- Inspiration : cosmos.so/explore. Grille **masonry** (colonnes de largeur fixe, hauteurs naturelles des images), sans cadre, espacement généreux.
- Au survol : léger voile, un petit cœur cliquable en coin et une légende discrète en surimpression basse (titre, artiste, année). La légende apparaît aussi au clavier. Rien d'autre.
- Barre du haut très discrète : nom du coffre ouvert au centre, dans une fonte d'affichage éditable au clic, champ de recherche, tri, filtres, accès Timeline, icône des coffres près de l'ouverture du dossier dans le Finder et Réglages.
- Chargement progressif (virtualisation / lazy loading des miniatures) pour rester fluide avec plusieurs milliers d'images.

### 6.2 Vue plein écran (contemplation)

- Clic sur une œuvre : l'image s'affiche **seule**, en plein écran, entière, centrée sur le fond blanc cassé. Le panneau d'informations est ouvert par défaut ; les contrôles restent discrets et s'effacent.
- Navigation : flèches gauche/droite pour passer à l'œuvre suivante/précédente (dans l'ordre et le filtre en cours), `Échap` pour revenir à la vue d'où l'on vient (grille ou timeline).
- `F` ou double-clic : bascule le favori ♥ (retour visuel très discret, bref).
- `⌘⇧E` (`Ctrl+Maj+E` hors macOS) : affiche/masque un petit panneau d'informations et d'édition (titre, artiste, collection, type, mouvement, année de création, tags, vu en vrai, commentaire, favori, date d'ajout, chemin relatif du dossier). Ouvert par défaut à l'ouverture de la visionneuse ; il se ferme avec `⌘⇧E` ou `Échap` et laisse alors l'image seule. Le chemin relatif est cliquable et révèle l'œuvre dans le gestionnaire de fichiers. Les suggestions issues du dossier apparaissent dans le champ concerné au moment où il reçoit le focus.
- La croix de fermeture est en haut à gauche. À droite, à sa place, l'icône du panneau reste toujours visible ; elle se remplit quand le panneau est ouvert et s'allège quand il est fermé.
- `Espace` : lance le diaporama, puis le quitte (voir §6.4). Il est réservé au diaporama dans la visionneuse, même quand une commande a le focus ; `Entrée` active la commande.
- Zoom optionnel par molette, glisser pour déplacer quand zoomé. Pas de plus.

### 6.3 Timeline

- Vue chronologique des découvertes, la plus récente en haut, regroupée par mois et par année (« Novembre 2026 », etc.).
- Chaque groupe affiche ses œuvres en petites vignettes ; clic = vue plein écran.
- Les filtres actifs (tag, artiste, type, mouvement, favoris) s'appliquent aussi à la timeline.

### 6.4 Diaporama contemplatif

- Il se lance depuis la visionneuse par `Espace` (voir §6.2), puis `Espace` quitte le diaporama en laissant la visionneuse ouverte.
- Défilement automatique et lent en plein écran, fondu enchaîné entre les œuvres, fond gris foncé, sans aucune interface.
- Durée par œuvre réglable (défaut 3,5 s ; options 5 / 10 / 20 / 30 s).
- Source : l'ensemble des œuvres visibles (donc respecte les filtres/tri en cours, par exemple « favoris uniquement »).
- Ordre : suivant le tri en cours, ou aléatoire (option).
- `Espace` et `Échap` sortent du diaporama en laissant la visionneuse ouverte sur l'œuvre affichée (un second `Échap` ferme la visionneuse) ; les flèches avancent/reculent. Pendant le diaporama, seuls ces gestes agissent ; les autres gestes de la visionneuse sont suspendus.

### 6.5 Aide des raccourcis

- `⌘H` (`Ctrl+H` hors macOS) ouvre et referme une feuille discrète, posée sur le fond papier, sans voile sombre ni ombre ; elle apparaît et s'efface en fondu d'opacité. `Échap` et un clic hors de la feuille la referment.
- Une indication discrète `⌘H Raccourcis`, à gauche de la barre supérieure, ouvre la feuille au clic.
- Elle ne liste que les gestes réellement actifs, en trois groupes : Grille, Plein écran, Diaporama.
- La scène derrière est inerte tant que la feuille est ouverte ; le focus lui revient à la fermeture.
- Sur macOS, la combinaison est interceptée avant le menu système : elle n'y masque pas l'application.

## 7. Tri, filtres, recherche

- **Tri** : date d'ajout (défaut, plus récent d'abord), artiste (A→Z), type, mouvement, titre, aléatoire.
- **Filtres** (combinables) : par tag (un ou plusieurs), par artiste, par type, par mouvement, par dossier (le dossier et ses descendants), favoris uniquement.
- **Recherche** : texte libre sur titre, artiste, type, mouvement, tags.
- Liste des artistes, types, mouvements, tags et dossiers accessible depuis un menu simple avec le nombre d'œuvres de chacun.
- Quand un dossier est filtré, un fil d'Ariane discret au-dessus de la grille commence par le nom du coffre, qui rouvre tout le coffre ; chaque segment suivant remonte d'un niveau.

## 8. Édition des métadonnées

- Depuis le panneau d'informations de la vue plein écran (édition d'une œuvre).
- Depuis la grille : sélection multiple (`Cmd/Ctrl + clic`) puis ajout/retrait d'un tag, définition d'un artiste/type/mouvement ou bascule du coup de cœur pour toute la sélection. Une fois une œuvre sélectionnée, `Tout sélectionner` (ou `⌘A`/`Ctrl+A`) étend la sélection aux œuvres visibles, donc au dossier filtré et à ses descendants.
- Toute modification est écrite immédiatement dans le fichier (pas de bouton « Enregistrer »). Indicateur discret en cas d'erreur d'écriture, avec possibilité de réessayer.

## 9. Réglages (liste exhaustive)

- **Coffres.** La liste, l'ajout, le renommage et le retrait des coffres se font depuis la barre du haut, pas depuis les réglages ; ceux qui suivent s'appliquent au coffre ouvert. Retirer un coffre ne touche à aucun fichier.
- Durée par défaut du diaporama. L'ordre aléatoire se choisit par le tri « aléatoire », pas par un second réglage.
- Bouton « Reconstruire le cache » (du coffre ouvert).

## 10. Hors périmètre (volontairement)

- Pas de thème sombre, pas de comptes, pas de synchronisation cloud, pas de partage, pas d'édition d'image, pas d'import depuis le web, pas de renommage manuel ni de déplacement de fichiers (seul le renommage dérivé des métadonnées est permis), pas d'albums gérés : le champ Collection est une étiquette texte, sans regroupement, ordre ni couverture.

## 11. Critères d'acceptation

1. Je pointe l'app vers un dossier d'images, et mes images apparaissent dans une grille masonry en moins de quelques secondes (miniatures générées en arrière-plan).
2. Je tague une œuvre, je ferme l'app, j'ouvre le fichier dans un autre logiciel (ex. exiftool ou Finder/Explorateur) : les tags, l'artiste, la collection, le type, le mouvement, l'année, la mention « vu en vrai » et le commentaire y sont.
3. Je filtre par un tag et je trie par artiste : la grille se met à jour instantanément.
4. Je mets un ♥ et je filtre « favoris » : seules ces œuvres restent, y compris dans la timeline et le diaporama.
5. Je dépose une nouvelle image dans `Art` pendant que l'app tourne : elle apparaît en tête de la timeline sans relancer.
6. En plein écran, le panneau d'informations est ouvert par défaut ; `⌘⇧E` le referme et laisse l'image seule.
7. Le diaporama tourne sans interaction avec des fondus enchaînés et s'arrête avec `Échap`.
8. J'ouvre `Claude_Monet_Impression-Sunrise_1872.jpg` sans métadonnées : le titre « Impression Sunrise », l'artiste et l'année sont écrits dans le fichier ; un fichier déjà renseigné n'est jamais écrasé, et un nom ambigu reste intact.
9. J'ouvre deux dossiers comme coffres et je passe de l'un à l'autre sans redémarrer ; je relance l'app, elle rouvre le dernier coffre ; aucun fichier n'a été déplacé.
10. Je filtre par un sous-dossier : seules ses œuvres et celles de ses descendants restent, dans la grille, la timeline et le diaporama ; je renomme le dossier sur le disque, le filtre suit au rescan, sans qu'aucune métadonnée n'ait été réécrite. Si le dossier filtré a disparu, le filtre retombe sur tout le coffre.
11. Je filtre un dossier, sélectionne une œuvre puis « Tout sélectionner » (ou `⌘A`) : toutes les œuvres visibles du dossier sont sélectionnées, et l'action de masse s'y applique, descendants compris.

## 12. Questions ouvertes pour l'agent de code

- Choix précis du framework renderer (Svelte recommandé pour la légèreté).
- Stratégie d'identification stable d'un fichier (chemin vs hash) pour la date de première détection.
- Comportement si un fichier est en lecture seule ou sur un volume réseau.
- Organisation du cache par coffre : identifiant stable d'un coffre et emplacement hors du dossier source (liste des coffres, index, miniatures).
