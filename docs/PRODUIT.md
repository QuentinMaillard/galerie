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

# Grammaire des animations

Référence produit du mouvement dans Galerie contemplative. Elle ne prescrit pas
d'implémentation : les jetons CSS et leur lecture en JavaScript appartiennent à
`plan` et Igor. Elle fixe ce que l'amateur doit ressentir et les valeurs qui le
produisent.

Le principe tient en une phrase : **l'interface bouge d'une seule main.** Trois
durées de geste, une durée de veille, deux courbes. Rien d'autre. Pas de rebond,
pas d'ombre, pas de dépassement, pas de rotation, pas de mouvement décoratif.
Le papier ne rebondit pas ; il se pose.

## Les durées

| Jeton | Valeur | Ce qu'il gouverne |
| --- | --- | --- |
| `--dur-touch` | **120 ms** | Micro-retour : couleur et opacité d'une commande, cœur, glyphe, disque, barre du haut. Le doigt doit sentir une réponse immédiate. |
| `--dur-ui` | **200 ms** | Apparition d'une surface d'interface : commandes, légende, contenu du panneau, fondu de repli. L'aperçu de la voisine en prend deux (400 ms), par dérogation du constat du 2026-12-09. |
| `--dur-move` | **280 ms** | Déplacement d'une chose : l'œuvre plein écran, la largeur du panneau, la flèche qui suit le bord. |
| `--dur-sleep` | **700 ms** | L'unique effacement lent : l'interface qui s'endort à l'inactivité. |

La veille n'est pas une quatrième gamme : c'est une exception assumée. Ce qui
s'endort s'éteint lentement ; tout le reste s'efface vite.

Les huit durées sans nom (120, 180, 200, 220, 260, 300, 640, 700 ms) sont
ramenées à quatre jetons nommés. Une durée qui n'est pas dans ce tableau est un
défaut.

## Les courbes

Deux courbes, pas trois.

| Jeton | Valeur | Usage |
| --- | --- | --- |
| `--ease-settle` | `cubic-bezier(0.22, 0.61, 0.36, 1)` | Tout ce qui arrive ou se déplace, dans les deux sens. Départ franc, arrivée posée. |
| `--ease-leave` | `cubic-bezier(0.55, 0.06, 0.68, 0.19)` | Tout ce qui disparaît parce qu'on l'a quitté ou demandé. Départ posé, sortie franche. |

Le déplacement utilise `settle` dans les deux sens : un geste de retour est le
même geste, joué à l'envers, pas une chute accélérée. Seules les disparitions
purement optiques (opacité, visibilité) emploient `leave`.

## Table des surfaces

| Surface | Entrée | Sortie |
| --- | --- | --- |
| Voile et légende de vignette (grille, timeline) | 200 ms `settle` | 120 ms `leave` |
| Cœur de vignette | 120 ms `settle` | 120 ms `leave` |
| Boutons de barre du haut, menus | 120 ms `settle` | 120 ms `leave` |
| Commandes de la visionneuse | 200 ms `settle` | 700 ms `leave` (veille) |
| Repère de période | 200 ms `settle` | 700 ms `leave` (veille) |
| Largeur du panneau, décalage de la flèche droite | 280 ms `settle` | 280 ms `settle` |
| Contenu du panneau | 200 ms `settle`, sans délai | 120 ms `leave` |
| Glyphe et disque de bord | 120 ms `settle` | 120 ms `leave` |
| Aperçu de la voisine | 400 ms `settle` (2 × `--dur-ui`), échelle 0,98 → 1 | 120 ms `leave`, échelle 1 → 0,98 |
| Œuvre plein écran | 280 ms `settle` | 280 ms `settle` |
| Passage d'une œuvre à l'autre | 280 ms `settle`, glissement 24 px + fondu | 280 ms `settle`, glissement 24 px + fondu |
| Fondu de repli (vignette absente ou hors champ) | 200 ms `settle` | 200 ms `leave` |
| Passage vignette → pleine résolution | 120 ms `settle` | — |
| Battement du favori | 560 ms (2 × 280), montée `settle`, retombée `leave` | — |

Le battement du favori reste un battement d'opacité (0 → 0,65 → 0), sans échelle
ni rebond. Il confirme le geste, il ne le célèbre pas.

Le passage de la vignette à la pleine résolution est un raffinement de texture,
pas un nouvel écran : 120 ms `settle` sur l'opacité de l'image pleine, sans
déplacement ni échelle, la vignette restant dessous. Aucun fondu croisé large.

## La chorégraphie de l'aperçu de la voisine

C'est le geste qui a motivé cette grammaire ; il se décrit comme une pose, pas
comme une liste de propriétés.

1. **Un seul déclencheur : la bande de bord.** La largeur d'une main (au moins
   96 px) est la seule source de vérité. Le survol du bouton de 46 px n'est pas
   une seconde condition : autrement, l'aperçu clignote quand le pointeur passe
   du disque à la vignette. Le même état gouverne le glyphe, le disque et
   l'aperçu.
2. Le pointeur entre dans la bande. **Aucun délai.** Le disque de papier et le
   glyphe se dissolvent ensemble en 120 ms `settle`. Le disque ne s'envole pas,
   il s'efface.
3. Au même instant, la vignette de la voisine se pose vers l'intérieur en
   400 ms `settle` (2 × `--dur-ui`, doublé au constat du 2026-12-09) : opacité
   0 → 1 et échelle 0,98 → 1, l'origine de l'échelle étant le bord extérieur.
   Elle a l'air déposée sur le papier, jamais lancée. Pas de glissement : une
   image lourde ne coulisse pas.
4. **Aucune flèche dans la vignette.** Le glyphe du disque est la seule flèche de
   la direction. Deux flèches centrées différemment (46 px et 140 px) se
   décalaient d'environ 47 px pendant le fondu croisé : c'était le défaut le plus
   visible. L'aperçu est une image seule, sans légende, sans bord épais, sans
   ombre.
5. Le pointeur quitte la bande : l'aperçu se retire en 120 ms `leave` (échelle
   1 → 0,98), le glyphe et le disque reviennent en 120 ms `settle`. La sortie est
   plus vive que l'entrée : on a choisi, ou l'on s'en va.

Panneau ouvert ou image zoomée : pas d'aperçu, la flèche reste. Aux extrémités,
le bord n'existe pas. Pendant le diaporama, rien. **Au clavier, pas d'aperçu :**
le focus garde le glyphe et son contour ; l'aperçu est une affordance de
pointeur, pas une seconde navigation.

## Le feuilletage d'une œuvre à l'autre

Le passage d'une œuvre à sa voisine n'est pas un couloir : c'est une page qu'on
tourne. L'image ne traverse pas l'écran ; elle se décale d'un doigt et se pose.

1. **Un seul déclencheur, quatre entrées.** Le bouton de flèche, le clavier
   `←` / `→`, le balayage de trackpad et le clic sur l'aperçu de la voisine
   empruntent le même chemin. Aucun n'a son mouvement propre, aucun n'arrive
   d'un coup quand les autres glissent.
2. **Le sens suit le contenu.** La suivante entre par la droite et se pose vers
   la gauche ; la précédente entre par la gauche. L'ancienne dérive du côté
   opposé en s'effaçant. Le balayage suit les doigts.
3. **280 ms `settle` pour les deux couches.** La nouvelle part à 24 px de son
   bord d'entrée et à l'opacité 0, puis rejoint sa place et l'opacité 1 ;
   l'ancienne dérive de 24 px du côté opposé et s'efface. 24 px, un quart de
   main : assez pour que le regard sente le sens, trop peu pour qu'il suive un
   objet. Aucune échelle, aucune ombre, aucun rebond, aucune rotation, aucune
   parallaxe.
4. **Jamais de scène vide.** L'ancienne reste visible tant que la nouvelle ne
   s'est pas posée. La nouvelle est d'abord la vignette en cache ; la pleine
   résolution la raffine en 120 ms, sans déplacement ni échelle ajoutés.
5. **Une seule transition à la fois.** Une navigation pendant les 280 ms
   interrompt le geste visible et repart de là : pas de file d'attente, pas de
   glissement cumulé. Une pression, une œuvre.
6. **Les exceptions sont muettes.** Image zoomée : passage immédiat, retour à
   l'échelle 1, on ne fait pas voyager une loupe. Panneau ouvert : le passage
   se joue dans la scène rétrécie ; le panneau et son contenu ne participent
   pas. Aux extrémités : rien, pas de demi-geste. Pendant l'entrée ou la sortie
   de la visionneuse, et pendant le diaporama, rien non plus.
7. **`prefers-reduced-motion`** : passage instantané, sans glissement ni fondu.

## Le panneau

La largeur est un déplacement : 280 ms `settle`, dans les deux sens. La flèche
du bord droit suit exactement le même tempo, pour rester collée à l'image.

Le contenu n'a plus de délai de 80 ms. Il apparaît en 200 ms `settle` pendant que
le tiroir s'ouvre ; le découpage du panneau le révèle naturellement. À la
fermeture, il s'efface en 120 ms `leave`, puis le tiroir se referme en 280 ms.
Le contenu part avant le meuble : c'est plus propre que de voir du texte glisser
hors champ.

Le tiroir **rétrécit l'image**, il ne la recouvre pas : c'est une décision
transverse déjà prise, on ne la rouvre pas. Conséquence : la largeur reste une
animation de layout et la flèche droite la suit. Le reclamp du zoom après
ouverture ne doit donc pas dépendre uniquement d'un `transitionend` : si la
transition est interrompue, ou supprimée par la réduction de mouvement, l'état
final est tout de même corrigé. Un panneau ouvert ne doit jamais laisser l'image
déborder de la scène.

## L'interface qui s'endort

La règle existante est conservée : **l'interface s'efface lentement, elle revient
vite.** Disparition en 700 ms `leave` après le délai d'inactivité ; retour en
200 ms `settle` au moindre mouvement, touche, zoom, glissement ou survol.

Survoler une commande suspend l'effacement. Le pointeur peut rester immobile sur
une flèche ou un bouton sans que l'interface s'évanouisse sous lui. Quitter la
commande relance le minuteur. La règle vaut aussi pour **toute la bande de bord**,
pas seulement le disque : l'aperçu est une surface d'interface, il ne doit pas
s'effacer pendant qu'on le lit. Un pointeur immobile dans les 96 px suspend la
veille.

## `prefers-reduced-motion`

On ne supprime pas des gestes au hasard : on supprime le mouvement, pas l'état.

- Les quatre jetons de durée passent à **0 ms**.
- Aucune échelle, aucun déplacement, aucune animation de largeur, aucun
  battement du favori.
- Les changements d'état (survol, ouverture, fermeture, apparition de l'aperçu)
  restent, instantanés.
- Le délai d'inactivité est conservé : l'interface disparaît d'un coup après
  700 ms, elle ne s'éteint pas lentement.
- La transition d'œuvre devient un passage immédiat, sans fondu de repli animé.
- Le réglage est appliqué à la fois par le CSS et par le JavaScript qui pilote
  l'œuvre. Il est lu de façon réactive : activer ou désactiver « Réduire les
  animations » pendant que l'application tourne prend effet sans redémarrage.
- Le panneau s'ouvre et se ferme instantanément ; le reclamp du zoom s'exécute
  quand même, sans attendre un `transitionend` qui ne viendra pas.

## L'exception du diaporama

Le diaporama (F9) est hors de cette grammaire pour un seul geste : le passage
d'une œuvre à l'autre est un fondu enchaîné de 1,5 s, qu'il soit automatique ou
demandé par une flèche. Ce n'est pas un geste d'interface, c'est le temps de la
contemplation ; il est l'unique exception assumée aux quatre durées ci-dessus.
Les autres gestes de la visionneuse sont suspendus pendant le diaporama, et
`Échap` en sort avec le geste de sortie de 280 ms.

## Critère de constat

Le tour manuel qui dit « c'est cohérent et fluide » sans juger au goût :

1. **Grille puis timeline.** Survoler une vignette : le voile, la légende et le
   cœur arrivent ensemble, sans à-coup ; quitter : ils repartent plus vite.
   Même tempo dans la timeline.
2. **Plein écran.** Ouvrir une œuvre : elle se pose en 280 ms, sans rebond.
   `Échap` : elle retourne à sa vignette dans le même geste.
3. **Feuilletage.** Cliquer la flèche droite : la suivante entre par la droite
   d'un court glissement et se pose ; la gauche fait l'inverse. Même geste au
   clavier, au balayage et par l'aperçu. Enchaîner cinq pressions : rien ne
   s'empile, la scène ne se vide jamais. À la dernière, la flèche droite ne fait
   rien. Zoomé : passage immédiat. Réduire le mouvement : instantané.
4. **Bords.** Survoler le bord droit : le disque se dissout, la vignette de la
   suivante se pose vers l'intérieur, sans saut ni flottement. Quitter : elle se
   retire vivement. Cliquer : on navigue.
5. **Panneau.** `I` : le tiroir et son contenu sont un seul geste, la flèche
   droite suit le bord. `I` ou `Échap` : le contenu part, le tiroir se referme.
6. **Veille.** Ne plus bouger : les commandes s'éteignent lentement. Bouger : elles
   reviennent vite. Rester sur une commande : elles ne s'éteignent pas.
7. **Réduction du mouvement.** Activer « Réduire les animations » dans macOS et
   refaire les six gestes : tout arrive instantanément, rien ne glisse, rien ne
   bat, et l'application reste entièrement utilisable.

Si un geste dure autre chose que 120, 200, 280 ou 700 ms, ou si une courbe n'est
ni `settle` ni `leave`, la grammaire est rompue.
