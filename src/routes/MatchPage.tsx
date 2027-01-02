import React, { useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useBetting } from '../features/betting';
import { MatchCenterView, useMatchById, useMatchEvents } from '../features/match';
import { SimulatorPanel } from '../features/match/components/SimulatorPanel';
import { CHOICES } from '../features/match/status';
import { MessagePage } from '../components/layout/MessagePage';
import { usesNextInterface } from '../next/interfaceChoice';
import { MatchScreen } from '../next/match/MatchScreen';
import { ShareModal } from '../components/social/ShareModal';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useModule } from '../hooks/useModule';
import type { Match, PredictionType, RichUserProfile } from '../types/types';
import { closedErrorKey } from '../utils/closedError';
import { isMockEnvironment } from '../utils/seedMockMatches';
import { PATHS } from './paths';

interface MatchPageProps {
    user: RichUserProfile;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const LoadedMatch: React.FC<MatchPageProps & { match: Match }> = ({ match, user, showToast }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { isAdmin } = useAuth();
    const { events, newGoal } = useMatchEvents(match.id);
    const { placeBet, history } = useBetting(user.uid, match.id, match.status);
    const sharing = useModule('social_stories');
    const [isSharing, setIsSharing] = useState(false);
    useDocumentTitle(`${match.home} – ${match.away}`);

    const predictions = history.filter((p) => p.matchId === match.id);
    // Mêmes données, mêmes actions : seul l'écran change avec l'interface
    const Screen = usesNextInterface() ? MatchScreen : MatchCenterView;

    const handlePlaceBet = async (type: PredictionType, selection: string, amount: number) => {
        try {
            await placeBet(type, selection, amount);
            showToast(t('bet.success'));
        } catch (e) {
            const closed = closedErrorKey(e);
            showToast(closed ? t(closed) : t('bet.failed', { reason: (e as Error).message }), 'error');
        }
    };

    return (
        <>
            <Screen
                match={match}
                events={events}
                newGoal={newGoal}
                user={user}
                predictions={predictions}
                initialChoice={CHOICES.find((c) => c === searchParams.get('choix'))}
                onPlaceBet={handlePlaceBet}
                // Lien direct : pas de page précédente dans l'app, on va à l'accueil
                onBack={() => (location.key === 'default' ? navigate(PATHS.home) : navigate(-1))}
                onShare={sharing.isOpen ? () => setIsSharing(true) : undefined}
            />
            {isAdmin && isMockEnvironment() && <SimulatorPanel match={match} events={events} />}
            {isSharing && sharing.isOpen && <ShareModal match={match} user={user} predictions={predictions} onClose={() => setIsSharing(false)} />}
        </>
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
