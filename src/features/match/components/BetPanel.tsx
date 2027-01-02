import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Minus, Plus } from 'lucide-react';
import { QUICK_STAKES, MAX_STAKE, MIN_STAKE } from '../bet';
import { useBetForm, type BetFormInput } from '../hooks/useBetForm';
import { CHOICES, multiplierOf } from '../status';
import { PredictionLabel } from './PredictionLabel';

const MAX_GOALS = 9;

export const BetPanel: React.FC<BetFormInput> = (props) => {
    const { match, predictions } = props;
    const { t } = useTranslation();
    const stakeId = useId();
    const {
        number, isOpen, nameOf, type, selectType, selection, setChoice, score, setGoals,
        stakeText, stake, setStake, multiplier, gain, submit, submitLabel, canSubmit,
    } = useBetForm(props);

    const stepper = (side: 'h' | 'a', team: string) => {
        const set = (value: number) => setGoals({ ...score, [side]: value });
        const button = 'grid size-12 place-items-center bg-surface-2 hover:bg-line disabled:opacity-40';
        return (
            <div className="flex min-w-0 flex-col items-center gap-2">
                <bdi className="max-w-full truncate font-semibold">{team}</bdi>
                <div className="flex items-center">
                    <button type="button" className={button} disabled={score[side] === 0} onClick={() => set(score[side] - 1)} aria-label={t('bet.lessGoals', { team })}><Minus size={18} /></button>
                    <output className="w-11 text-center font-display text-5xl leading-none font-extrabold tabular-nums">{score[side]}</output>
                    <button type="button" className={button} disabled={score[side] === MAX_GOALS} onClick={() => set(score[side] + 1)} aria-label={t('bet.moreGoals', { team })}><Plus size={18} /></button>
                </div>
            </div>
        );
    };

    const results = predictions.length > 0 && (
        <ul className="divide-y divide-line border-b border-line">
            {predictions.map((p) => (
                <li key={p.id} className="flex items-baseline justify-between gap-3 px-4 py-3">
                    <span><span className="text-muted">{t(p.type === '1N2' ? 'bet.winner' : 'bet.exactScore')}</span> <span className="font-semibold"><PredictionLabel match={match} prediction={p} /></span></span>
                    <span className={`font-display text-lg font-bold whitespace-nowrap ${p.status === 'WON' ? 'text-accent' : 'text-muted'}`}>
                        {p.status === 'WON' ? t('match.won', { amount: number(p.gain ?? 0) })
                            : p.status === 'LOST' ? t('bet.lost')
                            : p.status === 'VOID' ? t('bet.refunded')
                            : t('bet.stakeOf', { amount: number(p.amount) })}
                    </span>
                </li>
            ))}
        </ul>
    );

    if (!isOpen['1N2'] && !isOpen.EXACT_SCORE) {
        return <>{results}<p className="px-4 py-4 text-muted">{t('match.closed')}</p></>;
    }

    return (
        <div>
            <div role="group" aria-label={t('bet.type')} className="grid grid-cols-2 border-b border-line">
                {(['1N2', 'EXACT_SCORE'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={type === value}
                        disabled={!isOpen[value]}
                        onClick={() => selectType(value)}
                        className={`flex min-h-12 items-center justify-center gap-2 font-display text-lg font-bold ${type === value ? 'shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted enabled:hover:text-ink'}`}
                    >
                        {!isOpen[value] && <Lock size={16} aria-hidden="true" />}
                        {t(value === 'EXACT_SCORE' ? 'bet.exactScore' : isOpen['1N2'] ? 'bet.winner' : 'bet.winnerClosed')}
                    </button>
                ))}
            </div>

            <div className="border-b border-line px-4 py-4">
                {type === '1N2' ? (
                    <div role="group" aria-label={t('bet.winner')} className="grid grid-cols-3 gap-0.5">
                        {CHOICES.map((c) => (
                            <button
                                key={c}
                                type="button"
                                aria-pressed={selection === c}
                                onClick={() => setChoice(c)}
                                className={`flex min-h-18 min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 ${selection === c ? 'bg-accent text-on-accent' : 'bg-surface-2 hover:bg-line'}`}
                            >
                                <bdi className="line-clamp-2 max-w-full font-display text-xl leading-tight font-bold">{nameOf(c)}</bdi>
                                <bdi dir="ltr" className="text-sm">× {number(multiplierOf(match, c), 2)}</bdi>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-2">{stepper('h', match.home)}{stepper('a', match.away)}</div>
                )}
            </div>

            <div className="space-y-3 px-4 py-4">
                <p className="text-muted">{t(type === '1N2' ? 'bet.winnerHint' : 'bet.exactHint')}</p>
                <div>
                    <label htmlFor={stakeId} className="block pb-1.5 font-semibold">{t('bet.stake')}</label>
                    <div className="grid grid-cols-5 gap-0.5">
                        {QUICK_STAKES.map((value) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={stake === value}
                                onClick={() => setStake(String(value))}
                                className={`min-h-12 font-display text-lg font-bold ${stake === value ? 'bg-ink text-app' : 'bg-surface-2 hover:bg-line'}`}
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
                            className="min-h-12 w-full min-w-0 border border-line bg-surface text-center font-display text-lg font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                    </div>
                </div>
                <p className="flex items-baseline justify-between gap-3">
                    <span className="text-muted">{t('bet.gain')}{multiplier !== null && <> <bdi dir="ltr">(× {number(multiplier, 2)})</bdi></>}</span>
                    <span className="font-display text-2xl font-extrabold text-gold">
                        {gain !== null ? t('header.coins', { amount: number(gain) }) : '–'}
                    </span>
                </p>
            </div>
            {/* Mobile : toujours visible au-dessus du menu tant que le formulaire est à l'écran */}
            <div className="sticky bottom-[var(--bar-bottom)] z-10 border-t border-line bg-surface px-4 py-3 md:static md:border-t-0 md:pt-0 md:pb-4">
                <button
                    type="button"
                    onClick={submit}
                    disabled={!canSubmit}
                    className="min-h-12 w-full truncate rounded-xs bg-button px-4 font-display text-lg font-bold text-on-button hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                >
                    {submitLabel}
                </button>
            </div>
        </div>
    );
};
