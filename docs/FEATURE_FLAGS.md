# Interrupteurs (feature flags)

Un admin peut mettre un module en pause, lancer une maintenance ou couper les appels API sans redéploiement. L'app **et** le serveur lisent les mêmes réglages. Mettre un module en pause ne supprime rien.

## Où

- Écran : `/?admin=true`, onglet « Interrupteurs ».
- Données : `artifacts/botola-v1/config/feature_flags/environments/{dev|staging|prod}` = `{ environment, flags }`, historique dans `config/feature_flags/logs`. Les deux sont écrits ensemble : sans historique, pas de changement.
- Règles pures et valeurs par défaut : `src/utils/flagRules.ts` et `functions/src/flagRules.ts`, **strictement identiques** (un test le vérifie).
- App : `useModule(module)` pour un module, `useFeatureFlags()` pour le reste (`FeatureFlagsProvider`, un seul abonnement).
- Serveur : `requireOpen(uid, module?)` dans `functions/src/flags.ts`, lu à chaque appel.

## Environnements

| Où tourne l'app | Réglages lus par l'app | Réglages lus par le serveur |
|---|---|---|
| Émulateurs (`npm run dev:emulators`) | `dev` | `dev` |
| `npm run dev` sur le projet partagé | `prod` | `prod` |
| Site de préproduction | `staging` | `prod` |
| Site public | `prod` | `prod` |

Il n'y a qu'un projet Firebase, donc un seul serveur : hors émulateurs, il applique toujours `prod`.

## Ce que fait chaque réglage

| Réglage | Effet en pause |
|---|---|
| `experimental_features.blitz_mode` | Inscription et équipe refusées. Un tournoi commencé reste visible, est calculé et payé. |
| `experimental_features.marketplace` | Packs, achats et ventes refusés. Un joueur peut retirer sa carte de la vente. |
| `experimental_features.ultimate_fantazia` | Équipe et transferts refusés. Classements et résultats visibles, journées toujours calculées. |
| `experimental_features.social_stories` | Bouton de partage masqué, récompense refusée. |
| `club_live` | `off`, `testers` (liste d'UID) ou `all`. Prêt pour le club ; aucun écran ne l'utilise encore. |
| `maintenance` | App fermée et actions refusées, sauf `allowed_users`. Les calculs et remboursements continuent. |
| `api_settings.enable_api_calls` | Plus aucun appel à API-Football. |
| `api_settings.max_daily_calls` | Plafond en plus de celui de l'abonnement. |
| `api_settings.enable_caching`, `cache_ttl_minutes` | Cache des classements, seulement si Redis est configuré. |
| `voice_chat`, `debug_mode`, `sync_intervals` | Pas encore utilisés, affichés comme tels et non modifiables. |

Limite : pendant une maintenance, les écritures directes dans Firestore (chat, favoris) ne sont pas bloquées par les règles ; seul l'écran l'est.

## Version des réglages

Avant `version: 2`, seule la maintenance avait un effet, et les documents contenaient `blitz_mode: false` alors que Blitz était ouvert. `resolveFlags` ignore donc ces anciennes valeurs (sauf la maintenance) tant qu'un admin n'a pas enregistré depuis l'écran. Sans cela, le déploiement aurait fermé des modules.

## Protéger une nouvelle action

Serveur, après le contrôle de connexion :

```ts
await requireOpen(uid, "blitz_mode"); // sans module : maintenance seulement
```

Ne jamais le mettre dans un calcul, un paiement ou un remboursement.

App :

```tsx
const { isOpen, isClosed } = useModule('blitz_mode'); // ni l'un ni l'autre pendant le chargement
if (isClosed) return <ClosedModule module="blitz_mode" />;
```

Le refus du serveur est traduit par `closedErrorKey(error)` (`src/utils/closedError.ts`).

Nouveau module : l'ajouter à `MODULES` et `DEFAULT_FLAGS` dans les deux `flagRules.ts`, à `MODULE_LABELS` dans `FeatureFlagsPanel.tsx`, et à `closed` dans les deux langues.
