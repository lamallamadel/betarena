import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toBlob } from 'html-to-image';
import { hasScore } from '../../features/match/status';
import { MatchStatusLabel } from '../../features/match/components/MatchStatusLabel';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { useAuth } from '../../context/AuthContext';
import { useSocialShare } from '../../hooks/useSocialShare';
import type { Match, Prediction, RichUserProfile } from '../../types/types';
import { Dialog } from '../ui/Dialog';
import { TeamLogo } from '../ui/TeamLogo';

interface ShareModalProps {
    match: Match;
    user: RichUserProfile;
    predictions: Prediction[];
    onClose: () => void;
}

/** Image du match et du pronostic, à partager ou à télécharger. */
export const ShareModal: React.FC<ShareModalProps> = ({ match, user, predictions, onClose }) => {
    const { t } = useTranslation();
    const { profile } = useAuth();
    const cardRef = useRef<HTMLDivElement>(null);
    const { canReward, cooldownLeft, recordShare } = useSocialShare(user.uid, profile);
    const [state, setState] = useState<'idle' | 'working' | 'done' | 'rewarded' | 'failed'>('idle');
    const prediction = predictions[0];

    const handleShare = async () => {
        if (!cardRef.current) return;
        setState('working');
        try {
            const blob = await toBlob(cardRef.current, { pixelRatio: 2 });
            if (!blob) throw new Error('empty image');
            const file = new File([blob], 'betarena.png', { type: 'image/png' });
            if (navigator.canShare?.({ files: [file] })) {
                await navigator.share({ title: 'BetArena', text: `${match.home} – ${match.away}`, files: [file] });
            } else {
                const link = document.createElement('a');
                link.download = file.name;
                link.href = URL.createObjectURL(blob);
                link.click();
                URL.revokeObjectURL(link.href);
            }
            const result = await recordShare();
            setState(result.rewarded ? 'rewarded' : 'done');
        } catch (err) {
            // Partage annulé par le joueur : ce n'est pas une erreur
            if ((err as Error).name === 'AbortError') { setState('idle'); return; }
            console.error('Share failed', err);
            setState('failed');
        }
    };

    const status = state === 'rewarded' ? t('share.rewarded')
        : state === 'done' ? t('share.done')
        : state === 'failed' ? t('share.failed')
        : canReward ? t('share.reward')
        : cooldownLeft > 0 ? t('share.cooldown', { minutes: Math.ceil(cooldownLeft / 60) })
        : '';

    const team = (name: string, logo: string) => (
        <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <TeamLogo src={logo} size="xl" />
            <bdi className="font-display text-2xl leading-none font-extrabold">{name}</bdi>
        </div>
    );

    return (
        <Dialog title={t('share.title')} onClose={onClose}>
            <div className="flex justify-center bg-surface-2 py-5">
                <div ref={cardRef} data-theme="dark" className="flex w-72 flex-col gap-6 border-t-8 border-accent bg-app p-5 text-ink">
                    <div className="flex items-baseline justify-between">
                        <strong className="font-display text-2xl font-extrabold">BetArena</strong>
                        <bdi className="text-sm text-muted">{match.competition}</bdi>
                    </div>
                    <div className="flex items-start gap-2">
                        {team(match.home, match.homeLogo)}
                        <div className="pt-2 text-center">
                            {hasScore(match.status) && <p className="font-display text-5xl leading-none font-extrabold whitespace-nowrap">{match.score?.h ?? 0} – {match.score?.a ?? 0}</p>}
                            <p className="pt-1 text-sm text-muted"><MatchStatusLabel match={match} /></p>
                        </div>
                        {team(match.away, match.awayLogo)}
                    </div>
                    <div className="border-t border-line pt-3">
                        <bdi className="font-semibold">{user.username}</bdi>
                        {prediction && (
                            <p className="text-muted">
                                {t('share.prediction')} <span className="font-display text-xl font-bold text-accent"><PredictionLabel match={match} prediction={prediction} /></span>
                            </p>
                        )}
                    </div>
                </div>
            </div>
            <div className="space-y-2 px-4 py-4">
                <button type="button" onClick={handleShare} disabled={state === 'working'} className="min-h-12 w-full rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:opacity-60">
                    {t(state === 'working' ? 'share.working' : 'share.action')}
                </button>
                <p role="status" className="min-h-6 text-center text-muted">{status}</p>
            </div>
        </Dialog>
    );
};
