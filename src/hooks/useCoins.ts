import { useTranslation } from 'react-i18next';
import { intlLocale } from '../i18n';

/** Montant avec son unité : « 1 200 pièces ». */
export const useCoins = () => {
    const { t, i18n } = useTranslation();
    const { format } = new Intl.NumberFormat(intlLocale(i18n.language));
    return (amount: number) => t('header.coins', { amount: format(amount) });
};

/** Montant avec son signe, pour un gain ou une perte : « +240 pièces », « −100 pièces ». */
export const useSignedCoins = () => {
    const { t, i18n } = useTranslation();
    const { format } = new Intl.NumberFormat(intlLocale(i18n.language));
    // Isolat Unicode : le signe reste devant le nombre dans une phrase arabe
    return (amount: number) => t('header.coins', { amount: `\u2066${amount < 0 ? '−' : '+'}${format(Math.abs(amount))}\u2069` });
};
