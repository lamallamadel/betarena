import React from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight } from 'lucide-react';
import { Dialog } from '../../../components/ui/Dialog';
import { PATHS } from '../../../routes/paths';
import type { FantasyTeamState } from '../hooks/useFantasyTeam';
import { formatPrice } from '../prices';
import { arrange, removePlayer, STARTERS, swapPlayers } from '../team';
import { Jersey } from './Jersey';

const ROW = 'flex min-h-14 w-full items-center px-4 text-start font-semibold hover:bg-surface-2';

/** Actions sur un joueur de l'équipe : capitaine, échange avec le banc, fiche, retrait. */
export const PlayerDialog: React.FC<{ state: FantasyTeamState; playerId: string; onClose: () => void }> = ({ state, playerId, onClose }) => {
    const { t } = useTranslation();
    const { pathname, search } = useLocation();
    const { players, draft, setDraft, season } = state;
    const player = players.get(playerId);
    if (!player) return null;

    const slots = [...arrange(draft, players).slots];
    const isStarter = slots.some(([slot, id]) => id === playerId && slot <= STARTERS);
    const swaps = slots.filter(([slot, id]) => (slot <= STARTERS) !== isStarter && players.get(id)?.position === player.position).map(([, id]) => players.get(id)!);
    const apply = (next: typeof draft) => { setDraft(next); onClose(); };

    return (
        <Dialog title={player.name} onClose={onClose}>
            <p className="flex items-center gap-3 border-b border-line px-4 py-3">
                <Jersey club={player.club} />
                <span className="flex-1 text-muted">{t(`fantasy.position.${player.position}`)} · <bdi>{player.club}</bdi></span>
                <bdi dir="ltr" className="font-display text-2xl font-extrabold">{formatPrice(player.price)}</bdi>
            </p>
            {isStarter && (
                <div className="border-b border-line px-4 py-3">
                    {draft.captainId === playerId
                        ? <p className="font-semibold">{t('fantasy.isCaptain')}</p>
                        : <button type="button" onClick={() => apply({ ...draft, captainId: playerId })} className="min-h-12 w-full rounded-xs bg-accent font-display text-lg font-bold text-on-accent hover:brightness-110">{t('fantasy.makeCaptain')}</button>}
                </div>
            )}
            {swaps.length > 0 && <h3 className="px-4 pt-3 pb-1 font-sans text-sm font-normal text-muted">{t('fantasy.swapWith')}</h3>}
            <ul>
                {swaps.map((other) => (
                    <li key={other.id} className="border-b border-line">
                        <button type="button" onClick={() => apply(swapPlayers(draft, playerId, other.id, players))} className="flex min-h-15 w-full items-center gap-3 px-4 py-2 text-start hover:bg-surface-2">
                            <Jersey club={other.club} className="size-9" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold"><bdi>{other.name}</bdi></span>
                                <span className="block text-sm text-muted">{t(isStarter ? 'fantasy.isOnBench' : 'fantasy.isStarter')}</span>
                            </span>
                            <ArrowLeftRight size={20} aria-hidden="true" className="text-muted" />
                        </button>
                    </li>
                ))}
            </ul>
            <Link to={PATHS.fantasyPlayer(playerId)} state={{ from: pathname + search }} className={`${ROW} border-b border-line`}>{t('fantasy.seeSheet')}</Link>
            {season
                ? <Link to={PATHS.fantasyTransferOut(playerId)} className={ROW}>{t('fantasy.replaceBy')}</Link>
                : <button type="button" onClick={() => apply(removePlayer(draft, playerId, players))} className={ROW}>{t('fantasy.removePlayer')}</button>}
        </Dialog>
    );
};
