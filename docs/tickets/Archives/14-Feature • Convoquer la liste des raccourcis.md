---
status: Livrée
top_prio: false
depends_on:
  - "[[2-Feature • Visionneuse plein écran]]"
  - "[[11-Feature • Diaporama]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch: feat/raccourcis
branch_url:
---

# 14-Feature • Convoquer la liste des raccourcis

**Valeur.** Apprendre les gestes de la galerie sans quitter la galerie, et sans
qu'une aide ne s'installe à l'écran.

## S1 — Convoquer la liste des gestes

**En tant qu'**amateur qui découvre l'app, **quand** je ne me souviens plus d'un
raccourci, **je veux** convoquer une liste discrète des gestes disponibles,
**afin de** ne pas interrompre ma visite pour consulter un mode d'emploi.

**Particularités.**
- `⌘H` (`Ctrl+H` hors macOS) ouvre et referme la feuille ; `Échap` la referme
  aussi. Sur macOS, la combinaison est interceptée dans `before-input-event`
  avant le menu système, qui ne masque donc pas l'application. Une indication
  discrète `⌘H Raccourcis`, à gauche de la barre supérieure, ouvre aussi la
  feuille au clic.
- Une seule colonne, posée sur le fond papier, sans voile sombre, sans ombre,
  sans cadre lourd ; elle apparaît et s'efface en fondu d'opacité ; le titre en fonte
  d'affichage, le reste en sans-serif.
- Trois groupes seulement : Grille, Plein écran, Diaporama. Une ligne par geste,
  la touche à gauche, l'action en mots simples à droite.
- La feuille ne liste que les raccourcis réellement actifs : elle ne promet rien
  qui ne fonctionne pas. Aucune personnalisation, aucun ordre modifiable.
- Cliquer hors de la feuille la referme ; la scène derrière est rendue inerte
  tant qu'elle est ouverte, puis reprend le focus à la fermeture.
- Hors périmètre : aide contextuelle, tutoriel, bulles d'aide permanentes,
  recherche dans l'aide, personnalisation des touches.

**Critère observable.** Je presse `⌘H` : la feuille s'affiche ; je presse
`Échap` : elle disparaît. Chaque raccourci listé fonctionne tel qu'il est écrit,
dans le contexte annoncé.

**Dépend de.** [[2-Feature • Visionneuse plein écran]] (gestes du plein écran) et
[[11-Feature • Diaporama]] (gestes du diaporama) : sans eux, la liste serait fausse.

## Synthèse de session

**2026-12-09 — Feuille des raccourcis**
- **État.** Livré sur `main` : feuille `ShortcutSheet`, interception de `⌘H`/`Ctrl+H` dans `before-input-event` avant le menu système, indication cliquable `⌘H Raccourcis`, fondu à l'ouverture et à la fermeture. Branche `feat/raccourcis` fusionnée et supprimée.
- **Tranché.** La feuille remplace le `?` refusé ; `⌘H` est le seul raccourci d'ouverture. Elle s'ouvre aussi pendant une saisie ou le diaporama, et rend la scène inerte derrière elle.
- **Ouvert.** Rien.
- **Ensuite.** Rien ; ticket archivé.
