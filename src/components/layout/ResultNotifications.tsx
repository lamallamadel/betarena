import React from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { useMatchesByIds } from '../../features/match/hooks/useMatchesByIds';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { Prediction } from '../../types/types';
import { NotificationsOverlay } from '../ui/NotificationsOverlay';

/** Notifications : résultat des derniers pronostics. */
export const ResultNotifications: React.FC<{ results: Prediction[]; onClose: () => void }> = ({ results, onClose }) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const matches = useMatchesByIds(results.map((p) => p.matchId));
    const date = new Intl.DateTimeFormat(intlLocale(i18n.language), { day: 'numeric', month: 'short' });
    const items = results.flatMap((p) => {
        const match = matches[p.matchId];
        if (!match) return [];
        return [{
            id: String(p.id),
            title: p.status === 'WON' ? t('match.won', { amount: p.gain ?? 0 }) : t(p.status === 'LOST' ? 'bet.lost' : 'bet.refunded'),
            text: <><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi> · <PredictionLabel match={match} prediction={p} /></>,
            time: date.format(p.resolvedAt),
            isGood: p.status === 'WON',
            onOpen: () => { onClose(); navigate(PATHS.match(match.id)); },
        }];
    });
    return <NotificationsOverlay items={items} onClose={onClose} />;
};
