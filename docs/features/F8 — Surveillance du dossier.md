---
status: À affiner
order: 8
depends_on:
  - F6
  - F7
spec: §3, §11.5
---

# F8 — Surveillance du dossier

## S1 — Voir arriver une image sans relancer

**En tant qu'amateur, quand je dépose une image dans mon dossier, je veux la
voir apparaître sans relancer l'application.**

**Particularités.**
- Ajout : apparaît en tête de la timeline, à la date du jour.
- Modification externe d'une métadonnée : la grille et le panneau se mettent à
  jour sans confirmation.
- Suppression externe : l'œuvre disparaît, sans message.
- Aucune notification, aucune animation d'arrivée. La grille se recompose en
  silence — c'est la manière de l'app.
- L'app ne déplace, ne renomme et ne supprime jamais un fichier.

**Critère observable.** App ouverte, je glisse une image dans le dossier : elle
apparaît en tête de la timeline en quelques secondes. (Spec §11.5)

**Dépend de.** F6 et F7.
