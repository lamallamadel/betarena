import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BudgetBar } from '../features/fantasy/components/BudgetBar';
import { FantasyTabs } from '../features/fantasy/components/FantasyTabs';
import { Market } from '../features/fantasy/components/Market';
import { useFantasyTeam } from '../features/fantasy/hooks/useFantasyTeam';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { ACTION, QUIET_ACTION, WIDE } from '../features/fantasy/layout';
import { SQUAD_SIZE } from '../features/fantasy/team';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { Screen } from '../next/ui/Screen';
import { FantasyPage } from './FantasyPage';
import { PATHS } from './paths';

interface FantasyMarketPageProps {
    userId: string;
    coins: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const MarketScreen: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.market'));
    const gameweeks = useGameweeks();
    const state = useFantasyTeam(userId, gameweeks);
    const isFull = state.draft.ids.length === SQUAD_SIZE;
    return (
        <Screen>
            <h1 className="sr-only">{t('nav.market')}</h1>
            <FantasyTabs selected="market" />
            {gameweeks.loading || state.loading
                ? <p className="px-4 py-10 text-muted">{t('common.loading')}</p>
                : (
                    <>
                        <Market state={state} />
                        <BudgetBar rest={state.rest} count={state.draft.ids.length}>
                            <Link to={PATHS.fantasyEdit} className={`${isFull ? ACTION : QUIET_ACTION} grid place-items-center`}>{t(isFull ? 'fantasy.seeTeam' : 'fantasy.team')}</Link>
                        </BudgetBar>
                    </>
                )}
        </Screen>
    );
};

/** Marché sur mobile et tablette ; sur grand écran, il est à côté de l'équipe. */
export const FantasyMarketPage: React.FC<FantasyMarketPageProps> = ({ userId, coins, showToast }) =>
    (useMediaQuery(WIDE) ? <FantasyPage userId={userId} coins={coins} showToast={showToast} composing /> : <MarketScreen userId={userId} />);
