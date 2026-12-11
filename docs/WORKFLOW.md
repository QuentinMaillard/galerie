# Workflow produit — du désir à l'œuvre livrée

Référence du parcours d'un ticket. `AGENTS.md` route vers lui ; ici, on dit ce
qu'on fait à chaque porte et pourquoi. Les noms d'état sont ceux de
`_gestion/pilotage/tickets.base` : ce sont des contrats.

Un ticket est l'unité de travail : feature, doc, gestion, bug, refacto. Le type
est porté par le nom du fichier ; le parcours est le même pour tous.

## L'identité d'un ticket

Le nom porte l'identité : `<ID>-<Type> • <Nom>`, par exemple
`13-Feature • Réglages`. L'ID est attribué une fois, dans l'ordre de création,
sans trou ni réutilisation ; il ne change jamais et survit dans l'archive. Le
type prend une majuscule (`Feature`, `Doc`, `Gestion`, `Bug`, `Refacto`) et
n'est pas répété dans le frontmatter.

`top_prio` est une case à cocher qui signale le ticket à regarder en premier ;
elle ne renumérote rien. Aucune propriété `order` ni `spec` ne double le nom ou
la spécification. La renumérotation du 2026-12-10 ne se rejoue pas.

Les types :
- `feature` — une capacité visible de l'amateur ;
- `doc` — ce qui écrit la référence : `docs/PRODUIT.md`, documentation, workflow,
  modèles, skills, agents ;
- `gestion` — la tenue du projet : tickets, epics, kanban, branches, livraisons ;
- `bug` — un écart entre ce qui est écrit et ce qui se passe ;
- `refacto` — un travail sans effet observable voulu.

Le type ne change pas le parcours. Un `bug` et un `refacto` n'ouvrent pas
forcément une longue `## À vérifier` : le critère d'un bug est la reproduction
qui cesse, celui d'un refacto l'absence de changement.

## La ligne et les propriétaires

```
Backlog → Next up → En cours → À vérifier → À review → À merge → Livrée
                          ↕
                      En pause
```

`Refusée` vit hors de la ligne : c'est une archive. `En pause` est une parenthèse
entre `En cours` et `À vérifier`. Un ticket ne saute aucune porte ; un retour en
arrière le ramène à `En cours` et il repasse les portes franchies.

Trois jugements distincts : le produit, à `À vérifier`, avant toute considération
de code ; la technique, à `À review`, seulement sur une expérience validée ; l'acte
irréversible, à `À merge`.

| État | Ce qu'il affirme | Propriétaire de l'entrée |
| --- | --- | --- |
| Backlog | L'idée existe, la story n'est pas tranchée. | Cortex |
| Next up | Definition of Ready satisfaite, périmètre clos. | Cortex |
| En cours | L'implémentation a commencé ; un seul ticket à la fois. | implémenteur |
| En pause | Implémentation suspendue volontairement. | implémenteur |
| À vérifier | L'utilisateur suit `## À vérifier` dans l'app. | implémenteur |
| À review | Vérification cochée ; attend une revue demandée explicitement. | Cortex |
| À merge | Revue signée, corrections faites, dernière vérification humaine. | implémenteur |
| Livrée | Fusionnée dans `main`, archive et commit du pilotage faits. | Cortex |
| Refusée | Hors périmètre ou idée écartée ; archivée dans la foulée. | Cortex |

## Les états, un par un

### Backlog — l'idée mérite-t-elle une story ?

On écrit la valeur du point de vue de l'amateur, les particularités d'interface
et le critère observable ; on tranche ce qui n'entre pas dans le périmètre. Tant
que ces trois choses ne tiennent pas ensemble, le ticket n'est pas prêt.

À chaque story créée, on regarde les autres tickets non livrés : si l'un
conditionne celui-ci — code, fichier, interface — la dépendance s'écrit dans
`depends_on` et dans le « Dépend de. » de la story, sous forme de lien Obsidian
(`[[5-Feature • Édition des champs]]`). Une dépendance non écrite se redécouvre
trop tard ; un identifiant nu ne se clique pas.

### Next up — peut-on commencer sans se tromper ?

Cortex vérifie la Definition of Ready sans réécrire un ticket déjà
clair : il complète ce qui manque, la passe est obligatoire mais proportionnée.
Cinq lignes :

- la valeur, en une phrase ;
- la story, en une phrase ;
- le critère observable, en une phrase ;
- une liste `## À vérifier` de trois à sept cases ;
- les dépendances et le hors-périmètre, nommés.

La taille en fait partie : un ticket tient en une session d'agent et livre un
incrément démontrable. Au-delà de trois stories ou d'une journée estimée, il est
découpé avant `Next up` ; les lots d'audit ou de refacto nomment leur exception.

Si la story ne respecte pas `_gestion/pilotage/_templates/ticket.md`, Cortex propose
de la réécrire et pose ses questions dans le même mouvement. Le ticket est prêt
quand la DoR est satisfaite et le périmètre clos : ni l'implémenteur ni le
reviewer n'auront à inventer une décision produit.

### En cours — qu'est-ce qui se construit ?

Ouvrir cette porte suppose la DoR satisfaite et les dépendances contrôlées : si
un ticket amont livré a changé une décision, la story se corrige d'abord ; si une
dépendance n'est pas livrée, elle se complète avant de commencer.

L'implémenteur crée sa branche courte, `<type>/<slug>` (`feat/metadata-writer`,
`fix/scanner-casing`, `doc/grammaire`, `gestion/passe-tickets`), l'inscrit dans
`branch` avant la première modification, puis renseigne `branch_url` dès la
poussée (`https://github.com/QuentinMaillard/galerie/tree/<branch>`). Jamais de
travail sur `main`.

Il travaille un seul ticket à la fois : tests écrits et exécutés, synthèse tenue
à jour. Il déplace lui-même `En cours`, `En pause` et `À vérifier`.

Il commit sans demander, et souvent. Dès qu'un incrément se démontre — un test
qui passe, une interface qui tient sa promesse — l'état s'enregistre, même
imparfait, même discutable. Le commit est une respiration, pas un verdict :
l'utilisateur garde le droit d'y redire, et le retour coûte alors un correctif
sur un point fixe plutôt qu'une réécriture à l'aveugle. Un ticket mené sans
trace intermédiaire prive la vérification de son fil. Le push, lui, reste
soumis à autorisation ; `main` ne reçoit rien sans revue signée.

### En pause — peut-on s'arrêter sans perdre le fil ?

Le ticket est commencé puis suspendu : vérification à faire, décision produit,
autre chantier plus urgent. La branche, `branch_url` et la synthèse restent en
l'état. `En pause` libère la place d'`En cours` : un autre ticket peut avancer.
Reprendre le ticket le ramène à `En cours` ; aucune revue ni vérification n'est
déclenchée par la pause.

### À vérifier — l'expérience tient-elle sa promesse ?

C'est la porte de l'utilisateur, pas celle du reviewer. Le ticket porte sa liste
`## À vérifier`, écrite avec la story : les gestes et les constats attendus.
L'utilisateur la suit à la main dans l'app — sur une copie du dossier d'œuvres si
l'étape écrit des métadonnées. Aucun subagent n'est lancé à ce moment.

Cortex coche les cases au constat. Toutes cochées, il ouvre `À review`.
Une case qui ne tient pas renvoie en `En cours` et l'écart s'écrit dans les
particularités de la story : une porte franchie à l'envers laisse une trace.

### À review — ce code mérite-t-il de rester ?

C'est une salle d'attente, pas un déclencheur. Le ticket y entre quand la liste
est entièrement cochée ; aucun reviewer n'est lancé avant une demande explicite
de l'utilisateur. Tant qu'il ne la demande pas, le ticket reste là : c'est normal,
pas un retard.

Un garde-fou précède l'ouverture : si une case reste vide, Cortex
signale le warning, nomme la case et renvoie le ticket à la vérification.

Quand la revue est demandée, le ticket porte un packet de cinq lignes — fichiers
touchés, risques, tests exécutés, vérifications manuelles, questions ouvertes. Le
packet cadre le diff sans le remplacer : le diff dit ce qui a changé, le packet
dit pourquoi et ce qui reste risqué.

Le reviewer audite correction, architecture, séparation des responsabilités,
lisibilité, tests, cas limites, performances, sécurité ; il ne discute pas
l'intention produit, déjà validée. Tant que des constats sont ouverts, le ticket
reste en `À review` : l'implémenteur corrige, le reviewer revérifie. La revue se
clôt par une signature explicite, consignée dans la synthèse.

Deux issues : revue signée et corrections faites → `À merge` ; une correction qui
change l'expérience observable → retour en `En cours`, puis `À vérifier`.

### À merge — peut-on fusionner sans se retourner ?

Revue signée, corrections appliquées, tests verts, branche poussée et
`branch_url` renseigné. Le ticket attend la dernière vérification humaine :
relire le diff, relancer les tests, rejouer le critère. C'est un temps de
respiration, pas une file d'attente : la branche y reste peu.

`main` reste vert, et la fusion ne se décide ni sur la fatigue d'une session ni
sur la parole d'un agent. Une correction de dernière minute qui toucherait
l'expérience renvoie en `En cours`.

### Livrée — le ticket existe-t-il dans le tronc ?

La fusion est faite, la branche supprimée, la liste `## À vérifier` constatée sur
`main` — pas sur la branche. `branch` garde le nom pour la trace, `branch_url` se
vide : un lien mort ne se clique pas.

L'archivage fait partie de la transition : le fichier quitte `_gestion/pilotage/tickets/` pour
`_gestion/pilotage/tickets/Archives/`, et un commit dédié sur `main` enregistre
`_gestion/` (ticket, archive, tableau), sans fichier de code. `.obsidian/` n'est plus
versionné. Le tableau ne montre que le travail vivant ; l'archive garde les liens
résolus.

### Refusée — pourquoi ne pas le faire ?

Hors périmètre ou idée écartée. On garde le fichier, puis il rejoint `Archives/`
dans la même foulée : le refus ne se rediscute pas parce qu'il a disparu du
kanban, mais parce qu'une story nouvelle le rouvre depuis l'archive.

## Les épics

Un epic est une intention large — un mode, une extension — qui regroupe des
tickets sans se confondre avec eux. Il vit dans `_gestion/pilotage/epics/`, avec
`_gestion/pilotage/epics.base` et quatre colonnes seulement : `Backlog`, `Next up`, `En cours`,
`Livrée`. Pas de `En pause` ni de `À review` : on ne revoit pas une intention, on
la constate quand ses tickets sont livrés.

Un epic déclare ses dépendances dans `depends_on`, sous forme de liens Obsidian
vers les epics amont, et les répète dans son « Dépend de. ». Le lien va du ticket
vers l'epic, jamais l'inverse : `epic: "[[EPIC 1 — Créer des modes différents]]"`
dans le ticket, et l'epic affiche la liste des tickets qui le mentionnent. Ce
n'est pas un dossier de tickets mais une vue posée sur eux, qui regarde aussi
l'archive.

## Rétrospective lean

Tous les cinq tickets livrés depuis la dernière rétro, Cortex écrit une
note dans `_gestion/comptes-rendus/`, nommée `AAAA-MM-JJ — <thème>.md`, dix lignes au
plus, sans réunion : ce qui a coûté, ce qui a produit de la valeur, une seule
expérience. Elle ne modifie pas le workflow : les propositions sont soumises à
l'utilisateur, qui seul valide et modifie la documentation. Une rétro sans
décision est une rétro qui n'a pas eu lieu.

## Tenue du tableau

- **L'état présent, jamais l'état espéré.** Chaque transition s'écrit dans la
  foulée du constat qui la provoque.
- **L'implémenteur déplace `En cours`, `En pause` et `À vérifier`** ;
  Cortex écrit les autres transitions et tient le tableau. Il ne passe à
  `Livrée` qu'après vérification manuelle et commit du pilotage.
- **La revue ne se déclenche que sur demande explicite.** Le reviewer n'est jamais
  lancé automatiquement.
- **À la fin de chaque phase, l'application se relance** : fermer toute instance
  ouverte, lancer `npm run dev`, constater la fenêtre. Un démarrage qui échoue est
  un signal, pas un détail.
- **Une seule priorité, `top_prio`.** Les colonnes sont celles de `groupOrder` de
  `_gestion/pilotage/tickets.base` ; la colonne vide à la fin doit rester vide, c'est le signal
  d'alarme.
- **Un seul ticket en `En cours`.** `En pause` ne compte pas. `À review` et
  `À merge` ne sont pas des files d'attente : on n'ouvre pas le ticket suivant
  avant que celui-ci soit `Livrée` ou `Refusée`.
- **Un ticket refusé ne se supprime pas ; un ticket livré ne se rouvre pas** sans
  story nouvelle. Les deux s'archivent.

## Ce que le workflow interdit

- Ouvrir `Next up` sans DoR satisfaite, ou avec un ticket de plus de trois stories
  ou d'une journée non découpé.
- Démarrer sans avoir inscrit `branch`, ou sans contrôler les dépendances amont.
- Lancer le reviewer sans demande explicite, sans packet, ou avec une case de
  `## À vérifier` vide.
- Passer en `À vérifier` sans section `## À vérifier`.
- Fusionner sans revue signée ; déclarer `Livrée` sans fusion, archive ni commit
  du pilotage.
- Clore une session de code sans avoir commité l'incrément atteint sur la
  branche ; pousser la branche sans autorisation.
- Écrire une rétro qui applique elle-même ses propositions.
- Versionner `.obsidian/`.
- Utiliser `À merge` comme rangement : c'est une halte courte.

## Décisions

2026-12-08 : portes de revue (`Code review`, devenue `À review`) et `À merge`.
2026-12-09 : relecture à `Next up`, contrôle des dépendances, relance de l'app
après chaque phase, renommage des features en tickets, propriété `branch` et son
lien GitHub, `## À vérifier` par ticket, commit du pilotage à la livraison.
2026-12-10 : ID numérique et type dans le nom, types `doc` et `gestion`, archivage
automatique, dépendances d'epic, `.obsidian/` ignoré, suppression de
`type`/`order`/`spec`, `top_prio` seule priorité, `À review` sur demande
explicite ; Definition of Ready de cinq lignes, ticket d'une session, packet de
revue, rétrospective lean. Plafond de WIP refusé : un seul `En cours`, `En pause`
sans plafond de `Next up`. Toute évolution de ce parcours se fait ici d'abord,
puis se répercute dans `AGENTS.md`.
2026-12-11 : commit fréquent, sans autorisation demandée, à chaque incrément
démontrable sur la branche du ticket — même imparfait, même discutable ; le
push et `main` restent soumis à autorisation explicite. Le product-owner
s'appelle Cortex et règne sur `docs/`, `AGENTS.md` et `_gestion/`, jamais sur
le code.
