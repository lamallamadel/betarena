import React from 'react';
import { useTranslation } from 'react-i18next';
import { intlLocale } from '../../../i18n';
import { isLive } from '../status';
import type { Match } from '../types';

/** Minute en direct, mi-temps, terminé… ou heure du coup d'envoi. */
export const MatchStatusLabel: React.FC<{ match: Match; long?: boolean }> = ({ match, long = false }) => {
    const { t, i18n } = useTranslation();
    if (isLive(match.status)) {
        return <><span className={long ? '' : 'sr-only'}>{t('match.live')} </span><bdi dir="ltr">{match.minute}’</bdi></>;
    }
    switch (match.status) {
        case 'HALF_TIME': return t('match.halfTime');
        case 'FINISHED': return t('match.finished');
        case 'POSTPONED': return t('match.postponed');
        case 'CANCELLED': return t('match.cancelled');
    }
    const kickoff: Date | undefined = match.kickoff_at?.toDate?.();
    return (
        <bdi dir="ltr">
            {kickoff
                ? new Intl.DateTimeFormat(intlLocale(i18n.language), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(kickoff)
                : match.time}
        </bdi>
    );
};
