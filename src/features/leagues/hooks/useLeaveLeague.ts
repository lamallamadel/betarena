import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../../routes/paths';
import { leaveLeague } from '../leagueActions';
import type { League } from '../types';

/** Quitter une ligue, après confirmation, puis revenir à la liste. */
export const useLeaveLeague = (league: League, showToast: (message: string, type?: 'success' | 'error') => void) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [leaving, setLeaving] = useState(false);

    const leave = async () => {
        const isAlone = league.memberIds.length === 1;
        if (!window.confirm(t(isAlone ? 'league.leaveLastConfirm' : 'league.leaveConfirm', { name: league.name }))) return;
        setLeaving(true);
        try {
            await leaveLeague(league.id);
            navigate(PATHS.leagues, { replace: true });
            showToast(t('league.left', { name: league.name }));
        } catch (error) {
            console.error('Leave league error:', error);
            showToast(t('league.error.other'), 'error');
            setLeaving(false);
        }
    };
    return { leave, leaving };
};
