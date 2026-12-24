import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../routes/paths';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

/** Page d'information simple (adresse inconnue, match introuvable) avec retour aux matchs. */
export const MessagePage: React.FC<{ title: string; text: string }> = ({ title, text }) => {
    const { t } = useTranslation();
    useDocumentTitle(title);
    return (
        <div className="flex flex-1 flex-col items-start justify-center gap-4 px-4 py-16 md:mx-auto md:w-full md:max-w-3xl">
            <h1 className="text-4xl font-extrabold">{title}</h1>
            <p className="text-muted">{text}</p>
            <Link to={PATHS.home} className="flex min-h-11 items-center rounded-xs bg-accent px-5 font-bold text-on-accent">{t('common.backHome')}</Link>
        </div>
    );
};
