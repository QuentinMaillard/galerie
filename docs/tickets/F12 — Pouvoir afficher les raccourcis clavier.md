---
status: Refusée
type: feature
order: 12
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
  - "[[F9 — Diaporama]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §6.2, §6.4
---

# F12 — Convoquer la liste des raccourcis

**Valeur.** Apprendre les gestes de la galerie sans quitter la galerie, et sans
qu'une aide ne s'installe à l'écran.

## S1 — Convoquer la liste des gestes

**En tant qu'**amateur qui découvre l'app, **quand** je ne me souviens plus d'un
raccourci, **je veux** convoquer une liste discrète des gestes disponibles,
**afin de** ne pas interrompre ma visite pour consulter un mode d'emploi.

**Particularités.**
- `?` (Maj+/) ouvre et referme la feuille ; `Échap` la referme aussi. Aucun
  bouton permanent, aucune entrée de menu : le geste est la porte.
- Une seule colonne, posée sur le fond papier, sans voile sombre, sans ombre,
  sans cadre lourd ; tout en sans-serif — la serif reste aux titres d'œuvres et
  aux libellés de mois.
- Trois groupes seulement : Grille, Plein écran, Diaporama. Une ligne par geste,
  la touche à gauche, l'action en mots simples à droite.
- La feuille ne liste que les raccourcis réellement actifs : elle ne promet rien
  qui ne fonctionne pas. Aucune personnalisation, aucun ordre modifiable.
- Elle ne s'ouvre ni pendant le diaporama ni quand un champ de saisie a le
  focus, pour ne jamais voler une frappe.
- Cliquer hors de la feuille la referme ; elle ne capte ni le pointeur ni le
  clavier hors de son panneau plus longtemps que nécessaire.
- Hors périmètre : aide contextuelle, tutoriel, bulles d'aide permanentes,
  recherche dans l'aide, personnalisation des touches.

**Critère observable.** Je presse `?` : la feuille s'affiche ; je presse
`Échap` : elle disparaît. Chaque raccourci listé fonctionne tel qu'il est écrit,
dans le contexte annoncé.

**Dépend de.** [[F1 — Visionneuse plein écran]] (gestes du plein écran) et
[[F9 — Diaporama]] (gestes du diaporama) : sans eux, la liste serait fausse.
