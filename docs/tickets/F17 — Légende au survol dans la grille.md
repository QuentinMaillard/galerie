---
type: feature
order: 17
depends_on:
epic: "[[EPIC 0 — La galerie contemplative]]"
spec:
status: À vérifier
---

# F17 — Légende au survol dans la grille

**Valeur.** Retrouver d'un coup d'œil le titre, l'artiste et l'année d'une œuvre
sans quitter la contemplation de la grille.

## S1 — Lire la légende au survol

**En tant qu'**amateur, **quand** je survole une œuvre dans la grille, **je
veux** voir son titre, son artiste et son année, **afin de** l'identifier sans
ouvrir la visionneuse.

**Particularités.**
- Discrète mais lisible : deux lignes en surimpression basse, sur un dégradé
  sombre très doux, sans déplacer la grille.
- Le nom du fichier sert de titre de repli ; les champs vides ne laissent ni
  virgule ni ligne vide.
- La légende apparaît aussi au clavier (`focus-visible`).
- Le préchauffage complète chaque fichier traité depuis la convention
  `Artiste_Titre_Année` : la légende ne dépend pas de l'ouverture de l'œuvre.

**Critère observable.** Je survole une œuvre non encore ouverte : son titre, son
artiste et son année s'affichent en bas de la vignette.

**Dépend de.** Rien.

## Synthèse de session

**2026-12-09 — légende au survol et remplissage au préchauffage**
- **État.** Implémenté sur `feat/affinages-galerie` ; le critère attend le
  constat manuel.
- **Tranché.** L'année de création sert de date ; dégradé bas plutôt que légende
  sous l'image pour ne pas décaler la grille.
- **Tranché.** Le préchauffage remplit les champs absents depuis le nom et
  marque l'index (`backfilled`) pour ne pas relire les noms sans convention.
- **Ouvert.** Les fichiers hors convention gardent le nom du fichier comme
  titre.
- **Ensuite.** Constater le survol dans l'app, puis passer `Code review` ou
  `Livrée` selon l'arbitrage du product-owner.
