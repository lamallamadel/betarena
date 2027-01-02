import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { Notice } from '../components/ui/Notice';
import { Bench } from '../features/fantasy/components/Bench';
import { BudgetBar, BudgetStrip } from '../features/fantasy/components/BudgetBar';
import { FantasyPitch } from '../features/fantasy/components/FantasyPitch';
import { Jersey } from '../features/fantasy/components/Jersey';
import { PackOptionsDialog } from '../features/fantasy/components/PackOptionsDialog';
import { PackSpending } from '../features/fantasy/components/PackSpending';
import { useFantasyTeam } from '../features/fantasy/hooks/useFantasyTeam';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { useStarterPacks } from '../features/fantasy/hooks/useStarterPacks';
import { ACTION, WIDE } from '../features/fantasy/layout';
import { lineCost, optionsOf, packCost } from '../features/fantasy/packs';
import { formatPrice } from '../features/fantasy/prices';
import { arrange, BUDGET, POSITIONS } from '../features/fantasy/team';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { Screen } from '../next/ui/Screen';
import { PATHS } from './paths';

const Badge: React.FC = () => <span className="grid size-5.5 shrink-0 place-items-center rounded-full bg-white text-[#0a0f14]"><ChevronDown size={15} aria-hidden="true" /></span>;

/** Un pack en détail : ses 15 joueurs, les choix sur quelques postes clés, puis « Prendre ce pack ». */
export const FantasyPackPage: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const { id = '' } = useParams();
    const navigate = useNavigate();
    const isWide = useMediaQuery(WIDE);
    const gameweeks = useGameweeks();
    const { isMock, loading } = gameweeks;
    const state = useFantasyTeam(userId, gameweeks);
    const { players, draft, setDraft } = state;
    const packs = useStarterPacks(players, isMock);
    /** Joueur du pack → joueur choisi à sa place. */
    const [picks, setPicks] = useState<Record<string, string>>({});
    const [openId, setOpenId] = useState<string | null>(null);
    const pack = packs?.find((p) => p.id === id);
    useDocumentTitle(pack?.name ?? t('fantasy.packs'));

    if (loading || state.loading || !packs) return <p className="flex-1 bg-surface px-4 py-10 text-muted">{t('common.loading')}</p>;
    // En saison, changer toute l'équipe d'un coup coûterait des dizaines de points
    if (state.season) return <Navigate to={PATHS.fantasy} replace />;
    if (!pack) {
        return (
            <div className="flex-1 bg-surface">
                <Notice title={t('fantasy.packGoneTitle')} text={t('fantasy.packGoneText')}>
                    <Link to={PATHS.fantasyPacks} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-accent px-5 font-display text-lg font-bold text-on-accent hover:brightness-110">{t('fantasy.packs')}</Link>
                </Notice>
            </div>
        );
    }

    const ids = pack.ids.map((original) => picks[original] ?? original);
    const originalOf = (current: string) => pack.ids[ids.indexOf(current)];
    // Un autre choix peut avoir été retiré du marché depuis la création du pack
    const choicesOf = (original: string) => [original, ...optionsOf(pack, original).filter((other) => players.has(other))];
    const hasOptions = (current: string) => choicesOf(originalOf(current)).length > 1;
    const { slots } = arrange({ formation: pack.formation, captainId: null, ids }, players);
    const playerAt = (slot: number) => {
        const player = players.get(slots.get(slot) ?? '');
        return player && { slot, player, price: player.price };
    };
    const open = (current: string) => setOpenId(originalOf(current));
    const take = () => {
        if (draft.ids.length > 0 && !window.confirm(t('fantasy.replaceDraft'))) return;
        setDraft({ formation: pack.formation, captainId: null, ids });
        navigate(PATHS.fantasyEdit);
    };

    const back = <Link to={PATHS.fantasyPacks} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold hover:underline"><ChevronLeft size={20} aria-hidden="true" className="rtl:-scale-x-100" />{t('fantasy.packs')}</Link>;
    const action = <button type="button" onClick={take} className={ACTION}>{t('fantasy.takePack')}</button>;
    const figures = { rest: BUDGET - packCost(ids, players), count: ids.length };
    const pitch = <FantasyPitch formation={pack.formation} playerAt={playerAt} captainId={null} handlers={{ onOpen: open, onAdd: () => {} }} hasOptions={hasOptions} showPrices />;
    const help = pack.options.length > 0 && <p className="flex items-center gap-2.5 border-b border-line px-4 py-3 text-sm"><Badge />{t('fantasy.packHelp')}</p>;

    return (
        <Screen>
            {isWide ? (
                <>
                    <BudgetStrip {...figures} start={<div className="flex items-center gap-6">{back}<div><h1 className="text-2xl leading-7 font-extrabold"><bdi>{pack.name}</bdi> <bdi dir="ltr">{pack.formation}</bdi></h1><p className="text-sm text-muted"><bdi>{pack.style}</bdi></p></div></div>}>{action}</BudgetStrip>
                    <div className="grid grid-cols-[37.5rem_1fr]">
                        <div className="border-e border-line">{pitch}</div>
                        <div>
                            {help}
                            <div className="grid grid-cols-2">
                                {POSITIONS.map((position) => (
                                    <section key={position} className="border-line odd:border-e">
                                        <div className="flex min-h-12 items-center justify-between border-b border-line px-4">
                                            <h2 className="text-xl font-extrabold">{t(`fantasy.line.${position}`)}</h2>
                                            <span className="text-sm text-muted">{t('fantasy.lineTotal', { value: formatPrice(lineCost(ids, players, position)) })}</span>
                                        </div>
                                        <ul>
                                            {ids.map((current) => players.get(current)!).filter((p) => p.position === position).map((player) => (
                                                <li key={player.id} className="flex min-h-14.5 items-center gap-3 border-b border-line px-4 py-1.5">
                                                    <Jersey club={player.club} className="size-9" />
                                                    <span className="min-w-0 flex-1">
                                                        <Link to={PATHS.fantasyPlayer(player.id)} state={{ from: PATHS.fantasyPack(pack.id) }} className="block truncate font-semibold hover:underline"><bdi>{player.name}</bdi></Link>
                                                        <span className="block truncate text-sm text-muted"><bdi>{player.club}</bdi></span>
                                                    </span>
                                                    {hasOptions(player.id) && <button type="button" onClick={() => open(player.id)} aria-label={t('fantasy.optionsOf', { name: player.name })} className="min-h-11 rounded-xs bg-surface-2 px-3 font-semibold hover:bg-line">{t('fantasy.optionsLabel')}</button>}
                                                    <bdi dir="ltr" className="w-10 text-end font-display text-2xl font-extrabold tabular-nums">{formatPrice(player.price)}</bdi>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <>
                    <div className="border-b border-line px-4 pb-3">
                        {back}
                        <div className="flex items-baseline justify-between gap-3"><h1 className="text-3xl leading-9 font-extrabold"><bdi>{pack.name}</bdi></h1><bdi dir="ltr" className="font-display text-2xl font-bold">{pack.formation}</bdi></div>
                        <p className="text-muted"><bdi>{pack.style}</bdi></p>
                    </div>
                    <PackSpending ids={ids} players={players} className="border-b border-line px-4 py-2.5" />
                    {pitch}
                    {help}
                    <Bench playerAt={playerAt} showPrices />
                    <BudgetBar {...figures}>{action}</BudgetBar>
                </>
            )}
            {openId !== null && (
                <PackOptionsDialog
                    pack={pack} ids={ids} players={players} selected={picks[openId] ?? openId} choices={choicesOf(openId)}
                    onPick={(choice) => setPicks({ ...picks, [openId]: choice })} onClose={() => setOpenId(null)}
                />
            )}
        </Screen>
    );
};
