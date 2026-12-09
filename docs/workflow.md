# Workflow produit — du désir à l'œuvre livrée

Ce document est la référence du parcours d'un ticket. `AGENTS.md` en donne la
règle opératoire ; ici, on dit *pourquoi* chaque porte existe et *ce qu'on y
fait*. Les noms d'état sont ceux de `docs/tickets.base` : ce sont des contrats,
pas des humeurs.

Un ticket est l'unité de travail : une feature, un bug, un refacto, une tâche de
management. Le `type` du frontmatter dit lequel ; le parcours, lui, est le même
pour tous.

## La ligne

```
À affiner → Prête → En cours → À vérifier → Code review → À merge → Livrée
                          ↕
                      En pause
```

`Refusée` vit hors de la ligne : c'est une archive, pas une étape. `En pause`
n'est pas une porte non plus : c'est une parenthèse entre `En cours` et
`À vérifier`, quand une implémentation commencée doit attendre.

Un ticket ne saute aucune porte. Un retour en arrière le ramène à `En cours` ;
il repasse ensuite par les portes qu'il avait franchies.

## Les types

Le type ne change pas le parcours, il dit seulement de quelle nature est le
travail :

- `feature` — une capacité de l'app, visible de l'amateur ;
- `management` — outillage, documentation, décisions, tâches de tenue ;
- `bug` — un écart entre ce qui est écrit et ce qui se passe ;
- `refacto` — un travail sans effet observable voulu ;
- `other` — ce qui ne rentre pas ailleurs.

Un `bug` et un `refacto` n'ouvrent pas forcément une porte `À vérifier` longue :
le critère observable d'un bug est la reproduction qui cesse, celui d'un refacto
est l'absence de changement. Mais ils gardent le même tableau, le même
frontmatter et la même synthèse.

## Pourquoi deux portes après l'implémentation

L'ancienne chaîne menait d'`En cours` à `À vérifier`, puis directement à
`Livrée` après constat manuel. Elle confondait trois jugements distincts :

1. **Le jugement produit** — l'œuvre fait-elle ce que l'amateur attend ? Il se
   porte à `À vérifier`, à l'œil, dans l'app, avant toute considération de code.
2. **Le jugement technique** — ce code mérite-t-il de rester ? Il se porte en
   `Code review`, par un regard indépendant, et seulement sur une expérience
   déjà validée.
3. **L'acte irréversible** — la fusion dans `main`. Il se prépare en `À merge`,
   puis se constate en `Livrée`.

La raison est simple : on ne dépense pas une revue sur un ticket dont
l'expérience n'a pas encore convaincu, et on ne fusionne pas sur la foi d'une
seule revue. Chaque porte a son propriétaire et sa question.

## Les épics

Un epic est une intention large — un mode de l'app, une extension — qui
regroupe plusieurs tickets sans se confondre avec eux. Il vit dans
`docs/epics/`, avec son propre tableau (`docs/epics.base`) et quatre colonnes
seulement : `À affiner`, `Prête`, `En cours`, `Livrée`. Un epic n'a ni `En
pause` ni `Code review` : on ne revoit pas une intention, on la constate
lorsque ses tickets sont livrés.

Le lien va du ticket vers l'epic, jamais l'inverse : le frontmatter du ticket
porte `epic: "[[EPIC 1 — …]]"`, et le fichier de l'epic affiche, sous sa
description, la liste des tickets qui le mentionnent. Un epic n'est donc pas
un dossier de tickets : c'est une vue produit posée sur eux. Cette vue-là
regarde aussi l'archive : un ticket livré quitte le kanban, pas le récit de son
epic.

## Les états, un par un

### À affiner — *l'idée mérite-t-elle une story ?*

On écrit la valeur du point de vue de l'amateur, les particularités d'interface,
le critère observable. On tranche surtout ce qui n'entre pas dans le périmètre.
Tant que ces trois choses ne tiennent pas ensemble, le ticket n'est pas prêt.

À chaque story créée, on regarde les autres tickets non livrés : si l'un d'eux
conditionne celui-ci — son code, son fichier, son interface — la dépendance
s'écrit dans `depends_on` du frontmatter et dans le « Dépend de. » de la story,
toujours sous forme de lien Obsidian (`[[F4 — Édition des champs]]`). Une
dépendance qui n'est écrite nulle part se redécouvre trop tard ; une dépendance
écrite en identifiant nu ne se clique pas.

### Prête — *peut-on commencer sans se tromper ?*

Avant d'ouvrir cette porte, le product-owner relit le ticket et fait ses
suggestions : la valeur tient-elle, le périmètre est-il clos, le critère se
constate-t-il à la main ? Cette relecture est un passage obligé, pas une
formalité.

Elle comporte toujours un nettoyage et une reformulation du ticket : la note
d'origine devient une story au format `docs/templates/ticket.md`, les ambiguïtés
sont tranchées, les répétitions et les questions sans réponse disparaissent.
Cette passe est systématique à l'attaque de chaque ticket, même s'il semble déjà
prêt ; aucun code ne commence avant.

Si la story ne respecte pas `docs/templates/ticket.md`, il propose de la
réécrire et pose ses questions dans le même mouvement : l'implémenteur n'a pas
à deviner la structure attendue.

Le ticket est prêt quand la story est complète, que les dépendances sont
nommées, que le critère observable se constate à la main et que la section
`## À vérifier` est remplie : les gestes et les constats qui valideront le
ticket. Le périmètre est clos : ni l'implémenteur ni le reviewer n'auront à
inventer une décision produit en cours de route. C'est le product-owner qui
ouvre cette porte.

### En cours — *qu'est-ce qui se construit ?*

Ouvrir cette porte suppose que la passe de reformulation du product-owner a eu
lieu : le ticket est propre, la story est au format, les ambiguïtés sont
tranchées. Sans elle, on redescend en `Prête`.

Avant la première ligne de code, on contrôle les dépendances. Si le ticket
dépend de tickets déjà livrés, le product-owner vérifie que la story est
toujours juste au regard de ce qui a été construit : une décision changée en
amont doit se répercuter ici. S'il dépend de tickets non livrés, la dépendance
se complète dans le fichier avant de commencer. Une story devenue fausse se
corrige d'abord, quitte à redescendre en `Prête`.

L'implémenteur crée d'abord sa branche, courte, nommée `<type>/<slug>` d'après
le `type` du ticket (`feat/metadata-writer`, `fix/scanner-casing`), et l'inscrit
dans `branch` du frontmatter avant la première modification : jamais de travail
sur `main`. Une fois la branche poussée sur GitHub, `branch_url` reçoit son lien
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

- **Toutes les cases sont cochées**, le product-owner ouvre `Code review`.
- **Une case ne tient pas**, le ticket retourne en `En cours`. L'écart observé
  s'écrit dans les particularités de la story : une porte franchie dans le
  mauvais sens doit laisser une trace.

### Code review — *ce code mérite-t-il de rester ?*

Le reviewer — et seulement à partir d'ici — audite le code : correction,
architecture, séparation des responsabilités, lisibilité, tests, cas limites,
performances, sécurité. Il ne discute pas l'intention produit, déjà validée.

Tant que des constats sont ouverts, le ticket reste en `Code review` :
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

Dans la même foulée, un commit dédié sur `main` enregistre `.obsidian/` et
`docs/` : le ticket passé `Livrée`, son archive, la roadmap et le tableau. Ce
commit ne contient aucun fichier de code ; il fige l'état du pilotage au moment
de la livraison.

Alors, et alors seulement, son fichier quitte `docs/tickets/` pour
`docs/tickets/Archives/`, dans ce même commit. Le tableau ne montre que le
travail vivant ; l'archive garde la trace, et les liens vers le ticket
continuent de se résoudre. Un ticket `Refusée` ne s'archive pas : le refus doit
rester sous les yeux, sinon il se rediscute.

### Refusée — *pourquoi ne pas le faire ?*

Hors périmètre, ou idée écartée. On garde le fichier pour que le refus ne se
rediscute pas tous les trois mois. C'est le product-owner qui range.

## Tenue du tableau

- **Le tableau dit l'état présent, jamais l'état espéré.** Chaque transition
  s'écrit dans la même foulée que le constat qui la provoque.
- **L'implémenteur déplace `En cours`, `En pause` et `À vérifier`.**
  Le product-owner écrit les autres transitions et tient le tableau.
- **Le reviewer n'est jamais lancé automatiquement.** Il entre en scène quand
  l'utilisateur a validé `À vérifier` ; c'est cette validation qui ouvre
  `Code review`.
- **À la fin de chaque phase, l'application se relance.** L'implémenteur ferme
  toute instance encore ouverte, puis lance `npm run dev` et constate que la
  fenêtre s'ouvre. Un démarrage qui échoue est un signal, pas un détail.
- **La branche se lit dans le frontmatter.** `branch` est rempli à l'entrée de
  `En cours`, `branch_url` dès que la branche est poussée ; les deux suivent un
  éventuel renommage, et `branch_url` se vide à `Livrée`.
- **La vérification se lit dans le ticket.** `## À vérifier` est remplie à
  `Prête`, suivie à `À vérifier` et cochée au constat ; elle ne se remplit pas
  après coup, au moment de la fusion.
- **La livraison se commit.** Le passage à `Livrée` s'accompagne d'un commit
  dédié de `.obsidian/` et `docs/` sur `main`, sans fichier de code.
- **Un seul ticket en `En cours`.** Un ticket `En pause` ne compte pas dans
  cette limite : c'est précisément sa fonction. Les états de contrôle —
  `Code review`, `À merge` — ne sont pas des files d'attente : on n'ouvre pas le
  ticket suivant tant que celui-ci n'est pas `Livrée` ou `Refusée`.
- **Aucune valeur inventée.** Les colonnes sont celles de `groupOrder` dans
  `docs/tickets.base`, les types ceux du frontmatter. La colonne vide, à la fin,
  doit rester vide : c'est le signal d'alarme du dispositif.
- **Un ticket refusé ne se supprime pas ; un ticket livré ne se rouvre pas**
  sans story nouvelle.

## Ce que le workflow interdit

- Ouvrir `Prête` sans la relecture du product-owner.
- Attaquer un ticket sans que le product-owner l'ait nettoyé et reformulé.
- Démarrer un ticket sans avoir inscrit sa branche dans `branch`.
- Démarrer un ticket sans contrôler que ses dépendances amont n'ont pas changé.
- Lancer le reviewer à la fin de l'implémentation, sans validation humaine.
- Passer en `Code review` un ticket dont la liste `## À vérifier` n'est pas
  entièrement cochée.
- Passer un ticket en `À vérifier` sans section `## À vérifier`.
- Fusionner une branche dont la revue n'est pas signée.
- Déclarer `Livrée` un ticket non fusionné, ou sans le commit de `.obsidian/` et
  `docs/` qui fige le pilotage.
- Utiliser `À merge` comme un rangement : c'est une halte courte, pas un
  cimetière de branches.

---

Décisions du 2026-12-08 (portes `Code review` et `À merge`) et du 2026-12-09
(relecture du product-owner à l'entrée de `Prête`, contrôle des dépendances à
la création d'une story et au démarrage d'un ticket, relance de l'application à
la fin de chaque phase, renommage des features en tickets, introduction du
`type` et de la propriété `branch` avec son lien GitHub, section `## À vérifier`
portée par chaque ticket, commit de `.obsidian/` et `docs/` à la livraison). Les
colonnes correspondantes vivent dans `docs/tickets.base` ; toute évolution de ce
parcours se fait ici d'abord, puis se répercute dans `AGENTS.md` et
`docs/roadmap.md`.
