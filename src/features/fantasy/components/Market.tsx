import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { PATHS } from '../../../routes/paths';
import type { FantasyTeamState } from '../hooks/useFantasyTeam';
import { addPlayer, idsAt, POSITIONS, refusalOf, removePlayer } from '../team';
import { refusalText } from '../refusalText';
import { entryRefusal, replaceRefusal } from '../transfers';
import type { FantasyPlayer } from '../types';
import { MarketRow } from './MarketRow';
import { PositionFilter } from './PositionFilter';

const MAX_PRICES = [5, 7, 9];
const SELECT = 'h-11 w-full min-w-0 truncate border-e border-line bg-transparent px-2 font-semibold last:border-e-0 sm:px-3';
const simplify = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

interface MarketProps {
    state: FantasyTeamState;
    /** Transfert en cours : seuls les joueurs du même poste s'affichent, et le bouton le remplace. */
    leaving?: FantasyPlayer;
    onReplace?: (id: string) => void;
}

/** Joueurs du marché. Les filtres restent dans l'adresse : on les retrouve en revenant d'une fiche. */
export const Market: React.FC<MarketProps> = ({ state, leaving, onReplace }) => {
    const { t } = useTranslation();
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();
    const { players, draft, setDraft, season } = state;
    const market = leaving ? state.market.filter((p) => p.position === leaving.position && !draft.ids.includes(p.id)) : state.market;
    // Le routeur met l'adresse à jour en différé : sans copie locale, taper vite perdrait des lettres
    const [typed, setTyped] = useState(() => params.get('nom') ?? '');
    const get = (key: string) => params.get(key) ?? '';
    const set = (changes: Record<string, string>) => {
        // L'adresse réelle, et non `params`, qui peut avoir un changement de retard
        const next = new URLSearchParams(window.location.search);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        setParams(next, { replace: true, preventScrollReset: true });
    };
    const position = leaving ? null : POSITIONS.find((p) => p === get('poste')) ?? null;
    const toggle = (id: string, inTeam: boolean) => {
        if (leaving) onReplace?.(id);
        // En saison, un ajout ou un retrait est un transfert
        else if (season) navigate(inTeam ? PATHS.fantasyTransferOut(id) : PATHS.fantasyTransferIn(id));
        else setDraft(inTeam ? removePlayer(draft, id, players) : addPlayer(draft, id));
    };
    const [name, club, max, sort] = [simplify(typed), get('club'), Number(get('max')) || Infinity, get('tri')];

    const clubs = [...new Set(market.map((p) => p.club))].sort((a, b) => a.localeCompare(b));
    const shown = market
        .filter((p) => (!position || p.position === position) && (!club || p.club === club) && p.price <= max && simplify(p.name).includes(name))
        .sort((a, b) => (sort === 'nom' ? 0 : sort === 'prix' ? a.price - b.price : b.price - a.price) || a.name.localeCompare(b.name));

    if (market.length === 0) return <p className="px-4 py-10 text-muted">{t('fantasy.marketEmpty')}</p>;
    return (
        <>
            <div className="border-b border-line bg-surface">
                <label className="flex items-center gap-2.5 border-b border-line px-4">
                    <Search size={20} aria-hidden="true" className="text-muted" />
                    <span className="sr-only">{t('fantasy.searchPlayer')}</span>
                    <input type="search" value={typed} onChange={(e) => { setTyped(e.target.value); set({ nom: e.target.value }); }} placeholder={t('fantasy.searchPlayer')} className="h-13 min-w-0 flex-1 bg-transparent" />
                </label>
                <div className="grid grid-cols-[4.7fr_3fr_3.6fr]">
                    <select aria-label={t('fantasy.club')} value={club} onChange={(e) => set({ club: e.target.value })} className={SELECT}>
                        <option value="">{t('fantasy.allClubs')}</option>
                        {clubs.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <select aria-label={t('fantasy.price')} value={get('max')} onChange={(e) => set({ max: e.target.value })} className={SELECT}>
                        <option value="">{t('fantasy.maxPrice')}</option>
                        {MAX_PRICES.map((price) => <option key={price} value={price}>{t('fantasy.priceUpTo', { price })}</option>)}
                    </select>
                    <select aria-label={t('market.sort')} value={sort} onChange={(e) => set({ tri: e.target.value })} className={SELECT}>
                        <option value="">{t('fantasy.sortExpensive')}</option>
                        <option value="prix">{t('fantasy.sortCheap')}</option>
                        <option value="nom">{t('fantasy.sortName')}</option>
                    </select>
                </div>
            </div>
            {!leaving && <PositionFilter selected={position} countOf={(p) => idsAt(draft, players, p).length} onSelect={(p) => set({ poste: p ?? '' })} />}
            {shown.length === 0 && (
                <div className="px-4 py-8">
                    <h2 className="text-2xl font-extrabold">{t('fantasy.noPlayerTitle')}</h2>
                    <p className="text-muted">{t('fantasy.noPlayerText')}</p>
                    <button type="button" onClick={() => { setTyped(''); set({ nom: '', club: '', max: '', poste: '' }); }} className="mt-4 min-h-12 rounded-xs bg-surface-2 px-5 font-display text-lg font-bold hover:bg-line">{t('fantasy.clearFilters')}</button>
                </div>
            )}
            <ul>
                {shown.map((player) => {
                    const inTeam = draft.ids.includes(player.id);
                    const refusal = inTeam ? null : leaving ? replaceRefusal(draft, leaving.id, player, players) : (season ? entryRefusal : refusalOf)(draft, player, players);
                    return (
                        <MarketRow
                            key={player.id} player={player} inTeam={inTeam} refusal={refusal && refusalText(t, refusal)}
                            swaps={season !== null} onToggle={() => toggle(player.id, inTeam)}
                        />
                    );
                })}
            </ul>
        </>
    );
};
