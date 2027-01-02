import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlayerInitials } from '../../../components/ui/PlayerInitials';
import type { RankedMember } from '../types';

interface LeagueTableProps {
    members: RankedMember[];
    userId: string;
    /** Sous un podium : sur téléphone, le tableau commence au quatrième. */
    afterPodium?: boolean;
}

export const LeagueTable: React.FC<LeagueTableProps> = ({ members, userId, afterPodium = false }) => {
    const { t } = useTranslation();
    const th = 'px-2 py-3 text-center text-sm font-semibold text-muted';
    return (
        <table className="w-full">
            <thead>
                <tr className="border-b border-line">
                    <th scope="col" className={`${th} w-14 ps-4! text-start!`}>#</th>
                    <th scope="col" className={`${th} text-start!`}>{t('league.player')}</th>
                    <th scope="col" className={th}>{t('league.exact')}</th>
                    <th scope="col" className={th}>1N2</th>
                    <th scope="col" className={`${th} pe-4!`}><span aria-hidden="true">{t('standings.short.points')}</span><span className="sr-only">{t('standings.long.points')}</span></th>
                </tr>
            </thead>
            <tbody className="divide-y divide-line">
                {members.map((member, index) => (
                    <tr key={member.uid} className={`${member.uid === userId ? 'bg-highlight' : ''} ${afterPodium && index < 3 ? 'max-md:hidden' : ''}`}>
                        <td className={`ps-4 font-display text-2xl font-extrabold tabular-nums ${member.rank === 1 ? 'text-accent' : 'text-muted'}`}>{member.rank}</td>
                        <th scope="row" className="w-full max-w-0 px-2 text-start font-semibold">
                            <span className="flex min-h-15 items-center gap-2.5">
                                <PlayerInitials name={member.pseudo} avatar={member.avatar} />
                                <bdi className="truncate">{member.pseudo}</bdi>
                                {member.uid === userId && <span className="shrink-0 text-sm text-accent">{t('ranking.you')}</span>}
                            </span>
                        </th>
                        <td className="px-2 text-center text-muted tabular-nums">{member.exact}</td>
                        <td className="px-2 text-center text-muted tabular-nums">{member.winners}</td>
                        <td className="px-2 pe-4! text-center font-display text-2xl font-extrabold tabular-nums">{member.points}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};
