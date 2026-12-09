---
status: Backlog
order: 6
depends_on:
  - "[[EPIC 0 — La galerie contemplative]]"
---

# EPIC 6 — Enrichissement assisté

**Valeur.** Laisser la galerie proposer ce qu'elle sait déjà voir, pour décrire
plus vite sans jamais écrire à ma place.

**Description.**

- Une exception assumée au principe 100 % local : l'enrichissement est opt-in,
  silencieux par défaut, et ne part jamais sans une clé API renseignée et un
  geste explicite.
- Des propositions de titre, d'artiste, d'année, de type ou de mouvement sur les
  champs vides ; l'utilisateur accepte ou ignore, l'app n'écrit jamais seule.
- Une recherche par contenu : décrire l'image (objets, scène, ambiance) pour la
  retrouver par ce qu'elle montre, dans le champ standard prévu et la recherche
  libre existante.
- Aucune télémétrie, aucun appel en arrière-plan, aucun envoi en lot sans
  confirmation.

Ce que l'epic exclut : la notation automatique, la déduplication, la création de
tags sans validation, la reconnaissance de visages, la recherche par similarité
visuelle, et les suggestions déterministes issues des noms de dossiers, qui
appartiennent à 26.

Ce qui reste à trancher avant `Next up` :
- La liste des outils et le fournisseur (texte, vision, recherche).
- La politique de confidentialité et ce que l'utilisateur consent à envoyer.
- Le format exact du champ « Contenu » et son articulation avec le commentaire
  de 17.
- Le coût et la limite d'appels : par œuvre, par lot, par session.

L'epic est abouti quand une œuvre peu renseignée peut recevoir des propositions
utiles, que chaque proposition reste une suggestion, et qu'aucune requête ne
part sans le geste et la clé.

**Dépend de.** [[EPIC 0 — La galerie contemplative]] (panneau, champs, recherche,
réglages).

## Tickets

![[tickets.base#Tickets de l'EPIC]]
