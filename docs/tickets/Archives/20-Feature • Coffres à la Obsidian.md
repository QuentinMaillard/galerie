---
status: Livrée
top_prio: false
depends_on: []
epic: "[[EPIC 1 — Créer des modes différents]]"
branch: feat/coffres
branch_url:
---

# 20-Feature • Coffres à la Obsidian

**Valeur.** Retrouver d'un geste la collection qu'on veut contempler — comme on
prend un carnet sur l'étagère — sans mélanger les dossiers ni refaire le choix à
chaque lancement.

**Vocabulaire.**

- Un **coffre** est un dossier existant, choisi par l'utilisateur, auquel on
  donne un nom. Le dossier est la seule identité ; le nom n'est qu'une étiquette.
- Un seul coffre est ouvert à la fois ; changer de coffre, c'est changer toute
  la galerie, sans redémarrage.
- **Retirer** un coffre, c'est oublier le raccourci : aucun fichier n'est touché,
  et le dossier peut être rouvert plus tard.

## S1 — Ouvrir un dossier comme coffre

**En tant qu'**amateur qui a plusieurs collections, **quand** je lance l'app pour
la première fois, **je veux** désigner le dossier que je contemple, **afin de**
commencer sans configuration ni tutoriel.

**Particularités.**

- Sans coffre connu, l'app affiche un accueil silencieux : une phrase (« Ouvrir
  un dossier pour commencer. ») et un unique bouton « Ouvrir un dossier… ». Pas
  de formulaire, pas de liste vide, pas d'explication.
- Le bouton ouvre le sélecteur de dossier du système. Seuls les dossiers
  existants sont admis : l'app ne crée jamais de dossier.
- Après le choix, le nom du coffre est prérempli avec le nom du dossier et se
  corrige sur place ; un nom vide retombe sur le nom du dossier. Valider ouvre
  le coffre et lance le scan habituel.
- Un dossier déjà connu ne crée pas de doublon : il ouvre le coffre existant.
- Aux lancements suivants, l'app rouvre directement le dernier coffre utilisé,
  sans passage par l'accueil.

**Critère observable.** Je lance l'app sans coffre : elle m'invite à ouvrir un
dossier. Je choisis un dossier, j'accepte le nom proposé : la galerie s'affiche.
Je relance : la galerie s'affiche directement, sans me redemander.

**Dépend de.** Rien.

## S2 — Passer d'un coffre à l'autre

**En tant qu'**amateur qui cultive plusieurs collections, **quand** je veux
regarder une autre collection, **je veux** changer de coffre en un geste, **afin
de** ne pas relancer l'app ni mélanger les dossiers.

**Particularités.**

- Le nom du coffre ouvert se lit au centre de la barre du haut, dans une fonte
  d'affichage ; un clic sur ce titre le rend éditable.
- Une petite icône de coffre, à gauche de l'icône du dossier, déplie la liste
  des coffres connus.
- La liste est un panneau simple ancré sous l'icône : une ligne par coffre, le
  nom en premier, le chemin du dossier en petit dessous, le coffre ouvert signalé
  par un fin trait vertical. Elle se ferme par `Échap` ou un clic ailleurs ; pas
  de voile, pas de modal, pas d'ombre.
- Les lignes se parcourent au clavier (flèches, `Entrée` ouvre) ; les actions
  d'une ligne apparaissent au survol et au focus.
- En pied de liste, « Ouvrir un dossier… » ajoute un coffre, par le même parcours
  qu'en S1.
- Au survol d'une ligne non ouverte, deux actions discrètes : « Renommer »
  (change l'étiquette seule, jamais le dossier) et « Retirer » (oublie le
  coffre, sans confirmation : c'est réversible). Retirer le coffre ouvert le
  referme et ramène l'accueil des coffres.
- La liste est triée par dernière ouverture, la plus récente en haut ; le coffre
  ouvert y figure à sa place.
- Changer de coffre remplace la galerie sans redémarrage : filtres, tri et
  recherche repartent à zéro, la vue revient en haut de grille ; l'index du
  coffre est réutilisé s'il est chaud, rescanné sinon.
- Les noms peuvent se répéter ; le chemin les distingue. Deux coffres sur le
  même dossier n'existent pas : c'est le même coffre.
- Un coffre sans œuvre affiche une ligne calme (« Aucune œuvre dans ce
  coffre »), jamais un écran de chargement.

**Critère observable.** J'ajoute deux dossiers et je nomme chacun ; je passe de
l'un à l'autre : la galerie change sans redémarrage et les filtres sont revenus à
zéro. Je renomme un coffre : le nom change, le dossier non. Je retire le second :
il quitte la liste, ses fichiers sont intacts.

**Dépend de.** Rien.

## S3 — Un coffre qui s'absente

**En tant qu'**amateur dont les images vivent parfois sur un disque amovible,
**quand** le dossier d'un coffre disparaît, **je veux** être averti sans perdre
le reste, **afin de** pouvoir rebrancher ou choisir un autre coffre.

**Particularités.**

- Au lancement, si le dossier du dernier coffre est introuvable (disque
  débranché, volume réseau absent), l'accueil des coffres s'affiche avec, sur la
  ligne du coffre, la mention « Dossier introuvable » et le chemin ; deux
  actions : « Réessayer » et « Choisir un autre coffre ». L'app ne crée jamais
  le dossier manquant.
- Pendant l'utilisation, si le dossier disparaît, la galerie n'est pas vidée d'un
  coup : le changement suit la surveillance du dossier (F8) et une ligne discrète
  près du nom signale l'absence ; au retour du dossier, le scan reprend.
- Un dossier inaccessible ne fait jamais basculer d'autorité vers un autre
  coffre.
- Aucune écriture, aucun déplacement, aucune suppression : la règle de la spec
  ne bouge pas.

**Critère observable.** Je débranche le disque d'un coffre et je relance : l'app
me dit « Dossier introuvable » et propose de réessayer ; je rebranche, je
réessaie, la galerie revient.

**Dépend de.** [[10-Feature • Surveillance du dossier]], livrée, pour le signal en cours
d'utilisation ; le cas du lancement vaut sans elle.

## S4 — Ouvrir le dossier dans le Finder

**En tant qu'**amateur, **quand** je contemple un coffre, **je veux** atteindre
son dossier d'un clic, **afin de** y déposer ou y ranger des images sans le
chercher dans le système.

**Particularités.**

- Un petit bouton discret à droite de « Timeline » : glyphe de dossier et
  infobulle « Afficher le dossier dans le Finder » (« dans l'Explorateur » sous
  Windows). Il révèle le dossier du coffre ouvert, pas une œuvre sélectionnée.
- Inerte quand aucun coffre n'est ouvert ; désactivé, avec la même mention,
  quand le dossier est introuvable.
- Ouvre le gestionnaire de fichiers du système sur le dossier ; ne sélectionne
  aucun fichier, n'écrit rien.

**Critère observable.** Coffre ouvert, je clique le bouton : la fenêtre du
Finder s'ouvre sur le bon dossier. Aucun fichier n'est sélectionné.

**Dépend de.** Rien.

## S5 — Chaque coffre garde son état

**En tant qu'**amateur qui alterne entre collections, **quand** je reviens sur un
coffre, **je veux** retrouver sa galerie comme je l'avais laissée, **afin de** ne
pas repayar le scan ni mes réglages.

**Particularités.**

- Chaque coffre possède son index, ses miniatures et ses réglages : revenir sur
  un coffre retrouve une galerie chaude et ses préférences.
- Les réglages de [[13-Feature • Ajouter la possibilité de réglages]] (durée du diaporama, taille des images)
  s'appliquent au coffre ouvert ; les filtres, le tri et la recherche sont des
  états de session et repartent à zéro au changement.
- Au lancement, l'app rouvre le dernier coffre utilisé.
- La liste des coffres et le cache par coffre vivent hors du dossier source ;
  l'ensemble reste reconstructible. Organisation exacte laissée à `plan`.
- Cette story ne se constate complètement qu'une fois F11 livrée ; d'ici là, elle
  se juge sur la chaleur de l'index et la remise à zéro des filtres.

**Critère observable.** Je passe de A à B puis reviens à A : la galerie de A
réapparaît sans rescan visible, en haut de grille, filtres revenus à zéro.

**Dépend de.** [[13-Feature • Ajouter la possibilité de réglages]] pour la partie préférences ; le reste ne
dépend de rien.

## Hors périmètre

- Aucun sélecteur de mode : les modes arrivent par l'epic, le coffre ne les
  porte pas encore.
- Pas de création de dossier : on n'ouvre que l'existant. La création pourra
  revenir avec le mode « Journal ».
- Pas de coffres imbriqués, pas de coffres réseau imposés, pas de partage, pas
  de synchronisation.
- Pas de plusieurs fenêtres ni de plusieurs coffres ouverts en même temps.
- Pas de migration automatique de l'actuel « dossier source » : sans coffre, le
  premier lancement propose d'ouvrir un dossier, un point c'est tout.
- Pas de réordonnancement manuel de la liste, pas de favoris de coffres, pas de
  vignette de coffre.

## Synthèse de session

- **État** (2026-12-09) : implémentation sur `feat/coffres`, 370 tests, build et typecheck verts, revue indépendante passée ; fusionnée sur `main`.
- **Tranché** : la liste des coffres vit dans `userData/vaults.json` (étiquette et dernière ouverture) ; index et miniatures restent indexés par dossier.
- **Tranché** : le fichier cible est résolu avant l'écriture et porté par la requête ; registre et UI ignorent la réponse d'un coffre remplacé, aucune écriture croisée possible.
- **Tranché** : l'index chaud conserve les dimensions validées par taille et mtime (jamais 0×0), avec une table construite une fois par scan ; revenir sur un coffre ne redécode plus chaque image avec sharp.
- **Tranché** : `config.ts` et l'ancien « dossier source » supprimés sans migration ; import de `library/imageEntries.ts` corrigé et watcher tolérant aux racines absentes.
- **Tranché** : un dossier disparu en cours d'usage est signalé par F8 sans basculer d'autorité ; au lancement, accueil avec « Réessayer » et « Choisir un autre coffre ».
- **Tranché** : le nom du coffre est un titre au centre, dans la fonte d'affichage Fraunces (26 px), éditable sur place (Entrée ou sortie du champ valide, Échap annule) ; l'icône de coffre à droite ouvre la liste.
- **Tranché** : transitions d'écran génériques (`screenTransition`) réutilisables ; tous les boutons iconiques portent `aria-label` et `title`.
- **Ouvert** : F11 (réglages du coffre ouvert) n'est pas livrée ; vignettes et favoris de coffres restent hors périmètre.
- **Ensuite** : constater sur `main` l'ouverture, le changement et le retrait d'un coffre, puis attaquer F23 séparément.
