import { LivePoints } from './LivePoints';
import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Check, ChevronRight, Lock } from 'lucide-react';
import { Bench } from '../../features/fantasy/components/Bench';
import { FantasyPitch } from '../../features/fantasy/components/FantasyPitch';
import { Market } from '../../features/fantasy/components/Market';
import { PlayerDialog } from '../../features/fantasy/components/PlayerDialog';
import { TeamHeading } from '../../features/fantasy/components/TeamHeading';
import { countdown } from '../../features/fantasy/countdown';
import { useClubMatches } from '../../features/fantasy/hooks/useClubMatches';
import type { FantasyTeamState } from '../../features/fantasy/hooks/useFantasyTeam';
import { useTeamEditor } from '../../features/fantasy/hooks/useTeamEditor';
import { ACTION } from '../../features/fantasy/layout';
import { formatPrice } from '../../features/fantasy/prices';
import { changeFormation, FORMATIONS, SQUAD_SIZE } from '../../features/fantasy/team';
import type { Formation, Gameweek, Lineup } from '../../features/fantasy/types';
import { isInPlay } from '../../features/match/status';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';
import { BlitzCard } from './BlitzCard';
import { CollectionCards } from './CollectionCards';
import { lastCounted } from './hub';
import { PointsCard } from './PointsCard';
import { PlayerMatchesCard, PointsDetailCard, SeasonRankCard } from './SideCards';

interface TeamHubProps {
    userId: string;
    /** Pièces du joueur, pour l'inscription à un Blitz. */
    coins: number;
    state: FantasyTeamState;
    /** Équipes figées du joueur, de la plus récente à la plus ancienne. */
    lineups: Lineup[];
    gameweeks: { now: number; live?: Gameweek; next?: Gameweek; reference?: Gameweek };
    /** Journée en cours et équipe figée ; absent : l'équipe se compose pour la prochaine journée. */
    locked?: { gameweek: Gameweek; lineup: Pick<Lineup, 'formation' | 'captain_id' | 'players'> };
    /** Le joueur a demandé le marché des joueurs. */
    market: boolean;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Terrain plus large que haut sur ordinateur : il tient à l'écran avec le banc en dessous. */
const PITCH = 'aspect-[3/4] sm:max-xl:aspect-square xl:aspect-[5/4]';
const ROW = 'flex min-h-12 items-center justify-between gap-3 px-4 font-semibold hover:bg-surface-2';
const Chevron: React.FC = () => <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />;

/**
 * « Mon équipe » de la nouvelle interface.
 * Téléphone : les points, le terrain, le banc, puis Blitz, les cartes et le marché.
 * Ordinateur : trois colonnes, tes points et les matchs de tes joueurs, le terrain et le banc, puis Blitz, les cartes et le marché.
 * Les règles de composition, d'enregistrement et de transfert sont celles de l'écran actuel.
 */
export const TeamHub: React.FC<TeamHubProps> = ({ userId, coins, state, lineups, gameweeks, locked, market, showToast }) => {
    const { t } = useTranslation();
    const [params] = useSearchParams();
    const { now, live, next, reference } = gameweeks;
    const { players, draft, setDraft, rest, isSaved, saving, canSave, hasPendingTransfers, season } = state;
    const { isWide, playerAt, handlers, benchHandlers, save, missing, message, openId, setOpenId } = useTeamEditor(state, showToast);

    const isFull = draft.ids.length === SQUAD_SIZE;
    // Sur ordinateur, le marché des joueurs prend la troisième colonne tant qu'il reste une place à remplir
    const showsMarket = !locked && isWide && (market || params.has('poste') || !isFull);
    const teamPlayers = locked ? locked.lineup.players.map((p) => p.player) : draft.ids.flatMap((id) => players.get(id) ?? []);
    const gameweek = locked?.gameweek ?? next;
    const matches = useClubMatches(gameweek?.deadline_at ?? 0, teamPlayers.map((p) => p.club));
    const last = lastCounted(lineups);
    const upcoming = next?.number ?? (live ? live.number + 1 : undefined);

    const heading = locked
        ? (
            <TeamHeading title={t('fantasy.locked')} subtitle={t('fantasy.liveGameweek', { number: locked.gameweek.number })} icon={<Lock size={22} aria-hidden="true" className="shrink-0" />}>
                <bdi dir="ltr" className="font-display text-xl font-bold">{locked.lineup.formation}</bdi>
            </TeamHeading>
        )
        : (
            <TeamHeading
                title={upcoming === undefined ? t('fantasy.team') : t('fantasy.gameweek', { number: upcoming })}
                subtitle={next ? t('fantasy.lockIn', { delay: countdown(t, next.deadline_at - now) }) : t('fantasy.noneText')}
            >
                <select
                    dir="ltr" aria-label={t('fantasy.formation')} value={draft.formation}
                    onChange={(e) => setDraft(changeFormation(draft, e.target.value as Formation, players))}
                    className="min-h-11 shrink-0 rounded-xs bg-surface-2 px-3 font-display text-xl font-bold"
                >
                    {(Object.keys(FORMATIONS) as Formation[]).map((f) => <option key={f}>{f}</option>)}
                </select>
            </TeamHeading>
        );

    const link = `${ACTION} grid place-items-center`;
    const action = locked
        ? <Link to={PATHS.fantasyEdit} className={link}>{t('fantasy.prepareNext', { number: locked.gameweek.number + 1 })}</Link>
        : isSaved
            ? <p role="status" className="flex min-h-12 items-center justify-end gap-2 font-semibold"><Check size={20} aria-hidden="true" className="text-accent" />{t('fantasy.savedShort')}</p>
            : hasPendingTransfers
                ? <Link to={PATHS.fantasyTransfers} className={link}>{t('fantasy.seeTransfers')}</Link>
                : missing > 0 && !isWide
                    ? <Link to={PATHS.fantasyMarket} className={link}>{t('fantasy.addPlayers', { count: missing })}</Link>
                    : <button type="button" onClick={save} disabled={!canSave} className={ACTION}>{t(saving ? 'fantasy.saving' : 'fantasy.save')}</button>;
    const figures: [string, string, string][] = [
        [t('fantasy.players'), `${draft.ids.length}/${SQUAD_SIZE}`, ''],
        [t('fantasy.budgetLeft'), formatPrice(rest), ''],
        // Avant la première journée du joueur, tout changement est libre : pas de compteur
        ...(season ? [[t('myTeam.freeTransfers'), String(season.left), 'max-sm:hidden'] as [string, string, string]] : []),
    ];

    // Sur ordinateur, chaque bloc reprend sa place dans sa colonne
    const column = 'max-xl:contents xl:flex xl:min-w-0 xl:flex-col xl:gap-4';
    return (
        <div className="flex flex-1 flex-col bg-app text-ink">
            <h1 className="sr-only">{t('menu.team')}</h1>
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 py-3 xl:grid xl:max-w-[92rem] xl:grid-cols-[19rem_minmax(0,1fr)_21rem] xl:items-start min-[90rem]:grid-cols-[21rem_minmax(0,1fr)_23rem] xl:gap-5 xl:px-5 xl:py-5">
                <div className={column}>
                    <div className="order-1 xl:order-none"><PointsCard last={last} locked={locked?.gameweek} next={next} now={now} liveMatches={matches.filter((m) => isInPlay(m.status)).length} /></div>
                    {locked && <div data-tone="card" className="order-2 overflow-clip rounded-xl bg-surface text-ink empty:hidden xl:order-none"><LivePoints squad={locked.lineup} matches={matches}/></div>}
                    {last && <div className="max-xl:hidden"><PointsDetailCard last={last} /></div>}
                    <Card title={t('myTeam.manage')} className="order-5 xl:order-none">
                        <ul className="divide-y divide-line">
                            <li>
                                <Link to={PATHS.fantasyTransfers} className={ROW}>
                                    <span className="min-w-0 flex-1">{t('fantasy.transfers')}</span>
                                    {season && <span className="shrink-0 text-sm font-normal text-muted">{t('fantasy.freeTransfers', { count: season.left })}</span>}
                                    <Chevron />
                                </Link>
                            </li>
                            <li><Link to={PATHS.fantasyMarket} className={ROW}>{t('myTeam.playerMarket')}<Chevron /></Link></li>
                            {!state.team && <li><Link to={PATHS.fantasyPacks} className={ROW}>{t('fantasy.seePacks')}<Chevron /></Link></li>}
                            <li><Link to={PATHS.fantasyRules} className={ROW}>{t('rules.readAll')}<Chevron /></Link></li>
                        </ul>
                    </Card>
                    {gameweek && teamPlayers.length > 0 && <div className="order-8 xl:order-none"><PlayerMatchesCard matches={matches} players={teamPlayers} /></div>}
                    <div className="order-9 empty:hidden xl:order-none"><SeasonRankCard userId={userId} reference={reference} /></div>
                </div>

                <div className={column}>
                    <Card className="order-2 xl:order-none">
                        <div className="px-4 py-2.5">{heading}</div>
                        {!locked && message && <p role="status" className="border-t border-line bg-surface-2 px-4 py-2.5 font-semibold">{message}</p>}
                        {locked
                            ? <FantasyPitch formation={locked.lineup.formation} playerAt={(slot) => locked.lineup.players.find((p) => p.slot === slot)} captainId={locked.lineup.captain_id} className={PITCH} />
                            : <FantasyPitch formation={draft.formation} playerAt={playerAt} captainId={draft.captainId} handlers={handlers} className={PITCH} />}
                    </Card>
                    <Card className="order-3 xl:order-none">
                        {locked ? <Bench playerAt={(slot) => locked.lineup.players.find((p) => p.slot === slot)} /> : <Bench playerAt={playerAt} handlers={benchHandlers} />}
                    </Card>
                    {/* Toujours à portée : collée au-dessus du menu sur téléphone, en haut de la colonne sur ordinateur */}
                    <div
                        data-tone="card"
                        className="sticky bottom-[calc(var(--bar-bottom)+0.5rem)] z-10 order-4 flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-ink shadow-[0_6px_20px_rgb(0_0_0/0.25)] xl:top-[calc(var(--bar-top)+0.75rem)] xl:bottom-auto xl:-order-1 xl:gap-6 xl:px-4"
                    >
                        <dl className="flex shrink-0 gap-3 xl:gap-6">
                            {figures.map(([label, value, className]) => (
                                <div key={label} className={className}>
                                    <dt className="text-sm text-muted">{label}</dt>
                                    <dd className="font-display text-2xl leading-7 font-extrabold tabular-nums"><bdi dir="ltr">{value}</bdi></dd>
                                </div>
                            ))}
                        </dl>
                        <div className="flex min-w-0 flex-1 justify-end gap-3">
                            {/* Sur un écran large seulement : ailleurs, « Gérer mon équipe » porte ce lien */}
                            {season && !locked && !hasPendingTransfers && (
                                <Link to={PATHS.fantasyTransfers} className="hidden min-h-12 shrink-0 place-items-center rounded-xs bg-surface-2 px-5 font-display text-lg font-bold hover:bg-line min-[90rem]:grid">{t('fantasy.transfers')}</Link>
                            )}
                            <div className="min-w-0 flex-1 xl:max-w-60">{action}</div>
                        </div>
                    </div>
                </div>

                <div className={column}>
                    {showsMarket
                        ? (
                            <Card className="xl:sticky xl:top-[calc(var(--bar-top)+0.75rem)]">
                                <header className="flex min-h-12 items-center justify-between gap-3 px-4">
                                    <h2 className="text-lg leading-tight font-bold">{t('myTeam.playerMarket')}</h2>
                                    {isFull && <Link to={PATHS.fantasyEdit} className="text-sm font-semibold text-accent hover:underline">{t('myTeam.closeMarket')}</Link>}
                                </header>
                                <div className="max-h-[calc(100dvh-var(--bar-top)-5.5rem)] overflow-y-auto border-t border-line"><Market state={state} /></div>
                            </Card>
                        )
                        : (
                            <>
                                <div className="order-6 empty:hidden xl:order-none"><BlitzCard userId={userId} coins={coins} now={now} /></div>
                                <div className="order-7 xl:order-none"><CollectionCards userId={userId} /></div>
                            </>
                        )}
                </div>
            </div>
            {openId !== null && <PlayerDialog state={state} playerId={openId} onClose={() => setOpenId(null)} />}
        </div>
    );
};
