import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BannerHero } from '../../../components/ui/BannerHero';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { PATHS } from '../../../routes/paths';
import { QUIET_ACTION, WIDE } from '../layout';
import type { Players } from '../team';
import type { StarterPack } from '../types';
import { BlitzLink } from './BlitzLink';
import { PackRow } from './PackRow';
import { RulesLink } from './RulesLink';

/** Premier écran, tant que l'utilisateur n'a choisi aucun joueur : partir d'un pack ou de zéro. */
export const StartTeam: React.FC<{ packs: StarterPack[] | undefined; players: Players }> = ({ packs = [], players }) => {
    const { t } = useTranslation();
    const isWide = useMediaQuery(WIDE);
    const hasPacks = packs.length > 0;
    return (
        <>
            <BannerHero title={t('fantasy.startTitle')} subtitle={t(hasPacks ? 'fantasy.startTextPacks' : 'fantasy.startText')}>
                {(isWide || !hasPacks) && <Link to={PATHS.fantasyMarket} className="inline-flex min-h-12 items-center rounded-xs bg-white px-5 font-display text-lg font-bold text-[#0a0f14] hover:bg-white/90">{t(hasPacks ? 'fantasy.startFromZero' : 'fantasy.startAction')}</Link>}
            </BannerHero>
            {hasPacks && (
                <>
                    <SectionTitle>{t('fantasy.choosePack')}</SectionTitle>
                    <ul className="xl:grid xl:grid-cols-5">{packs.map((pack) => <PackRow key={pack.id} pack={pack} players={players} />)}</ul>
                </>
            )}
            <SectionTitle>{t('fantasy.howTitle')}</SectionTitle>
            <ol className="divide-y divide-line border-b border-line xl:grid xl:grid-cols-3 xl:divide-x xl:divide-y-0">
                {(['squad', 'points', 'coins'] as const).map((step) => (
                    <li key={step} className="px-4 py-3.5"><strong className="block">{t(`fantasy.how.${step}.title`)}</strong><span className="text-muted">{t(`fantasy.how.${step}.text`)}</span></li>
                ))}
            </ol>
            <RulesLink />
            <BlitzLink />
            {hasPacks && !isWide && (
                <div className="sticky bottom-[var(--bar-bottom)] z-10 mt-auto border-t border-line bg-surface px-4 py-2.5">
                    <Link to={PATHS.fantasyMarket} className={`${QUIET_ACTION} grid place-items-center`}>{t('fantasy.startFromZero')}</Link>
                </div>
            )}
        </>
    );
};
