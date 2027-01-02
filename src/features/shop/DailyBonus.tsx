import React from 'react';
import { useTranslation } from 'react-i18next';
import { countdown } from '../fantasy/countdown';
import { useDailyBonus, type DailyBonusProps } from './useDailyBonus';

/** Bonus du jour (RG-E01) : montant et délai décidés par le serveur. */
export const DailyBonus: React.FC<DailyBonusProps> = ({ lastBonusAt, showToast }) => {
    const { t } = useTranslation();
    const { wait, pending, claim } = useDailyBonus({ lastBonusAt, showToast });

    return (
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-highlight px-4 py-5">
            <div>
                <h2 className="text-2xl font-extrabold">{t('shop.bonusTitle')}</h2>
                <p className="text-muted">{wait > 0 ? t('shop.bonusWait', { delay: countdown(t, wait) }) : t('shop.bonusText')}</p>
            </div>
            <button
                type="button" onClick={claim} disabled={pending || wait > 0}
                className="min-h-12 rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
            >
                {t('shop.bonusClaim')}
            </button>
        </section>
    );
};
