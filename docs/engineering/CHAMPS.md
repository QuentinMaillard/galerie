# Champs d'un coffre

Contrat du ticket 27. Il fixe la langue que l'application écrit dans les images
et le fichier de schéma qui porte les noms et la visibilité. Les valeurs restent
dans l'image ; le schéma ne fait autorité que sur les noms.

## Deux réservoirs

**Champs conventionnés** — toujours lus et écrits dans leur propriété standard,
jamais dupliqués en tags :

| Champ | Propriété |
| --- | --- |
| Titre | `XMP-dc:Title` |
| Artiste | `XMP-dc:Creator` |
| Année | `XMP-dc:Date` |
| Favori | `XMP-xmp:Marked` |
| Commentaire | `XMP-dc:Description` |

**Champs custom** — des tags préfixés, tenus ensemble dans `XMP-dc:Subject` et
`IPTC:Keywords` (les deux sources portent la même liste). Champs de base :
`Collection/`, `Mouvement/`, `Type/` (textes) et `vu-en-vrai/` (booléen).

## Préfixe et séparateur

- Le préfixe est un **slug stable** : `NFD`, accents repliés, minuscules, tout
  caractère non alphanumérique remplacé par un tiret, tirets de bord retirés.
  `Vu en vrai` → `vu-en-vrai`, `École de Paris` → `ecole-de-paris`.
- Le mot-clé se coupe au **premier `/`** uniquement ; il n'existe pas de
  sous-niveau. `Type/Huile sur toile` a pour préfixe `type` et pour valeur
  `Huile sur toile`. Un second `/` appartient à la valeur.
- La **valeur** conserve casse, accents, espaces et emojis ; elle est seulement
  détourée des espaces de bord. Une valeur vide n'écrit rien.
- Un tag **sans `/`** est un tag libre, flottant, jamais rattaché à un champ.
- Un tag dont le préfixe n'est pas dans le schéma reste un **tag libre**,
  affiché tel quel : rien ne l'adopte tout seul.

## Normalisation

- La comparaison des préfixes passe par `slugify` : `Mouvement/Huile`,
  `mouvement/Huile` et `MOUVEMENT /Huile` désignent le même champ.
- Les valeurs d'un même champ sont dédoublonnées à l'identique, casse
  comprise, en gardant la première orthographe rencontrée.
- La fusion `Subject` + `Keywords` dédoublonne sans tenir compte de la casse,
  comme le faisait déjà la lecture des tags.

## Limite de 64 octets

Un mot-clé complet — préfixe, `/` et valeur — tient dans **64 octets UTF-8**.
Dépassement : la saisie est **refusée** avec un message explicite, jamais
tronquée. La vérification se fait à l'écriture, dans le processus principal, sur
le mot-clé réellement encodé.

## Booléens

- Vrai : le tag `préfixe/true` est écrit. Faux : le tag du champ est retiré (il
  n'existe pas de `préfixe/false` écrit par l'application).
- À la lecture, `préfixe/true` vaut vrai, `préfixe/false` vaut faux ; toute
  autre valeur de booléen est ignorée.
- Les `préfixe/false` venus d'un autre outil valent faux et sont remplacés à la
  première écriture du champ.

## Collisions et réservations

- Un slug custom ne peut pas être `title`, `artist`, `year`, `favorite`,
  `comment` ni `version`, ni réutiliser le slug d'un autre champ après
  normalisation.
- Un libellé ne peut pas être vide, dépasser 64 caractères, ou ne produire
  aucun slug.
- Les champs de base (`collection`, `mouvement`, `type`, `vu-en-vrai`) sont
  proposés par défaut : renommables, masquables et supprimables comme les
  autres. Leur slug ne change pas quand leur libellé change, car les filtres et
  le tri « Type »/« Mouvement » le supposent.
- Si le fichier n'a pas de tableau `custom`, le schéma retombe sur les champs
  par défaut ; un tableau vide signifie que l'utilisateur a tout supprimé.
- Renommer le libellé d'un champ custom ne touche aux fichiers que si le slug
  change : l'application demande alors confirmation, migre les tags concernés
  (fichier par fichier, de façon idempotente) puis retire l'ancien préfixe du
  schéma. Un renommage de champ de base ne réécrit jamais aucun fichier.
- Supprimer un champ, de base ou non, le retire du schéma ; ses tags
  redeviennent des tags libres, jamais détruits. Masquer un champ ne change ni
  les valeurs ni les fichiers.

## Écriture

Une écriture de champ custom :

1. relit les mots-clés courants de l'image ;
2. remplace **uniquement** les tags dont le préfixe est le slug du champ
   modifié ;
3. conserve intacts les tags libres et les préfixes inconnus du schéma ;
4. réécrit `XMP-dc:Subject` et `IPTC:Keywords` avec la même liste.

Vider un champ retire ses tags ; le champ masqué n'apparaît nulle part dans
l'interface — panneau, légendes et menus de filtre compris — mais reste lu et
écrit.

## Schéma du coffre

Fichier : `.galerie/fields.json` à la racine du coffre (nom tenu dans une seule
constante, `SCHEMA_DIRECTORY` / `SCHEMA_FILENAME`). Le dossier caché est déjà
ignoré par le scan, le watcher, les lieux et les tests. Créé à la première
ouverture d'un coffre.

```json
{
  "version": 1,
  "custom": [
    { "slug": "collection", "label": "Collection", "kind": "text", "order": 0, "hidden": false },
    { "slug": "mouvement", "label": "Mouvement", "kind": "text", "order": 1, "hidden": false },
    { "slug": "type", "label": "Type", "kind": "text", "order": 2, "hidden": false },
    { "slug": "vu-en-vrai", "label": "Vu en vrai", "kind": "boolean", "order": 3, "hidden": false }
  ],
  "conventional": {
    "title": { "label": "Titre", "hidden": false },
    "artist": { "label": "Artiste", "hidden": false },
    "year": { "label": "Année", "hidden": false },
    "favorite": { "label": "Favori", "hidden": false },
    "comment": { "label": "Commentaire", "hidden": false }
  },
  "refusedTags": [],
  "firstOpenDone": false
}
```

- `custom` : champs custom, dans l'ordre d'affichage. `kind` vaut `text` ou
  `boolean`. `hidden` masque le champ sans le supprimer.
- `conventional` : libellé et masquage des champs conventionnés.
- `refusedTags` : tags détectés que l'utilisateur a refusé de convertir ; la
  question ne revient pas.
- `firstOpenDone` : drapeau de première ouverture, une fois l'invite traitée.

Lecture tolérante : un fichier absent est créé avec les valeurs par défaut ; un
fichier corrompu reste sur le disque et l'application retombe sur les défauts
sans le réécrire.

Gestion : les réglages et le panneau modifient le schéma (ajout, libellé,
masquage, suppression) sans toucher aux images, sauf renommage d'un champ
custom : les tags suivent alors après confirmation. Dans les réglages, les
modifications restent un brouillon jusqu'à « Enregistrer les réglages » ;
Échap ferme sans rien appliquer, après confirmation si le brouillon est modifié.
Une modification de schéma relit le catalogue
avec le nouveau découpage des mots-clés. À la première ouverture, une invite
unique propose d'adopter les préfixes détectés ; un refus est mémorisé dans
`refusedTags` avec `firstOpenDone`. Un préfixe inconnu reste libre tant que
l'utilisateur ne le convertit pas explicitement.

Le schéma traverse l'IPC sous forme de copie simple (`cloneFieldSchema`) : les
proxys Svelte 5 ne sont pas clonables par Electron, un envoi direct échoue avec
« An object could not be cloned ».

## Édition du vocabulaire

Un champ custom texte expose, dans les réglages, une icône discrète qui ouvre
une modale listant ses valeurs réellement présentes dans le coffre, avec le
nombre d'œuvres. Renommer ou supprimer une valeur réécrit immédiatement toutes
les images concernées, sans passer par le brouillon des réglages : c'est une
opération sur les fichiers, pas sur les préférences. La comparaison ignore
casse et accents ; le renommage vers une valeur existante est refusé plutôt que
fusionné, et la suppression retire le tag en laissant les autres mots-clés
intacts. L'autocomplétion du coffre est mise à jour dans la foulée. Les champs
Base et les booléens n'ont pas de vocabulaire à éditer.

## Hors périmètre

- Double écriture et vocabulaires standard : ticket Interopérabilité.
- Migration des anciennes propriétés `Relation`, `IntellectualGenre`, `Type`.
- Types date, nombre ou liste ; champs calculés ; hiérarchie de tags.
