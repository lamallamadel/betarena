import React from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { TabStrip } from '../../../components/ui/TabStrip';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { usesNextInterface } from '../../../next/interfaceChoice';
import { PATHS } from '../../../routes/paths';
import { WIDE } from '../layout';

type FantasyTab = 'team' | 'market' | 'transfers' | 'ranking' | 'rules';
const TAB_PATHS: Record<FantasyTab, string> = { team: PATHS.fantasy, market: PATHS.fantasyMarket, transfers: PATHS.fantasyTransfers, ranking: PATHS.fantasyRanking, rules: PATHS.fantasyRules };

/** Rubriques Fantazia. Sur grand écran, le marché est à côté du terrain : il n'a pas d'onglet. */
export const FantasyTabs: React.FC<{ selected: FantasyTab }> = ({ selected }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const isWide = useMediaQuery(WIDE);
    // Nouvelle interface : une seule rangée de rubriques, celle du menu. Les pages de l'équipe ramènent à l'équipe.
    if (usesNextInterface()) {
        if (selected === 'team' || selected === 'ranking') return null;
        return (
            <Link to={PATHS.fantasy} className="inline-flex min-h-12 items-center gap-1.5 self-start px-4 font-semibold hover:underline">
                <ChevronLeft size={20} aria-hidden="true" className="rtl:-scale-x-100" />{t('fantasy.team')}
            </Link>
        );
    }
    const tabs = (['team', 'market', 'transfers', 'ranking', 'rules'] as const)
        .filter((value) => !(value === 'market' && isWide))
        .map((value) => ({ value, label: t(value === 'market' ? 'nav.market' : value === 'rules' ? 'rules.tab' : `fantasy.${value}`) }));
    return <TabStrip<FantasyTab> label={t('fantasy.sections')} tabs={tabs} selected={selected} onSelect={(tab) => navigate(TAB_PATHS[tab])} />;
};
