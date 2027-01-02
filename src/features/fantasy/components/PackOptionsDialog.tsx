import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { Dialog } from '../../../components/ui/Dialog';
import { packCost } from '../packs';
import { formatPrice } from '../prices';
import { refusalText } from '../refusalText';
import { ACTION } from '../layout';
import { BUDGET, refusalOf, type Players } from '../team';
import type { StarterPack } from '../types';
import { Jersey } from './Jersey';

interface PackOptionsDialogProps {
    pack: StarterPack;
    /** Équipe avec les choix déjà faits. */
    ids: string[];
    players: Players;
    selected: string;
    /** Joueur du pack, puis ses autres choix. */
    choices: string[];
    onPick: (id: string) => void;
    onClose: () => void;
}

/** Choix d'un joueur clé d'un pack, avec le budget qui resterait. */
export const PackOptionsDialog: React.FC<PackOptionsDialogProps> = ({ pack, ids, players, selected, choices, onPick, onClose }) => {
    const { t } = useTranslation();
    const position = players.get(selected)?.position;
    if (!position) return null;
    const others = { formation: pack.formation, captainId: null, ids: ids.filter((id) => id !== selected) };
    const rest = BUDGET - packCost(others.ids, players);
    return (
        <Dialog title={t('fantasy.optionsTitle', { position: t(`fantasy.position.${position}`), value: choices.length })} onClose={onClose}>
            <ul className="divide-y divide-line border-b border-line">
                {choices.map((id) => {
                    const player = players.get(id)!;
                    const refusal = id === selected ? null : refusalOf(others, player, players);
                    return (
                        <li key={id}>
                            <button type="button" aria-pressed={id === selected} disabled={refusal !== null} onClick={() => onPick(id)} className={`flex min-h-18 w-full items-center gap-3 px-4 py-2 text-start enabled:hover:bg-surface-2 ${id === selected ? 'bg-highlight' : ''}`}>
                                <Jersey club={player.club} className={refusal ? 'size-9 opacity-50' : 'size-9'} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold"><bdi>{player.name}</bdi></span>
                                    <span className="block truncate text-sm text-muted"><bdi>{player.club}</bdi></span>
                                    {refusal && <span className="block text-sm font-semibold">{refusalText(t, refusal)}</span>}
                                </span>
                                <span className="text-end">
                                    <bdi dir="ltr" className="block font-display text-2xl leading-7 font-extrabold tabular-nums">{formatPrice(player.price)}</bdi>
                                    {!refusal && <span className="block text-sm text-muted">{t('fantasy.leftAfter', { value: formatPrice(rest - player.price) })}</span>}
                                </span>
                                <span className="w-5.5 shrink-0">{id === selected && <Check size={22} aria-hidden="true" className="text-accent" />}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            <div className="p-4"><button type="button" onClick={onClose} className={ACTION}>{t('fantasy.keepChoice')}</button></div>
        </Dialog>
    );
};
