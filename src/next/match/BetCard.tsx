import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Minus, Plus } from 'lucide-react';
import { MAX_STAKE, MIN_STAKE, promisedGain, QUICK_STAKES } from '../../features/match/bet';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { useBetForm, type BetFormInput } from '../../features/match/hooks/useBetForm';
import { CHOICES, multiplierOf } from '../../features/match/status';
import { useCoins, useSignedCoins } from '../../hooks/useCoins';
import { intlLocale } from '../../i18n';
import { Card } from '../ui/Card';

const MAX_GOALS = 9;

/**
 * Ton pronostic : vainqueur ou score exact, la mise, ce que ça rapporte si c'est juste et le solde qui reste.
 * Mêmes règles que l'écran actuel (useBetForm) : le serveur décide, l'écran ne fait qu'annoncer.
 * Un pronostic qui ne peut plus changer reste affiché, avec sa mise et son gain promis.
 */
export const BetCard: React.FC<BetFormInput> = (props) => {
    const { match, predictions } = props;
    const { t, i18n } = useTranslation();
    const coins = useCoins();
    const signed = useSignedCoins();
    const stakeId = useId();
    // Même écriture que dans la liste des matchs : « × 2,10 »
    const odd = new Intl.NumberFormat(intlLocale(i18n.language), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format;
    const {
        isOpen, nameOf, type, selectType, selection, setChoice, score, setGoals,
        stakeText, stake, isStakeValid, setStake, available, gain, submit, submitLabel, canSubmit,
    } = useBetForm(props);
    const isAnyOpen = isOpen['1N2'] || isOpen.EXACT_SCORE;
    const locked = predictions.filter((p) => p.type === '1N2' || p.type === 'EXACT_SCORE').filter((p) => !isOpen[p.type as '1N2' | 'EXACT_SCORE']);
    const row = 'flex items-baseline justify-between gap-3';

    const stepper = (side: 'h' | 'a', team: string) => {
        const set = (value: number) => setGoals({ ...score, [side]: value });
        const button = 'grid size-12 place-items-center rounded-lg bg-surface-2 hover:bg-line disabled:opacity-40';
        return (
            <div className="flex min-w-0 flex-col items-center gap-2">
                <bdi className="max-w-full truncate font-semibold">{team}</bdi>
                <div className="flex items-center">
                    <button type="button" className={button} disabled={score[side] === 0} onClick={() => set(score[side] - 1)} aria-label={t('bet.lessGoals', { team })}><Minus size={18} /></button>
                    <output className="w-12 text-center font-display text-5xl leading-none font-extrabold tabular-nums">{score[side]}</output>
                    <button type="button" className={button} disabled={score[side] === MAX_GOALS} onClick={() => set(score[side] + 1)} aria-label={t('bet.moreGoals', { team })}><Plus size={18} /></button>
                </div>
            </div>
        );
    };

    return (
        <Card title={t('bet.title')} aside={!isAnyOpen && t('match.closed')}>
            {locked.length > 0 && (
                <ul className="divide-y divide-line border-b border-line">
                    {locked.map((p) => (
                        <li key={p.id} className="space-y-0.5 px-4 py-2.5">
                            <p className={row}>
                                <span><span className="text-muted">{t(p.type === '1N2' ? 'bet.winner' : 'bet.exactScore')} :</span> <span className="font-semibold"><PredictionLabel match={match} prediction={p} /></span></span>
                                {p.odd > 0 && <bdi dir="ltr" className="text-sm text-muted">× {odd(p.odd)}</bdi>}
                            </p>
                            <p className={row}><span className="text-muted">{t('matchScreen.stake')}</span><span className="tabular-nums">{coins(p.amount)}</span></p>
                            <p className={row}><span className="text-muted">{t('matchScreen.gain')}</span><span className="font-semibold text-accent tabular-nums">{coins(promisedGain(p))}</span></p>
                        </li>
                    ))}
                </ul>
            )}
            {!isAnyOpen && locked.length === 0 && <p className="px-4 pb-3 text-muted">{t('matchScreen.noBet')}</p>}

            {isAnyOpen && (
                <div>
                    <div role="group" aria-label={t('bet.type')} className="grid grid-cols-2 gap-1 px-3 pt-1">
                        {(['1N2', 'EXACT_SCORE'] as const).map((value) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={type === value}
                                disabled={!isOpen[value]}
                                onClick={() => selectType(value)}
                                className="flex min-h-11 items-center justify-center gap-2 rounded-xs font-semibold text-muted enabled:hover:text-ink aria-pressed:bg-action aria-pressed:text-on-action"
                            >
                                {!isOpen[value] && <Lock size={16} aria-hidden="true" />}
                                {t(value === 'EXACT_SCORE' ? 'bet.exactScore' : isOpen['1N2'] ? 'bet.winner' : 'bet.winnerClosed')}
                            </button>
                        ))}
                    </div>

                    <div className="px-3 pt-3">
                        {type === '1N2' ? (
                            <div role="group" aria-label={t('bet.winner')} className="grid grid-cols-3 gap-1.5">
                                {CHOICES.map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        aria-pressed={selection === c}
                                        onClick={() => setChoice(c)}
                                        className="flex min-h-18 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg bg-surface-2 px-1 py-2 hover:bg-line aria-pressed:bg-accent aria-pressed:text-on-accent"
                                    >
                                        <bdi className="line-clamp-2 max-w-full font-display text-lg leading-tight font-bold wrap-break-word">{nameOf(c)}</bdi>
                                        <bdi dir="ltr" className="text-sm tabular-nums">× {odd(multiplierOf(match, c))}</bdi>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">{stepper('h', match.home)}{stepper('a', match.away)}</div>
                        )}
                    </div>

                    <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] items-center gap-1.5 px-3 pt-3">
                        <label htmlFor={stakeId} className="pe-1 ps-1 font-semibold">{t('matchScreen.stake')}</label>
                        {QUICK_STAKES.map((value) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={stake === value}
                                onClick={() => setStake(String(value))}
                                className="min-h-12 rounded-lg bg-surface-2 font-display text-lg font-bold tabular-nums hover:bg-line aria-pressed:bg-action aria-pressed:text-on-action"
                            >
                                {value}
                            </button>
                        ))}
                        <input
                            id={stakeId}
                            type="number"
                            inputMode="numeric"
                            min={MIN_STAKE}
                            max={MAX_STAKE}
                            value={stakeText}
                            onChange={(e) => setStake(e.target.value)}
                            className="min-h-12 w-full min-w-0 rounded-lg border border-line bg-surface text-center font-display text-lg font-bold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                    </div>

                    {/* Téléphone : le gain, le solde et le bouton restent visibles au-dessus du menu tant que la carte est à l'écran */}
                    <div className="sticky bottom-[var(--bar-bottom)] z-10 mt-3 border-t border-line bg-surface px-3 pt-2 pb-3 md:static md:border-t-0">
                        <dl className="px-1 pb-2">
                            <div className={row}>
                                <dt className="text-muted">{t('matchScreen.gain')}</dt>
                                <dd data-testid="gain" className="font-display text-xl font-extrabold text-accent tabular-nums">{gain !== null ? signed(gain) : '–'}</dd>
                            </div>
                            <div className={row}>
                                <dt className="text-sm text-muted">{t('matchScreen.balanceAfter')}</dt>
                                <dd data-testid="balance-after" className={`text-sm font-semibold tabular-nums ${isStakeValid && stake > available ? 'text-live' : ''}`}>{isStakeValid ? coins(available - stake) : '–'}</dd>
                            </div>
                        </dl>
                        <button
                            type="button"
                            onClick={submit}
                            disabled={!canSubmit}
                            className="min-h-12 w-full truncate rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                        >
                            {submitLabel}
                        </button>
                    </div>
                    <p className="px-4 pb-3 text-center text-sm text-muted">{t(type === '1N2' ? 'bet.winnerHint' : 'bet.exactHint')}</p>
                </div>
            )}
        </Card>
    );
};
