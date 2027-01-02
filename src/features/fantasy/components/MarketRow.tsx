import React from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, Minus, Plus } from 'lucide-react';
import { PATHS } from '../../../routes/paths';
import { formatPrice } from '../prices';
import type { FantasyPlayer } from '../types';
import { Jersey } from './Jersey';

interface MarketRowProps {
    player: FantasyPlayer;
    inTeam: boolean;
    /** Pourquoi on ne peut pas l'ajouter. Désactive le bouton. */
    refusal: string | null;
    /** En saison, retirer un joueur veut dire le remplacer. */
    swaps: boolean;
    onToggle: () => void;
}

/** Un joueur du marché : son nom ouvre sa fiche ; un refus est expliqué en toutes lettres. */
export const MarketRow: React.FC<MarketRowProps> = ({ player, inTeam, refusal, swaps, onToggle }) => {
    const { t } = useTranslation();
    const { pathname, search } = useLocation();
    const blocked = !inTeam && refusal !== null;
    const note = inTeam ? t('fantasy.inTeam') : refusal;
    const Icon = inTeam ? (swaps ? ArrowLeftRight : Minus) : Plus;
    return (
        <li className={`flex min-h-18 items-center gap-3 border-b border-line pe-4 [contain-intrinsic-size:auto_72px] [content-visibility:auto] ${inTeam ? 'bg-highlight' : ''}`}>
            <Link to={PATHS.fantasyPlayer(player.id)} state={{ from: pathname + search }} className="flex min-w-0 flex-1 items-center gap-3 self-stretch py-2 ps-4 hover:underline">
                <Jersey club={player.club} />
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold"><bdi>{player.name}</bdi></span>
                    <span className="block truncate text-sm text-muted">{t(`fantasy.position.${player.position}`)} · <bdi>{player.club}</bdi></span>
                    {note && <span className="block text-sm font-semibold">{note}</span>}
                </span>
            </Link>
            <span className="shrink-0 font-display text-2xl font-extrabold tabular-nums"><bdi dir="ltr">{formatPrice(player.price)}</bdi></span>
            <button
                type="button" disabled={blocked} onClick={onToggle}
                aria-label={`${t(inTeam ? (swaps ? 'fantasy.replaceName' : 'fantasy.removeName') : 'fantasy.addName', { name: player.name })}${blocked ? `. ${refusal}` : ''}`}
                className={`grid size-11 shrink-0 place-items-center rounded-xs ${blocked ? 'bg-surface-2 text-muted opacity-60' : inTeam ? 'bg-surface-2 hover:bg-line' : 'bg-accent text-on-accent hover:brightness-110'}`}
            >
                <Icon size={22} aria-hidden="true" />
            </button>
        </li>
    );
};
