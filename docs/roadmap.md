# Roadmap produit — Galerie contemplative

Document de pilotage produit. Il décrit l'ordre des fonctionnalités, la valeur
attendue de chacune et les décisions déjà prises. Il ne prescrit aucune
architecture : les choix techniques restent du ressort de `plan` et d'Igor.

Règle de progression : une feature à la fois, livrée avec ses tests, et l'on ne
passe à la suivante qu'une fois son critère observable vérifié à la main.

---

## Où nous en sommes

La coquille existe : choix du dossier, scan récursif, miniatures en cache,
grille masonry. C'est une antichambre. Le cœur de l'app — une œuvre seule,
silencieuse — reste à construire. L'ordre ci-dessous suit la valeur ressentie,
pas la commodité technique.

---

## F1 — Visionneuse plein écran

**Story.** En tant qu'amateur, quand je clique sur une œuvre, je veux la voir
seule et entière, afin de la contempler sans que l'application se rappelle à
moi.

**Particularités.**
- Image entière (jamais rognée), centrée sur le fond papier, sans cadre, sans
  ombre, sans légende.
- `←` / `→` parcourent la série dans l'ordre et le filtre en cours. Aux
  extrémités, la navigation s'arrête : pas de bouclage en contemplation
  manuelle.
- `Échap` revient à la grille, à la position de défilement exacte.
- Aucune fioriture d'interface : ni compteur, ni nom de fichier, ni barre de
  progression. Seules deux flèches basses et une croix, qui s'effacent quand la
  souris s'immobilise ; la contemplation ne doit rien avoir sous les yeux.
- Le curseur et les commandes s'effacent dès que la souris s'immobilise (0,7 s),
  en 0,7 s de fondu : on ne doit rien avoir sous les yeux.
- Les images voisines sont préchargées pour que la flèche soit instantanée.
- La navigation manuelle coupe net. Le fondu est réservé au diaporama (F9) :
  naviguer n'est pas contempler.
- Clic sur l'image : rien. Le double-clic bascule le favori (F3), il ne zoome
  pas.
- Zoom à la molette jusqu'à 400 %, glisser pour déplacer quand zoomé. Pas de
  panneau de zoom, pas de bouton de remise à zéro (double-clic étant pris, la
  molette inverse suffit).

**Critère observable.** J'ouvre une œuvre, je ne vois qu'elle ; `←` et `→`
changent l'image sans clignotement ; `Échap` me rend ma grille là où je
l'avais laissée. (Spec §11.6)

**Dépend de.** Rien.

---

## F2 — Panneau d'informations, en lecture

**Story.** En tant qu'amateur, quand je veux savoir ce que je regarde,
j'appuie sur `I` pour lire titre, artiste, genre, tags et note.

**Particularités.**
- Masqué par défaut. `I` l'ouvre et le ferme ; `Échap` le ferme d'abord, puis
  quitte la vue au second appui. Un seul `Échap` ne doit jamais tout emporter.
- Tiroir latéral droit (320–360 px), filet d'un pixel, fond papier. La zone
  image se rétrécit et se recentre : l'œuvre n'est jamais recouverte.
- Le titre est le seul texte en serif. S'il est vide, on affiche le nom du
  fichier sans extension, en teinte atténuée : on voit que c'est un repli.
- Un champ vide disparaît en lecture. Une colonne de tirets serait du bruit.
- Pas de chemin de fichier, pas de dimensions, pas de date d'ajout : la
  timeline (F7) raconte le temps, pas ce panneau.
- Aucun délai d'ouverture : les métadonnées sont déjà là quand on appuie.

**Critère observable.** J'appuie sur `I`, le panneau glisse, l'image reste
entière et visible ; `Échap` ferme le panneau sans quitter l'œuvre.

**Dépend de.** Lecture des métadonnées (préalable technique incontournable,
non visible). F1 pour l'hôte.

---

## F3 — Favori

**Story.** En tant qu'amateur, je veux marquer une œuvre d'un cœur en un geste,
afin de retrouver ce qui m'a touché.

**Particularités.**
- Grille : au survol seulement, un voile très léger et un cœur fin en coin.
  Clic = bascule. Une œuvre favorite garde son cœur visible, plein, sans
  animation permanente.
- Plein écran : `F` ou double-clic. Retour visuel bref et discret : un
  battement d'opacité, jamais d'échelle ni de rebond.
- Bascule optimiste : le cœur change immédiatement. En cas d'échec d'écriture,
  il revient en arrière et une mention discrète « non enregistré » propose de
  réessayer. Jamais de dialogue modal.
- Valeur écrite dans le fichier : `XMP-xmp:Label = favori`. Retirer le favori
  supprime la valeur ; on n'écrit pas « non favori ».
- Une étiquette préexistante d'une autre provenance est conservée tant qu'on
  ne touche pas au cœur. La basculer l'écrase — cas rare, accepté.
- Aucun compteur de favoris, aucune section dédiée : le filtre (F5) suffit.

**Critère observable.** Je mets un cœur, je ferme l'app, je rouvre le fichier
avec un autre outil : l'étiquette y est. Je retire le cœur : elle a disparu.
(Spec §11.2 et §11.4, partiellement)

**Dépend de.** F1 pour le geste plein écran ; écriture métadonnées.

---

## F4 — Édition des champs

**Story.** En tant qu'amateur, je veux nommer et décrire ce que je regarde,
afin que la collection me ressemble et survive à l'application.

**Particularités.**
- Édition dans le panneau `I`. Écriture immédiate en quittant le champ ou sur
  `Entrée`. Aucun bouton « Enregistrer », aucun état « brouillon ».
- Autocomplétion pour artiste, genre et tags, alimentée par l'existant.
- Tag : chaîne libre, insensible à la casse, sans hiérarchie. `Entrée` valide,
  `Échap` annule la saisie du champ sans fermer le panneau.
- Note : texte libre, multiligne, sans mise en forme.
- Un seul artiste, un seul genre par œuvre.
- Champs touchés, et eux seuls : titre, artiste, genre, tags, note. Toute autre
  métadonnée du fichier est préservée intacte.
- En cas d'échec : indicateur discret sur le champ concerné, action de réessai.
  L'œuvre reste contemplable, rien n'est bloqué.
- Fichier en lecture seule ou volume réseau : les champs restent éditables en
  apparence, l'échec est signalé comme ci-dessus. On ne désactive pas l'app.

**Critère observable.** Je tape un titre, je ferme l'app, j'ouvre le fichier
ailleurs : le titre y est, les autres champs du fichier sont intacts.

**Dépend de.** F2.

---

## F5 — Tri, filtres, recherche

**Story.** En tant qu'amateur, quand la collection grandit, je veux la réduire
à un ensemble qui m'intéresse, afin de contempler une série plutôt qu'un
catalogue.

**Particularités.**
- Tri : date d'ajout (défaut, plus récent d'abord), artiste A→Z, genre, titre,
  aléatoire.
- Filtres combinables : tags (plusieurs), artiste, genre, favoris uniquement.
  OU à l'intérieur d'une catégorie, ET entre catégories.
- Recherche libre sur titre, artiste, genre, tags et note ; insensible à la
  casse et aux accents (un « ete » doit trouver « Été »).
- Les filtres et le tri valent partout : grille, navigation en plein écran,
  timeline, diaporama.
- Menu des artistes, genres et tags avec le nombre d'œuvres de chacun.
- État actif visible discrètement : des puces de filtre en haut, refermables.
  Pas de barre d'outils lourde, pas de tiroir complexe.
- Les filtres ne sont pas persistés entre deux lancements : on rouvre sur la
  collection entière, triée par date.
- La grille se met à jour sans rechargement visible, sans saut de défilement
  inutile.

**Critère observable.** Je filtre par un tag et je trie par artiste : la grille
change instantanément, et la flèche droite en plein écran suit le filtre.
(Spec §11.3)

**Dépend de.** F2 (données lisibles), F3 pour le filtre favoris, F6 pour le tri
par date d'ajout (tri par défaut).

---

## F6 — Index et date d'ajout

**Story.** En tant qu'amateur, je veux savoir quand une œuvre est arrivée dans
ma collection, afin de revoir mes découvertes dans l'ordre du temps.

**Particularités.**
- Date d'ajout = date de création système, repli sur la date de modification.
- Première détection enregistrée par l'app ; si la date système est antérieure,
  c'est elle qui prévaut.
- L'index est un cache assumé : reconstructible en rescannant, supprimable sans
  perte. Aucun écran de maintenance, aucun message de synchronisation.
- Exigence produit, pas technique : un fichier déplacé ou recopié dans le
  dossier ne doit pas produire de doublon visible ni perdre sa date de première
  détection quand c'est raisonnable.
- Aucune date affichée hors timeline. Pas de tri « date de fichier ».

**Critère observable.** Je réorganise deux sous-dossiers, je relance : aucune
œuvre ne change de mois dans la timeline, aucun doublon n'apparaît.

**Dépend de.** Rien, mais précède F5 (tri par défaut) et F7.

---

## F7 — Timeline

**Story.** En tant qu'amateur, je veux parcourir mes découvertes par mois,
afin de me souvenir.

**Particularités.**
- La plus récente en haut, groupes par mois et année, libellé « Novembre 2026 »
  en petites capitales serif.
- Vignettes petites (120–160 px), clic = plein écran.
- Les filtres et le tri actifs s'appliquent ; les mois sans résultat
  disparaissent.
- Accessible depuis la barre du haut, retour à la grille évident.
- Même retenue visuelle que la grille : ni cadre, ni légende sous les vignettes.

**Critère observable.** Je dépose une image, j'ouvre la timeline : elle est en
tête du mois courant. (Spec §11.5, seconde moitié)

**Dépend de.** F6.

---

## F8 — Surveillance du dossier

**Story.** En tant qu'amateur, quand je dépose une image dans mon dossier, je
veux la voir apparaître sans relancer l'application.

**Particularités.**
- Ajout : apparaît en tête de la timeline, à la date du jour.
- Modification externe d'une métadonnée : la grille et le panneau se mettent à
  jour sans confirmation.
- Suppression externe : l'œuvre disparaît, sans message.
- Aucune notification, aucune animation d'arrivée. La grille se recompose en
  silence — c'est la manière de l'app.
- L'app ne déplace, ne renomme et ne supprime jamais un fichier.

**Critère observable.** App ouverte, je glisse une image dans le dossier : elle
apparaît en tête de la timeline en quelques secondes. (Spec §11.5)

**Dépend de.** F6 et F7.

---

## F9 — Diaporama

**Story.** En tant qu'amateur, je veux laisser défiler mes œuvres lentement,
afin de contempler sans geste.

**Particularités.**
- Plein écran, fondu enchaîné lent (1,2 à 1,6 s), aucune interface.
- Durée par œuvre : 5, 10, 20 ou 30 s ; défaut 10 s.
- Source : l'ensemble visible, filtres et tri respectés — par exemple les
  favoris seuls.
- Ordre : tri en cours ou aléatoire.
- `Espace` met en pause et reprend, sans aucun indicateur : l'immobilité est le
  signal.
- `←` / `→` reculent et avancent, `Échap` quitte.
- Le diaporama boucle indéfiniment. À la sortie, on revient à la grille.
- Pas de musique, pas de titre affiché, pas de fin en fondu au noir.

**Critère observable.** Je lance le diaporama : les images se succèdent en
fondu, sans aucune interface ; `Échap` m'arrête. (Spec §11.7)

**Dépend de.** F1 et F5.

---

## F10 — Sélection multiple dans la grille

**Story.** En tant qu'amateur qui range, je veux appliquer un tag ou un artiste
à plusieurs œuvres d'un coup, afin de ne pas répéter le même geste.

**Particularités.**
- Sélection par `Cmd`/`Ctrl` + clic, conformément à la spec. Pas de sélection
  au lasso, pas de case à cocher permanente.
- Actions : ajouter ou retirer un tag, définir un artiste ou un genre. Rien
  d'autre — pas d'édition de note en masse, pas de suppression.
- Barre d'action discrète en bas, visible seulement quand une sélection existe.
- Sélection lisible par un voile léger et un filet intérieur d'un pixel. Pas de
  coche, pas de badge.
- Le geste doit rester excusable : une action de masse ne se déclenche pas par
  simple survol, et l'erreur d'écriture est signalée par lot, avec réessai.

**Critère observable.** Je sélectionne trois œuvres, j'ajoute un tag : les trois
fichiers le portent, les autres métadonnées sont intactes.

**Dépend de.** F4.

---

## F11 — Réglages

**Story.** En tant qu'amateur, je veux régler les quelques paramètres qui
comptent, afin que l'app me ressemble sans me demander de l'administrer.

**Particularités.**
- Dossier source (déjà en place), durée par défaut du diaporama, ordre
  aléatoire oui/non, reconstruction du cache.
- Une seule colonne, pas de sections pliables, pas de sous-onglets.
- Aucune autre option. Pas de thème, pas de raccourcis personnalisables, pas de
  langue, pas de télémétrie.
- La reconstruction du cache est une action explicite, sans explication
  technique dans l'interface.

**Critère observable.** Je change la durée du diaporama, je relance : le
nouveau réglage s'applique.

**Dépend de.** F9.

---

## Ordre de livraison

| Ordre | Feature | Débloque |
| --- | --- | --- |
| 1 | F1 Visionneuse | Le cœur de l'expérience |
| 2 | F2 Panneau lecture | La découverte de sa propre collection |
| 3 | F3 Favori | Le premier geste d'attachement |
| 4 | F4 Édition | La collection devient sienne |
| 5 | F6 Index et date | Le temps |
| 6 | F5 Tri, filtres, recherche | La collection devient navigable |
| 7 | F7 Timeline | Le souvenir |
| 8 | F8 Surveillance | La fluidité du quotidien |
| 9 | F9 Diaporama | La contemplation longue |
| 10 | F10 Sélection multiple | Le rangement |
| 11 | F11 Réglages | Le confort |

F6 précède F5 parce que le tri par défaut est la date d'ajout : sans index, il
n'y a pas de tri par défaut honnête.

---

## Décisions transverses

- **L'œuvre ne se cache jamais.** Le panneau rétrécit la zone image, il ne la
  recouvre pas.
- **Le silence est une interface.** Pas de toast d'arrivée, pas d'indicateur de
  pause, pas d'écran de chargement plein cadre. Les échecs d'écriture font
  exception : ils sont discrets mais visibles, avec réessai.
- **Aucune modal.** Rien ne doit interrompre la contemplation.
- **Le chargement est progressif.** La grille se remplit au fil des miniatures ;
  le rideau « Chargement… » actuel disparaît.
- **Une seule serif**, réservée aux titres d'œuvres et aux libellés de mois.
  Tout le reste en sans-serif.
- **Pas de gras décoratif, pas d'ombre portée, pas de couleur d'accent.** Le
  contraste, l'espace et le rythme font le travail.

---

## Hors périmètre, à refuser poliment

Albums et collections, notation par étoiles, notes en markdown, thème sombre,
tri par couleur ou par dominante, import depuis le web, partage, comptes,
synchronisation, « œuvre du jour », statistiques de collection, recherche
floue par similarité.

Chacune ajoute du bruit sans servir la contemplation.

---

## Points laissés à l'équipe technique

- Stratégie d'identification stable d'un fichier (chemin relatif + taille, ou
  hash) pour la date de première détection.
- Comportement détaillé sur volume réseau et fichiers en lecture seule
  (l'exigence produit est ci-dessus : jamais de blocage).
- Format exact de l'index (JSON ou SQLite), du moment qu'il reste un cache
  reconstructible.
