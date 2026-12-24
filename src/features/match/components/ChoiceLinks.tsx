import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../../../components/ui/TeamLogo';
import { PATHS } from '../../../routes/paths';
import { CHOICES, votePercents, type Choice } from '../status';
import type { Match } from '../types';

interface ChoiceLinksProps {
    match: Match;
    /** Choix déjà enregistré par le joueur. */
    selected?: string;
    showLogos?: boolean;
}

/** Vainqueur par nom d'équipe. Chaque case ouvre le match avec ce choix, prêt à valider. */
export const ChoiceLinks: React.FC<ChoiceLinksProps> = ({ match, selected, showLogos = false }) => {
    const { t } = useTranslation();
    const percents = votePercents(match.votes);
    const team = {
        '1': { name: match.home, logo: match.homeLogo },
        '2': { name: match.away, logo: match.awayLogo },
    };

    return (
        <div className="grid min-w-0 grid-cols-[1fr_auto_1fr] gap-0.5">
            {CHOICES.map((choice: Choice) => {
                const isMine = choice === selected;
                const label = choice === 'N' ? t('match.draw') : t('match.teamWins', { team: team[choice].name });
                return (
                    <Link
                        key={choice}
                        to={`${PATHS.match(match.id)}?choix=${choice}`}
                        aria-label={[label, percents && t('match.votePercent', { value: percents[choice] }), isMine && t('match.myPick')].filter(Boolean).join(', ')}
                        className={`flex min-h-14 min-w-12 flex-col items-center justify-center gap-0.5 px-1 py-1.5 sm:min-w-14 text-center ${isMine ? 'bg-accent text-on-accent' : 'bg-surface-2 hover:bg-line'}`}
                    >
                        <span className="flex max-w-full items-center gap-1.5 sm:gap-2">
                            {showLogos && choice !== 'N' && <span className="grid w-6 shrink-0 place-items-center"><TeamLogo src={team[choice].logo} size="sm" /></span>}
                            <bdi className="line-clamp-3 min-w-0 text-sm leading-tight font-semibold wrap-break-word sm:text-base">{choice === 'N' ? t('match.draw') : team[choice].name}</bdi>
                        </span>
                        {percents && <bdi dir="ltr" className={`text-sm leading-tight ${isMine ? '' : 'text-muted'}`}>{percents[choice]} %</bdi>}
                    </Link>
                );
            })}
        </div>
    );
};
