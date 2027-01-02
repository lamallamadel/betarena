import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { inviteLink } from '../leagueActions';
import type { League } from '../types';

/** Copier le code ou le lien d'une ligue, ou partager le lien. `message` : ce qui vient d'être fait. */
export const useInvite = (league: League) => {
    const { t } = useTranslation();
    const [message, setMessage] = useState('');
    const link = inviteLink(league.code);

    const copy = async (text: string, done: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setMessage(done);
        } catch {
            // Presse-papiers refusé par le navigateur : on montre le texte à copier
            setMessage(text);
        }
    };
    const copyLink = () => copy(link, t('league.linkCopied'));

    const share = async () => {
        if (!navigator.share) return copyLink();
        try {
            await navigator.share({ title: 'BetArena', text: t('league.shareText', { name: league.name }), url: link });
        } catch (error) {
            // Partage fermé par le joueur : rien à faire
            if ((error as Error).name !== 'AbortError') await copyLink();
        }
    };

    return { message, share, copyLink, copyCode: () => copy(league.code, t('league.codeCopied')) };
};
