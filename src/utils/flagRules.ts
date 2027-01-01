/**
 * Règles des interrupteurs, sans accès à la base.
 * Ce fichier existe en double, à l'identique : src/utils/flagRules.ts et functions/src/flagRules.ts.
 * Un test refuse toute différence entre les deux.
 */

export type Environment = 'dev' | 'staging' | 'prod';

/** Modules que l'admin peut mettre en pause. Fermer un module ne supprime rien. */
export const MODULES = ['ultimate_fantazia', 'blitz_mode', 'marketplace', 'social_stories'] as const;
export type ModuleKey = typeof MODULES[number];

export const CLUB_LIVE_ACCESS = ['off', 'testers', 'all'] as const;
export type ClubLiveAccess = typeof CLUB_LIVE_ACCESS[number];

export interface FeatureFlagsConfig {
    /** Absent ou 1 : réglages d'avant le branchement des interrupteurs, voir resolveFlags. */
    version: number;
    debug_mode: boolean;
    /** voice_chat n'existe pas encore : le réglage est gardé, sans effet. */
    experimental_features: Record<ModuleKey | 'voice_chat', boolean>;
    /** Le club de quartier : fermé, réservé aux testeurs (uid), ou ouvert à tous. */
    club_live: { access: ClubLiveAccess; testers: string[] };
    sync_intervals: {
        match_polling_seconds: number;
        leaderboard_refresh_seconds: number;
        chat_refresh_seconds: number;
        api_quota_check_minutes: number;
    };
    api_settings: {
        enable_api_calls: boolean;
        /** Plafond ajouté à celui de l'abonnement API-Football. */
        max_daily_calls: number;
        enable_caching: boolean;
        cache_ttl_minutes: number;
    };
    maintenance: { enabled: boolean; message: string; allowed_users: string[] };
    last_updated: number;
    updated_by: string;
}

export const FLAGS_VERSION = 2;

/** Sans réglage enregistré, l'app se comporte comme avant : tout est ouvert, sauf le club. */
export const DEFAULT_FLAGS: FeatureFlagsConfig = {
    version: FLAGS_VERSION,
    debug_mode: false,
    experimental_features: { ultimate_fantazia: true, blitz_mode: true, marketplace: true, social_stories: true, voice_chat: false },
    club_live: { access: 'off', testers: [] },
    sync_intervals: { match_polling_seconds: 60, leaderboard_refresh_seconds: 30, chat_refresh_seconds: 5, api_quota_check_minutes: 15 },
    api_settings: { enable_api_calls: true, max_daily_calls: 10000, enable_caching: true, cache_ttl_minutes: 360 },
    maintenance: { enabled: false, message: '', allowed_users: [] },
    last_updated: 0,
    updated_by: 'system',
};

const asRecord = (value: unknown): Record<string, unknown> =>
    (typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {});

/** Valeurs enregistrées du même type que les valeurs par défaut ; les autres sont ignorées. */
const merge = <T extends object>(defaults: T, stored: unknown): T => {
    const source = asRecord(stored);
    return Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
        const found = source[key];
        if (Array.isArray(value)) return [key, Array.isArray(found) ? found.filter((item) => typeof item === 'string') : value];
        return [key, typeof found === typeof value ? found : value];
    })) as T;
};

/**
 * Réglages à appliquer d'après le document enregistré.
 * Avant la version 2, seule la maintenance avait un effet : « blitz_mode: false » était enregistré
 * alors que Blitz était ouvert. Ces anciennes valeurs sont donc ignorées, jusqu'à ce qu'un admin enregistre.
 */
export const resolveFlags = (stored: unknown): FeatureFlagsConfig => {
    const source = asRecord(stored);
    const maintenance = merge(DEFAULT_FLAGS.maintenance, source.maintenance);
    const author = merge({ last_updated: DEFAULT_FLAGS.last_updated, updated_by: DEFAULT_FLAGS.updated_by }, source);
    if (typeof source.version !== 'number' || source.version < FLAGS_VERSION) return { ...DEFAULT_FLAGS, ...author, maintenance };

    const clubLive = merge(DEFAULT_FLAGS.club_live, source.club_live);
    return {
        ...author,
        version: source.version,
        debug_mode: source.debug_mode === true,
        experimental_features: merge(DEFAULT_FLAGS.experimental_features, source.experimental_features),
        club_live: { ...clubLive, access: CLUB_LIVE_ACCESS.includes(clubLive.access) ? clubLive.access : 'off' },
        sync_intervals: merge(DEFAULT_FLAGS.sync_intervals, source.sync_intervals),
        api_settings: merge(DEFAULT_FLAGS.api_settings, source.api_settings),
        maintenance,
    };
};

export const isInMaintenance = ({ maintenance }: FeatureFlagsConfig, uid: string) =>
    maintenance.enabled && !maintenance.allowed_users.includes(uid);

export const isModuleOpen = (flags: FeatureFlagsConfig, module: ModuleKey) => flags.experimental_features[module];

export const canUseClubLive = ({ club_live: { access, testers } }: FeatureFlagsConfig, uid: string) =>
    access === 'all' || (access === 'testers' && testers.includes(uid));
