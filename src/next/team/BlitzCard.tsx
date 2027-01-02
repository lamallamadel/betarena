import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PurchaseDialog } from '../../components/ui/PurchaseDialog';
import { blitzErrorKey, joinBlitz } from '../../features/blitz/blitz';
import { useBlitz } from '../../features/blitz/useBlitz';
import { countdown } from '../../features/fantasy/countdown';
import { ACTION, QUIET_ACTION } from '../../features/fantasy/layout';
import { useCoins } from '../../hooks/useCoins';
import { useModule } from '../../hooks/useModule';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';
import { pickBlitz, type BlitzStep } from './hub';

const STATE: Record<BlitzStep, 'blitz.phase.open' | 'blitz.state.compose' | 'blitz.state.ready' | 'blitz.phase.live'> = {
    join: 'blitz.phase.open', compose: 'blitz.state.compose', ready: 'blitz.state.ready', live: 'blitz.phase.live',
};

/** Le prochain Blitz : quand il commence, ce qu'il coûte, ce qu'il rapporte, et l'inscription sans quitter l'équipe. */
export const BlitzCard: React.FC<{ userId: string; coins: number; now: number }> = ({ userId, coins: balance, now }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const navigate = useNavigate();
    const { isOpen } = useModule('blitz_mode');
    const { tournaments, entries } = useBlitz(userId);
    const [joining, setJoining] = useState(false);
    if (!isOpen || !tournaments || !entries) return null;

    const pick = pickBlitz(tournaments, entries, now);
    const all = <Link to={PATHS.blitz} className="font-semibold text-accent hover:underline">{t('myTeam.blitzAll')}</Link>;
    if (!pick) {
        return (
            <Card title={t('nav.blitz')} aside={all}>
                <p className="px-4 pb-3"><strong className="block">{t('myTeam.blitzNone')}</strong><span className="text-muted">{t('blitz.noneText')}</span></p>
            </Card>
        );
    }

    const { tournament, step } = pick;
    const to = PATHS.blitzTournament(tournament.id);
    const figures = [
        ...(step === 'live' ? [] : [[t('blitz.start'), countdown(t, tournament.start_time - now)]]),
        [t('blitz.fee'), coins(tournament.entry_fee)],
        [t('blitz.pot'), coins(tournament.prize_pool)],
    ];
    return (
        <Card title={t('nav.blitz')} aside={all}>
            <div className="px-4 pb-4">
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <bdi className="min-w-0 truncate font-display text-xl font-bold">{tournament.name}</bdi>
                    <span className="text-sm font-semibold text-accent">{t(STATE[step])}</span>
                </p>
                <p className="text-sm text-muted">{t('fantasy.blitzText')}</p>
                <dl className="flex flex-wrap gap-x-6 gap-y-2 py-3">
                    {figures.map(([label, value]) => (
                        <div key={label} className="flex flex-col-reverse">
                            <dt className="text-sm text-muted">{label}</dt>
                            <dd className="font-display text-xl leading-tight font-bold tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
                {step === 'join'
                    ? <button type="button" onClick={() => setJoining(true)} className={ACTION}>{t('blitz.join', { price: coins(tournament.entry_fee) })}</button>
                    : <Link to={to} className={`${step === 'compose' ? ACTION : QUIET_ACTION} grid place-items-center`}>{t(step === 'compose' ? 'myTeam.blitzCompose' : 'fantasy.seeMyTeam')}</Link>}
            </div>
            {joining && (
                <PurchaseDialog
                    title={tournament.name} price={tournament.entry_fee} balance={balance} confirmLabel={t('blitz.joinConfirm')}
                    errorText={(error) => t(blitzErrorKey(error))} onClose={() => setJoining(false)}
                    // Une fois inscrit, le joueur choisit ses cinq joueurs sur la page du tournoi
                    onConfirm={async () => { await joinBlitz(tournament.id); setJoining(false); navigate(to); }}
                >
                    <p className="pb-4 text-muted">{t('blitz.joinHint')}</p>
                </PurchaseDialog>
            )}
        </Card>
    );
};
