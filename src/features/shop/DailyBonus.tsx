import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { closedErrorKey } from '../../utils/closedError';
import { useCoins } from '../../hooks/useCoins';
import { countdown } from '../fantasy/countdown';
import { useNow } from '../fantasy/hooks/useNow';
import { BONUS_COOLDOWN_MS, claimDailyBonus } from './shop';

interface DailyBonusProps {
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Bonus du jour (RG-E01) : montant et délai décidés par le serveur. */
export const DailyBonus: React.FC<DailyBonusProps> = ({ lastBonusAt, showToast }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const now = useNow();
    const [pending, setPending] = useState(false);
    const wait = lastBonusAt + BONUS_COOLDOWN_MS - now;

    const claim = async () => {
        setPending(true);
        try {
            showToast(t('shop.bonusDone', { amount: coins(await claimDailyBonus()) }));
        } catch (error) {
            console.error('Daily bonus error:', error);
            showToast(t(closedErrorKey(error) ?? 'shop.bonusFailed'), 'error');
        } finally {
            setPending(false);
        }
    };

    return (
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-highlight px-4 py-5">
            <div>
                <h2 className="text-2xl font-extrabold">{t('shop.bonusTitle')}</h2>
                <p className="text-muted">{wait > 0 ? t('shop.bonusWait', { delay: countdown(t, wait) }) : t('shop.bonusText')}</p>
            </div>
            <button
                type="button" onClick={claim} disabled={pending || wait > 0}
                className="min-h-12 rounded-xs bg-accent px-5 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
            >
                {t('shop.bonusClaim')}
            </button>
        </section>
    );
};
