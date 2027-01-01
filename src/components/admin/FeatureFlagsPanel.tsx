import React, { useState } from 'react';
import {
    Settings, Save, RotateCcw, AlertTriangle, CheckCircle,
    Zap, Clock, Database, Activity, Shield,
    Flag, Eye, ChevronDown, ChevronUp, Users, type LucideIcon
} from 'lucide-react';
import { useFlagsAdmin, useFeatureFlagsLogs } from '../../hooks/useAdmin';
import { flagsEnvironment } from '../../hooks/useFeatureFlags';
import { useAuth } from '../../context/AuthContext';
import type { Environment, FeatureFlagsConfig } from '../../types/types';
import { MODULES, type ClubLiveAccess, type ModuleKey } from '../../utils/flagRules';

const ENVIRONMENTS: Record<Environment, { label: string; scope: string }> = {
    dev: { label: 'Développement', scope: 'App et serveur lancés en local sur les émulateurs.' },
    staging: { label: 'Préproduction', scope: 'Affichage du site de préproduction seulement : le serveur, commun, applique les réglages de production.' },
    prod: { label: 'Production', scope: 'Site public et serveur. Les joueurs voient le changement tout de suite.' },
};

const MODULE_LABELS: Record<ModuleKey, { label: string; effect: string }> = {
    ultimate_fantazia: { label: 'Fantazia', effect: 'En pause : équipe et transferts bloqués. Classements et résultats restent ouverts, les journées sont toujours calculées.' },
    blitz_mode: { label: 'Blitz', effect: 'En pause : inscriptions et équipes bloquées. Les tournois commencés vont à leur terme et sont payés.' },
    marketplace: { label: 'Packs et marché des cartes', effect: 'En pause : achats et ventes bloqués. Un joueur peut toujours retirer sa carte de la vente.' },
    social_stories: { label: 'Partage d’un match', effect: 'En pause : bouton de partage masqué et récompense refusée.' },
};

const CLUB_ACCESS: Record<ClubLiveAccess, string> = { off: 'Fermé', testers: 'Testeurs seulement', all: 'Ouvert à tous' };

const INPUT = 'w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:text-slate-500';

const Section: React.FC<{ icon: LucideIcon; title: string; color: string; note?: string; children: React.ReactNode }> = ({ icon: Icon, title, color, note, children }) => (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-3 mb-4">
            <Icon size={20} className={color} aria-hidden="true" />
            <h3 className="font-bold text-white">{title}</h3>
        </div>
        {note && <p className="text-sm text-slate-400 mb-4">{note}</p>}
        {children}
    </section>
);

interface ToggleProps { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; isDanger?: boolean }

const Toggle: React.FC<ToggleProps> = ({ label, hint, checked, onChange, disabled = false, isDanger = false }) => (
    <label className={`flex items-center justify-between gap-4 p-3 bg-slate-800/50 rounded-xl ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
        <span>
            <span className={`block text-sm font-semibold ${disabled ? 'text-slate-400' : 'text-white'}`}>{label}</span>
            {hint && <span className="block text-xs text-slate-400 mt-1">{hint}</span>}
        </span>
        <span className="relative shrink-0">
            <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
            <span aria-hidden="true" className={`block w-11 h-6 bg-slate-600 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-white peer-disabled:opacity-50 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5 ${isDanger ? 'peer-checked:bg-red-600' : 'peer-checked:bg-emerald-600'}`} />
        </span>
    </label>
);

const NumberField: React.FC<{ label: string; value: number; min: number; max: number; onChange?: (value: number) => void }> = ({ label, value, min, max, onChange }) => (
    <label className="block space-y-2 text-sm font-semibold text-slate-300">
        <span>{label}</span>
        <input type="number" min={min} max={max} value={value} disabled={!onChange} onChange={(e) => onChange?.(parseInt(e.target.value) || min)} className={INPUT} />
    </label>
);

/** Identifiants séparés par une virgule ou un retour à la ligne. Le texte saisi est gardé tel quel pendant la frappe. */
const UidList: React.FC<{ label: string; hint: string; uids: string[]; onChange: (uids: string[]) => void }> = ({ label, hint, uids, onChange }) => {
    const [text, setText] = useState(uids.join('\n'));
    return (
        <label className="block space-y-2 text-sm font-semibold text-slate-300">
            <span>{label} ({uids.length})</span>
            <textarea
                rows={3} value={text} className={`${INPUT} font-mono`}
                onChange={(e) => {
                    setText(e.target.value);
                    onChange([...new Set(e.target.value.split(/[\s,;]+/).filter(Boolean))]);
                }}
            />
            <span className="block text-xs font-normal text-slate-400">{hint}</span>
        </label>
    );
};

interface EditorProps { environment: Environment; saved: FeatureFlagsConfig; error: string | null; save: (flags: FeatureFlagsConfig) => Promise<boolean>; reset: () => Promise<boolean> }

const FlagsEditor: React.FC<EditorProps> = ({ environment, saved, error, save, reset }) => {
    const [flags, setFlags] = useState(saved);
    const [isSaving, setIsSaving] = useState(false);
    const hasChanges = JSON.stringify(flags) !== JSON.stringify(saved);
    const { label } = ENVIRONMENTS[environment];

    const run = async (action: () => Promise<boolean>) => {
        setIsSaving(true);
        await action();
        setIsSaving(false);
    };
    const handleReset = () => {
        if (confirm(`Remettre les réglages de l’environnement « ${label} » aux valeurs par défaut ? Tous les modules seront ouverts, le club sera fermé et la maintenance arrêtée.`)) void run(reset);
    };
    const setModule = (key: ModuleKey, isOpen: boolean) => setFlags({ ...flags, experimental_features: { ...flags.experimental_features, [key]: isOpen } });
    const setApi = (change: Partial<FeatureFlagsConfig['api_settings']>) => setFlags({ ...flags, api_settings: { ...flags.api_settings, ...change } });
    const setClub = (change: Partial<FeatureFlagsConfig['club_live']>) => setFlags({ ...flags, club_live: { ...flags.club_live, ...change } });
    const setMaintenance = (change: Partial<FeatureFlagsConfig['maintenance']>) => setFlags({ ...flags, maintenance: { ...flags.maintenance, ...change } });

    return (
        <>
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <p role="status" className={`flex items-center gap-2 font-semibold ${error ? 'text-red-400' : hasChanges ? 'text-amber-400' : 'text-slate-300'}`}>
                    {error ? <><AlertTriangle size={20} /> Échec : {error}</>
                        : hasChanges ? <><AlertTriangle size={20} /> Modifications non enregistrées</>
                        : <><CheckCircle size={20} /> Réglages à jour</>}
                </p>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={handleReset} disabled={isSaving} className="px-4 py-2 rounded-lg font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors flex items-center gap-2 disabled:opacity-50">
                        <RotateCcw size={18} /> Réinitialiser
                    </button>
                    <button type="button" onClick={() => run(() => save(flags))} disabled={!hasChanges || isSaving} className="px-4 py-2 rounded-lg font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                        {isSaving ? <Activity className="animate-spin" size={18} /> : <Save size={18} />}
                        {isSaving ? 'Enregistrement...' : `Enregistrer en ${label.toLowerCase()}`}
                    </button>
                </div>
            </div>

            <Section icon={Settings} color="text-blue-400" title="Modules" note="Mettre un module en pause ne supprime rien : les joueurs voient un message, et le serveur refuse l’action.">
                <div className="space-y-3">
                    {MODULES.map((key) => <Toggle key={key} label={MODULE_LABELS[key].label} hint={MODULE_LABELS[key].effect} checked={flags.experimental_features[key]} onChange={(isOpen) => setModule(key, isOpen)} />)}
                    <Toggle label="Chat vocal" hint="Pas encore disponible." checked={false} disabled onChange={() => undefined} />
                </div>
            </Section>

            <Section icon={Users} color="text-emerald-400" title="Club en direct" note="Interrupteur prêt pour le futur club de quartier. Aucun écran ne l’utilise encore.">
                <div className="space-y-4">
                    <fieldset className="flex flex-wrap gap-2">
                        <legend className="text-sm font-semibold text-slate-300 mb-2">Accès</legend>
                        {(Object.entries(CLUB_ACCESS) as [ClubLiveAccess, string][]).map(([access, text]) => (
                            <label key={access} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-sm font-semibold text-white cursor-pointer has-checked:bg-emerald-700 has-focus-visible:ring-2 has-focus-visible:ring-white">
                                <input type="radio" name="club-access" checked={flags.club_live.access === access} onChange={() => setClub({ access })} className="accent-white" />
                                {text}
                            </label>
                        ))}
                    </fieldset>
                    <UidList label="Testeurs" hint="Un identifiant de joueur (UID) par ligne. Pris en compte avec « Testeurs seulement »." uids={flags.club_live.testers} onChange={(testers) => setClub({ testers })} />
                </div>
            </Section>

            <Section icon={Shield} color="text-red-400" title="Maintenance">
                <div className="space-y-4">
                    <Toggle isDanger label="Activer la maintenance" hint="Ferme l’application aux joueurs et refuse leurs actions côté serveur. Cette administration reste accessible." checked={flags.maintenance.enabled} onChange={(enabled) => setMaintenance({ enabled })} />
                    {flags.maintenance.enabled && (
                        <>
                            <label className="block space-y-2 text-sm font-semibold text-slate-300">
                                <span>Message de maintenance</span>
                                <textarea value={flags.maintenance.message} onChange={(e) => setMaintenance({ message: e.target.value })} placeholder="Vide : message standard, en français ou en arabe." rows={3} className={`${INPUT} resize-none`} />
                            </label>
                            <UidList label="Joueurs autorisés" hint="Un identifiant de joueur (UID) par ligne." uids={flags.maintenance.allowed_users} onChange={(allowed_users) => setMaintenance({ allowed_users })} />
                        </>
                    )}
                </div>
            </Section>

            <Section icon={Database} color="text-purple-400" title="Appels API-Football" note="Appliqués par le serveur, à la synchronisation automatique comme aux actions d’un admin.">
                <div className="space-y-4">
                    <Toggle label="Autoriser les appels API" hint="Coupés : les scores et le calendrier ne sont plus mis à jour." checked={flags.api_settings.enable_api_calls} onChange={(enable_api_calls) => setApi({ enable_api_calls })} />
                    <Toggle label="Cache des classements" hint="Sans effet tant que Redis n’est pas configuré sur le serveur." checked={flags.api_settings.enable_caching} onChange={(enable_caching) => setApi({ enable_caching })} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <NumberField label="Plafond d’appels par jour (en plus de celui de l’abonnement)" min={10} max={10000} value={flags.api_settings.max_daily_calls} onChange={(max_daily_calls) => setApi({ max_daily_calls })} />
                        <NumberField label="Durée du cache (minutes)" min={5} max={1440} value={flags.api_settings.cache_ttl_minutes} onChange={(cache_ttl_minutes) => setApi({ cache_ttl_minutes })} />
                    </div>
                </div>
            </Section>

            <Section icon={Clock} color="text-amber-400" title="Intervalles de synchronisation" note="Pas encore utilisés : matchs, classement et chat arrivent en direct, et le serveur choisit lui-même le rythme des relevés de scores.">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <NumberField label="Matchs (secondes)" min={10} max={300} value={flags.sync_intervals.match_polling_seconds} />
                    <NumberField label="Classement (secondes)" min={10} max={300} value={flags.sync_intervals.leaderboard_refresh_seconds} />
                    <NumberField label="Chat (secondes)" min={1} max={60} value={flags.sync_intervals.chat_refresh_seconds} />
                    <NumberField label="Quota API (minutes)" min={5} max={120} value={flags.sync_intervals.api_quota_check_minutes} />
                </div>
            </Section>

            <Section icon={Zap} color="text-yellow-400" title="Débogage">
                <Toggle label="Mode débogage" hint="Pas encore utilisé." checked={flags.debug_mode} disabled onChange={() => undefined} />
            </Section>

            <p className="px-5 text-sm text-slate-400">
                {saved.last_updated ? `Dernière modification : ${new Date(saved.last_updated).toLocaleString('fr-FR')}, par ${saved.updated_by}.` : 'Jamais modifié.'}
            </p>
        </>
    );
};

/** Interrupteurs d'un environnement. Recréé à chaque changement d'onglet, pour ne jamais enregistrer les réglages d'un autre. */
const EnvironmentFlags: React.FC<{ environment: Environment }> = ({ environment }) => {
    const { user, profile } = useAuth();
    const { flags, loading, error, updateFlags, resetToDefaults } = useFlagsAdmin(environment);
    const name = profile?.pseudo || 'Admin';
    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Activity className="animate-spin text-emerald-500" size={32} />
                <span className="ml-3 text-slate-400">Chargement des interrupteurs...</span>
            </div>
        );
    }
    if (!user) return null;
    return (
        <FlagsEditor
            // Réglages changés ici ou par un autre admin : repartir des valeurs enregistrées
            key={flags.last_updated}
            environment={environment} saved={flags} error={error}
            save={(next) => updateFlags(next, user.uid, name)} reset={() => resetToDefaults(user.uid, name)}
        />
    );
};

const ChangeLogs: React.FC = () => {
    const { logs, loading } = useFeatureFlagsLogs();
    const [isOpen, setIsOpen] = useState(false);
    return (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center justify-between text-slate-400 hover:text-white">
                <span className="flex items-center gap-3 font-bold text-white"><Eye size={20} className="text-slate-400" /> Historique des modifications</span>
                {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            {isOpen && (
                <div className="mt-4 space-y-2 max-h-96 overflow-y-auto">
                    {loading && <p className="text-center text-slate-400 py-4">Chargement...</p>}
                    {!loading && logs.length === 0 && <p className="text-center text-slate-400 py-4">Aucune modification enregistrée</p>}
                    {logs.map((log) => (
                        <div key={log.id} className="p-3 bg-slate-800/50 rounded-xl">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-sm font-semibold text-white">{log.changed_by_name}</span>
                                <span className="text-xs text-slate-400">{log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString('fr-FR') : 'Date inconnue'}</span>
                            </div>
                            <p className="text-xs font-semibold text-purple-300 pt-1">{ENVIRONMENTS[log.environment as Environment]?.label ?? log.environment}</p>
                            <pre className="text-xs text-slate-400 mt-2 overflow-x-auto">{JSON.stringify(log.changes, null, 2)}</pre>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};

export const FeatureFlagsPanel: React.FC = () => {
    const current = flagsEnvironment();
    const [selected, setSelected] = useState<Environment>(current);
    return (
        <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center"><Flag size={24} className="text-white" /></div>
                    <div>
                        <h2 className="font-bold text-xl text-white">Interrupteurs : {ENVIRONMENTS[selected].label}</h2>
                        <p className="text-sm text-slate-400">{ENVIRONMENTS[selected].scope}</p>
                    </div>
                </div>
                <div role="group" aria-label="Environnement" className="flex flex-wrap gap-2 mt-6">
                    {(Object.keys(ENVIRONMENTS) as Environment[]).map((environment) => (
                        <button
                            key={environment} type="button" aria-pressed={selected === environment} onClick={() => setSelected(environment)}
                            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${selected === environment ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                        >
                            {ENVIRONMENTS[environment].label}{environment === current && ' (ce site)'}
                        </button>
                    ))}
                </div>
                {selected !== current && (
                    <p className="mt-4 flex items-center gap-2 font-semibold text-amber-400">
                        <AlertTriangle size={20} className="shrink-0" /> Ces réglages ne changent rien sur le site que tu regardes, qui utilise « {ENVIRONMENTS[current].label} ».
                    </p>
                )}
            </div>
            <EnvironmentFlags key={selected} environment={selected} />
            <ChangeLogs />
        </div>
    );
};
