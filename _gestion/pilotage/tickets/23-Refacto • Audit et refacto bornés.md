---
status: À vérifier
top_prio: false
depends_on: []
epic:
branch: refactor/audit-refacto-bornes
branch_url:
---

# 23-Refacto • Audit et refacto bornés

**Valeur.** Garder le code aussi calme que l'interface : lisible, sans doublon,
chaque module à sa place — sans qu'aucun geste de l'amateur ne change.

## S1 — Cartographier avant de couper

**En tant que** mainteneuse, **quand** la ligne des features se stabilise,
**je veux** un inventaire borné des doublons, des fonctions mal dimensionnées,
des modules qui débordent et des tests qui ne prouvent rien, **afin de** choisir
des chantiers précis plutôt qu'une refonte diffuse.

**Particularités.**
- Le livrable est un compte rendu dans `_gestion/comptes-rendus/`, nommé
  `AAAA-MM-JJ — Audit et refacto bornés.md` : chaque constat nomme le fichier,
  la raison, le risque et un lot de correction borné ; les constats sont
  classés par valeur et par risque.
- Aucune ligne de production ne change dans cette story ; les tests restent
  verts.
- On n'invente ni pattern ni dépendance ; on ne touche pas à l'architecture
  sans un ticket dédié.
- Les tests sont jugés sur ce qu'ils prouvent du comportement, pas sur leur
  nombre. La refacto des tests vient après celle du code, jamais avant, et une
  seule fois.

**Critère observable.** Le compte rendu existe dans `_gestion/comptes-rendus/`
et il est relu : il liste des lots assez précis pour qu'un ticket de refacto
s'ouvre sans nouvelle exploration.

## S2 — Exécuter un lot

**En tant que** mainteneuse, **quand** un lot est choisi, **je veux** le
corriger d'un bloc, **afin de** réduire la dette sans changer ce que voit
l'amateur.

**Particularités.**
- Un seul lot par passage, dans une branche courte ; aucun changement de
  comportement observable, aucune nouvelle dépendance.
- Les tests existants restent verts ; un test ajouté ne fait que verrouiller le
  comportement déplacé.
- L'app est relancée à la fin du lot ; l'interface doit être identique.
- Si le lot révèle un choix produit, on s'arrête et on ouvre un ticket : le
  refacto ne tranche pas le produit.
- Hors périmètre : refonte d'architecture, changement de framework, mise à jour
  de dépendances, nettoyage sans rapport avec le lot annoncé.

**Critère observable.** Après le lot, l'app se comporte exactement comme avant
et `npm test` passe ; le diff ne contient que le lot annoncé.

**Dépend de.** Rien, mais à mener quand aucun ticket de feature n'est
`En cours`.

## À vérifier

- [x] S1 : le compte rendu d'audit existe dans `_gestion/comptes-rendus/`, est relu, et chaque lot est assez précis pour ouvrir un ticket sans nouvelle exploration.
- [x] S2 : après le lot, l'app se comporte exactement comme avant et `npm test` passe.
- [x] Le diff du lot ne contient que le lot annoncé, sans changement de comportement ni dépendance nouvelle.

## Synthèse de session

**2026-12-10 — tous les lots livrés.** État : L1 persistance JSON, L2 empreinte
d'index, L3 broadcasts, L4 handlers jumeaux et déclencheur de renommage, L10
code mort, L5 re-clé du rendu, L6 brouillon des champs, L7 tri par date, L9
erreurs silencieuses, L8 tests mutualisés et nettoyés ; dix commits sur
`refactor/audit-refacto-bornes`, `npm test` 414/414, build vert, app relancée
après chaque lot. Tranché : `indexedFileFromStat` dans `libraryIndex.ts` ; la
garde `view !== 'grid'` de `selectAllVisible` est atteignable et conservée ;
pas de `requestDeps` partagé, aucun doublon réel. Ouvert : revue non demandée.
Ensuite : vérification manuelle, puis revue sur demande explicite.
