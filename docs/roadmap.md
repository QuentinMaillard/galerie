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
animations et navigation. F8 (surveillance du dossier), F9 (diaporama), F10
(sélection multiple), F12 (feuille des raccourcis), F15 (deux champs de plus) et
F18 (coffres à la Obsidian) sont livrées ; F11 (Réglages) reste à affiner. F23
(Dossiers comme lieux) est `À vérifier`.
L'ordre de livraison suit la valeur ressentie, pas la commodité technique.

---

## Pilotage

Un ticket, un fichier : `docs/tickets/F<n> — <nom>.md`. Ses stories vivent à
l'intérieur, les unes sous les autres, au format de `docs/templates/story.md`.
Le frontmatter de ce fichier est le seul contrat que l'outil lit.

Chaque ticket porte un `type` : `feature` (une capacité de l'app), `management`
(outillage, documentation, décisions), `bug`, `refacto`, `other`. Le parcours ne
change pas selon le type ; seul le regard qu'on porte sur le critère observable
diffère.

Le tableau de bord est [[docs/tickets.base|le tableau des tickets]]. La vue
« Tableau » est un kanban groupé par la propriété `status` : une carte par
ticket, une colonne par état. Déplacer une carte d'une colonne à l'autre
réécrit ce `status` — c'est tout le pilotage. La vue « Ordre de livraison »
donne les mêmes tickets en table, triées par `order`.

Les intentions plus larges vivent à part : un epic, un fichier dans
`docs/epics/`, un tableau dans [[docs/epics.base|le tableau des epics]] avec
quatre colonnes — `À affiner`, `Prête`, `En cours`, `Livrée`. Un ticket
désigne son epic par la propriété `epic`, et le fichier de l'epic affiche en
retour la liste des tickets qui le mentionnent. Le lien ne descend jamais de
l'epic vers le ticket : un ticket sans epic est parfaitement admissible.

`depends_on` et `epic` portent des liens Obsidian, jamais des identifiants nus :
c'est le seul moyen qu'une dépendance se lise d'un clic et que le tableau
affiche une cible.

Les états, dans l'ordre où ils s'enchaînent :

| État | Ce qu'il affirme | Qui le déplace |
| --- | --- | --- |
| À affiner | L'idée existe ; la story n'est pas tranchée. | Le product owner |
| Prête | Story, particularités, critère observable et section `## À vérifier` écrits ; le périmètre est clos, rien ne bloque le démarrage. | Le product owner |
| En cours | L'implémentation a commencé. Un seul ticket à la fois. | Qui implémente |
| En pause | L'implémentation est commencée puis suspendue volontairement ; la branche et la synthèse restent en l'état, et un autre ticket peut passer `En cours`. | Qui implémente y entre et en sort |
| À vérifier | L'implémentation est finie ; la liste `## À vérifier` attend d'être suivie à la main par l'utilisateur. Aucun reviewer n'est encore lancé. | Qui implémente y entre ; le product owner en sort |
| Code review | L'utilisateur a validé l'expérience ; le reviewer audite le code, l'implémenteur corrige, la revue se signe. | Le product owner y entre ; la revue close en sort |
| À merge | Revue signée et corrections faites ; dernière vérification humaine avant fusion. | Qui implémente y entre ; le product owner en sort |
| Livrée | Le ticket est fusionné dans `main`, la branche supprimée, la liste `## À vérifier` constatée sur le tronc et l'état `.obsidian/` + `docs/` commité. | Le product owner |
| Refusée | Hors périmètre, ou idée écartée. On garde la trace. | Le product owner |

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
- Un ticket refusé ne se supprime pas. Il se range dans `Refusée`, pour que
  le refus ne se rediscute pas tous les trois mois.
- Un ticket livré ne se rouvre pas sans story nouvelle : on crée un ticket
  suivant, avec son propre `order`.
- Chaque ticket porte une section `## À vérifier` : les gestes et constats qui le
  valident. Elle est remplie à `Prête`, suivie à `À vérifier`, et ses cases sont
  cochées au constat.
- À la livraison, un commit dédié enregistre `.obsidian/` et `docs/` sur `main`,
  sans fichier de code : le pilotage garde la trace de l'état livré.

L'ordre de livraison est porté par `order`, non par l'ordre alphabétique des
fichiers : F6 précède F5 parce que le tri par défaut est la date d'ajout — sans
index, il n'y a pas de tri par défaut honnête.

Le tableau ne montre que le travail vivant : une fois `Livrée`, le fichier du
ticket passe dans `docs/tickets/Archives/` et quitte le kanban. Le refus, lui,
reste en place — un refus archivé se rediscute.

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
- **La livraison fige le pilotage (2026-12-09).** Un ticket passé `Livrée` laisse
  un commit dédié de `.obsidian/` et `docs/` sur `main`, sans fichier de code.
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
  `Code review`. On ne dépense pas une revue sur une expérience non validée, et
  rien n'est `Livrée` avant d'être fusionnée. Le détail des portes est dans
  [[docs/workflow.md|le workflow produit]].
- **Revue groupée du 2026-12-09.** Décision utilisateur : la revue de code
  n'est pas faite ticket par ticket, mais en une passe juste avant le merge
  global sur `main`. Les tickets concernés stationnent en `Code review` tant que
  la revue n'est pas signée — jamais en `À merge` avant elle. Le risque assumé :
  plusieurs tickets dans une porte de contrôle au lieu d'un seul.
- **Revue groupée signée (2026-12-09).** Les quatre tickets de `feat/features-pretes`
  — F8, F9, F10, F15 — passent en `À merge` : une passe unique, aucune réserve
  bloquante, 349 tests et build verts jusqu'à `1573754`. Deux réserves non
  bloquantes sur les favoris sont consignées dans F10, sans ticket tant qu'aucun
  symptôme n'est constaté à la main.
- **Une seule grammaire d'animation (2026-12-09).** Trois durées de geste —
  120 ms (micro), 200 ms (interface), 280 ms (déplacement) — et une veille à
  700 ms ; deux courbes seulement, `settle` pour ce qui arrive et se déplace,
  `leave` pour ce qui s'efface. Aucun rebond, aucune ombre, aucun mouvement
  décoratif ; `prefers-reduced-motion` ramène toutes les durées à zéro. Détail
  dans [[docs/grammaire-animations.md|la grammaire des animations]]. L'aperçu de
  la voisine est rouvert dans F14 S2 (lot 1) ; le reste de l'application est
  porté par [[F20 — Grammaire des animations]], qui dépend de F14.
- **La branche se lit dans le ticket (2026-12-09).** Le frontmatter porte
  `branch` (nom de la branche courte, `<type>/<slug>`) et `branch_url` (lien
  GitHub `https://github.com/QuentinMaillard/galerie/tree/<branch>`, rempli dès
  la poussée). Un ticket `En cours` ou au-delà a sa branche inscrite ; le nom
  survit à la suppression de la branche, le lien non, et `branch_url` se vide à
  `Livrée`.
- **Passe de tickets du 2026-12-09.** Huit tickets passés `Prête` (F8, F9, F10,
  F11, F12 raccourcis, F14, F16, REF1), les étiquettes couleur du système
  refusées, F15, F18 et F19 laissés `À affiner` : `specs.md` §4 doit accueillir
  « vu en vrai » et le commentaire, EPIC 1 doit définir ses modes, et
  `EPIC - Features IA` doit être écrit. Aucun code touché.
- **Deux champs de plus (2026-12-09).** « Vu en vrai » n'a pas de booléen XMP
  standard distinct de `Marked` : il s'écrit comme le mot-clé réservé `Vu en
  vrai` dans `XMP-dc:Subject` et `IPTC:Keywords`, et apparaît donc dans les tags
  et la recherche. Le commentaire s'écrit dans `XMP-dc:Description`. `specs.md`
  §4 les accueille ; le préalable du ticket est levé, et F15 est `Prête`.
- **Diaporama (2026-12-09).** Il se lance depuis la visionneuse par `Espace`,
  qui le quitte ensuite comme `Échap`, en laissant la visionneuse ouverte ; les
  flèches changent d'œuvre. Le fond devient gris
  foncé et la durée par défaut est de 3,5 s, remplaçable par les réglages que
  F11 exposera ; l'ordre suit le tri en cours, y compris le tri aléatoire, sans
  tirage propre. Le passage est un fondu de 1,5 s, seule exception assumée à la
  grammaire des animations, consignée dans `docs/grammaire-animations.md`.
  Aucun bouton de lancement : le geste est la porte.

- **Coffres découplés des modes (2026-12-09).** Un coffre est un dossier existant
  et nommé ; on n'en ouvre qu'un, on en change sans redémarrer, et retirer un
  coffre n'oublie que le raccourci. Le mode est une propriété future du coffre,
  mais F18 ne livre que « Galerie » et n'affiche aucun sélecteur : elle n'attend
  plus EPIC 1. `specs.md` §3, §6.1, §9 et §11 parlent désormais de coffres ;
  F11 règle le coffre ouvert, pas un « dossier source » global.
- **Les dossiers sont des lieux (2026-12-09).** Un sous-dossier ne devient ni un
  album ni un tag : il se lit comme un filtre de lieu (le dossier et ses
  descendants), et peut suggérer un artiste ou un mouvement dans le panneau
  d'informations, jamais l'écrire seul. Aucune métadonnée n'est dérivée de
  l'arborescence ; renommer un dossier suit au rescan. F23 porte la règle.

---

## Hors périmètre, à refuser poliment

Albums et collections, notation par étoiles, thème sombre,
tri par couleur ou par dominante, import depuis le web, partage, comptes,
synchronisation, « œuvre du jour », statistiques de collection, recherche
floue par similarité.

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
