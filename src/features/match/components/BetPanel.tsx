import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Minus, Plus } from 'lucide-react';
import { intlLocale } from '../../../i18n';
import type { Prediction } from '../../../types/types';
import { CHOICES, CHOICE_KEY, is1N2Open, isExactScoreOpen, type Choice } from '../status';
import type { Match } from '../types';
import { PredictionLabel } from './PredictionLabel';

type BetType = '1N2' | 'EXACT_SCORE';

const QUICK_STAKES = [50, 100, 200, 500];
// Mêmes valeurs que functions/src/economy.ts : c'est le serveur qui décide.
const MIN_STAKE = 10;
const MAX_STAKE = 10000;
const EXACT_SCORE_MULTIPLIER = 3.5;
const DEFAULT_1N2_MULTIPLIER = 2;
const MAX_GOALS = 9;

interface BetPanelProps {
    match: Match;
    coins: number;
    /** Pronostics du joueur sur ce match, résolus ou non. */
    predictions: Prediction[];
    /** Choix touché dans la liste des matchs (?choix=). */
    initialChoice?: Choice;
    onPlaceBet: (type: BetType, selection: string, amount: number) => Promise<void>;
}

export const BetPanel: React.FC<BetPanelProps> = ({ match, coins, predictions, initialChoice, onPlaceBet }) => {
    const { t, i18n } = useTranslation();
    const locale = intlLocale(i18n.language);
    const number = (value: number, digits = 0) => new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(value);
    const stakeId = useId();

    const isOpen = { '1N2': is1N2Open(match), EXACT_SCORE: isExactScoreOpen(match) };
    const [type, setType] = useState<BetType>(isOpen['1N2'] ? '1N2' : 'EXACT_SCORE');
    // null = pas encore touché : on affiche le pronostic déjà enregistré, sinon la valeur par défaut
    const [choice, setChoice] = useState<Choice | null>(initialChoice ?? null);
    const [goals, setGoals] = useState<{ h: number; a: number } | null>(null);
    const [stakeInput, setStakeInput] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const existing = predictions.find((p) => p.type === type);
    const [savedHome, savedAway] = type === 'EXACT_SCORE' && existing ? existing.selection.split('-').map(Number) : [0, 0];
    const score = goals ?? { h: savedHome, a: savedAway };
    const selection = type === '1N2' ? choice ?? existing?.selection ?? null : `${score.h}-${score.a}`;

    const stakeText = stakeInput ?? String(existing?.amount ?? 100);
    const stake = Number(stakeText);
    const isValidStake = Number.isInteger(stake) && stake >= MIN_STAKE && stake <= MAX_STAKE;
    // Changer de pronostic rembourse l'ancienne mise (RG-A03)
    const available = coins + (existing?.status === 'PENDING' ? existing.amount : 0);

    const nameOf = (c: Choice) => (c === 'N' ? t('match.draw') : c === '1' ? match.home : match.away);
    const multiplierOf = (c: Choice) => match.odds?.[CHOICE_KEY[c]] ?? DEFAULT_1N2_MULTIPLIER;
    const multiplier = type === 'EXACT_SCORE' ? EXACT_SCORE_MULTIPLIER : selection ? multiplierOf(selection as Choice) : null;
    const isUnchanged = !!existing && existing.selection === selection && existing.amount === stake;

    const submit = async () => {
        if (!selection) return;
        setSaving(true);
        try {
            await onPlaceBet(type, selection, stake);
        } finally {
            setSaving(false);
        }
    };

    const submitLabel = saving ? t('bet.saving')
        : !selection ? t('bet.pickFirst')
        : !isValidStake ? t('bet.invalidStake', { min: number(MIN_STAKE), max: number(MAX_STAKE) })
        : stake > available ? t('bet.notEnough')
        : isUnchanged ? t('bet.saved')
        // Isolat Unicode : un nom latin reste lisible dans une phrase arabe
        : t(existing ? 'bet.update' : 'bet.submit', { choice: type === '1N2' ? `\u2068${nameOf(selection as Choice)}\u2069` : `${score.h} - ${score.a}` });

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
                        onClick={() => { setType(value); setStakeInput(null); }}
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
                                <bdi dir="ltr" className="text-sm">× {number(multiplierOf(c), 2)}</bdi>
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
                                onClick={() => setStakeInput(String(value))}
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
                            onChange={(e) => setStakeInput(e.target.value)}
                            className="min-h-12 w-full min-w-0 border border-line bg-surface text-center font-display text-lg font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                    </div>
                </div>
                <p className="flex items-baseline justify-between gap-3">
                    <span className="text-muted">{t('bet.gain')}{multiplier !== null && <> <bdi dir="ltr">(× {number(multiplier, 2)})</bdi></>}</span>
                    <span className="font-display text-2xl font-extrabold text-gold">
                        {multiplier !== null && isValidStake ? t('header.coins', { amount: number(Math.floor(stake * multiplier)) }) : '–'}
                    </span>
                </p>
            </div>
            {/* Mobile : toujours visible au-dessus du menu tant que le formulaire est à l'écran */}
            <div className="sticky bottom-[var(--bar-bottom)] z-10 border-t border-line bg-surface px-4 py-3 md:static md:border-t-0 md:pt-0 md:pb-4">
                <button
                    type="button"
                    onClick={submit}
                    disabled={saving || !selection || !isValidStake || stake > available || isUnchanged}
                    className="min-h-12 w-full truncate rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                >
                    {submitLabel}
                </button>
            </div>
        </div>
    );
};
