import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { defineSecret } from "firebase-functions/params";
import {
    getOrFetch,
    getStandingsKey,
    isCacheEnabled,
} from "./cache";
import { readFlags } from "./flags";
import { FREE_LIMIT, utcDay } from "./syncPlan";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/**
 * Clé API-Football, gardée dans Secret Manager : firebase functions:secrets:set SPORTS_API_KEY.
 * Seules les fonctions qui la déclarent (`secrets: [SPORTS_API_KEY]`) y ont accès.
 * Sur les émulateurs : functions/.secret.local.
 */
export const SPORTS_API_KEY = defineSecret("SPORTS_API_KEY");

/** Vérifiée à l'appel : sans clé, les autres fonctions et les tests se chargent quand même. */
function readApiKey(): string {
    const apiKey = SPORTS_API_KEY.value().trim();
    if (!apiKey) throw new Error("Clé API-Football absente : voir DEPLOYMENT.md (firebase functions:secrets:set SPORTS_API_KEY).");
    return apiKey;
}

// API Configuration
// Reference: https://www.api-football.com/documentation-v3
const API_BASE_URL = "https://v3.football.api-sports.io";

// Supported leagues: Botola Pro 1, Ligue 1, Premier League, La Liga, Serie A
export const SUPPORTED_LEAGUES: Record<number, string> = {
    200: "Botola Pro",
    61: "Ligue 1",
    39: "Premier League",
    140: "La Liga",
    135: "Serie A",
};

const CURRENT_SEASON = 2026;

// ============================================
// API-FOOTBALL RESPONSE INTERFACES
// ============================================

export interface ApiFixture {
    fixture: {
        id: number;
        referee: string | null;
        date: string;
        timestamp: number;
        status: { long: string; short: string; elapsed: number | null };
    };
    league: { id: number; name: string; country: string; logo: string; round: string };
    teams: {
        home: { id: number; name: string; logo: string; winner: boolean | null };
        away: { id: number; name: string; logo: string; winner: boolean | null };
    };
    goals: { home: number | null; away: number | null };
    score: {
        halftime: { home: number | null; away: number | null };
        fulltime: { home: number | null; away: number | null };
        extratime: { home: number | null; away: number | null };
        penalty: { home: number | null; away: number | null };
    };
}

export interface ApiEvent {
    time: { elapsed: number; extra: number | null };
    team: { id: number; name: string; logo: string };
    player: { id: number; name: string };
    assist: { id: number | null; name: string | null };
    type: string;
    detail: string;
    comments: string | null;
}

interface ApiLineupPlayer {
    player: { id: number; name: string; number: number; pos: string; grid: string | null };
}

export interface ApiLineup {
    team: { id: number; name: string; logo: string };
    formation: string;
    startXI: ApiLineupPlayer[];
    substitutes: ApiLineupPlayer[];
}

export interface ApiOddsResponse {
    bookmakers: Array<{
        id: number;
        name: string;
        bets: Array<{
            id: number;
            name: string;
            values: Array<{ value: string; odd: string }>;
        }>;
    }>;
}

interface ApiStandingRecord {
    played: number;
    win: number;
    draw: number;
    lose: number;
    goals: { for: number; against: number };
}

interface ApiStanding {
    rank: number;
    team: { id: number; name: string; logo: string };
    points: number;
    goalsDiff: number;
    form: string | null;
    description: string | null;
    all: ApiStandingRecord;
    home: ApiStandingRecord;
    away: ApiStandingRecord;
}

// ============================================
// STATUS MAPPING
// ============================================

const STATUS_MAP: Record<string, string> = {
    "TBD": "SCHEDULED",
    "NS": "SCHEDULED",
    "1H": "LIVE_1ST_HALF",
    "HT": "HALF_TIME",
    "2H": "LIVE_2ND_HALF",
    "ET": "LIVE_2ND_HALF",
    "BT": "HALF_TIME",
    "P": "LIVE_2ND_HALF",
    "SUSP": "POSTPONED",
    "INT": "LIVE",
    "FT": "FINISHED",
    "AET": "FINISHED",
    "PEN": "FINISHED",
    "PST": "POSTPONED",
    "CANC": "CANCELLED",
    "ABD": "CANCELLED",
    "AWD": "FINISHED",
    "WO": "FINISHED",
};

// ============================================
// GRID TO PITCH COORDINATES
// ============================================

/**
 * API-Football returns player grid positions as "row:column".
 * Row 1 = GK, higher rows = closer to opponent goal.
 * We convert to x,y percentage coordinates for the SoccerPitch component.
 */
function gridToCoordinates(grid: string | null, formation: string): { x: number; y: number } {
    if (!grid) return { x: 50, y: 50 };

    const [row, col] = grid.split(":").map(Number);
    const formationRows = formation.split("-").map(Number);
    const totalRows = formationRows.length + 1; // +1 for GK

    // Y: GK at y=90 (bottom), striker at y=15 (top)
    const y = 90 - ((row - 1) / Math.max(totalRows - 1, 1)) * 75;

    // X: Distribute columns evenly across width
    const playersInThisRow = row === 1 ? 1 : (formationRows[row - 2] || 1);
    if (playersInThisRow <= 1) {
        return { x: 50, y: Math.round(y) };
    }
    const spacing = 80 / (playersInThisRow - 1);
    const x = 10 + (col - 1) * spacing;

    return { x: Math.round(x), y: Math.round(y) };
}

// ============================================
// API QUOTA TRACKING
// ============================================

interface ApiQuotaLog {
    timestamp: FieldValue;
    endpoint: string;
    success: boolean;
    status_code?: number;
    error_message?: string;
    requests_remaining?: number;
    requests_limit?: number;
    response_time_ms: number;
    date_key: string; // YYYY-MM-DD for daily aggregation
}

async function logApiCall(
    endpoint: string,
    success: boolean,
    responseTimeMs: number,
    statusCode?: number,
    errorMessage?: string,
    quotaHeaders?: { remaining?: number; limit?: number }
) {
    try {
        const now = new Date();
        const dateKey = now.toISOString().split('T')[0]; // YYYY-MM-DD

        const logData: ApiQuotaLog = {
            timestamp: FieldValue.serverTimestamp(),
            endpoint,
            success,
            // Firestore refuse `undefined` : sans ces conditions, aucun appel n'était enregistré
            ...(statusCode !== undefined && { status_code: statusCode }),
            ...(errorMessage !== undefined && { error_message: errorMessage }),
            ...(quotaHeaders?.remaining !== undefined && { requests_remaining: quotaHeaders.remaining }),
            ...(quotaHeaders?.limit !== undefined && { requests_limit: quotaHeaders.limit }),
            response_time_ms: responseTimeMs,
            date_key: dateKey,
        };

        await db.collection("artifacts").doc(APP_ID)
            .collection("admin").doc("api_monitoring")
            .collection("calls").add(logData);

        // Update daily aggregate
        const dailyRef = db.collection("artifacts").doc(APP_ID)
            .collection("admin").doc("api_monitoring")
            .collection("daily_stats").doc(dateKey);

        await dailyRef.set({
            date: dateKey,
            total_calls: FieldValue.increment(1),
            successful_calls: FieldValue.increment(success ? 1 : 0),
            failed_calls: FieldValue.increment(success ? 0 : 1),
            total_response_time: FieldValue.increment(responseTimeMs),
            last_updated: FieldValue.serverTimestamp(),
            ...(quotaHeaders?.remaining !== undefined && { last_remaining: quotaHeaders.remaining }),
            ...(quotaHeaders?.limit !== undefined && { last_limit: quotaHeaders.limit }),
        }, { merge: true });

    } catch (err) {
        logger.error("Failed to log API call", { err });
    }
}

// ============================================
// API HEALTH TRACKING
// ============================================

async function updateApiHealth(success: boolean, error?: string) {
    try {
        const healthRef = db.collection("artifacts").doc(APP_ID)
            .collection("admin").doc("api_health")
            .collection("status").doc("current");

        if (success) {
            await healthRef.set({
                isOnline: true,
                lastSuccessfulCall: FieldValue.serverTimestamp(),
                consecutiveFailures: 0,
            }, { merge: true });
        } else {
            const current = await healthRef.get();
            const currentFailures = current.data()?.consecutiveFailures || 0;
            const newFailures = currentFailures + 1;

            // Exponential backoff calculation
            const retryDelays = [30000, 60000, 300000, 900000]; // 30s, 1m, 5m, 15m
            const retryDelay = retryDelays[Math.min(newFailures - 1, retryDelays.length - 1)];

            await healthRef.set({
                isOnline: newFailures < 3,
                consecutiveFailures: newFailures,
                lastError: error || 'Unknown error',
                estimatedRecoveryTime: Date.now() + retryDelay,
                lastFailure: FieldValue.serverTimestamp(),
            }, { merge: true });
        }
    } catch (err) {
        logger.error("Failed to update API health", { err });
    }
}

// ============================================
// API FETCH HELPER (Direct, no cache)
// ============================================

/** Les appels sont espacés, même lancés ensemble : 10 par minute avec l'offre gratuite, 5 par seconde avec l'offre Pro. */
const FREE_GAP_MS = 6500;
const PAID_GAP_MS = 250;
/** Prudent jusqu'à la première réponse, qui indique l'offre. */
let gapMs = FREE_GAP_MS;
let lastSlot = 0;
async function waitForSlot() {
    const now = Date.now();
    lastSlot = Math.max(now, lastSlot + gapMs);
    if (lastSlot > now) await new Promise((resolve) => setTimeout(resolve, lastSlot - now));
}

/**
 * Direct API fetch without caching.
 * Use this only when you specifically need to bypass cache.
 */
export async function fetchFromApiDirect(endpoint: string): Promise<unknown[] | null> {
    const { enable_api_calls: isEnabled, max_daily_calls: maxCalls } = (await readFlags()).api_settings;
    if (!isEnabled) throw new Error("Appels API coupés par un admin (interrupteurs).");
    const today = await db.doc(`artifacts/${APP_ID}/admin/api_monitoring/daily_stats/${utcDay(Date.now())}`).get();
    if (Number(today.data()?.total_calls) >= maxCalls) throw new Error(`Plafond de ${maxCalls} appels API par jour atteint (interrupteurs).`);
    const apiKey = readApiKey();
    await waitForSlot();
    const startTime = Date.now();
    let statusCode: number | undefined;
    let errorMessage: string | undefined;
    const quotaHeaders: { remaining?: number; limit?: number } = {};

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                "x-apisports-key": apiKey,
                "Content-Type": "application/json",
            },
        });

        statusCode = response.status;

        // Extract quota headers
        const remaining = response.headers.get("x-ratelimit-requests-remaining");
        const limit = response.headers.get("x-ratelimit-requests-limit");
        if (remaining) quotaHeaders.remaining = parseInt(remaining, 10);
        if (limit) {
            quotaHeaders.limit = parseInt(limit, 10);
            gapMs = quotaHeaders.limit > FREE_LIMIT ? PAID_GAP_MS : FREE_GAP_MS;
        }

        const responseTime = Date.now() - startTime;

        if (!response.ok) {
            const body = await response.text();
            errorMessage = `API Error ${response.status}: ${response.statusText}`;
            logger.error("API Error", { status: response.status, body, endpoint });
            
            // Log failed call
            await logApiCall(endpoint, false, responseTime, statusCode, errorMessage, quotaHeaders);
            await updateApiHealth(false, errorMessage);
            
            throw new Error(errorMessage);
        }

        const data = await response.json();

        if (data.errors && Object.keys(data.errors).length > 0) {
            errorMessage = `API errors: ${JSON.stringify(data.errors)}`;
            logger.error("API returned errors", { errors: data.errors, endpoint });
            
            // Log failed call
            await logApiCall(endpoint, false, responseTime, statusCode, errorMessage, quotaHeaders);
            await updateApiHealth(false, errorMessage);
            
            throw new Error(errorMessage);
        }

        logger.info("API fetch OK", { endpoint, results: data.results, remaining: quotaHeaders.remaining });
        
        // Log successful call
        await logApiCall(endpoint, true, responseTime, statusCode, undefined, quotaHeaders);
        await updateApiHealth(true);
        
        return data.response;
    } catch (error) {
        const responseTime = Date.now() - startTime;
        if (!errorMessage) {
            errorMessage = error instanceof Error ? error.message : String(error);
        }
        
        // Log failed call if not already logged
        if (statusCode === undefined) {
            await logApiCall(endpoint, false, responseTime, undefined, errorMessage, quotaHeaders);
            await updateApiHealth(false, errorMessage);
        }
        
        logger.error("API Fetch Error", { endpoint, error });
        throw error;
    }
}

// ============================================
// CACHED API FETCH WRAPPERS
// ============================================

/**
 * Fetch standings with caching.
 * Durée réglée par un admin, 6 h par défaut.
 */
async function fetchStandingsCached(
    leagueId: number,
    season: number
): Promise<unknown[] | null> {
    const endpoint = `/standings?league=${leagueId}&season=${season}`;
    const cacheKey = getStandingsKey(leagueId, season);

    const { enable_caching: isCaching, cache_ttl_minutes: ttlMinutes } = (await readFlags()).api_settings;
    if (!isCaching || !isCacheEnabled()) {
        logger.debug("Cache disabled, fetching standings directly", { leagueId, season });
        return fetchFromApiDirect(endpoint);
    }

    logger.debug("Fetching standings with cache", { leagueId, season, cacheKey });

    return getOrFetch(
        cacheKey,
        ttlMinutes * 60,
        async () => {
            const data = await fetchFromApiDirect(endpoint);
            return data;
        }
    );
}

// ============================================
// DATA MAPPERS
// ============================================

export function mapFixtureToMatch(f: ApiFixture) {
    const kickoffDate = new Date(f.fixture.date);
    const time = kickoffDate.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Africa/Casablanca",
    });

    const apiStatus = f.fixture.status.short;
    // Match terminé sans score (forfait) : annulé, donc remboursé, plutôt que payé à 0-0
    const mapped = STATUS_MAP[apiStatus] || "LIVE";
    const status = mapped === "FINISHED" && f.goals.home === null ? "CANCELLED" : mapped;

    return {
        id: `api_${f.fixture.id}`,
        api_id: f.fixture.id,
        competition: SUPPORTED_LEAGUES[f.league.id] || f.league.name,
        league_id: f.league.id,
        league_logo: f.league.logo,
        league_round: f.league.round?.replace(/^Regular Season - /, "Journée ") ?? null,
        home: f.teams.home.name,
        away: f.teams.away.name,
        home_id: f.teams.home.id,
        away_id: f.teams.away.id,
        homeLogo: f.teams.home.logo,
        awayLogo: f.teams.away.logo,
        time,
        kickoff_at: Timestamp.fromMillis(f.fixture.timestamp * 1000),
        status,
        minute: f.fixture.status.elapsed || 0,
        score: {
            h: f.goals.home ?? 0,
            a: f.goals.away ?? 0,
        },
        score_halftime: f.score.halftime,
        score_fulltime: f.score.fulltime,
        score_extratime: f.score.extratime,
        score_penalty: f.score.penalty,
        hadPenaltyShootout: apiStatus === "PEN",
        penaltyScore: f.score.penalty?.home != null ? {
            h: f.score.penalty.home,
            a: f.score.penalty.away ?? 0,
        } : null,
        referee: f.fixture.referee,
        updated_at: FieldValue.serverTimestamp(),
    };
}

export function mapEvent(e: ApiEvent, fixtureId: number, homeTeamId: number, index: number) {
    let type = "OTHER";
    if (e.type === "Goal") type = "GOAL";
    else if (e.type === "Card" && e.detail.includes("Yellow")) type = "CARD_YELLOW";
    else if (e.type === "Card" && e.detail.includes("Red")) type = "CARD_RED";
    else if (e.type === "subst") type = "SUBSTITUTION";
    else if (e.type === "Var") type = "VAR";

    const isCancelled = e.type === "Goal" && (
        (e.comments != null && e.comments.includes("cancelled")) ||
        e.detail === "Missed Penalty"
    );

    return {
        id: `evt_${fixtureId}_${e.time.elapsed}_${index}`,
        match_id: `api_${fixtureId}`,
        type,
        minute: e.time.elapsed + (e.time.extra || 0),
        extra_minute: e.time.extra,
        team: e.team.id === homeTeamId ? "home" : "away",
        player_main: e.player?.name || null,
        player_assist: e.assist?.name || null,
        detail: e.detail,
        is_cancelled: isCancelled,
        timestamp: Date.now(),
    };
}

export function mapLineup(lineup: ApiLineup, isHome: boolean) {
    const formation = lineup.formation || "4-4-2";

    // Le placement manque souvent en Botola : on le déduit alors de l'ordre (gardien, défense, milieu, attaque)
    const hasGrid = lineup.startXI.every((p) => p.player.grid);
    const slots = [1, ...formation.split("-").map(Number)]
        .flatMap((size, row) => Array.from({ length: size }, (_, col) => `${row + 1}:${col + 1}`));

    const starters = lineup.startXI.map((p, index) => {
        const coords = gridToCoordinates(hasGrid ? p.player.grid : slots[index] ?? null, formation);
        return {
            name: p.player.name,
            num: p.player.number,
            pos: p.player.pos,
            x: coords.x,
            y: isHome ? coords.y : 100 - coords.y,
        };
    });

    const bench = lineup.substitutes.map((p) => p.player.name);

    return { formation, starters, bench };
}

// ============================================
// FIRESTORE PATH HELPERS
// ============================================

export function getMatchRef(matchId: string) {
    return db.collection("artifacts").doc(APP_ID)
        .collection("public").doc("data")
        .collection("matches").doc(matchId);
}

export function getEventRef(eventId: string) {
    return db.collection("artifacts").doc(APP_ID)
        .collection("public").doc("data")
        .collection("match_events").doc(eventId);
}

function getStandingsRef(leagueId: number) {
    return db.collection("artifacts").doc(APP_ID)
        .collection("public").doc("data")
        .collection("standings").doc(`league_${leagueId}`);
}

/** Zone du classement, déduite du champ `description` de l'API (RG-I03). */
function mapZone(description: string | null): string {
    const text = (description || "").toLowerCase();
    if (text.includes("relegation")) return "RELEGATION";
    if (text.includes("conference")) return "CONFERENCE";
    if (text.includes("champions league")) return "CHAMPIONS_LEAGUE";
    if (text.includes("europa") || text.includes("confederation cup")) return "EUROPA";
    return "NONE";
}

function mapRecord(record: ApiStandingRecord) {
    return {
        played: record.played,
        won: record.win,
        drawn: record.draw,
        lost: record.lose,
        goals_for: record.goals.for,
        goals_against: record.goals.against,
    };
}

/** Enregistre un classement ; l'ordre est celui du fournisseur (RG-I01). */
async function saveStandings(leagueId: number, standings: ApiStanding[]) {
    await getStandingsRef(leagueId).set({
        league_id: leagueId,
        league_name: SUPPORTED_LEAGUES[leagueId],
        season: CURRENT_SEASON,
        standings: standings.map((s) => ({
            rank: s.rank,
            team: s.team.name,
            team_id: s.team.id,
            team_logo: s.team.logo,
            points: s.points,
            goal_diff: s.goalsDiff,
            form: s.form || "",
            zone: mapZone(s.description),
            ...mapRecord(s.all),
            home: mapRecord(s.home),
            away: mapRecord(s.away),
        })),
        updated_at: FieldValue.serverTimestamp(),
    });
}

// ============================================
// CLOUD FUNCTIONS
// ============================================

/** Met à jour les classements demandés. Un échec sur l'un n'empêche pas les autres. */
export async function refreshStandings(leagueIds: number[]): Promise<boolean> {
    let ok = true;
    for (const leagueId of leagueIds) {
        try {
            const response = await fetchStandingsCached(leagueId, CURRENT_SEASON) as Array<{ league?: { standings?: ApiStanding[][] } }> | null;
            const standings = response?.[0]?.league?.standings?.[0];
            if (standings) await saveStandings(leagueId, standings);
        } catch (error) {
            ok = false;
            logger.error("Standings sync error", { leagueId, error: String(error) });
        }
    }
    return ok;
}

/**
 * Get API quota statistics (admin only).
 * Returns aggregated stats for monitoring dashboard.
 */
export const getApiQuotaStats = onCall(async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Auth required");

    try {
        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);
        const startDate = last30Days.toISOString().split('T')[0];

        const statsRef = db.collection("artifacts").doc(APP_ID)
            .collection("admin").doc("api_monitoring")
            .collection("daily_stats");

        const snapshot = await statsRef
            .where("date", ">=", startDate)
            .orderBy("date", "desc")
            .limit(30)
            .get();

        const stats = snapshot.docs.map(doc => ({
            date: doc.id,
            ...doc.data()
        })) as any[];

        // Get recent individual calls for detailed analysis
        const callsRef = db.collection("artifacts").doc(APP_ID)
            .collection("admin").doc("api_monitoring")
            .collection("calls");

        const recentCalls = await callsRef
            .orderBy("timestamp", "desc")
            .limit(100)
            .get();

        const calls = recentCalls.docs.map(doc => doc.data());

        // Calculate aggregates
        const totalCalls = stats.reduce((sum: number, s: any) => sum + (s.total_calls || 0), 0);
        const successfulCalls = stats.reduce((sum: number, s: any) => sum + (s.successful_calls || 0), 0);
        const failedCalls = stats.reduce((sum: number, s: any) => sum + (s.failed_calls || 0), 0);
        const avgResponseTime = totalCalls > 0 
            ? Math.round(stats.reduce((sum: number, s: any) => sum + (s.total_response_time || 0), 0) / totalCalls)
            : 0;

        // Get current quota from latest entry
        const latest = stats[0] as any;
        const currentQuota = {
            remaining: latest?.last_remaining || 0,
            limit: latest?.last_limit || 100,
            used: (latest?.last_limit || 100) - (latest?.last_remaining || 0),
            usagePercent: latest?.last_limit 
                ? ((latest.last_limit - (latest.last_remaining || 0)) / latest.last_limit) * 100
                : 0,
        };

        return {
            success: true,
            stats,
            calls,
            summary: {
                totalCalls,
                successfulCalls,
                failedCalls,
                successRate: totalCalls > 0 ? (successfulCalls / totalCalls) * 100 : 0,
                avgResponseTime,
                currentQuota,
            },
        };
    } catch (error) {
        logger.error("Error fetching API quota stats", { error });
        throw new HttpsError("internal", "Failed to fetch API quota stats");
    }
});
