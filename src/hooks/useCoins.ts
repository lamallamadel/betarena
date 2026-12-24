import { useTranslation } from 'react-i18next';
import { intlLocale } from '../i18n';

/** Montant avec son unité : « 1 200 pièces ». */
export const useCoins = () => {
    const { t, i18n } = useTranslation();
    const { format } = new Intl.NumberFormat(intlLocale(i18n.language));
    return (amount: number) => t('header.coins', { amount: format(amount) });
};
