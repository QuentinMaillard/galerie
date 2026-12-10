---
status: En cours
top_prio: false
depends_on: []
epic:
branch: doc/context-lean
branch_url:
---

# 32-Doc • Contexte des agents allégé

**Valeur.** Un agent qui attaque un ticket doit charger la règle qui le concerne,
pas un monolithe : moins de tokens, moins de dérives entre documents.

## S1 — Un seul domicile par règle

**En tant qu'**implémenteuse, **quand** j'ouvre un ticket, **je veux** un router
court et des contrats séparés, **afin de** ne charger que ce que l'étape
demande.

**Particularités.**
- `AGENTS.md` devient un router de 60 lignes au plus : identité, contraintes
  non évidentes, layout, règles de sécurité, mémoire de session, pointeurs.
- Les Engineering Guidelines, les règles Git et la Definition of Done migrent
  dans `docs/engineering/CONTEXT.md`.
- Le parcours et les statuts gardent une seule maison : `docs/WORKFLOW.md`.
- Aucune règle n'est supprimée, seulement déplacée et pointée.

**Critère observable.** `AGENTS.md` fait 60 lignes ou moins ; chaque règle
déplacée se retrouve dans `docs/engineering/CONTEXT.md`, et le router y renvoie.

## S2 — Le contexte se vérifie par des tests

**En tant qu'**implémenteuse, **quand** je modifie le pilotage ou la
documentation, **je veux** que la cohérence soit vérifiée par `npm test`, **afin
de** constater la casse au lieu de la découvrir plus tard.

**Particularités.**
- Un test lit `groupOrder` de `_gestion/pilotage/tickets.base` et vérifie chaque `status` des
  tickets vivants.
- Un test résout chaque wikilink de `docs/`, par chemin puis par nom de fichier.
- Un test garde `AGENTS.md` sous 60 lignes.
- Aucune dépendance nouvelle : `node:fs` et Vitest suffisent.

**Critère observable.** `npm test` passe, et les trois tests échouent si l'on
casse volontairement un statut, un lien ou la taille du router.

## S3 — Chaque agent nomme ses entrées

**En tant qu'**implémenteuse, **quand** un agent démarre, **je veux** qu'il sache
exactement quels fichiers lire, **afin de** ne pas charger le dépôt entier.

**Particularités.**
- `igor` : router + `docs/engineering/CONTEXT.md` + le ticket.
- `product-owner` : `docs/WORKFLOW.md` + le ticket ; `docs/PRODUIT.md` sur demande.
- `plan` : router + code ; `docs/PRODUIT.md` sur demande.
- `reviewer` : `docs/engineering/CONTEXT.md` + le diff.
- Les personas et les permissions ne changent pas ; seuls les chemins d'entrée
  sont nommés.

**Critère observable.** Les quatre fichiers d'agent citent des chemins exacts,
et plus aucun ne dit seulement « lis l'AGENTS.md ».

**Dépend de.** Rien.

## À vérifier

- [ ] `AGENTS.md` fait 60 lignes ou moins et route vers `docs/WORKFLOW.md` et `docs/engineering/CONTEXT.md`.
- [ ] `docs/engineering/CONTEXT.md` contient les Engineering Guidelines, les règles Git et la Definition of Done, sans perte.
- [ ] `npm test` passe, dont les trois contrôles de `test/docs.test.ts`.
- [ ] Aucun ticket vivant ne porte un `status` hors de `groupOrder`.
- [ ] Chaque wikilink de `docs/` résout vers un fichier existant.
- [ ] Les quatre agents nomment leurs fichiers d'entrée exacts.
- [ ] `docs/WORKFLOW.md` est condensé sans perte normative : états, propriétaires, DoR, packet, archive et commit restent lisibles.

## Synthèse de session

**2026-12-10 — Allègement du contexte des agents**
- **État.** Branche `doc/context-lean` : `AGENTS.md` (router), `docs/PRODUIT.md` (spec), `docs/WORKFLOW.md` (parcours), pilotage dans `_gestion/` ; liens, bases et test réalignés, 394 tests verts.
- **Tranché.** Le router reste en anglais ; le détail français vit dans `docs/`. Le workflow garde toutes ses règles, seule la répétition tombe.
- **Pendant le dev (hors story).** Refacto `docs/` faite par l'utilisateur : archives séparées, `_templates` et bases sous `_gestion/pilotage/` ; chemins hérités corrigés et test anti-legacy ajouté ; `.obsidian/templates.json` local réaligné.
- **Ouvert.** `.obsidian/workspace.json` garde des onglets morts.
- **Ensuite.** Relire, ouvrir un ticket de gestion pour la refacto `docs/`, puis autoriser la poussée.
