import React, { useState } from 'react';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useBetting } from '../features/betting';
import { MatchCenterView, useMatchById } from '../features/match';
import { LegacyPage } from '../components/layout/LegacyPage';
import { MessagePage } from '../components/layout/MessagePage';
import { ShareStoryModal } from '../components/social/ShareStoryModal';
import type { Match, PredictionType, RichUserProfile } from '../types/types';

interface MatchPageProps {
    user: RichUserProfile;
    onNavigate: (view: string) => void;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

type Odd = { label: string; val: number };

const LoadedMatch: React.FC<MatchPageProps & { match: Match }> = ({ match, user, onNavigate, showToast }) => {
    const { placeBet, is1N2Locked, isScoreLocked, getExistingBet } = useBetting(user.uid, match.id, match.status);
    const [placedBet, setPlacedBet] = useState<{ odd: Odd | null; amount: number } | null>(null);

    const handlePlaceBet = async (type: PredictionType, selection: string, amount: number, odd?: Odd | null) => {
        try {
            await placeBet(type, selection, amount);
            setPlacedBet({ odd: odd ?? null, amount });
            showToast('Pari validé avec succès !');
        } catch (e) {
            showToast('Erreur : ' + (e as Error).message, 'error');
        }
    };

    return (
        <LegacyPage title={`${match.home} - ${match.away}`}>
            <MatchCenterView
                match={match}
                user={user}
                onNavigate={onNavigate}
                onPlaceBet={handlePlaceBet}
                is1N2Locked={is1N2Locked()}
                isScoreLocked={isScoreLocked()}
                existingBet1N2={getExistingBet('1N2')}
                existingBetScore={getExistingBet('EXACT_SCORE')}
            />
            {placedBet && (
                <ShareStoryModal
                    user={user}
                    selectedMatch={match}
                    selectedOdd={placedBet.odd}
                    betAmount={placedBet.amount}
                    onClose={() => setPlacedBet(null)}
                />
            )}
        </LegacyPage>
    );
};

const MatchById: React.FC<MatchPageProps & { matchId: string }> = ({ matchId, ...props }) => {
    const { t } = useTranslation();
    const state = useMatchById(matchId);
    if (state.status === 'loading') return <p className="p-6 text-muted">{t('common.loading')}</p>;
    if (state.status === 'missing') return <MessagePage title={t('match.notFoundTitle')} text={t('match.notFoundText')} />;
    return <LoadedMatch match={state.match} {...props} />;
};

export const MatchPage: React.FC<MatchPageProps> = (props) => {
    const { id = '' } = useParams();
    // key : repartir d'un état vide quand on passe d'un match à un autre
    return <MatchById key={id} matchId={id} {...props} />;
};
