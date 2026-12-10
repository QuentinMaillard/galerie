---
status: Backlog
top_prio: false
depends_on:
  - "[[13-Feature • Réglages]]"
  - "[[14-Feature • Convoquer la liste des raccourcis]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch:
branch_url:
---

# 34-Feature • Personnaliser les raccourcis clavier

**Valeur.** Choisir mes propres gestes quand ceux d'origine ne tombent pas sous
la main, sans apprendre par cœur une liste figée.

## S1 — Réassigner les raccourcis

**En tant qu'**amateur qui a ses habitudes, **quand** j'ouvre les réglages du
coffre, **je veux** changer le geste associé à une action, **afin que** l'app
réponde à mes doigts plutôt qu'aux doigts de son auteur.

**Particularités (propositions à trancher).**
- Les raccourcis restent visibles à la suite des réglages (13), mais chaque ligne
  devient modifiable : cliquer sur le geste, appuyer sur la nouvelle combinaison,
  confirmer. Aucune fenêtre séparée.
- Une combinaison déjà prise signale le conflit et demande de choisir une autre
  combinaison ; aucune double affectation silencieuse.
- Chaque action garde son geste par défaut ; un bouton unique rétablit l'ensemble
  des gestes d'origine.
- Certains gestes système ou d'accessibilité restent hors périmètre : Échap,
  Tabulation, flèches seules, et les raccourcis du système d'exploitation.
- La capture clavier doit fonctionner aussi bien avec une touche modificatrice
  qu'avec une touche simple, et rester lisible sur macOS comme sur Windows.

**Critère observable.** Je change le geste d'une action, je ferme les réglages :
la nouvelle combinaison fonctionne et l'ancienne est inerte. Je choisis une
combinaison déjà prise : l'app refuse et demande une autre. Je réinitialise : les
gestes d'origine reviennent.

## Questions ouvertes à trancher

1. Les raccourcis sont-ils un réglage du coffre ou de l'app ? L'app a un seul
   clavier ; le coffre n'a pas de raison d'en changer. Le ticket penche pour l'app.
2. Quelles actions sont réassignables : navigation et diaporama seulement, ou
   aussi sélection multiple, édition et favoris ?
3. Après une réassignation, la feuille de 14 (⌘H) et la liste de 13 doivent-elles
   rester unique, ou la feuille garde-t-elle toujours les gestes par défaut ?
4. Comment présenter une réinitialisation partielle (une action) par rapport à la
   réinitialisation complète ?

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up, quand les
arbitrages ci-dessus sont rendus. -->

- [ ] Je modifie le geste d'une action : la nouvelle combinaison agit, l'ancienne est inerte.
- [ ] Je choisis une combinaison déjà affectée : l'app refuse et propose d'en choisir une autre.
- [ ] Je réinitialise les gestes : la liste d'origine revient.
- [ ] Aucun geste système (Échap, Tabulation, flèches seules) n'est réassignable.
- [ ] La liste reste consultable à la suite des réglages, sans fenêtre séparée.
