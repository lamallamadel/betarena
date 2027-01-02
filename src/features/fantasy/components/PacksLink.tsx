import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { PATHS } from '../../../routes/paths';

/** Retour aux packs pendant la composition d'une première équipe. */
export const PacksLink: React.FC = () => {
    const { t } = useTranslation();
    return (
        <Link to={PATHS.fantasyPacks} className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-2 hover:bg-surface-2">
            <span className="flex-1">
                <strong className="block font-display text-xl leading-6 font-extrabold">{t('fantasy.seePacks')}</strong>
                <span className="text-sm text-muted">{t('fantasy.seePacksText')}</span>
            </span>
            <ChevronRight size={20} aria-hidden="true" className="text-muted rtl:-scale-x-100" />
        </Link>
    );
};
