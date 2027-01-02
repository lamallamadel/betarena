import { Joker } from '../next/team/Joker';
import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, Check } from 'lucide-react';
import { Notice } from '../components/ui/Notice';
import { SectionTitle } from '../components/ui/SectionTitle';
import { BudgetBar, BudgetStrip } from '../features/fantasy/components/BudgetBar';
import { FantasyTabs } from '../features/fantasy/components/FantasyTabs';
import { TeamHeading } from '../features/fantasy/components/TeamHeading';
import { TransferPair } from '../features/fantasy/components/TransferPair';
import { TransferPicker } from '../features/fantasy/components/TransferPicker';
import { countdown } from '../features/fantasy/countdown';
import { teamErrorKey } from '../features/fantasy/fantasyActions';
import { useFantasyTeam } from '../features/fantasy/hooks/useFantasyTeam';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { ACTION, WIDE } from '../features/fantasy/layout';
import { formatPrice } from '../features/fantasy/prices';
import { refusalText } from '../features/fantasy/refusalText';
import { BUDGET } from '../features/fantasy/team';
import { MAX_FREE_TRANSFERS, replacePlayer, replaceRefusal, TRANSFER_COST, type Transfer } from '../features/fantasy/transfers';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usesNextInterface } from '../next/interfaceChoice';
import { Screen } from '../next/ui/Screen';
import { PATHS } from './paths';

interface FantasyTransfersPageProps {
    userId: string;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Transferts de la prochaine journée : qui sort, qui entre, le budget et le coût en points, puis la confirmation. */
export const FantasyTransfersPage: React.FC<FantasyTransfersPageProps> = ({ userId, showToast }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('fantasy.transfers'));
    const isWide = useMediaQuery(WIDE);
    const [params] = useSearchParams();
    const gameweeks = useGameweeks();
    const { now, live, next } = gameweeks;
    const state = useFantasyTeam(userId, gameweeks);
    const { players, draft, setDraft, rest, season, hasPendingTransfers, saving, canSave } = state;
    // Le choix d'un joueur a déjà son lien de retour, vers les transferts
    const page = (content: React.ReactNode, isPicker = false) => <Screen>{!(isPicker && usesNextInterface()) && <FantasyTabs selected="transfers" />}
        {!isPicker && usesNextInterface() && season && <Joker team={state.team} live={live} next={next} normal={season.normal}/>}{content}</Screen>;

    if (gameweeks.loading || state.loading) return page(<p className="px-4 py-10 text-muted">{t('common.loading')}</p>);
    if (!season) {
        return page(
            <Notice title={t('fantasy.freeChangesTitle')} text={t('fantasy.freeChangesText')}>
                <Link to={PATHS.fantasy} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110">{t('fantasy.team')}</Link>
            </Notice>
        );
    }

    const outId = params.get('sort');
    const entering = players.get(params.get('entre') ?? '');
    const leaving = outId !== null && draft.ids.includes(outId) ? players.get(outId) : undefined;
    if (outId !== null || (entering && !draft.ids.includes(entering.id))) return page(<TransferPicker state={state} leaving={leaving} entering={outId === null ? entering : undefined} />, true);

    const { list, cost, left, free, reserve, baseCost } = season;
    const undo = ({ out, in: added }: Transfer) => {
        const refusal = replaceRefusal(draft, added.id, out, players);
        if (refusal) showToast(refusalText(t, refusal), 'error');
        else setDraft(replacePlayer(draft, added.id, out.id));
    };
    const confirm = async () => {
        try {
            await state.save();
            showToast(t('fantasy.transfersSaved'));
        } catch (error) {
            console.error('Transfers error:', error);
            showToast(t(teamErrorKey(error)), 'error');
        }
    };

    const upcoming = next?.number ?? (live ? live.number + 1 : undefined);
    const heading = (
        <TeamHeading
            title={upcoming === undefined ? t('fantasy.transfers') : t('fantasy.gameweek', { number: upcoming })}
            subtitle={next ? t('fantasy.lockIn', { delay: countdown(t, next.deadline_at - now) }) : t('fantasy.noneText')}
        >
            <span className="shrink-0 font-semibold">{t('fantasy.freeTransfers', { count: free })}</span>
        </TeamHeading>
    );
    const action = hasPendingTransfers
        ? <button type="button" onClick={confirm} disabled={!canSave} className={ACTION}>{saving ? t('fantasy.saving') : cost > 0 ? t('fantasy.confirmCost', { value: cost }) : t('fantasy.confirm')}</button>
        : list.length > 0
            ? <p role="status" className="flex min-h-12 items-center justify-end gap-2 font-semibold"><Check size={20} aria-hidden="true" className="text-accent" />{t('fantasy.confirmed')}</p>
            : <Link to={PATHS.fantasyTransferOut('')} className={`${ACTION} grid place-items-center`}>{t('fantasy.choosePlayer')}</Link>;
    const figures = { rest, count: draft.ids.length };
    const extra = cost > 0 && <p className="border-b border-line bg-surface-2 px-4 py-2.5 font-semibold">{t('fantasy.extraCost', { count: cost / TRANSFER_COST, points: cost })}</p>;
    const summary = list.length > 0 && (
        <>
            <dl className="divide-y divide-line border-b border-line">
                {[
                    [t('fantasy.budgetBefore'), formatPrice(BUDGET - baseCost)],
                    [t('fantasy.budgetAfter'), formatPrice(rest)],
                    [t('fantasy.freeLeft'), String(left)],
                    [t('fantasy.pointsLost'), cost > 0 ? `−${cost}` : '0'],
                ].map(([label, value]) => (
                    <div key={label} className="flex min-h-12 items-center justify-between gap-4 px-4"><dt>{label}</dt><dd className="font-display text-2xl font-extrabold tabular-nums"><bdi dir="ltr">{value}</bdi></dd></div>
                ))}
            </dl>
            <p className="px-4 py-3 text-sm text-muted">{t('fantasy.canUndo')}</p>
        </>
    );
    const pairs = list.length > 0
        ? (
            <>
                <div className="xl:grid xl:grid-cols-2">{list.map((transfer, i) => <TransferPair key={transfer.out.id} number={i + 1} transfer={transfer} onUndo={() => undo(transfer)} />)}</div>
                <Link to={PATHS.fantasyTransferOut('')} className="flex min-h-14 items-center gap-2.5 border-b border-line px-4 font-semibold hover:bg-surface-2">
                    <ArrowLeftRight size={20} aria-hidden="true" className="text-muted" />{left > 0 || (next && state.team?.joker?.week === next.id) ? t('fantasy.replaceAnother') : t('fantasy.replaceAnotherCost', { value: TRANSFER_COST })}
                </Link>
            </>
        )
        : <Notice title={t('fantasy.noTransfersTitle')} text={t('fantasy.noTransfersText', { count: free, next: Math.min(MAX_FREE_TRANSFERS, reserve + 1), max: MAX_FREE_TRANSFERS })} />;

    return page(isWide
        ? (
            <>
                <BudgetStrip {...figures} start={heading}>{action}</BudgetStrip>
                {list.length > 0 ? <div className="grid flex-1 grid-cols-[1fr_30rem]"><div className="border-e border-line">{pairs}</div><section><SectionTitle>{t('fantasy.summary')}</SectionTitle>{extra}{summary}</section></div> : pairs}
            </>
        )
        : <><div className="border-b border-line px-4 py-1.5">{heading}</div>{extra}{pairs}{summary}<BudgetBar {...figures}>{action}</BudgetBar></>);
};
