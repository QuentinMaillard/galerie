# Roadmap produit — Galerie contemplative

Document de pilotage produit. Il décrit l'ordre des fonctionnalités, la valeur
attendue de chacune et les décisions déjà prises. Il ne prescrit aucune
architecture : les choix techniques restent du ressort de `plan` et d'Igor.

Règle de progression : un ticket à la fois, du premier trait à la fusion. On
n'ouvre le suivant qu'une fois celui-ci `Livrée` ou `Refusée`, et jamais avant
que son critère observable ait été constaté à la main.

---

## Où nous en sommes

La coquille existe (F0) : choix du dossier, scan récursif, miniatures en cache,
grille masonry. C'est une antichambre. Le cœur de l'app — une œuvre seule,
silencieuse — reste à construire. L'ordre de livraison suit la valeur ressentie,
pas la commodité technique.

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
| Prête | Story, particularités et critère observable écrits ; le périmètre est clos, rien ne bloque le démarrage. | Le product owner |
| En cours | L'implémentation a commencé. Un seul ticket à la fois. | Qui implémente |
| En pause | L'implémentation est commencée puis suspendue volontairement ; la branche et la synthèse restent en l'état, et un autre ticket peut passer `En cours`. | Qui implémente y entre et en sort |
| À vérifier | L'implémentation est finie ; le critère observable attend d'être constaté à la main par l'utilisateur. Aucun reviewer n'est encore lancé. | Qui implémente y entre ; le product owner en sort |
| Code review | L'utilisateur a validé l'expérience ; le reviewer audite le code, l'implémenteur corrige, la revue se signe. | Le product owner y entre ; la revue close en sort |
| À merge | Revue signée et corrections faites ; dernière vérification humaine avant fusion. | Qui implémente y entre ; le product owner en sort |
| Livrée | Le ticket est fusionné dans `main`, la branche supprimée, le critère constaté sur le tronc. | Le product owner |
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
  global sur `main`. Les tickets concernés stationnent en `Code review` — jamais
  en `À merge`, qui exigerait une revue signée. Le risque assumé : plusieurs
  tickets dans une porte de contrôle au lieu d'un seul.
- **Une seule grammaire d'animation (2026-12-09).** Trois durées de geste —
  120 ms (micro), 200 ms (interface), 280 ms (déplacement) — et une veille à
  700 ms ; deux courbes seulement, `settle` pour ce qui arrive et se déplace,
  `leave` pour ce qui s'efface. Aucun rebond, aucune ombre, aucun mouvement
  décoratif ; `prefers-reduced-motion` ramène toutes les durées à zéro. Détail
  dans [[docs/grammaire-animations.md|la grammaire des animations]]. L'aperçu de
  la voisine est rouvert dans F14 S2 (lot 1) ; le reste de l'application est
  porté par [[F20 — Grammaire des animations]], qui dépend de F14.
- **Passe de tickets du 2026-12-09.** Huit tickets passés `Prête` (F8, F9, F10,
  F11, F12 raccourcis, F14, F16, REF1), les étiquettes couleur du système
  refusées, F15, F18 et F19 laissés `À affiner` : `specs.md` §4 doit accueillir
  « vu en vrai » et le commentaire, EPIC 1 doit définir ses modes, et
  `EPIC - Features IA` doit être écrit. Aucun code touché.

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
