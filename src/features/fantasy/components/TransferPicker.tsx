import React from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PATHS } from '../../../routes/paths';
import type { FantasyTeamState } from '../hooks/useFantasyTeam';
import { formatPrice } from '../prices';
import { refusalText } from '../refusalText';
import { idsAt, POSITIONS } from '../team';
import { replacePlayer, replaceRefusal } from '../transfers';
import type { FantasyPlayer } from '../types';
import { Jersey } from './Jersey';
import { Market } from './Market';

interface TransferPickerProps {
    state: FantasyTeamState;
    /** Joueur de l'équipe à remplacer, déjà choisi. */
    leaving?: FantasyPlayer;
    /** Joueur du marché à faire entrer, déjà choisi. */
    entering?: FantasyPlayer;
}

/** Choix du joueur qui sort, puis de celui qui entre, dans l'ordre que l'utilisateur préfère. */
export const TransferPicker: React.FC<TransferPickerProps> = ({ state, leaving, entering }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { players, draft, setDraft, rest } = state;
    const replace = (outId: string, inId: string) => {
        setDraft(replacePlayer(draft, outId, inId));
        navigate(PATHS.fantasyTransfers, { replace: true });
    };
    const heading = (title: string, text?: string) => (
        <div className="border-b border-line px-4 pb-3">
            <Link to={PATHS.fantasyTransfers} className="inline-flex min-h-11 items-center gap-1.5 font-semibold hover:underline"><ChevronLeft size={20} aria-hidden="true" className="rtl:-scale-x-100" />{t('fantasy.transfers')}</Link>
            <h1 className="text-2xl font-extrabold">{title}</h1>
            {text && <p className="text-muted">{text}</p>}
        </div>
    );

    if (leaving) {
        return (
            <>
                {heading(t('fantasy.replaceName', { name: leaving.name }), t('fantasy.budgetFor', { value: formatPrice(rest + leaving.price) }))}
                <Market state={state} leaving={leaving} onReplace={(id) => replace(leaving.id, id)} />
            </>
        );
    }
    return (
        <>
            {entering ? heading(t('fantasy.whoLeavesFor', { name: entering.name }), `${entering.club} · ${formatPrice(entering.price)}`) : heading(t('fantasy.whoLeaves'))}
            {POSITIONS.filter((position) => !entering || entering.position === position).map((position) => (
                <section key={position}>
                    <h2 className="border-b border-line bg-surface-2 px-4 py-2 text-lg font-bold">{t(`fantasy.line.${position}`)}</h2>
                    <ul className="divide-y divide-line border-b border-line">
                        {idsAt(draft, players, position).map((id) => {
                            const player = players.get(id)!;
                            const refusal = entering ? replaceRefusal(draft, id, entering, players) : null;
                            return (
                                <li key={id}>
                                    <button
                                        type="button" disabled={refusal !== null}
                                        onClick={() => (entering ? replace(id, entering.id) : navigate(PATHS.fantasyTransferOut(id)))}
                                        className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-start enabled:hover:bg-surface-2"
                                    >
                                        <Jersey club={player.club} className={refusal ? 'size-9 opacity-50' : 'size-9'} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-semibold"><bdi>{player.name}</bdi></span>
                                            <span className="block truncate text-sm text-muted"><bdi>{player.club}</bdi></span>
                                            {refusal && <span className="block text-sm font-semibold">{refusalText(t, refusal)}</span>}
                                        </span>
                                        <bdi dir="ltr" className="font-display text-2xl font-extrabold tabular-nums">{formatPrice(player.price)}</bdi>
                                        <ChevronRight size={20} aria-hidden="true" className={refusal ? 'invisible' : 'text-muted rtl:-scale-x-100'} />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </>
    );
};
