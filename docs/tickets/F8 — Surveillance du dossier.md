---
status: Prête
type: feature
order: 8
depends_on:
  - "[[F6 — Index et date d'ajout]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §3, §11.5
---

# F8 — Surveillance du dossier

**Valeur.** Déposer une image et la voir entrer dans la galerie comme on accroche
un tableau : sans relancer, sans cérémonie.

## S1 — Voir arriver une image sans relancer

**En tant qu'amateur, quand je dépose une image dans mon dossier, je veux la
voir apparaître sans relancer l'application.**

**Particularités.**
- Ajout : apparaît en tête de la timeline, à la date du jour.
- Modification externe d'une métadonnée : la grille et le panneau se mettent à
  jour sans confirmation.
- Suppression externe : l'œuvre disparaît, sans message.
- Un rescan partiel (sous-dossier illisible) ne doit pas oublier la date
  d'ajout des fichiers absents du scan ; ce cas se règle ici, pas en F6.
- Aucune notification, aucune animation d'arrivée. La grille se recompose en
  silence — c'est la manière de l'app.
- L'app ne déplace, ne renomme et ne supprime jamais un fichier.

**Critère observable.** App ouverte, je glisse une image dans le dossier : elle
apparaît en tête de la timeline en quelques secondes. (Spec §11.5)

**Dépend de.** [[F6 — Index et date d'ajout]] (index, date d'ajout et timeline),
livré.
