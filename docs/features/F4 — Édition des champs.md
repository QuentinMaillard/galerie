---
status: À affiner
order: 4
depends_on:
  - F2
spec: §8, §11.2
---

# F4 — Édition des champs

## S1 — Nommer ce que je regarde

**En tant qu'amateur, je veux nommer et décrire ce que je regarde, afin que la
collection me ressemble et survive à l'application.**

**Particularités.**
- Édition dans le panneau `I`. Écriture immédiate en quittant le champ ou sur
  `Entrée`. Aucun bouton « Enregistrer », aucun état « brouillon ».
- Autocomplétion pour artiste, genre et tags, alimentée par l'existant.
- Tag : chaîne libre, insensible à la casse, sans hiérarchie. `Entrée` valide,
  `Échap` annule la saisie du champ sans fermer le panneau.
- Note : texte libre, multiligne, sans mise en forme.
- Un seul artiste, un seul genre par œuvre.
- Champs touchés, et eux seuls : titre, artiste, genre, tags, note. Toute autre
  métadonnée du fichier est préservée intacte.
- En cas d'échec : indicateur discret sur le champ concerné, action de réessai.
  L'œuvre reste contemplable, rien n'est bloqué.
- Fichier en lecture seule ou volume réseau : les champs restent éditables en
  apparence, l'échec est signalé comme ci-dessus. On ne désactive pas l'app.

**Critère observable.** Je tape un titre, je ferme l'app, j'ouvre le fichier
ailleurs : le titre y est, les autres champs du fichier sont intacts.

**Dépend de.** F2.
