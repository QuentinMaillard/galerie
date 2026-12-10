---
status: Refusée
top_prio: false
depends_on:
  - "[[4-Feature • Favori]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
---

# 15-Feature • Étiquettes du système

**Décision.** Refusée le 2026-12-09.

L'idée était que le coup de cœur écrive une étiquette couleur macOS et lise
l'étiquette existante comme favori. Trois raisons de ne pas le faire :

1. `docs/PRODUIT.md` §4 fait de `XMP-xmp:Marked` la source de vérité du favori, et
   précise que les étiquettes couleur du système ne sont ni lues ni modifiées.
2. Une étiquette couleur est propre à un système d'exploitation et ne voyage
   pas avec le fichier de façon fiable ; elle contredit « file as database ».
3. Deux sources pour un même état finissent toujours par diverger.

**Rouvrir ?** Seulement sur une story nouvelle qui montre un besoin que
`XMP-xmp:Marked` ne couvre pas, sans faire du label système une source de
vérité.
