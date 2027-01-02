import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { StandingsTable } from '../../components/standings';
import { MAIN_COMPETITION } from '../../features/competition/competitions';
import { useStandings } from '../../features/competition/hooks/useStandings';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';

/** Lignes affichées : le haut du classement, le reste est à une touche. */
const ROWS = 6;

/** Haut du classement de la Botola, comme sur l'accueil actuel. */
export const StandingsCard: React.FC = () => {
    const { t } = useTranslation();
    const { data, loading } = useStandings(MAIN_COMPETITION.id);
    return (
        <Card title={t('home.standings', { name: MAIN_COMPETITION.name })}>
            {data
                ? <StandingsTable compact standings={data.standings.slice(0, ROWS)} />
                : <p className="px-4 pb-3 text-muted">{t(loading ? 'common.loading' : 'standings.unavailable')}</p>}
            <Link to={PATHS.standings} className="flex min-h-12 items-center border-t border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('standings.all')}</Link>
        </Card>
    );
};
