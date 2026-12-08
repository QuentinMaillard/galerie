# Workflow produit — du désir à l'œuvre livrée

Ce document est la référence du parcours d'une feature. `AGENTS.md` en donne la
règle opératoire ; ici, on dit *pourquoi* chaque porte existe et *ce qu'on y
fait*. Les noms d'état sont ceux de `docs/features.base` : ce sont des contrats,
pas des humeurs.

## La ligne

```
À affiner → Prête → En cours → À vérifier → Code review → À merge → Livrée
                          ↕
                      En pause
```

`Refusée` vit hors de la ligne : c'est une archive, pas une étape. `En pause`
n'est pas une porte non plus : c'est une parenthèse entre `En cours` et
`À vérifier`, quand une implémentation commencée doit attendre.

Une feature ne saute aucune porte. Un retour en arrière la ramène à `En cours` ;
elle repasse ensuite par les portes qu'elle avait franchies.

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

La raison est simple : on ne dépense pas une revue sur une feature dont
l'expérience n'a pas encore convaincu, et on ne fusionne pas sur la foi d'une
seule revue. Chaque porte a son propriétaire et sa question.

## Les états, un par un

### À affiner — *l'idée mérite-t-elle une story ?*

On écrit la valeur du point de vue de l'amateur, les particularités d'interface,
le critère observable. On tranche surtout ce qui n'entre pas dans le périmètre.
Tant que ces trois choses ne tiennent pas ensemble, la feature n'est pas prête.

À chaque story créée, on regarde les autres features non livrées : si l'une
d'elles conditionne celle-ci — son code, son fichier, son interface — la
dépendance s'écrit dans `depends_on` du frontmatter et dans le « Dépend de. » de
la story. Une dépendance qui n'est écrite nulle part se redécouvre trop tard.

### Prête — *peut-on commencer sans se tromper ?*

Avant d'ouvrir cette porte, le product-owner relit la feature et fait ses
suggestions : la valeur tient-elle, le périmètre est-il clos, le critère se
constate-t-il à la main ? Cette relecture est un passage obligé, pas une
formalité.

Si la story ne respecte pas `docs/templates/feature.md`, il propose de la
réécrire et pose ses questions dans le même mouvement : l'implémenteur n'a pas
à deviner la structure attendue.

La feature est prête quand la story est complète, que les dépendances sont
nommées et que le critère observable se constate à la main. Le périmètre est
clos : ni l'implémenteur ni le reviewer n'auront à inventer une décision produit
en cours de route. C'est le product-owner qui ouvre cette porte.

### En cours — *qu'est-ce qui se construit ?*

Avant la première ligne de code, on contrôle les dépendances. Si la feature
dépend de stories déjà livrées, le product-owner vérifie que la story est
toujours juste au regard de ce qui a été construit : une décision changée en
amont doit se répercuter ici. Si elle dépend de features non livrées, la
dépendance se complète dans le fichier avant de commencer. Une story devenue
fausse se corrige d'abord, quitte à redescendre en `Prête`.

L'implémenteur travaille ensuite, une seule feature à la fois. La branche est
courte, les tests sont écrits et exécutés, la synthèse de session tient à jour.
L'état est déplacé par l'implémenteur lui-même.

### En pause — *peut-on s'arrêter sans perdre le fil ?*

La feature est commencée, mais elle attend : une vérification à faire, une
décision produit, un autre chantier plus urgent. La branche et la synthèse
restent en l'état ; on ne laisse pas de travail à moitié écrit sans le dire.
`En pause` libère la place d'`En cours` : une autre feature peut avancer sans
que celle-ci soit considérée comme abandonnée. Reprendre la feature la ramène à
`En cours` ; aucune revue ni vérification n'est déclenchée par la pause.

### À vérifier — *l'expérience tient-elle sa promesse ?*

**C'est la porte de l'utilisateur, pas celle du reviewer.** L'implémenteur
déclare le travail fini ; l'utilisateur constate le critère observable à la
main, dans l'app — sur une copie du dossier d'œuvres si l'étape écrit des
métadonnées. Aucun subagent n'est lancé à ce moment : le regard humain n'est pas
un contrôle technique, et une revue ne remplace pas le plaisir ou la déception.

- **Si le critère est constaté**, le product-owner ouvre `Code review`.
- **S'il ne l'est pas**, la feature retourne en `En cours`. L'écart observé
  s'écrit dans les particularités de la story : une porte franchie dans le
  mauvais sens doit laisser une trace.

### Code review — *ce code mérite-t-il de rester ?*

Le reviewer — et seulement à partir d'ici — audite le code : correction,
architecture, séparation des responsabilités, lisibilité, tests, cas limites,
performances, sécurité. Il ne discute pas l'intention produit, déjà validée.

Tant que des constats sont ouverts, la feature reste en `Code review` :
l'implémenteur corrige, le reviewer revérifie. La revue se clôt par une
signature explicite, consignée dans la synthèse de session.

Deux issues seulement :

- **La revue est signée et les corrections sont faites** → `À merge`.
- **Une correction change l'expérience observable** → retour en `En cours`,
  puis `À vérifier`. On ne fait pas signer un code qui ne fait plus ce qui avait
  été validé.

### À merge — *peut-on fusionner sans se retourner ?*

La revue est signée, les corrections appliquées, les tests verts. La feature
attend ici la dernière vérification humaine : relire le diff, relancer les
tests, rejouer le critère une fois les corrections en place. C'est un temps de
respiration délibéré, pas une file d'attente : la branche doit y rester peu.

Ce que cette porte garantit : `main` reste vert, et la fusion ne se décide ni
sur la fatigue d'une session, ni sur la parole d'un agent. Une correction de
dernière minute qui toucherait l'expérience renvoie en `En cours` : on ne
fusionne pas un comportement qu'on n'a pas revu.

### Livrée — *la feature existe-t-elle dans le tronc ?*

La fusion est faite, la branche supprimée, le critère observable constaté sur
`main` — pas sur la branche. Une feature n'est pas livrée parce qu'elle est
prête à l'être ; elle l'est quand elle est dans le tronc et qu'on l'a vue.

### Refusée — *pourquoi ne pas la faire ?*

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
- **Une seule feature en `En cours`.** Une feature `En pause` ne compte pas
  dans cette limite : c'est précisément sa fonction. Les états de contrôle —
  `Code review`, `À merge` — ne sont pas des files d'attente : on n'ouvre pas la
  feature suivante tant que celle-ci n'est pas `Livrée` ou `Refusée`.
- **Aucune valeur inventée.** Les colonnes sont celles de `groupOrder` dans
  `docs/features.base`. La colonne vide, à la fin, doit rester vide : c'est le
  signal d'alarme du dispositif.
- **Une feature refusée ne se supprime pas ; une feature livrée ne se rouvre
  pas** sans story nouvelle.

## Ce que le workflow interdit

- Ouvrir `Prête` sans la relecture du product-owner.
- Démarrer une feature sans contrôler que ses dépendances amont n'ont pas changé.
- Lancer le reviewer à la fin de l'implémentation, sans validation humaine.
- Passer en `Code review` une feature dont le critère observable n'a pas été
  constaté.
- Fusionner une branche dont la revue n'est pas signée.
- Déclarer `Livrée` une feature non fusionnée.
- Utiliser `À merge` comme un rangement : c'est une halte courte, pas un
  cimetière de branches.

---

Décisions du 2026-12-08 (portes `Code review` et `À merge`) et du 2026-12-09
(relecture du product-owner à l'entrée de `Prête`, contrôle des dépendances à
la création d'une story et au démarrage d'une feature). Les colonnes
correspondantes vivent dans `docs/features.base` ; toute évolution de ce
parcours se fait ici d'abord, puis se répercute dans `AGENTS.md` et
`docs/roadmap.md`.
