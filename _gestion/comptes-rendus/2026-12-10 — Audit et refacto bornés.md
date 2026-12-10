# 2026-12-10 — Audit et refacto bornés

**Périmètre.** Ticket 23, story S1 : cartographie du code de production et des
tests. Aucune ligne de production modifiée ; base verte constatée avant et après
lecture : 53 fichiers, 394 tests, 3,6 s.

**Méthode.** Trois inventaires (processus principal, rendu, tests), puis
vérification manuelle de chaque constat structurant. Un constat de l'inventaire
principal a été écarté après contrôle : `toIndexedFile` copie déjà `width` et
`height` (`src/main/index.ts:189-199`) ; le manque supposé venait d'une lecture
erronée. Les constats ci-dessous sont ceux que le code confirme.

**Lecture.** Les gros composants `App.svelte` (1968 l.) et
`FullscreenViewer.svelte` (2012 l.) sont le risque le plus fort, mais leur
découpage relève d'un ticket d'architecture, pas d'un lot de refacto borné. Les
gains immédiats sont ailleurs : quatre copies de la persistance atomique, quatre
mises à jour d'empreinte dans l'index, et le re-clé d'identité du rendu recopié
deux fois.

## Classement des lots

| Lot | Objet | Valeur | Risque |
| --- | --- | --- | --- |
| L1 | Persistance JSON atomique dédupliquée | haute | moyen |
| L2 | Mise à jour d'empreinte de `LibraryIndex` centralisée | haute | moyen |
| L5 | Re-clé d'identité du rendu mutualisé | haute | moyen |
| L3 | Broadcasts et `IndexedFile` factorisés dans `index.ts` | moyenne | faible |
| L4 | Handlers IPC jumeaux et champs de renommage | moyenne | faible |
| L6 | Brouillon et Échap des champs d'édition | moyenne | moyen |
| L9 | Erreurs silencieuses ciblées | moyenne | faible |
| L7 | Tri par date ajoutée partagé | faible | faible |
| L8 | Hygiène de la suite de tests | moyenne | faible |
| L10 | Code mort borné | faible | faible |

## L1 — Persistance JSON atomique dédupliquée

- **Constat.** `src/main/libraryIndex.ts:91-137`, `src/main/vaultStore.ts:38-85`
  et `194-200`, `src/main/favoriteCache.ts:9-38` et `82-88`,
  `src/main/vocabularyCache.ts:25-63` et `169-175` refont chacun
  `mkdirSync` + écriture d'un fichier temporaire + `renameSync`. Les noms
  temporaires divergent (`${file}.tmp` contre `.${Date.now()}.favorites.tmp`).
- **Raison.** Quatre copies de la même garantie d'atomicité ; une correction
  d'écriture doit être répétée quatre fois.
- **Risque.** Moyen : ces fichiers portent l'index, les coffres, les favoris et
  le vocabulaire.
- **Correctif borné.** Nouveau `src/main/jsonFile.ts` exposant
  `readJsonFile<T>(file, validate)` et `writeJsonAtomic(file, data)` ; les
  quatre modules délèguent. Ne pas unifier les politiques d'erreur dans ce lot :
  `LibraryIndex.save` continue de journaliser et d'avaler, les autres de laisser
  remonter.
- **Filet.** `test/libraryIndex.test.ts`, `vaultStore.test.ts`,
  `favoriteCache.test.ts`, `vocabularyCache.test.ts` couvrent déjà lecture,
  écriture et corruption.

## L2 — Empreinte d'entrée centralisée dans `LibraryIndex`

- **Constat.** `src/main/libraryIndex.ts:233-253` (`reconcile`), `396-427`
  (`storeMetadata`), `434-451` (`refreshFile`) et `490-526`
  (`rememberWatched`) répètent `id`, `size`, `mtimeMs` arrondi, `width`,
  `height`, avec des variantes.
- **Raison.** Quatre implémentations de la même règle ; une divergence ferait
  perdre la date d'ajout ou les métadonnées d'une entrée.
- **Risque.** Moyen : cœur du cache reconstructible, mais coûteux à réparer.
- **Correctif borné.** Méthode privée `applyFileFields(entry, file)` limitée à
  `id/size/mtimeMs/width/height` ; `metadata`, `backfilled` et `addedAt`
  restent gérés par chaque site. Aucun changement d'ordre ni de politique de
  péremption.
- **Filet.** `test/libraryIndex.test.ts` (563 l.) couvre les quatre chemins.

## L5 — Re-clé d'identité du rendu mutualisé

- **Constat.** `src/renderer/src/App.svelte:701-805` : `renamedEntry`,
  `renameImage` et `moveImage` migrent à la main `metadata`, `favorites`,
  `randomRanks`, `persisted`, `writeFailure` et `selectedIds` ; la
  reconstruction des URL y figure aussi deux fois (`711-712`, `774-775`).
- **Raison.** Un oubli dans l'une des deux copies crée une œuvre fantôme ou
  perd un favori après renommage.
- **Risque.** Moyen : état de l'interface, mais chemin sensible.
- **Correctif borné.** Nouveau module pur `src/renderer/src/library/rekey.ts` :
  `rekeyEntry(entry, id, name)` et `rekeyIdCollections(from, to)` opérant sur
  `Map`/`Set` ; `App.svelte` s'en sert pour les deux chemins. Aucun changement
  de comportement.
- **Filet.** Nouveau `test/rekey.test.ts` sur les collections et l'entrée ;
  vérification manuelle du renommage.

## L3 — Broadcasts et construction d'`IndexedFile`

- **Constat.** `src/main/index.ts:138-152` et `308-333` répètent
  `BrowserWindow.getAllWindows()` + `isDestroyed()` + `webContents.send`.
  `src/main/index.ts:189-199`, `570-576`, `607-613` et
  `src/main/libraryIndex.ts:233-253` reconstruisent la même forme
  d'`IndexedFile` depuis un `stat`.
- **Raison.** Une garde oubliée crashe sur fenêtre détruite ; une forme
  d'empreinte oubliée désynchronise l'index.
- **Risque.** Faible.
- **Correctif borné.** `src/main/broadcast.ts` avec un `sendToWindows(channel,
  payload)` privé et les quatre fonctions publiques ; les gardes « payload
  vide » restent dans `broadcastCatalog` et `broadcastLibrary`. Un
  `indexedFileFromStat(id, path, stats)` partagé pour les sites `stat`.
  `toIndexedFile` reste un simple adaptateur `ScannedImage → IndexedFile` et
  n'est pas modifié.
- **Filet.** Suite principale existante ; aucun test d'IPC n'est ajouté dans ce
  lot.

## L4 — Handlers IPC jumeaux et champs de renommage

- **Constat.** `src/main/index.ts:885-905` : `readMetadata` et
  `backfillMetadata` ont deux corps identiques appelant
  `backfillAndRemember`. `src/main/index.ts:936-940` réécrit la liste
  `title`/`artist`/`year`, déjà portée par `src/main/renameImage.ts:12`.
- **Raison.** Toute correction de lecture doit être faite deux fois ; un champ
  ajouté au nom sans toucher la liste casse le renommage silencieusement.
- **Risque.** Faible.
- **Correctif borné.** Une fonction locale unique référencée par les deux
  canaux (les deux canaux restent exposés) ; exporter
  `RENAME_TRIGGER_FIELDS` depuis `renameImage.ts` et une fonction pure
  `triggersRename(changes)`.
- **Filet.** `test/renameImage.test.ts` plus un cas `triggersRename` ; les
  canaux IPC restent inchangés pour le rendu.

## L6 — Brouillon et Échap des champs d'édition

- **Constat.** `src/renderer/src/editing/TextField.svelte:37-113` et
  `CommentField.svelte:17-71` recopient le même état
  `draft/focused/failed/dirty`, l'effet de resynchronisation, `commit`,
  `validate`, `cancel` et le bloc Échap. `TagEditor.svelte:31-98` et
  `MultiSelect.svelte:32-139` en font une variante pour les listes.
- **Raison.** Un correctif de brouillon ou de clavier doit être appliqué
  plusieurs fois ; les comportements divergent déjà.
- **Risque.** Moyen : saisie et perte de focus.
- **Correctif borné.** Dans un premier lot, extraire
  `editing/editableDraft.svelte.ts` et migrer `CommentField` puis `TextField`.
  Les listes (`TagEditor`/`MultiSelect`) restent pour un lot ultérieur.
- **Filet.** Aucun test de composant aujourd'hui ; tester la fabrique pure
  extraite et vérifier à la main l'enregistrement et Échap.

## L9 — Erreurs silencieuses ciblées

- **Constat.** `src/main/index.ts:122-128` (`isDirectory`) renvoie `false`
  pour toute erreur, donc un dossier inaccessible est annoncé « coffre
  manquant » ; `src/main/index.ts:776` (`app.whenReady().then(...)`) n'a pas de
  `.catch` ; `src/main/catalogWarmup.ts:96` et `158` font échouer tout le
  warmup sur un échec de cache vocabulaire, journalisé à tort
  « Métadonnées non indexées » (`146-149`).
- **Raison.** Diagnostic faux et perte d'un travail déjà fait.
- **Risque.** Faible.
- **Correctif borné.** Journaliser dans `isDirectory` sauf `ENOENT` ; ajouter
  un `.catch` sur `whenReady` qui journalise et quitte ; envelopper les deux
  appels vocabulaire du warmup dans un helper qui journalise « Vocabulaire non
  enregistré » et continue.
- **Filet.** `test/catalogWarmup.test.ts` ; ajouter un cas d'échec de
  `vocabulary.flush` qui n'interrompt pas l'indexation.

## L7 — Tri par date ajoutée partagé

- **Constat.** `src/renderer/src/library/sort.ts:57-67` (`compareAddedAt`) et
  `src/renderer/src/timeline/grouping.ts:25-41` (`compareByAddedAt`) codent la
  même règle : date invalide en dernier, tri décroissant.
- **Raison.** Deux copies d'un ordre qui doit rester identique entre grille et
  frise.
- **Risque.** Faible.
- **Correctif borné.** Une fonction partagée dans `dateFormat.ts`, importée par
  les deux modules.
- **Filet.** `test/librarySort.test.ts` et `test/timeline.test.ts`.

## L8 — Hygiène de la suite de tests

- **Constat.** `entry()` est réimplémenté dans huit fichiers
  (`libraryRandom`, `librarySelect`, `librarySort`, `libraryCounts`,
  `libraryFilters`, `timeline`, `librarySearch`, `folders`) et
  `metadata(overrides)` dans six autres. `test/scanner.test.ts` et
  `test/thumbnailCache.test.ts` créent des dossiers temporaires sans
  `rmSync`. `test/viewerPageTurn.test.ts:9-11`,
  `test/viewerSlideshow.test.ts:17,44` et `test/motion.test.ts:47-57`
  réaffirment des constantes. `test/renameImage.test.ts:121` se contente de
  `rejects.toBeTruthy()`.
- **Raison.** Toute évolution de `ImageEntry` ou `ImageMetadata` impose huit à
  douze éditions ; les dossiers temporaires s'accumulent ; les assertions de
  constantes ne prouvent aucun comportement.
- **Risque.** Faible.
- **Correctif borné.** Trois sous-lots, dans cet ordre : (a) helpers partagés
  `test/helpers/entries.ts`, `metadata.ts`, `requestDeps.ts` ; (b) `afterEach`
  de nettoyage dans `scanner` et `thumbnailCache` ; (c) suppression des
  assertions de constantes et remplacement de `toBeTruthy` par l'erreur
  attendue. Conserver `test/motion.test.ts:68-85` (parité CSS) et les tests
  d'intégration exiftool.
- **Filet.** La suite elle-même, exécutée après chaque sous-lot.

## L10 — Code mort borné

- **Constat.** `EDGE_BAND_PX` importé et jamais utilisé
  (`src/renderer/src/FullscreenViewer.svelte:30`) ; `SLIDE_DURATION_CHOICES`
  exporté sans consommateur externe (`viewer/slideshow.ts:5`) ; garde
  `view !== 'grid'` inatteignable (`App.svelte:269`) ; effacements redondants
  de `metadata`/`favorites`/`persisted` dans `openVaultPath` et `removeVault`
  avant `resetLibrary` (`App.svelte:968`, `1172-1174` contre `578-580`) ;
  `wrote` produit par `metadataBackfillRequest` et jamais lu par
  `backfillAndRemember`.
- **Raison.** Bruit de lecture et branches que personne ne peut atteindre.
- **Risque.** Faible, à condition de vérifier chaque suppression par la
  compilation et la suite.
- **Correctif borné.** Suppression séparée, sans toucher aux branches encore
  couvertes par un test (`library/bulkEdit.ts:31-33` reste).
- **Filet.** `npm test` et `npm run build`.

## Constats hors refacto bornée

- **Découpage d'`App.svelte` et `FullscreenViewer.svelte`.** Valeur haute,
  risque fort : extraire la session favoris, la sélection de masse, la session
  coffres, puis `ViewerPanel`/`ViewerStage`/`ViewerControls` demande un ticket
  d'architecture dédié et une vérification manuelle complète. À ne pas glisser
  dans S2.
- **Divergences de normalisation.** `library/normalize.ts` (accents,
  ligatures) cohabite avec des comparaisons `toLowerCase`/`trim` dans
  `bulkEdit.ts`, `seen.ts`, `artOptions.ts`, `MultiSelect.svelte` et
  `TagEditor.svelte`. Unifier changerait le comportement (« Café » contre
  « Cafe ») : décision produit, pas refacto.
- **Constantes de métadonnées lecture/écriture.** `src/main/metadata.ts:13-26`
  lit via `XMP:Title` tandis que `writeChanges` (`195-240`) écrit
  `XMP-dc:Title` et ses voisins. L'équivalence exiftool doit être prouvée par
  un test avant toute factorisation : à ne pas toucher à l'aveugle.
- **Garde-fous de dépôt dans `npm test`.** `test/vaultMenu.test.ts` (regex sur
  le CSS) et `test/docs.test.ts` (statuts, wikilinks, seuil de 60 lignes)
  vérifient des conventions, pas le comportement produit. Décision explicite à
  prendre : les garder et les documenter comme tels, ou les sortir dans un
  script de vérification séparé. Ne pas les réécrire en attendant.
- **Double debounce de suppression.** `libraryWatcher.ts:31`
  (`UNLINK_DELAY_MS = 300`) et `index.ts:95` (`REMOVAL_GRACE_MS = 2000`)
  retardent la même suppression. Le comportement est correct ; on documente la
  couche amont au lieu de fusionner les délais dans ce ticket.

## Ordre proposé

1. L1, puis L2 : les deux plus gros doublons, filet de tests existant.
2. L3, L4, L10 : nettoyage mécanique de `index.ts` et du rendu.
3. L5, L6 : chemins sensibles, avec tests dédiés.
4. L7, L9, puis L8 (tests après le code, une seule fois).

**Prochain lot.** L1 — `src/main/jsonFile.ts`, car il supprime quatre copies
d'une garantie critique sans toucher aux politiques d'erreur ni au rendu.

**Décision attendue.** Valider L1 comme premier lot de S2, ou choisir un autre
lot dans le tableau.
