import React from 'react';
import { useTranslation } from 'react-i18next';

/** Page affichée pendant une maintenance ; `message` : texte saisi par un admin. */
export const MaintenanceMode: React.FC<{ message?: string }> = ({ message }) => {
    const { t } = useTranslation();
    return (
        <main className="flex min-h-dvh flex-col justify-center border-s-8 border-accent bg-app px-6 py-10 text-ink md:px-16">
            <strong className="font-display text-3xl font-extrabold text-muted">BetArena</strong>
            <h1 className="pt-3 text-5xl leading-none font-extrabold md:text-7xl">{t('maintenance.title')}</h1>
            <p className="max-w-xl pt-4 text-lg text-muted">{message || t('maintenance.text')}</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-7 min-h-12 self-start rounded-xs bg-accent px-6 font-display text-lg font-bold text-on-accent hover:brightness-110">{t('maintenance.reload')}</button>
        </main>
    );
};
