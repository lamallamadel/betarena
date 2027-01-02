import type { League, RankedMember } from './types';

/** Points, puis scores exacts ; à égalité parfaite, même rang et ordre alphabétique (RG-B05). */
export const rankMembers = (league: League): RankedMember[] => {
    const sorted = league.memberIds
        .flatMap((uid) => (league.members[uid] ? [{ uid, ...league.members[uid] }] : []))
        .sort((a, b) => b.points - a.points || b.exact - a.exact || a.pseudo.localeCompare(b.pseudo));
    return sorted.map((member) => ({
        ...member,
        rank: 1 + sorted.filter((m) => m.points > member.points || (m.points === member.points && m.exact > member.exact)).length,
    }));
};
