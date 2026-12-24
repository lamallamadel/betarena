import type { TFunction } from 'i18next';
import type { RankedMember } from './types';

/** Isolat Unicode : un pseudo latin garde sa place dans une phrase arabe. */
const isolate = (name: string) => `\u2068${name}\u2069`;

/** Écart avec le joueur juste devant ; pour le premier, avec celui qui le suit. */
export const gapText = (t: TFunction, members: RankedMember[], userId: string): string | null => {
    const me = members.find((m) => m.uid === userId);
    if (!me) return null;
    const next = members.find((m) => m.uid !== userId);
    if (!next) return t('league.alone');

    const ahead = members.filter((m) => m.rank < me.rank).at(-1);
    if (ahead) {
        const gap = ahead.points - me.points;
        return gap > 0 ? t('league.behindPlayer', { gap, name: isolate(ahead.pseudo) }) : t('league.behindExact', { name: isolate(ahead.pseudo) });
    }
    const lead = me.points - next.points;
    return lead > 0 ? t('league.leadBy', { gap: lead, name: isolate(next.pseudo) }) : t(me.rank === next.rank ? 'league.level' : 'league.leadExact', { name: isolate(next.pseudo) });
};
