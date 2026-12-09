---
status: À merge
type: feature
order: 10
depends_on:
  - "[[F4 — Édition des champs]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §6.1, §8
branch: feat/features-pretes
---

# F10 — Sélection multiple dans la grille

**Valeur.** Ranger plusieurs œuvres d'un même geste, sans répéter le même
formulaire ni perdre le fil de la collection.

## S1 — Ranger plusieurs œuvres d'un geste

**En tant qu'amateur qui range, je veux appliquer un tag ou un artiste à
plusieurs œuvres d'un coup, afin de ne pas répéter le même geste.**

**Particularités.**
- `Cmd` sur macOS, `Ctrl` ailleurs : un clic modifié ajoute l'œuvre à la
  sélection ou l'en retire ; il n'ouvre jamais la visionneuse. Pas de sélection
  au lasso, pas de plage avec `Maj`, pas de case à cocher permanente.
- Clic simple sur une vignette : il ouvre la visionneuse comme aujourd'hui et
  ne touche pas à la sélection, qu'on retrouve intacte au retour. Un clic hors
  vignette, sur le fond de papier, ne modifie pas la sélection : seule `Échap`
  la vide.
- `Échap`, quand une sélection existe et qu'aucun champ n'a le focus, vide la
  sélection. Dans un champ, il annule d'abord la saisie, comme dans le panneau.
  Sans sélection, `Échap` ne fait rien dans la grille.
- La sélection se vide au changement de dossier, de vue, de recherche ou de
  filtre ; elle survit à un changement de tri. Une œuvre masquée par un filtre
  ne doit jamais être modifiée à son insu.
- Barre d'action discrète en bas, sur le fond papier, sans ombre, visible
  seulement quand la sélection n'est pas vide : elle affiche le nombre d'œuvres,
  porte la mention « esc pour désélectionner » et réserve sa hauteur pour ne
  jamais recouvrir la dernière rangée.
- Sélection lisible par un voile léger et un filet intérieur d'un pixel, assez
  discrets pour que la légende et le cœur restent lisibles. Pas de coche, pas
  de badge.
- Actions, et rien d'autre : ajouter un tag, retirer un tag, définir un
  artiste, ajouter un type, ajouter un mouvement, basculer le coup de cœur. Un
  champ vide n'écrit rien ; on ne retire ni artiste, ni type, ni mouvement, ni
  année, et on n'écrit pas de titre en masse. Pas de suppression.
- Quitter la sélection abandonne toute valeur saisie mais jamais appliquée : les
  champs de la barre reviennent vides à la sélection suivante.
- Chaque action est explicite : `Entrée` ou un bouton nommé. Le champ de tag
  porte deux commandes, « Ajouter » et « Retirer » (`Entrée` ajoute) ; artiste,
  type et mouvement ont chacun une commande « Définir » ou « Ajouter » (`Entrée`
  applique). Rien ne s'écrit au survol ni à la sortie d'un champ. Un tag ajouté
  deux fois n'est pas dupliqué ; un artiste défini remplace l'ancien ; un type
  ou un mouvement s'ajoute à la liste existante, sans doublon. Un retrait de tag
  est sans effet sur les œuvres qui ne le portent pas.
- Chaque fichier est écrit selon F4 : les autres métadonnées restent intactes,
  et le renommage dérivé s'applique (artiste, titre, année). Une œuvre renommée
  reste sélectionnée sous son nouvel identifiant ; un échec de renommage
  n'annule pas l'écriture.
- Le coup de cœur reprend le champ du panneau d'informations : un cœur plein
  quand toute la sélection est favorite, creux sinon. Un clic le plein vers le
  creux ou le creux vers le plein, pour tout le lot. Il passe par son propre
  canal (`XMP-xmp:Marked`) sans relire ni réécrire les autres métadonnées ; une
  œuvre déjà dans l'état visé n'est pas réécrite.
- L'échec est signalé par lot : « n œuvres sur m n'ont pas été écrites », avec
  un bouton qui ne réessaie que les échecs. Les réussites restent acquises ;
  aucun retour en arrière. La sélection reste après l'action, pour enchaîner.

**Critère observable.** Je sélectionne trois œuvres au clic modifié, j'ajoute
un tag : les trois fichiers le portent, les autres métadonnées sont intactes.
Je retire ce tag de la sélection : il disparaît des trois. Le cœur les marque
d'un clic : les trois fichiers deviennent favoris, les autres métadonnées
intactes ; un second clic les retire. Un clic sur le fond ne change rien ;
`Échap` vide la sélection sans quitter la grille.

**Dépend de.** [[F4 — Édition des champs]] (écriture des métadonnées et
traitement de l'erreur), livré.

## Synthèse de session

**2026-12-09** — État : revue signée sans réserve bloquante ; branche
`feat/features-pretes`, jusqu'à `1573754`, 349 tests et build verts.
Tranché : sélection au seul clic modifié ; clic simple ouvre la visionneuse ; clic
sur le fond sans effet ; `Échap` hors champ vide la sélection.
Tranché : barre réduite aux valeurs connues, hauteur réservée, « esc pour
désélectionner » ; quitter vide champs et erreurs ; champ vide n'écrit rien.
Tranché : le cœur bascule le lot via `setFavorite` ; le renommage suit la sélection.
Ouvert non bloquant : un `listFavorites()` en échec ne complète pas le cache ; un
`listMetadata()` en échec au changement de dossier laisse les favoris périmés.
Ensuite : fusion dans `main`, puis critère constaté sur le tronc avant `Livrée`.
