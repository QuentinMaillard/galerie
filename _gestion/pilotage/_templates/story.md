<!--
Modèle d'une story. À insérer dans un fichier de ticket, à la suite des
précédentes : `_gestion/pilotage/_templates` est le dossier de modèles d'Obsidian, on l'appelle
par « Insérer un modèle ».

Une story est un acte, pas une couche technique : elle se raconte au guichet de
l'utilisateur, et son critère observable se constate à la main. Si deux stories
partagent le même critère, ce n'en est qu'une.

Le ticket réunit ensuite ces critères dans sa section `## À vérifier`, sous forme
de gestes et de constats à cocher. Le critère dit ce que la story promet ; la
vérification dit comment le constater.

« Dépend de. » porte un lien Obsidian vers le ticket concerné
(`[[5-Feature • Édition des champs]]`), jamais un identifiant nu ; la même
dépendance s'écrit dans `depends_on` du frontmatter.
-->

## S1 — <l'acte, à l'infinitif>

**En tant que** <rôle>, **quand** <situation>, **je veux** <intention>, **afin
de** <bénéfice>.

**Particularités.**
- <décision d'interface, cas limite, refus explicite>

**Critère observable.** <ce que je fais, ce que je vois — et, si possible, le
renvoi à la section de `docs/PRODUIT.md`>

**Dépend de.** <lien vers le ticket, ou « Rien »>.
