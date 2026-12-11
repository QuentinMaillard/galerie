---
status: À vérifier
top_prio: false
depends_on:
  - "[[13-Feature • Réglages]]"
  - "[[17-Feature • Deux champs de plus]]"
  - "[[20-Feature • Coffres à la Obsidian]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch: refactor/champs-tags-prefixes
branch_url:
---

# 27-Refacto • Les champs structurés deviennent des tags préfixés

**Valeur.** Mes champs gardent leur nom dans l'app, mais le fichier parle une
langue simple : le mot-clé pour le custom, les propriétés conventionnées pour le
reste. Une œuvre décrite ici reste lisible ailleurs, et un mot ajouté à la main
ne se confond jamais avec un champ rempli.

## Le principe

Deux réservoirs, et une frontière explicite.

Champs conventionnés, toujours lus et écrits dans leurs propriétés standard,
jamais dupliqués en tags :
- titre → `XMP-dc:Title`
- artiste → `XMP-dc:Creator`
- année → `XMP-dc:Date` (jamais la date de création du fichier)
- favori → `XMP-xmp:Marked`
- commentaire → `XMP-dc:Description`

Champs custom, en tags préfixés dans `XMP-dc:Subject` + `IPTC:Keywords` :
`Collection/`, `Mouvement/`, `Type/` et les champs créés par l'utilisateur. Un tag
libre reste flottant, sans barre oblique.

Le préfixe est un slug stable (minuscules, tirets, accents repliés) ; le libellé
affiché vit dans le schéma du coffre et peut être renommé sans toucher aux
fichiers. La valeur conserve casse, accents et emojis.

Le schéma des champs custom vit dans un dossier caché du coffre,
`.galerie/fields.json` (nom provisoire, tenu dans une seule constante). Il
contient : les champs custom (slug, libellé, type, ordre, masquage), les
préférences des champs conventionnés (libellé, masquage), la liste des tags
détectés refusés, et un drapeau de première ouverture. L'image reste la source de
vérité des valeurs ; le schéma est la source de vérité des noms et de la
visibilité.

## S1 — Fixer le modèle et le schéma

**En tant que** concepteur, **quand** je regarde un coffre décrit par l'app, **je
veux** un contrat unique et un fichier de schéma, **afin que** deux œuvres du
même coffre parlent exactement la même langue.

**Particularités.**
- Contrat écrit dans `docs/engineering/` : préfixes, slug, séparateur (premier
  `/` uniquement, pas de sous-niveau), normalisation, limite de 64 octets par
  mot-clé complet (préfixe compris), règle booléenne (`true` écrit, absence =
  faux, `false` jamais écrit), règles de collision.
- Champs de base `Collection`, `Mouvement`, `Type` présents par défaut dans le
  schéma ; renommables et masquables, supprimables depuis le 2026-12-11 (décision
  d'usage). `Type` pourra s'afficher « Technique » sans changer le préfixe.
- Tout champ custom est typé texte ou booléen. Les noms vides, en double (après
  normalisation) ou trop longs sont refusés.
- Aucune écriture dans les images, aucune ligne de code dans cette story.

**Critère observable.** Le document existe ; le schéma se crée à la première
ouverture d'un coffre ; renommer un libellé ne modifie aucun fichier.

**Dépend de.** Rien.

## S2 — Lire les tags préfixés

**En tant qu'**amateur qui ouvre un fichier écrit par un autre outil, **quand**
il porte `Mouvement/Impressionnisme`, **je veux** voir « Impressionnisme » dans
le champ Mouvement, **afin de** ne pas recopier ce que le fichier sait déjà.

**Particularités.**
- Un tag préfixé dont le préfixe est dans le schéma remplit le champ
  correspondant ; plusieurs tags du même préfixe donnent plusieurs valeurs.
- Un préfixe inconnu du schéma n'est jamais adopté : il reste un tag libre,
  affiché tel quel, invisible dans les champs. Aucune lecture des anciennes
  propriétés `Relation`, `IntellectualGenre`, `Type`.
- Les champs conventionnés se lisent comme aujourd'hui. Un champ masqué
  n'apparaît nulle part dans l'interface mais reste lu.
- Le cache de vocabulaire alimente l'autocomplétion sans y inviter les tags
  préfixés ; les filtres génériques par tag et la recherche ignorent ces tags
  pour ne pas doubler les filtres de champs.
- Lecture seule : aucun fichier réécrit.

**Critère observable.** J'ajoute `Mouvement/Impressionnisme` sur une copie, je
relance : le champ l'affiche, l'éditeur de tags ne le présente pas comme un tag
ordinaire, et un préfixe inconnu reste un tag libre.

**Dépend de.** S1.

## S3 — Écrire les champs custom

**En tant qu'**amateur, **quand** je renseigne un champ custom, **je veux** que
le fichier n'en garde qu'une trace, **afin que** la même information ne se
contredise pas d'un outil à l'autre.

**Particularités.**
- Écrire un champ ajoute ou retire uniquement le tag préfixé correspondant, sans
  toucher aux autres mots-clés. Vider le champ retire ses tags.
- Un booléen vrai pose `préfixe/true` ; faux retire le tag. Les tags
  `préfixe/false` venus d'ailleurs valent faux et sont remplacés à la première
  écriture.
- Une saisie qui dépasserait 64 octets est refusée avec un message explicite,
  jamais tronquée.
- Les préfixes inconnus ne sont jamais détruits par une écriture voisine.
- Aucune migration : la donnée de développement n'a pas de valeur. Les anciennes
  propriétés sont simplement ignorées ; les œuvres d'exemple seront redécrites.
- Essais sur copie en dossier temporaire, jamais sur le coffre réel.

**Critère observable.** Sur une copie, je remplis Mouvement : le fichier porte
`Mouvement/Impressionnisme`, les tags libres sont intacts ; je vide le champ : le
tag disparaît ; une valeur trop longue est refusée.

**Dépend de.** S1 et S2.

## S4 — Gérer les champs du coffre

**En tant qu'**amateur dont la collection demande ses propres champs, **je veux**
les créer, les renommer, les masquer et les supprimer depuis le panneau ou les
réglages, **afin que** le coffre parle mon vocabulaire sans outil externe.

**Particularités.**
- Section Champs dans les réglages : liste des champs (custom et conventionnés),
  ajout, renommage du libellé, masquage, suppression d'un custom, réinitialisation
  du libellé.
- Le panneau d'informations propose les mêmes gestes sur un champ visible, et une
  action discrète « Transformer en champ » quand une œuvre porte un tag préfixé
  inconnu du schéma.
- À la première ouverture d'un coffre, une invite unique : champs de base à
  afficher, et tags détectés à convertir. Un refus est mémorisé dans le schéma ;
  la conversion reste possible plus tard depuis les réglages ou le panneau.
- Créer un champ n'écrit rien tant qu'aucune valeur n'est saisie ; il est proposé
  vide sur toutes les œuvres.
- Renommer un champ custom met à jour le préfixe sur les fichiers concernés,
  après confirmation, et de façon idempotente. Supprimer un custom le retire du
  schéma ; ses tags redeviennent des tags libres, jamais détruits.
- Un champ custom ne peut pas usurper un champ conventionné ni un préfixe
  réservé. Le mot-clé `Vu en vrai` devient le booléen `vu-en-vrai/true`.
- Hors périmètre : types date, nombre, liste ; valeurs obligatoires ; champs
  calculés ; import/export de schéma.

**Critère observable.** Je crée « Techniques », saisis « Huile » : le fichier
porte `Techniques/Huile`. Je renomme : les tags suivent après confirmation. Je
masque un champ : il disparaît partout. Je supprime : le tag reste en tag libre.
J'ouvre un coffre neuf : l'invite propose les champs de base et les tags
détectés, et un refus n'est pas redemandé.

**Dépend de.** S1 à S3, [[13-Feature • Réglages]],
[[17-Feature • Deux champs de plus]] et
[[20-Feature • Coffres à la Obsidian]].

## Hors périmètre
- Double écriture et interopérabilité avec les vocabulaires standard : ticket
  Interopérabilité à créer.
- Migration des fichiers existants et lecture des anciennes propriétés.
- Hiérarchie de tags, albums, sous-champs.
- Réécriture de l'éditeur de tags, des filtres et de la recherche au-delà de
  l'exclusion des tags préfixés.

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up. -->

- [x] Le panneau affiche les mêmes champs conventionnés qu'avant ; les champs custom masqués n'apparaissent nulle part.
- [x] Un fichier décrit porte ses champs custom en tags préfixés, ses tags libres intacts, et tient dans 64 octets. 
- [ ] Un préfixe inconnu reste un tag libre ; le panneau et les réglages proposent de le convertir, jamais tout seuls.
- [ ] L'invite de première ouverture ne revient pas après un refus.
- [ ] Renommer un libellé de champ de base ne modifie aucun fichier ; renommer un champ custom réécrit les tags après confirmation.
- [ ] Le dossier `.galerie` est ignoré par le scan, le watcher, les lieux et les tests.

## Synthèse de session

2026-12-11 — État : S1 à S4 implémentées sur `refactor/champs-tags-prefixes` ; 488 tests verts, build OK.
Tranché : champs custom en tags préfixés (`XMP-dc:Subject` + `IPTC:Keywords`), conventionnés inchangés ; `.galerie/fields.json` porte noms, types et visibilité ; renommage migré après confirmation, suppression rend les tags libres.
Tranché : tout champ custom est supprimable, y compris Collection, Mouvement, Type et Vu en vrai ; un tableau `custom` vide reste vide, un fichier sans tableau retombe sur les défauts.
Tranché : l'invite ne s'affiche que si un préfixe inconnu est détecté ; réglages en brouillon (Enregistrer explicite, Échap seul avec confirmation) ; nomenclature Custom/Base.
Tranché : masquer ou supprimer un champ (Artiste, Type, Mouvement, Favori) retire aussi son menu de filtre en haut et abandonne sa sélection en cours (`visibleFilters`).
Corrigé : les proxys Svelte ne franchissent pas l'IPC ; `cloneFieldSchema` copie le schéma avant `fields:set`.
Corrigé : la synchro catalogue→panneau comparait des références (proxys, copies IPC) ; `sameMetadata` compare le contenu, fin de la boucle qui bloquait ~500 ms chaque commit.
Vérifié en direct (CDP) : commit à 25 ms, plus de `effect_update_depth_exceeded` ; adoption et suppression testées, coffres temporaires retirés, `oeuvres/` intact.
Ouvert : vérification manuelle de `## À vérifier` sur une copie du coffre ; aucune image de `oeuvres/` n'a été modifiée.
Ensuite : suivre la liste `## À vérifier`, puis revue seulement sur demande explicite.
