# Fantazia : reprise et mise en service

## Invariants à conserver

- Les pièces sont virtuelles. Aucun paiement réel. Les pronostics débitent la mise et créditent le gain enregistré. Un gain ne change pas les points Fantazia.
- Ligue privée : classement de pronostics existant (rankMembers). La saison Fantazia de la ligue (useSeasonRanking, rankLeague) ne retient que les journées verrouillées après l'adhésion. Aucune migration ni remise à zéro.
- Fantazia : score_total de la composition terminée, sans nouvelle déduction des transferts. Blitz : classement par tournoi. Les plus riches : solde de pièces.
- L'estimation du match n'écrit rien. Les titulaires identifiables par club et nom reçoivent les points de buts et cartons, capitaine doublé. Une annulation recalcule le sous-total. Minutes, passes, remplacements, défense et coût des transferts attendent le calcul officiel. Le rang entre amis reste le rang confirmé. Sur Mon équipe, les événements des matchs de la journée sont agrégés ; sur un match, seul son effet est affiché. La latence du fournisseur n'est pas garantie.

## Mise en service, sur accord du responsable

1. Intégrer Mon équipe avant cette branche. Laisser VITE_FANTAZIA_DEFAULT vide. Vérifier l'adresse /?interface=nouvelle ; /?interface=ancienne force le retour sur cet appareil.
2. Pour la bascule autorisée, définir la variable de dépôt VITE_FANTAZIA_DEFAULT à true avant le prochain déploiement vérifié sur main. Une variable seule ne reconstruit pas le site. Pour annuler le défaut, remettre false et reconstruire. Le choix explicite enregistré sur un appareil est prioritaire. Garder les anciens écrans pendant la période d'observation, puis valider séparément leur retrait. Ne retirer aucun module.
3. Le déploiement du site ne publie pas les fonctions. Publier ensemble les fonctions setJoker, saveFantasyTeam, onGameweekLive et resolveGameweek, et les fonctions de synchronisation des matchs pour les corrections d'événements. Ne pas activer le Joker avant publication et vérification de ces fonctions.
4. Dans artifacts/botola-v1/public/data/fantasy/joker, configurer enabled (booléen) et price (entier positif ou nul, 1000 par défaut). Mettre enabled à false pour arrêter les nouvelles activations sans annuler les engagements déjà pris. Le premier Joker est gratuit par équipe persistante, les suivants gardent le prix accepté. Solde insuffisant au verrouillage : pas de débit, transferts normaux. Le retrait reste possible avant la limite.
5. Contrôler une journée réelle avec un but horodaté et une correction avant d'annoncer un délai inférieur à deux minutes. Vérifier également les joueurs homonymes, la fin de journée, le solde et le classement.

## Vérifications ciblées

- e2e/fin.spec.ts compare les deux tableaux avant et après et contrôle l'historique des pronostics. e2e/equipe.spec.ts couvre la composition, le transfert et le Blitz.
- functions/test/emulator/joker.test.ts vérifie le débit atomique. functions/test/unit/estimate.test.ts compare le barème provisoire au barème officiel.
- Utiliser uniquement les émulateurs pour les données de test. Laisser la suite complète à la vérification obligatoire de la PR.
