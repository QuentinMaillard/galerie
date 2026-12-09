# Roadmap produit — Galerie contemplative

Document de pilotage produit. Il décrit l'ordre des fonctionnalités, la valeur
attendue de chacune et les décisions déjà prises. Il ne prescrit aucune
architecture : les choix techniques restent du ressort de `plan` et d'Igor.

Règle de progression : un ticket à la fois, du premier trait à la fusion. On
n'ouvre le suivant qu'une fois celui-ci `Livrée` ou `Refusée`, et jamais avant
que sa liste `## À vérifier` ait été suivie à la main.

---

## Où nous en sommes

La coquille et le cœur sont en place : dossier source, scan, index, grille,
visionneuse, panneau, favori, édition des champs, tri/filtres/recherche,
animations et navigation. Sont livrés, dans l'ordre des identifiants : 1 à 8,
10 à 12, 14, 16 à 20, 22, 24 à 26. Les coffres, la surveillance du dossier, le
diaporama, la sélection multiple, les raccourcis, les deux champs de plus, la
grammaire des animations, le balayage, le feuilletage et les dossiers-lieux sont
donc dans le tronc.

Le travail vivant tient en cinq tickets : 13 (Réglages) et 28 (Onglets et vues)
à affiner, 21 (Enrichissement assisté) à affiner, 27 (Champs en tags préfixés)
à affiner, 29 (Version haute qualité en ligne) à affiner ; 23 (Audit et refacto
bornés) est prêt et attend qu'aucune feature ne soit `En cours`. Les refus sont
conservés et archivés : 9 (Timeline, fusionnée dans 7), 15 (Étiquettes du
système) et 30 (Thème d'apparence).

L'ordre de livraison suit la valeur ressentie, pas la commodité technique.

---

## Pilotage

Un ticket, un fichier : `docs/tickets/<ID>-<Type> • <nom>.md`. Ses stories
vivent à l'intérieur, les unes sous les autres, au format de
`docs/templates/story.md`. Le frontmatter de ce fichier est le seul contrat que
l'outil lit.

L'identifiant est un entier attribué une fois, dans l'ordre de création, à
partir de 1, sans trou et sans réutilisation. Il ne change jamais, même si
l'ordre de livraison change ; un ticket livré garde son ID dans l'archive. Le
type du nom prend une majuscule (`Feature`, `Doc`, `Gestion`, `Bug`, `Refacto`) ;
le frontmatter ne le répète pas.

Le type, porté par le nom, dit la nature du ticket : `feature` (une capacité
visible de l'app), `doc` (specs, documentation, workflow, modèles, skills,
agents), `gestion` (tenue du projet : tickets, epics, kanban, roadmap,
livraisons), `bug`, `refacto`. Le parcours ne change pas selon le type ; seul le
regard qu'on porte sur le critère observable diffère.

La propriété `top_prio` est une case à cocher : cochée, elle signale le ticket à
regarder en premier. Elle n'ordonne pas la livraison et ne renumérote rien ;
le tableau la lit comme un accent.

Les tickets existants ont été renumérotés une fois, dans l'ordre de livraison,
lors de la passe du 2026-12-10. Cette renumérotation ne se rejoue pas.

Le tableau de bord est [[docs/tickets.base|le tableau des tickets]]. La vue
« Tableau » est un kanban groupé par la propriété `status` : une carte par
ticket, une colonne par état. Déplacer une carte d'une colonne à l'autre
réécrit ce `status` — c'est tout le pilotage. La vue « Tous les tickets »
donne les mêmes tickets en table, les `top_prio` en tête.

Les intentions plus larges vivent à part : un epic, un fichier dans
`docs/epics/`, un tableau dans [[docs/epics.base|le tableau des epics]] avec
quatre colonnes — `Backlog`, `Next up`, `En cours`, `Livrée`. Un ticket
désigne son epic par la propriété `epic`, et le fichier de l'epic affiche en
retour la liste des tickets qui le mentionnent. Le lien ne descend jamais de
l'epic vers le ticket : un ticket sans epic est parfaitement admissible.

Un epic déclare aussi ses dépendances dans `depends_on`, sous forme de liens
Obsidian vers les epics amont. Une dépendance d'epic dit l'ordre des intentions,
pas l'ordre des tickets : EPIC 1 attend le socle d'EPIC 0, EPIC 3 attend les
vues d'EPIC 4.

`depends_on` et `epic` portent des liens Obsidian, jamais des identifiants nus :
c'est le seul moyen qu'une dépendance se lise d'un clic et que le tableau
affiche une cible.

Les états, dans l'ordre où ils s'enchaînent :

| État | Ce qu'il affirme | Qui le déplace |
| --- | --- | --- |
| Backlog | L'idée existe ; la story n'est pas tranchée. | Le product owner |
| Next up | Story, particularités, critère observable et section `## À vérifier` écrits ; le périmètre est clos, rien ne bloque le démarrage. | Le product owner |
| En cours | L'implémentation a commencé. Un seul ticket à la fois. | Qui implémente |
| En pause | L'implémentation est commencée puis suspendue volontairement ; la branche et la synthèse restent en l'état, et un autre ticket peut passer `En cours`. | Qui implémente y entre et en sort |
| À vérifier | L'implémentation est finie ; la liste `## À vérifier` attend d'être suivie à la main par l'utilisateur. Aucun reviewer n'est encore lancé. | Qui implémente y entre ; le product owner en sort |
| À review | L'utilisateur a validé l'expérience ; le ticket attend la revue technique, qui ne se déclenche que sur demande explicite de l'utilisateur. | Le product owner y entre ; la revue close en sort |
| À merge | Revue signée et corrections faites ; dernière vérification humaine avant fusion. | Qui implémente y entre ; le product owner en sort |
| Livrée | Le ticket est fusionné dans `main`, la branche supprimée, la liste `## À vérifier` constatée sur le tronc et l'état `docs/` commité ; le fichier est archivé. | Le product owner |
| Refusée | Hors périmètre, ou idée écartée. On garde la trace, puis le fichier est archivé dans la même foulée. | Le product owner |

Le *pourquoi* de chaque porte, et ce qu'on y fait, sont décrits dans
[[docs/workflow.md|le workflow produit]]. En résumé : le produit juge avant la
technique, le reviewer n'est jamais lancé automatiquement, et rien n'est
`Livrée` avant d'être fusionné.

Tenue du tableau :

- La colonne `None`, à la fin, recueille les tickets dont le `status` manque ou
  est mal orthographié. Elle doit rester vide : c'est le seul signal d'alarme du
  dispositif.
- Les valeurs de `status` sont les colonnes elles-mêmes. On ne les renomme pas à
  la légère : on les choisit dans `groupOrder` de `docs/tickets.base`.
- Un ticket refusé ne se supprime pas. Il passe `Refusée` et rejoint
  `Archives/`, pour que le refus ne se rediscute pas tous les trois mois.
- Un ticket livré ne se rouvre pas sans story nouvelle : on crée un ticket
  suivant, avec son propre ID.
- Chaque ticket porte une section `## À vérifier` : les gestes et constats qui le
  valident. Elle est remplie à `Next up`, suivie à `À vérifier`, et ses cases sont
  cochées au constat.
- À la livraison, un commit dédié enregistre `docs/` sur `main`, sans fichier de
  code : le pilotage garde la trace de l'état livré. `.obsidian/` reste local.

L'ordre de livraison n'est plus une propriété : il se décide à la lecture du
tableau. Les IDs restent dans les noms, `top_prio` signale l'urgence, et le tri
alphabétique n'est qu'un confort de lecture.

Le tableau ne montre que le travail vivant : une fois `Livrée` ou `Refusée`, le
fichier rejoint automatiquement `docs/tickets/Archives/` dans la même foulée que
la transition et quitte le kanban. L'archivage n'est jamais une tâche séparée ;
un refus se rouvre depuis l'archive, avec une story nouvelle.

Le détail d'un ticket ne s'écrit plus ici, mais dans son fichier. Modèles :
`docs/templates/ticket.md` (squelette et frontmatter), `docs/templates/story.md`
(une story à insérer dans un fichier de ticket).

Chaque fichier de ticket se referme sur une `## Synthèse de session` : le
distillat de la dernière compression, daté, dix lignes au plus. C'est la mémoire
du dossier. Un agent qui reprend après un `clear` n'a besoin que de ce
paragraphe et de la story ; tout le reste du fil peut s'oublier sans dommage.

---

## Décisions transverses

- **L'œuvre ne se cache jamais.** Le panneau rétrécit la zone image, il ne la
  recouvre pas.
- **Le silence est une interface.** Pas de toast d'arrivée, pas d'indicateur de
  pause, pas d'écran de chargement plein cadre. Les échecs d'écriture font
  exception : ils sont discrets mais visibles, avec réessai.
- **La vérification vit dans le ticket (2026-12-09).** Chaque ticket porte
  `## À vérifier` : des gestes et des constats, cochés au constat. Le critère
  observable dit la promesse ; la liste dit comment la constater.
- **La livraison fige le pilotage (2026-12-09, ajusté le 2026-12-10).** Un
  ticket passé `Livrée` est archivé dans la même foulée et laisse un commit dédié
  de `docs/` sur `main`, sans fichier de code. `.obsidian/` n'est plus versionné :
  il est ignoré et reste local.
- **Aucune modal.** Rien ne doit interrompre la contemplation.
- **File as database.** Le fichier image est la base : les métadonnées standard
  XMP/IPTC/EXIF suffisent à retrouver l'état après copie ou déplacement. Le
  favori utilise `XMP-xmp:Marked`, jamais les étiquettes couleur du système.
- **Le chargement est progressif.** La grille se remplit au fil des miniatures ;
  le rideau « Chargement… » actuel disparaît.
- **Une seule serif**, réservée aux titres d'œuvres et aux libellés de mois.
  Tout le reste en sans-serif.
- **Pas de gras décoratif, pas d'ombre portée, pas de couleur d'accent.** Le
  contraste, l'espace et le rythme font le travail.
- **La mémoire est un fichier, pas un chat.** Toute compression laisse son
  distillat dans le fichier du ticket concerné, sous `## Synthèse de session` ;
  un arbitrage transverse se range ici même. On ne compte jamais sur
  l'historique de conversation pour retrouver une décision.
- **Le produit juge avant la technique.** Le critère observable se constate à
  `À vérifier`, par l'utilisateur ; le reviewer n'entre qu'ensuite, en
  `À review`, et seulement sur demande explicite. On ne dépense pas une revue
  sur une expérience non validée, et rien n'est `Livrée` avant d'être fusionné. Le détail des portes est dans
  [[docs/workflow.md|le workflow produit]].
- **Revue groupée du 2026-12-09.** Décision utilisateur : la revue de code
  n'est pas faite ticket par ticket, mais en une passe juste avant le merge
  global sur `main`. Les tickets concernés stationnent en `À review` tant que
  la revue n'est pas demandée puis signée — jamais en `À merge` avant elle. Le
  risque assumé : plusieurs tickets dans une porte de contrôle au lieu d'un seul.
- **Revue groupée signée (2026-12-09).** Les quatre tickets de `feat/features-pretes`
  — 10, 11, 12, 17 — passent en `À merge` : une passe unique, aucune réserve
  bloquante, 349 tests et build verts jusqu'à `1573754`. Deux réserves non
  bloquantes sur les favoris sont consignées dans 12, sans ticket tant qu'aucun
  symptôme n'est constaté à la main.
- **Une seule grammaire d'animation (2026-12-09).** Trois durées de geste —
  120 ms (micro), 200 ms (interface), 280 ms (déplacement) — et une veille à
  700 ms ; deux courbes seulement, `settle` pour ce qui arrive et se déplace,
  `leave` pour ce qui s'efface. Aucun rebond, aucune ombre, aucun mouvement
  décoratif ; `prefers-reduced-motion` ramène toutes les durées à zéro. Détail
  dans [[docs/grammaire-animations.md|la grammaire des animations]]. L'aperçu de
  la voisine est rouvert dans 16 S2 (lot 1) ; le reste de l'application est
  porté par [[22-Feature • Grammaire des animations]], qui dépend de 16.
- **La branche se lit dans le ticket (2026-12-09).** Le frontmatter porte
  `branch` (nom de la branche courte, `<type>/<slug>`) et `branch_url` (lien
  GitHub `https://github.com/QuentinMaillard/galerie/tree/<branch>`, rempli dès
  la poussée). Un ticket `En cours` ou au-delà a sa branche inscrite ; le nom
  survit à la suppression de la branche, le lien non, et `branch_url` se vide à
  `Livrée`.
- **Passe de tickets du 2026-12-09.** Huit tickets passés `Next up` (10, 11, 12,
  13, 14, 16, 18, 23), les étiquettes couleur du système refusées, 17, 20 et 21
  laissés `Backlog` : `specs.md` §4 doit accueillir « vu en vrai » et le
  commentaire, EPIC 1 doit définir ses modes, et EPIC 6 doit être écrit. Aucun
  code touché.
- **Deux champs de plus (2026-12-09).** « Vu en vrai » n'a pas de booléen XMP
  standard distinct de `Marked` : il s'écrit comme le mot-clé réservé `Vu en
  vrai` dans `XMP-dc:Subject` et `IPTC:Keywords`, et apparaît donc dans les tags
  et la recherche. Le commentaire s'écrit dans `XMP-dc:Description`. `specs.md`
  §4 les accueille ; le préalable du ticket est levé, et 17 est `Next up`.
- **Diaporama (2026-12-09).** Il se lance depuis la visionneuse par `Espace`,
  qui le quitte ensuite comme `Échap`, en laissant la visionneuse ouverte ; les
  flèches changent d'œuvre. Le fond devient gris
  foncé et la durée par défaut est de 3,5 s, remplaçable par les réglages que
  13 exposera ; l'ordre suit le tri en cours, y compris le tri aléatoire, sans
  tirage propre. Le passage est un fondu de 1,5 s, seule exception assumée à la
  grammaire des animations, consignée dans `docs/grammaire-animations.md`.
  Aucun bouton de lancement : le geste est la porte.

- **Coffres découplés des modes (2026-12-09).** Un coffre est un dossier existant
  et nommé ; on n'en ouvre qu'un, on en change sans redémarrer, et retirer un
  coffre n'oublie que le raccourci. Le mode est une propriété future du coffre,
  mais 20 ne livre que « Galerie » et n'affiche aucun sélecteur : elle n'attend
  plus EPIC 1. `specs.md` §3, §6.1, §9 et §11 parlent désormais de coffres ;
  13 règle le coffre ouvert, pas un « dossier source » global.
- **Les dossiers sont des lieux (2026-12-09).** Un sous-dossier ne devient ni un
  album ni un tag : il se lit comme un filtre de lieu (le dossier et ses
  descendants), et peut suggérer un artiste ou un mouvement dans le panneau
  d'informations, jamais l'écrire seul. Aucune métadonnée n'est dérivée de
  l'arborescence ; renommer un dossier suit au rescan. 26 porte la règle.
- **Identifiant, type et archive (2026-12-10).** Chaque ticket est nommé
  `<ID>-<Type> • <Nom>` ; l'ID est attribué une fois, dans l'ordre de création,
  et ne se réutilise pas. Les types `doc` et `gestion` remplacent `management` :
  `doc` écrit la référence, `gestion` tient le projet. Un ticket `Livrée` ou
  `Refusée` est archivé dans la même foulée que sa transition ; l'archivage
  n'est jamais une tâche séparée. `.obsidian/` est ignoré par git et retiré du
  dépôt : seul `docs/` fige le pilotage.
- **La revue attend d'être demandée (2026-12-10).** `Code review` devient
  `À review` : le ticket y entre dès que la vérification humaine est complète,
  mais la revue technique ne se déclenche que sur demande explicite de
  l'utilisateur. Un ticket qui stationne en `À review` est prêt, pas en retard.
  Si la demande survient alors qu'une case de `## À vérifier` reste vide, le
  product-owner signale le warning, nomme la case et ne lance pas le reviewer.
- **Passe de structure du 2026-12-10.** Les tickets ont été renumérotés une
  fois, dans l'ordre de livraison ; les epics ont reçu leur `depends_on` et deux
  intentions nouvelles sont nées : EPIC 4 (Vues et modules) et EPIC 5 (Le web
  comme ressource). EPIC 6 remplace le fichier vide « Features IA ».
- **Le thème n'est pas une apparence (2026-12-10).** 30 est refusé : le papier,
  le contraste et le rythme sont l'identité de l'app, pas une préférence. Un
  thème sombre ou une palette alternative rouvrirait la porte au décor.
- **Le web ne remplace pas l'œuvre (2026-12-10).** Chercher une version haute
  qualité en ligne (29) est admis comme une aide à la contemplation, jamais
  comme un import libre : rien ne s'écrit sans confirmation, rien ne remplace
  le fichier source, et la suggestion s'affiche dans le panneau, pas dans une
  modale.

---

## Hors périmètre, à refuser poliment

Albums et collections, notation par étoiles, thème sombre ou palette
d'apparence, tri par couleur ou par dominante, import libre depuis le web,
partage, comptes, synchronisation, « œuvre du jour », statistiques de
collection, recherche floue par similarité. La recherche d'une version haute
qualité d'une œuvre déjà présente (29) n'est pas un import libre : elle reste
une suggestion validée, dans le panneau.

Chacune ajoute du bruit sans servir la contemplation. Une idée hors périmètre
qui revient avec insistance mérite son fichier de ticket, `status: Refusée` :
le refus cesse alors d'être une conversation.

---

## Points laissés à l'équipe technique

- Stratégie d'identification stable d'un fichier (chemin relatif + taille, ou
  hash) pour la date de première détection.
- Comportement détaillé sur volume réseau et fichiers en lecture seule
  (l'exigence produit est ci-dessus : jamais de blocage).
- Format exact de l'index (JSON ou SQLite), du moment qu'il reste un cache
  reconstructible.
- Sort de la propriété `depends_on` : simple lecture pour l'instant, sans
  vérification automatique de cohérence. Elle porte un lien Obsidian, comme
  `epic`.
