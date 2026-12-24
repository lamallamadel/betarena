# Nouveau Fantazia : maquettes, textes et écarts

**Intégré à l'app le 24/12/2026.** Les cinq composants proposés sont dans `src/features/fantasy/components/`, et leur brouillon `fantazia.tsx` est retiré. Ce document reste la référence des maquettes et des décisions.

Maquettes (43 vues) : https://claude.ai/artifact/RfPrZMvPtekNGqkQqkwJWW
Pages « Téléphone », « Ordinateur », « Arabe et clair ». Les noms, prix, points et matchs y sont inventés ; les clubs sont réels.

## Décision du propriétaire (24/12/2026)
- Fantazia garde quatre rubriques : Mon équipe, Marché, Transferts, Classement.
- Blitz reçoit trois onglets : Blitz, Mes cartes, Résultats.

## Écrans et composants
| Écran | Composants proposés | Composants de l'app |
| --- | --- | --- |
| 1 Commencer | `PackRow` | `BannerHero`, `SectionTitle` |
| 2 Détail d'un pack | `BudgetBar` | terrain, maillots, `Dialog`, `SectionTitle` |
| 3 Marché | `PositionFilter`, `MarketRow`, `BudgetBar` | `TabStrip`, `Notice` |
| 4 Fiche d'un joueur | `BudgetBar` | maillots, `SectionTitle`, `Notice` |
| 5 Mon équipe | `BudgetBar` | terrain, banc, `TabStrip`, `Dialog` |
| 6 Transferts | `TransferPair`, `BudgetBar` | `TabStrip`, `Notice` |
| 7 Classement | aucun | `TabStrip`, `PlayerInitials`, `Notice` |
| 8 Admin | aucun | `TabStrip`, champs de `admin/fantasy/ui.tsx` |

Sur le banc : deux boutons « Monter » et « Descendre » changent l'ordre 1, 2, 3 (le glisser seul ne marche pas au clavier).

## Écarts avec la demande, et pourquoi
1. **Blitz sur téléphone.** Le menu du bas a déjà cinq entrées. Sans son onglet dans Fantazia, Blitz n'y serait plus accessible : une ligne « Blitz » est ajoutée en bas de Commencer et de Mon équipe.
2. **Résultats rangés dans Blitz.** Les points de la dernière journée restent visibles dans le Classement (colonne J11), et le détail dans la fiche de chaque joueur.
3. **Marché sur ordinateur.** Pas d'onglet Marché : il est à côté du terrain dans Mon équipe. L'adresse du marché peut ouvrir cette même page.
4. **Nom sur le terrain.** Seul le nom de famille est écrit, sans l'initiale, pour tenir sous le maillot. Les noms très longs restent coupés ; le nom complet est dans le panneau du joueur.
5. **Capitaine.** Le « C » garde le jaune actuel de l'app, alors que `gold` est réservé aux pièces.
6. **Classement général ou ligue.** Une liste déroulante, et non une deuxième rangée d'onglets sous la première.
7. **Vues non dessinées.** Admin sur téléphone (la mise en page actuelle ne s'y prête pas) ; sur ordinateur, un seul état pour les écrans 2, 4, 6 et 7 ; en arabe et en clair, le téléphone seulement.
8. **Fenêtres.** Elles sont redessinées dans les maquettes avec l'aspect de `Dialog`. Dans l'app, utiliser `Dialog`.

## Questions de règles à trancher
- Moins de 60 minutes jouées : combien de points ? La demande ne donne que « 60 min et plus : 2 ».
- Peut-on vider son budget et rester bloqué avec une place libre ? Les maquettes laissent faire ; « Retirer » permet d'en sortir.
- Un prix corrigé par l'admin change-t-il le budget de ceux qui ont déjà le joueur ? Les maquettes disent seulement qu'il compte à partir de la journée suivante.

## À corriger dans l'app
`Jersey.tsx` connaît « Raja CA », « AS FAR », « RS Berkane », « MAS Fès », « OC Safi » et « HUS Agadir ». L'import écrit « Raja Casablanca », « FAR Rabat », « Renaissance Berkane », « Maghreb Fès » et « Hassania Agadir » : ces clubs n'ont pas leur couleur.

## Textes français proposés
| Où | Texte |
| --- | --- |
| Commencer, titre | Compose ton équipe |
| Commencer, sous-titre | 15 joueurs de Botola, un budget de 100. Pars d'un pack et change ce que tu veux. |
| Commencer, liste | Choisis un pack |
| Commencer, action | Partir de zéro |
| Règles 1 | Choisis 15 joueurs. 2 gardiens, 5 défenseurs, 5 milieux, 3 attaquants. Pas plus de 3 du même club. |
| Règles 2 | Marque des points. Buts, passes et temps de jeu réels. Ton capitaine compte double. |
| Règles 3 | Gagne des pièces. 10 pièces par point, et ta place au classement de la saison. |
| Le Verrou | Défendre d'abord |
| Tiki-taka | Le jeu au milieu |
| Contre-attaque | Deux attaquants chers, un bloc solide |
| Tout pour l'attaque | Trois attaquants, plus de risque derrière |
| Les Pépites | Joueurs peu chers, budget de reste |
| Pack, aide | Touche ces joueurs pour voir les options. Tu pourras aussi tout changer après. |
| Pack, options | Défenseur : 3 options · Reste 3 · Garder ce choix |
| Pack, action | Prendre ce pack |
| Barre | Budget restant · Joueurs |
| Marché, recherche | Chercher un joueur |
| Marché, filtres | Tous les clubs · Prix max · Plus chers · Moins chers · De A à Z |
| Marché, choisi | Dans ton équipe |
| Marché, refus | Il te manque 1,5 · Tu as déjà 3 joueurs du Raja Casablanca · Tu as déjà 5 milieux |
| Marché, vide | Aucun joueur trouvé. Vérifie le nom, ou enlève un filtre. Effacer les filtres |
| Fiche | Prix · Points · Prochain match, journée 12 · Points par journée · Voir les 11 journées |
| Fiche, vide | Pas encore de points. Ses points s'afficheront ici après son premier match. |
| Fiche, action | Ajouter pour 8 · Retirer |
| Équipe, incomplète | Il manque 1 titulaire et 4 remplaçants. Ajouter 5 joueurs |
| Équipe, sans capitaine | Choisis un capitaine parmi tes titulaires. |
| Équipe, action | Enregistrer · Enregistrée · Préparer la journée 13 |
| Équipe, joueur | Nommer capitaine · Échanger avec · Retirer de l'équipe |
| Transferts | 1 transfert gratuit · Sort · Entre · Gratuit · −4 points |
| Transferts, coût | Le deuxième transfert te coûte 4 points. Confirmer, −4 points |
| Transferts, résumé | Budget avant · Budget après · Transferts gratuits restants · Points retirés |
| Transferts, vide | Aucun transfert prévu. Tu en as 1 gratuit cette journée. Sans changement, tu en auras 2 à la prochaine, et 5 au maximum. |
| Classement | Ta place · 6 points derrière Yassine_10 |
| Classement, début | La saison commence. Ta place s'affichera ici à la fin de la première journée. Tout le monde part de 0. |
| Admin, prix | Prix de 4 à 12, par pas de 0,5. Un nouveau prix compte à partir de la journée suivante. Modifié, était 9,5 |
| Admin, pack | Coût du pack · Dépasse le budget de 2 · À corriger · Publier le pack |

L'arabe des maquettes est un brouillon, à relire par une personne qui le parle.
