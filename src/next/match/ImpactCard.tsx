import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { gapText } from '../../features/leagues/gap';
import { useMyLeagues } from '../../features/leagues/hooks/useMyLeagues';
import { coinsChange, holdsWith, promisedGain } from '../../features/match/bet';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { hasScore } from '../../features/match/status';
import type { Match, MatchEvent } from '../../features/match/types';
import { useSignedCoins } from '../../hooks/useCoins';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { Prediction } from '../../types/types';
import { useLockedSquad } from '../team/useLockedSquad';
import { leagueImpact, teamImpact } from './impact';

interface ImpactCardProps {
    userId: string;
    events: MatchEvent[];
    match: Match;
    /** Pronostics du joueur sur ce match. */
    predictions: Prediction[];
}

/** Une ligne : de quoi on parle, ce qui change, et le détail. Couleur propre à chaque sujet dans le thème jeu. */
const Row: React.FC<{ kind: 'bet' | 'team' | 'friends'; title: React.ReactNode; tone?: string; children?: React.ReactNode }> = ({ kind, title, tone = '', children }) => {
    const { t } = useTranslation();
    return (
        <li className="impact-row" data-kind={kind}>
            <span className="label-caps pt-1 font-semibold text-muted">{t(`impact.${kind}`)}</span>
            <span className="min-w-0">
                <span className={`block font-display text-lg leading-tight font-bold ${tone}`}>{title}</span>
                {children && <span className="block text-sm">{children}</span>}
            </span>
        </li>
    );
};

const BetRow: React.FC<{ match: Match; prediction: Prediction }> = ({ match, prediction }) => {
    const { t, i18n } = useTranslation();
    const signed = useSignedCoins();
    const { status } = prediction;
    const [text, tone] = status === 'WON' ? [signed(coinsChange(prediction)), 'text-accent']
        : status === 'LOST' ? [signed(coinsChange(prediction)), 'text-live']
        : status === 'VOID' ? [t('bet.refunded'), 'text-muted']
        : match.status === 'FINISHED' ? [t('matchScreen.pending'), 'text-muted']
        : holdsWith(prediction, match.score) ? [t('matchScreen.holds', { amount: signed(promisedGain(prediction)) }), 'text-accent']
        : [t('matchScreen.notHolding'), 'text-live'];
    return (
        <Row kind="bet" title={text} tone={tone}>
            {t(prediction.type === '1N2' ? 'bet.winner' : 'bet.exactScore')} : <span className="font-semibold"><PredictionLabel match={match} prediction={prediction} /></span>
            {' · '}{t('profile.stake', { amount: new Intl.NumberFormat(intlLocale(i18n.language)).format(prediction.amount) })}
        </Row>
    );
};

const TeamRow: React.FC<Pick<ImpactCardProps, 'match' | 'events'> & { squad: NonNullable<ReturnType<typeof useLockedSquad>> }> = ({ match, events, squad }) => {
    const { t } = useTranslation();
    const impact = teamImpact(squad, match, events);
    const signed = (points: number) => `\u2066${points < 0 ? '−' : '+'}${Math.abs(points)}\u2069`;
    switch (impact.kind) {
        case 'captain': return <Row kind="team" title={t('impact.captain')}>{t('impact.captainDetail', { name: impact.name, half: impact.points / 2, points: signed(impact.points) })}</Row>;
        case 'scorer': return <Row kind="team" title={t('impact.scorer', { name: impact.name })}>{t('impact.scorerDetail', { points: signed(impact.points) })}</Row>;
        case 'points': return <Row kind="team" title={t('impact.points', { points: signed(impact.points) })}>{impact.names.join(', ')}</Row>;
        default: return <Row kind="team" title={t('impact.quiet')}>{t('finish.unavailable')}</Row>;
    }
};

const FriendsRow: React.FC<{ impact: NonNullable<ReturnType<typeof leagueImpact>>; userId: string }> = ({ impact: { league, rank, next, members }, userId }) => {
    const { t } = useTranslation();
    const title = next < rank ? t(next === 1 ? 'impact.wouldLead' : 'impact.wouldBe', { rank: next }) : t(rank === 1 ? 'impact.stayFirst' : 'impact.stay', { rank });
    return (
        <Row kind="friends" title={title}>
            <Link to={PATHS.league(league.id)} className="font-semibold underline-offset-2 hover:underline"><bdi>{league.name}</bdi></Link> · {gapText(t, members, userId)}
        </Row>
    );
};

/**
 * « Ce que ce but change pour toi » : mon pronostic, mon équipe, mes amis. Équipe et amis sont des projections,
 * toujours dites provisoires. Après le match : le résultat, en pièces reçues ou perdues.
 */
export const ImpactCard: React.FC<ImpactCardProps> = ({ match, predictions, userId, events }) => {
    const { t } = useTranslation();
    const { leagues } = useMyLeagues(userId);
    const squad = useLockedSquad(userId, match);
    if (!hasScore(match.status)) return null;

    const isOver = match.status === 'FINISHED';
    const hasGoal = (match.score?.h ?? 0) + (match.score?.a ?? 0) > 0;
    const friends = isOver ? null : leagueImpact(leagues, userId, predictions, match, match.kickoff_at?.toMillis?.() ?? null);
    const team = isOver ? null : squad;
    return (
        <section className="impact">
            <h2 className="impact-title">{t(isOver ? 'matchScreen.result' : hasGoal ? 'matchScreen.impactGoal' : 'matchScreen.impactNow')}</h2>
            <ul>
                {predictions.length === 0
                    ? <Row kind="bet" title={t('matchScreen.noBet')} />
                    : predictions.map((p) => <BetRow key={p.id} match={match} prediction={p} />)}
                {team && <TeamRow match={match} events={events} squad={team} />}
                {friends && <FriendsRow impact={friends} userId={userId} />}
            </ul>
            {(team || friends) && (
                <p className="impact-note">{[t('impact.provisional'), team && t('impact.teamScope'), friends && t('impact.friendsScope')].filter(Boolean).join(' ')}</p>
            )}
        </section>
    );
};
