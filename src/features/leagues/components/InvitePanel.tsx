import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Share } from 'lucide-react';
import { inviteLink } from '../leagueActions';
import type { League } from '../types';

/** Code d'invitation à copier, et lien à partager. */
export const InvitePanel: React.FC<{ league: League }> = ({ league }) => {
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

    const share = async () => {
        if (!navigator.share) return copy(link, t('league.linkCopied'));
        try {
            await navigator.share({ title: 'BetArena', text: t('league.shareText', { name: league.name }), url: link });
        } catch (error) {
            // Partage fermé par le joueur : rien à faire
            if ((error as Error).name !== 'AbortError') await copy(link, t('league.linkCopied'));
        }
    };

    return (
        <div className="flex flex-col gap-2.5 p-4">
            <div className="flex items-center justify-between bg-surface-2 ps-4">
                <bdi dir="ltr" className="font-display text-4xl font-extrabold tracking-widest">{league.code}</bdi>
                <button type="button" onClick={() => copy(league.code, t('league.codeCopied'))} aria-label={t('league.copyCode')} className="grid size-15 place-items-center hover:bg-line"><Copy size={20} /></button>
            </div>
            <button type="button" onClick={share} className="flex min-h-12 items-center justify-center gap-2 rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110">
                <Share size={18} aria-hidden="true" /> {t('league.share')}
            </button>
            <p role="status" className="min-h-6 text-sm break-all text-muted">{message}</p>
        </div>
    );
};
