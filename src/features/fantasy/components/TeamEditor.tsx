import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { PATHS } from '../../../routes/paths';
import { teamErrorKey } from '../fantasyActions';
import type { FantasyTeamState } from '../hooks/useFantasyTeam';
import { ACTION, STRIP_HEIGHT, WIDE } from '../layout';
import { formatPrice } from '../prices';
import { arrange, changeFormation, FORMATIONS, SQUAD_SIZE, STARTERS, swapPlayers } from '../team';
import type { Formation, PitchHandlers } from '../types';
import { Bench } from './Bench';
import { BlitzLink } from './BlitzLink';
import { BudgetBar, BudgetStrip } from './BudgetBar';
import { FantasyPitch } from './FantasyPitch';
import { Market } from './Market';
import { PacksLink } from './PacksLink';
import { RulesLink } from './RulesLink';
import { PlayerDialog } from './PlayerDialog';
import { TeamHeading } from './TeamHeading';
import { TeamLayout } from './TeamLayout';

interface TeamEditorProps {
    state: FantasyTeamState;
    title: string;
    /** Temps restant avant le verrouillage, ou annonce de la prochaine journée. */
    subtitle: string;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Composition de l'équipe. Sur grand écran, le marché est à côté du terrain. */
export const TeamEditor: React.FC<TeamEditorProps> = ({ state, title, subtitle, showToast }) => {
    const { t } = useTranslation();
    const isWide = useMediaQuery(WIDE);
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [openId, setOpenId] = useState<string | null>(null);
    const { players, draft, setDraft, rest, isSaved, saving, canSave, hasPendingTransfers } = state;
    const { slots, holes } = arrange(draft, players);

    const playerAt = (slot: number) => {
        const player = players.get(slots.get(slot) ?? '');
        return player && { slot, player };
    };
    const handlers: PitchHandlers = {
        onOpen: setOpenId,
        onAdd: (position) => {
            if (!isWide) return void navigate(`${PATHS.fantasyMarket}?poste=${position}`);
            const next = new URLSearchParams(params);
            next.set('poste', position);
            setParams(next, { replace: true, preventScrollReset: true });
        },
    };
    const save = async () => {
        try {
            await state.save();
            showToast(t('fantasy.saved'));
        } catch (error) {
            console.error('Save team error:', error);
            showToast(t(teamErrorKey(error)), 'error');
        }
    };

    const missing = SQUAD_SIZE - draft.ids.length;
    const missingStarters = [...holes.keys()].filter((slot) => slot <= STARTERS).length;
    const message = missing > 0
        ? t('fantasy.missing', { list: [
            missingStarters > 0 && t('fantasy.missingStarters', { count: missingStarters }),
            missing > missingStarters && t('fantasy.missingBench', { count: missing - missingStarters }),
        ].filter(Boolean).join(t('fantasy.and')) })
        : rest < 0 ? t('fantasy.overBudget', { value: formatPrice(-rest) })
            : draft.captainId === null ? t('fantasy.chooseCaptain') : hasPendingTransfers ? t('fantasy.pendingTransfers') : '';

    const action = isSaved
        ? <p role="status" className="flex min-h-12 items-center justify-end gap-2 font-semibold"><Check size={20} aria-hidden="true" className="text-accent" />{t('fantasy.savedShort')}</p>
        : hasPendingTransfers
            ? <Link to={PATHS.fantasyTransfers} className={`${ACTION} grid place-items-center`}>{t('fantasy.seeTransfers')}</Link>
        : missing > 0 && !isWide
            ? <Link to={PATHS.fantasyMarket} className={`${ACTION} grid place-items-center`}>{t('fantasy.addPlayers', { count: missing })}</Link>
            : <button type="button" onClick={save} disabled={!canSave} className={ACTION}>{t(saving ? 'fantasy.saving' : 'fantasy.save')}</button>;
    const figures = { rest, count: draft.ids.length };
    const heading = (
        <TeamHeading title={title} subtitle={subtitle}>
            <select
                dir="ltr" aria-label={t('fantasy.formation')} value={draft.formation}
                onChange={(e) => setDraft(changeFormation(draft, e.target.value as Formation, players))}
                className="min-h-11 shrink-0 rounded-xs bg-surface-2 px-3 font-display text-xl font-bold"
            >
                {(Object.keys(FORMATIONS) as Formation[]).map((f) => <option key={f}>{f}</option>)}
            </select>
        </TeamHeading>
    );

    return (
        <>
            {isWide ? <BudgetStrip {...figures} start={heading} message={message}>{action}</BudgetStrip> : (
                <>
                    <div className="border-b border-line px-4 py-1.5">{heading}</div>
                    {message && <p role="status" className="border-b border-line bg-surface-2 px-4 py-2.5 font-semibold">{message}</p>}
                </>
            )}
            <TeamLayout
                stripHeight={STRIP_HEIGHT}
                pitch={<FantasyPitch formation={draft.formation} playerAt={playerAt} captainId={draft.captainId} handlers={handlers} />}
                side={<><Bench playerAt={playerAt} handlers={{ ...handlers, holeAt: (slot) => holes.get(slot), onSwap: (a, b) => setDraft(swapPlayers(draft, a, b, players)) }} />{!state.team && <PacksLink />}</>}
                panel={isWide && <Market state={state} />}
            />
            {!isWide && <><RulesLink /><BlitzLink /><BudgetBar {...figures}>{action}</BudgetBar></>}
            {openId !== null && <PlayerDialog state={state} playerId={openId} onClose={() => setOpenId(null)} />}
        </>
    );
};
