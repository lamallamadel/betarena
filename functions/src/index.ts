/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import { setGlobalOptions } from "firebase-functions";

// Start writing functions
// https://firebase.google.com/docs/functions/typescript

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({ maxInstances: 10 });

// Export Resolution Engine functions
export { resolveMatch, onMatchFinished } from "./resolveMatch";

// Export Fantasy Team (Module M) functions
export { resolveGameweek, onGameweekLive } from "./resolveGameweek";
export { saveFantasyTeam, setJoker, scheduledGameweekLock } from "./fantasy";

// Export Blitz (Module N) functions
export { resolveBlitz, onBlitzCompleted } from "./resolveBlitz";

// Export Social (Module Partage) functions
export { rewardShare } from "./social";
export { createProfile, placeBet, buyShopItem, claimDailyBonus, equipShopItem } from "./economy";
export { joinBlitz, submitBlitzLineup } from "./blitz";

// Export Marketplace (Module L) functions
export { buyMarketListing, listCard, cancelListing, buyPack } from "./marketplace";

// Export Marketplace Error Tracking functions
export { getMarketplaceErrorStats } from "./errorTracking";

// Export Sports API functions
export { getApiQuotaStats } from "./sportsapi";
export { syncFixtures, syncLiveMatch, syncStandings, syncAllLive, scheduledFixtureSync, scheduledLiveSync } from "./matchSync";

// Export Cache management functions
export { 
    invalidateFixturesCache,
    invalidateLiveCache,
    invalidateStandingsCache,
    invalidateEventsCache,
    invalidateLineupsCache,
    invalidateOddsCache,
    clearCache,
    getCacheInfo
} from "./cache";

// Export Feature Flags initialization function
export { initializeFeatureFlags } from "./initializeFeatureFlags";

// Export Admin Management functions
export { 
    grantAdminAccess, 
    revokeAdminAccess, 
    listAdmins, 
    checkAdminStatus 
} from "./adminManagement";

// export const helloWorld = onRequest((request, response) => {
//   logger.info("Hello logs!", {structuredData: true});
//   response.send("Hello from Firebase!");
// });

// Chat (signalements)
export { reportMessage } from "./chat";
export { onProfileWritten } from "./leaderboard";
export { createLeague, joinLeague, leaveLeague } from "./leagues";
