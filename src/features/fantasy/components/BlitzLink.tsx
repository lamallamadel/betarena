import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { useModule } from '../../../hooks/useModule';
import { PATHS } from '../../../routes/paths';

/** Sur mobile, Blitz n'a pas d'entrée dans le menu du bas : on l'ouvre d'ici. */
export const BlitzLink: React.FC = () => {
    const { t } = useTranslation();
    const { isOpen } = useModule('blitz_mode');
    if (!isOpen) return null;
    return (
        <Link to={PATHS.blitz} className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-2 hover:bg-surface-2 md:hidden">
            <span className="flex-1">
                <strong className="block font-display text-xl leading-6 font-extrabold">{t('nav.blitz')}</strong>
                <span className="text-sm text-muted">{t('fantasy.blitzText')}</span>
            </span>
            <ChevronRight size={20} aria-hidden="true" className="text-muted rtl:-scale-x-100" />
        </Link>
    );
};
