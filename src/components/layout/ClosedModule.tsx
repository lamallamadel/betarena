import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { FantasyTabs } from '../../features/fantasy/components/FantasyTabs';
import { useModule } from '../../hooks/useModule';
import { PATHS } from '../../routes/paths';
import type { ModuleKey } from '../../utils/flagRules';
import { Notice } from '../ui/Notice';
import { Screen } from '../../next/ui/Screen';

/** Message d'un module mis en pause par un admin. */
export const ClosedModule: React.FC<{ module: Exclude<ModuleKey, 'social_stories'> }> = ({ module }) => {
    const { t } = useTranslation();
    return (
        <Notice title={t(`closed.${module}.title`)} text={t(`closed.${module}.text`)}>
            <Link to={PATHS.home} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110">{t('common.backHome')}</Link>
        </Notice>
    );
};

/** Affiche `children` si Fantazia est ouvert, sinon le message de pause. */
export const FantasyGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { t } = useTranslation();
    const { isOpen, isClosed } = useModule('ultimate_fantazia');
    if (isOpen) return children;
    return (
        <Screen>
            <FantasyTabs selected="team" />
            {isClosed ? <ClosedModule module="ultimate_fantazia" /> : <p className="px-4 py-10 text-muted">{t('common.loading')}</p>}
        </Screen>
    );
};
