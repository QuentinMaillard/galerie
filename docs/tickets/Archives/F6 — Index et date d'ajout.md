---
status: Livrée
type: feature
order: 5
depends_on: []
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §5, §6.3, §11.5
---

# F6 — Index, date d'ajout et timeline

**Valeur.** Savoir quand chaque œuvre est arrivée et retrouver mes découvertes
mois après mois, sans que le rangement de mes dossiers brouille l'ordre du
temps.

## S1 — Retrouver mes découvertes dans le temps

**En tant qu'amateur, quand je veux revoir mes découvertes, je veux les parcourir
par mois et savoir quand chacune est arrivée, afin de me souvenir sans que mes
déplacements de fichiers dérangent cet ordre.**

**Particularités.**
- Date d'ajout = `birthtime`, repli `mtime` ; si `birthtime` est antérieure à la
  première détection enregistrée par l'app, c'est elle qui prévaut.
- L'index est un cache assumé : reconstructible en rescannant, supprimable sans
  perte. Aucun écran de maintenance, aucun message de synchronisation.
- Un fichier est reconnu par son chemin d'abord, puis par sa taille et son
  `mtime` pour suivre un déplacement ; deux empreintes identiques ne sont jamais
  appariées — mieux vaut repartir de la date système que se tromper.
- La timeline montre la plus récente en haut, groupée par mois et année, libellé
  « Novembre 2026 » en petites capitales serif.
- Vignettes petites (120–160 px), clic = plein écran ; ni cadre, ni légende sous
  les vignettes, même retenue que la grille.
- Les filtres et le tri actifs s'appliquent ; les mois sans résultat
  disparaissent. Accès depuis la barre du haut, retour à la grille évident.
- Aucune date affichée hors de la timeline et du panneau d'informations, sauf le
  repère discret période + date exacte en bas de la visionneuse ouverte depuis la
  timeline ; pas de tri « date de fichier ».
- Un fichier déplacé ou recopié dans le dossier ne produit ni doublon visible ni
  perte de date quand c'est raisonnable.
- Déposer une image pendant que l'app tourne reste l'affaire de F8 ; ici, la
  timeline se met à jour au rescan ou au relancement.

**Critère observable.** Je dépose une image, puis j'ouvre la timeline (en
relançant au besoin) : elle apparaît en tête du mois courant. Je réorganise deux
sous-dossiers puis je relance : aucune œuvre ne change de mois et aucun doublon
n'apparaît. (Spec §5, §6.3, §11.5)

**Dépend de.** Rien ; précède F5 (tri par défaut) et F8 (surveillance du
dossier).

## Synthèse de session

**2026-12-09 — Fusion F6 + F7 sur `feat/index-date`**
- **État.** Index, date d'ajout et vue timeline construits, `À vérifier` ; 167 tests, typechecks et build verts ; revue de code passée, corrections appliquées ; en attente du constat manuel.
- **Tranché.** Un seul fichier, une seule story : le critère de F6 (« aucune œuvre ne change de mois ») ne se constate que timeline en main ; deux cartes pour un même constat fausseraient le tableau.
- **Tranché.** F7 est archivée `Refusée` avec la mention « fusionnée dans F6 » ; `order` reste 5, `depends_on` devient vide, `spec` réunit §5, §6.3 et §11.5.
- **Tranché.** L'arrivée d'une image sans relancer reste à F8, qui porte aussi le rescan partiel ; le critère d'ici tolère le relancement.
- **Tranché.** La timeline est une seconde vue (barre du haut « Galerie / Timeline ») ; le plein écran ouvert depuis elle suit son ordre et affiche période + date exacte en bas à gauche.
- **Tranché.** L'index suit désormais le renommage dérivé de F4.5 (`LibraryIndex.move`) ; une date hors plage est traitée comme inconnue.
- **Ouvert.** Les filtres et le tri actifs arrivent avec F5. Déplacer le dossier source change la clé de l'index ; les mois suivent la date d'ajout, jamais l'année de création.
- **Ensuite.** Constater le critère à l'œil, puis commit et merge après validation.
- **2026-12-09 — Constat manuel effectué ; intégrée sur `main` (commit `1c08b97`).**
