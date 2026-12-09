---
status: Backlog
top_prio: false
depends_on:
  - "[[8-Feature • Tri, filtres, recherche]]"
  - "[[13-Feature • Réglages]]"
epic: "[[EPIC 5 — Le web comme ressource]]"
branch:
branch_url:
---

# 29-Feature • Retrouver une version haute qualité en ligne

**Valeur.** Voir enfin l'œuvre dans la définition qu'elle mérite, sans quitter la
galerie et sans confondre une trouvaille du web avec une certitude.

## S1 — Proposer trois versions en ligne

**En tant qu'**amateur devant une image trop petite ou trop compressée, **je veux**
demander à l'app de chercher des versions en meilleure définition, **afin de**
comparer avant de décider quoi en faire.

**Particularités.**
- Un bouton discret en bas du panneau d'informations, « Chercher une meilleure
  version ». Jamais de modale : le panneau affiche les propositions, avec un
  retour évident à la fiche.
- La requête part du titre, de l'artiste et de l'année déjà connus. Si l'un
  manque, le panneau le signale et propose de le compléter ; l'app n'invente
  jamais une requête.
- Trois propositions au plus, classées par réputation de la source et taille de
  l'image. Chaque proposition montre le domaine, les dimensions, le format et un
  lien direct ; aucun score opaque.
- Une liste de sites préférentiels peut être arrêtée dans les réglages (13) ;
  par défaut, aucune liste n'est imposée et aucune source n'est écartée.
- La recherche est déclenchée à la demande : aucun appel en arrière-plan, aucun
  envoi de la collection, aucun compte.
- Si rien n'est trouvé, on le dit simplement ; aucun repli vers une IA ou une
  source non vérifiée.
- Choisir une proposition ouvre la source dans le navigateur, ou enregistre une
  copie dans un dossier choisi par l'amateur. Le fichier source du coffre n'est
  jamais remplacé, déplacé ou supprimé sans une confirmation explicite et une
  story dédiée.
- Hors périmètre : l'import libre depuis le web, le scraping massif, le
  téléchargement automatique, le partage et les comptes.

**Critère observable.** J'ouvre une œuvre, je clique « Chercher une meilleure
version » : trois propositions au plus apparaissent dans le panneau, avec
domaine, dimensions et lien. J'en ouvre une : le navigateur s'ouvre ; le fichier
du coffre est intact. Sans résultat, le panneau le dit sans erreur technique.

## Questions ouvertes à trancher

1. Le fournisseur de recherche et sa politique de confidentialité.
2. La liste fermée des sources préférentielles, ou la règle de réputation.
3. La comparaison visuelle côte à côte (aperçu avant/après) : dans ce ticket ou
   plus tard ?
4. Que fait-on d'une copie téléchargée : elle reste hors du coffre, ou une story
   ultérieure propose de la substituer ?
5. Le bouton apparaît-il toujours, ou seulement quand l'image source est jugée
   petite ?

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up, quand les
arbitrages ci-dessus sont rendus. -->

- [ ] Le bouton de recherche est dans le panneau, sans modale ; le retour à la fiche est évident.
- [ ] La requête reprend titre, artiste et année ; un champ manquant est signalé, jamais inventé.
- [ ] Trois propositions au plus, avec domaine, dimensions, format et lien direct.
- [ ] Aucun appel ne part sans le geste ; aucune requête ne part en arrière-plan.
- [ ] Ouvrir une proposition ne modifie ni ne remplace le fichier source.
- [ ] Sans résultat, le panneau le dit simplement, sans erreur technique.
