# 2026-12-10 — Audit lean et tokens de la passe de structure

**Période.** Passe de structure du pilotage, de la renumérotation des tickets à la livraison du ticket 31.

**Ce qui a coûté.** La réécriture intégrale de tickets déjà clairs, les alignements en cascade d'une même décision dans six à huit fichiers, les relectures de documents entiers, les rapports de sous-agents et deux incidents de parcours : le ticket 13 non suivi par git et `.obsidian/` effacé puis restauré.

**Ce qui a produit de la valeur.** Des identifiants stables, des statuts qui disent l'état réel, un frontmatter allégé, l'archivage automatique, et quatre règles qui réduisent le prochain coût : Definition of Ready, ticket d'une session, packet de revue, rétrospective lean.

**Poids tokens observé.**

| Activité | Poids | Raison |
| --- | --- | --- |
| Passe sur 31 tickets | dominant | lecture, réécriture, renommage et liens sur chaque fichier |
| Alignements en cascade | lourd | chaque décision a touché workflow, roadmap, AGENTS, modèles et bases |
| Conseil workflow | moyen | cinq pistes détaillées, utiles mais longues |
| Vérifications et rapports de sous-agents | moyen | greps, statuts, renommages, contrôles |
| Incidents | faible mais pur gaspillage | 13 non suivi, `.obsidian/` réécrit par le changement de branche |
| Compressions | moyen, nécessaire | mémoire de session |

**Lecture lean.** Le sur-traitement domine : reformuler un ticket clair, réécrire un document entier pour une ligne. Viennent ensuite le transport — les renommages en cascade — et les défauts — les deux incidents. L'attente en `À review` n'est pas un gaspillage : c'est un stock volontaire, borné par la demande de l'utilisateur.

**Expérience proposée.** Une seule : la Definition of Ready de cinq lignes, qui remplace la réécriture systématique et fait tomber le premier poste de coût.

**Décision de l'utilisateur.** Definition of Ready, ticket d'une session, packet de revue et rétrospective lean adoptés ; plafond de WIP refusé.

**Suivant.** Prochaine rétro après cinq tickets livrés depuis cette date.
