import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCoins } from '../../hooks/useCoins';
import { closedErrorKey } from '../../utils/closedError';
import { useNow } from '../fantasy/hooks/useNow';
import { BONUS_COOLDOWN_MS, claimDailyBonus } from './shop';

export interface DailyBonusProps {
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Bonus du jour (RG-E01) : montant et délai décidés par le serveur. `wait` : millisecondes avant le prochain, 0 s'il est prêt. */
export const useDailyBonus = ({ lastBonusAt, showToast }: DailyBonusProps) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const now = useNow();
    const [pending, setPending] = useState(false);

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
    return { wait: Math.max(0, lastBonusAt + BONUS_COOLDOWN_MS - now), pending, claim };
};
