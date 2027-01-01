import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { PATHS } from '../../../routes/paths';

/** Vers les règles du jeu : sur mobile, leur onglet est au bout de la barre, hors de l'écran. */
export const RulesLink: React.FC = () => {
    const { t } = useTranslation();
    return (
        <Link to={PATHS.fantasyRules} className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 font-semibold hover:bg-surface-2">
            {t('rules.readAll')}<ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />
        </Link>
    );
};
