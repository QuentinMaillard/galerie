---
status: À affiner
order: 5
depends_on: []
spec: §5, §11.5
---

# F6 — Index et date d'ajout

## S1 — Savoir quand une œuvre est arrivée

**En tant qu'amateur, je veux savoir quand une œuvre est arrivée dans ma
collection, afin de revoir mes découvertes dans l'ordre du temps.**

**Particularités.**
- Date d'ajout = date de création système, repli sur la date de modification.
- Première détection enregistrée par l'app ; si la date système est antérieure,
  c'est elle qui prévaut.
- L'index est un cache assumé : reconstructible en rescannant, supprimable sans
  perte. Aucun écran de maintenance, aucun message de synchronisation.
- Exigence produit, pas technique : un fichier déplacé ou recopié dans le
  dossier ne doit pas produire de doublon visible ni perdre sa date de première
  détection quand c'est raisonnable.
- Aucune date affichée hors timeline. Pas de tri « date de fichier ».

**Critère observable.** Je réorganise deux sous-dossiers, je relance : aucune
œuvre ne change de mois dans la timeline, aucun doublon n'apparaît.

**Dépend de.** Rien, mais précède F5 (tri par défaut) et F7.
