# Workflow produit — du désir à l'œuvre livrée

Ce document est la référence du parcours d'un ticket. `AGENTS.md` en donne la
règle opératoire ; ici, on dit *pourquoi* chaque porte existe et *ce qu'on y
fait*. Les noms d'état sont ceux de `docs/tickets.base` : ce sont des contrats,
pas des humeurs.

Un ticket est l'unité de travail : une feature, un bug, un refacto, une tâche de
documentation ou de gestion. Le type, porté par le nom du fichier, dit lequel ;
le parcours, lui, est le même pour tous.

## La ligne

```
Backlog → Next up → En cours → À vérifier → À review → À merge → Livrée
                          ↕
                      En pause
```

`Refusée` vit hors de la ligne : c'est une archive, pas une étape. `En pause`
n'est pas une porte non plus : c'est une parenthèse entre `En cours` et
`À vérifier`, quand une implémentation commencée doit attendre.

Un ticket ne saute aucune porte. Un retour en arrière le ramène à `En cours` ;
il repasse ensuite par les portes qu'il avait franchies.

## L'identité d'un ticket

Le nom du fichier porte l'identité : `<ID>-<Type> • <Nom>`, par exemple
`13-Feature • Réglages`. L'ID est un entier attribué une seule fois, dans
l'ordre de création, à partir de 1, sans trou et sans réutilisation. Il ne
change jamais, même si le travail avance ; un ticket livré garde son ID dans
l'archive. Le type du nom prend une majuscule (`Feature`, `Doc`, `Gestion`,
`Bug`, `Refacto`) ; il n'est pas répété dans le frontmatter.

La propriété `top_prio` est une case à cocher : cochée, elle signale le ticket
à regarder en premier. Elle ne remplace pas un ordre de livraison et ne
renumérote rien ; le tableau la lit comme un accent, pas comme une hiérarchie.
Aucune propriété `order` ni `spec` ne double le nom ou la spécification.

Les tickets existants ont été renumérotés une fois, dans l'ordre de livraison,
lors de la passe du 2026-12-10. Cette renumérotation ne se rejoue pas.

## Les types

Le type ne change pas le parcours, il dit seulement de quelle nature est le
travail :

- `feature` — une capacité de l'app, visible de l'amateur ;
- `doc` — tout ce qui écrit la référence : `specs.md`, la documentation produit,
  le workflow, les modèles, les skills et les agents ;
- `gestion` — la tenue du projet : tickets, epics, kanban, pilotage, branches,
  livraisons ;
- `bug` — un écart entre ce qui est écrit et ce qui se passe ;
- `refacto` — un travail sans effet observable voulu.

Un `bug` et un `refacto` n'ouvrent pas forcément une porte `À vérifier` longue :
le critère observable d'un bug est la reproduction qui cesse, celui d'un refacto
est l'absence de changement. Mais ils gardent le même tableau, le même
frontmatter et la même synthèse.

Le type `doc` n'est pas une sous-catégorie de `gestion` : la documentation dit
ce que l'app doit être, la gestion dit où en est le projet. Un ticket qui touche
`specs.md` est `doc` ; un ticket qui range le kanban est `gestion`.

## Pourquoi deux portes après l'implémentation

L'ancienne chaîne menait d'`En cours` à `À vérifier`, puis directement à
`Livrée` après constat manuel. Elle confondait trois jugements distincts :

1. **Le jugement produit** — l'œuvre fait-elle ce que l'amateur attend ? Il se
   porte à `À vérifier`, à l'œil, dans l'app, avant toute considération de code.
2. **Le jugement technique** — ce code mérite-t-il de rester ? Il se porte en
   `À review`, par un regard indépendant, et seulement sur une expérience
   déjà validée, une liste `## À vérifier` entièrement cochée, et demande
   explicite de l'utilisateur.
3. **L'acte irréversible** — la fusion dans `main`. Il se prépare en `À merge`,
   puis se constate en `Livrée`.

La raison est simple : on ne dépense pas une revue sur un ticket dont
l'expérience n'a pas encore convaincu, et on ne fusionne pas sur la foi d'une
seule revue. Chaque porte a son propriétaire et sa question.

## Les épics

Un epic est une intention large — un mode de l'app, une extension — qui
regroupe plusieurs tickets sans se confondre avec eux. Il vit dans
`docs/epics/`, avec son propre tableau (`docs/epics.base`) et quatre colonnes
seulement : `Backlog`, `Next up`, `En cours`, `Livrée`. Un epic n'a ni `En
pause` ni `À review` : on ne revoit pas une intention, on la constate
lorsque ses tickets sont livrés.

Un epic déclare ses dépendances dans `depends_on`, sous forme de liens Obsidian
vers les epics amont. Une dépendance d'epic dit l'ordre des intentions, pas
l'ordre des tickets : EPIC 1 ne s'ouvre pas avant que le socle d'EPIC 0 tienne,
et EPIC 3 ne s'ouvre pas avant que les vues d'EPIC 4 existent. La dépendance se
lit dans le frontmatter et se répète dans le « Dépend de. » de la description.

Le lien va du ticket vers l'epic, jamais l'inverse : le frontmatter du ticket
porte `epic: "[[EPIC 1 — Créer des modes différents]]"`, et le fichier de
l'epic affiche, sous sa description, la liste des tickets qui le mentionnent.
Un epic n'est donc pas un dossier de tickets : c'est une vue produit posée sur
eux. Cette vue-là regarde aussi l'archive : un ticket livré quitte le kanban,
pas le récit de son epic.

## Les états, un par un

### Backlog — *l'idée mérite-t-elle une story ?*

On écrit la valeur du point de vue de l'amateur, les particularités d'interface,
le critère observable. On tranche surtout ce qui n'entre pas dans le périmètre.
Tant que ces trois choses ne tiennent pas ensemble, le ticket n'est pas prêt.

À chaque story créée, on regarde les autres tickets non livrés : si l'un d'eux
conditionne celui-ci — son code, son fichier, son interface — la dépendance
s'écrit dans `depends_on` du frontmatter et dans le « Dépend de. » de la story,
toujours sous forme de lien Obsidian
(`[[5-Feature • Édition des champs]]`). Une dépendance qui n'est écrite nulle
part se redécouvre trop tard ; une dépendance écrite en identifiant nu ne se
clique pas.

### Next up — *peut-on commencer sans se tromper ?*

Avant d'ouvrir cette porte, le product-owner vérifie la Definition of Ready. Il
ne réécrit plus le ticket entier : il complète ce qui manque et laisse intact ce
qui est déjà clair. La passe reste obligatoire, mais elle est proportionnée.

La Definition of Ready tient en cinq lignes :

- la valeur, en une phrase ;
- la story, en une phrase ;
- le critère observable, en une phrase ;
- une liste `## À vérifier` de trois à sept cases ;
- les dépendances et le hors-périmètre, nommés.

Un ticket qui satisfait ces cinq lignes est prêt, même s'il n'a pas été réécrit
au format long. Un ticket qui en manque une redescend en `Backlog` ou reçoit un
complément ; le product-owner ne laboure pas un ticket déjà clair.

La taille fait partie de la Definition of Ready. Un ticket doit tenir en une
session d'agent et produire un incrément démontrable. Au-delà de trois stories
ou d'une journée estimée, il est découpé avant `Next up`. Les lots d'audit ou de
refacto nomment leur exception.

Si la story ne respecte pas `docs/templates/ticket.md`, le product-owner propose
de la réécrire et pose ses questions dans le même mouvement : l'implémenteur n'a
pas à deviner la structure attendue.

Le ticket est prêt quand la Definition of Ready est satisfaite, que les
dépendances sont nommées, que le critère observable se constate à la main et que
la section `## À vérifier` est remplie : les gestes et les constats qui
valideront le ticket. Le périmètre est clos : ni l'implémenteur ni le reviewer
n'auront à inventer une décision produit en cours de route. C'est le
product-owner qui ouvre cette porte.

### En cours — *qu'est-ce qui se construit ?*

Ouvrir cette porte suppose que la Definition of Ready est satisfaite : le ticket
est prêt, la story est claire, les ambiguïtés sont tranchées. Sans elle, on
redescend en `Next up`.

Avant la première ligne de code, on contrôle les dépendances. Si le ticket
dépend de tickets déjà livrés, le product-owner vérifie que la story est
toujours juste au regard de ce qui a été construit : une décision changée en
amont doit se répercuter ici. S'il dépend de tickets non livrés, la dépendance
se complète dans le fichier avant de commencer. Une story devenue fausse se
corrige d'abord, quitte à redescendre en `Next up`.

L'implémenteur crée d'abord sa branche, courte, nommée `<type>/<slug>` d'après
la nature du ticket (`feat/metadata-writer`, `fix/scanner-casing`,
`doc/grammaire`, `gestion/passe-tickets`), et l'inscrit dans `branch` du
frontmatter avant la première modification : jamais de travail sur `main`. Une
fois la branche poussée sur GitHub, `branch_url` reçoit son lien
`https://github.com/QuentinMaillard/galerie/tree/<branch>`.

Il travaille ensuite, un seul ticket à la fois : les tests sont écrits et
exécutés, la synthèse de session tient à jour. L'état est déplacé par
l'implémenteur lui-même.

### En pause — *peut-on s'arrêter sans perdre le fil ?*

Le ticket est commencé, mais il attend : une vérification à faire, une décision
produit, un autre chantier plus urgent. La branche et la synthèse restent en
l'état, `branch` et `branch_url` aussi ; on ne laisse pas de travail à moitié
écrit sans le dire. `En pause` libère la place d'`En cours` : un autre ticket
peut avancer sans que celui-ci soit considéré comme abandonné. Reprendre le
ticket le ramène à `En cours` ; aucune revue ni vérification n'est déclenchée
par la pause.

### À vérifier — *l'expérience tient-elle sa promesse ?*

**C'est la porte de l'utilisateur, pas celle du reviewer.** L'implémenteur
déclare le travail fini ; le ticket porte sa propre liste `## À vérifier`, écrite
avec la story : les gestes à faire et les constats attendus. L'utilisateur la
suit à la main, dans l'app — sur une copie du dossier d'œuvres si l'étape écrit
des métadonnées. Aucun subagent n'est lancé à ce moment : le regard humain n'est
pas un contrôle technique, et une revue ne remplace pas le plaisir ou la
déception.

Le product-owner coche les cases au fil du constat. Une case cochée est une
promesse tenue ; une case qui ne tient pas est un écart.

- **Toutes les cases sont cochées**, le product-owner ouvre `À review`.
- **Une case ne tient pas**, le ticket retourne en `En cours`. L'écart observé
  s'écrit dans les particularités de la story : une porte franchie dans le
  mauvais sens doit laisser une trace.

### À review — *ce code mérite-t-il de rester ?*

**C'est une salle d'attente, pas un déclencheur.** Le ticket y entre dès que la
liste `## À vérifier` est entièrement cochée. Aucun reviewer n'est lancé à ce
moment : la revue ne s'ouvre que sur demande explicite de l'utilisateur. Tant
qu'il ne la demande pas, le ticket reste en `À review` ; cet état est normal, ce
n'est pas un retard.

**Un garde-fou précède l'ouverture.** Si l'utilisateur demande la revue alors
qu'une case de `## À vérifier` reste vide, le product-owner ne lance pas le
reviewer : il signale le warning, nomme la case non cochée, et renvoie le ticket
à la vérification. La revue ne s'ouvre que sur une liste complète.

**Un packet de revue précède le diff.** Quand la revue est demandée, le ticket
porte cinq lignes : fichiers touchés, risques, tests exécutés, vérifications
manuelles faites, questions ouvertes. Le packet ne remplace pas le diff : le
diff dit ce qui a changé, le packet dit pourquoi, ce qui reste risqué et ce qui
a déjà été vérifié. Le reviewer le lit avant le fil de conversation.

Quand l'utilisateur demande la revue, le reviewer audite le code : correction,
architecture, séparation des responsabilités, lisibilité, tests, cas limites,
performances, sécurité. Il ne discute pas l'intention produit, déjà validée.

Tant que des constats sont ouverts, le ticket reste en `À review` :
l'implémenteur corrige, le reviewer revérifie. La revue se clôt par une
signature explicite, consignée dans la synthèse de session.

Deux issues seulement :

- **La revue est signée et les corrections sont faites** → `À merge`.
- **Une correction change l'expérience observable** → retour en `En cours`,
  puis `À vérifier`. On ne fait pas signer un code qui ne fait plus ce qui avait
  été validé.

### À merge — *peut-on fusionner sans se retourner ?*

La revue est signée, les corrections appliquées, les tests verts. La branche est
poussée et `branch_url` renseigné : on doit pouvoir l'ouvrir d'un clic. Le
ticket attend ici la dernière vérification humaine : relire le diff, relancer
les tests, rejouer le critère une fois les corrections en place. C'est un temps
de respiration délibéré, pas une file d'attente : la branche doit y rester peu.

Ce que cette porte garantit : `main` reste vert, et la fusion ne se décide ni
sur la fatigue d'une session, ni sur la parole d'un agent. Une correction de
dernière minute qui toucherait l'expérience renvoie en `En cours` : on ne
fusionne pas un comportement qu'on n'a pas revu.

### Livrée — *le ticket existe-t-il dans le tronc ?*

La fusion est faite, la branche supprimée, la liste `## À vérifier` constatée sur
`main` — pas sur la branche. `branch` garde alors le nom pour la trace, mais
`branch_url` se vide : un lien mort ne se laisse pas cliquer. Un ticket n'est
pas livré parce qu'il est prêt à l'être ; il l'est quand il est dans le tronc
et qu'on l'a vu.

**L'archivage est automatique au sens du workflow : il fait partie de la
transition, jamais d'une tâche séparée.** Dans la même foulée, le fichier quitte
`docs/tickets/` pour `docs/tickets/Archives/` — à `Livrée` comme à `Refusée` — et
un commit dédié sur `main` enregistre `docs/` : le ticket passé `Livrée`, son
archive et le tableau. Ce commit ne contient aucun fichier de code.
`.obsidian/` n'est plus versionné : la configuration de l'éditeur est locale et
ignorée par git.

Le tableau ne montre que le travail vivant ; l'archive garde la trace, et les
liens vers le ticket continuent de se résoudre. Un ticket `Refusée` s'archive
donc aussi : le refus ne se rediscute pas parce qu'il a disparu du kanban, il se
rediscute parce qu'une story nouvelle le rouvre depuis l'archive.

### Refusée — *pourquoi ne pas le faire ?*

Hors périmètre, ou idée écartée. On garde le fichier pour que le refus ne se
rediscute pas tous les trois mois, puis il rejoint `Archives/` dans la même
foulée. C'est le product-owner qui range.

## Rétrospective lean

Tous les cinq tickets livrés depuis la dernière rétro, le product-owner écrit
une note dans `docs/comptes-rendus/` : une note par rétro, nommée
`AAAA-MM-JJ — <thème>.md`. Dix lignes au plus, sans réunion ni tour de table.

La note dit trois choses : ce qui a coûté des tokens ou des allers-retours, ce
qui a produit de la valeur, et une seule expérience à tenter. Elle ne modifie
pas le workflow elle-même : les propositions sont soumises à l'utilisateur, qui
les valide et modifie ensuite la documentation. Une rétro sans décision est une
rétro qui n'a pas eu lieu.

## Tenue du tableau

- **Le tableau dit l'état présent, jamais l'état espéré.** Chaque transition
  s'écrit dans la même foulée que le constat qui la provoque.
- **L'implémenteur déplace `En cours`, `En pause` et `À vérifier`.**
  Le product-owner écrit les autres transitions et tient le tableau.
- **Le reviewer n'est jamais lancé automatiquement.** Le passage en `À review`
  signale seulement que le ticket est prêt ; la revue ne s'ouvre que sur demande
  explicite de l'utilisateur.
- **À la fin de chaque phase, l'application se relance.** L'implémenteur ferme
  toute instance encore ouverte, puis lance `npm run dev` et constate que la
  fenêtre s'ouvre. Un démarrage qui échoue est un signal, pas un détail.
- **La branche se lit dans le frontmatter.** `branch` est rempli à l'entrée de
  `En cours`, `branch_url` dès que la branche est poussée ; les deux suivent un
  éventuel renommage, et `branch_url` se vide à `Livrée`.
- **La vérification se lit dans le ticket.** `## À vérifier` est remplie à
  `Next up`, suivie à `À vérifier` et cochée au constat ; elle ne se remplit pas
  après coup, au moment de la fusion.
- **La livraison ou le refus archivent et commitent.** Le passage à `Livrée`
  ou à `Refusée` déplace le fichier dans `Archives/` ; seul `Livrée` s'accompagne
  d'un commit dédié de `docs/` sur `main`, sans fichier de code et sans
  `.obsidian/`.
- **Un seul ticket en `En cours`.** Un ticket `En pause` ne compte pas dans
  cette limite : c'est précisément sa fonction. Les états de contrôle —
  `À review`, `À merge` — ne sont pas des files d'attente : on n'ouvre pas le
  ticket suivant tant que celui-ci n'est pas `Livrée` ou `Refusée`.
- **Aucune valeur inventée.** Les colonnes sont celles de `groupOrder` dans
  `docs/tickets.base`, les types ceux du nom de fichier. La colonne vide, à la fin,
  doit rester vide : c'est le signal d'alarme du dispositif.
- **Un ticket refusé ne se supprime pas ; un ticket livré ne se rouvre pas**
  sans story nouvelle. Les deux sont archivés.

## Ce que le workflow interdit

- Ouvrir `Next up` sans vérifier la Definition of Ready.
- Attaquer un ticket dont la Definition of Ready n'est pas satisfaite.
- Faire entrer en `Next up` un ticket de plus de trois stories ou d'une journée
  sans l'avoir découpé.
- Démarrer un ticket sans avoir inscrit sa branche dans `branch`.
- Démarrer un ticket sans contrôler que ses dépendances amont n'ont pas changé.
- Lancer le reviewer sans demande explicite de l'utilisateur, même après
  validation humaine.
- Lancer le reviewer sans packet de revue joint au ticket.
- Lancer le reviewer quand une case de `## À vérifier` reste vide : on signale
  le warning, on nomme la case, et on renvoie le ticket à la vérification.
- Passer en `À review` un ticket dont la liste `## À vérifier` n'est pas
  entièrement cochée.
- Passer un ticket en `À vérifier` sans section `## À vérifier`.
- Fusionner une branche dont la revue n'est pas signée.
- Déclarer `Livrée` un ticket non fusionné, non archivé, ou sans le commit de
  `docs/` qui fige le pilotage.
- Écrire une rétrospective qui applique elle-même ses propositions : elles sont
  soumises à l'utilisateur, qui seul modifie la documentation.
- Versionner `.obsidian/` dans le dépôt.
- Utiliser `À merge` comme un rangement : c'est une halte courte, pas un
  cimetière de branches.

---

Décisions du 2026-12-08 (portes de revue — `Code review`, devenue `À review` —
et `À merge`) et du 2026-12-09
(relecture du product-owner à l'entrée de `Next up`, contrôle des dépendances à
la création d'une story et au démarrage d'un ticket, relance de l'application à
la fin de chaque phase, renommage des features en tickets, introduction du
`type` et de la propriété `branch` avec son lien GitHub, section `## À vérifier`
portée par chaque ticket, commit de `.obsidian/` et `docs/` à la livraison).
Décisions du 2026-12-10 : identifiant numérique et type dans le nom du fichier,
types `doc` et `gestion`, archivage automatique à la livraison et au refus,
dépendances d'epic, `.obsidian/` ignoré et retiré du dépôt, suppression des
propriétés `type`, `order` et `spec` — le type reste dans le nom, `top_prio`
devient la seule case à cocher de priorité, `Code review` devient `À review` et
la revue ne se déclenche que sur demande explicite de l'utilisateur. La
Definition of Ready de cinq lignes remplace la réécriture systématique ; un
ticket tient en une session d'agent et livre un incrément démontrable ; le packet
de revue de cinq lignes cadre le diff ; une rétrospective lean est écrite tous
les cinq tickets livrés dans `docs/comptes-rendus/`, et ses propositions sont
validées par l'utilisateur. Le plafond de WIP proposé — un `En cours`, un
`En pause`, cinq `Next up` — est refusé : le parcours garde un seul `En cours`,
et `En pause` reste une exception sans plafond de `Next up`. Les colonnes
correspondantes vivent dans `docs/tickets.base` ; toute évolution de ce parcours
se fait ici d'abord, puis se répercute dans `AGENTS.md`.
