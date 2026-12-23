import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Search, Trophy } from 'lucide-react';
import { COMPETITIONS } from '../../features/competition/competitions';
import { useSearch, type SearchResult } from '../../hooks/useSearch';
import { PATHS } from '../../routes/paths';
import { Dialog } from '../ui/Dialog';
import { TeamLogo } from '../ui/TeamLogo';

/** Recherche d'une équipe ou d'une compétition. À monter seulement quand elle est ouverte. */
export const SearchOverlay: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useTranslation();
    const { query, setQuery, results, loading, isTooShort, history, addToHistory, clearHistory } = useSearch();

    const list = (items: SearchResult[]) => (
        <ul className="divide-y divide-line border-y border-line">
            {items.map((item) => (
                <li key={`${item.type}_${item.id}`}>
                    <Link
                        to={item.type === 'TEAM' ? PATHS.team(item.id) : PATHS.competition(item.id)}
                        onClick={() => { addToHistory(item); onClose(); }}
                        className="flex min-h-14 items-center gap-3 px-4 hover:bg-surface-2"
                    >
                        <span className="grid w-7 shrink-0 place-items-center">{item.logo ? <TeamLogo src={item.logo} size="sm" /> : <Trophy size={20} className="text-gold" aria-hidden="true" />}</span>
                        <span className="min-w-0">
                            <bdi className="block truncate font-semibold">{item.name}</bdi>
                            <span className="text-sm text-muted">{item.type === 'TEAM' ? <bdi>{item.detail}</bdi> : t('search.competition')}</span>
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );

    const heading = 'text-lg font-bold';
    return (
        <Dialog title={t('header.search')} onClose={onClose}>
            <div className="min-h-80 pb-4">
                <label className="flex items-center gap-3 border-b border-line px-4 focus-within:shadow-[inset_0_-2px_0_var(--accent)]">
                    <Search size={20} className="shrink-0 text-muted" aria-hidden="true" />
                    <input
                        type="text"
                        enterKeyHint="search"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        aria-label={t('search.placeholder')}
                        placeholder={t('search.placeholder')}
                        className="min-h-14 w-full bg-transparent text-lg outline-none placeholder:text-muted"
                    />
                </label>
                {isTooShort ? (
                    <>
                        {history.length > 0 && (
                            <section>
                                <div className="flex items-center justify-between ps-4 pe-1">
                                    <h3 className={heading}>{t('search.recent')}</h3>
                                    <button type="button" onClick={clearHistory} className="min-h-12 px-3 text-sm font-semibold text-muted hover:text-ink">{t('search.clear')}</button>
                                </div>
                                {list(history)}
                            </section>
                        )}
                        <section>
                            <h3 className={`${heading} px-4 py-3`}>{t('home.competitions')}</h3>
                            {list(COMPETITIONS.map((c) => ({ type: 'LEAGUE', id: c.id, name: c.name })))}
                        </section>
                    </>
                ) : results.length > 0 ? list(results)
                    : <p role="status" className="px-4 py-8 text-muted">{loading ? t('common.loading') : t('search.empty', { query })}</p>}
            </div>
        </Dialog>
    );
};
