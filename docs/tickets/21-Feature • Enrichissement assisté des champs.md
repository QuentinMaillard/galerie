---
status: Backlog
top_prio: false
depends_on:
  - "[[8-Feature • Tri, filtres, recherche]]"
  - "[[13-Feature • Ajouter la possibilité de réglages]]"
  - "[[17-Feature • Deux champs de plus]]"
epic: "[[EPIC 6 — Enrichissement assisté]]"
branch:
branch_url:
---

# 21-Feature • Enrichissement assisté des champs

**Valeur.** Laisser la galerie proposer ce qu'elle sait déjà voir, pour décrire
plus vite sans jamais écrire à ma place.

**Préalable.** EPIC 6 est désormais écrit, mais ses arbitrages — outils,
fournisseur, politique de confidentialité — ne sont pas rendus. La feature reste
une exception assumée au principe 100 % local : opt-in et silencieuse par défaut.

## S1 — Proposer les champs manquants

**En tant qu'**amateur devant une œuvre peu renseignée, **quand** je le demande,
**je veux** des propositions de titre, d'artiste, d'année, de type ou de
mouvement, **afin de** compléter le fichier sans recherche manuelle.

**Particularités.**
- Rien ne part sans une clé API renseignée dans les réglages et sans un geste
  explicite. Pas d'appel en arrière-plan, pas de télémétrie.
- L'app ne remplit jamais d'elle-même : elle propose des valeurs pour les champs
  vides ; l'amateur accepte ou ignore. Un champ déjà renseigné n'est jamais
  proposé en remplacement.
- Chaque valeur acceptée est écrite comme une édition manuelle (mêmes champs,
  mêmes règles de conservation), puis le renommage dérivé s'applique.
- Les propositions s'affichent dans le panneau d'informations, discrètement,
  sans fenêtre ni assistant ; ignorer une proposition ne laisse aucune trace
  dans le fichier.
- Hors périmètre : notation automatique, déduplication, création de tags sans
  validation, envoi d'images en lot sans confirmation, et les suggestions
  déterministes issues des noms de dossiers, qui appartiennent à
  [[26-Feature • Les dossiers sont des lieux]].

**Critère observable.** Sans clé API, aucune requête ne part. Avec une clé, sur
une œuvre sans artiste, l'app propose un nom ; je l'accepte : le champ et le nom
de fichier sont mis à jour ; je l'ignore : le fichier reste intact.

## S2 — Chercher par contenu

**En tant qu'**amateur, **quand** je me souviens d'une image mais pas de son
titre, **je veux** la retrouver par ce qu'elle montre, **afin de** ne pas
parcourir toute la collection.

**Particularités.**
- Un champ « Contenu » décrit l'image (objets, scène, ambiance) via l'outil
  d'analyse d'image, dans la même exception opt-in que S1.
- Le contenu est écrit dans le fichier dans un champ standard, distinct du
  commentaire de [[17-Feature • Deux champs de plus]] et du titre ; il voyage
  avec l'image.
- La recherche libre existante interroge aussi ce champ ; aucune nouvelle
  interface de recherche, aucun filtre dédié.
- Le champ reste éditable à la main dans le panneau ; une analyse ne l'écrase
  jamais sans validation.
- Hors périmètre : recherche par similarité visuelle, reconnaissance de
  visages, suggestions de tags automatiques.

**Critère observable.** J'analyse une œuvre : le champ « Contenu » se remplit
après validation ; je tape un mot de ce contenu dans la recherche : l'œuvre
apparaît. Sans clé, l'analyse est indisponible et rien ne part.

**Dépend de.** [[8-Feature • Tri, filtres, recherche]] (recherche libre à
étendre), [[13-Feature • Ajouter la possibilité de réglages]] (clé API et surface des réglages) et
[[17-Feature • Deux champs de plus]] (frontière du commentaire), ainsi que
l'epic [[EPIC 6 — Enrichissement assisté]].

## À vérifier

- [ ] Sans clé API, aucune proposition n'apparaît et aucune requête ne part.
- [ ] Avec une clé, sur une œuvre sans artiste, une proposition apparaît dans le panneau `I` ; accepter met à jour le champ et le nom de fichier.
- [ ] Ignorer une proposition laisse le fichier intact et la fait disparaître pour la session.
- [ ] Une proposition n'écrase jamais un champ déjà rempli.
- [ ] J'analyse une œuvre, j'accepte le contenu, puis je le cherche : l'œuvre apparaît.
- [ ] Les suggestions issues des noms de dossiers restent absentes : elles appartiennent à [[26-Feature • Les dossiers sont des lieux]].
