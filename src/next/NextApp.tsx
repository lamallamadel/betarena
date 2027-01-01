import React from 'react';
import { useTranslation } from 'react-i18next';
import { CURRENT_INTERFACE_URL } from './interfaceChoice';

/** Point d'entrée de la nouvelle interface. Ses écrans arrivent étape par étape ; l'interface actuelle reste celle des joueurs. */
export const NextApp: React.FC = () => {
    const { t } = useTranslation();
    return (
        <main data-testid="nouvelle-interface" className="grid min-h-dvh place-items-center bg-app px-6 py-10 text-center text-ink">
            <div className="max-w-md">
                <p className="font-semibold text-accent">{t('next.badge')}</p>
                <h1 className="pt-2 font-display text-5xl font-extrabold">Fantazia</h1>
                <p className="pt-4 text-muted">{t('next.text')}</p>
                {/* Lien classique, pas un lien du routeur : le choix est lu au chargement de la page */}
                <a href={CURRENT_INTERFACE_URL} className="mt-8 inline-flex min-h-12 items-center rounded-xs bg-surface-2 px-5 font-semibold hover:bg-line">
                    {t('next.back')}
                </a>
            </div>
        </main>
    );
};
